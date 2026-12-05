import { useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import {
  addGuestItem,
  clearGuestCart,
  computeGuestCartSummary,
  removeGuestItem,
  updateGuestItemQty,
} from '../store/guestCartSlice.js';
import {
  useAddToCartMutation,
  useClearCartMutation,
  useGetCartQuery,
  useRemoveFromCartMutation,
  useUpdateCartItemMutation,
} from '../store/shopApi.js';

export function useCart() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { showToast } = useToast();
  const dispatch = useDispatch();

  const isLoggedIn = Boolean(user);

  const {
    data: serverCartRes,
    isLoading: serverLoading,
    error: serverError,
  } = useGetCartQuery(undefined, { skip: !isLoggedIn });

  const [addServer] = useAddToCartMutation();
  const [updateServer] = useUpdateCartItemMutation();
  const [removeServer] = useRemoveFromCartMutation();
  const [clearServer] = useClearCartMutation();

  const guestRawItems = useSelector((state) => state.guestCart.items);
  const guestSummary = useMemo(() => computeGuestCartSummary(guestRawItems), [guestRawItems]);

  const cartData = isLoggedIn
    ? serverCartRes?.data ?? {
        items: [],
        itemCount: 0,
        totalUnits: 0,
        hasStockIssues: false,
        pricing: null,
      }
    : guestSummary;

  async function addItem(product) {
    const productId = product.id ?? product.productId;
    if (isLoggedIn) {
      try {
        const res = await addServer({ productId, quantity: 1 }).unwrap();
        showToast({ type: 'success', message: res.message });
      } catch (err) {
        showToast({
          type: 'error',
          message: err.code === 'NETWORK_ERROR' ? t('NETWORK_ERROR') : err.message,
        });
      }
      return;
    }

    const existing = guestRawItems.find((i) => i.productId === productId);
    const nextQty = (existing?.quantity ?? 0) + 1;
    if ((product.stock ?? 0) <= 0) {
      showToast({ type: 'error', message: t('outOfStockLabel') });
      return;
    }
    if (nextQty > product.stock) {
      showToast({ type: 'error', message: t('maxStockReached', { stock: product.stock }) });
      return;
    }
    dispatch(addGuestItem(product));
    showToast({ type: 'success', message: t('guestItemAdded', { name: product.name }) });
  }

  async function updateQty(productId, quantity, maxStock) {
    if (isLoggedIn) {
      try {
        const res = await updateServer({ productId, quantity }).unwrap();
        if (quantity === 0) {
          showToast({ type: 'info', message: res.message });
        }
      } catch (err) {
        showToast({
          type: 'error',
          message: err.code === 'NETWORK_ERROR' ? t('NETWORK_ERROR') : err.message,
        });
      }
      return;
    }

    if (quantity > 0 && maxStock !== undefined && quantity > maxStock) {
      showToast({ type: 'error', message: t('maxStockReached', { stock: maxStock }) });
      return;
    }
    dispatch(updateGuestItemQty({ productId, quantity }));
    if (quantity === 0) {
      showToast({ type: 'info', message: t('guestItemRemoved') });
    }
  }

  async function removeItem(productId) {
    if (isLoggedIn) {
      try {
        const res = await removeServer(productId).unwrap();
        showToast({ type: 'info', message: res.message });
      } catch (err) {
        showToast({
          type: 'error',
          message: err.code === 'NETWORK_ERROR' ? t('NETWORK_ERROR') : err.message,
        });
      }
      return;
    }

    dispatch(removeGuestItem(productId));
    showToast({ type: 'info', message: t('guestItemRemoved') });
  }

  async function clearAll() {
    if (isLoggedIn) {
      try {
        const res = await clearServer().unwrap();
        showToast({ type: 'info', message: res.message });
      } catch (err) {
        showToast({
          type: 'error',
          message: err.code === 'NETWORK_ERROR' ? t('NETWORK_ERROR') : err.message,
        });
      }
      return;
    }

    dispatch(clearGuestCart());
    showToast({ type: 'info', message: t('guestCartCleared') });
  }

  return {
    items: cartData.items ?? [],
    itemCount: cartData.itemCount ?? 0,
    totalUnits: cartData.totalUnits ?? 0,
    hasStockIssues: Boolean(cartData.hasStockIssues),
    pricing: cartData.pricing,
    isLoading: isLoggedIn ? serverLoading : false,
    error: isLoggedIn ? serverError : null,
    addItem,
    updateQty,
    removeItem,
    clearAll,
  };
}
