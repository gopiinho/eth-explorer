'use client';

import { PowerIcon, WalletIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useWallet } from '@/hooks/useWallet';
import { cn } from '@/lib/utils';

type WalletConnectProps = {
    triggerClassName?: string;
};

function WalletConnect({ triggerClassName }: WalletConnectProps) {
    const [open, setOpen] = useState(false);
    const {
        address,
        shortAddress,
        chain,
        isConnected,
        isWrongNetwork,
        connectors,
        connectTo,
        disconnect,
        switchToBase,
        pendingConnectorId,
        isSwitchingChain,
        connectError,
        clearError,
    } = useWallet();

    useEffect(() => {
        if (isConnected) setOpen(false);
    }, [isConnected]);

    useEffect(() => {
        if (open) clearError();
    }, [open, clearError]);

    const chipClasses = cn(
        'border-2 border-cyan-400/70 bg-black/50 px-3 py-1 font-mono text-xs tracking-widest text-cyan-200',
        'hover:border-cyan-300 hover:text-cyan-100 [text-shadow:0_0_6px_#00fff9]',
        triggerClassName,
    );

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            {isConnected && shortAddress ? (
                <Button variant="ghost" className={chipClasses} onClick={() => setOpen(true)}>
                    <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />
                    {shortAddress}
                </Button>
            ) : (
                <Button variant="ghost" className={chipClasses} onClick={() => setOpen(true)}>
                    <WalletIcon className="size-3.5" aria-hidden="true" />
                    Connect Wallet
                </Button>
            )}

            <DialogContent className="rounded-none border-2 border-cyan-400/60 bg-[#060213]/95 font-mono text-white shadow-[0_0_60px_rgba(0,255,249,0.15)]">
                <DialogHeader>
                    <DialogTitle className="text-xs tracking-[0.3em] text-cyan-300 uppercase">
                        {isConnected ? 'Account' : 'Connect Wallet'}
                    </DialogTitle>
                    <DialogDescription className="text-xs tracking-widest text-white/50">
                        {isConnected ? address : 'Choose a wallet to enter the district.'}
                    </DialogDescription>
                </DialogHeader>

                {isConnected ? (
                    <div className="flex flex-col gap-3">
                        {isWrongNetwork ? (
                            <div className="flex flex-col gap-2 border-2 border-amber-400/60 bg-amber-400/10 p-3">
                                <span className="text-[0.7rem] tracking-widest text-amber-200">
                                    Wrong network — switch to Base Sepolia to continue.
                                </span>
                                <Button
                                    variant="ghost"
                                    className="cursor-pointer border-2 border-amber-400/60 px-2 py-1 text-[0.7rem] tracking-widest text-amber-200 hover:bg-amber-400/20"
                                    onClick={switchToBase}
                                    disabled={isSwitchingChain}
                                >
                                    {isSwitchingChain ? 'Switching…' : `Switch to ${chain?.name ?? 'Base Sepolia'}`}
                                </Button>
                            </div>
                        ) : (
                            <div className="flex items-center gap-2 border-2 border-emerald-400/60 bg-emerald-400/10 p-3 text-[0.7rem] tracking-widest text-emerald-200">
                                <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />
                                {chain?.name} — ready
                            </div>
                        )}
                        <Button
                            variant="ghost"
                            className="cursor-pointer border-2 border-pink-500/60 px-2 py-2 text-[0.7rem] tracking-widest text-pink-300 hover:bg-pink-500/10"
                            onClick={() => disconnect()}
                        >
                            <PowerIcon className="size-3.5" aria-hidden="true" />
                            Disconnect
                        </Button>
                    </div>
                ) : (
                    <div className="flex flex-col gap-2">
                        {connectors.length === 0 ? (
                            <p className="p-3 text-xs leading-relaxed text-white/60">
                                No wallet detected. Install MetaMask, Rabby, or another browser wallet to continue.
                            </p>
                        ) : (
                            connectors.map((connector) => {
                                const pending = pendingConnectorId === connector.uid;
                                return (
                                    <Button
                                        key={connector.uid}
                                        variant="ghost"
                                        className="flex w-full cursor-pointer items-center justify-between rounded-none border-2 border-white/15 bg-white/5 px-3 py-5 tracking-widest hover:border-cyan-400/70 hover:bg-cyan-400/10 hover:text-cyan-100"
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
                                        {pending && <span className="text-[0.7rem] text-cyan-300">connecting…</span>}
                                    </Button>
                                );
                            })
                        )}
                        {connectError && (
                            <p className="border-2 border-pink-500/60 bg-pink-500/10 p-2 text-[0.7rem] leading-relaxed text-pink-300">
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
