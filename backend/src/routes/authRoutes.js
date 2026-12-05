import { Router } from 'express';
import {
  changePassword,
  forgotPassword,
  getProfile,
  login,
  logout,
  logoutAll,
  me,
  register,
  resetPassword,
  sendOtp,
  updateProfile,
  verifyOtp,
} from '../controllers/authController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { uploadAvatar } from '../middleware/upload.js';

export const authRouter = Router();

authRouter.post('/register', register);
authRouter.post('/login', login);
authRouter.post('/otp/send', sendOtp);
authRouter.post('/otp/verify', verifyOtp);
authRouter.post('/password/forgot', forgotPassword);
authRouter.post('/password/reset', resetPassword);
authRouter.post('/logout', requireAuth, logout);
authRouter.post('/logout-all', requireAuth, logoutAll);
authRouter.get('/me', requireAuth, me);
authRouter.get('/profile', requireAuth, getProfile);
authRouter.patch('/profile', requireAuth, uploadAvatar, updateProfile);
authRouter.post('/change-password', requireAuth, changePassword);
