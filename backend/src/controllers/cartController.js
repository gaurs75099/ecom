import * as cartService from '../services/cartService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function getCart(request, response, next) {
  try {
    const result = await cartService.getCart(request.userId);
    sendSuccess(request, response, result);
  } catch (error) {
    next(error);
  }
}

export async function addToCart(request, response, next) {
  try {
    const result = await cartService.addToCart(request.userId, request.body ?? {});
    sendSuccess(request, response, result);
  } catch (error) {
    next(error);
  }
}

export async function updateCartItem(request, response, next) {
  try {
    const result = await cartService.updateCartItem(
      request.userId,
      request.params.productId,
      request.body ?? {},
    );
    sendSuccess(request, response, result);
  } catch (error) {
    next(error);
  }
}

export async function removeFromCart(request, response, next) {
  try {
    const result = await cartService.removeFromCart(request.userId, request.params.productId);
    sendSuccess(request, response, result);
  } catch (error) {
    next(error);
  }
}

export async function clearCart(request, response, next) {
  try {
    const result = await cartService.clearCart(request.userId);
    sendSuccess(request, response, result);
  } catch (error) {
    next(error);
  }
}
