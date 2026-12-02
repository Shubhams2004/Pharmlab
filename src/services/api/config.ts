export const API_VERSION = 'v1';
export const DEFAULT_REQUEST_TIMEOUT_MS = 8000;

export interface ApiClientRuntimeConfig {
  baseUrl: string | null;
  apiVersion: string;
  timeoutMs: number;
  isConfigured: boolean;
}

export function normalizeBaseUrl(rawUrl: string | undefined | null): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim().replace(/\/+$/, '');
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.toString().replace(/\/+$/, '');
  } catch {
    return null;
  }
}

export function getApiClientConfig(): ApiClientRuntimeConfig {
  const raw = typeof import.meta !== 'undefined' && import.meta.env
    ? import.meta.env.VITE_API_BASE_URL
    : undefined;
  const baseUrl = normalizeBaseUrl(raw);

  return {
    baseUrl,
    apiVersion: API_VERSION,
    timeoutMs: DEFAULT_REQUEST_TIMEOUT_MS,
    isConfigured: baseUrl !== null,
  };
}
