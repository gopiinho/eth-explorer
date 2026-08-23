import { createConfig, http, injected } from 'wagmi';
import { baseSepolia, holesky, sepolia } from 'wagmi/chains';
import { RPC_URLS } from './registry';

export const wagmiConfig = createConfig({
    chains: [baseSepolia, holesky, sepolia],
    connectors: [injected()],
    transports: {
        [baseSepolia.id]: http(),
        [holesky.id]: http(RPC_URLS[holesky.id]),
        [sepolia.id]: http(RPC_URLS[sepolia.id]),
    },
    ssr: true,
});
