export const ETH_UNIT = BigInt('1000000000000000000');

export interface Web3Request {
    id: string;
    type: string;
    params?: Record<string, unknown>;
}

export interface Web3Error {
    code: string;
    message: string;
}

export interface Web3Result {
    id: string;
    ok: boolean;
    data?: unknown;
    error?: Web3Error;
}

export interface WalletStatus {
    isConnected: boolean;
    address: string | null;
    chainId: number | null;
    chainName: string | null;
    balance: string | null;
}

export interface LidoRate {
    ethPerStEth: number;
    stEthPerEth: number;
    pooledEther: bigint;
    totalShares: bigint;
}

export interface AaveRate {
    reserve: string;
    supplyApy: number;
    variableBorrowApy: number;
    stableBorrowApy: number;
    aToken: string;
}
