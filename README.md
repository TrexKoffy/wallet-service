# 💰 Wallet Service API

> Production-ready RESTful Wallet Service built with **Node.js**, **Express**, **TypeScript**, **KnexJS**, and **PostgreSQL**, following **Clean Architecture** (Controller → Service → Repository).

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Database Schema](#database-schema)
3. [API Endpoints](#api-endpoints)
4. [Authentication](#authentication)
5. [Concurrency & Double-Spending Prevention](#concurrency--double-spending-prevention)
6. [Getting Started](#getting-started)
7. [Running Tests](#running-tests)
8. [Project Structure](#project-structure)

---

## Architecture Overview

The codebase follows a strict **layered architecture** to separate concerns:

```
HTTP Request
    │
    ▼
┌──────────┐     ┌───────────┐     ┌──────────────┐     ┌────────┐
│  Routes  │────▶│Controllers│────▶│   Services   │────▶│  Repos │──▶ PostgreSQL
└──────────┘     └───────────┘     └──────────────┘     └────────┘
                                          │
                                   Business Logic
                                   Transactions
                                   Validations
```

| Layer | Responsibility |
|---|---|
| **Routes** | HTTP verb mapping – no logic |
| **Controllers** | Parse request, format response, delegate to services |
| **Services** | All business rules, input validation, orchestrate DB transactions |
| **Repositories** | Raw data access via KnexJS – no business logic |
| **Middlewares** | Auth extraction, global error handling |

---

## Database Schema

### `users` table

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | PK, default `gen_random_uuid()` |
| `first_name` | VARCHAR(100) | NOT NULL |
| `last_name` | VARCHAR(100) | NOT NULL |
| `email` | VARCHAR(255) | NOT NULL, UNIQUE |
| `balance` | DECIMAL(15, 2) | NOT NULL, DEFAULT 0, CHECK ≥ 0 |
| `created_at` | TIMESTAMP | DEFAULT NOW() |
| `updated_at` | TIMESTAMP | DEFAULT NOW() |

> **Note:** The `CHECK (balance >= 0)` constraint acts as a **database-level safety net**. Even if application code has a bug, PostgreSQL will reject any UPDATE that would set balance below zero.

### `transactions` table

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | PK, default `gen_random_uuid()` |
| `type` | ENUM(`funding`, `transfer`, `withdrawal`) | NOT NULL |
| `status` | ENUM(`pending`, `completed`, `failed`) | NOT NULL, DEFAULT `pending` |
| `amount` | DECIMAL(15, 2) | NOT NULL |
| `sender_id` | UUID | FK → `users.id`, NULLABLE |
| `receiver_id` | UUID | FK → `users.id`, NULLABLE |
| `reference` | VARCHAR(100) | NOT NULL, UNIQUE |
| `description` | VARCHAR(255) | NULLABLE |
| `created_at` | TIMESTAMP | DEFAULT NOW() |

**Indexes:**
- `idx_transactions_sender` on `sender_id`
- `idx_transactions_receiver` on `receiver_id`

### Entity Relationship

```
┌──────────┐          ┌────────────────┐
│  users   │          │  transactions  │
├──────────┤          ├────────────────┤
│ id (PK)  │◀────┐    │ id (PK)        │
│ balance  │     ├────│ sender_id (FK) │
│ email    │     └────│ receiver_id(FK)│
│ ...      │          │ amount         │
└──────────┘          │ type           │
                      │ reference      │
                      └────────────────┘
```

---

## API Endpoints

### Public Endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/health` | Health check |
| `POST` | `/api/users` | Create a new user (balance = 0) |
| `GET` | `/api/users` | List all users (paginated) |
| `GET` | `/api/users/:id` | Get user by ID |

### Protected Endpoints (require `Authorization: Bearer <user_id>`)

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/wallet/fund` | Deposit money |
| `POST` | `/api/wallet/transfer` | Transfer to another user |
| `POST` | `/api/wallet/withdraw` | Withdraw money |
| `GET` | `/api/wallet/balance` | Get current balance |
| `GET` | `/api/wallet/transactions` | Transaction history |

### Request / Response Examples

#### Create User
```bash
curl -X POST http://localhost:3000/api/users \
  -H "Content-Type: application/json" \
  -d '{"first_name":"John","last_name":"Doe","email":"john@example.com"}'
```
```json
{
  "success": true,
  "message": "User created successfully",
  "data": {
    "id": "a1b2c3d4-...",
    "first_name": "John",
    "last_name": "Doe",
    "email": "john@example.com",
    "balance": "0.00",
    "created_at": "2026-02-20T16:00:00.000Z"
  }
}
```

#### Fund Account
```bash
curl -X POST http://localhost:3000/api/wallet/fund \
  -H "Authorization: Bearer a1b2c3d4-..." \
  -H "Content-Type: application/json" \
  -d '{"amount": 5000}'
```

#### Transfer Funds
```bash
curl -X POST http://localhost:3000/api/wallet/transfer \
  -H "Authorization: Bearer <sender_id>" \
  -H "Content-Type: application/json" \
  -d '{"receiver_id":"<receiver_id>","amount":1000,"description":"Payment for services"}'
```

#### Withdraw
```bash
curl -X POST http://localhost:3000/api/wallet/withdraw \
  -H "Authorization: Bearer <user_id>" \
  -H "Content-Type: application/json" \
  -d '{"amount": 500}'
```

---

## Authentication

This service uses **faux token-based authentication** for the assessment:

- **Format:** `Authorization: Bearer <user_id>`
- The middleware extracts the `user_id` from the header and attaches it to `req.auth`.
- In production, this would be replaced with JWT validation (e.g., via `jsonwebtoken` or an OAuth2 provider).
- All `/api/wallet/*` routes are protected; `/api/users` routes are public.

---

## Concurrency & Double-Spending Prevention

Financial operations require **ACID guarantees**. This service implements **three layers of protection**:

### 1. Database Transactions (Atomicity)

Every wallet operation (fund, transfer, withdraw) is wrapped in a **Knex transaction**:

```typescript
return this.database.transaction(async (trx) => {
  // All operations inside here are atomic.
  // If ANY step throws, everything rolls back.
  await this.userRepo.adjustBalance(senderId, -amount, trx);
  await this.userRepo.adjustBalance(receiverId, +amount, trx);
  await this.transactionRepo.create(ledgerEntry, trx);
});
```

If the sender is debited but the receiver credit fails (for any reason — network, constraint, crash), **the entire operation rolls back**. Money never vanishes.

### 2. Pessimistic Row Locking (`SELECT … FOR UPDATE`)

Before modifying a balance, the service **locks the user row**:

```sql
SELECT * FROM users WHERE id = $1 FOR UPDATE;
```

This means:
- Concurrent transactions that try to read the same row will **wait** until the lock is released.
- No two transfers can read the same "stale" balance simultaneously.
- This prevents the classic **double-spend** race condition.

### 3. Consistent Lock Ordering (Deadlock Prevention)

For transfers involving two users, rows are always locked in **ascending UUID order**:

```typescript
const [firstId, secondId] =
  senderId < receiverId
    ? [senderId, receiverId]
    : [receiverId, senderId];

await trx('users').where({ id: firstId }).forUpdate().first();
await trx('users').where({ id: secondId }).forUpdate().first();
```

This prevents **deadlocks**: if Transaction A locks User1 then User2, and Transaction B also needs both users, it will lock them in the same order and simply wait — never creating a circular dependency.

### 4. Database-Level CHECK Constraint

```sql
balance DECIMAL(15, 2) CHECK (balance >= 0)
```

Even if application-level checks are bypassed, PostgreSQL will **reject** any update that would result in a negative balance, returning error code `23514`.

---

## Getting Started

### Prerequisites

- **Node.js** ≥ 18
- **PostgreSQL** ≥ 14
- **npm** ≥ 9

### 1. Clone & Install

```bash
git clone <repo-url>
cd wallet-service
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env
# Edit .env with your PostgreSQL credentials
```

### 3. Create the Database

```sql
-- In psql or your preferred client:
CREATE DATABASE wallet_service;
CREATE DATABASE wallet_service_test;  -- for running tests
```

### 4. Run Migrations

```bash
npm run migrate
```

### 5. Start the Server

```bash
# Development (with ts-node)
npm run dev

# Production
npm run build
npm start
```

The server will start on `http://localhost:3000` by default.

---

## Running Tests

Tests are **integration tests** that run against a real PostgreSQL database to validate actual transaction behaviour and locking.

```bash
# Create the test database first
# psql -c 'CREATE DATABASE wallet_service_test;'

# Run all tests
npm test

# Verbose output
npm run test:verbose
```

### What the Tests Cover

| Test Suite | Scenarios |
|---|---|
| **User Endpoints** | Create user (201), missing fields (400), invalid email (400), duplicate email (409), get user (200), user not found (404) |
| **Fund** | Successful funding (201), negative amount (400), no auth (401) |
| **Transfer** | Successful transfer (201), insufficient funds (400), self-transfer (400), missing receiver (404), zero amount (400) |
| **Withdraw** | Successful withdrawal (201), insufficient funds (400), negative amount (400) |
| **History** | Verify transaction list after multiple operations |

---

## Project Structure

```
wallet-service/
├── src/
│   ├── config/
│   │   ├── database.ts          # Knex singleton instance
│   │   └── index.ts             # App configuration from env
│   ├── controllers/
│   │   ├── user.controller.ts   # HTTP ↔ UserService bridge
│   │   └── wallet.controller.ts # HTTP ↔ WalletService bridge
│   ├── database/
│   │   └── migrations/
│   │       └── 20260220_001_create_tables.ts
│   ├── middlewares/
│   │   ├── auth.ts              # Faux token auth
│   │   └── errorHandler.ts      # Global error handler
│   ├── models/
│   │   └── interfaces.ts        # All TypeScript interfaces & enums
│   ├── repositories/
│   │   ├── user.repository.ts   # User data access
│   │   └── transaction.repository.ts
│   ├── routes/
│   │   ├── index.ts             # Root router
│   │   ├── user.routes.ts
│   │   └── wallet.routes.ts
│   ├── services/
│   │   ├── user.service.ts      # User business logic
│   │   └── wallet.service.ts    # Fund / Transfer / Withdraw logic
│   ├── utils/
│   │   └── errors.ts            # Custom error classes
│   ├── app.ts                   # Express setup
│   └── server.ts                # Entry point
├── tests/
│   ├── integration/
│   │   ├── user.test.ts
│   │   └── wallet.test.ts
│   └── setup.ts                 # Test DB helpers
├── .env.example
├── .gitignore
├── jest.config.ts
├── knexfile.ts
├── package.json
├── README.md
└── tsconfig.json
```

---

## HTTP Status Codes

| Code | Usage |
|---|---|
| `200` | Successful retrieval |
| `201` | Successful creation (user, transaction) |
| `400` | Bad request (validation, insufficient funds) |
| `401` | Missing / invalid auth header |
| `404` | Resource not found |
| `409` | Conflict (duplicate email) |
| `500` | Unexpected server error |

---

## License

ISC
