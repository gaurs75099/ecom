import { Router } from 'express';
import { authLimiter } from '../middleware/rateLimiter.js';
import { addressRouter } from './addressRoutes.js';
import { adminRouter } from './adminRoutes.js';
import { authRouter } from './authRoutes.js';
import { cartRouter } from './cartRoutes.js';
import { healthRouter } from './healthRoutes.js';
import { orderRouter } from './orderRoutes.js';
import { productRouter } from './productRoutes.js';

export const apiRouter = Router();

apiRouter.use('/health', healthRouter);
apiRouter.use('/auth', authLimiter, authRouter);
apiRouter.use('/products', productRouter);
apiRouter.use('/cart', cartRouter);
apiRouter.use('/addresses', addressRouter);
apiRouter.use('/orders', orderRouter);
apiRouter.use('/admin', adminRouter);
