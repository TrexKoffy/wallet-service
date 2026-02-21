import { Knex } from 'knex';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

interface KnexConfig {
    [key: string]: Knex.Config;
}

const config: KnexConfig = {
    development: {
        client: 'pg',
        connection: {
            host: process.env.DB_HOST || 'localhost',
            port: Number(process.env.DB_PORT) || 5432,
            database: process.env.DB_NAME || 'wallet_service',
            user: process.env.DB_USER || 'postgres',
            password: process.env.DB_PASSWORD || 'postgres',
        },
        pool: { min: 2, max: 10 },
        migrations: {
            directory: path.join(__dirname, 'src', 'database', 'migrations'),
            extension: 'ts',
        },
        seeds: {
            directory: path.join(__dirname, 'src', 'database', 'seeds'),
            extension: 'ts',
        },
    },

    test: {
        client: 'pg',
        connection: {
            host: process.env.TEST_DB_HOST || 'localhost',
            port: Number(process.env.TEST_DB_PORT) || 5432,
            database: process.env.TEST_DB_NAME || 'wallet_service_test',
            user: process.env.TEST_DB_USER || 'postgres',
            password: process.env.TEST_DB_PASSWORD || 'postgres',
        },
        pool: { min: 2, max: 10 },
        migrations: {
            directory: path.join(__dirname, 'src', 'database', 'migrations'),
            extension: 'ts',
        },
    },

    production: {
        client: 'pg',
        connection: {
            host: process.env.DB_HOST,
            port: Number(process.env.DB_PORT) || 5432,
            database: process.env.DB_NAME,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            ssl: { rejectUnauthorized: false },
        },
        pool: { min: 2, max: 20 },
        migrations: {
            directory: path.join(__dirname, 'dist', 'database', 'migrations'),
        },
    },
};

export default config;
