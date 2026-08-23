import { type Abi, type Address, getAddress } from 'viem';
import { holesky, sepolia } from 'viem/chains';
import { ETH_UNIT } from '@/game/core/web3';

export const RPC_URLS: Record<number, string> = {
    [holesky.id]: 'https://holesky.drpc.org',
    [sepolia.id]: 'https://ethereum-sepolia-rpc.publicnode.com',
};

export interface ProtocolActionDef {
    chainId: number;
    address: Address;
    abi: Abi;
    fn: string;
    args?: unknown[];
    verified: boolean;
}

export interface ProtocolDef {
    id: 'lido' | 'aave';
    label: string;
    chainId: number;
    rpcUrl: string;
    actions: {
        readRate: ProtocolActionDef;
        writeStake?: ProtocolActionDef;
        writeSupply?: ProtocolActionDef;
    };
}

const LIDO_STETH_HOLESKY = getAddress('0x3F1c547b21f65e10480dE3ad8E19fAAC46C95034');
const AAVE_POOL_SEPOLIA = getAddress('0x6Ae43d3271ff6888e7Fc43Fd7321a503ff738951');
const AAVE_WETH_SEPOLIA = getAddress('0xC558DBdd856501FCd9aaF1E62eae57A9F0629a3c');

const LIDO_STETH_ABI = [
    {
        name: 'getTotalPooledEther',
        type: 'function',
        stateMutability: 'view',
        inputs: [],
        outputs: [{ type: 'uint256' }],
    },
    {
        name: 'getTotalShares',
        type: 'function',
        stateMutability: 'view',
        inputs: [],
        outputs: [{ type: 'uint256' }],
    },
    {
        name: 'getPooledEthByShares',
        type: 'function',
        stateMutability: 'view',
        inputs: [{ type: 'uint256' }],
        outputs: [{ type: 'uint256' }],
    },
    {
        name: 'submit',
        type: 'function',
        stateMutability: 'payable',
        inputs: [{ name: 'referral', type: 'address' }],
        outputs: [{ type: 'uint256' }],
    },
] as const;

const AAVE_POOL_ABI = [
    {
        name: 'getReservesList',
        type: 'function',
        stateMutability: 'view',
        inputs: [],
        outputs: [{ type: 'address[]' }],
    },
    {
        name: 'getReserveData',
        type: 'function',
        stateMutability: 'view',
        inputs: [{ name: 'asset', type: 'address' }],
        outputs: [
            {
                name: '',
                type: 'tuple',
                components: [
                    { name: 'configuration', type: 'uint256' },
                    { name: 'liquidityIndex', type: 'uint128' },
                    { name: 'currentLiquidityRate', type: 'uint128' },
                    { name: 'variableBorrowIndex', type: 'uint128' },
                    { name: 'currentVariableBorrowRate', type: 'uint128' },
                    { name: 'currentStableBorrowRate', type: 'uint128' },
                    { name: 'lastUpdateTimestamp', type: 'uint40' },
                    { name: 'id', type: 'uint16' },
                    { name: 'aTokenAddress', type: 'address' },
                    { name: 'stableDebtTokenAddress', type: 'address' },
                    { name: 'variableDebtTokenAddress', type: 'address' },
                    { name: 'interestRateStrategyAddress', type: 'address' },
                    { name: 'accruedToTreasury', type: 'uint128' },
                    { name: 'unbacked', type: 'uint128' },
                    { name: 'isolationModeTotalDebt', type: 'uint128' },
                ],
            },
        ],
    },
    {
        name: 'supply',
        type: 'function',
        stateMutability: 'nonpayable',
        inputs: [
            { name: 'asset', type: 'address' },
            { name: 'amount', type: 'uint256' },
            { name: 'onBehalfOf', type: 'address' },
            { name: 'referralCode', type: 'uint16' },
        ],
        outputs: [],
    },
] as const;

export const PROTOCOLS: Record<'lido' | 'aave', ProtocolDef> = {
    lido: {
        id: 'lido',
        label: 'LIDO VAULT',
        chainId: holesky.id,
        rpcUrl: RPC_URLS[holesky.id],
        actions: {
            readRate: {
                chainId: holesky.id,
                address: LIDO_STETH_HOLESKY,
                abi: LIDO_STETH_ABI,
                fn: 'getPooledEthByShares',
                args: [ETH_UNIT],
                verified: true,
            },
            writeStake: {
                chainId: holesky.id,
                address: LIDO_STETH_HOLESKY,
                abi: LIDO_STETH_ABI,
                fn: 'submit',
                args: ['0x0000000000000000000000000000000000000000'],
                verified: false,
            },
        },
    },
    aave: {
        id: 'aave',
        label: 'AAVE BANK',
        chainId: sepolia.id,
        rpcUrl: RPC_URLS[sepolia.id],
        actions: {
            readRate: {
                chainId: sepolia.id,
                address: AAVE_POOL_SEPOLIA,
                abi: AAVE_POOL_ABI,
                fn: 'getReserveData',
                args: [AAVE_WETH_SEPOLIA],
                verified: true,
            },
            writeSupply: {
                chainId: sepolia.id,
                address: AAVE_POOL_SEPOLIA,
                abi: AAVE_POOL_ABI,
                fn: 'supply',
                args: [AAVE_WETH_SEPOLIA, BigInt(0), '0x0000000000000000000000000000000000000000', 0],
                verified: false,
            },
        },
    },
};

export function getProtocol(id: 'lido' | 'aave'): ProtocolDef {
    return PROTOCOLS[id];
}
