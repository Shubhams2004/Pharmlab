import type { JwkProvider } from '../auth/firebaseJwt';
import type { AppConfig } from '../config/config';
import { MethodNotAllowedError, NotFoundError } from '../errors/AppError';
import type { Logger } from '../logging/logger';
import type { Env, RequestContext } from '../types/env';

export interface RouteDeps {
  request: Request;
  url: URL;
  env: Env;
  config: AppConfig;
  context: RequestContext;
  logger: Logger;
  jwkProvider?: JwkProvider;
}

export type RouteHandler = (deps: RouteDeps) => Promise<Response>;

interface CompiledRoute {
  method: string;
  segments: string[];
  handler: RouteHandler;
}

export class ApiRouter {
  private readonly routes: CompiledRoute[] = [];

  public on(method: string, path: string, handler: RouteHandler): void {
    const normalizedPath = path.replace(/^\/+|\/+$/g, '');
    const segments = normalizedPath.length === 0 ? [] : normalizedPath.split('/');
    this.routes.push({
      method: method.toUpperCase(),
      segments,
      handler,
    });
  }

  public async dispatch(deps: RouteDeps): Promise<Response> {
    const rawPath = deps.url.pathname.replace(/^\/+|\/+$/g, '');
    const incomingSegments = rawPath.length === 0 ? [] : rawPath.split('/');
    const method = deps.request.method.toUpperCase();

    const matchedMethodsForPath: string[] = [];

    for (const route of this.routes) {
      const params = matchSegments(route.segments, incomingSegments);
      if (!params) continue;

      if (route.method === method) {
        deps.context.routeParams = params;
        return route.handler(deps);
      }
      matchedMethodsForPath.push(route.method);
    }

    if (matchedMethodsForPath.length > 0) {
      throw new MethodNotAllowedError(method, Array.from(new Set(matchedMethodsForPath)));
    }

    throw new NotFoundError(`No API route matches '${deps.url.pathname}'.`);
  }
}

function matchSegments(
  patternSegments: string[],
  incomingSegments: string[]
): Record<string, string> | null {
  if (patternSegments.length !== incomingSegments.length) {
    return null;
  }

  const params: Record<string, string> = {};
  for (let i = 0; i < patternSegments.length; i += 1) {
    const pattern = patternSegments[i];
    const value = incomingSegments[i];
    if (pattern.startsWith(':')) {
      const paramName = pattern.slice(1);
      params[paramName] = decodeURIComponent(value);
    } else if (pattern !== value) {
      return null;
    }
  }
  return params;
}
