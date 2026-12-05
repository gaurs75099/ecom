import mongoose from 'mongoose';
import { productConfig } from '../config/product.config.js';
import { Order } from '../models/orderModel.js';
import { Product } from '../models/productModel.js';
import { Session } from '../models/sessionModel.js';
import { User } from '../models/userModel.js';
import { HttpError } from '../utils/httpError.js';
import { validateProductInput } from '../validators/productValidators.js';
import { deleteImages, thumbUrl, uploadImages } from './imageService.js';
import { sendOrderStatusEmail } from './mailService.js';
import { notifyRestockedProduct } from './stockAlertService.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function clampPagination(pageRaw, limitRaw) {
  const page = Math.max(1, Number.parseInt(pageRaw, 10) || 1);
  const requestedLimit = Number.parseInt(limitRaw, 10) || productConfig.pagination.defaultLimit;
  const limit = Math.min(productConfig.pagination.maxLimit, Math.max(1, requestedLimit));
  return { page, limit, skip: (page - 1) * limit };
}

function formatUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role ?? 'user',
    createdAt: user.createdAt,
  };
}

function formatProduct(product) {
  const images = (product.images ?? []).map((img) => ({
    url: img.url,
    publicId: img.publicId,
    width: img.width ?? 0,
    height: img.height ?? 0,
  }));
  const firstImage = images[0];

  return {
    id: product._id.toString(),
    name: product.name,
    slug: product.slug,
    description: product.description ?? '',
    price: product.price,
    discountPrice: product.discountPrice ?? null,
    category: product.category,
    stock: product.stock ?? 0,
    images,
    thumbUrl: firstImage ? thumbUrl(firstImage.publicId, firstImage.url) : '',
    isActive: product.isActive ?? true,
    createdBy: product.createdBy ? product.createdBy.toString() : null,
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
  };
}

function slugifyName(name) {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const suffix = Math.random().toString(36).slice(2, 8);
  return `${base || 'product'}-${suffix}`;
}

function parseRemoveImageIds(raw) {
  if (raw === undefined || raw === null || raw === '') {
    return [];
  }
  if (Array.isArray(raw)) {
    return raw.map((id) => String(id).trim()).filter(Boolean);
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) {
      return [];
    }
    try {
      const parsed = JSON.parse(trimmed);
      if (!Array.isArray(parsed)) {
        throw new Error('Not an array');
      }
      return parsed.map((id) => String(id).trim()).filter(Boolean);
    } catch {
      throw new HttpError(400, 'VALIDATION_FAILED', {
        fieldErrors: { removeImageIds: 'INVALID_INPUT' },
      });
    }
  }
  throw new HttpError(400, 'VALIDATION_FAILED', {
    fieldErrors: { removeImageIds: 'INVALID_INPUT' },
  });
}

export async function getDashboard() {
  const [
    totalUsers,
    totalAdmins,
    totalProducts,
    activeProducts,
    outOfStock,
    activeSessions,
    totalOrders,
    pendingOrders,
    recentUsersRaw,
    recentProductsRaw,
  ] = await Promise.all([
    User.estimatedDocumentCount(),
    User.countDocuments({ role: 'admin' }),
    Product.estimatedDocumentCount(),
    Product.countDocuments({ isActive: true }),
    Product.countDocuments({ stock: { $lte: 0 } }),
    Session.estimatedDocumentCount(),
    Order.estimatedDocumentCount(),
    Order.countDocuments({ status: { $in: ['placed', 'confirmed', 'shipped'] } }),
    User.find({}).sort({ createdAt: -1 }).limit(5).select('name email role createdAt').lean(),
    Product.find({}).sort({ createdAt: -1 }).limit(5).lean(),
  ]);

  return {
    code: 'ADMIN_DASHBOARD_FETCHED',
    data: {
      stats: {
        totalUsers,
        totalAdmins,
        totalProducts,
        activeProducts,
        outOfStock,
        activeSessions,
        totalOrders,
        pendingOrders,
      },
      recentUsers: recentUsersRaw.map(formatUser),
      recentProducts: recentProductsRaw.map(formatProduct),
    },
  };
}

export async function listUsers({ page: pageRaw, limit: limitRaw, search = '', role = '' } = {}) {
  const { page, limit, skip } = clampPagination(pageRaw, limitRaw);
  const conditions = [];

  if (role === 'admin') {
    conditions.push({ role: 'admin' });
  } else if (role === 'user') {
    conditions.push({ $or: [{ role: 'user' }, { role: { $exists: false } }] });
  }

  const trimmedSearch = typeof search === 'string' ? search.trim() : '';
  if (trimmedSearch) {
    const lower = trimmedSearch.toLowerCase();
    if (lower.includes('@')) {
      conditions.push({ email: new RegExp(`^${escapeRegex(lower)}`) });
    } else {
      const regex = new RegExp(escapeRegex(trimmedSearch), 'i');
      const prefixEmail = new RegExp(`^${escapeRegex(lower)}`);
      conditions.push({ $or: [{ email: prefixEmail }, { name: regex }] });
    }
  }

  const filter = conditions.length === 0 ? {} : conditions.length === 1 ? conditions[0] : { $and: conditions };

  const [items, total] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .select('name email role createdAt')
      .lean(),
    conditions.length === 0 ? User.estimatedDocumentCount() : User.countDocuments(filter),
  ]);

  return {
    code: 'USERS_FETCHED',
    data: {
      items: items.map(formatUser),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    },
  };
}

export async function updateUserRole(adminId, userId, role) {
  if (!mongoose.isValidObjectId(userId)) {
    throw new HttpError(400, 'INVALID_ID');
  }

  if (!['user', 'admin'].includes(role)) {
    throw new HttpError(400, 'INVALID_ROLE', {
      fieldErrors: { role: 'INVALID_ROLE' },
    });
  }

  if (String(userId) === String(adminId)) {
    throw new HttpError(400, 'CANNOT_CHANGE_OWN_ROLE');
  }

  const user = await User.findByIdAndUpdate(
    userId,
    { $set: { role } },
    { new: true, select: 'name email role createdAt' },
  ).lean();

  if (!user) {
    throw new HttpError(404, 'USER_NOT_FOUND');
  }

  return {
    code: 'USER_ROLE_UPDATED',
    params: { name: user.name, role },
    data: { user: formatUser(user) },
  };
}

export async function listProducts({
  page: pageRaw,
  limit: limitRaw,
  search = '',
  category = '',
  status = 'all',
} = {}) {
  const { page, limit, skip } = clampPagination(pageRaw, limitRaw);
  const filter = {};

  if (status === 'active') {
    filter.isActive = true;
  } else if (status === 'inactive') {
    filter.isActive = false;
  }

  const trimmedCategory = typeof category === 'string' ? category.trim() : '';
  if (trimmedCategory) {
    filter.category = new RegExp(`^${escapeRegex(trimmedCategory)}$`, 'i');
  }

  const trimmedSearch = typeof search === 'string' ? search.trim() : '';
  if (trimmedSearch) {
    const regex = new RegExp(escapeRegex(trimmedSearch), 'i');
    filter.$or = [{ name: regex }, { category: regex }, { slug: regex }];
  }

  const [items, total] = await Promise.all([
    Product.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Object.keys(filter).length === 0 ? Product.estimatedDocumentCount() : Product.countDocuments(filter),
  ]);

  return {
    code: 'PRODUCTS_FETCHED',
    data: {
      items: items.map(formatProduct),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    },
  };
}

export async function getProduct(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new HttpError(400, 'INVALID_ID');
  }

  const product = await Product.findById(id).lean();
  if (!product) {
    throw new HttpError(404, 'PRODUCT_NOT_FOUND');
  }

  return {
    code: 'PRODUCT_FETCHED',
    data: { product: formatProduct(product) },
  };
}

export async function createProduct(adminId, body, files = []) {
  const parsed = validateProductInput(body, { partial: false, filesCount: files.length });
  const uploaded = await uploadImages(files);

  try {
    const product = await Product.create({
      ...parsed,
      slug: slugifyName(parsed.name),
      images: uploaded,
      createdBy: adminId,
    });

    return {
      status: 201,
      code: 'PRODUCT_CREATED',
      params: { name: product.name },
      data: { product: formatProduct(product) },
    };
  } catch (error) {
    await deleteImages(uploaded.map((img) => img.publicId));
    throw error;
  }
}

export async function updateProduct(id, body = {}, files = []) {
  if (!mongoose.isValidObjectId(id)) {
    throw new HttpError(400, 'INVALID_ID');
  }

  const existing = await Product.findById(id).lean();
  if (!existing) {
    throw new HttpError(404, 'PRODUCT_NOT_FOUND');
  }

  const parsed = validateProductInput(body, { partial: true, filesCount: files.length });

  const effectivePrice = parsed.price !== undefined ? parsed.price : existing.price;
  const effectiveDiscount =
    parsed.discountPrice !== undefined ? parsed.discountPrice : existing.discountPrice;

  if (effectiveDiscount !== null && effectiveDiscount > effectivePrice) {
    throw new HttpError(400, 'VALIDATION_FAILED', {
      fieldErrors: { discountPrice: 'DISCOUNT_PRICE_INVALID' },
    });
  }

  const removeIds = parseRemoveImageIds(body.removeImageIds);
  const removeSet = new Set(removeIds);

  const keptImages = (existing.images ?? []).filter((img) => !removeSet.has(img.publicId));
  const finalCount = keptImages.length + files.length;

  if (finalCount < 1) {
    throw new HttpError(400, 'VALIDATION_FAILED', {
      fieldErrors: { images: 'IMAGES_REQUIRED' },
    });
  }

  if (finalCount > productConfig.maxImages) {
    const params = { max: productConfig.maxImages };
    throw new HttpError(400, 'TOO_MANY_IMAGES', {
      params,
      fieldErrors: { images: { code: 'TOO_MANY_IMAGES', params } },
    });
  }

  const uploaded = files.length > 0 ? await uploadImages(files) : [];

  try {
    const updated = await Product.findByIdAndUpdate(
      id,
      {
        $set: {
          ...parsed,
          images: [...keptImages, ...uploaded],
        },
      },
      { new: true },
    ).lean();

    const removedPublicIds = (existing.images ?? [])
      .filter((img) => removeSet.has(img.publicId))
      .map((img) => img.publicId);
    await deleteImages(removedPublicIds);

    if ((existing.stock ?? 0) <= 0 && (updated.stock ?? 0) > 0 && updated.isActive) {
      notifyRestockedProduct(updated).catch((err) =>
        console.error('Back-in-stock notify error:', err),
      );
    }

    return {
      code: 'PRODUCT_UPDATED',
      params: { name: updated.name },
      data: { product: formatProduct(updated) },
    };
  } catch (error) {
    if (uploaded.length > 0) {
      await deleteImages(uploaded.map((img) => img.publicId));
    }
    throw error;
  }
}

export async function deleteProduct(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new HttpError(400, 'INVALID_ID');
  }

  const deleted = await Product.findByIdAndDelete(id).lean();
  if (!deleted) {
    throw new HttpError(404, 'PRODUCT_NOT_FOUND');
  }

  await deleteImages((deleted.images ?? []).map((img) => img.publicId));

  return {
    code: 'PRODUCT_DELETED',
    params: { name: deleted.name },
  };
}

const VALID_ORDER_STATUSES = ['placed', 'confirmed', 'shipped', 'delivered', 'cancelled'];

function formatAdminOrder(order, userMap) {
  const customer = userMap.get(order.userId?.toString()) ?? null;
  return {
    id: order._id.toString(),
    orderNumber: order.orderNumber,
    customer: customer
      ? { id: customer._id.toString(), name: customer.name, email: customer.email }
      : null,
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

export async function listOrders({ page: pageRaw, limit: limitRaw, search = '', status = 'all' } = {}) {
  const { page, limit, skip } = clampPagination(pageRaw, limitRaw);
  const filter = {};

  if (status && status !== 'all' && VALID_ORDER_STATUSES.includes(status)) {
    filter.status = status;
  }

  const trimmedSearch = typeof search === 'string' ? search.trim() : '';
  if (trimmedSearch) {
    const regex = new RegExp(escapeRegex(trimmedSearch), 'i');
    const orClauses = [
      { orderNumber: new RegExp(`^${escapeRegex(trimmedSearch.toUpperCase())}`) },
      { 'address.fullName': regex },
      { 'address.phone': regex },
      { 'address.city': regex },
    ];

    if (trimmedSearch.includes('@')) {
      const matchingUsers = await User.find({
        email: new RegExp(`^${escapeRegex(trimmedSearch.toLowerCase())}`),
      })
        .select('_id')
        .limit(50)
        .lean();
      if (matchingUsers.length > 0) {
        orClauses.push({ userId: { $in: matchingUsers.map((u) => u._id) } });
      }
    }

    filter.$or = orClauses;
  }

  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Object.keys(filter).length === 0 ? Order.estimatedDocumentCount() : Order.countDocuments(filter),
  ]);

  const userIds = [...new Set(orders.map((o) => o.userId?.toString()).filter(Boolean))];
  const users =
    userIds.length > 0
      ? await User.find({ _id: { $in: userIds } }).select('name email').lean()
      : [];
  const userMap = new Map(users.map((u) => [u._id.toString(), u]));

  return {
    code: 'ORDERS_FETCHED',
    data: {
      items: orders.map((order) => formatAdminOrder(order, userMap)),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    },
  };
}

export async function updateOrderStatus(
  orderId,
  { status, carrier = '', trackingNumber = '', note = '' } = {},
  lang = 'en',
) {
  if (!mongoose.isValidObjectId(orderId)) {
    throw new HttpError(400, 'INVALID_ID');
  }

  if (!VALID_ORDER_STATUSES.includes(status)) {
    throw new HttpError(400, 'INVALID_ORDER_STATUS', {
      fieldErrors: { status: 'INVALID_ORDER_STATUS' },
    });
  }

  const existing = await Order.findById(orderId);
  if (!existing) {
    throw new HttpError(404, 'ORDER_NOT_FOUND');
  }

  const prevStatus = existing.status;
  const now = new Date();

  existing.status = status;
  existing.tracking = {
    carrier: typeof carrier === 'string' ? carrier.trim() : existing.tracking?.carrier ?? '',
    trackingNumber:
      typeof trackingNumber === 'string'
        ? trackingNumber.trim()
        : existing.tracking?.trackingNumber ?? '',
    note: typeof note === 'string' ? note.trim() : '',
    updatedAt: now,
  };
  existing.statusHistory.push({
    status,
    note: existing.tracking.note || `Status updated to ${status}`,
    updatedAt: now,
  });

  await existing.save();

  // Restore stock if cancelling an active order
  if (status === 'cancelled' && prevStatus !== 'cancelled') {
    await Promise.all(
      existing.items.map(async (item) => {
        try {
          const before = await Product.findById(item.productId).select('stock').lean();
          const after = await Product.findByIdAndUpdate(
            item.productId,
            { $inc: { stock: item.quantity } },
            { returnDocument: 'after' },
          ).lean();
          if (before && (before.stock ?? 0) <= 0 && after && after.stock > 0 && after.isActive) {
            notifyRestockedProduct(after, lang).catch((err) =>
              console.error('Back-in-stock notify error:', err),
            );
          }
        } catch {
          // Ignore individual restore failure
        }
      }),
    );
  }

  const user = await User.findById(existing.userId).select('name email').lean();
  const userMap = new Map(user ? [[user._id.toString(), user]] : []);
  const formatted = formatAdminOrder(existing.toObject(), userMap);

  if (user?.email) {
    sendOrderStatusEmail({
      to: user.email,
      userName: user.name,
      order: formatted,
      lang,
    }).catch((err) => console.error('Order status email error:', err));
  }

  return {
    code: 'ORDER_STATUS_UPDATED',
    params: { orderNumber: existing.orderNumber, status },
    data: { order: formatted },
  };
}
