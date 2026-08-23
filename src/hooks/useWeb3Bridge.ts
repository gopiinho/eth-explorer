'use client';

import { useEffect, useMemo, useRef } from 'react';
import { formatUnits } from 'viem';
import { useBalance } from 'wagmi';
import { EventBus } from '@/game/core/EventBus';
import type { WalletStatus } from '@/game/core/web3';
import { readAaveRate, readLidoRate } from '@/web3/readers';
import { registerRequestHandler, startRequestBus, unregisterRequestHandler } from '@/web3/requestBus';
import { useWallet } from './useWallet';

export function useWeb3Bridge(): WalletStatus {
    const { address, chain, isConnected } = useWallet();
    const { data: balanceData } = useBalance({ address });

    const status = useMemo<WalletStatus>(
        () => ({
            isConnected,
            address: address ?? null,
            chainId: chain?.id ?? null,
            chainName: chain?.name ?? null,
            balance: isConnected && balanceData ? formatUnits(balanceData.value, balanceData.decimals) : null,
        }),
        [isConnected, address, chain, balanceData],
    );

    const statusRef = useRef<WalletStatus>(status);
    statusRef.current = status;

    useEffect(() => {
        startRequestBus();
        registerRequestHandler('wallet:status', () => statusRef.current);
        registerRequestHandler('lido:read-rate', () => readLidoRate());
        registerRequestHandler('aave:read-rate', () => readAaveRate());
        return () => {
            unregisterRequestHandler('wallet:status');
            unregisterRequestHandler('lido:read-rate');
            unregisterRequestHandler('aave:read-rate');
        };
    }, []);

    useEffect(() => {
        EventBus.emit('wallet-status', status);
    }, [status]);

    return status;
}
