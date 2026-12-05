import * as productService from '../services/productService.js';
import { subscribeStockAlert } from '../services/stockAlertService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function listProducts(request, response, next) {
  try {
    const result = await productService.listPublicProducts(request.query);
    sendSuccess(request, response, result);
  } catch (error) {
    next(error);
  }
}

export async function listCategories(request, response, next) {
  try {
    const result = await productService.listCategories();
    sendSuccess(request, response, result);
  } catch (error) {
    next(error);
  }
}

export async function getProduct(request, response, next) {
  try {
    const result = await productService.getPublicProduct(request.params.idOrSlug);
    sendSuccess(request, response, result);
  } catch (error) {
    next(error);
  }
}

export async function notifyStock(request, response, next) {
  try {
    const result = await subscribeStockAlert(request.userId, request.params.id);
    sendSuccess(request, response, result);
  } catch (error) {
    next(error);
  }
}
