import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { authConfig } from '../config/auth.config.js';
import { Session } from '../models/sessionModel.js';
import { HttpError } from '../utils/httpError.js';

export async function requireAuth(request, _response, next) {
  const header = request.headers.authorization ?? '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    next(new HttpError(401, 'UNAUTHORIZED'));
    return;
  }

  let payload;
  try {
    payload = jwt.verify(token, authConfig.jwtSecret);
  } catch (error) {
    if (error?.name === 'TokenExpiredError') {
      next(new HttpError(401, 'SESSION_EXPIRED'));
      return;
    }
    next(new HttpError(401, 'UNAUTHORIZED'));
    return;
  }

  if (!payload?.sub || !payload?.sid || !mongoose.isValidObjectId(payload.sid)) {
    next(new HttpError(401, 'SESSION_EXPIRED'));
    return;
  }

  try {
    const session = await Session.findOne({ _id: payload.sid, userId: payload.sub }).lean();
    if (!session) {
      next(new HttpError(401, 'SESSION_REVOKED'));
      return;
    }

    const touchThresholdMs = authConfig.sessionTouchMinutes * 60 * 1000;
    if (Date.now() - new Date(session.lastUsedAt).getTime() > touchThresholdMs) {
      Session.updateOne({ _id: session._id }, { $set: { lastUsedAt: new Date() } }).catch(
        (err) => console.error('Failed to touch session:', err),
      );
    }

    request.userId = payload.sub;
    request.sessionId = payload.sid;
    next();
  } catch (error) {
    next(error);
  }
}
