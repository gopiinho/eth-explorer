'use client';

import { useCallback, useMemo } from 'react';
import type { Connector } from 'wagmi';
import { useConnect, useConnection, useConnectors, useDisconnect, useSwitchChain } from 'wagmi';
import { baseSepolia } from 'wagmi/chains';

export function useWallet() {
    const { address, chain, isConnected, status } = useConnection();
    const { mutate: connect, error: connectError, isPending, reset: resetConnect, variables } = useConnect();
    const { mutate: disconnect, error: disconnectError, reset: resetDisconnect } = useDisconnect();
    const {
        mutate: switchChain,
        isPending: isSwitchingChain,
        error: switchError,
        reset: resetSwitch,
    } = useSwitchChain();
    const connectors = useConnectors();

    const shortAddress = address ? `${address.slice(0, 6)}…${address.slice(-4)}` : null;
    const isWrongNetwork = isConnected && chain?.id !== baseSepolia.id;
    const pendingConnectorId = useMemo(() => {
        if (!isPending || !variables?.connector) return null;
        return 'uid' in variables.connector ? variables.connector.uid : null;
    }, [isPending, variables]);

    const connectTo = useCallback((connector: Connector) => connect({ connector }), [connect]);

    const switchToBase = useCallback(() => switchChain({ chainId: baseSepolia.id }), [switchChain]);

    const clearError = useCallback(() => {
        resetConnect();
        resetSwitch();
        resetDisconnect();
    }, [resetConnect, resetSwitch, resetDisconnect]);

    return {
        address,
        shortAddress,
        chain,
        isConnected,
        isWrongNetwork,
        status,
        connectors,
        connectTo,
        disconnect,
        switchToBase,
        pendingConnectorId,
        isSwitchingChain,
        connectError,
        switchError,
        disconnectError,
        clearError,
    };
}
