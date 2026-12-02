import type { Env } from '../types/env';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface AppConfig {
  environment: 'development' | 'staging' | 'production';
  apiVersion: string;
  allowedOrigins: string[];
  firebaseProjectId: string | null;
  rateLimitMaxRequests: number;
  rateLimitWindowSeconds: number;
  maxRequestBodyBytes: number;
  maxUploadBytes: number;
  logLevel: LogLevel;
  geminiApiKey: string | null;
  bindings: {
    d1Configured: boolean;
    r2Configured: boolean;
    firebaseAuthConfigured: boolean;
    geminiConfigured: boolean;
  };
}

const DEFAULT_DEV_ORIGINS = [
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
];

function parsePositiveInt(raw: string | undefined, fallback: number, min: number, max: number): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
    return fallback;
  }
  return parsed;
}

function normalizeEnvironment(raw: string | undefined): 'development' | 'staging' | 'production' {
  const value = (raw ?? 'development').trim().toLowerCase();
  if (value === 'production' || value === 'prod') return 'production';
  if (value === 'staging' || value === 'stage') return 'staging';
  return 'development';
}

function normalizeLogLevel(raw: string | undefined, env: 'development' | 'staging' | 'production'): LogLevel {
  const value = (raw ?? '').trim().toLowerCase();
  if (value === 'debug' || value === 'info' || value === 'warn' || value === 'error') {
    return value;
  }
  return env === 'production' ? 'info' : 'debug';
}

function parseAllowedOrigins(raw: string | undefined, env: 'development' | 'staging' | 'production'): string[] {
  const configured = (raw ?? '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter((origin) => origin.length > 0 && origin !== '*');

  if (configured.length > 0) {
    return Array.from(new Set(configured));
  }

  return env === 'production' ? [] : [...DEFAULT_DEV_ORIGINS];
}

export function loadConfig(env: Env): AppConfig {
  const environment = normalizeEnvironment(env.ENVIRONMENT);
  const firebaseProjectId = env.FIREBASE_PROJECT_ID?.trim() || null;
  const geminiApiKey = env.GEMINI_API_KEY?.trim() || null;

  return {
    environment,
    apiVersion: (env.API_VERSION?.trim() || 'v1').replace(/^\/+/, ''),
    allowedOrigins: parseAllowedOrigins(env.ALLOWED_ORIGINS, environment),
    firebaseProjectId,
    rateLimitMaxRequests: parsePositiveInt(env.RATE_LIMIT_MAX_REQUESTS, 60, 5, 10000),
    rateLimitWindowSeconds: parsePositiveInt(env.RATE_LIMIT_WINDOW_SECONDS, 60, 5, 3600),
    maxRequestBodyBytes: parsePositiveInt(env.MAX_REQUEST_BODY_BYTES, 1_048_576, 1024, 10_485_760),
    maxUploadBytes: parsePositiveInt(env.MAX_UPLOAD_BYTES, 26_214_400, 1024, 104_857_600),
    logLevel: normalizeLogLevel(env.LOG_LEVEL, environment),
    geminiApiKey,
    bindings: {
      d1Configured: Boolean(env.DB),
      r2Configured: Boolean(env.STORAGE),
      firebaseAuthConfigured: Boolean(firebaseProjectId),
      geminiConfigured: Boolean(geminiApiKey),
    },
  };
}
