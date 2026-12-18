import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Ethereum Town — Play',
    description: 'Explore a cozy present-day town built around the Ethereum ecosystem.',
};

export default function PlayLayout({ children }: { children: React.ReactNode }) {
    return children;
}
