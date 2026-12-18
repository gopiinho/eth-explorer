import type { Metadata } from 'next';
import '@/styles/globals.css';
import { Geist } from 'next/font/google';
import { cn } from '@/lib/utils';
import { Web3Providers } from '@/web3/Web3Providers';

const geist = Geist({ subsets: ['latin'], variable: '--font-sans' });

export const metadata: Metadata = {
    title: 'Ethereum Town',
    description: 'Explore a cozy present-day town built around the Ethereum ecosystem.',
    icons: { icon: '/favicon.png' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en" className={cn('font-sans', geist.variable)}>
            <Web3Providers>
                <body suppressHydrationWarning>{children}</body>
            </Web3Providers>
        </html>
    );
}
