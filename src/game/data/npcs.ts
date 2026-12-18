export const STREET_LINES: string[][] = [
    ["Lovely day in town, isn't it?", 'The plaza fountain is always running.'],
    ['The bank on the corner helps folks send ETH.', 'Step up to the counter and they will walk you through it.'],
    ["Everything's an NFT these days. Even my lunch.", 'The marketplace opens soon.'],
    ['Quiet sector. Good for miners, bad for gossip.', 'They say the bank vault runs on pure gas.'],
    ['I traded my left shoe for a memecoin once.', 'No regrets.'],
    ['The plaza fountain is fed by transaction fees.', 'Do not drink from it.'],
    ['My aunt runs a validator. Very stable life.', 'She still calls me every Sunday.'],
];

export const INTERIOR_NPCS: Record<string, { lines: string[] }> = {
    bank: {
        lines: [
            'Welcome to the Town Bank.',
            'The ledger runs on ETH. Everything else is noise.',
            'Need to send ETH? I can walk you through a transfer.',
        ],
    },
    exchange: {
        lines: [
            'Welcome to the Exchange.',
            'The counters are quiet today.',
            'Nothing to trade right now. Come back later.',
        ],
    },
};
