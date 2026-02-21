import { Router } from 'express';
import { WalletController } from '../controllers/wallet.controller';
import { WalletService } from '../services/wallet.service';
import { UserRepository } from '../repositories/user.repository';
import { TransactionRepository } from '../repositories/transaction.repository';
import { authMiddleware } from '../middlewares/auth';

const router = Router();

// Wire up dependencies
const userRepo = new UserRepository();
const transactionRepo = new TransactionRepository();
const walletService = new WalletService(userRepo, transactionRepo);
const walletController = new WalletController(walletService);

// All wallet routes require authentication
router.use(authMiddleware);

router.post('/fund', walletController.fund);
router.post('/transfer', walletController.transfer);
router.post('/withdraw', walletController.withdraw);
router.get('/balance', walletController.getBalance);
router.get('/transactions', walletController.getTransactions);

export default router;
