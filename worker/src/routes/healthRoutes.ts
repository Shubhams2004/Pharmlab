import { jsonSuccess } from '../utils/http';
import type { ApiRouter } from './router';

export function registerHealthRoutes(router: ApiRouter, apiPrefix: string): void {
  router.on('GET', `${apiPrefix}/health`, async ({ config, context }) => {
    return jsonSuccess(
      {
        status: 'ok',
        service: 'pharmlab-api',
        version: config.apiVersion,
        environment: config.environment,
        timestamp: new Date().toISOString(),
      },
      config.apiVersion,
      context.requestId
    );
  });
}
