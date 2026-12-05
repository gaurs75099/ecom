import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { authConfig } from '../config/auth.config.js';
import { Address } from '../models/addressModel.js';
import { Order } from '../models/orderModel.js';
import { Otp } from '../models/otpModel.js';
import { Session } from '../models/sessionModel.js';
import { createUser, findUserByEmail, findUserById, User } from '../models/userModel.js';
import { HttpError } from '../utils/httpError.js';
import {
  assertValid,
  normalizeEmail,
  validateConfirmPassword,
  validateEmail,
  validateLoginPassword,
  validateName,
  validateOtp,
  validateRegisterPassword,
} from '../validators/authValidators.js';
import { deleteImages, uploadImages } from './imageService.js';
import { sendOtpEmail } from './mailService.js';
import { createSession, revokeAllSessions, revokeSession } from './sessionService.js';

function toPublicUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role ?? 'user',
    phone: user.phone ?? '',
    bio: user.bio ?? '',
    avatar: {
      url: user.avatar?.url ?? '',
      publicId: user.avatar?.publicId ?? '',
    },
    createdAt: user.createdAt,
  };
}

async function issueOtp(email, purpose, lang) {
  const existing = await Otp.findOne({ email, purpose }).sort({ createdAt: -1 }).lean();
  if (existing) {
    const elapsedMs = Date.now() - new Date(existing.createdAt).getTime();
    const cooldownMs = authConfig.otp.resendSeconds * 1000;
    if (elapsedMs < cooldownMs) {
      const wait = Math.ceil((cooldownMs - elapsedMs) / 1000);
      throw new HttpError(429, 'OTP_RESEND_WAIT', {
        params: { seconds: wait },
        extra: { retryAfter: wait },
      });
    }
  }

  await Otp.deleteMany({ email, purpose });

  const otp = crypto.randomInt(100000, 1000000).toString();
  const otpHash = await bcrypt.hash(otp, authConfig.bcryptRounds);
  const expiresAt = new Date(Date.now() + authConfig.otp.expiresMinutes * 60 * 1000);

  await Otp.create({
    email,
    purpose,
    otpHash,
    expiresAt,
  });

  try {
    await sendOtpEmail({ to: email, otp, purpose, lang });
  } catch (error) {
    console.error(error);
    await Otp.deleteMany({ email, purpose });
    throw new HttpError(502, 'OTP_SEND_FAILED');
  }

  return {
    email,
    expiresInSeconds: authConfig.otp.expiresMinutes * 60,
    resendAfterSeconds: authConfig.otp.resendSeconds,
  };
}

async function consumeOtp(email, purpose, otp) {
  const record = await Otp.findOne({ email, purpose }).sort({ createdAt: -1 });
  if (!record) {
    throw new HttpError(400, 'OTP_NOT_FOUND', {
      fieldErrors: { otp: 'OTP_NOT_FOUND' },
    });
  }

  if (record.expiresAt.getTime() <= Date.now()) {
    await Otp.deleteMany({ email, purpose });
    throw new HttpError(400, 'OTP_EXPIRED', {
      fieldErrors: { otp: 'OTP_EXPIRED' },
    });
  }

  if (record.attempts >= authConfig.otp.maxAttempts) {
    await Otp.deleteMany({ email, purpose });
    throw new HttpError(429, 'OTP_TOO_MANY_ATTEMPTS');
  }

  const matches = await bcrypt.compare(otp, record.otpHash);
  if (!matches) {
    record.attempts += 1;
    await record.save();

    const left = authConfig.otp.maxAttempts - record.attempts;
    if (left <= 0) {
      await Otp.deleteMany({ email, purpose });
      throw new HttpError(429, 'OTP_TOO_MANY_ATTEMPTS');
    }

    throw new HttpError(400, 'OTP_INCORRECT', {
      params: { attemptsLeft: left },
      fieldErrors: { otp: { code: 'OTP_INCORRECT', params: { attemptsLeft: left } } },
    });
  }

  await Otp.deleteMany({ email, purpose });
}

export async function register({ name, email, password, confirmPassword }, request) {
  assertValid({
    name: validateName(name),
    email: validateEmail(email),
    password: validateRegisterPassword(password),
    confirmPassword: validateConfirmPassword(password, confirmPassword),
  });

  const trimmedName = name.trim();
  const normalizedEmail = normalizeEmail(email);

  const existing = await findUserByEmail(normalizedEmail);
  if (existing) {
    throw new HttpError(409, 'EMAIL_ALREADY_REGISTERED', {
      fieldErrors: { email: 'EMAIL_ALREADY_REGISTERED' },
    });
  }

  const passwordHash = await bcrypt.hash(password, authConfig.bcryptRounds);
  let user;
  try {
    user = await createUser({
      name: trimmedName,
      email: normalizedEmail,
      passwordHash,
    });
  } catch (error) {
    if (error.code === 11000) {
      throw new HttpError(409, 'EMAIL_ALREADY_REGISTERED', {
        fieldErrors: { email: 'EMAIL_ALREADY_REGISTERED' },
      });
    }
    throw error;
  }

  const { token } = await createSession(user._id, request);
  return {
    status: 201,
    code: 'REGISTER_SUCCESS',
    params: { name: user.name },
    data: {
      user: toPublicUser(user),
      token,
    },
  };
}

export async function login({ email, password }, request) {
  assertValid({
    email: validateEmail(email),
    password: validateLoginPassword(password),
  });

  const normalizedEmail = normalizeEmail(email);
  const user = await findUserByEmail(normalizedEmail);
  if (!user) {
    throw new HttpError(404, 'ACCOUNT_NOT_FOUND', {
      fieldErrors: { email: 'ACCOUNT_NOT_FOUND' },
    });
  }

  const matches = await bcrypt.compare(password, user.passwordHash);
  if (!matches) {
    throw new HttpError(401, 'INCORRECT_PASSWORD', {
      fieldErrors: { password: 'INCORRECT_PASSWORD' },
    });
  }

  const { token, evicted } = await createSession(user._id, request);
  return {
    code: evicted ? 'LOGIN_SUCCESS_OLDEST_LOGGED_OUT' : 'LOGIN_SUCCESS',
    params: { name: user.name, max: authConfig.maxActiveSessions },
    data: {
      user: toPublicUser(user),
      token,
    },
  };
}

export async function sendLoginOtp({ email }, lang) {
  assertValid({ email: validateEmail(email) });

  const normalizedEmail = normalizeEmail(email);
  const user = await findUserByEmail(normalizedEmail);
  if (!user) {
    throw new HttpError(404, 'ACCOUNT_NOT_FOUND', {
      fieldErrors: { email: 'ACCOUNT_NOT_FOUND' },
    });
  }

  const data = await issueOtp(normalizedEmail, 'login', lang);
  return {
    code: 'OTP_LOGIN_SENT',
    params: { email: normalizedEmail },
    data,
  };
}

export async function verifyLoginOtp({ email, otp }, request) {
  assertValid({
    email: validateEmail(email),
    otp: validateOtp(otp),
  });

  const normalizedEmail = normalizeEmail(email);
  await consumeOtp(normalizedEmail, 'login', otp.trim());

  const user = await findUserByEmail(normalizedEmail);
  if (!user) {
    throw new HttpError(404, 'ACCOUNT_NOT_FOUND', {
      fieldErrors: { email: 'ACCOUNT_NOT_FOUND' },
    });
  }

  const { token, evicted } = await createSession(user._id, request);
  return {
    code: evicted ? 'LOGIN_SUCCESS_OLDEST_LOGGED_OUT' : 'OTP_LOGIN_SUCCESS',
    params: { name: user.name, max: authConfig.maxActiveSessions },
    data: {
      user: toPublicUser(user),
      token,
    },
  };
}

export async function forgotPassword({ email }, lang) {
  assertValid({ email: validateEmail(email) });

  const normalizedEmail = normalizeEmail(email);
  const user = await findUserByEmail(normalizedEmail);
  if (!user) {
    throw new HttpError(404, 'ACCOUNT_NOT_FOUND', {
      fieldErrors: { email: 'ACCOUNT_NOT_FOUND' },
    });
  }

  const data = await issueOtp(normalizedEmail, 'reset', lang);
  return {
    code: 'RESET_OTP_SENT',
    params: { email: normalizedEmail, minutes: authConfig.otp.expiresMinutes },
    data,
  };
}

export async function resetPassword({ email, otp, password, confirmPassword }) {
  assertValid({
    email: validateEmail(email),
    otp: validateOtp(otp),
    password: validateRegisterPassword(password),
    confirmPassword: validateConfirmPassword(password, confirmPassword),
  });

  const normalizedEmail = normalizeEmail(email);
  const user = await findUserByEmail(normalizedEmail);
  if (!user) {
    throw new HttpError(404, 'ACCOUNT_NOT_FOUND', {
      fieldErrors: { email: 'ACCOUNT_NOT_FOUND' },
    });
  }

  const sameAsOld = await bcrypt.compare(password, user.passwordHash);
  if (sameAsOld) {
    throw new HttpError(400, 'PASSWORD_SAME_AS_OLD', {
      fieldErrors: { password: 'PASSWORD_SAME_AS_OLD' },
    });
  }

  await consumeOtp(normalizedEmail, 'reset', otp.trim());

  const passwordHash = await bcrypt.hash(password, authConfig.bcryptRounds);
  await User.updateOne({ _id: user._id }, { $set: { passwordHash } });
  await revokeAllSessions(user._id);

  return {
    code: 'PASSWORD_RESET_SUCCESS',
  };
}

export async function logout(userId, sessionId) {
  const user = await findUserById(userId);
  await revokeSession(sessionId);
  return {
    code: 'LOGOUT_SUCCESS',
    params: { name: user?.name ?? '' },
  };
}

export async function logoutAll(userId) {
  await revokeAllSessions(userId);
  return {
    code: 'LOGOUT_ALL_SUCCESS',
  };
}

export async function getUserById(id) {
  const user = await findUserById(id);
  if (!user) {
    throw new HttpError(404, 'USER_NOT_FOUND');
  }

  return {
    code: 'PROFILE_FETCHED',
    data: { user: toPublicUser(user) },
  };
}

export async function getProfile(userId) {
  const [user, totalOrders, savedAddresses, activeSessions] = await Promise.all([
    findUserById(userId),
    Order.countDocuments({ userId }),
    Address.countDocuments({ userId }),
    Session.countDocuments({ userId }),
  ]);

  if (!user) {
    throw new HttpError(404, 'USER_NOT_FOUND');
  }

  return {
    code: 'PROFILE_FETCHED',
    data: {
      user: toPublicUser(user),
      stats: {
        totalOrders,
        savedAddresses,
        activeSessions,
      },
    },
  };
}

const PHONE_REGEX = /^[6-9]\d{9}$/;

export async function updateProfile(userId, body = {}, file = null) {
  const existing = await findUserById(userId);
  if (!existing) {
    throw new HttpError(404, 'USER_NOT_FOUND');
  }

  const fieldErrors = {};
  const updates = {};

  if (Object.prototype.hasOwnProperty.call(body, 'name')) {
    const nameErr = validateName(body.name);
    if (nameErr) {
      fieldErrors.name = nameErr;
    } else {
      updates.name = body.name.trim();
    }
  }

  if (Object.prototype.hasOwnProperty.call(body, 'phone')) {
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    if (phone && !PHONE_REGEX.test(phone)) {
      fieldErrors.phone = 'PHONE_INVALID';
    } else {
      updates.phone = phone;
    }
  }

  if (Object.prototype.hasOwnProperty.call(body, 'bio')) {
    const bio = typeof body.bio === 'string' ? body.bio.trim() : '';
    if (bio.length > 300) {
      fieldErrors.bio = { code: 'BIO_LENGTH', params: { max: 300 } };
    } else {
      updates.bio = bio;
    }
  }

  assertValid(fieldErrors);

  const removeAvatar = body.removeAvatar === true || String(body.removeAvatar).toLowerCase() === 'true';
  let newAvatar = null;

  if (file) {
    const [uploaded] = await uploadImages([file]);
    newAvatar = { url: uploaded.url, publicId: uploaded.publicId };
    updates.avatar = newAvatar;
  } else if (removeAvatar) {
    updates.avatar = { url: '', publicId: '' };
  }

  try {
    const updated = await User.findByIdAndUpdate(
      userId,
      { $set: updates },
      { returnDocument: 'after' },
    ).lean();

    if ((newAvatar || removeAvatar) && existing.avatar?.publicId) {
      await deleteImages([existing.avatar.publicId]);
    }

    return {
      code: 'PROFILE_UPDATED',
      data: { user: toPublicUser(updated) },
    };
  } catch (error) {
    if (newAvatar?.publicId) {
      await deleteImages([newAvatar.publicId]);
    }
    throw error;
  }
}

export async function changePassword(userId, { currentPassword, newPassword, confirmPassword } = {}) {
  assertValid({
    currentPassword: validateLoginPassword(currentPassword),
    newPassword: validateRegisterPassword(newPassword),
    confirmPassword: validateConfirmPassword(newPassword, confirmPassword),
  });

  const user = await findUserById(userId);
  if (!user) {
    throw new HttpError(404, 'USER_NOT_FOUND');
  }

  const currentOk = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!currentOk) {
    throw new HttpError(401, 'CURRENT_PASSWORD_INCORRECT', {
      fieldErrors: { currentPassword: 'CURRENT_PASSWORD_INCORRECT' },
    });
  }

  const sameAsOld = await bcrypt.compare(newPassword, user.passwordHash);
  if (sameAsOld) {
    throw new HttpError(400, 'PASSWORD_SAME_AS_OLD', {
      fieldErrors: { newPassword: 'PASSWORD_SAME_AS_OLD' },
    });
  }

  const passwordHash = await bcrypt.hash(newPassword, authConfig.bcryptRounds);
  await User.updateOne({ _id: user._id }, { $set: { passwordHash } });

  return {
    code: 'PASSWORD_CHANGED',
  };
}
