import * as adminService from '../services/adminService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function getDashboard(request, response, next) {
  try {
    const result = await adminService.getDashboard();
    sendSuccess(request, response, result);
  } catch (error) {
    next(error);
  }
}

export async function listUsers(request, response, next) {
  try {
    const result = await adminService.listUsers(request.query);
    sendSuccess(request, response, result);
  } catch (error) {
    next(error);
  }
}

export async function updateUserRole(request, response, next) {
  try {
    const result = await adminService.updateUserRole(
      request.userId,
      request.params.id,
      request.body?.role,
    );
    sendSuccess(request, response, result);
  } catch (error) {
    next(error);
  }
}

export async function listProducts(request, response, next) {
  try {
    const result = await adminService.listProducts(request.query);
    sendSuccess(request, response, result);
  } catch (error) {
    next(error);
  }
}

export async function getProduct(request, response, next) {
  try {
    const result = await adminService.getProduct(request.params.id);
    sendSuccess(request, response, result);
  } catch (error) {
    next(error);
  }
}

export async function createProduct(request, response, next) {
  try {
    const result = await adminService.createProduct(
      request.userId,
      request.body ?? {},
      request.files ?? [],
    );
    sendSuccess(request, response, result);
  } catch (error) {
    next(error);
  }
}

export async function updateProduct(request, response, next) {
  try {
    const result = await adminService.updateProduct(
      request.params.id,
      request.body ?? {},
      request.files ?? [],
    );
    sendSuccess(request, response, result);
  } catch (error) {
    next(error);
  }
}

export async function deleteProduct(request, response, next) {
  try {
    const result = await adminService.deleteProduct(request.params.id);
    sendSuccess(request, response, result);
  } catch (error) {
    next(error);
  }
}

export async function listOrders(request, response, next) {
  try {
    const result = await adminService.listOrders(request.query);
    sendSuccess(request, response, result);
  } catch (error) {
    next(error);
  }
}

export async function updateOrderStatus(request, response, next) {
  try {
    const result = await adminService.updateOrderStatus(
      request.params.id,
      request.body ?? {},
      request.lang,
    );
    sendSuccess(request, response, result);
  } catch (error) {
    next(error);
  }
}
