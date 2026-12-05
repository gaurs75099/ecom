import jwt from 'jsonwebtoken';
import { authConfig } from '../config/auth.config.js';
import { Session } from '../models/sessionModel.js';

export async function createSession(userId, request) {
  const max = authConfig.maxActiveSessions;
  let evicted = false;

  if (max > 0) {
    const count = await Session.countDocuments({ userId });
    if (count >= max) {
      const oldest = await Session.find({ userId })
        .sort({ createdAt: 1 })
        .limit(count - max + 1)
        .select('_id')
        .lean();

      if (oldest.length > 0) {
        await Session.deleteMany({ _id: { $in: oldest.map((item) => item._id) } });
        evicted = true;
      }
    }
  }

  const ttlDays = authConfig.sessionTtlDays;
  const expiresAt = new Date(Date.now() + ttlDays * 24 * 60 * 60 * 1000);
  const userAgent = String(request?.headers?.['user-agent'] ?? '').slice(0, 512);
  const ip = String(request?.ip ?? '');

  const session = await Session.create({
    userId,
    userAgent,
    ip,
    lastUsedAt: new Date(),
    expiresAt,
  });

  const token = jwt.sign(
    { sub: String(userId), sid: session._id.toString() },
    authConfig.jwtSecret,
    { expiresIn: `${ttlDays}d` },
  );

  return { token, evicted };
}

export async function revokeSession(sid) {
  await Session.deleteOne({ _id: sid });
}

export async function revokeAllSessions(userId) {
  await Session.deleteMany({ userId });
}
