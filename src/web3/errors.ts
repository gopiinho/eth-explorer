import type { Web3Error } from '@/game/core/web3';

interface ErrorRecord {
    code?: unknown;
    name?: unknown;
    message?: unknown;
    shortMessage?: unknown;
    details?: unknown;
    retryable?: unknown;
    originalHash?: unknown;
    hash?: unknown;
    chainId?: unknown;
    cause?: unknown;
}

function asRecord(error: unknown): ErrorRecord | null {
    return error && typeof error === 'object' ? (error as ErrorRecord) : null;
}

function readString(value: unknown): string | null {
    return typeof value === 'string' && value.length > 0 ? value : null;
}

function readMessage(record: ErrorRecord): string | null {
    const direct = readString(record.shortMessage) ?? readString(record.message) ?? readString(record.details);
    if (direct) {
        return direct;
    }
    const cause = asRecord(record.cause);
    return cause ? readMessage(cause) : null;
}

function readDetails(record: ErrorRecord): Pick<Web3Error, 'originalHash' | 'hash' | 'chainId'> {
    const originalHash = readString(record.originalHash);
    const hash = readString(record.hash);
    const chainId = typeof record.chainId === 'number' ? record.chainId : undefined;
    return {
        ...(originalHash ? { originalHash } : {}),
        ...(hash ? { hash } : {}),
        ...(chainId !== undefined ? { chainId } : {}),
    };
}

function findRejectionOrFundsIssue(record: ErrorRecord, depth: number): 'USER_REJECTED' | 'INSUFFICIENT_FUNDS' | null {
    if (depth > 3) {
        return null;
    }
    const name = (readString(record.name) ?? '').toLowerCase();
    const code = record.code;
    const message = (readMessage(record) ?? '').toLowerCase();
    if (
        code === 4001 ||
        code === '4001' ||
        code === 'ACTION_REJECTED' ||
        name.includes('userrejected') ||
        message.includes('user rejected') ||
        message.includes('user denied')
    ) {
        return 'USER_REJECTED';
    }
    if (
        name.includes('insufficientfunds') ||
        (typeof code === 'string' && code.toUpperCase().includes('INSUFFICIENT_FUNDS')) ||
        message.includes('insufficient funds') ||
        message.includes('insufficient balance')
    ) {
        return 'INSUFFICIENT_FUNDS';
    }
    const cause = asRecord(record.cause);
    return cause ? findRejectionOrFundsIssue(cause, depth + 1) : null;
}

export function normalizeWeb3Error(
    error: unknown,
    fallbackCode = 'HANDLER_ERROR',
    fallbackRetryable = false,
): Web3Error {
    const record = asRecord(error);
    if (!record) {
        return {
            code: fallbackCode,
            message: typeof error === 'string' ? error : String(error),
            retryable: fallbackRetryable,
        };
    }

    const message = readMessage(record) ?? 'Web3 request failed';
    const details = readDetails(record);
    const rejection = findRejectionOrFundsIssue(record, 0);
    if (rejection === 'USER_REJECTED') {
        return { code: 'USER_REJECTED', message, retryable: true, ...details };
    }
    if (rejection === 'INSUFFICIENT_FUNDS') {
        return { code: 'INSUFFICIENT_FUNDS', message, retryable: true, ...details };
    }

    const code = readString(record.code);
    const retryable = typeof record.retryable === 'boolean' ? record.retryable : fallbackRetryable;
    if (code && typeof record.retryable === 'boolean' && !/^\d+$/.test(code)) {
        return { code, message, retryable, ...details };
    }
    return { code: fallbackCode, message, retryable, ...details };
}
