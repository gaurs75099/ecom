import { Router } from 'express';
import { getOrder, listOrders, placeOrder } from '../controllers/orderController.js';
import { requireAuth } from '../middleware/requireAuth.js';

export const orderRouter = Router();

orderRouter.use(requireAuth);

orderRouter.get('/', listOrders);
orderRouter.get('/:id', getOrder);
orderRouter.post('/', placeOrder);
