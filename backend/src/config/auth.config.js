import { env } from './env.js';

const num = (v, d) => (Number.isFinite(Number(v)) && v !== '' && v != null ? Number(v) : d);

export const authConfig = {
  maxActiveSessions: num(process.env.MAX_ACTIVE_SESSIONS, 2), // 0 = unlimited
  sessionTtlDays: num(process.env.SESSION_TTL_DAYS, 7),
  sessionTouchMinutes: 5, // how often lastUsedAt is updated
  bcryptRounds: 10,
  password: { min: 8, max: 64 },
  name: { min: 2, max: 50 },
  otp: {
    expiresMinutes: num(process.env.OTP_EXPIRES_MINUTES, 5),
    resendSeconds: num(process.env.OTP_RESEND_SECONDS, 60),
    maxAttempts: num(process.env.OTP_MAX_ATTEMPTS, 5),
  },
  rateLimit: {
    windowMinutes: num(process.env.AUTH_RATE_LIMIT_WINDOW_MINUTES, 15),
    max: num(process.env.AUTH_RATE_LIMIT_MAX, 200),
  },
  languages: ['en', 'hi'],
  defaultLanguage: 'en',
  jwtSecret: env.jwtSecret,
};
