import mongoose from 'mongoose';
import { orderConfig } from '../config/order.config.js';
import { Cart } from '../models/cartModel.js';
import { Product } from '../models/productModel.js';
import { HttpError } from '../utils/httpError.js';
import { thumbUrl } from './imageService.js';

const round2 = (value) => Math.round((value + Number.EPSILON) * 100) / 100;

export function calculatePricing(hydratedItems) {
  let mrpTotal = 0;
  let itemsSubtotal = 0;

  for (const item of hydratedItems) {
    mrpTotal += item.price * item.quantity;
    itemsSubtotal += item.unitPrice * item.quantity;
  }

  mrpTotal = round2(mrpTotal);
  itemsSubtotal = round2(itemsSubtotal);
  const productDiscount = round2(Math.max(0, mrpTotal - itemsSubtotal));

  const deliveryCharge =
    itemsSubtotal === 0 || itemsSubtotal >= orderConfig.freeDeliveryThreshold
      ? 0
      : orderConfig.deliveryCharge;

  const taxAmount = round2((itemsSubtotal * orderConfig.taxRatePercent) / 100);
  const grandTotal = round2(itemsSubtotal + deliveryCharge + taxAmount);

  return {
    mrpTotal,
    productDiscount,
    itemsSubtotal,
    deliveryCharge,
    freeDeliveryThreshold: orderConfig.freeDeliveryThreshold,
    taxRatePercent: orderConfig.taxRatePercent,
    taxAmount,
    grandTotal,
  };
}

export async function hydrateCart(userId) {
  const cart = await Cart.findOne({ userId }).lean();
  if (!cart || !cart.items || cart.items.length === 0) {
    return {
      items: [],
      itemCount: 0,
      pricing: calculatePricing([]),
    };
  }

  const productIds = cart.items.map((item) => item.productId);
  const products = await Product.find({ _id: { $in: productIds }, isActive: true }).lean();
  const productMap = new Map(products.map((p) => [p._id.toString(), p]));

  const hydrated = [];
  const validRawItems = [];

  for (const entry of cart.items) {
    const prod = productMap.get(entry.productId.toString());
    if (!prod) {
      continue;
    }

    const firstImg = prod.images?.[0];
    const hasDiscount =
      prod.discountPrice !== null &&
      prod.discountPrice !== undefined &&
      prod.discountPrice < prod.price;
    const unitPrice = hasDiscount ? prod.discountPrice : prod.price;

    const availableStock = prod.stock ?? 0;
    const isOutOfStock = availableStock <= 0;
    const exceedsStock = !isOutOfStock && entry.quantity > availableStock;

    hydrated.push({
      productId: prod._id.toString(),
      name: prod.name,
      slug: prod.slug,
      category: prod.category,
      image: firstImg ? thumbUrl(firstImg.publicId, firstImg.url) : '',
      price: prod.price,
      discountPrice: hasDiscount ? prod.discountPrice : null,
      unitPrice,
      stock: availableStock,
      isOutOfStock,
      exceedsStock,
      quantity: entry.quantity,
      lineTotal: round2(unitPrice * entry.quantity),
    });

    validRawItems.push(entry);
  }

  if (validRawItems.length !== cart.items.length) {
    await Cart.updateOne({ userId }, { $set: { items: validRawItems } });
  }

  const itemCount = hydrated.length;
  const totalUnits = hydrated.reduce((sum, item) => sum + item.quantity, 0);
  const hasStockIssues = hydrated.some((item) => item.isOutOfStock || item.exceedsStock);

  return {
    items: hydrated,
    itemCount,
    totalUnits,
    hasStockIssues,
    pricing: calculatePricing(hydrated),
  };
}

export async function getCart(userId) {
  const data = await hydrateCart(userId);
  return {
    code: 'CART_FETCHED',
    data,
  };
}

export async function addToCart(userId, { productId, quantity = 1 } = {}) {
  if (!mongoose.isValidObjectId(productId)) {
    throw new HttpError(400, 'INVALID_ID');
  }

  const qty = Number(quantity);
  if (!Number.isInteger(qty) || qty < 1) {
    throw new HttpError(400, 'QUANTITY_INVALID');
  }

  const product = await Product.findOne({ _id: productId, isActive: true }).lean();
  if (!product) {
    throw new HttpError(404, 'PRODUCT_NOT_FOUND');
  }

  if ((product.stock ?? 0) <= 0) {
    throw new HttpError(400, 'OUT_OF_STOCK', { params: { name: product.name } });
  }

  let cart = await Cart.findOne({ userId });
  if (!cart) {
    cart = new Cart({ userId, items: [] });
  }

  const existingItem = cart.items.find((item) => item.productId.toString() === String(productId));
  const nextQty = (existingItem?.quantity ?? 0) + qty;

  if (nextQty > orderConfig.maxQtyPerItem) {
    throw new HttpError(400, 'MAX_QUANTITY_EXCEEDED', {
      params: { max: orderConfig.maxQtyPerItem },
    });
  }

  if (nextQty > product.stock) {
    throw new HttpError(400, 'INSUFFICIENT_STOCK', {
      params: { name: product.name, stock: product.stock },
    });
  }

  if (existingItem) {
    existingItem.quantity = nextQty;
  } else {
    cart.items.push({ productId, quantity: nextQty });
  }

  await cart.save();
  const data = await hydrateCart(userId);

  return {
    code: 'CART_ITEM_ADDED',
    params: { name: product.name },
    data,
  };
}

export async function updateCartItem(userId, productId, { quantity } = {}) {
  if (!mongoose.isValidObjectId(productId)) {
    throw new HttpError(400, 'INVALID_ID');
  }

  const qty = Number(quantity);
  if (!Number.isInteger(qty) || qty < 0) {
    throw new HttpError(400, 'QUANTITY_INVALID');
  }

  if (qty === 0) {
    return removeFromCart(userId, productId);
  }

  if (qty > orderConfig.maxQtyPerItem) {
    throw new HttpError(400, 'MAX_QUANTITY_EXCEEDED', {
      params: { max: orderConfig.maxQtyPerItem },
    });
  }

  const product = await Product.findOne({ _id: productId, isActive: true }).lean();
  if (!product) {
    throw new HttpError(404, 'PRODUCT_NOT_FOUND');
  }

  if (qty > (product.stock ?? 0)) {
    throw new HttpError(400, 'INSUFFICIENT_STOCK', {
      params: { name: product.name, stock: product.stock ?? 0 },
    });
  }

  const cart = await Cart.findOne({ userId });
  if (!cart) {
    throw new HttpError(404, 'PRODUCT_NOT_FOUND');
  }

  const existingItem = cart.items.find((item) => item.productId.toString() === String(productId));
  if (!existingItem) {
    throw new HttpError(404, 'PRODUCT_NOT_FOUND');
  }

  existingItem.quantity = qty;
  await cart.save();

  const data = await hydrateCart(userId);
  return {
    code: 'CART_ITEM_UPDATED',
    data,
  };
}

export async function removeFromCart(userId, productId) {
  if (!mongoose.isValidObjectId(productId)) {
    throw new HttpError(400, 'INVALID_ID');
  }

  await Cart.updateOne(
    { userId },
    { $pull: { items: { productId: new mongoose.Types.ObjectId(productId) } } },
  );

  const data = await hydrateCart(userId);
  return {
    code: 'CART_ITEM_REMOVED',
    data,
  };
}

export async function clearCart(userId) {
  await Cart.updateOne({ userId }, { $set: { items: [] } });
  return {
    code: 'CART_CLEARED',
    data: {
      items: [],
      itemCount: 0,
      pricing: calculatePricing([]),
    },
  };
}
