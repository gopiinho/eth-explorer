'use client';

import { Dialog, DialogContent } from '@/components/ui/dialog';
import { useGameInputLock } from '@/hooks/useGameInputLock';
import { useWeb3Bridge } from '@/hooks/useWeb3Bridge';
import SendEthPanel, { TransferStatusCard } from './SendEthPanel';

function OverlayRoot() {
    const transfer = useWeb3Bridge();
    const flow = transfer.flow;
    const terminal = flow?.terminal ?? false;
    const modalOpen = Boolean(flow?.visible && !terminal);
    useGameInputLock(modalOpen && flow ? flow.id : null);

    if (!flow) {
        return null;
    }

    return (
        <>
            {modalOpen ? (
                <Dialog
                    open={modalOpen}
                    onOpenChange={(open) => {
                        if (!open) {
                            transfer.cancelOrHide();
                        }
                    }}
                >
                    <DialogContent
                        showCloseButton={false}
                        className="rounded-2xl border border-[#ddd3c0] bg-paper text-ink shadow-xl sm:max-w-md"
                    >
                        <SendEthPanel transfer={transfer} flow={flow} />
                    </DialogContent>
                </Dialog>
            ) : null}
            {!modalOpen ? (
                <div className="pointer-events-none fixed right-3 bottom-3 z-40 flex justify-end">
                    <TransferStatusCard transfer={transfer} flow={flow} />
                </div>
            ) : null}
        </>
    );
}

export default OverlayRoot;
