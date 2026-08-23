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
                <span className="border-2 border-white/70 bg-black/50 px-3 py-1 font-mono text-xs tracking-widest text-white/70">
                    {balanceLabel}
                </span>
            </div>
            <div className="flex items-center gap-2">
                <Link
                    href="/"
                    className="pointer-events-auto border-2 border-white/70 bg-black/50 px-3 py-1 font-mono text-xs tracking-widest text-white/90 uppercase transition-colors hover:border-white hover:bg-black/70"
                >
                    Menu
                </Link>
            </div>
        </div>
    );
}

export default GameHud;
