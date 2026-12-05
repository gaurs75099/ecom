import * as addressService from '../services/addressService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function listAddresses(request, response, next) {
  try {
    const result = await addressService.listAddresses(request.userId);
    sendSuccess(request, response, result);
  } catch (error) {
    next(error);
  }
}

export async function createAddress(request, response, next) {
  try {
    const result = await addressService.createAddress(request.userId, request.body ?? {});
    sendSuccess(request, response, result);
  } catch (error) {
    next(error);
  }
}

export async function updateAddress(request, response, next) {
  try {
    const result = await addressService.updateAddress(
      request.userId,
      request.params.id,
      request.body ?? {},
    );
    sendSuccess(request, response, result);
  } catch (error) {
    next(error);
  }
}

export async function deleteAddress(request, response, next) {
  try {
    const result = await addressService.deleteAddress(request.userId, request.params.id);
    sendSuccess(request, response, result);
  } catch (error) {
    next(error);
  }
}
