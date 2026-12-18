export interface NativeTransferParams {
    recipient?: string;
    amountEth?: string;
}

export interface Web3Request {
    id: string;
    type: 'eth:send';
    params: NativeTransferParams;
}

export interface NativeTransferResult {
    status: 'success';
    originalHash: string;
    hash: string;
    chainId: number;
    from: string;
    to: string;
    valueWei: string;
    blockNumber: string;
    replacement: 'none' | 'repriced';
}

export interface Web3Error {
    code: string;
    message: string;
    retryable: boolean;
    originalHash?: string;
    hash?: string;
    chainId?: number;
}

export type Web3Result =
    | { id: string; ok: true; data: NativeTransferResult }
    | { id: string; ok: false; error: Web3Error };

export type Web3Progress =
    | { id: string; type: 'eth:send'; phase: 'submitted'; hash: string; chainId: number }
    | { id: string; type: 'eth:send'; phase: 'confirmation-timeout'; hash: string; chainId: number }
    | { id: string; type: 'eth:send'; phase: 'wallet-disconnected'; hash: string; chainId: number };

export interface InputLockEvent {
    ownerId: string;
}
