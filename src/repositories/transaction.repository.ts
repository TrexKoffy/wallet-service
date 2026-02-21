// ──────────────────────────────────────────────
// Transaction (Ledger) Repository — data-access layer
// ──────────────────────────────────────────────
import { Knex } from 'knex';
import db from '../config/database';
import {
    Transaction,
    TransactionType,
    TransactionStatus,
} from '../models/interfaces';

export class TransactionRepository {
    private db: Knex;

    constructor(database?: Knex) {
        this.db = database || db;
    }

    /** Create a transaction record inside a DB transaction */
    async create(
        data: {
            type: TransactionType;
            status: TransactionStatus;
            amount: number;
            sender_id: string | null;
            receiver_id: string | null;
            reference: string;
            description?: string;
        },
        trx?: Knex.Transaction
    ): Promise<Transaction> {
        const queryBuilder = trx
            ? trx<Transaction>('transactions')
            : this.db<Transaction>('transactions');

        const [transaction] = await queryBuilder.insert(data).returning('*');
        return transaction;
    }

    /** Find a transaction by its id */
    async findById(id: string): Promise<Transaction | undefined> {
        return this.db<Transaction>('transactions').where({ id }).first();
    }

    /** Find by unique reference */
    async findByReference(reference: string): Promise<Transaction | undefined> {
        return this.db<Transaction>('transactions').where({ reference }).first();
    }

    /** List transactions for a specific user (as sender or receiver) */
    async findByUserId(
        userId: string,
        page = 1,
        limit = 20
    ): Promise<Transaction[]> {
        return this.db<Transaction>('transactions')
            .where('sender_id', userId)
            .orWhere('receiver_id', userId)
            .orderBy('created_at', 'desc')
            .limit(limit)
            .offset((page - 1) * limit);
    }
}
