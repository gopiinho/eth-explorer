import { EventBus } from '../core/EventBus';
import type { GameState } from '../core/GameState';
import type {
    InputLockEvent,
    NativeTransferParams,
    NativeTransferResult,
    Web3Error,
    Web3Progress,
    Web3Request,
    Web3Result,
} from '../core/web3';

export type ProtocolRequestKind = 'read' | 'tx';

export interface ProtocolRequestOptions {
    kind?: ProtocolRequestKind;
    timeoutMs?: number;
    label?: string;
}

interface PendingRequest {
    id: string;
    type: Web3Request['type'];
    label: string;
    kind: ProtocolRequestKind;
    deadline: number | null;
    resolve: (data: NativeTransferResult) => void;
    reject: (error: Web3Error) => void;
}

const DEFAULT_READ_TIMEOUT_MS = 20_000;

function createInstancePrefix(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function logIgnored(kind: string, id: string) {
    if (process.env.NODE_ENV !== 'production') {
        console.warn(`[web3] Ignoring unknown ${kind} for request ${id}`);
    }
}

export class ProtocolSystem {
    private pending = new Map<string, PendingRequest>();
    private sequence = 0;
    private destroyed = false;
    private readonly instancePrefix = createInstancePrefix();
    private state: GameState;

    constructor(state: GameState) {
        this.state = state;
        EventBus.on('web3-result', this.onResult, this);
        EventBus.on('web3-progress', this.onProgress, this);
        EventBus.on('game-input-lock', this.onInputLock, this);
        EventBus.on('game-input-unlock', this.onInputUnlock, this);
    }

    request<T = NativeTransferResult>(
        type: Web3Request['type'],
        params: NativeTransferParams = {},
        options: ProtocolRequestOptions = {},
    ): Promise<T> {
        if (this.destroyed) {
            return Promise.reject({
                code: 'CANCELLED',
                message: 'Protocol system destroyed',
                retryable: false,
            } satisfies Web3Error);
        }
        const kind = options.kind ?? 'read';
        if (kind === 'tx' && this.hasActiveTransfer()) {
            return Promise.reject({
                code: 'FLOW_BUSY',
                message: 'A transfer flow is already in progress',
                retryable: false,
            } satisfies Web3Error);
        }
        const timeoutMs = kind === 'read' ? (options.timeoutMs ?? DEFAULT_READ_TIMEOUT_MS) : null;
        const id = `wb3-${this.instancePrefix}-${++this.sequence}`;
        const label = options.label ?? type;

        return new Promise<T>((resolve, reject) => {
            this.pending.set(id, {
                id,
                type,
                label,
                kind,
                deadline: timeoutMs === null ? null : performance.now() + timeoutMs,
                resolve: (result) => resolve(result as T),
                reject,
            });
            EventBus.emit('web3-request', { id, type, params } satisfies Web3Request);
        });
    }

    update(_deltaMs: number) {
        const now = performance.now();
        for (const [id, pending] of this.pending) {
            if (pending.deadline === null || now <= pending.deadline) {
                continue;
            }
            this.pending.delete(id);
            pending.reject({ code: 'TIMEOUT', message: `Web3 request "${pending.type}" timed out`, retryable: false });
        }
    }

    isPending(id?: string): boolean {
        return id === undefined ? this.pending.size > 0 : this.pending.has(id);
    }

    cancelAll() {
        const entries = [...this.pending.entries()];
        this.pending.clear();
        for (const [, pending] of entries) {
            pending.reject({ code: 'CANCELLED', message: 'Web3 request cancelled', retryable: false });
        }
    }

    destroy() {
        if (this.destroyed) {
            return;
        }
        this.destroyed = true;
        EventBus.off('web3-result', this.onResult, this);
        EventBus.off('web3-progress', this.onProgress, this);
        EventBus.off('game-input-lock', this.onInputLock, this);
        EventBus.off('game-input-unlock', this.onInputUnlock, this);
        this.state.inputLocked = false;
        this.state.inputLockOwner = null;
        this.cancelAll();
    }

    private hasActiveTransfer(): boolean {
        for (const pending of this.pending.values()) {
            if (pending.kind === 'tx') {
                return true;
            }
        }
        return false;
    }

    private onResult(result: Web3Result) {
        if (this.destroyed) {
            return;
        }
        const pending = this.pending.get(result.id);
        if (!pending) {
            logIgnored('web3-result', result.id);
            return;
        }
        this.pending.delete(result.id);
        if (pending.kind === 'tx') {
            if (result.ok) {
                EventBus.emit('tx-confirmed', {
                    id: result.id,
                    type: pending.type,
                    label: pending.label,
                    data: result.data,
                });
            } else {
                EventBus.emit('tx-failed', {
                    id: result.id,
                    type: pending.type,
                    label: pending.label,
                    error: result.error,
                });
            }
        }
        if (result.ok) {
            pending.resolve(result.data);
        } else {
            pending.reject(result.error);
        }
    }

    private onProgress(progress: Web3Progress) {
        if (this.destroyed) {
            return;
        }
        const pending = this.pending.get(progress.id);
        if (pending?.kind !== 'tx' || pending.type !== progress.type) {
            logIgnored('web3-progress', progress.id);
            return;
        }
        const base = {
            id: progress.id,
            type: pending.type,
            label: pending.label,
            hash: progress.hash,
            chainId: progress.chainId,
        };
        switch (progress.phase) {
            case 'submitted':
                EventBus.emit('tx-pending', base);
                break;
            case 'confirmation-timeout':
                EventBus.emit('tx-delayed', { ...base, reason: 'timeout' });
                break;
            case 'wallet-disconnected':
                EventBus.emit('tx-delayed', { ...base, reason: 'disconnect' });
                break;
        }
    }

    private onInputLock(event: InputLockEvent) {
        if (!event?.ownerId) {
            return;
        }
        this.state.inputLocked = true;
        this.state.inputLockOwner = event.ownerId;
    }

    private onInputUnlock(event: InputLockEvent) {
        if (!event?.ownerId) {
            return;
        }
        if (this.state.inputLockOwner !== event.ownerId) {
            return;
        }
        this.state.inputLocked = false;
        this.state.inputLockOwner = null;
    }
}
