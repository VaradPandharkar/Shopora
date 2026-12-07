import { Router } from 'express';
import {
  cancelMyOrder,
  createOrder,
  getOrderById,
  listAllOrders,
  listMyOrders,
  updateOrderStatus,
} from '../controllers/orderController.js';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';

const router = Router();

router.use(authenticateToken);

router.post('/', createOrder);
router.get('/my', listMyOrders);
router.patch('/:id/cancel', cancelMyOrder);
router.get('/', requireAdmin, listAllOrders);
router.get('/:id', getOrderById);
router.patch('/:id/status', requireAdmin, updateOrderStatus);

export default router;
