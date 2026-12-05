import * as orderService from '../services/orderService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function listOrders(request, response, next) {
  try {
    const result = await orderService.listOrders(request.userId);
    sendSuccess(request, response, result);
  } catch (error) {
    next(error);
  }
}

export async function getOrder(request, response, next) {
  try {
    const result = await orderService.getOrder(request.userId, request.params.id);
    sendSuccess(request, response, result);
  } catch (error) {
    next(error);
  }
}

export async function placeOrder(request, response, next) {
  try {
    const result = await orderService.placeOrder(request.userId, request.body ?? {}, request.lang);
    sendSuccess(request, response, result);
  } catch (error) {
    next(error);
  }
}
