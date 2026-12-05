import mongoose from 'mongoose';
import { Product } from '../models/productModel.js';
import { StockAlert } from '../models/stockAlertModel.js';
import { User } from '../models/userModel.js';
import { HttpError } from '../utils/httpError.js';
import { sendBackInStockEmail } from './mailService.js';

export async function subscribeStockAlert(userId, productId) {
  if (!mongoose.isValidObjectId(productId)) {
    throw new HttpError(400, 'INVALID_ID');
  }

  const product = await Product.findOne({ _id: productId, isActive: true }).lean();
  if (!product) {
    throw new HttpError(404, 'PRODUCT_NOT_FOUND');
  }

  if ((product.stock ?? 0) > 0) {
    throw new HttpError(400, 'PRODUCT_ALREADY_IN_STOCK', {
      params: { name: product.name },
    });
  }

  const user = await User.findById(userId).select('name email').lean();
  if (!user) {
    throw new HttpError(404, 'USER_NOT_FOUND');
  }

  const existing = await StockAlert.findOne({
    userId,
    productId,
    notified: false,
  }).lean();

  if (existing) {
    return {
      code: 'STOCK_ALERT_ALREADY_SUBSCRIBED',
      params: { name: product.name, email: user.email },
      data: { subscribed: true },
    };
  }

  await StockAlert.findOneAndUpdate(
    { userId, productId },
    { $set: { email: user.email, notified: false } },
    { upsert: true },
  );

  return {
    status: 201,
    code: 'STOCK_ALERT_SUBSCRIBED',
    params: { name: product.name, email: user.email },
    data: { subscribed: true },
  };
}

export async function notifyRestockedProduct(product, lang = 'en') {
  if (!product || (product.stock ?? 0) <= 0) {
    return 0;
  }

  const alerts = await StockAlert.find({
    productId: product._id,
    notified: false,
  }).lean();

  if (alerts.length === 0) {
    return 0;
  }

  await StockAlert.updateMany(
    { _id: { $in: alerts.map((a) => a._id) } },
    { $set: { notified: true } },
  );

  const userIds = alerts.map((a) => a.userId);
  const users = await User.find({ _id: { $in: userIds } }).select('name email').lean();
  const userMap = new Map(users.map((u) => [u._id.toString(), u]));

  await Promise.allSettled(
    alerts.map((alert) => {
      const u = userMap.get(alert.userId.toString());
      return sendBackInStockEmail({
        to: alert.email,
        userName: u?.name ?? 'Customer',
        product,
        lang,
      });
    }),
  );

  return alerts.length;
}
