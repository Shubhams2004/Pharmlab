import type { ApiErrorEnvelope, ApiSuccessEnvelope } from '../types/env';

export function jsonSuccess<T>(
  data: T,
  apiVersion: string,
  requestId: string,
  status = 200,
  extraHeaders?: Record<string, string>
): Response {
  const body: ApiSuccessEnvelope<T> = {
    ok: true,
    apiVersion,
    requestId,
    timestamp: new Date().toISOString(),
    data,
  };

  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      'X-Request-Id': requestId,
      ...extraHeaders,
    },
  });
}

export function jsonError(
  status: number,
  code: string,
  message: string,
  apiVersion: string,
  requestId: string,
  details?: Record<string, unknown>,
  extraHeaders?: Record<string, string>
): Response {
  const body: ApiErrorEnvelope = {
    ok: false,
    apiVersion,
    requestId,
    timestamp: new Date().toISOString(),
    error: {
      code,
      message,
      ...(details ? { details } : {}),
    },
  };

  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      'X-Request-Id': requestId,
      ...extraHeaders,
    },
  });
}

export function extractClientIp(request: Request): string {
  const cfConnectingIp = request.headers.get('CF-Connecting-IP');
  if (cfConnectingIp && cfConnectingIp.trim().length > 0) {
    return cfConnectingIp.trim();
  }
  const xForwardedFor = request.headers.get('X-Forwarded-For');
  if (xForwardedFor && xForwardedFor.trim().length > 0) {
    return xForwardedFor.split(',')[0].trim();
  }
  return 'unknown';
}

export async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
