import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  forgotPassword,
  getCurrentUser,
  loginUser,
  logoutAllDevices,
  logoutUser,
  registerUser,
  resetPassword as resetPasswordApi,
  sendLoginOtp,
  setUnauthorizedHandler,
  verifyLoginOtp,
} from '../api/client.js';
import { clearGuestCart, readGuestCartItems } from '../store/guestCartSlice.js';
import { shopApi } from '../store/shopApi.js';
import { useToast } from './ToastContext.jsx';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { showToast } = useToast();

  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('token')));

  const setSession = useCallback((data) => {
    localStorage.setItem('token', data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const clearSession = useCallback(() => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
    dispatch(shopApi.util.resetApiState());
  }, [dispatch]);

  useEffect(() => {
    setUnauthorizedHandler((error) => {
      clearSession();
      showToast({ type: 'error', message: error.message });
      navigate('/login', { replace: true });
    });

    return () => setUnauthorizedHandler(null);
  }, [clearSession, navigate, showToast]);

  useEffect(() => {
    const storedToken = localStorage.getItem('token');
    if (!storedToken) {
      setLoading(false);
      return undefined;
    }

    let cancelled = false;

    getCurrentUser(storedToken, { skipAuthHandler: true })
      .then((response) => {
        if (!cancelled) {
          setUser(response.data.user);
        }
      })
      .catch(() => {
        if (!cancelled) {
          clearSession();
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [clearSession]);

  useEffect(() => {
    if (!user || !token) {
      return undefined;
    }

    const checkSession = () => {
      getCurrentUser(token).catch(() => {});
    };

    const interval = setInterval(checkSession, 60_000);
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        checkSession();
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [user, token]);

  const mergeGuestCart = useCallback(
    async (authToken) => {
      const guestItems = readGuestCartItems();
      if (guestItems.length === 0) {
        return;
      }
      const apiBase = import.meta.env.VITE_API_BASE_URL ?? '';
      await Promise.allSettled(
        guestItems.map((item) =>
          fetch(`${apiBase}/api/cart/items`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify({ productId: item.productId, quantity: item.quantity }),
          }),
        ),
      );
      dispatch(clearGuestCart());
      dispatch(shopApi.util.invalidateTags(['Cart']));
    },
    [dispatch],
  );

  async function register(payload) {
    const response = await registerUser(payload);
    setSession(response.data);
    await mergeGuestCart(response.data.token);
    return response;
  }

  async function login(payload) {
    const response = await loginUser(payload);
    setSession(response.data);
    await mergeGuestCart(response.data.token);
    return response;
  }

  async function requestLoginOtp(email) {
    return sendLoginOtp(email);
  }

  async function loginWithOtp(email, otp) {
    const response = await verifyLoginOtp(email, otp);
    setSession(response.data);
    await mergeGuestCart(response.data.token);
    return response;
  }

  async function requestPasswordReset(email) {
    return forgotPassword(email);
  }

  async function resetPassword(payload) {
    return resetPasswordApi(payload);
  }

  async function logout() {
    let response = null;
    if (token) {
      try {
        response = await logoutUser(token);
      } catch {
        response = null;
      }
    }
    clearSession();
    return response;
  }

  async function logoutAll() {
    const response = await logoutAllDevices(token);
    clearSession();
    return response;
  }

  function updateUser(nextUser) {
    setUser(nextUser);
  }

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        loading,
        register,
        login,
        requestLoginOtp,
        loginWithOtp,
        requestPasswordReset,
        resetPassword,
        logout,
        logoutAll,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
