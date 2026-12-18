'use client';

import { useEffect } from 'react';
import { acquireRequestBus } from '@/web3/requestBus';

export function useWeb3Bridge(): void {
    useEffect(() => {
        const session = acquireRequestBus();
        return () => {
            session?.stop();
        };
    }, []);
}
