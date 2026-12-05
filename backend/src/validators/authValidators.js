import { authConfig } from '../config/auth.config.js';
import { HttpError } from '../utils/httpError.js';

const NAME_REGEX = /^[A-Za-z][A-Za-z .'-]{1,49}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const OTP_REGEX = /^\d{6}$/;

export function normalizeEmail(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

export function validateName(value) {
  if (typeof value !== 'string' || !value.trim()) {
    return 'NAME_REQUIRED';
  }
  const trimmed = value.trim();
  const { min, max } = authConfig.name;
  if (trimmed.length < min || trimmed.length > max) {
    return { code: 'NAME_LENGTH', params: { min, max } };
  }
  if (!NAME_REGEX.test(trimmed)) {
    return 'NAME_INVALID';
  }
  return '';
}

export function validateEmail(value) {
  if (typeof value !== 'string' || !value.trim()) {
    return 'EMAIL_REQUIRED';
  }
  const normalized = value.trim().toLowerCase();
  if (normalized.length > 254 || !EMAIL_REGEX.test(normalized)) {
    return 'EMAIL_INVALID';
  }
  return '';
}

export function validateRegisterPassword(value) {
  if (typeof value !== 'string' || value.length === 0) {
    return 'PASSWORD_REQUIRED';
  }
  const { min, max } = authConfig.password;
  if (value.length < min || value.length > max) {
    return { code: 'PASSWORD_LENGTH', params: { min, max } };
  }
  if (/\s/.test(value)) {
    return 'PASSWORD_NO_SPACES';
  }
  if (!/[A-Z]/.test(value)) {
    return 'PASSWORD_UPPERCASE';
  }
  if (!/[a-z]/.test(value)) {
    return 'PASSWORD_LOWERCASE';
  }
  if (!/\d/.test(value)) {
    return 'PASSWORD_NUMBER';
  }
  if (!/[^A-Za-z0-9]/.test(value)) {
    return 'PASSWORD_SPECIAL';
  }
  return '';
}

export function validateLoginPassword(value) {
  if (typeof value !== 'string' || value.length === 0) {
    return 'PASSWORD_REQUIRED';
  }
  return '';
}

export function validateConfirmPassword(password, confirmPassword) {
  if (typeof confirmPassword !== 'string' || confirmPassword.length === 0) {
    return 'CONFIRM_PASSWORD_REQUIRED';
  }
  if (password !== confirmPassword) {
    return 'PASSWORDS_DO_NOT_MATCH';
  }
  return '';
}

export function validateOtp(value) {
  if (typeof value !== 'string' || !value.trim()) {
    return 'OTP_REQUIRED';
  }
  if (!OTP_REGEX.test(value.trim())) {
    return 'OTP_INVALID_FORMAT';
  }
  return '';
}

export function assertValid(errorsObj) {
  const fieldErrors = {};
  for (const [field, spec] of Object.entries(errorsObj)) {
    if (spec) {
      fieldErrors[field] = spec;
    }
  }
  if (Object.keys(fieldErrors).length > 0) {
    throw new HttpError(400, 'VALIDATION_FAILED', { fieldErrors });
  }
}
