import { Router } from 'express';
import { register, login, logout, getMe } from '../controllers/auth';
import { authenticate } from '../middleware/auth';

const router = Router();

// Routes for authentication endpoints
// Authenticate middleware is applied globally or on routes requiring state detection
router.post('/register', register);
router.post('/login', login);
router.post('/logout', logout);
router.get('/me', authenticate, getMe);

export default router;
