import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { AuthController } from './auth.controller';

const router = Router();
const authController = new AuthController();

router.post('/register', authController.register);
router.post('/login', authController.login);
router.get('/me', authenticate, authController.getCurrentUser);
router.get('/users', authenticate, authController.getAllUsers);

export default router;