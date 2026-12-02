export {
  API_VERSION,
  DEFAULT_REQUEST_TIMEOUT_MS,
  getApiClientConfig,
  normalizeBaseUrl,
  type ApiClientRuntimeConfig,
} from './config';

export {
  ApiClientError,
  PharmaLabApiClient,
  pharmalabApi,
  type AuthTokenProvider,
  type BackendConnectivityResult,
  type PharmaLabApiClientOptions,
} from './client';

export type {
  AcademicResourceDto,
  ApiErrorEnvelope,
  ApiSuccessEnvelope,
  BackendConnectionStatus,
  HealthStatusData,
  PaginatedResult,
  PersonalLibraryReferenceDto,
  SharedLibraryReferenceDto,
  SystemCapabilitiesData,
  UserProfileDto,
  UserRole,
} from './types';
