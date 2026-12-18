'use client';

import Link from 'next/link';
import { formatUnits } from 'viem';
import { useBalance } from 'wagmi';
import { useWallet } from '@/hooks/useWallet';
import WalletConnect from './WalletConnect';

function GameHud() {
    const { address, chain, isConnected, isWrongNetwork } = useWallet();
    const { data: balance, isPending, isError } = useBalance({ address });

    let balanceLabel = 'Balance unavailable';
    if (!isConnected) {
        balanceLabel = 'Wallet not connected';
    } else if (isPending) {
        balanceLabel = 'Loading balance...';
    } else if (isError) {
        balanceLabel = 'Balance unavailable';
    } else if (balance) {
        balanceLabel = `${Number(formatUnits(balance.value, balance.decimals)).toFixed(4)} ETH`;
    }

    return (
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-between p-3">
            <div className="flex items-center gap-2">
                <WalletConnect triggerClassName="pointer-events-auto" />
                {isConnected && chain ? (
                    <span
                        className={`rounded-full border px-3 py-1.5 text-xs font-medium shadow-sm backdrop-blur-sm ${
                            isWrongNetwork
                                ? 'border-amber-300 bg-amber-50/90 text-amber-800'
                                : 'border-[#cfc4ae] bg-paper/90 text-ink'
                        }`}
                    >
                        {chain.name}
                    </span>
                ) : null}
                <span className="rounded-full border border-[#cfc4ae] bg-paper/90 px-3 py-1.5 text-xs font-medium text-ink shadow-sm backdrop-blur-sm">
                    {balanceLabel}
                </span>
            </div>
            <div className="flex items-center gap-2">
                <Link
                    href="/"
                    className="pointer-events-auto rounded-full border border-[#cfc4ae] bg-paper/90 px-3 py-1.5 text-xs font-semibold tracking-wide text-forest-deep uppercase shadow-sm backdrop-blur-sm transition-colors hover:border-forest/50 hover:bg-paper hover:text-forest"
                >
                    Menu
                </Link>
            </div>
        </div>
    );
}

export default GameHud;
