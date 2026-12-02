import type { AppConfig } from '../config/config';
import { ForbiddenError } from '../errors/AppError';

const ALLOWED_METHODS = 'GET, POST, PUT, PATCH, DELETE, OPTIONS';
const ALLOWED_HEADERS = 'Content-Type, Authorization, X-Request-Id';
const EXPOSED_HEADERS = 'X-Request-Id, X-RateLimit-Limit, X-RateLimit-Remaining, X-RateLimit-Reset, Retry-After';

function normalizeOrigin(origin: string): string {
  return origin.trim().replace(/\/+$/, '');
}

export function isOriginAllowed(origin: string | null, config: AppConfig): boolean {
  if (!origin) return true; // Non-browser / same-origin CLI or server requests without Origin header
  const normalized = normalizeOrigin(origin);
  return config.allowedOrigins.some((allowed) => normalizeOrigin(allowed) === normalized);
}

export function applyCorsHeaders(response: Response, origin: string | null, config: AppConfig): Response {
  const headers = new Headers(response.headers);
  headers.set('Vary', 'Origin');

  if (origin && isOriginAllowed(origin, config)) {
    headers.set('Access-Control-Allow-Origin', normalizeOrigin(origin));
    headers.set('Access-Control-Allow-Methods', ALLOWED_METHODS);
    headers.set('Access-Control-Allow-Headers', ALLOWED_HEADERS);
    headers.set('Access-Control-Expose-Headers', EXPOSED_HEADERS);
    headers.set('Access-Control-Max-Age', '600');
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export function handleCorsPreflight(request: Request, config: AppConfig): Response | null {
  if (request.method !== 'OPTIONS') {
    return null;
  }

  const origin = request.headers.get('Origin');
  if (!origin || !isOriginAllowed(origin, config)) {
    throw new ForbiddenError('Origin is not permitted by CORS policy.');
  }

  return applyCorsHeaders(new Response(null, { status: 204 }), origin, config);
}

export function enforceCorsOrigin(request: Request, config: AppConfig): void {
  const origin = request.headers.get('Origin');
  if (origin && !isOriginAllowed(origin, config)) {
    throw new ForbiddenError('Origin is not permitted by CORS policy.');
  }
}
