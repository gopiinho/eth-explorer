'use client';

import { EventBus } from '@/game/core/EventBus';
import type { NativeTransferParams, NativeTransferResult, Web3Request, Web3Result } from '@/game/core/web3';
import { normalizeWeb3Error } from './errors';

export type RequestHandler = (params: NativeTransferParams) => Promise<NativeTransferResult> | NativeTransferResult;

export interface RequestBusSession {
    register(type: Web3Request['type'], handler: RequestHandler): void;
    unregister(type: Web3Request['type']): void;
    stop(): void;
}

interface SessionState extends RequestBusSession {
    active: boolean;
    handlers: Map<Web3Request['type'], RequestHandler>;
    inFlight: Set<string>;
    results: Map<string, Web3Result>;
}

let activeSession: SessionState | null = null;
let listening = false;

function settle(session: SessionState, result: Web3Result) {
    if (!session.active) {
        return;
    }
    session.inFlight.delete(result.id);
    session.results.set(result.id, result);
    EventBus.emit('web3-result', result);
}

function onWeb3Request(request: Web3Request) {
    const session = activeSession;
    if (!session) {
        return;
    }
    const existing = session.results.get(request.id);
    if (existing) {
        EventBus.emit('web3-result', existing);
        return;
    }
    if (session.inFlight.has(request.id)) {
        return;
    }
    const handler = session.handlers.get(request.type);
    if (!handler) {
        settle(session, {
            id: request.id,
            ok: false,
            error: { code: 'UNHANDLED', message: `No handler for web3 request "${request.type}"`, retryable: false },
        });
        return;
    }

    session.inFlight.add(request.id);
    let result: ReturnType<RequestHandler>;
    try {
        result = handler(request.params);
    } catch (error) {
        settle(session, { id: request.id, ok: false, error: normalizeWeb3Error(error) });
        return;
    }
    Promise.resolve(result).then(
        (data) => settle(session, { id: request.id, ok: true, data }),
        (error) => settle(session, { id: request.id, ok: false, error: normalizeWeb3Error(error) }),
    );
}

export function acquireRequestBus(): RequestBusSession | null {
    if (activeSession) {
        return null;
    }
    const session: SessionState = {
        active: true,
        handlers: new Map(),
        inFlight: new Set(),
        results: new Map(),
        register(type, handler) {
            if (session.active) {
                session.handlers.set(type, handler);
            }
        },
        unregister(type) {
            if (session.active) {
                session.handlers.delete(type);
            }
        },
        stop() {
            if (!session.active) {
                return;
            }
            session.active = false;
            session.handlers.clear();
            session.inFlight.clear();
            session.results.clear();
            if (activeSession === session) {
                activeSession = null;
                if (listening) {
                    EventBus.off('web3-request', onWeb3Request);
                    listening = false;
                }
            }
        },
    };
    activeSession = session;
    if (!listening) {
        EventBus.on('web3-request', onWeb3Request);
        listening = true;
    }
    return session;
}
