import dynamic from 'next/dynamic';
import { Inter } from 'next/font/google';
import Head from 'next/head';
import styles from '@/styles/Home.module.css';

const inter = Inter({ subsets: ['latin'] });

const AppWithoutSSR = dynamic(() => import('@/App'), { ssr: false });

export default function Home() {
    return (
        <>
            <Head>
                <title>Phaser Nextjs Template</title>
                <meta name="description" content="Explore the Ethereum ecosystem in a cozy pixel-art town." />
                <meta name="viewport" content="width=device-width, initial-scale=1" />
                <link rel="icon" href="/favicon.png" />
            </Head>
            <main className={`${styles.main} ${inter.className}`}>
                <AppWithoutSSR />
            </main>
        </>
    );
}
