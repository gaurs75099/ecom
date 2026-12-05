import mongoose from 'mongoose';
import { productConfig } from '../config/product.config.js';
import { Product } from '../models/productModel.js';
import { HttpError } from '../utils/httpError.js';
import { thumbUrl } from './imageService.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function clampPagination(pageRaw, limitRaw) {
  const page = Math.max(1, Number.parseInt(pageRaw, 10) || 1);
  const requestedLimit = Number.parseInt(limitRaw, 10) || productConfig.pagination.defaultLimit;
  const limit = Math.min(productConfig.pagination.maxLimit, Math.max(1, requestedLimit));
  return { page, limit, skip: (page - 1) * limit };
}

function formatPublicProduct(product) {
  const images = (product.images ?? []).map((img) => ({
    url: img.url,
    publicId: img.publicId,
    width: img.width ?? 0,
    height: img.height ?? 0,
  }));
  const firstImage = images[0];
  const createdMs = product.createdAt ? new Date(product.createdAt).getTime() : 0;
  const newWindowMs = productConfig.newBadgeDays * 24 * 60 * 60 * 1000;
  const isNew = createdMs > 0 && Date.now() - createdMs < newWindowMs;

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
    isNew,
    createdAt: product.createdAt,
  };
}

function getSortSpec(sort) {
  switch (sort) {
    case 'price_asc':
      return { price: 1, createdAt: -1 };
    case 'price_desc':
      return { price: -1, createdAt: -1 };
    case 'name_asc':
      return { name: 1 };
    default:
      return { createdAt: -1 };
  }
}

export async function listPublicProducts({
  page: pageRaw,
  limit: limitRaw,
  search = '',
  category = '',
  minPrice,
  maxPrice,
  inStock,
  sort = 'newest',
} = {}) {
  const { page, limit, skip } = clampPagination(pageRaw, limitRaw);
  const filter = { isActive: true };

  const trimmedCategory = typeof category === 'string' ? category.trim() : '';
  if (trimmedCategory) {
    filter.category = new RegExp(`^${escapeRegex(trimmedCategory)}$`, 'i');
  }

  const trimmedSearch = typeof search === 'string' ? search.trim() : '';
  if (trimmedSearch) {
    const regex = new RegExp(escapeRegex(trimmedSearch), 'i');
    filter.$or = [{ name: regex }, { category: regex }, { description: regex }, { slug: regex }];
  }

  const priceFilter = {};
  if (minPrice !== undefined && minPrice !== '' && Number.isFinite(Number(minPrice))) {
    priceFilter.$gte = Math.max(0, Number(minPrice));
  }
  if (maxPrice !== undefined && maxPrice !== '' && Number.isFinite(Number(maxPrice))) {
    priceFilter.$lte = Math.max(0, Number(maxPrice));
  }
  if (Object.keys(priceFilter).length > 0) {
    filter.price = priceFilter;
  }

  if (inStock === true || String(inStock).toLowerCase() === 'true') {
    filter.stock = { $gt: 0 };
  }

  const sortSpec = getSortSpec(sort);

  const [items, total] = await Promise.all([
    Product.find(filter).sort(sortSpec).skip(skip).limit(limit).lean(),
    Product.countDocuments(filter),
  ]);

  return {
    code: 'PRODUCTS_FETCHED',
    data: {
      items: items.map(formatPublicProduct),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    },
  };
}

export async function listCategories() {
  const raw = await Product.distinct('category', { isActive: true });
  const categories = raw.filter(Boolean).sort((a, b) => a.localeCompare(b));

  return {
    code: 'CATEGORIES_FETCHED',
    data: { categories },
  };
}

export async function getPublicProduct(idOrSlug) {
  const key = typeof idOrSlug === 'string' ? idOrSlug.trim() : '';
  if (!key) {
    throw new HttpError(404, 'PRODUCT_NOT_FOUND');
  }

  const query = mongoose.isValidObjectId(key)
    ? { isActive: true, $or: [{ _id: key }, { slug: key }] }
    : { isActive: true, slug: key };

  const product = await Product.findOne(query).lean();
  if (!product) {
    throw new HttpError(404, 'PRODUCT_NOT_FOUND');
  }

  return {
    code: 'PRODUCT_FETCHED',
    data: { product: formatPublicProduct(product) },
  };
}
