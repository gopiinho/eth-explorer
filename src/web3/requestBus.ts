'use client';

import { EventBus } from '@/game/core/EventBus';
import type { Web3Request, Web3Result } from '@/game/core/web3';

export type RequestHandler = (params: Record<string, unknown>) => Promise<unknown> | unknown;

const handlers = new Map<string, RequestHandler>();
let listening = false;

export function startRequestBus() {
    if (listening) return;
    listening = true;
    EventBus.on('web3-request', (request: Web3Request) => {
        const handler = handlers.get(request.type);
        if (!handler) {
            EventBus.emit('web3-result', {
                id: request.id,
                ok: false,
                error: { code: 'UNHANDLED', message: `No handler for web3 request "${request.type}"` },
            } satisfies Web3Result);
            return;
        }
        Promise.resolve(handler(request.params ?? {}))
            .then((data) => {
                EventBus.emit('web3-result', { id: request.id, ok: true, data } satisfies Web3Result);
            })
            .catch((error: unknown) => {
                const err = error as Error;
                EventBus.emit('web3-result', {
                    id: request.id,
                    ok: false,
                    error: { code: 'HANDLER_ERROR', message: err?.message ?? String(error) },
                } satisfies Web3Result);
            });
    });
}

export function registerRequestHandler(type: string, handler: RequestHandler) {
    handlers.set(type, handler);
}

export function unregisterRequestHandler(type: string) {
    handlers.delete(type);
}
