import { Router } from 'express';
import {
  addToCart,
  clearCart,
  getCart,
  removeFromCart,
  updateCartItem,
} from '../controllers/cartController.js';
import { requireAuth } from '../middleware/requireAuth.js';

export const cartRouter = Router();

cartRouter.use(requireAuth);

cartRouter.get('/', getCart);
cartRouter.post('/items', addToCart);
cartRouter.patch('/items/:productId', updateCartItem);
cartRouter.delete('/items/:productId', removeFromCart);
cartRouter.delete('/', clearCart);
