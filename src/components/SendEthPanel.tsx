'use client';

import { useMemo, useState } from 'react';
import { formatEther, formatUnits } from 'viem';
import { sepolia } from 'viem/chains';
import { useBalance } from 'wagmi';
import { Button } from '@/components/ui/button';
import { DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { EthTransferController, EthTransferFlow } from '@/hooks/useEthTransfer';
import { useWallet } from '@/hooks/useWallet';
import { validateTransferInput } from '@/web3/nativeTransfer';

interface SendEthPanelProps {
    transfer: EthTransferController;
    flow: EthTransferFlow;
}

const OUTCOME_TITLES: Record<string, string> = {
    USER_REJECTED: 'Send rejected',
    USER_CANCELLED: 'Send cancelled',
    INSUFFICIENT_FUNDS: 'Insufficient funds',
    TX_SUBMIT_FAILED: 'Transfer failed before submission',
    SUBMISSION_UNKNOWN: 'Submission unknown — check your wallet',
    TX_REVERTED: 'Transaction reverted',
    TX_REPLACED: 'Transfer replaced — original not confirmed',
    TX_CANCELLED: 'Transfer cancelled in wallet',
    CONFIRMATION_MISMATCH: 'Confirmation mismatch — check explorer',
    RECEIPT_ERROR: 'Confirmation unknown — check explorer',
    FLOW_BUSY: 'Transfer already in progress',
    CANCELLED: 'Transfer cancelled',
};

function shortHash(hash: string): string {
    return `${hash.slice(0, 10)}…${hash.slice(-6)}`;
}

function txExplorerUrl(hash: string): string {
    return `https://sepolia.etherscan.io/tx/${hash}`;
}

function panelCopy(flow: EthTransferFlow): { title: string; description: string } {
    switch (flow.phase) {
        case 'connecting':
            return { title: 'Send ETH', description: 'Connect a wallet to send ETH on Ethereum Sepolia.' };
        case 'switching-chain':
            return { title: 'Switch Network', description: 'Your wallet needs to be on Ethereum Sepolia to send ETH.' };
        case 'awaiting-wallet':
            return { title: 'Confirm in Wallet', description: 'Approve or reject the transfer in your wallet.' };
        case 'confirming':
            return {
                title: 'Sending ETH',
                description: 'Waiting for the transaction to be confirmed on Ethereum Sepolia.',
            };
        case 'succeeded':
            return { title: 'Transfer Confirmed', description: 'Your transfer was confirmed on Ethereum Sepolia.' };
        case 'failed':
            return { title: 'Transfer Failed', description: 'The transfer did not complete.' };
        case 'cancelled':
            return { title: 'Transfer Cancelled', description: 'The transfer was cancelled before submission.' };
        default:
            return { title: 'Send ETH', description: 'Send native ETH to an address on Ethereum Sepolia.' };
    }
}

function outcomeTone(flow: EthTransferFlow): 'success' | 'neutral' | 'error' {
    if (flow.phase === 'succeeded') {
        return 'success';
    }
    if (flow.error?.code === 'USER_CANCELLED') {
        return 'neutral';
    }
    return 'error';
}

function outcomeTitle(flow: EthTransferFlow): string {
    if (flow.phase === 'succeeded') {
        return flow.result?.replacement === 'repriced'
            ? 'Transfer confirmed (fee-only replacement)'
            : 'Transfer confirmed';
    }
    return (
        OUTCOME_TITLES[flow.error?.code ?? ''] ?? (flow.phase === 'cancelled' ? 'Send cancelled' : 'Transfer failed')
    );
}

function TransferLinks({ flow }: { flow: EthTransferFlow }) {
    const original = flow.result?.originalHash ?? flow.originalHash ?? flow.error?.originalHash;
    const latest = flow.result?.hash ?? flow.latestHash ?? flow.error?.hash;
    const entries: { hash: string; label: string }[] = [];
    if (original && latest && original.toLowerCase() !== latest.toLowerCase()) {
        entries.push({ hash: original, label: 'Original tx' });
        entries.push({ hash: latest, label: 'Final tx' });
    } else if (original) {
        entries.push({ hash: original, label: 'View on Etherscan' });
    } else if (latest) {
        entries.push({ hash: latest, label: 'View on Etherscan' });
    }

    if (entries.length === 0) {
        return null;
    }

    return (
        <div className="flex flex-col gap-1">
            {entries.map((entry) => (
                <a
                    key={`${entry.label}-${entry.hash}`}
                    href={txExplorerUrl(entry.hash)}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-medium text-forest-deep underline underline-offset-2 break-all hover:text-forest"
                >
                    {entry.label} · {shortHash(entry.hash)}
                </a>
            ))}
        </div>
    );
}

function OutcomeDetails({ flow }: { flow: EthTransferFlow }) {
    const tone = outcomeTone(flow);
    const detailClass = tone === 'success' ? 'text-emerald-800' : tone === 'neutral' ? 'text-bark' : 'text-terracotta';

    return (
        <div className="flex flex-col gap-2">
            <span className={`text-xs font-semibold ${detailClass}`}>{outcomeTitle(flow)}</span>
            {flow.phase === 'succeeded' && flow.result ? (
                <span className="text-xs leading-relaxed text-bark">
                    Sent {formatEther(BigInt(flow.result.valueWei))} ETH on Ethereum Sepolia.
                    {flow.result.replacement === 'repriced'
                        ? ' The original transaction was replaced with a fee-only repricing.'
                        : ''}
                </span>
            ) : (
                <span className="text-xs leading-relaxed text-bark">
                    {flow.error?.message ?? 'The transfer failed.'}
                </span>
            )}
            <TransferLinks flow={flow} />
        </div>
    );
}

export function TransferStatusCard({ transfer, flow }: SendEthPanelProps) {
    if (flow.terminal) {
        const tone = outcomeTone(flow);
        const cardClass =
            tone === 'success'
                ? 'border-emerald-300 bg-[#f2f8ee]'
                : tone === 'neutral'
                  ? 'border-[#ddd3c0] bg-paper'
                  : 'border-[#e2c4b4] bg-paper';
        return (
            <div
                className={`pointer-events-auto flex max-w-xs flex-col gap-2 rounded-2xl border p-3 shadow-xl ${cardClass}`}
            >
                <OutcomeDetails flow={flow} />
                <div className="flex justify-end">
                    <Button
                        variant="ghost"
                        size="xs"
                        className="cursor-pointer rounded-lg border border-[#ddd3c0] bg-cream/60 px-2.5 py-1.5 text-xs font-medium text-ink hover:bg-[#f0e8d8]"
                        onClick={() => transfer.dismiss()}
                    >
                        Dismiss
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className="pointer-events-auto flex max-w-xs flex-col gap-2 rounded-2xl border border-[#ddd3c0] bg-paper p-3 shadow-xl">
            <span className="text-xs font-semibold text-ink">
                {flow.phase === 'awaiting-wallet' ? 'Confirm in wallet' : 'Waiting for confirmation'}
            </span>
            <span className="text-xs leading-relaxed text-bark">
                {flow.phase === 'awaiting-wallet'
                    ? 'Your transfer is waiting for wallet confirmation.'
                    : 'Your transfer was submitted and is waiting for confirmation on Ethereum Sepolia.'}
            </span>
            {flow.replacementDetected && (
                <span className="text-xs leading-relaxed text-amber-800">
                    A replacement transaction was detected; still waiting for confirmation.
                </span>
            )}
            {flow.confirmationTimedOut && (
                <span className="text-xs leading-relaxed text-amber-800">
                    Confirmation is taking longer than usual. Still watching for the receipt.
                </span>
            )}
            <TransferLinks flow={flow} />
            <div className="flex justify-end">
                <Button
                    variant="ghost"
                    size="xs"
                    className="cursor-pointer rounded-lg border border-[#ddd3c0] bg-cream/60 px-2.5 py-1.5 text-xs font-medium text-ink hover:bg-[#f0e8d8]"
                    onClick={() => transfer.show()}
                >
                    Show details
                </Button>
            </div>
        </div>
    );
}

function SendEthPanel({ transfer, flow }: SendEthPanelProps) {
    const {
        address,
        chain,
        connectors,
        connectTo,
        switchToSepolia,
        pendingConnectorId,
        isConnected,
        isSwitchingChain,
        connectError,
        switchError,
        clearError,
    } = useWallet();
    const {
        data: balance,
        isPending: balancePending,
        isError: balanceError,
    } = useBalance({
        address,
        chainId: sepolia.id,
    });
    const [recipient, setRecipient] = useState(flow.params.recipient ?? '');
    const [amountEth, setAmountEth] = useState(flow.params.amountEth ?? '');

    const validation = useMemo(() => validateTransferInput(recipient, amountEth), [recipient, amountEth]);
    const amountExceedsBalance = validation.ok && balance !== undefined && validation.value > balance.value;
    const showValidationError =
        !validation.ok && (recipient.trim().length > 0 || amountEth.trim().length > 0) ? validation.error : null;
    const showBalanceError = amountExceedsBalance ? 'Amount exceeds your Ethereum Sepolia balance.' : null;

    const copy = panelCopy(flow);

    let balanceText = 'Connect a wallet to check your Ethereum Sepolia balance.';
    if (address) {
        if (balancePending) {
            balanceText = 'Loading Ethereum Sepolia balance...';
        } else if (balanceError) {
            balanceText = 'Could not load Ethereum Sepolia balance.';
        } else if (balance) {
            balanceText = `Ethereum Sepolia balance: ${Number(formatUnits(balance.value, balance.decimals)).toFixed(4)} ETH`;
        } else {
            balanceText = 'Ethereum Sepolia balance unavailable.';
        }
    }

    const canSubmit = flow.phase === 'editing' && validation.ok && !amountExceedsBalance;

    return (
        <div className="flex flex-col gap-4">
            <DialogHeader>
                <DialogTitle className="text-lg font-semibold text-ink">{copy.title}</DialogTitle>
                <DialogDescription className="text-xs leading-relaxed text-bark">{copy.description}</DialogDescription>
            </DialogHeader>

            {flow.terminal ? (
                <div className="flex flex-col gap-3">
                    <OutcomeDetails flow={flow} />
                    <div className="flex justify-end">
                        <Button
                            variant="ghost"
                            className="cursor-pointer rounded-lg border border-[#ddd3c0] bg-cream/60 px-3 py-2 text-xs font-medium text-ink hover:bg-[#f0e8d8]"
                            onClick={() => transfer.dismiss()}
                        >
                            Close
                        </Button>
                    </div>
                </div>
            ) : flow.phase === 'connecting' ? (
                <div className="flex flex-col gap-3">
                    <div className="flex flex-col gap-2">
                        {connectors.length === 0 ? (
                            <p className="rounded-xl border border-[#ddd3c0] bg-cream/60 p-3 text-xs leading-relaxed text-[#6f6455]">
                                No wallet detected. Install MetaMask, Rabby, or another browser wallet to continue.
                            </p>
                        ) : (
                            connectors.map((connector) => {
                                const pending = pendingConnectorId === connector.uid;
                                return (
                                    <Button
                                        key={connector.uid}
                                        variant="ghost"
                                        className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-[#ddd3c0] bg-white/70 px-3 py-4 text-sm font-medium text-ink hover:border-forest/40 hover:bg-[#eef3e6] hover:text-forest-deep"
                                        onClick={() => {
                                            clearError();
                                            connectTo(connector);
                                        }}
                                        disabled={pending}
                                    >
                                        <span className="flex items-center gap-3">
                                            {connector.icon ? (
                                                // biome-ignore lint/performance/noImgElement: wallet icons are inline data URIs, not optimizable remote images
                                                <img
                                                    src={connector.icon}
                                                    alt=""
                                                    className="size-5"
                                                    aria-hidden="true"
                                                />
                                            ) : null}
                                            {connector.name}
                                        </span>
                                        {pending ? <span className="text-xs text-bark">connecting…</span> : null}
                                    </Button>
                                );
                            })
                        )}
                        {connectError ? (
                            <p className="rounded-xl border border-[#e2c4b4] bg-[#fbf1ea] p-3 text-xs leading-relaxed text-terracotta">
                                {connectError.message}
                            </p>
                        ) : null}
                    </div>
                    <div className="flex justify-end">
                        <Button
                            variant="ghost"
                            className="cursor-pointer rounded-lg border border-[#ddd3c0] bg-cream/60 px-3 py-2 text-xs font-medium text-ink hover:bg-[#f0e8d8]"
                            onClick={() => transfer.cancelOrHide()}
                        >
                            Cancel
                        </Button>
                    </div>
                </div>
            ) : flow.phase === 'switching-chain' ? (
                <div className="flex flex-col gap-3">
                    <p className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs leading-relaxed font-medium text-amber-800">
                        {chain?.name
                            ? `Your wallet is on ${chain.name}. Switch to Ethereum Sepolia to send ETH.`
                            : 'Switch to Ethereum Sepolia to send ETH.'}
                    </p>
                    {switchError ? (
                        <p className="rounded-xl border border-[#e2c4b4] bg-[#fbf1ea] p-3 text-xs leading-relaxed text-terracotta">
                            {switchError.message}
                        </p>
                    ) : null}
                    <Button
                        variant="ghost"
                        className="cursor-pointer justify-center rounded-xl border border-amber-400 bg-amber-100/60 px-3 py-2.5 text-sm font-medium text-amber-900 hover:bg-amber-100 hover:text-amber-900"
                        onClick={() => {
                            clearError();
                            switchToSepolia();
                        }}
                        disabled={isSwitchingChain}
                    >
                        {isSwitchingChain ? 'Switching…' : 'Switch to Ethereum Sepolia'}
                    </Button>
                    <div className="flex justify-end">
                        <Button
                            variant="ghost"
                            className="cursor-pointer rounded-lg border border-[#ddd3c0] bg-cream/60 px-3 py-2 text-xs font-medium text-ink hover:bg-[#f0e8d8]"
                            onClick={() => transfer.cancelOrHide()}
                        >
                            Cancel
                        </Button>
                    </div>
                </div>
            ) : flow.phase === 'awaiting-wallet' ? (
                <div className="flex flex-col gap-3">
                    <p className="rounded-xl border border-[#ddd3c0] bg-cream/60 p-3 text-xs leading-relaxed text-bark">
                        Confirm the transfer in your wallet. You can hide this panel and the transaction will continue,
                        but it cannot be cancelled from here once submitted.
                    </p>
                    <div className="flex justify-end">
                        <Button
                            variant="ghost"
                            className="cursor-pointer rounded-lg border border-[#ddd3c0] bg-cream/60 px-3 py-2 text-xs font-medium text-ink hover:bg-[#f0e8d8]"
                            onClick={() => transfer.cancelOrHide()}
                        >
                            Hide
                        </Button>
                    </div>
                </div>
            ) : flow.phase === 'confirming' ? (
                <div className="flex flex-col gap-3">
                    <div className="flex flex-col gap-2 rounded-xl border border-[#ddd3c0] bg-cream/60 p-3 text-xs leading-relaxed text-bark">
                        <span>
                            Waiting for confirmation on Ethereum Sepolia. You can hide this panel; confirmation
                            continues.
                        </span>
                        {flow.replacementDetected ? (
                            <span className="text-amber-800">
                                A replacement transaction was detected; waiting for the mined receipt.
                            </span>
                        ) : null}
                        {flow.confirmationTimedOut ? (
                            <span className="text-amber-800">
                                Confirmation is taking longer than usual. Still watching for the receipt.
                            </span>
                        ) : null}
                    </div>
                    <TransferLinks flow={flow} />
                    <div className="flex justify-end">
                        <Button
                            variant="ghost"
                            className="cursor-pointer rounded-lg border border-[#ddd3c0] bg-cream/60 px-3 py-2 text-xs font-medium text-ink hover:bg-[#f0e8d8]"
                            onClick={() => transfer.cancelOrHide()}
                        >
                            Hide
                        </Button>
                    </div>
                </div>
            ) : (
                <form
                    className="flex flex-col gap-3"
                    onSubmit={(event) => {
                        event.preventDefault();
                        if (canSubmit) {
                            transfer.submit(recipient, amountEth);
                        }
                    }}
                >
                    <label className="flex flex-col gap-1.5 text-xs font-medium text-bark">
                        Recipient address
                        <input
                            className="rounded-xl border border-[#ddd3c0] bg-white/70 px-3 py-2.5 font-mono text-sm text-ink outline-none placeholder:text-[#9b8f7c] focus:border-forest/60"
                            value={recipient}
                            onChange={(event) => setRecipient(event.target.value)}
                            placeholder="0x..."
                            autoComplete="off"
                            spellCheck={false}
                            disabled={!isConnected}
                        />
                    </label>
                    <label className="flex flex-col gap-1.5 text-xs font-medium text-bark">
                        Amount (ETH)
                        <input
                            className="rounded-xl border border-[#ddd3c0] bg-white/70 px-3 py-2.5 text-sm text-ink outline-none placeholder:text-[#9b8f7c] focus:border-forest/60"
                            value={amountEth}
                            onChange={(event) => setAmountEth(event.target.value)}
                            placeholder="0.001"
                            inputMode="decimal"
                            autoComplete="off"
                            spellCheck={false}
                            disabled={!isConnected}
                        />
                    </label>
                    <div className="rounded-xl border border-[#ddd3c0] bg-cream/60 p-3 text-xs leading-relaxed text-bark">
                        <span>{balanceText}</span>
                    </div>
                    {showValidationError ? (
                        <p className="rounded-xl border border-[#e2c4b4] bg-[#fbf1ea] p-3 text-xs leading-relaxed text-terracotta">
                            {showValidationError}
                        </p>
                    ) : null}
                    {showBalanceError ? (
                        <p className="rounded-xl border border-[#e2c4b4] bg-[#fbf1ea] p-3 text-xs leading-relaxed text-terracotta">
                            {showBalanceError}
                        </p>
                    ) : null}
                    <div className="flex items-center justify-between gap-2">
                        <Button
                            type="button"
                            variant="ghost"
                            className="cursor-pointer rounded-lg border border-[#ddd3c0] bg-cream/60 px-3 py-2 text-xs font-medium text-ink hover:bg-[#f0e8d8]"
                            onClick={() => transfer.cancelOrHide()}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={!canSubmit}
                            className="cursor-pointer rounded-lg border border-forest bg-forest px-4 py-2 text-xs font-semibold text-paper hover:border-forest-deep hover:bg-forest-deep disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            Send ETH
                        </Button>
                    </div>
                </form>
            )}
        </div>
    );
}

export default SendEthPanel;
