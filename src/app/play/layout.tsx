import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Ethereum Town — Play',
    description: 'Explore the Ethereum ecosystem in a neon cyberpunk district.',
};

export default function PlayLayout({ children }: { children: React.ReactNode }) {
    return children;
}
