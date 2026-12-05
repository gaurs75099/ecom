export function languageMiddleware(request, _response, next) {
  const header = String(request.headers['accept-language'] ?? '').trim().toLowerCase();
  request.lang = header.startsWith('hi') ? 'hi' : 'en';
  next();
}
