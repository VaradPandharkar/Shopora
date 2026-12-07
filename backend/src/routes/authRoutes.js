import { Router } from 'express';
import {
  getCurrentUser,
  login,
  register,
  updateCurrentUser,
} from '../controllers/authController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', authenticateToken, getCurrentUser);
router.put('/me', authenticateToken, updateCurrentUser);

export default router;
