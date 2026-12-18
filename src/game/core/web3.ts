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
