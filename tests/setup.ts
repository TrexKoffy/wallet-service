// ──────────────────────────────────────────────
// Test Setup — shared bootstrap for integration tests
// ──────────────────────────────────────────────
import knex, { Knex } from 'knex';
import knexConfig from '../knexfile';

let testDb: Knex;

/**
 * Returns a Knex instance pointed at the test database.
 * Creates it once and reuses across test files.
 */
export function getTestDb(): Knex {
    if (!testDb) {
        const cfg = knexConfig['test'];
        if (!cfg) throw new Error('Missing "test" knex config');
        testDb = knex(cfg);
    }
    return testDb;
}

/** Run migrations, then truncate all rows */
export async function setupTestDb(): Promise<void> {
    const db = getTestDb();
    await db.migrate.latest();
}

/** Truncate all tables (order matters because of FKs) */
export async function cleanTestDb(): Promise<void> {
    const db = getTestDb();
    await db.raw('TRUNCATE TABLE transactions, users CASCADE');
}

/** Destroy the connection pool */
export async function teardownTestDb(): Promise<void> {
    const db = getTestDb();
    await db.destroy();
}

/**
 * Helper: create a user directly in the DB and return the record.
 */
export async function createTestUser(
    overrides: Partial<{
        first_name: string;
        last_name: string;
        email: string;
        balance: number;
    }> = {}
) {
    const db = getTestDb();
    const [user] = await db('users')
        .insert({
            first_name: overrides.first_name || 'Test',
            last_name: overrides.last_name || 'User',
            email:
                overrides.email ||
                `test-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`,
            balance: overrides.balance ?? 0,
        })
        .returning('*');
    return user;
}
