// ──────────────────────────────────────────────
// Integration Tests — User Endpoints
// ──────────────────────────────────────────────
import request from 'supertest';
import app from '../../src/app';
import {
    setupTestDb,
    cleanTestDb,
    teardownTestDb,
} from '../setup';

// Point the app at the test database
process.env.NODE_ENV = 'test';

describe('User Endpoints', () => {
    beforeAll(async () => {
        await setupTestDb();
    });

    afterEach(async () => {
        await cleanTestDb();
    });

    afterAll(async () => {
        await teardownTestDb();
    });

    // ─── POST /api/users ─────────────────────────────
    describe('POST /api/users', () => {
        it('should create a new user with balance 0', async () => {
            const res = await request(app).post('/api/users').send({
                first_name: 'John',
                last_name: 'Doe',
                email: 'john.doe@example.com',
            });

            expect(res.status).toBe(201);
            expect(res.body.success).toBe(true);
            expect(res.body.data).toMatchObject({
                first_name: 'John',
                last_name: 'Doe',
                email: 'john.doe@example.com',
            });
            // Balance must default to 0
            expect(Number(res.body.data.balance)).toBe(0);
        });

        it('should return 400 for missing required fields', async () => {
            const res = await request(app).post('/api/users').send({
                first_name: 'John',
            });

            expect(res.status).toBe(400);
            expect(res.body.success).toBe(false);
        });

        it('should return 400 for invalid email', async () => {
            const res = await request(app).post('/api/users').send({
                first_name: 'John',
                last_name: 'Doe',
                email: 'not-an-email',
            });

            expect(res.status).toBe(400);
            expect(res.body.success).toBe(false);
        });

        it('should return 409 for duplicate email', async () => {
            await request(app).post('/api/users').send({
                first_name: 'John',
                last_name: 'Doe',
                email: 'dup@example.com',
            });

            const res = await request(app).post('/api/users').send({
                first_name: 'Jane',
                last_name: 'Doe',
                email: 'dup@example.com',
            });

            expect(res.status).toBe(409);
            expect(res.body.success).toBe(false);
        });
    });

    // ─── GET /api/users/:id ──────────────────────────
    describe('GET /api/users/:id', () => {
        it('should return a user by id', async () => {
            const createRes = await request(app).post('/api/users').send({
                first_name: 'Jane',
                last_name: 'Smith',
                email: 'jane@example.com',
            });

            const userId = createRes.body.data.id;

            const res = await request(app).get(`/api/users/${userId}`);
            expect(res.status).toBe(200);
            expect(res.body.data.id).toBe(userId);
        });

        it('should return 404 for non-existent user', async () => {
            const res = await request(app).get(
                '/api/users/00000000-0000-0000-0000-000000000000'
            );
            expect(res.status).toBe(404);
        });
    });
});
