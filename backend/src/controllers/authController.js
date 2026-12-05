import * as authService from '../services/authService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function register(request, response, next) {
  try {
    const result = await authService.register(request.body ?? {}, request);
    sendSuccess(request, response, result);
  } catch (error) {
    next(error);
  }
}

export async function login(request, response, next) {
  try {
    const result = await authService.login(request.body ?? {}, request);
    sendSuccess(request, response, result);
  } catch (error) {
    next(error);
  }
}

export async function sendOtp(request, response, next) {
  try {
    const result = await authService.sendLoginOtp(request.body ?? {}, request.lang);
    sendSuccess(request, response, result);
  } catch (error) {
    next(error);
  }
}

export async function verifyOtp(request, response, next) {
  try {
    const result = await authService.verifyLoginOtp(request.body ?? {}, request);
    sendSuccess(request, response, result);
  } catch (error) {
    next(error);
  }
}

export async function forgotPassword(request, response, next) {
  try {
    const result = await authService.forgotPassword(request.body ?? {}, request.lang);
    sendSuccess(request, response, result);
  } catch (error) {
    next(error);
  }
}

export async function resetPassword(request, response, next) {
  try {
    const result = await authService.resetPassword(request.body ?? {});
    sendSuccess(request, response, result);
  } catch (error) {
    next(error);
  }
}

export async function logout(request, response, next) {
  try {
    const result = await authService.logout(request.userId, request.sessionId);
    sendSuccess(request, response, result);
  } catch (error) {
    next(error);
  }
}

export async function logoutAll(request, response, next) {
  try {
    const result = await authService.logoutAll(request.userId);
    sendSuccess(request, response, result);
  } catch (error) {
    next(error);
  }
}

export async function me(request, response, next) {
  try {
    const result = await authService.getUserById(request.userId);
    sendSuccess(request, response, result);
  } catch (error) {
    next(error);
  }
}

export async function getProfile(request, response, next) {
  try {
    const result = await authService.getProfile(request.userId);
    sendSuccess(request, response, result);
  } catch (error) {
    next(error);
  }
}

export async function updateProfile(request, response, next) {
  try {
    const result = await authService.updateProfile(
      request.userId,
      request.body ?? {},
      request.file ?? null,
    );
    sendSuccess(request, response, result);
  } catch (error) {
    next(error);
  }
}

export async function changePassword(request, response, next) {
  try {
    const result = await authService.changePassword(request.userId, request.body ?? {});
    sendSuccess(request, response, result);
  } catch (error) {
    next(error);
  }
}
