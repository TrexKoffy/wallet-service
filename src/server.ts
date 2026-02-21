// ──────────────────────────────────────────────
// Server Entry Point
// ──────────────────────────────────────────────
import app from './app';
import { config } from './config';
import db from './config/database';

async function start(): Promise<void> {
    try {
        // Verify database connection
        await db.raw('SELECT 1');
        console.log('✅ Database connection established');

        // Run pending migrations
        await db.migrate.latest();
        console.log('✅ Migrations applied');

        app.listen(config.port, () => {
            console.log(
                `🚀 Wallet Service running on http://localhost:${config.port}`
            );
            console.log(`   Environment: ${config.nodeEnv}`);
        });
    } catch (error) {
        console.error('❌ Failed to start server:', error);
        process.exit(1);
    }
}

start();
