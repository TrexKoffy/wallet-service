import { Router, Request, Response } from 'express';
import userRoutes from './user.routes';
import walletRoutes from './wallet.routes';

const router = Router();

// Health check
router.get('/health', (_req: Request, res: Response) => {
    res.status(200).json({
        success: true,
        message: 'Wallet Service is running',
        timestamp: new Date().toISOString(),
    });
});

// Mount route groups
router.use('/users', userRoutes);
router.use('/wallet', walletRoutes);

export default router;
