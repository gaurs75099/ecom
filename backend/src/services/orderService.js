import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { Address } from '../models/addressModel.js';
import { Cart } from '../models/cartModel.js';
import { Order } from '../models/orderModel.js';
import { Product } from '../models/productModel.js';
import { User } from '../models/userModel.js';
import { HttpError } from '../utils/httpError.js';
import { hydrateCart } from './cartService.js';
import { sendOrderConfirmationEmail } from './mailService.js';

function generateOrderNumber() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `ORD-${datePart}-${randomPart}`;
}

function formatOrder(order) {
  return {
    id: order._id.toString(),
    orderNumber: order.orderNumber,
    items: order.items,
    address: order.address,
    pricing: order.pricing,
    paymentMethod: order.paymentMethod,
    status: order.status,
    tracking: order.tracking ?? { carrier: '', trackingNumber: '', note: '', updatedAt: order.createdAt },
    statusHistory: order.statusHistory ?? [],
    createdAt: order.createdAt,
  };
}

export async function placeOrder(userId, { addressId, paymentMethod = 'COD' } = {}, lang = 'en') {
  if (!addressId) {
    throw new HttpError(400, 'ADDRESS_REQUIRED', {
      fieldErrors: { addressId: 'ADDRESS_REQUIRED' },
    });
  }

  if (!mongoose.isValidObjectId(addressId)) {
    throw new HttpError(400, 'INVALID_ID');
  }

  const address = await Address.findOne({ _id: addressId, userId }).lean();
  if (!address) {
    throw new HttpError(404, 'ADDRESS_NOT_FOUND');
  }

  const cart = await hydrateCart(userId);
  if (cart.items.length === 0) {
    throw new HttpError(400, 'CART_EMPTY');
  }

  for (const item of cart.items) {
    if (item.stock <= 0) {
      throw new HttpError(400, 'OUT_OF_STOCK', { params: { name: item.name } });
    }
    if (item.quantity > item.stock) {
      throw new HttpError(400, 'INSUFFICIENT_STOCK', {
        params: { name: item.name, stock: item.stock },
      });
    }
  }

  const decremented = [];
  try {
    for (const item of cart.items) {
      const updated = await Product.updateOne(
        { _id: item.productId, isActive: true, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity } },
      );

      if (updated.modifiedCount === 0) {
        throw new HttpError(400, 'INSUFFICIENT_STOCK', {
          params: { name: item.name, stock: item.stock },
        });
      }
      decremented.push({ productId: item.productId, quantity: item.quantity });
    }

    const order = await Order.create({
      orderNumber: generateOrderNumber(),
      userId,
      items: cart.items.map((item) => ({
        productId: item.productId,
        name: item.name,
        slug: item.slug,
        image: item.image,
        price: item.price,
        discountPrice: item.discountPrice,
        unitPrice: item.unitPrice,
        quantity: item.quantity,
        lineTotal: item.lineTotal,
      })),
      address: {
        label: address.label,
        fullName: address.fullName,
        phone: address.phone,
        line1: address.line1,
        line2: address.line2 ?? '',
        city: address.city,
        state: address.state,
        pincode: address.pincode,
      },
      pricing: cart.pricing,
      paymentMethod: paymentMethod === 'COD' ? 'COD' : 'COD',
      status: 'placed',
      tracking: {
        carrier: '',
        trackingNumber: '',
        note: 'Order placed',
        updatedAt: new Date(),
      },
      statusHistory: [
        {
          status: 'placed',
          note: 'Order placed',
          updatedAt: new Date(),
        },
      ],
    });

    await Cart.updateOne({ userId }, { $set: { items: [] } });

    const formatted = formatOrder(order);

    // Fire-and-forget confirmation email so checkout response stays fast
    User.findById(userId)
      .select('name email')
      .lean()
      .then((user) => {
        if (user?.email) {
          return sendOrderConfirmationEmail({
            to: user.email,
            userName: user.name,
            order: formatted,
            lang,
          });
        }
        return undefined;
      })
      .catch((err) => console.error('Order confirmation email error:', err));

    return {
      status: 201,
      code: 'ORDER_PLACED',
      params: { orderNumber: order.orderNumber, city: address.city },
      data: { order: formatted },
    };
  } catch (error) {
    for (const dec of decremented) {
      await Product.updateOne(
        { _id: dec.productId },
        { $inc: { stock: dec.quantity } },
      ).catch(() => {});
    }
    throw error;
  }
}

export async function listOrders(userId) {
  const orders = await Order.find({ userId }).sort({ createdAt: -1 }).lean();
  return {
    code: 'ORDERS_FETCHED',
    data: {
      items: orders.map(formatOrder),
    },
  };
}

export async function getOrder(userId, orderId) {
  if (!mongoose.isValidObjectId(orderId)) {
    throw new HttpError(400, 'INVALID_ID');
  }

  const order = await Order.findOne({ _id: orderId, userId }).lean();
  if (!order) {
    throw new HttpError(404, 'ORDER_NOT_FOUND');
  }

  return {
    code: 'ORDER_FETCHED',
    data: { order: formatOrder(order) },
  };
}
