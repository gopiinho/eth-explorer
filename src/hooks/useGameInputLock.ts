'use client';

import { useEffect } from 'react';
import { EventBus } from '@/game/core/EventBus';
import type { InputLockEvent } from '@/game/core/web3';

export function useGameInputLock(ownerId: string | null): void {
    useEffect(() => {
        if (ownerId === null) {
            return;
        }
        const event: InputLockEvent = { ownerId };
        EventBus.emit('game-input-lock', event);
        return () => {
            EventBus.emit('game-input-unlock', event);
        };
    }, [ownerId]);
}
