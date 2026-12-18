'use client';

import dynamic from 'next/dynamic';

const PhaserGame = dynamic(() => import('@/PhaserGame'), { ssr: false });
const GameHud = dynamic(() => import('@/components/GameHud'), { ssr: false });
const OverlayRoot = dynamic(() => import('@/components/OverlayRoot'), { ssr: false });

export default function Play() {
    return (
        <div className="relative h-screen w-screen overflow-hidden">
            <PhaserGame />
            <GameHud />
            <OverlayRoot />
        </div>
    );
}
