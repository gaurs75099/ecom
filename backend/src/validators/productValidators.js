import { productConfig } from '../config/product.config.js';
import { assertValid } from './authValidators.js';

const DECIMAL_2_REGEX = /^\d+(\.\d{1,2})?$/;

function parseBoolean(value) {
  if (typeof value === 'boolean') {
    return value;
  }
  if (typeof value === 'string') {
    const lower = value.trim().toLowerCase();
    if (lower === 'true' || lower === '1') return true;
    if (lower === 'false' || lower === '0') return false;
  }
  return null;
}

export function validateProductInput(body = {}, { partial = false, filesCount = 0 } = {}) {
  const fieldErrors = {};
  const parsed = {};

  const has = (key) => Object.prototype.hasOwnProperty.call(body, key);

  if (!partial || has('name')) {
    const rawName = typeof body.name === 'string' ? body.name.trim() : '';
    if (!rawName) {
      fieldErrors.name = 'PRODUCT_NAME_REQUIRED';
    } else if (
      rawName.length < productConfig.name.min ||
      rawName.length > productConfig.name.max
    ) {
      fieldErrors.name = {
        code: 'PRODUCT_NAME_LENGTH',
        params: { min: productConfig.name.min, max: productConfig.name.max },
      };
    } else {
      parsed.name = rawName;
    }
  }

  if (!partial || has('description')) {
    if (body.description === undefined || body.description === null) {
      parsed.description = '';
    } else if (typeof body.description !== 'string') {
      fieldErrors.description = 'INVALID_INPUT';
    } else {
      const desc = body.description.trim();
      if (desc.length > productConfig.description.max) {
        fieldErrors.description = {
          code: 'DESCRIPTION_LENGTH',
          params: { max: productConfig.description.max },
        };
      } else {
        parsed.description = desc;
      }
    }
  }

  if (!partial || has('price')) {
    const str = body.price === undefined || body.price === null ? '' : String(body.price).trim();
    if (!str) {
      fieldErrors.price = 'PRICE_REQUIRED';
    } else {
      const num = Number(str);
      if (!Number.isFinite(num) || num < 0 || !DECIMAL_2_REGEX.test(str)) {
        fieldErrors.price = 'PRICE_INVALID';
      } else {
        parsed.price = num;
      }
    }
  }

  if (!partial || has('discountPrice')) {
    const raw = body.discountPrice;
    const str = raw === undefined || raw === null ? '' : String(raw).trim();
    if (!str) {
      parsed.discountPrice = null;
    } else {
      const num = Number(str);
      if (!Number.isFinite(num) || num < 0 || !DECIMAL_2_REGEX.test(str)) {
        fieldErrors.discountPrice = 'DISCOUNT_PRICE_INVALID';
      } else if (parsed.price !== undefined && num > parsed.price) {
        fieldErrors.discountPrice = 'DISCOUNT_PRICE_INVALID';
      } else {
        parsed.discountPrice = num;
      }
    }
  }

  if (!partial || has('category')) {
    const rawCat = typeof body.category === 'string' ? body.category.trim() : '';
    if (!rawCat) {
      fieldErrors.category = 'CATEGORY_REQUIRED';
    } else if (
      rawCat.length < productConfig.category.min ||
      rawCat.length > productConfig.category.max
    ) {
      fieldErrors.category = {
        code: 'CATEGORY_LENGTH',
        params: { min: productConfig.category.min, max: productConfig.category.max },
      };
    } else {
      parsed.category = rawCat;
    }
  }

  if (!partial || has('stock')) {
    const raw = body.stock;
    const str = raw === undefined || raw === null ? '' : String(raw).trim();
    if (!str) {
      parsed.stock = 0;
    } else {
      const num = Number(str);
      if (!Number.isInteger(num) || num < 0 || !/^\d+$/.test(str)) {
        fieldErrors.stock = 'STOCK_INVALID';
      } else {
        parsed.stock = num;
      }
    }
  }

  if (!partial || has('isActive')) {
    if (body.isActive === undefined || body.isActive === null || body.isActive === '') {
      if (!partial) {
        parsed.isActive = true;
      }
    } else {
      const boolVal = parseBoolean(body.isActive);
      if (boolVal === null) {
        fieldErrors.isActive = 'INVALID_INPUT';
      } else {
        parsed.isActive = boolVal;
      }
    }
  }

  if (!partial && filesCount < 1) {
    fieldErrors.images = 'IMAGES_REQUIRED';
  }

  assertValid(fieldErrors);
  return parsed;
}
