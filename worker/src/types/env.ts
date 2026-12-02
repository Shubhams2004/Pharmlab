export type UserRole = 'student' | 'contributor' | 'reviewer' | 'administrator';

export const USER_ROLES: readonly UserRole[] = [
  'student',
  'contributor',
  'reviewer',
  'administrator',
] as const;

export type ResourceType =
  | 'textbook'
  | 'monograph'
  | 'model_3d'
  | 'experiment'
  | 'reference_sheet'
  | 'diagram'
  | 'dataset';

export type AccessLevel = 'public' | 'authenticated' | 'restricted';

export type VerificationStatus = 'draft' | 'pending_review' | 'verified' | 'archived';

export type ImportJobStatus =
  | 'queued'
  | 'validating'
  | 'processing'
  | 'completed'
  | 'failed'
  | 'cancelled';

export interface Env {
  DB?: D1Database;
  STORAGE?: R2Bucket;
  ENVIRONMENT?: string;
  API_VERSION?: string;
  ALLOWED_ORIGINS?: string;
  FIREBASE_PROJECT_ID?: string;
  RATE_LIMIT_MAX_REQUESTS?: string;
  RATE_LIMIT_WINDOW_SECONDS?: string;
  MAX_REQUEST_BODY_BYTES?: string;
  MAX_UPLOAD_BYTES?: string;
  LOG_LEVEL?: string;
  GEMINI_API_KEY?: string;
}

export interface AuthenticatedUser {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  displayName: string | null;
  role: UserRole;
  tokenIssuedAt: number;
  tokenExpiresAt: number;
}

export interface RequestContext {
  requestId: string;
  startTimeMs: number;
  clientIp: string;
  origin: string | null;
  user: AuthenticatedUser | null;
  routeParams: Record<string, string>;
}

export interface ApiSuccessEnvelope<T> {
  ok: true;
  apiVersion: string;
  requestId: string;
  timestamp: string;
  data: T;
}

export interface ApiErrorEnvelope {
  ok: false;
  apiVersion: string;
  requestId: string;
  timestamp: string;
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
}
