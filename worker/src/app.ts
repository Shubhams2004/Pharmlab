import type { JwkProvider } from './auth/firebaseJwt';
import { loadConfig } from './config/config';
import { createLogger } from './logging/logger';
import { applyCorsHeaders, enforceCorsOrigin, handleCorsPreflight } from './middleware/cors';
import { handleWorkerError } from './middleware/errorHandler';
import {
  enforceRateLimit,
  MemorySlidingWindowRateLimiter,
  type RateLimiter,
} from './middleware/rateLimit';
import { registerDocumentsRoutes } from './routes/documentsRoutes';
import { registerHealthRoutes } from './routes/healthRoutes';
import { registerKnowledgeRoutes } from './routes/knowledgeRoutes';
import { registerLibraryRoutes } from './routes/libraryRoutes';
import { registerResourcesRoutes } from './routes/resourcesRoutes';
import { ApiRouter } from './routes/router';
import { registerSystemRoutes } from './routes/systemRoutes';
import { registerUsersRoutes } from './routes/usersRoutes';
import type { Env, RequestContext } from './types/env';
import { extractClientIp } from './utils/http';

export interface WorkerAppDependencies {
  jwkProvider?: JwkProvider;
  rateLimiter?: RateLimiter;
}

function buildRouter(apiVersion: string): ApiRouter {
  const router = new ApiRouter();
  const apiPrefix = `/api/${apiVersion}`;

  registerHealthRoutes(router, apiPrefix);
  registerSystemRoutes(router, apiPrefix);
  registerResourcesRoutes(router, apiPrefix);
  registerDocumentsRoutes(router, apiPrefix);
  registerKnowledgeRoutes(router, apiPrefix);
  registerUsersRoutes(router, apiPrefix);
  registerLibraryRoutes(router, apiPrefix);

  return router;
}

export function createWorkerHandler(deps: WorkerAppDependencies = {}) {
  let defaultLimiter: RateLimiter | null = null;

  return {
    async fetch(request: Request, env: Env): Promise<Response> {
      const config = loadConfig(env);
      const requestId = request.headers.get('X-Request-Id')?.trim() || crypto.randomUUID();
      const logger = createLogger(config.logLevel, requestId);
      const origin = request.headers.get('Origin');
      const clientIp = extractClientIp(request);

      const context: RequestContext = {
        requestId,
        startTimeMs: Date.now(),
        clientIp,
        origin,
        user: null,
        routeParams: {},
      };

      const url = new URL(request.url);
      let rateLimitHeaders: Record<string, string> = {};

      try {
        // 1. Preflight CORS check
        const preflight = handleCorsPreflight(request, config);
        if (preflight) {
          return preflight;
        }

        // 2. Origin allowlist enforcement
        enforceCorsOrigin(request, config);

        // 3. Sliding-window rate limiting per client IP + route group
        const limiter =
          deps.rateLimiter ??
          (defaultLimiter ??= new MemorySlidingWindowRateLimiter(
            config.rateLimitMaxRequests,
            config.rateLimitWindowSeconds
          ));
        rateLimitHeaders = enforceRateLimit(limiter, clientIp);

        // 4. Versioned API route dispatch
        const router = buildRouter(config.apiVersion);
        const response = await router.dispatch({
          request,
          url,
          env,
          config,
          context,
          logger,
          jwkProvider: deps.jwkProvider,
        });

        const withRateHeaders = attachHeaders(response, rateLimitHeaders);
        const finalResponse = applyCorsHeaders(withRateHeaders, origin, config);

        logger.info('request.completed', {
          method: request.method,
          path: url.pathname,
          status: finalResponse.status,
          durationMs: Date.now() - context.startTimeMs,
          authenticated: Boolean(context.user),
        });

        return finalResponse;
      } catch (error) {
        const errorResponse = handleWorkerError(error, config, requestId, logger);
        const withRateHeaders = attachHeaders(errorResponse, rateLimitHeaders);

        // Always attach CORS headers if origin is allowed so browser clients receive structured JSON errors
        return applyCorsHeaders(withRateHeaders, origin, config);
      }
    },
  };
}

function attachHeaders(response: Response, extraHeaders: Record<string, string>): Response {
  if (Object.keys(extraHeaders).length === 0) {
    return response;
  }
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(extraHeaders)) {
    headers.set(key, value);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
