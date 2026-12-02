import { getApiClientConfig, normalizeBaseUrl } from './config';
import type {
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
} from './types';

export type AuthTokenProvider = () => Promise<string | null> | string | null;

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly requestId?: string;
  public readonly details?: Record<string, unknown>;

  constructor(
    status: number,
    code: string,
    message: string,
    requestId?: string,
    details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.requestId = requestId;
    this.details = details;
  }
}

export interface PharmaLabApiClientOptions {
  baseUrl?: string | null;
  apiVersion?: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
  getAuthToken?: AuthTokenProvider;
}

export interface BackendConnectivityResult {
  status: BackendConnectionStatus;
  configured: boolean;
  health: HealthStatusData | null;
  system: SystemCapabilitiesData | null;
  errorMessage?: string;
}

export class PharmaLabApiClient {
  private baseUrl: string | null;
  private readonly apiVersion: string;
  private readonly timeoutMs: number;
  private readonly fetchImpl: typeof fetch;
  private authTokenProvider: AuthTokenProvider | null;
  private lastStatus: BackendConnectionStatus;

  constructor(options: PharmaLabApiClientOptions = {}) {
    const runtimeConfig = getApiClientConfig();
    this.baseUrl =
      options.baseUrl !== undefined ? normalizeBaseUrl(options.baseUrl) : runtimeConfig.baseUrl;
    this.apiVersion = options.apiVersion ?? runtimeConfig.apiVersion;
    this.timeoutMs = options.timeoutMs ?? runtimeConfig.timeoutMs;
    this.fetchImpl = options.fetchImpl ?? ((...args) => globalThis.fetch(...args));
    this.authTokenProvider = options.getAuthToken ?? null;
    this.lastStatus = this.baseUrl ? 'offline' : 'unconfigured';
  }

  public isConfigured(): boolean {
    return this.baseUrl !== null;
  }

  public getConnectionStatus(): BackendConnectionStatus {
    return this.lastStatus;
  }

  public setAuthTokenProvider(provider: AuthTokenProvider | null): void {
    this.authTokenProvider = provider;
  }

  public setBaseUrl(rawUrl: string | null): void {
    this.baseUrl = normalizeBaseUrl(rawUrl);
    this.lastStatus = this.baseUrl ? 'offline' : 'unconfigured';
  }

  public async checkConnectivity(): Promise<BackendConnectivityResult> {
    if (!this.baseUrl) {
      this.lastStatus = 'unconfigured';
      return {
        status: 'unconfigured',
        configured: false,
        health: null,
        system: null,
      };
    }

    try {
      const health = await this.getHealth();
      const system = await this.getSystemCapabilities();
      const allReady = system.capabilities.readyForAuthenticatedWrites;
      this.lastStatus = allReady ? 'online' : 'degraded';
      return {
        status: this.lastStatus,
        configured: true,
        health,
        system,
      };
    } catch (error) {
      this.lastStatus = 'offline';
      return {
        status: 'offline',
        configured: true,
        health: null,
        system: null,
        errorMessage: error instanceof Error ? error.message : 'Unable to reach PharmaLab API.',
      };
    }
  }

  public async getHealth(): Promise<HealthStatusData> {
    return this.request<HealthStatusData>('GET', '/health', { auth: false });
  }

  public async getSystemCapabilities(): Promise<SystemCapabilitiesData> {
    return this.request<SystemCapabilitiesData>('GET', '/system', { auth: false });
  }

  public async listResources(params?: {
    department?: string;
    type?: string;
    limit?: number;
    offset?: number;
  }): Promise<PaginatedResult<AcademicResourceDto>> {
    const query = new URLSearchParams();
    if (params?.department) query.set('department', params.department);
    if (params?.type) query.set('type', params.type);
    if (params?.limit !== undefined) query.set('limit', String(params.limit));
    if (params?.offset !== undefined) query.set('offset', String(params.offset));
    const suffix = query.toString() ? `?${query.toString()}` : '';
    return this.request<PaginatedResult<AcademicResourceDto>>('GET', `/resources${suffix}`, {
      auth: 'optional',
    });
  }

  public async getCurrentUser(): Promise<{
    profile: UserProfileDto;
    authClaims: { uid: string; emailVerified: boolean; tokenExpiresAt: number };
  }> {
    return this.request('GET', '/users/me', { auth: true });
  }

  public async updateCurrentUserProfile(payload: {
    displayName?: string | null;
    department?: string | null;
    semester?: string | null;
  }): Promise<{ profile: UserProfileDto }> {
    return this.request('PUT', '/users/me', { auth: true, body: payload });
  }

  public async listPersonalLibrary(params?: {
    limit?: number;
    offset?: number;
  }): Promise<PaginatedResult<PersonalLibraryReferenceDto>> {
    const query = new URLSearchParams();
    if (params?.limit !== undefined) query.set('limit', String(params.limit));
    if (params?.offset !== undefined) query.set('offset', String(params.offset));
    const suffix = query.toString() ? `?${query.toString()}` : '';
    return this.request('GET', `/library/personal${suffix}`, { auth: true });
  }

  public async listSharedLibrary(params?: {
    department?: string;
    limit?: number;
    offset?: number;
  }): Promise<PaginatedResult<SharedLibraryReferenceDto>> {
    const query = new URLSearchParams();
    if (params?.department) query.set('department', params.department);
    if (params?.limit !== undefined) query.set('limit', String(params.limit));
    if (params?.offset !== undefined) query.set('offset', String(params.offset));
    const suffix = query.toString() ? `?${query.toString()}` : '';
    return this.request('GET', `/library/shared${suffix}`, { auth: false });
  }

  private async request<T>(
    method: string,
    routePath: string,
    options: {
      auth: boolean | 'optional';
      body?: unknown;
    }
  ): Promise<T> {
    if (!this.baseUrl) {
      throw new ApiClientError(
        0,
        'BACKEND_UNCONFIGURED',
        'Backend API URL (VITE_API_BASE_URL) is not configured. Running in local offline mode.'
      );
    }

    const headers: Record<string, string> = {
      Accept: 'application/json',
    };

    if (options.auth === true || options.auth === 'optional') {
      const token = this.authTokenProvider ? await this.authTokenProvider() : null;
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      } else if (options.auth === true) {
        throw new ApiClientError(
          401,
          'AUTH_TOKEN_MISSING',
          'Authenticated endpoint requested without an active auth token.'
        );
      }
    }

    let requestBody: string | undefined;
    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
      requestBody = JSON.stringify(options.body);
    }

    const controller = new AbortController();
    const timeoutHandle = setTimeout(() => controller.abort(), this.timeoutMs);
    const targetUrl = `${this.baseUrl}/api/${this.apiVersion}${routePath}`;

    try {
      const response = await this.fetchImpl(targetUrl, {
        method,
        headers,
        body: requestBody,
        signal: controller.signal,
      });

      const contentType = response.headers.get('Content-Type') ?? '';
      if (!contentType.includes('application/json')) {
        throw new ApiClientError(
          response.status,
          'INVALID_RESPONSE_FORMAT',
          `Unexpected response content type (${response.status}).`
        );
      }

      const payload = (await response.json()) as ApiSuccessEnvelope<T> | ApiErrorEnvelope;
      if (!response.ok || !payload.ok) {
        const errPayload = !payload.ok ? payload : null;
        throw new ApiClientError(
          response.status,
          errPayload?.error.code ?? 'API_ERROR',
          errPayload?.error.message ?? `API request failed with status ${response.status}.`,
          payload.requestId,
          errPayload?.error.details
        );
      }

      return payload.data;
    } catch (error) {
      if (error instanceof ApiClientError) {
        throw error;
      }
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw new ApiClientError(
          408,
          'REQUEST_TIMEOUT',
          `Request timed out after ${this.timeoutMs}ms.`
        );
      }
      throw new ApiClientError(
        0,
        'NETWORK_ERROR',
        error instanceof Error ? error.message : 'Network error contacting PharmaLab backend.'
      );
    } finally {
      clearTimeout(timeoutHandle);
    }
  }
}

export const pharmalabApi = new PharmaLabApiClient();
