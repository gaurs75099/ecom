import { Router } from 'express';
import {
  getProduct,
  listCategories,
  listProducts,
  notifyStock,
} from '../controllers/productController.js';
import { requireAuth } from '../middleware/requireAuth.js';

export const productRouter = Router();

productRouter.get('/', listProducts);
productRouter.get('/categories', listCategories);
productRouter.post('/:id/notify-stock', requireAuth, notifyStock);
productRouter.get('/:idOrSlug', getProduct);
