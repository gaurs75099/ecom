import { endApiCall, startApiCall } from '../utils/apiActivity.js';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';

let currentLang = localStorage.getItem('lang') === 'hi' ? 'hi' : 'en';
let unauthorizedHandler = null;

export function setApiLanguage(lang) {
  currentLang = lang === 'hi' ? 'hi' : 'en';
}

export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

function buildQuery(params = {}) {
  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.set(key, String(value));
    }
  }
  const str = searchParams.toString();
  return str ? `?${str}` : '';
}

async function request(path, { method = 'GET', body, token, signal, skipAuthHandler = false } = {}) {
  const headers = {
    'Accept-Language': currentLang,
  };

  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
  if (body !== undefined && !isFormData) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  startApiCall();
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      signal,
      body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
    });
  } catch (cause) {
    endApiCall();
    if (cause?.name === 'AbortError') {
      throw cause;
    }
    const error = new Error('NETWORK_ERROR');
    error.status = 0;
    error.code = 'NETWORK_ERROR';
    error.fieldErrors = {};
    throw error;
  }

  let data = {};
  try {
    data = await response.json();
  } catch {
    data = {};
  } finally {
    endApiCall();
  }

  if (!response.ok) {
    const error = new Error(data.message ?? data.error ?? `Request failed (status ${response.status})`);
    error.code = data.code;
    error.status = response.status;
    error.fieldErrors = data.errors ?? {};
    error.retryAfter = data.retryAfter;

    if (response.status === 401 && token && !skipAuthHandler && unauthorizedHandler) {
      unauthorizedHandler(error);
    }

    throw error;
  }

  return {
    code: data.code,
    message: data.message,
    data: data.data,
  };
}

export function getHealth({ signal } = {}) {
  return request('/api/health', { signal });
}

export function registerUser(data) {
  return request('/api/auth/register', { method: 'POST', body: data });
}

export function loginUser(data) {
  return request('/api/auth/login', { method: 'POST', body: data });
}

export function sendLoginOtp(email) {
  return request('/api/auth/otp/send', { method: 'POST', body: { email } });
}

export function verifyLoginOtp(email, otp) {
  return request('/api/auth/otp/verify', { method: 'POST', body: { email, otp } });
}

export function forgotPassword(email) {
  return request('/api/auth/password/forgot', { method: 'POST', body: { email } });
}

export function resetPassword(data) {
  return request('/api/auth/password/reset', { method: 'POST', body: data });
}

export function logoutUser(token) {
  return request('/api/auth/logout', { method: 'POST', token, skipAuthHandler: true });
}

export function logoutAllDevices(token) {
  return request('/api/auth/logout-all', { method: 'POST', token });
}

export function getCurrentUser(token, { skipAuthHandler = false } = {}) {
  return request('/api/auth/me', { token, skipAuthHandler });
}

export function getProfile(token) {
  return request('/api/auth/profile', { token });
}

export function updateProfile(token, formData) {
  return request('/api/auth/profile', { method: 'PATCH', token, body: formData });
}

export function changePassword(token, data) {
  return request('/api/auth/change-password', { method: 'POST', token, body: data });
}

// Admin APIs
export function getAdminDashboard(token) {
  return request('/api/admin/dashboard', { token });
}

export function getAdminUsers(token, params = {}, { signal } = {}) {
  return request(`/api/admin/users${buildQuery(params)}`, { token, signal });
}

export function updateUserRole(token, id, role) {
  return request(`/api/admin/users/${id}/role`, {
    method: 'PATCH',
    token,
    body: { role },
  });
}

export function getAdminProducts(token, params = {}, { signal } = {}) {
  return request(`/api/admin/products${buildQuery(params)}`, { token, signal });
}

export function getAdminOrders(token, params = {}, { signal } = {}) {
  return request(`/api/admin/orders${buildQuery(params)}`, { token, signal });
}

export function updateAdminOrderStatus(token, id, body) {
  return request(`/api/admin/orders/${id}/status`, {
    method: 'PATCH',
    token,
    body,
  });
}

export function getAdminProduct(token, id) {
  return request(`/api/admin/products/${id}`, { token });
}

export function createProduct(token, formData) {
  return request('/api/admin/products', {
    method: 'POST',
    token,
    body: formData,
  });
}

export function updateProduct(token, id, formData) {
  return request(`/api/admin/products/${id}`, {
    method: 'PATCH',
    token,
    body: formData,
  });
}

export function deleteProduct(token, id) {
  return request(`/api/admin/products/${id}`, {
    method: 'DELETE',
    token,
  });
}
