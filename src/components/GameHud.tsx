'use client';

import Link from 'next/link';
import { formatUnits } from 'viem';
import { useBalance } from 'wagmi';
import { useWallet } from '@/hooks/useWallet';
import { useWeb3Bridge } from '@/hooks/useWeb3Bridge';
import WalletConnect from './WalletConnect';

function GameHud() {
    const { address } = useWallet();
    const { data: balance } = useBalance({ address });
    useWeb3Bridge();

    const balanceLabel = balance
        ? `${Number(formatUnits(balance.value, balance.decimals)).toFixed(4)} ETH`
        : '0.0000 ETH';

    return (
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-between p-3">
            <div className="flex items-center gap-2">
                <WalletConnect triggerClassName="pointer-events-auto" />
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
