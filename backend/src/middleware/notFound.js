import { HttpError } from '../utils/httpError.js';

export function notFound(_request, _response, next) {
  next(new HttpError(404, 'ROUTE_NOT_FOUND'));
}
