import Link from 'next/link';
import { Button } from './ui/button';
import WalletConnect from './WalletConnect';

function MenuScreen() {
    return (
        <main className="relative flex h-screen w-screen flex-col items-center justify-center overflow-hidden bg-cream text-ink">
            <div
                className="pointer-events-none absolute inset-x-0 bottom-0 h-64 bg-[#e3ead9]"
                style={{ clipPath: 'ellipse(90% 100% at 50% 100%)' }}
                aria-hidden="true"
            />
            <div
                className="pointer-events-none absolute -bottom-24 -left-24 size-96 rounded-full bg-[#cfdcc0]"
                aria-hidden="true"
            />
            <div
                className="pointer-events-none absolute -right-16 -bottom-32 size-80 rounded-full bg-[#dbe4cc]"
                aria-hidden="true"
            />
            <div
                className="pointer-events-none absolute top-10 right-12 size-24 rounded-full bg-amber-100/80"
                aria-hidden="true"
            />

            <section className="relative z-10 flex flex-col items-center gap-6 px-4">
                <div className="flex flex-col items-center gap-3 text-center">
                    <span className="text-xs font-semibold tracking-[0.25em] text-bark uppercase">
                        Built on Ethereum
                    </span>
                    <h1 className="text-6xl font-bold tracking-tight text-forest-deep sm:text-7xl">Etheon</h1>
                </div>

                <div className="flex flex-col items-center gap-3">
                    <WalletConnect
                        triggerClassName={
                            'min-w-3xs justify-center border-forest bg-forest px-4 py-7 text-lg font-semibold text-paper rounded-2xl cursor-pointer hover:border-forest-deep hover:bg-forest-deep hover:text-paper transition-colors duration-200'
                        }
                    />
                    <span className="flex items-center gap-3 text-sm text-bark">
                        <span className="h-px w-12 bg-[#d9cfbc]" aria-hidden="true" />
                        or
                        <span className="h-px w-12 bg-[#d9cfbc]" aria-hidden="true" />
                    </span>
                    <Link href="/play">
                        <Button
                            className={
                                'min-w-3xs rounded-2xl border border-[#c9bda8] bg-paper px-4 py-7 text-lg font-semibold text-ink cursor-pointer hover:border-forest/40 hover:bg-[#f0e8d8] hover:text-forest-deep duration-200'
                            }
                            size={'lg'}
                            variant={'outline'}
                        >
                            Play
                        </Button>
                    </Link>
                </div>

                <p className="max-w-md text-center text-sm leading-relaxed text-[#5c5142]">
                    Wander a sunny little town, meet its neighbors, and connect your wallet to bring the on-chain world
                    to life.
                </p>
            </section>

            <footer className="absolute bottom-3 z-10 text-xs tracking-widest text-[#8a7d6a]">v0.1.0</footer>
        </main>
    );
}

export default MenuScreen;
