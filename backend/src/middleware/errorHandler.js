import { t } from '../i18n/messages.js';

function translateFieldErrors(lang, fieldErrors = {}) {
  const translated = {};
  for (const [field, spec] of Object.entries(fieldErrors)) {
    if (typeof spec === 'string') {
      translated[field] = t(lang, spec);
    } else if (spec && typeof spec === 'object' && spec.code) {
      translated[field] = t(lang, spec.code, spec.params ?? {});
    }
  }
  return translated;
}

export function errorHandler(error, request, response, _next) {
  const lang = request.lang ?? 'en';

  if (error?.type === 'entity.parse.failed') {
    response.status(400).json({
      success: false,
      code: 'INVALID_JSON',
      message: t(lang, 'INVALID_JSON'),
    });
    return;
  }

  if (error?.type === 'entity.too.large') {
    response.status(413).json({
      success: false,
      code: 'PAYLOAD_TOO_LARGE',
      message: t(lang, 'PAYLOAD_TOO_LARGE'),
    });
    return;
  }

  if (error?.status) {
    const code = error.code ?? error.message ?? 'INTERNAL_ERROR';
    const errors = translateFieldErrors(lang, error.fieldErrors);
    const body = {
      success: false,
      code,
      message: t(lang, code, error.params ?? {}),
      ...(Object.keys(errors).length > 0 ? { errors } : {}),
      ...(error.extra ?? {}),
    };
    response.status(error.status).json(body);
    return;
  }

  console.error(error);
  response.status(500).json({
    success: false,
    code: 'INTERNAL_ERROR',
    message: t(lang, 'INTERNAL_ERROR'),
  });
}
