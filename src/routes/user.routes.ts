import { Router } from 'express';
import { UserController } from '../controllers/user.controller';
import { UserService } from '../services/user.service';
import { UserRepository } from '../repositories/user.repository';

const router = Router();

// Wire up dependencies
const userRepo = new UserRepository();
const userService = new UserService(userRepo);
const userController = new UserController(userService);

// Public routes — no auth required to create an account
router.post('/', userController.create);
router.get('/', userController.getAll);
router.get('/:id', userController.getById);

export default router;
