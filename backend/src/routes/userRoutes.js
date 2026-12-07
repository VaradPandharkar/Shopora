import { Router } from 'express';
import { listUsers } from '../controllers/userController.js';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';

const router = Router();

router.use(authenticateToken, requireAdmin);
router.get('/', listUsers);

export default router;
