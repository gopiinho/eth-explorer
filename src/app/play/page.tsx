'use client';

import dynamic from 'next/dynamic';
import GameHud from '@/components/GameHud';

const PhaserGame = dynamic(() => import('@/PhaserGame'), { ssr: false });

export default function Play() {
    return (
        <div className="relative h-screen w-screen overflow-hidden">
            <PhaserGame />
            <GameHud />
        </div>
    );
}
