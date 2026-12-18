'use client';

import { useEffect, useRef } from 'react';
import { acquireRequestBus } from '@/web3/requestBus';
import { type EthTransferController, useEthTransfer } from './useEthTransfer';

export function useWeb3Bridge(): EthTransferController {
    const transfer = useEthTransfer();
    const handlerRef = useRef(transfer.handleRequest);
    handlerRef.current = transfer.handleRequest;

    useEffect(() => {
        const session = acquireRequestBus();
        if (!session) {
            return;
        }
        session.register('eth:send', (request) => handlerRef.current(request));
        return () => {
            session.stop();
        };
    }, []);

    return {
        flow: transfer.flow,
        submit: transfer.submit,
        cancelOrHide: transfer.cancelOrHide,
        dismiss: transfer.dismiss,
        show: transfer.show,
    };
}
