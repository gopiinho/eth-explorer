export const STREET_LINES: string[][] = [
    [
        'Fresh swaps off the boat from Arbitrum.',
        'One token in, two tokens out. That is the promise.',
        'Ask me about impermanent loss. Go on. Ask.',
    ],
    ['Step right up to Aave Bank. Loans for days.', 'Collateral? Just your dreams will do.'],
    ["Everything's an NFT these days. Even my lunch.", 'The marketplace opens soon.'],
    ['Quiet sector. Good for miners, bad for gossip.', 'They say the bank vault runs on pure gas.'],
    ['I traded my left shoe for a memecoin once.', 'No regrets.'],
    ['The plaza fountain is fed by transaction fees.', 'Do not drink from it.'],
    ['My aunt runs a validator. Very stable life.', 'The staking yields, not the job.'],
];

export const INTERIOR_NPCS: Record<string, { lines: string[] }> = {
    bank: {
        lines: [
            'Welcome to Aave Bank.',
            'The ledger runs on ETH. Everything else is noise.',
            'Deposits open in a later build. For now: just look.',
        ],
    },
    exchange: {
        lines: ['Uniswap Exchange — every token finds a pool.', 'Swaps are pending arrival. Check back soon.'],
    },
};
