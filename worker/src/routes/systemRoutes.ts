import { USER_ROLES } from '../types/env';
import { jsonSuccess } from '../utils/http';
import type { ApiRouter } from './router';

export function registerSystemRoutes(router: ApiRouter, apiPrefix: string): void {
  router.on('GET', `${apiPrefix}/system`, async ({ config, context }) => {
    const readyForAuthenticatedWrites =
      config.bindings.d1Configured && config.bindings.firebaseAuthConfigured;

    return jsonSuccess(
      {
        service: 'pharmlab-api',
        apiVersion: config.apiVersion,
        environment: config.environment,
        capabilities: {
          database: {
            provider: 'cloudflare-d1',
            configured: config.bindings.d1Configured,
          },
          objectStorage: {
            provider: 'cloudflare-r2',
            configured: config.bindings.r2Configured,
          },
          authentication: {
            provider: 'firebase-id-token-rs256',
            configured: config.bindings.firebaseAuthConfigured,
          },
          aiSynthesis: {
            provider: 'gemini-api-optional',
            configured: config.bindings.geminiConfigured,
            model: 'gemini-4-hydrogen',
          },
          readyForAuthenticatedWrites,
        },
        policies: {
          supportedRoles: USER_ROLES,
          maxRequestBodyBytes: config.maxRequestBodyBytes,
          maxUploadBytes: config.maxUploadBytes,
          rateLimit: {
            maxRequests: config.rateLimitMaxRequests,
            windowSeconds: config.rateLimitWindowSeconds,
          },
        },
      },
      config.apiVersion,
      context.requestId
    );
  });
}
