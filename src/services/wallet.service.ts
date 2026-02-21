// ──────────────────────────────────────────────
// Wallet Service — core financial logic
// ──────────────────────────────────────────────
import { Knex } from 'knex';
import { v4 as uuidv4 } from 'uuid';
import db from '../config/database';
import { UserRepository } from '../repositories/user.repository';
import { TransactionRepository } from '../repositories/transaction.repository';
import {
    Transaction,
    TransactionType,
    TransactionStatus,
    FundAccountDTO,
    TransferDTO,
    WithdrawDTO,
} from '../models/interfaces';
import {
    NotFoundError,
    BadRequestError,
    InsufficientFundsError,
} from '../utils/errors';

export class WalletService {
    private database: Knex;

    constructor(
        private userRepo: UserRepository,
        private transactionRepo: TransactionRepository,
        database?: Knex
    ) {
        this.database = database || db;
    }

    // ─── Fund Account ────────────────────────────────────
    /**
     * Deposit money into a user's wallet.
     * Wrapped in a DB transaction so the ledger entry and
     * balance update are atomic.
     */
    async fundAccount(
        userId: string,
        data: FundAccountDTO
    ): Promise<Transaction> {
        if (!data.amount || data.amount <= 0) {
            throw new BadRequestError('Amount must be a positive number');
        }

        const user = await this.userRepo.findById(userId);
        if (!user) {
            throw new NotFoundError('User');
        }

        return this.database.transaction(async (trx) => {
            // 1. Credit the user
            await this.userRepo.adjustBalance(userId, data.amount, trx);

            // 2. Insert ledger entry
            const transaction = await this.transactionRepo.create(
                {
                    type: TransactionType.FUNDING,
                    status: TransactionStatus.COMPLETED,
                    amount: data.amount,
                    sender_id: null,
                    receiver_id: userId,
                    reference: `FND-${uuidv4().slice(0, 8).toUpperCase()}`,
                    description: 'Account funding',
                },
                trx
            );

            return transaction;
        });
    }

    // ─── Transfer ────────────────────────────────────────
    /**
     * Move funds from sender → receiver.
     * Uses SELECT … FOR UPDATE to lock both rows and prevent
     * double-spending / race conditions.
     * If anything fails the entire operation rolls back.
     */
    async transfer(
        senderId: string,
        data: TransferDTO
    ): Promise<Transaction> {
        if (!data.amount || data.amount <= 0) {
            throw new BadRequestError('Amount must be a positive number');
        }

        if (!data.receiver_id) {
            throw new BadRequestError('receiver_id is required');
        }

        if (senderId === data.receiver_id) {
            throw new BadRequestError('Cannot transfer to yourself');
        }

        // Verify both users exist before opening a transaction
        const sender = await this.userRepo.findById(senderId);
        if (!sender) {
            throw new NotFoundError('Sender');
        }

        const receiver = await this.userRepo.findById(data.receiver_id);
        if (!receiver) {
            throw new NotFoundError('Receiver');
        }

        return this.database.transaction(async (trx) => {
            // Lock rows in consistent order (lower id first) to prevent deadlocks
            const [firstId, secondId] =
                senderId < data.receiver_id
                    ? [senderId, data.receiver_id]
                    : [data.receiver_id, senderId];

            // Lock first user row
            const firstUser = await trx('users')
                .where({ id: firstId })
                .forUpdate()
                .first();

            // Lock second user row
            const secondUser = await trx('users')
                .where({ id: secondId })
                .forUpdate()
                .first();

            // Re-check sender balance under the lock
            const lockedSender =
                firstId === senderId ? firstUser : secondUser;

            if (Number(lockedSender.balance) < data.amount) {
                throw new InsufficientFundsError();
            }

            // 1. Debit sender
            await this.userRepo.adjustBalance(senderId, -data.amount, trx);

            // 2. Credit receiver
            await this.userRepo.adjustBalance(
                data.receiver_id,
                data.amount,
                trx
            );

            // 3. Record ledger entry
            const transaction = await this.transactionRepo.create(
                {
                    type: TransactionType.TRANSFER,
                    status: TransactionStatus.COMPLETED,
                    amount: data.amount,
                    sender_id: senderId,
                    receiver_id: data.receiver_id,
                    reference: `TRF-${uuidv4().slice(0, 8).toUpperCase()}`,
                    description: data.description || 'Wallet transfer',
                },
                trx
            );

            return transaction;
        });
    }

    // ─── Withdraw ────────────────────────────────────────
    /**
     * Withdraw money from a user's wallet.
     * Checks balance under a row lock.
     */
    async withdraw(
        userId: string,
        data: WithdrawDTO
    ): Promise<Transaction> {
        if (!data.amount || data.amount <= 0) {
            throw new BadRequestError('Amount must be a positive number');
        }

        const user = await this.userRepo.findById(userId);
        if (!user) {
            throw new NotFoundError('User');
        }

        return this.database.transaction(async (trx) => {
            // Lock and re-read balance
            const lockedUser = await trx('users')
                .where({ id: userId })
                .forUpdate()
                .first();

            if (Number(lockedUser.balance) < data.amount) {
                throw new InsufficientFundsError();
            }

            // 1. Debit the user
            await this.userRepo.adjustBalance(userId, -data.amount, trx);

            // 2. Record ledger entry
            const transaction = await this.transactionRepo.create(
                {
                    type: TransactionType.WITHDRAWAL,
                    status: TransactionStatus.COMPLETED,
                    amount: data.amount,
                    sender_id: userId,
                    receiver_id: null,
                    reference: `WDR-${uuidv4().slice(0, 8).toUpperCase()}`,
                    description: 'Wallet withdrawal',
                },
                trx
            );

            return transaction;
        });
    }

    // ─── Get Balance ──────────────────────────────────
    async getBalance(userId: string): Promise<{ user_id: string; balance: number }> {
        const user = await this.userRepo.findById(userId);
        if (!user) {
            throw new NotFoundError('User');
        }
        return { user_id: user.id, balance: Number(user.balance) };
    }

    // ─── Transaction History ─────────────────────────────
    async getTransactionHistory(
        userId: string,
        page?: number,
        limit?: number
    ): Promise<Transaction[]> {
        const user = await this.userRepo.findById(userId);
        if (!user) {
            throw new NotFoundError('User');
        }
        return this.transactionRepo.findByUserId(userId, page, limit);
    }
}
