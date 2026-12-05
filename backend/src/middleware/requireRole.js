import { User } from '../models/userModel.js';
import { HttpError } from '../utils/httpError.js';

export function requireRole(...roles) {
  return async (request, _response, next) => {
    try {
      const user = await User.findById(request.userId).select('role').lean();
      if (!user) {
        next(new HttpError(401, 'UNAUTHORIZED'));
        return;
      }

      const role = user.role ?? 'user';
      if (!roles.includes(role)) {
        next(new HttpError(403, 'FORBIDDEN'));
        return;
      }

      request.userRole = role;
      next();
    } catch (error) {
      next(error);
    }
  };
}
