'use client';

import { useEffect } from 'react';
import type { InputLockEvent } from '@/game/core/web3';

export function useGameInputLock(ownerId: string | null): void {
    useEffect(() => {
        if (ownerId === null) {
            return;
        }
        let active = true;
        let unlock: (() => void) | null = null;
        void import('@/game/core/EventBus').then(({ EventBus }) => {
            if (!active) {
                return;
            }
            const lockEvent: InputLockEvent = { ownerId };
            EventBus.emit('game-input-lock', lockEvent);
            unlock = () => {
                EventBus.emit('game-input-unlock', lockEvent);
            };
        });
        return () => {
            active = false;
            if (unlock) {
                unlock();
                unlock = null;
            }
        };
    }, [ownerId]);
}
