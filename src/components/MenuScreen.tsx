import Link from 'next/link';

const stars = [
    { id: 's1', top: '8%', left: '12%', size: 3, delay: '0s' },
    { id: 's2', top: '14%', left: '72%', size: 2, delay: '0.8s' },
    { id: 's3', top: '22%', left: '38%', size: 2, delay: '1.6s' },
    { id: 's4', top: '9%', left: '55%', size: 3, delay: '2.4s' },
    { id: 's5', top: '28%', left: '18%', size: 2, delay: '1.2s' },
    { id: 's6', top: '18%', left: '88%', size: 2, delay: '0.4s' },
    { id: 's7', top: '34%', left: '62%', size: 3, delay: '2s' },
    { id: 's8', top: '30%', left: '84%', size: 2, delay: '1s' },
];

const buildings = [
    {
        id: 'b1',
        left: '4%',
        width: '9%',
        height: '42%',
        sign: true,
        windows: [
            { id: 'w1', top: '16%' },
            { id: 'w2', top: '34%' },
        ],
    },
    {
        id: 'b2',
        left: '15%',
        width: '13%',
        height: '62%',
        sign: false,
        windows: [
            { id: 'w1', top: '12%' },
            { id: 'w2', top: '30%' },
            { id: 'w3', top: '48%' },
        ],
    },
    { id: 'b3', left: '30%', width: '8%', height: '36%', sign: true, windows: [{ id: 'w1', top: '18%' }] },
    {
        id: 'b4',
        left: '40%',
        width: '12%',
        height: '68%',
        sign: false,
        windows: [
            { id: 'w1', top: '10%' },
            { id: 'w2', top: '28%' },
            { id: 'w3', top: '46%' },
        ],
    },
    {
        id: 'b5',
        left: '54%',
        width: '9%',
        height: '48%',
        sign: true,
        windows: [
            { id: 'w1', top: '14%' },
            { id: 'w2', top: '32%' },
        ],
    },
    {
        id: 'b6',
        left: '65%',
        width: '14%',
        height: '58%',
        sign: false,
        windows: [
            { id: 'w1', top: '10%' },
            { id: 'w2', top: '28%' },
            { id: 'w3', top: '46%' },
        ],
    },
    { id: 'b7', left: '81%', width: '8%', height: '40%', sign: true, windows: [{ id: 'w1', top: '20%' }] },
    {
        id: 'b8',
        left: '90%',
        width: '9%',
        height: '52%',
        sign: false,
        windows: [
            { id: 'w1', top: '13%' },
            { id: 'w2', top: '31%' },
        ],
    },
];

const neonStrip = 'absolute inset-x-0 top-0 h-1 bg-cyan-400 shadow-[0_0_12px_#00fff9,0_0_24px_#00fff9]';

function MenuScreen() {
    return (
        <main className="relative flex h-screen w-screen flex-col items-center justify-center overflow-hidden bg-[#04010e]">
            <div className="absolute inset-0" aria-hidden="true">
                <div className="absolute inset-0 bg-gradient-to-b from-[#05000f] via-[#1a0033] to-[#3d0a5e]" />
                <div className="absolute left-1/2 top-[24%] -translate-x-1/2">
                    <div className="h-36 w-36 rotate-45 border-2 border-cyan-300 bg-cyan-400/10 shadow-[0_0_40px_rgba(0,255,249,0.8),0_0_80px_rgba(255,46,196,0.4)]" />
                    <div className="absolute left-1/2 top-1/2 h-16 w-16 -translate-x-1/2 -translate-y-1/2 rotate-45 border border-fuchsia-400/80 bg-fuchsia-500/20 shadow-[0_0_24px_#ff2ec4]" />
                </div>
                {stars.map((star) => (
                    <div
                        key={star.id}
                        className="absolute animate-pulse rounded-full bg-cyan-100/90"
                        style={{
                            top: star.top,
                            left: star.left,
                            width: star.size,
                            height: star.size,
                            animationDelay: star.delay,
                            boxShadow: '0 0 6px #00fff9',
                        }}
                    />
                ))}
                {buildings.map((building, index) => (
                    <div
                        key={building.id}
                        className="absolute bottom-[30%] border-t-0 bg-[#0d0d24]"
                        style={{
                            left: building.left,
                            width: building.width,
                            height: building.height,
                        }}
                    >
                        <div className={neonStrip} />
                        <div className="absolute inset-x-0 top-2 h-px bg-cyan-500/30" />
                        {building.sign && (
                            <div className="absolute left-1/2 top-[12%] h-[7%] w-[46%] -translate-x-1/2 bg-fuchsia-500/80 shadow-[0_0_16px_#ff2ec4,0_0_32px_#ff2ec4]">
                                <div className="absolute inset-x-0 top-0 h-px bg-fuchsia-200/80" />
                                <div className="absolute inset-x-0 bottom-0 h-px bg-fuchsia-900/80" />
                            </div>
                        )}
                        {building.windows.map((window) => (
                            <div
                                key={`${building.id}-${window.id}`}
                                className={`absolute left-1/2 h-[6%] w-[14%] -translate-x-1/2 ${
                                    index % 2 === 0
                                        ? 'bg-cyan-300/90 shadow-[0_0_12px_#00fff9]'
                                        : 'bg-fuchsia-400/90 shadow-[0_0_12px_#ff2ec4]'
                                }`}
                                style={{ top: window.top }}
                            />
                        ))}
                    </div>
                ))}
                <div className="absolute inset-x-0 bottom-[30%] h-px bg-cyan-400 shadow-[0_0_16px_#00fff9,0_0_48px_#00fff9,0_0_96px_rgba(255,46,196,0.6)]" />
                <div
                    className="absolute inset-x-[-30%] bottom-0 h-[32%]"
                    style={{
                        backgroundImage:
                            'linear-gradient(rgba(0,255,249,0.35) 1px, transparent 1px), linear-gradient(90deg, rgba(0,255,249,0.35) 1px, transparent 1px)',
                        backgroundSize: '48px 48px',
                        transform: 'perspective(320px) rotateX(60deg)',
                        transformOrigin: 'top',
                    }}
                />
                <div
                    className="absolute inset-0 opacity-40"
                    style={{
                        backgroundImage: 'repeating-linear-gradient(0deg, transparent 0 2px, rgba(0,0,0,0.35) 2px 4px)',
                    }}
                />
            </div>
            <section className="relative z-10 flex flex-col items-center gap-6 px-4">
                <div className="flex flex-col items-center gap-2 text-center">
                    <span className="font-mono text-sm tracking-[0.4em] text-fuchsia-300 uppercase [text-shadow:0_0_8px_#ff2ec4]">
                        a neon district on the ethereum grid
                    </span>
                    <h1 className="font-mono text-6xl font-bold tracking-widest text-cyan-300 uppercase [text-shadow:0_0_12px_#00fff9,0_0_40px_#00fff9,4px_4px_0_#ff2ec4] sm:text-7xl">
                        Ethereum Town
                    </h1>
                </div>
                <Link
                    href="/play"
                    className="border-2 border-cyan-300 bg-cyan-400/10 px-12 py-4 font-mono text-2xl font-bold tracking-widest text-cyan-200 uppercase shadow-[0_0_16px_rgba(0,255,249,0.5),inset_0_0_12px_rgba(0,255,249,0.2)] transition-all hover:bg-cyan-400/20 hover:shadow-[0_0_28px_rgba(0,255,249,0.9),inset_0_0_16px_rgba(0,255,249,0.3)] active:translate-y-[2px]"
                >
                    Play
                </Link>
                <button
                    type="button"
                    className="border-2 border-fuchsia-400/70 bg-black/40 px-8 py-3 font-mono text-sm tracking-widest text-fuchsia-200 uppercase shadow-[0_0_12px_rgba(255,46,196,0.3)] transition-all hover:border-fuchsia-300 hover:bg-fuchsia-500/10 hover:shadow-[0_0_20px_rgba(255,46,196,0.7)] active:translate-y-[2px]"
                >
                    Connect Wallet
                </button>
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
