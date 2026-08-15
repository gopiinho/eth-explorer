import Link from 'next/link';

function GameHud() {
    return (
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-between p-3">
            <div className="flex items-center gap-2 border-2 border-white/70 bg-black/50 px-3 py-1 font-mono text-xs tracking-widest text-white/90">
                <span className="h-2 w-2 rounded-full bg-red-400" aria-hidden="true" />
                Not connected
            </div>
            <div className="flex items-center gap-2">
                <span className="border-2 border-white/70 bg-black/50 px-3 py-1 font-mono text-xs tracking-widest text-white/70">
                    network: —
                </span>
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
