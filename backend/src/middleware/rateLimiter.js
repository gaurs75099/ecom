import rateLimit from 'express-rate-limit';
import { authConfig } from '../config/auth.config.js';
import { HttpError } from '../utils/httpError.js';

export const authLimiter = rateLimit({
  windowMs: authConfig.rateLimit.windowMinutes * 60 * 1000,
  limit: authConfig.rateLimit.max,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (_request, _response, next) => {
    next(new HttpError(429, 'TOO_MANY_REQUESTS'));
  },
});
