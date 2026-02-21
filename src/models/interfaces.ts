// ──────────────────────────────────────────────
// Domain Interfaces — Wallet Service
// ──────────────────────────────────────────────

/** Represents a user account in the system */
export interface User {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
    balance: number;
    created_at: Date;
    updated_at: Date;
}

/** Payload for creating a new user */
export interface CreateUserDTO {
    first_name: string;
    last_name: string;
    email: string;
}

/** All possible transaction types */
export enum TransactionType {
    FUNDING = 'funding',
    TRANSFER = 'transfer',
    WITHDRAWAL = 'withdrawal',
}

/** All possible transaction statuses */
export enum TransactionStatus {
    PENDING = 'pending',
    COMPLETED = 'completed',
    FAILED = 'failed',
}

/** Represents a ledger entry / transaction */
export interface Transaction {
    id: string;
    type: TransactionType;
    status: TransactionStatus;
    amount: number;
    sender_id: string | null;
    receiver_id: string | null;
    reference: string;
    description: string | null;
    created_at: Date;
}

/** Payload for funding an account */
export interface FundAccountDTO {
    amount: number;
}

/** Payload for a transfer between two users */
export interface TransferDTO {
    receiver_id: string;
    amount: number;
    description?: string;
}

/** Payload for a withdrawal */
export interface WithdrawDTO {
    amount: number;
}

/** Standardised API response envelope */
export interface ApiResponse<T = unknown> {
    success: boolean;
    message: string;
    data?: T;
}

/** The shape of the decoded "faux" auth token */
export interface AuthPayload {
    user_id: string;
}
