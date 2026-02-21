// ──────────────────────────────────────────────
// User Repository — data-access layer
// ──────────────────────────────────────────────
import { Knex } from 'knex';
import db from '../config/database';
import { User, CreateUserDTO } from '../models/interfaces';

export class UserRepository {
    private db: Knex;

    constructor(database?: Knex) {
        this.db = database || db;
    }

    /** Insert a new user and return the created record */
    async create(data: CreateUserDTO): Promise<User> {
        const [user] = await this.db<User>('users')
            .insert({
                first_name: data.first_name,
                last_name: data.last_name,
                email: data.email.toLowerCase(),
                balance: 0,
            })
            .returning('*');

        return user;
    }

    /** Find a user by primary key */
    async findById(id: string): Promise<User | undefined> {
        return this.db<User>('users').where({ id }).first();
    }

    /** Find a user by email */
    async findByEmail(email: string): Promise<User | undefined> {
        return this.db<User>('users')
            .where({ email: email.toLowerCase() })
            .first();
    }

    /** List all users (paginated) */
    async findAll(page = 1, limit = 20): Promise<User[]> {
        return this.db<User>('users')
            .orderBy('created_at', 'desc')
            .limit(limit)
            .offset((page - 1) * limit);
    }

    /**
     * Atomically adjust a user's balance inside an existing transaction.
     * Uses SELECT … FOR UPDATE to prevent concurrent reads.
     */
    async adjustBalance(
        userId: string,
        amount: number,
        trx: Knex.Transaction
    ): Promise<User> {
        // Lock the row for the duration of this DB transaction
        const user = await trx<User>('users')
            .where({ id: userId })
            .forUpdate()
            .first();

        if (!user) {
            throw new Error(`User ${userId} not found`);
        }

        const newBalance = Number(user.balance) + amount;

        const [updated] = await trx<User>('users')
            .where({ id: userId })
            .update({ balance: newBalance, updated_at: trx.fn.now() as any })
            .returning('*');

        return updated;
    }
}
