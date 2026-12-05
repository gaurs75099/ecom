import { createSlice } from '@reduxjs/toolkit';

export const GUEST_CART_KEY = 'practice_guest_cart_v1';

const round2 = (v) => Math.round((v + Number.EPSILON) * 100) / 100;

export function readGuestCartItems() {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveGuestCartItems(items) {
  try {
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage errors
  }
}

export function computeGuestCartSummary(rawItems = []) {
  let mrpTotal = 0;
  let itemsSubtotal = 0;

  const items = rawItems.map((item) => {
    const hasDiscount =
      item.discountPrice !== null &&
      item.discountPrice !== undefined &&
      item.discountPrice < item.price;
    const unitPrice = hasDiscount ? item.discountPrice : item.price;
    const lineTotal = round2(unitPrice * item.quantity);
    mrpTotal += item.price * item.quantity;
    itemsSubtotal += lineTotal;

    const stock = item.stock ?? 0;
    const isOutOfStock = stock <= 0;
    const exceedsStock = !isOutOfStock && item.quantity > stock;

    return {
      ...item,
      unitPrice,
      lineTotal,
      isOutOfStock,
      exceedsStock,
    };
  });

  mrpTotal = round2(mrpTotal);
  itemsSubtotal = round2(itemsSubtotal);
  const productDiscount = round2(Math.max(0, mrpTotal - itemsSubtotal));
  const freeDeliveryThreshold = 499;
  const deliveryCharge = itemsSubtotal === 0 || itemsSubtotal >= freeDeliveryThreshold ? 0 : 49;
  const taxRatePercent = 5;
  const taxAmount = round2((itemsSubtotal * taxRatePercent) / 100);
  const grandTotal = round2(itemsSubtotal + deliveryCharge + taxAmount);

  return {
    items,
    itemCount: items.length,
    totalUnits: items.reduce((s, i) => s + i.quantity, 0),
    hasStockIssues: items.some((i) => i.isOutOfStock || i.exceedsStock),
    pricing: {
      mrpTotal,
      productDiscount,
      itemsSubtotal,
      deliveryCharge,
      freeDeliveryThreshold,
      taxRatePercent,
      taxAmount,
      grandTotal,
    },
  };
}

const guestCartSlice = createSlice({
  name: 'guestCart',
  initialState: {
    items: readGuestCartItems(),
  },
  reducers: {
    addGuestItem(state, action) {
      const product = action.payload;
      const productId = product.id ?? product.productId;
      const existing = state.items.find((i) => i.productId === productId);
      if (existing) {
        existing.quantity += 1;
        existing.stock = product.stock ?? existing.stock;
      } else {
        state.items.push({
          productId,
          name: product.name,
          slug: product.slug,
          category: product.category,
          image: product.thumbUrl ?? product.images?.[0]?.url ?? product.image ?? '',
          price: product.price,
          discountPrice: product.discountPrice ?? null,
          stock: product.stock ?? 0,
          quantity: 1,
        });
      }
      saveGuestCartItems(state.items);
    },
    updateGuestItemQty(state, action) {
      const { productId, quantity } = action.payload;
      if (quantity <= 0) {
        state.items = state.items.filter((i) => i.productId !== productId);
      } else {
        const target = state.items.find((i) => i.productId === productId);
        if (target) {
          target.quantity = quantity;
        }
      }
      saveGuestCartItems(state.items);
    },
    removeGuestItem(state, action) {
      const productId = action.payload;
      state.items = state.items.filter((i) => i.productId !== productId);
      saveGuestCartItems(state.items);
    },
    clearGuestCart(state) {
      state.items = [];
      saveGuestCartItems([]);
    },
  },
});

export const { addGuestItem, updateGuestItemQty, removeGuestItem, clearGuestCart } =
  guestCartSlice.actions;

export default guestCartSlice.reducer;
