// ──────────────────────────────────────────────
// Wallet Controller — HTTP ↔ Service bridge
// ──────────────────────────────────────────────
import { Request, Response, NextFunction } from 'express';
import { WalletService } from '../services/wallet.service';
import { ApiResponse, Transaction } from '../models/interfaces';

export class WalletController {
    constructor(private walletService: WalletService) { }

    /** POST /api/wallet/fund — deposit money */
    fund = async (
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> => {
        try {
            const userId = req.auth!.user_id;
            const transaction = await this.walletService.fundAccount(userId, {
                amount: Number(req.body.amount),
            });

            const response: ApiResponse<Transaction> = {
                success: true,
                message: 'Account funded successfully',
                data: transaction,
            };

            res.status(201).json(response);
        } catch (error) {
            next(error);
        }
    };

    /** POST /api/wallet/transfer — move funds between users */
    transfer = async (
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> => {
        try {
            const senderId = req.auth!.user_id;
            const transaction = await this.walletService.transfer(senderId, {
                receiver_id: req.body.receiver_id,
                amount: Number(req.body.amount),
                description: req.body.description,
            });

            const response: ApiResponse<Transaction> = {
                success: true,
                message: 'Transfer completed successfully',
                data: transaction,
            };

            res.status(201).json(response);
        } catch (error) {
            next(error);
        }
    };

    /** POST /api/wallet/withdraw — withdraw funds */
    withdraw = async (
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> => {
        try {
            const userId = req.auth!.user_id;
            const transaction = await this.walletService.withdraw(userId, {
                amount: Number(req.body.amount),
            });

            const response: ApiResponse<Transaction> = {
                success: true,
                message: 'Withdrawal completed successfully',
                data: transaction,
            };

            res.status(201).json(response);
        } catch (error) {
            next(error);
        }
    };

    /** GET /api/wallet/balance — get current balance */
    getBalance = async (
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> => {
        try {
            const userId = req.auth!.user_id;
            const balanceData = await this.walletService.getBalance(userId);

            res.status(200).json({
                success: true,
                message: 'Balance retrieved successfully',
                data: balanceData,
            });
        } catch (error) {
            next(error);
        }
    };

    /** GET /api/wallet/transactions — transaction history */
    getTransactions = async (
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> => {
        try {
            const userId = req.auth!.user_id;
            const page = Number(req.query.page) || 1;
            const limit = Number(req.query.limit) || 20;
            const transactions =
                await this.walletService.getTransactionHistory(userId, page, limit);

            const response: ApiResponse<Transaction[]> = {
                success: true,
                message: 'Transactions retrieved successfully',
                data: transactions,
            };

            res.status(200).json(response);
        } catch (error) {
            next(error);
        }
    };
}
