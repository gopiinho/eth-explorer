import type { Metadata } from 'next';
import '@/styles/globals.css';
import { Web3Providers } from '@/web3/Web3Providers';

export const metadata: Metadata = {
    title: 'Ethereum Town',
    description: 'Explore the Ethereum ecosystem in a neon cyberpunk district.',
    icons: { icon: '/favicon.png' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en">
            <Web3Providers>
                <body suppressHydrationWarning>{children}</body>
            </Web3Providers>
        </html>
    );
}
