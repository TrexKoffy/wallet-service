// ──────────────────────────────────────────────
// Integration Tests — Wallet (Transfer & Withdraw)
// ──────────────────────────────────────────────
import request from 'supertest';
import app from '../../src/app';
import {
    setupTestDb,
    cleanTestDb,
    teardownTestDb,
    createTestUser,
} from '../setup';

process.env.NODE_ENV = 'test';

describe('Wallet Endpoints', () => {
    beforeAll(async () => {
        await setupTestDb();
    });

    afterEach(async () => {
        await cleanTestDb();
    });

    afterAll(async () => {
        await teardownTestDb();
    });

    // ─── POST /api/wallet/fund ──────────────────────
    describe('POST /api/wallet/fund', () => {
        it('should fund a user account', async () => {
            const user = await createTestUser();

            const res = await request(app)
                .post('/api/wallet/fund')
                .set('Authorization', `Bearer ${user.id}`)
                .send({ amount: 1000 });

            expect(res.status).toBe(201);
            expect(res.body.success).toBe(true);
            expect(res.body.data.type).toBe('funding');
            expect(Number(res.body.data.amount)).toBe(1000);

            // Verify balance updated
            const balanceRes = await request(app)
                .get('/api/wallet/balance')
                .set('Authorization', `Bearer ${user.id}`);

            expect(Number(balanceRes.body.data.balance)).toBe(1000);
        });

        it('should return 400 for zero or negative amount', async () => {
            const user = await createTestUser();

            const res = await request(app)
                .post('/api/wallet/fund')
                .set('Authorization', `Bearer ${user.id}`)
                .send({ amount: -50 });

            expect(res.status).toBe(400);
            expect(res.body.success).toBe(false);
        });

        it('should return 401 without authorization header', async () => {
            const res = await request(app)
                .post('/api/wallet/fund')
                .send({ amount: 100 });

            expect(res.status).toBe(401);
        });
    });

    // ─── POST /api/wallet/transfer ──────────────────
    describe('POST /api/wallet/transfer', () => {
        it('should transfer funds from sender to receiver', async () => {
            const sender = await createTestUser({
                email: 'sender@test.com',
                balance: 5000,
            });
            const receiver = await createTestUser({
                email: 'receiver@test.com',
                balance: 500,
            });

            const res = await request(app)
                .post('/api/wallet/transfer')
                .set('Authorization', `Bearer ${sender.id}`)
                .send({
                    receiver_id: receiver.id,
                    amount: 2000,
                    description: 'Test transfer',
                });

            expect(res.status).toBe(201);
            expect(res.body.success).toBe(true);
            expect(res.body.data.type).toBe('transfer');
            expect(Number(res.body.data.amount)).toBe(2000);

            // Verify sender balance decreased
            const senderBalance = await request(app)
                .get('/api/wallet/balance')
                .set('Authorization', `Bearer ${sender.id}`);
            expect(Number(senderBalance.body.data.balance)).toBe(3000);

            // Verify receiver balance increased
            const receiverBalance = await request(app)
                .get('/api/wallet/balance')
                .set('Authorization', `Bearer ${receiver.id}`);
            expect(Number(receiverBalance.body.data.balance)).toBe(2500);
        });

        it('should return 400 for insufficient funds', async () => {
            const sender = await createTestUser({
                email: 'broke-sender@test.com',
                balance: 100,
            });
            const receiver = await createTestUser({
                email: 'lucky-receiver@test.com',
            });

            const res = await request(app)
                .post('/api/wallet/transfer')
                .set('Authorization', `Bearer ${sender.id}`)
                .send({
                    receiver_id: receiver.id,
                    amount: 500,
                });

            expect(res.status).toBe(400);
            expect(res.body.success).toBe(false);
            expect(res.body.message).toContain('Insufficient funds');

            // Verify sender balance unchanged
            const senderBalance = await request(app)
                .get('/api/wallet/balance')
                .set('Authorization', `Bearer ${sender.id}`);
            expect(Number(senderBalance.body.data.balance)).toBe(100);
        });

        it('should return 400 when transferring to yourself', async () => {
            const user = await createTestUser({
                email: 'selfie@test.com',
                balance: 1000,
            });

            const res = await request(app)
                .post('/api/wallet/transfer')
                .set('Authorization', `Bearer ${user.id}`)
                .send({
                    receiver_id: user.id,
                    amount: 100,
                });

            expect(res.status).toBe(400);
            expect(res.body.message).toContain('Cannot transfer to yourself');
        });

        it('should return 404 when receiver does not exist', async () => {
            const sender = await createTestUser({
                email: 'valid-sender@test.com',
                balance: 1000,
            });

            const res = await request(app)
                .post('/api/wallet/transfer')
                .set('Authorization', `Bearer ${sender.id}`)
                .send({
                    receiver_id: '00000000-0000-0000-0000-000000000000',
                    amount: 100,
                });

            expect(res.status).toBe(404);
        });

        it('should return 400 for zero amount', async () => {
            const sender = await createTestUser({
                email: 'zero-sender@test.com',
                balance: 1000,
            });
            const receiver = await createTestUser({
                email: 'zero-receiver@test.com',
            });

            const res = await request(app)
                .post('/api/wallet/transfer')
                .set('Authorization', `Bearer ${sender.id}`)
                .send({
                    receiver_id: receiver.id,
                    amount: 0,
                });

            expect(res.status).toBe(400);
        });
    });

    // ─── POST /api/wallet/withdraw ──────────────────
    describe('POST /api/wallet/withdraw', () => {
        it('should withdraw funds from a user account', async () => {
            const user = await createTestUser({
                email: 'withdrawer@test.com',
                balance: 3000,
            });

            const res = await request(app)
                .post('/api/wallet/withdraw')
                .set('Authorization', `Bearer ${user.id}`)
                .send({ amount: 1500 });

            expect(res.status).toBe(201);
            expect(res.body.success).toBe(true);
            expect(res.body.data.type).toBe('withdrawal');
            expect(Number(res.body.data.amount)).toBe(1500);

            // Verify balance
            const balanceRes = await request(app)
                .get('/api/wallet/balance')
                .set('Authorization', `Bearer ${user.id}`);
            expect(Number(balanceRes.body.data.balance)).toBe(1500);
        });

        it('should return 400 for insufficient funds on withdrawal', async () => {
            const user = await createTestUser({
                email: 'no-money@test.com',
                balance: 50,
            });

            const res = await request(app)
                .post('/api/wallet/withdraw')
                .set('Authorization', `Bearer ${user.id}`)
                .send({ amount: 200 });

            expect(res.status).toBe(400);
            expect(res.body.success).toBe(false);
            expect(res.body.message).toContain('Insufficient funds');

            // Balance should remain unchanged
            const balanceRes = await request(app)
                .get('/api/wallet/balance')
                .set('Authorization', `Bearer ${user.id}`);
            expect(Number(balanceRes.body.data.balance)).toBe(50);
        });

        it('should return 400 for negative withdrawal amount', async () => {
            const user = await createTestUser({
                email: 'neg-withdraw@test.com',
                balance: 1000,
            });

            const res = await request(app)
                .post('/api/wallet/withdraw')
                .set('Authorization', `Bearer ${user.id}`)
                .send({ amount: -100 });

            expect(res.status).toBe(400);
        });
    });

    // ─── GET /api/wallet/transactions ───────────────
    describe('GET /api/wallet/transactions', () => {
        it('should return transaction history for a user', async () => {
            const user = await createTestUser({
                email: 'history@test.com',
                balance: 0,
            });

            // Fund the account
            await request(app)
                .post('/api/wallet/fund')
                .set('Authorization', `Bearer ${user.id}`)
                .send({ amount: 5000 });

            // Withdraw
            await request(app)
                .post('/api/wallet/withdraw')
                .set('Authorization', `Bearer ${user.id}`)
                .send({ amount: 200 });

            const res = await request(app)
                .get('/api/wallet/transactions')
                .set('Authorization', `Bearer ${user.id}`);

            expect(res.status).toBe(200);
            expect(res.body.data.length).toBe(2);
        });
    });
});
