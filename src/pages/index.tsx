import Head from 'next/head';
import MenuScreen from '@/components/MenuScreen';

export default function Home() {
    return (
        <>
            <Head>
                <title>Ethereum Town</title>
                <meta name="description" content="Explore the Ethereum ecosystem in a neon cyberpunk district." />
                <meta name="viewport" content="width=device-width, initial-scale=1" />
                <link rel="icon" href="/favicon.png" />
            </Head>
            <MenuScreen />
        </>
    );
}
