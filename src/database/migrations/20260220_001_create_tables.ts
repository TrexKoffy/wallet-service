import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
    // ── Users table ────────────────────────────────────────
    await knex.schema.createTable('users', (table) => {
        table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
        table.string('first_name', 100).notNullable();
        table.string('last_name', 100).notNullable();
        table.string('email', 255).notNullable().unique();
        table
            .decimal('balance', 15, 2)
            .notNullable()
            .defaultTo(0)
            .checkBetween([0, 999999999999.99]); // CHECK (balance >= 0) — DB-level guard
        table.timestamps(true, true);
    });

    // ── Transactions ledger ────────────────────────────────
    await knex.schema.createTable('transactions', (table) => {
        table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
        table
            .enum('type', ['funding', 'transfer', 'withdrawal'], {
                useNative: true,
                enumName: 'transaction_type',
            })
            .notNullable();
        table
            .enum('status', ['pending', 'completed', 'failed'], {
                useNative: true,
                enumName: 'transaction_status',
            })
            .notNullable()
            .defaultTo('pending');
        table.decimal('amount', 15, 2).notNullable();
        table.uuid('sender_id').nullable().references('id').inTable('users');
        table.uuid('receiver_id').nullable().references('id').inTable('users');
        table.string('reference', 100).notNullable().unique();
        table.string('description', 255).nullable();
        table.timestamp('created_at').defaultTo(knex.fn.now());
    });

    // ── Index for fast user-based lookups ──────────────────
    await knex.schema.raw(
        'CREATE INDEX idx_transactions_sender ON transactions (sender_id)'
    );
    await knex.schema.raw(
        'CREATE INDEX idx_transactions_receiver ON transactions (receiver_id)'
    );
}

export async function down(knex: Knex): Promise<void> {
    await knex.schema.dropTableIfExists('transactions');
    await knex.schema.dropTableIfExists('users');
    await knex.raw('DROP TYPE IF EXISTS transaction_type');
    await knex.raw('DROP TYPE IF EXISTS transaction_status');
}
