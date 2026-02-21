// ──────────────────────────────────────────────
// User Controller — HTTP ↔ Service bridge
// ──────────────────────────────────────────────
import { Request, Response, NextFunction } from 'express';
import { UserService } from '../services/user.service';
import { ApiResponse, User } from '../models/interfaces';

export class UserController {
    constructor(private userService: UserService) { }

    /** POST /api/users — create a new user account */
    create = async (
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> => {
        try {
            const user = await this.userService.createUser(req.body);

            const response: ApiResponse<User> = {
                success: true,
                message: 'User created successfully',
                data: user,
            };

            res.status(201).json(response);
        } catch (error) {
            next(error);
        }
    };

    /** GET /api/users/:id — get user details */
    getById = async (
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> => {
        try {
            const userId = req.params.id as string;
            const user = await this.userService.getUserById(userId);

            const response: ApiResponse<User> = {
                success: true,
                message: 'User retrieved successfully',
                data: user,
            };

            res.status(200).json(response);
        } catch (error) {
            next(error);
        }
    };

    /** GET /api/users — list all users */
    getAll = async (
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> => {
        try {
            const page = Number(req.query.page) || 1;
            const limit = Number(req.query.limit) || 20;
            const users = await this.userService.getAllUsers(page, limit);

            const response: ApiResponse<User[]> = {
                success: true,
                message: 'Users retrieved successfully',
                data: users,
            };

            res.status(200).json(response);
        } catch (error) {
            next(error);
        }
    };
}
