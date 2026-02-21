// ──────────────────────────────────────────────
// User Service — business logic
// ──────────────────────────────────────────────
import { UserRepository } from '../repositories/user.repository';
import { User, CreateUserDTO } from '../models/interfaces';
import {
    NotFoundError,
    BadRequestError,
    DuplicateError,
} from '../utils/errors';

export class UserService {
    constructor(private userRepo: UserRepository) { }

    /** Register a new user with balance = 0 */
    async createUser(data: CreateUserDTO): Promise<User> {
        if (!data.first_name || !data.last_name || !data.email) {
            throw new BadRequestError(
                'first_name, last_name, and email are required'
            );
        }

        // Basic email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(data.email)) {
            throw new BadRequestError('Invalid email format');
        }

        // Check for duplicate email
        const existing = await this.userRepo.findByEmail(data.email);
        if (existing) {
            throw new DuplicateError('A user with this email already exists');
        }

        return this.userRepo.create(data);
    }

    /** Retrieve a single user by id */
    async getUserById(id: string): Promise<User> {
        const user = await this.userRepo.findById(id);
        if (!user) {
            throw new NotFoundError('User');
        }
        return user;
    }

    /** Retrieve all users (paginated) */
    async getAllUsers(page?: number, limit?: number): Promise<User[]> {
        return this.userRepo.findAll(page, limit);
    }
}
