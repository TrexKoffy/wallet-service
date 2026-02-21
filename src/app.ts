// ──────────────────────────────────────────────
// Express Application Setup
// ──────────────────────────────────────────────
import express from 'express';
import routes from './routes';
import { errorHandler } from './middlewares/errorHandler';

const app = express();

// ─── Global middleware ──────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ─── API routes ─────────────────────────────────
app.use('/api', routes);

// ─── 404 catch-all ──────────────────────────────
app.use((_req, res) => {
    res.status(404).json({
        success: false,
        message: 'Route not found',
    });
});

// ─── Global error handler (must be last) ────────
app.use(errorHandler);

export default app;
