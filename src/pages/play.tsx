import dynamic from 'next/dynamic';
import Head from 'next/head';
import GameHud from '@/components/GameHud';

const PhaserGame = dynamic(() => import('@/PhaserGame'), { ssr: false });

export default function Play() {
    return (
        <>
            <Head>
                <title>Ethereum Town — Play</title>
                <meta name="description" content="Explore the Ethereum ecosystem in a neon cyberpunk district." />
                <meta name="viewport" content="width=device-width, initial-scale=1" />
                <link rel="icon" href="/favicon.png" />
            </Head>
            <div className="relative h-screen w-screen overflow-hidden">
                <PhaserGame />
                <GameHud />
            </div>
        </>
    );
}
