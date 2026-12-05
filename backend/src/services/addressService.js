import mongoose from 'mongoose';
import { orderConfig } from '../config/order.config.js';
import { Address } from '../models/addressModel.js';
import { HttpError } from '../utils/httpError.js';
import { assertValid, validateName } from '../validators/authValidators.js';

const PHONE_REGEX = /^[6-9]\d{9}$/;
const PINCODE_REGEX = /^\d{6}$/;

function formatAddress(addr) {
  return {
    id: addr._id.toString(),
    label: addr.label ?? 'Home',
    fullName: addr.fullName,
    phone: addr.phone,
    line1: addr.line1,
    line2: addr.line2 ?? '',
    city: addr.city,
    state: addr.state,
    pincode: addr.pincode,
    isDefault: Boolean(addr.isDefault),
    createdAt: addr.createdAt,
  };
}

function validateAddressInput(body = {}) {
  const fieldErrors = {};

  const fullNameErr = validateName(body.fullName);
  if (fullNameErr) {
    fieldErrors.fullName = fullNameErr;
  }

  const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
  if (!phone) {
    fieldErrors.phone = 'PHONE_REQUIRED';
  } else if (!PHONE_REGEX.test(phone)) {
    fieldErrors.phone = 'PHONE_INVALID';
  }

  const line1 = typeof body.line1 === 'string' ? body.line1.trim() : '';
  if (!line1) {
    fieldErrors.line1 = 'ADDRESS_LINE1_REQUIRED';
  }

  const city = typeof body.city === 'string' ? body.city.trim() : '';
  if (!city) {
    fieldErrors.city = 'CITY_REQUIRED';
  }

  const state = typeof body.state === 'string' ? body.state.trim() : '';
  if (!state) {
    fieldErrors.state = 'STATE_REQUIRED';
  }

  const pincode = typeof body.pincode === 'string' ? body.pincode.trim() : '';
  if (!pincode) {
    fieldErrors.pincode = 'PINCODE_REQUIRED';
  } else if (!PINCODE_REGEX.test(pincode)) {
    fieldErrors.pincode = 'PINCODE_INVALID';
  }

  assertValid(fieldErrors);

  const label = ['Home', 'Work', 'Other'].includes(body.label) ? body.label : 'Home';
  const line2 = typeof body.line2 === 'string' ? body.line2.trim() : '';

  return {
    label,
    fullName: body.fullName.trim(),
    phone,
    line1,
    line2,
    city,
    state,
    pincode,
    isDefault: Boolean(body.isDefault),
  };
}

export async function listAddresses(userId) {
  const addresses = await Address.find({ userId })
    .sort({ isDefault: -1, createdAt: -1 })
    .lean();

  return {
    code: 'ADDRESSES_FETCHED',
    data: {
      items: addresses.map(formatAddress),
    },
  };
}

export async function createAddress(userId, body = {}) {
  const count = await Address.countDocuments({ userId });
  if (count >= orderConfig.maxAddresses) {
    throw new HttpError(400, 'MAX_ADDRESSES_REACHED', {
      params: { max: orderConfig.maxAddresses },
    });
  }

  const parsed = validateAddressInput(body);
  const shouldBeDefault = parsed.isDefault || count === 0;

  if (shouldBeDefault) {
    await Address.updateMany({ userId }, { $set: { isDefault: false } });
  }

  const address = await Address.create({
    userId,
    ...parsed,
    isDefault: shouldBeDefault,
  });

  return {
    status: 201,
    code: 'ADDRESS_CREATED',
    data: { address: formatAddress(address) },
  };
}

export async function updateAddress(userId, addressId, body = {}) {
  if (!mongoose.isValidObjectId(addressId)) {
    throw new HttpError(400, 'INVALID_ID');
  }

  const existing = await Address.findOne({ _id: addressId, userId }).lean();
  if (!existing) {
    throw new HttpError(404, 'ADDRESS_NOT_FOUND');
  }

  const parsed = validateAddressInput({ ...existing, ...body });

  if (parsed.isDefault) {
    await Address.updateMany({ userId, _id: { $ne: addressId } }, { $set: { isDefault: false } });
  }

  const updated = await Address.findOneAndUpdate(
    { _id: addressId, userId },
    { $set: parsed },
    { returnDocument: 'after' },
  ).lean();

  return {
    code: 'ADDRESS_UPDATED',
    data: { address: formatAddress(updated) },
  };
}

export async function deleteAddress(userId, addressId) {
  if (!mongoose.isValidObjectId(addressId)) {
    throw new HttpError(400, 'INVALID_ID');
  }

  const deleted = await Address.findOneAndDelete({ _id: addressId, userId }).lean();
  if (!deleted) {
    throw new HttpError(404, 'ADDRESS_NOT_FOUND');
  }

  if (deleted.isDefault) {
    const nextLatest = await Address.findOne({ userId }).sort({ createdAt: -1 });
    if (nextLatest) {
      nextLatest.isDefault = true;
      await nextLatest.save();
    }
  }

  return {
    code: 'ADDRESS_DELETED',
  };
}
