import type { AppConfig } from '../config/config';
import { AppError, RateLimitError } from '../errors/AppError';
import type { Logger } from '../logging/logger';
import { jsonError } from '../utils/http';

export function handleWorkerError(
  error: unknown,
  config: AppConfig,
  requestId: string,
  logger: Logger
): Response {
  if (error instanceof AppError) {
    const extraHeaders: Record<string, string> = {};
    if (error instanceof RateLimitError) {
      extraHeaders['Retry-After'] = String(error.retryAfterSeconds);
    }

    if (error.status >= 500) {
      logger.error('request.service_error', {
        status: error.status,
        code: error.code,
        message: error.message,
      });
    } else {
      logger.warn('request.client_error', {
        status: error.status,
        code: error.code,
      });
    }

    return jsonError(
      error.status,
      error.code,
      error.expose ? error.message : 'An internal service error occurred.',
      config.apiVersion,
      requestId,
      error.expose ? error.details : undefined,
      extraHeaders
    );
  }

  logger.error('request.unhandled_exception', {
    error: error instanceof Error ? error.message : 'Unknown non-Error exception',
  });

  return jsonError(
    500,
    'INTERNAL_SERVER_ERROR',
    'An unexpected internal error occurred.',
    config.apiVersion,
    requestId
  );
}
