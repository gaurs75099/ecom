import { t } from '../i18n/messages.js';

export function sendSuccess(request, response, { status = 200, code, params = {}, data = null }) {
  response.status(status).json({
    success: true,
    code,
    message: t(request.lang, code, params),
    data,
  });
}
