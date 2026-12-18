'use client';

import { useEffect } from 'react';
import { startRequestBus } from '@/web3/requestBus';

export function useWeb3Bridge(): void {
    useEffect(() => {
        startRequestBus();
    }, []);
}
