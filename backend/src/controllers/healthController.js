import { getHealthStatus } from '../services/healthService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export function getHealth(request, response) {
  sendSuccess(request, response, {
    code: 'HEALTH_OK',
    data: getHealthStatus(),
  });
}
