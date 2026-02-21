// ──────────────────────────────────────────────
// Global Error Handler Middleware
// ──────────────────────────────────────────────
import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/errors';
import { ApiResponse } from '../models/interfaces';

export function errorHandler(
    err: Error,
    _req: Request,
    res: Response,
    _next: NextFunction
): void {
    // Known operational errors
    if (err instanceof AppError) {
        const response: ApiResponse = {
            success: false,
            message: err.message,
        };
        res.status(err.statusCode).json(response);
        return;
    }

    // Knex / pg duplicate-key constraint
    if ((err as any).code === '23505') {
        const response: ApiResponse = {
            success: false,
            message: 'A record with that value already exists',
        };
        res.status(409).json(response);
        return;
    }

    // Knex / pg check-constraint violation (e.g. negative balance)
    if ((err as any).code === '23514') {
        const response: ApiResponse = {
            success: false,
            message: 'Operation violates a data constraint (e.g. insufficient funds)',
        };
        res.status(400).json(response);
        return;
    }

    // Unexpected errors — log and return 500
    console.error('Unhandled error:', err);

    const response: ApiResponse = {
        success: false,
        message:
            process.env.NODE_ENV === 'production'
                ? 'Internal server error'
                : err.message,
    };

    res.status(500).json(response);
}
