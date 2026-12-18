import { EventBus } from '../core/EventBus';
import type { Web3Error, Web3Request, Web3Result } from '../core/web3';

export type ProtocolRequestKind = 'read' | 'tx';

export interface ProtocolRequestOptions {
    kind?: ProtocolRequestKind;
    timeoutMs?: number;
    label?: string;
}

interface PendingRequest {
    id: string;
    type: string;
    label: string;
    kind: ProtocolRequestKind;
    deadline: number;
    resolve: (result: Web3Result) => void;
    reject: (error: Web3Error) => void;
}

const DEFAULT_READ_TIMEOUT_MS = 20_000;
const DEFAULT_TX_TIMEOUT_MS = 120_000;

function createInstancePrefix(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export class ProtocolSystem {
    private pending = new Map<string, PendingRequest>();
    private sequence = 0;
    private destroyed = false;
    private readonly instancePrefix = createInstancePrefix();

    constructor() {
        EventBus.on('web3-result', this.onResult, this);
    }

    request<T = unknown>(
        type: string,
        params?: Record<string, unknown>,
        options: ProtocolRequestOptions = {},
    ): Promise<T> {
        if (this.destroyed) {
            return Promise.reject({ code: 'CANCELLED', message: 'Protocol system destroyed' });
        }
        const kind = options.kind ?? 'read';
        const timeoutMs = options.timeoutMs ?? (kind === 'tx' ? DEFAULT_TX_TIMEOUT_MS : DEFAULT_READ_TIMEOUT_MS);
        const id = `wb3-${this.instancePrefix}-${++this.sequence}`;
        const label = options.label ?? type;

        return new Promise<T>((resolve, reject) => {
            this.pending.set(id, {
                id,
                type,
                label,
                kind,
                deadline: performance.now() + timeoutMs,
                resolve: (result) => resolve(result.data as T),
                reject,
            });
            if (kind === 'tx') {
                EventBus.emit('tx-pending', { id, type, label });
            }
            EventBus.emit('web3-request', { id, type, params } satisfies Web3Request);
        });
    }

    update(_deltaMs: number) {
        const now = performance.now();
        for (const [id, pending] of this.pending) {
            if (now > pending.deadline) {
                this.pending.delete(id);
                const error: Web3Error = { code: 'TIMEOUT', message: `Web3 request "${pending.type}" timed out` };
                if (pending.kind === 'tx') {
                    EventBus.emit('tx-failed', { id, type: pending.type, label: pending.label, error });
                }
                pending.reject(error);
            }
        }
    }

    isPending(id?: string): boolean {
        return id === undefined ? this.pending.size > 0 : this.pending.has(id);
    }

    cancelAll() {
        const entries = [...this.pending.entries()];
        this.pending.clear();
        for (const [, pending] of entries) {
            pending.reject({ code: 'CANCELLED', message: 'Web3 request cancelled' });
        }
    }

    destroy() {
        if (this.destroyed) {
            return;
        }
        this.destroyed = true;
        EventBus.off('web3-result', this.onResult, this);
        this.cancelAll();
    }

    private onResult(result: Web3Result) {
        if (this.destroyed) {
            return;
        }
        const pending = this.pending.get(result.id);
        if (!pending) {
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
            pending.resolve(result);
        } else {
            pending.reject(result.error ?? { code: 'UNKNOWN', message: 'Unknown web3 error' });
        }
    }
}
