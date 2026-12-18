import {
    type Address,
    type Chain,
    type Client,
    getAddress,
    type Hash,
    isAddress,
    parseEther,
    type Transaction,
    type TransactionReceipt,
    type Transport,
} from 'viem';
import { getTransaction, getTransactionReceipt } from 'viem/actions';
import { baseSepolia } from 'viem/chains';
import type { NativeTransferResult, Web3Error } from '@/game/core/web3';

export type TransferClient = Client<Transport, Chain | undefined>;

export interface TransferIntent {
    from: Address;
    to: Address;
    value: bigint;
    input: '0x';
    chainId: number;
}

export type ReplacementReason = 'cancelled' | 'replaced' | 'repriced';

export interface ReplacementRecord {
    reason: ReplacementReason;
    replacedTransaction: Transaction;
    transaction: Transaction;
    transactionReceipt: TransactionReceipt;
}

export type TransferInputResult = { ok: true; to: Address; value: bigint } | { ok: false; error: string };

export interface VerifyTransferParameters {
    intent: TransferIntent;
    receipt: TransactionReceipt;
    originalHash: Hash;
    replacement: ReplacementRecord | null;
}

export type TransferVerificationResult = { ok: true; result: NativeTransferResult } | { ok: false; error: Web3Error };

const ALLOWED_TRANSACTION_KEYS = new Set([
    'hash',
    'from',
    'to',
    'value',
    'input',
    'nonce',
    'gas',
    'gasPrice',
    'maxFeePerGas',
    'maxPriorityFeePerGas',
    'type',
    'typeHex',
    'accessList',
    'chainId',
    'blockHash',
    'blockNumber',
    'transactionIndex',
    'blockTimestamp',
    'v',
    'r',
    's',
    'yParity',
]);

const ALLOWED_TRANSACTION_TYPES = new Set<unknown>(['legacy', 'eip2930', 'eip1559']);
const ALLOWED_TYPE_HEX = new Set<unknown>(['0x0', '0x1', '0x2']);
const BLOB_EFFECT_FIELDS = [
    'blobVersionedHashes',
    'blobs',
    'kzg',
    'sidecars',
    'maxFeePerBlobGas',
    'blobGasPrice',
    'blobGasUsed',
] as const;

function sameHash(a: unknown, b: unknown): boolean {
    return typeof a === 'string' && typeof b === 'string' && a.toLowerCase() === b.toLowerCase();
}

function sameAddress(a: unknown, b: unknown): boolean {
    return typeof a === 'string' && typeof b === 'string' && a.toLowerCase() === b.toLowerCase();
}

function normalizeAccessList(value: unknown): string | null {
    if (value === undefined || value === null) {
        return '[]';
    }
    if (!Array.isArray(value)) {
        return null;
    }
    if (value.length === 0) {
        return '[]';
    }
    const entries: string[] = [];
    for (const item of value) {
        if (!item || typeof item !== 'object') {
            return null;
        }
        const record = item as { address?: unknown; storageKeys?: unknown };
        if (typeof record.address !== 'string' || !Array.isArray(record.storageKeys)) {
            return null;
        }
        const storageKeys: string[] = [];
        for (const key of record.storageKeys) {
            if (typeof key !== 'string') {
                return null;
            }
            storageKeys.push(key.toLowerCase());
        }
        entries.push(`${record.address.toLowerCase()}:${storageKeys.join(',')}`);
    }
    return entries.join('|');
}

function sameAccessList(a: unknown, b: unknown): boolean {
    const left = normalizeAccessList(a);
    const right = normalizeAccessList(b);
    return left !== null && right !== null && left === right;
}

function hasUnsupportedEffectFields(transaction: Transaction): boolean {
    const record = transaction as unknown as Record<string, unknown>;
    const authorizationList = record.authorizationList;
    if (authorizationList !== undefined && authorizationList !== null) {
        if (!Array.isArray(authorizationList) || authorizationList.length > 0) {
            return true;
        }
    }
    for (const field of BLOB_EFFECT_FIELDS) {
        const value = record[field];
        if (value !== undefined && value !== null) {
            return true;
        }
    }
    if (record.type !== undefined && !ALLOWED_TRANSACTION_TYPES.has(record.type)) {
        return true;
    }
    if (record.typeHex !== undefined && record.typeHex !== null && !ALLOWED_TYPE_HEX.has(record.typeHex)) {
        return true;
    }
    for (const [key, value] of Object.entries(record)) {
        if (value === undefined || value === null) {
            continue;
        }
        if (key === 'authorizationList' && Array.isArray(value) && value.length === 0) {
            continue;
        }
        if (!ALLOWED_TRANSACTION_KEYS.has(key)) {
            return true;
        }
    }
    return false;
}

function transactionMatchesIntent(intent: TransferIntent, transaction: Transaction): boolean {
    const record = transaction as unknown as Record<string, unknown>;
    if (intent.chainId !== baseSepolia.id) {
        return false;
    }
    if (record.chainId !== intent.chainId) {
        return false;
    }
    if (!sameAddress(record.from, intent.from)) {
        return false;
    }
    if (!sameAddress(record.to, intent.to)) {
        return false;
    }
    if (typeof record.value !== 'bigint' || record.value !== intent.value) {
        return false;
    }
    if (record.input !== '0x') {
        return false;
    }
    return true;
}

function isFeeOnlyReplacement(original: Transaction, replacement: Transaction): boolean {
    const left = original as unknown as Record<string, unknown>;
    const right = replacement as unknown as Record<string, unknown>;
    if (!sameAddress(left.from, right.from)) {
        return false;
    }
    if (typeof left.nonce !== 'number' || typeof right.nonce !== 'number' || left.nonce !== right.nonce) {
        return false;
    }
    if (!sameAddress(left.to, right.to)) {
        return false;
    }
    if (typeof left.value !== 'bigint' || typeof right.value !== 'bigint' || left.value !== right.value) {
        return false;
    }
    if (left.input !== right.input) {
        return false;
    }
    if (left.chainId !== right.chainId) {
        return false;
    }
    if (typeof left.gas !== 'bigint' || typeof right.gas !== 'bigint' || left.gas !== right.gas) {
        return false;
    }
    if (!sameAccessList(left.accessList, right.accessList)) {
        return false;
    }
    return true;
}

function buildSuccessResult(
    intent: TransferIntent,
    transaction: Transaction,
    receipt: TransactionReceipt,
    originalHash: Hash,
    replacement: 'none' | 'repriced',
): NativeTransferResult {
    const record = transaction as unknown as { from?: unknown; to?: unknown; value?: unknown };
    return {
        status: 'success',
        originalHash,
        hash: receipt.transactionHash,
        chainId: baseSepolia.id,
        from: typeof record.from === 'string' ? record.from : intent.from,
        to: typeof record.to === 'string' ? record.to : intent.to,
        valueWei: (typeof record.value === 'bigint' ? record.value : intent.value).toString(),
        blockNumber: receipt.blockNumber.toString(),
        replacement,
    };
}

export function validateTransferInput(recipient: string, amountEth: string): TransferInputResult {
    const trimmedRecipient = recipient.trim();
    if (!isAddress(trimmedRecipient)) {
        return { ok: false, error: 'Enter a valid recipient address.' };
    }
    const trimmedAmount = amountEth.trim();
    if (trimmedAmount.length === 0) {
        return { ok: false, error: 'Enter an ETH amount.' };
    }
    let value: bigint;
    try {
        value = parseEther(trimmedAmount);
    } catch {
        return { ok: false, error: 'Enter a valid ETH amount.' };
    }
    if (value <= BigInt(0)) {
        return { ok: false, error: 'Amount must be greater than 0 ETH.' };
    }
    return { ok: true, to: getAddress(trimmedRecipient), value };
}

export function createTransferIntent(from: Address, to: Address, value: bigint): TransferIntent {
    return { from, to, value, input: '0x', chainId: baseSepolia.id };
}

export async function tryGetTransactionReceipt(client: TransferClient, hash: Hash): Promise<TransactionReceipt | null> {
    try {
        const receipt = await getTransactionReceipt(client, { hash });
        return receipt as unknown as TransactionReceipt;
    } catch {
        return null;
    }
}

export async function verifyMinedTransfer(
    client: TransferClient,
    params: VerifyTransferParameters,
): Promise<TransferVerificationResult> {
    const { intent, receipt, originalHash, replacement } = params;
    const receiptHash = receipt.transactionHash;
    const receiptChainId = (receipt as TransactionReceipt & { chainId?: unknown }).chainId;

    const mismatch = (): TransferVerificationResult => ({
        ok: false,
        error: {
            code: 'CONFIRMATION_MISMATCH',
            message: 'Mined transaction does not match the confirmed transfer.',
            retryable: false,
            originalHash,
            hash: receiptHash,
            chainId: baseSepolia.id,
        },
    });

    const receiptError = (): TransferVerificationResult => ({
        ok: false,
        error: {
            code: 'RECEIPT_ERROR',
            message: 'Could not verify the transaction receipt on Base Sepolia.',
            retryable: false,
            originalHash,
            hash: receiptHash,
            chainId: baseSepolia.id,
        },
    });

    if (intent.chainId !== baseSepolia.id || (receiptChainId !== undefined && receiptChainId !== baseSepolia.id)) {
        return mismatch();
    }

    let minedTransaction: Transaction;
    try {
        minedTransaction = (await getTransaction(client, { hash: receiptHash })) as unknown as Transaction;
    } catch {
        return receiptError();
    }

    if (!sameHash((minedTransaction as unknown as Record<string, unknown>).hash, receiptHash)) {
        return receiptError();
    }
    if (receipt.status !== 'success' && receipt.status !== 'reverted') {
        return receiptError();
    }

    const reverted = (): TransferVerificationResult => ({
        ok: false,
        error: {
            code: 'TX_REVERTED',
            message: 'Transaction reverted on Base Sepolia.',
            retryable: false,
            originalHash,
            hash: receiptHash,
            chainId: baseSepolia.id,
        },
    });

    const replacedFailure = (code: 'TX_REPLACED' | 'TX_CANCELLED'): TransferVerificationResult => ({
        ok: false,
        error: {
            code,
            message:
                code === 'TX_REPLACED'
                    ? 'Transfer was replaced by a different transaction.'
                    : 'Transfer was cancelled in the wallet.',
            retryable: false,
            originalHash,
            hash: receiptHash,
            chainId: baseSepolia.id,
        },
    });

    const success = (replacementKind: 'none' | 'repriced'): TransferVerificationResult => ({
        ok: true,
        result: buildSuccessResult(intent, minedTransaction, receipt, originalHash, replacementKind),
    });

    const hashChanged = !sameHash(receiptHash, originalHash);
    if (!hashChanged) {
        if (!transactionMatchesIntent(intent, minedTransaction) || hasUnsupportedEffectFields(minedTransaction)) {
            return mismatch();
        }
        return receipt.status === 'reverted' ? reverted() : success('none');
    }

    if (!replacement) {
        return mismatch();
    }
    const originalTransaction = replacement.replacedTransaction;
    if (!sameHash(originalTransaction.hash, originalHash)) {
        return mismatch();
    }
    if (!sameHash(replacement.transaction.hash, receiptHash)) {
        return mismatch();
    }
    if (!transactionMatchesIntent(intent, originalTransaction) || hasUnsupportedEffectFields(originalTransaction)) {
        return mismatch();
    }

    const originalRecord = originalTransaction as unknown as { from?: unknown; nonce?: unknown };
    const replacementRecord = minedTransaction as unknown as { from?: unknown; nonce?: unknown };
    if (!sameAddress(originalRecord.from, replacementRecord.from)) {
        return mismatch();
    }
    if (
        typeof originalRecord.nonce !== 'number' ||
        typeof replacementRecord.nonce !== 'number' ||
        originalRecord.nonce !== replacementRecord.nonce
    ) {
        return mismatch();
    }

    switch (replacement.reason) {
        case 'cancelled':
            return replacedFailure('TX_CANCELLED');
        case 'replaced':
            return replacedFailure('TX_REPLACED');
        case 'repriced': {
            if (hasUnsupportedEffectFields(minedTransaction)) {
                return replacedFailure('TX_REPLACED');
            }
            if (!isFeeOnlyReplacement(originalTransaction, minedTransaction)) {
                return replacedFailure('TX_REPLACED');
            }
            if (!transactionMatchesIntent(intent, minedTransaction)) {
                return mismatch();
            }
            return receipt.status === 'reverted' ? reverted() : success('repriced');
        }
        default:
            return mismatch();
    }
}
