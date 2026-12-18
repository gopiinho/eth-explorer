'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Hash, ReplacementReturnType, TransactionReceipt } from 'viem';
import { baseSepolia } from 'viem/chains';
import { useConfig, useConnection, useSendTransaction, useWaitForTransactionReceipt } from 'wagmi';
import { EventBus } from '@/game/core/EventBus';
import type {
    NativeTransferParams,
    NativeTransferResult,
    Web3Error,
    Web3Progress,
    Web3Request,
} from '@/game/core/web3';
import { normalizeWeb3Error } from '@/web3/errors';
import {
    createTransferIntent,
    type ReplacementRecord,
    type TransferIntent,
    tryGetTransactionReceipt,
    validateTransferInput,
    verifyMinedTransfer,
} from '@/web3/nativeTransfer';

export type EthTransferPhase =
    | 'connecting'
    | 'switching-chain'
    | 'editing'
    | 'awaiting-wallet'
    | 'confirming'
    | 'succeeded'
    | 'failed'
    | 'cancelled';

export interface EthTransferFlow {
    id: string;
    phase: EthTransferPhase;
    visible: boolean;
    terminal: boolean;
    params: NativeTransferParams;
    originalHash: Hash | null;
    latestHash: Hash | null;
    chainId: number;
    confirmationTimedOut: boolean;
    replacementDetected: boolean;
    result: NativeTransferResult | null;
    error: Web3Error | null;
}

export interface EthTransferController {
    flow: EthTransferFlow | null;
    submit(recipient: string, amountEth: string): void;
    cancelOrHide(): void;
    dismiss(): void;
    show(): void;
}

export interface EthTransferHook extends EthTransferController {
    handleRequest(request: Web3Request): Promise<NativeTransferResult>;
}

type StoredPhase = Exclude<EthTransferPhase, 'connecting' | 'switching-chain'>;

interface StoredFlow extends Omit<EthTransferFlow, 'phase'> {
    phase: StoredPhase;
}

interface ActiveFlow {
    id: string;
    params: NativeTransferParams;
    phase: StoredPhase;
    visible: boolean;
    terminal: boolean;
    intent: TransferIntent | null;
    originalHash: Hash | null;
    latestHash: Hash | null;
    replacement: ReplacementRecord | null;
    checkingReceipt: boolean;
    settled: boolean;
    resolve: (result: NativeTransferResult) => void;
    reject: (error: Web3Error) => void;
    slowTimer: ReturnType<typeof setTimeout> | null;
    confirmationTimedOut: boolean;
    replacementDetected: boolean;
    submissionStarted: boolean;
    result: NativeTransferResult | null;
    error: Web3Error | null;
    chainId: number;
}

const SLOW_CONFIRMATION_MS = 120_000;

const KNOWN_WEB3_ERROR_CODES = new Set([
    'FLOW_BUSY',
    'USER_CANCELLED',
    'USER_REJECTED',
    'INSUFFICIENT_FUNDS',
    'TX_SUBMIT_FAILED',
    'SUBMISSION_UNKNOWN',
    'TX_REVERTED',
    'TX_REPLACED',
    'TX_CANCELLED',
    'CONFIRMATION_MISMATCH',
    'RECEIPT_ERROR',
]);

function clearSlowTimer(flow: ActiveFlow) {
    if (flow.slowTimer !== null) {
        clearTimeout(flow.slowTimer);
        flow.slowTimer = null;
    }
}

function toStoredFlow(flow: ActiveFlow): StoredFlow {
    return {
        id: flow.id,
        phase: flow.phase,
        visible: flow.visible,
        terminal: flow.terminal,
        params: flow.params,
        originalHash: flow.originalHash,
        latestHash: flow.latestHash,
        chainId: flow.chainId,
        confirmationTimedOut: flow.confirmationTimedOut,
        replacementDetected: flow.replacementDetected,
        result: flow.result,
        error: flow.error,
    };
}

function derivePhase(phase: StoredPhase, isConnected: boolean, isWrongNetwork: boolean): EthTransferPhase {
    if (phase === 'editing') {
        if (!isConnected) {
            return 'connecting';
        }
        if (isWrongNetwork) {
            return 'switching-chain';
        }
    }
    return phase;
}

function isKnownPreBroadcastError(error: unknown): boolean {
    if (!error || typeof error !== 'object') {
        return false;
    }
    const record = error as { code?: unknown; name?: unknown; message?: unknown };
    const code = record.code;
    if (typeof code === 'number' && [4100, 4200, 4902, -32601, -32602].includes(code)) {
        return true;
    }
    const name = typeof record.name === 'string' ? record.name.toLowerCase() : '';
    if (
        name.includes('connector') ||
        name.includes('chainnotconfigured') ||
        name.includes('chainmismatch') ||
        name.includes('invalidparams') ||
        name.includes('invalidinput') ||
        name.includes('unauthorized') ||
        name.includes('unsupportedprovidermethod') ||
        name.includes('providerNotFound'.toLowerCase())
    ) {
        return true;
    }
    const message = typeof record.message === 'string' ? record.message.toLowerCase() : '';
    return (
        message.includes('chain mismatch') ||
        message.includes('unsupported method') ||
        message.includes('unauthorized') ||
        message.includes('invalid params')
    );
}

function classifySubmissionError(error: unknown): Web3Error {
    const normalized = normalizeWeb3Error(error, 'SUBMISSION_UNKNOWN', false);
    if (normalized.code === 'USER_REJECTED') {
        return normalized;
    }
    if (normalized.code === 'INSUFFICIENT_FUNDS') {
        return { ...normalized, retryable: true };
    }
    if (error && typeof error === 'object') {
        const record = error as { code?: unknown; retryable?: unknown };
        if (
            typeof record.code === 'string' &&
            typeof record.retryable === 'boolean' &&
            KNOWN_WEB3_ERROR_CODES.has(record.code)
        ) {
            return normalized;
        }
    }
    if (isKnownPreBroadcastError(error)) {
        return {
            code: 'TX_SUBMIT_FAILED',
            message: normalized.message || 'Transaction failed before it was submitted.',
            retryable: true,
        };
    }
    return {
        code: 'SUBMISSION_UNKNOWN',
        message: 'Submission outcome is unknown. Check your wallet or explorer.',
        retryable: false,
    };
}

export function useEthTransfer(): EthTransferHook {
    const config = useConfig();
    const queryClient = useQueryClient();
    const { address, chain, isConnected } = useConnection();
    const { mutateAsync: sendTransactionAsync } = useSendTransaction();

    const isWrongNetwork = isConnected && chain?.id !== baseSepolia.id;
    const flowRef = useRef<ActiveFlow | null>(null);
    const configRef = useRef(config);
    const queryClientRef = useRef(queryClient);
    const walletRef = useRef({
        address,
        chainId: chain?.id ?? null,
        isConnected,
        isWrongNetwork,
    });
    const sendTransactionRef = useRef(sendTransactionAsync);

    configRef.current = config;
    queryClientRef.current = queryClient;
    walletRef.current = {
        address,
        chainId: chain?.id ?? null,
        isConnected,
        isWrongNetwork,
    };
    sendTransactionRef.current = sendTransactionAsync;

    const [flow, setFlow] = useState<StoredFlow | null>(null);

    const publish = useCallback(() => {
        const active = flowRef.current;
        setFlow(active ? toStoredFlow(active) : null);
    }, []);

    const clearTimer = useCallback((active: ActiveFlow) => {
        clearSlowTimer(active);
    }, []);

    const finalizeSuccess = useCallback(
        (active: ActiveFlow, result: NativeTransferResult) => {
            if (active.terminal || active.settled || flowRef.current !== active) {
                return;
            }
            clearTimer(active);
            active.settled = true;
            active.terminal = true;
            active.phase = 'succeeded';
            active.result = result;
            active.error = null;
            active.originalHash = active.originalHash ?? (result.originalHash as Hash);
            active.latestHash = result.hash as Hash;
            active.visible = false;
            publish();
            active.resolve(result);
        },
        [clearTimer, publish],
    );

    const finalizeFailure = useCallback(
        (active: ActiveFlow, error: Web3Error) => {
            if (active.terminal || active.settled || flowRef.current !== active) {
                return;
            }
            clearTimer(active);
            active.settled = true;
            active.terminal = true;
            active.phase = error.code === 'USER_CANCELLED' ? 'cancelled' : 'failed';
            active.error = error;
            active.result = null;
            if (error.originalHash !== undefined) {
                active.originalHash = active.originalHash ?? (error.originalHash as Hash);
            }
            if (error.hash !== undefined) {
                active.latestHash = error.hash as Hash;
            }
            active.visible = false;
            publish();
            active.reject(error);
        },
        [clearTimer, publish],
    );

    const invalidateBalances = useCallback(() => {
        void queryClientRef.current.invalidateQueries({ queryKey: ['balance'] });
    }, []);

    const startSlowTimer = useCallback(
        (active: ActiveFlow) => {
            clearSlowTimer(active);
            active.slowTimer = setTimeout(() => {
                if (active.terminal || flowRef.current !== active) {
                    return;
                }
                active.slowTimer = null;
                const pendingHash = active.latestHash ?? active.originalHash;
                if (!pendingHash) {
                    return;
                }
                active.confirmationTimedOut = true;
                publish();
                EventBus.emit('web3-progress', {
                    id: active.id,
                    type: 'eth:send',
                    phase: 'confirmation-timeout',
                    hash: pendingHash,
                    chainId: baseSepolia.id,
                } satisfies Web3Progress);
            }, SLOW_CONFIRMATION_MS);
        },
        [publish],
    );

    const handleSubmitted = useCallback(
        (active: ActiveFlow, hash: Hash) => {
            if (active.terminal || active.settled || flowRef.current !== active) {
                return;
            }
            active.originalHash = hash;
            active.latestHash = hash;
            active.phase = 'confirming';
            active.chainId = baseSepolia.id;
            startSlowTimer(active);
            publish();
            EventBus.emit('web3-progress', {
                id: active.id,
                type: 'eth:send',
                phase: 'submitted',
                hash,
                chainId: baseSepolia.id,
            } satisfies Web3Progress);
        },
        [publish, startSlowTimer],
    );

    const handleSubmissionFailure = useCallback(
        (active: ActiveFlow, error: unknown) => {
            if (active.terminal || active.settled || flowRef.current !== active) {
                return;
            }
            finalizeFailure(active, classifySubmissionError(error));
        },
        [finalizeFailure],
    );

    const handleReceipt = useCallback(
        async (active: ActiveFlow, receipt: TransactionReceipt) => {
            if (active.terminal || active.settled || active.checkingReceipt) {
                return;
            }
            if (!active.intent || !active.originalHash) {
                return;
            }
            active.checkingReceipt = true;
            invalidateBalances();

            let verification: Awaited<ReturnType<typeof verifyMinedTransfer>>;
            try {
                const client = configRef.current.getClient({ chainId: baseSepolia.id });
                verification = await verifyMinedTransfer(client, {
                    intent: active.intent,
                    receipt,
                    originalHash: active.originalHash,
                    replacement: active.replacement,
                });
            } catch {
                verification = {
                    ok: false,
                    error: {
                        code: 'RECEIPT_ERROR',
                        message: 'Could not verify the transaction receipt on Base Sepolia.',
                        retryable: false,
                        originalHash: active.originalHash,
                        hash: active.latestHash ?? active.originalHash,
                        chainId: baseSepolia.id,
                    },
                };
            }

            if (active.terminal || flowRef.current !== active) {
                return;
            }
            active.checkingReceipt = false;
            if (verification.ok) {
                finalizeSuccess(active, verification.result);
            } else {
                finalizeFailure(active, verification.error);
            }
        },
        [finalizeFailure, finalizeSuccess, invalidateBalances],
    );

    const handleRequest = useCallback(
        (request: Web3Request): Promise<NativeTransferResult> => {
            return new Promise<NativeTransferResult>((resolve, reject) => {
                const existing = flowRef.current;
                if (existing && !existing.terminal) {
                    reject({
                        code: 'FLOW_BUSY',
                        message: 'A transfer flow is already in progress.',
                        retryable: false,
                    } satisfies Web3Error);
                    return;
                }
                const active: ActiveFlow = {
                    id: request.id,
                    params: request.params ?? {},
                    phase: 'editing',
                    visible: true,
                    terminal: false,
                    intent: null,
                    originalHash: null,
                    latestHash: null,
                    replacement: null,
                    checkingReceipt: false,
                    settled: false,
                    resolve,
                    reject,
                    slowTimer: null,
                    confirmationTimedOut: false,
                    replacementDetected: false,
                    submissionStarted: false,
                    result: null,
                    error: null,
                    chainId: baseSepolia.id,
                };
                flowRef.current = active;
                publish();
            });
        },
        [publish],
    );

    const submit = useCallback(
        (recipient: string, amountEth: string) => {
            const active = flowRef.current;
            if (!active || active.terminal || active.submissionStarted || active.phase !== 'editing') {
                return;
            }
            const wallet = walletRef.current;
            if (!wallet.isConnected || !wallet.address || wallet.chainId !== baseSepolia.id) {
                return;
            }
            const parsed = validateTransferInput(recipient, amountEth);
            if (!parsed.ok) {
                return;
            }
            const intent = createTransferIntent(wallet.address, parsed.to, parsed.value);
            active.intent = intent;
            active.submissionStarted = true;
            active.phase = 'awaiting-wallet';
            publish();

            let submission: Promise<Hash>;
            try {
                submission = sendTransactionRef.current({
                    account: intent.from,
                    to: intent.to,
                    value: intent.value,
                    chainId: baseSepolia.id,
                });
            } catch (error) {
                handleSubmissionFailure(active, error);
                return;
            }
            void submission.then(
                (hash) => handleSubmitted(active, hash),
                (error) => handleSubmissionFailure(active, error),
            );
        },
        [handleSubmissionFailure, handleSubmitted, publish],
    );

    const cancelOrHide = useCallback(() => {
        const active = flowRef.current;
        if (!active || active.terminal) {
            return;
        }
        if (!active.submissionStarted) {
            finalizeFailure(active, { code: 'USER_CANCELLED', message: 'Transfer cancelled.', retryable: true });
            return;
        }
        if (active.visible) {
            active.visible = false;
            publish();
        }
    }, [finalizeFailure, publish]);

    const show = useCallback(() => {
        const active = flowRef.current;
        if (!active || active.terminal || active.visible) {
            return;
        }
        active.visible = true;
        publish();
    }, [publish]);

    const dismiss = useCallback(() => {
        const active = flowRef.current;
        if (!active?.terminal) {
            return;
        }
        flowRef.current = null;
        publish();
    }, [publish]);

    const onReplaced = useCallback(
        (response: ReplacementReturnType) => {
            const active = flowRef.current;
            if (!active || active.terminal || !active.originalHash) {
                return;
            }
            active.replacement = {
                reason: response.reason,
                replacedTransaction: response.replacedTransaction,
                transaction: response.transaction,
                transactionReceipt: response.transactionReceipt,
            };
            active.replacementDetected = true;
            active.latestHash = response.transactionReceipt.transactionHash;
            publish();
        },
        [publish],
    );

    const watchHash =
        flow && !flow.terminal && flow.phase === 'confirming' && flow.originalHash ? flow.originalHash : undefined;

    const { data: watcherData, error: watcherError } = useWaitForTransactionReceipt({
        hash: watchHash,
        chainId: baseSepolia.id,
        timeout: 0,
        onReplaced,
        query: { enabled: Boolean(watchHash) },
    });

    useEffect(() => {
        if (!watcherData || !watchHash) {
            return;
        }
        const active = flowRef.current;
        if (!active || active.terminal || active.phase !== 'confirming' || !active.originalHash) {
            return;
        }
        void handleReceipt(active, watcherData);
    }, [watcherData, watchHash, handleReceipt]);

    useEffect(() => {
        if (!watcherError || !watchHash) {
            return;
        }
        const active = flowRef.current;
        if (!active || active.terminal || active.phase !== 'confirming' || !active.originalHash) {
            return;
        }
        if (active.checkingReceipt) {
            return;
        }
        const originalHash = active.originalHash;
        const latestHash = active.latestHash ?? originalHash;
        const run = async () => {
            let receipt: TransactionReceipt | null = active.replacement?.transactionReceipt ?? null;
            if (!receipt) {
                try {
                    const client = configRef.current.getClient({ chainId: baseSepolia.id });
                    receipt = await tryGetTransactionReceipt(client, latestHash);
                } catch {
                    receipt = null;
                }
            }
            if (flowRef.current !== active || active.terminal) {
                return;
            }
            if (!receipt) {
                finalizeFailure(active, {
                    code: 'RECEIPT_ERROR',
                    message: 'Could not verify the transaction receipt on Base Sepolia.',
                    retryable: false,
                    originalHash,
                    hash: latestHash,
                    chainId: baseSepolia.id,
                });
                return;
            }
            await handleReceipt(active, receipt);
        };
        void run();
    }, [watcherError, watchHash, finalizeFailure, handleReceipt]);

    const wasConnectedRef = useRef(isConnected);
    useEffect(() => {
        const wasConnected = wasConnectedRef.current;
        wasConnectedRef.current = isConnected;
        if (!wasConnected || isConnected) {
            return;
        }
        const active = flowRef.current;
        if (!active || active.terminal || !active.originalHash) {
            return;
        }
        const hash = active.latestHash ?? active.originalHash;
        EventBus.emit('web3-progress', {
            id: active.id,
            type: 'eth:send',
            phase: 'wallet-disconnected',
            hash,
            chainId: baseSepolia.id,
        } satisfies Web3Progress);
    }, [isConnected]);

    useEffect(() => {
        return () => {
            const active = flowRef.current;
            flowRef.current = null;
            if (!active) {
                return;
            }
            clearSlowTimer(active);
            if (!active.terminal && !active.settled) {
                const error: Web3Error = {
                    code: 'CANCELLED',
                    message: 'Transfer flow cancelled.',
                    retryable: false,
                };
                active.settled = true;
                active.terminal = true;
                active.error = error;
                active.reject(error);
            }
        };
    }, []);

    const declaredFlow: EthTransferFlow | null = flow
        ? {
              ...flow,
              phase: derivePhase(flow.phase, isConnected, isWrongNetwork),
          }
        : null;

    return {
        flow: declaredFlow,
        submit,
        cancelOrHide,
        dismiss,
        show,
        handleRequest,
    };
}
