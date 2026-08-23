import { type Address, createPublicClient, http } from 'viem';
import { holesky, sepolia } from 'viem/chains';
import { type AaveRate, ETH_UNIT, type LidoRate } from '@/game/core/web3';
import { PROTOCOLS } from './registry';

const RAY = 1e27;
const SECONDS_PER_YEAR = 365 * 24 * 3600;

function rayToApy(rate: bigint): number {
    if (rate === BigInt(0)) return 0;
    const apy = Math.expm1(Math.log1p(Number(rate) / RAY) * SECONDS_PER_YEAR) * 100;
    return Number.isFinite(apy) ? apy : 0;
}

export async function readLidoRate(): Promise<LidoRate> {
    const protocol = PROTOCOLS.lido;
    const action = protocol.actions.readRate;
    const client = createPublicClient({ chain: holesky, transport: http(protocol.rpcUrl) });
    const [pooledEther, totalShares, pooledEthByShares] = await Promise.all([
        client.readContract({
            address: action.address,
            abi: action.abi,
            functionName: 'getTotalPooledEther',
        }),
        client.readContract({
            address: action.address,
            abi: action.abi,
            functionName: 'getTotalShares',
        }),
        client.readContract({
            address: action.address,
            abi: action.abi,
            functionName: 'getPooledEthByShares',
            args: [ETH_UNIT],
        }),
    ]);
    const ethPerStEth = Number(pooledEthByShares) / 1e18;
    return {
        ethPerStEth,
        stEthPerEth: ethPerStEth === 0 ? 0 : 1 / ethPerStEth,
        pooledEther: pooledEther as bigint,
        totalShares: totalShares as bigint,
    };
}

export async function readAaveRate(): Promise<AaveRate> {
    const protocol = PROTOCOLS.aave;
    const action = protocol.actions.readRate;
    const client = createPublicClient({ chain: sepolia, transport: http(protocol.rpcUrl) });
    const data = (await client.readContract({
        address: action.address,
        abi: action.abi,
        functionName: 'getReserveData',
        args: action.args as [Address],
    })) as unknown as {
        currentLiquidityRate: bigint;
        currentVariableBorrowRate: bigint;
        currentStableBorrowRate: bigint;
        aTokenAddress: Address;
    };
    return {
        reserve: 'WETH',
        supplyApy: rayToApy(data.currentLiquidityRate),
        variableBorrowApy: rayToApy(data.currentVariableBorrowRate),
        stableBorrowApy: rayToApy(data.currentStableBorrowRate),
        aToken: data.aTokenAddress,
    };
}
