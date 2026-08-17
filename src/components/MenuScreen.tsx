import Link from 'next/link';
import { Button } from './ui/button';
import WalletConnect from './WalletConnect';

function MenuScreen() {
    return (
        <main className="relative flex h-screen w-screen flex-col items-center justify-center overflow-hidden bg-[#04010e]">
            <section className="relative z-10 flex flex-col items-center gap-6 px-4">
                <div className="flex flex-col items-center gap-2 text-center">
                    <span className="font-mono text-sm tracking-[0.4em] text-fuchsia-300 uppercase [text-shadow:0_0_8px_#ff2ec4]">
                        Built on Ethereum
                    </span>
                    <h1 className="font-mono text-6xl font-bold tracking-widest text-cyan-300 uppercase [text-shadow:0_0_12px_#00fff9,0_0_40px_#00fff9,4px_4px_0_#ff2ec4] sm:text-7xl">
                        Etheon
                    </h1>
                </div>
                <WalletConnect
                    triggerClassName={
                        'min-w-3xs justify-center px-4 py-8 text-xl border-pink-500 rounded-none cursor-pointer text-white hover:border-cyan-400 hover:text-cyan-100 transition-colors duration-200'
                    }
                />
                <span>or</span>
                <Link href="/play">
                    <Button
                        className={
                            'min-w-3xs text-xl py-8 px-4 bg-pink-500 rounded-none cursor-pointer hover:bg-cyan-400 duration-200'
                        }
                        size={'lg'}
                    >
                        Play
                    </Button>
                </Link>
                <p className="max-w-md text-center font-mono text-xs leading-relaxed text-white/45">
                    hack, trade, and build on the neon streets. connect your wallet to unlock the district&apos;s
                    on-chain life.
                </p>
            </section>
            <footer className="absolute bottom-3 z-10 font-mono text-xs tracking-widest text-cyan-200/40 [text-shadow:0_0_6px_#00fff9]">
                v0.1.0
            </footer>
        </main>
    );
}

export default MenuScreen;
