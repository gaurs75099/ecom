import { Router } from 'express';
import {
  createProduct,
  deleteProduct,
  getDashboard,
  getProduct,
  listOrders,
  listProducts,
  listUsers,
  updateOrderStatus,
  updateProduct,
  updateUserRole,
} from '../controllers/adminController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';
import { uploadProductImages } from '../middleware/upload.js';

export const adminRouter = Router();

adminRouter.use(requireAuth, requireRole('admin'));

adminRouter.get('/dashboard', getDashboard);
adminRouter.get('/users', listUsers);
adminRouter.patch('/users/:id/role', updateUserRole);
adminRouter.get('/products', listProducts);
adminRouter.get('/products/:id', getProduct);
adminRouter.post('/products', uploadProductImages, createProduct);
adminRouter.patch('/products/:id', uploadProductImages, updateProduct);
adminRouter.delete('/products/:id', deleteProduct);
adminRouter.get('/orders', listOrders);
adminRouter.patch('/orders/:id/status', updateOrderStatus);
