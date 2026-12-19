'use client';

import { PowerIcon, WalletIcon } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useEffect, useId, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useGameInputLock } from '@/hooks/useGameInputLock';
import { useWallet } from '@/hooks/useWallet';
import { cn } from '@/lib/utils';

type WalletConnectProps = {
    triggerClassName?: string;
};

function WalletConnect({ triggerClassName }: WalletConnectProps) {
    const [open, setOpen] = useState(false);
    const pathname = usePathname();
    const lockId = useId();
    const isPlayRoute = pathname === '/play' || pathname.startsWith('/play/');
    useGameInputLock(open && isPlayRoute ? `wallet-dialog-${lockId}` : null);

    const {
        address,
        shortAddress,
        chain,
        isConnected,
        isWrongNetwork,
        connectors,
        connectTo,
        disconnect,
        switchToSepolia,
        pendingConnectorId,
        isSwitchingChain,
        connectError,
        switchError,
        disconnectError,
        clearError,
    } = useWallet();

    useEffect(() => {
        if (isConnected) setOpen(false);
    }, [isConnected]);

    useEffect(() => {
        if (open) clearError();
    }, [open, clearError]);

    const chipClasses = cn(
        'rounded-full border border-[#cfc4ae] bg-paper/95 px-3 py-1.5 text-xs font-medium text-ink shadow-sm backdrop-blur-sm',
        'hover:border-forest/50 hover:bg-[#f0e8d8] hover:text-forest-deep',
        triggerClassName,
    );

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            {isConnected && shortAddress ? (
                <Button variant="ghost" className={chipClasses} onClick={() => setOpen(true)}>
                    <span className="size-2 rounded-full bg-emerald-600" aria-hidden="true" />
                    {shortAddress}
                </Button>
            ) : (
                <Button variant="ghost" className={chipClasses} onClick={() => setOpen(true)}>
                    <WalletIcon className="size-3.5" aria-hidden="true" />
                    Connect Wallet
                </Button>
            )}

            <DialogContent className="rounded-2xl border border-[#ddd3c0] bg-paper text-ink shadow-xl">
                <DialogHeader>
                    <DialogTitle className="text-lg font-semibold text-ink">
                        {isConnected ? 'Account' : 'Connect Wallet'}
                    </DialogTitle>
                    <DialogDescription className="text-xs break-all text-bark">
                        {isConnected ? address : 'Choose a wallet to enter town.'}
                    </DialogDescription>
                </DialogHeader>

                {isConnected ? (
                    <div className="flex flex-col gap-3">
                        {isWrongNetwork ? (
                            <div className="flex flex-col gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3">
                                <span className="text-xs leading-relaxed font-medium text-amber-800">
                                    Wrong network — switch to Ethereum Sepolia to continue.
                                </span>
                                <Button
                                    variant="ghost"
                                    className="cursor-pointer justify-start rounded-lg border border-amber-400 bg-amber-100/60 px-3 py-2 text-xs font-medium text-amber-900 hover:bg-amber-100 hover:text-amber-900"
                                    onClick={switchToSepolia}
                                    disabled={isSwitchingChain}
                                >
                                    {isSwitchingChain ? 'Switching…' : 'Switch to Ethereum Sepolia'}
                                </Button>
                                {switchError ? (
                                    <p className="text-xs leading-relaxed text-terracotta">{switchError.message}</p>
                                ) : null}
                            </div>
                        ) : (
                            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
                                <span className="size-2 rounded-full bg-emerald-600" aria-hidden="true" />
                                {chain?.name} — ready
                            </div>
                        )}
                        <Button
                            variant="ghost"
                            className="cursor-pointer justify-start rounded-lg border border-[#e2c4b4] bg-[#fbf1ea] px-3 py-2 text-xs font-medium text-terracotta hover:bg-[#f6e3d7] hover:text-terracotta"
                            onClick={() => disconnect()}
                        >
                            <PowerIcon className="size-3.5" aria-hidden="true" />
                            Disconnect
                        </Button>
                        {disconnectError ? (
                            <p className="rounded-xl border border-[#e2c4b4] bg-[#fbf1ea] p-3 text-xs leading-relaxed text-terracotta">
                                {disconnectError.message}
                            </p>
                        ) : null}
                    </div>
                ) : (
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
                                        onClick={() => connectTo(connector)}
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
                                            ) : (
                                                <WalletIcon className="size-5" aria-hidden="true" />
                                            )}
                                            {connector.name}
                                        </span>
                                        {pending && <span className="text-xs text-bark">connecting…</span>}
                                    </Button>
                                );
                            })
                        )}
                        {connectError && (
                            <p className="rounded-xl border border-[#e2c4b4] bg-[#fbf1ea] p-3 text-xs leading-relaxed text-terracotta">
                                {connectError.message}
                            </p>
                        )}
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}

export default WalletConnect;
