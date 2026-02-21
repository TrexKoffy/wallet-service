import knex, { Knex } from 'knex';
import knexConfig from '../../knexfile';

const environment = process.env.NODE_ENV || 'development';
const connectionConfig = knexConfig[environment];

if (!connectionConfig) {
    throw new Error(`No Knex configuration found for environment: ${environment}`);
}

const db: Knex = knex(connectionConfig);

export default db;
