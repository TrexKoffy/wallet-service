// ──────────────────────────────────────────────
// Custom Application Errors
// ──────────────────────────────────────────────

export class AppError extends Error {
    public readonly statusCode: number;
    public readonly isOperational: boolean;

    constructor(message: string, statusCode: number, isOperational = true) {
        super(message);
        this.statusCode = statusCode;
        this.isOperational = isOperational;
        Object.setPrototypeOf(this, new.target.prototype);
        Error.captureStackTrace(this);
    }
}

export class NotFoundError extends AppError {
    constructor(resource: string) {
        super(`${resource} not found`, 404);
    }
}

export class BadRequestError extends AppError {
    constructor(message: string) {
        super(message, 400);
    }
}

export class UnauthorizedError extends AppError {
    constructor(message = 'Unauthorized') {
        super(message, 401);
    }
}

export class InsufficientFundsError extends AppError {
    constructor() {
        super('Insufficient funds', 400);
    }
}

export class DuplicateError extends AppError {
    constructor(message: string) {
        super(message, 409);
    }
}
