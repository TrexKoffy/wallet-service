// ──────────────────────────────────────────────
// Faux Token Auth Middleware
// ──────────────────────────────────────────────
// Expects:  Authorization: Bearer <user_id>
// In a real system this would be a JWT; here we
// simply extract the user_id from the header.
// ──────────────────────────────────────────────
import { Request, Response, NextFunction } from 'express';
import { UnauthorizedError } from '../utils/errors';
import { AuthPayload } from '../models/interfaces';

// Extend Express Request to carry auth info
declare global {
    namespace Express {
        interface Request {
            auth?: AuthPayload;
        }
    }
}

export function authMiddleware(
    req: Request,
    _res: Response,
    next: NextFunction
): void {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader) {
            throw new UnauthorizedError('Authorization header is required');
        }

        const parts = authHeader.split(' ');

        if (parts.length !== 2 || parts[0] !== 'Bearer') {
            throw new UnauthorizedError(
                'Authorization header must follow the format: Bearer <user_id>'
            );
        }

        const userId = parts[1];

        if (!userId || userId.trim().length === 0) {
            throw new UnauthorizedError('Invalid token: user_id is empty');
        }

        // Attach the decoded identity to the request
        req.auth = { user_id: userId };
        next();
    } catch (error) {
        next(error);
    }
}
