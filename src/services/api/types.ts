export type BackendConnectionStatus =
  | 'unconfigured'
  | 'online'
  | 'degraded'
  | 'offline';

export type UserRole = 'student' | 'contributor' | 'reviewer' | 'administrator';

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

export interface HealthStatusData {
  status: 'ok';
  service: string;
  version: string;
  environment: 'development' | 'staging' | 'production';
  timestamp: string;
}

export interface SystemCapabilitiesData {
  service: string;
  apiVersion: string;
  environment: 'development' | 'staging' | 'production';
  capabilities: {
    database: {
      provider: string;
      configured: boolean;
    };
    objectStorage: {
      provider: string;
      configured: boolean;
    };
    authentication: {
      provider: string;
      configured: boolean;
    };
    readyForAuthenticatedWrites: boolean;
  };
  policies: {
    supportedRoles: UserRole[];
    maxRequestBodyBytes: number;
    maxUploadBytes: number;
    rateLimit: {
      maxRequests: number;
      windowSeconds: number;
    };
  };
}

export interface UserProfileDto {
  id: string;
  email: string | null;
  display_name: string | null;
  role: UserRole;
  department: string | null;
  semester: string | null;
  status: 'active' | 'suspended' | 'deactivated';
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AcademicResourceDto {
  id: string;
  slug: string;
  title: string;
  resource_type: string;
  department: string;
  subject_code: string | null;
  summary: string | null;
  access_level: 'public' | 'authenticated' | 'restricted';
  verification_status: string;
  r2_object_key: string | null;
  file_mime_type: string | null;
  file_size_bytes: number | null;
  created_at: string;
  updated_at: string;
}

export interface PersonalLibraryReferenceDto {
  id: string;
  user_id: string;
  resource_id: string | null;
  local_ref_key: string | null;
  title: string;
  notes: string | null;
  r2_object_key: string | null;
  is_bookmarked: number;
  created_at: string;
  updated_at: string;
}

export interface SharedLibraryReferenceDto {
  id: string;
  resource_id: string;
  department: string;
  syllabus_code: string | null;
  priority_order: number;
  curation_note: string | null;
  resource_title: string;
  resource_slug: string;
  resource_type: string;
}

export interface PaginatedResult<T> {
  items: T[];
  pagination: {
    limit: number;
    offset: number;
    count: number;
  };
}
