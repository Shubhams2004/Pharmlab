import { getApiClientConfig, normalizeBaseUrl } from './config';
import type {
  AcademicDocumentCategoryTab,
  AcademicDocumentDto,
  AcademicDocumentType,
  AcademicResourceDto,
  ApiErrorEnvelope,
  ApiSuccessEnvelope,
  BackendConnectionStatus,
  CreateDocumentPayload,
  DocumentAccessLevel,
  DocumentChapterDto,
  DocumentDetailBundleDto,
  DocumentPageDetailDto,
  DocumentProcessingResultDto,
  DocumentSearchHitDto,
  DocumentSectionDto,
  DocumentTopicMappingDto,
  DocumentVerificationStatus,
  HealthStatusData,
  KnowledgeFiltersResponseDto,
  KnowledgeRetrievalResultDto,
  KnowledgeTopicContextDto,
  MultiSourceComparisonDto,
  MatchedReferenceBookDto,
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

  public async listDocuments(params?: {
    category?: AcademicDocumentCategoryTab;
    documentType?: AcademicDocumentType;
    department?: string;
    subjectCode?: string;
    processingStatus?: string;
    verificationStatus?: DocumentVerificationStatus;
    q?: string;
    limit?: number;
    offset?: number;
  }): Promise<PaginatedResult<AcademicDocumentDto>> {
    const query = new URLSearchParams();
    if (params?.category) query.set('category', params.category);
    if (params?.documentType) query.set('documentType', params.documentType);
    if (params?.department) query.set('department', params.department);
    if (params?.subjectCode) query.set('subjectCode', params.subjectCode);
    if (params?.processingStatus) query.set('processingStatus', params.processingStatus);
    if (params?.verificationStatus) query.set('verificationStatus', params.verificationStatus);
    if (params?.q) query.set('q', params.q);
    if (params?.limit !== undefined) query.set('limit', String(params.limit));
    if (params?.offset !== undefined) query.set('offset', String(params.offset));
    const suffix = query.toString() ? `?${query.toString()}` : '';
    return this.request('GET', `/documents${suffix}`, { auth: 'optional' });
  }

  public async searchDocuments(params: {
    q?: string;
    documentType?: AcademicDocumentType;
    department?: string;
    subjectCode?: string;
    topicId?: string;
    verifiedOnly?: boolean;
    limit?: number;
    offset?: number;
  }): Promise<PaginatedResult<DocumentSearchHitDto>> {
    const query = new URLSearchParams();
    if (params.q) query.set('q', params.q);
    if (params.documentType) query.set('documentType', params.documentType);
    if (params.department) query.set('department', params.department);
    if (params.subjectCode) query.set('subjectCode', params.subjectCode);
    if (params.topicId) query.set('topicId', params.topicId);
    if (params.verifiedOnly) query.set('verifiedOnly', 'true');
    if (params.limit !== undefined) query.set('limit', String(params.limit));
    if (params.offset !== undefined) query.set('offset', String(params.offset));
    return this.request('GET', `/documents/search?${query.toString()}`, { auth: 'optional' });
  }

  public async createDocumentDraft(
    payload: CreateDocumentPayload
  ): Promise<{ document: AcademicDocumentDto }> {
    return this.request('POST', '/documents', { auth: true, body: payload });
  }

  public async uploadDocumentPdf(
    file: File | Blob,
    fileName: string,
    metadata: CreateDocumentPayload,
    processImmediately = true
  ): Promise<DocumentProcessingResultDto | { document: AcademicDocumentDto }> {
    const form = new FormData();
    form.set('file', file, fileName);
    form.set('title', metadata.title);
    form.set('documentType', metadata.documentType);
    form.set('department', metadata.department);
    if (metadata.subjectCode) form.set('subjectCode', metadata.subjectCode);
    if (metadata.authors) form.set('authors', metadata.authors);
    if (metadata.edition) form.set('edition', metadata.edition);
    if (metadata.publisher) form.set('publisher', metadata.publisher);
    if (metadata.isbnOrDoi) form.set('isbnOrDoi', metadata.isbnOrDoi);
    if (metadata.publicationYear) form.set('publicationYear', String(metadata.publicationYear));
    if (metadata.language) form.set('language', metadata.language);
    if (metadata.sourceType) form.set('sourceType', metadata.sourceType);
    if (metadata.sourceName) form.set('sourceName', metadata.sourceName);
    if (metadata.sourceUrl) form.set('sourceUrl', metadata.sourceUrl);
    if (metadata.licenseType) form.set('licenseType', metadata.licenseType);
    if (metadata.attributionText) form.set('attributionText', metadata.attributionText);
    if (metadata.accessLevel) form.set('accessLevel', metadata.accessLevel);
    form.set('processImmediately', processImmediately ? 'true' : 'false');

    return this.requestRaw('POST', '/documents', {
      auth: true,
      rawBody: form,
      timeoutMs: Math.max(this.timeoutMs, 60000),
    });
  }

  public async uploadDocumentBinary(
    documentId: string,
    fileName: string,
    bytes: Uint8Array | ArrayBuffer,
    contentType = 'application/pdf'
  ): Promise<{ document: AcademicDocumentDto }> {
    const query = new URLSearchParams({ fileName });
    const bodyBytes = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    return this.requestRaw('PUT', `/documents/${encodeURIComponent(documentId)}/upload?${query.toString()}`, {
      auth: true,
      rawBody: bodyBytes as BodyInit,
      contentType,
      timeoutMs: Math.max(this.timeoutMs, 60000),
    });
  }

  public async processDocument(documentId: string): Promise<DocumentProcessingResultDto> {
    return this.requestRaw('POST', `/documents/${encodeURIComponent(documentId)}/process`, {
      auth: true,
      timeoutMs: Math.max(this.timeoutMs, 60000),
    });
  }

  public async getDocumentDetails(documentId: string): Promise<DocumentDetailBundleDto> {
    return this.request('GET', `/documents/${encodeURIComponent(documentId)}`, {
      auth: 'optional',
    });
  }

  public async updateDocument(
    documentId: string,
    patch: Partial<CreateDocumentPayload> & {
      accessLevel?: DocumentAccessLevel;
      verificationStatus?: DocumentVerificationStatus;
    }
  ): Promise<{ document: AcademicDocumentDto }> {
    return this.request('PATCH', `/documents/${encodeURIComponent(documentId)}`, {
      auth: true,
      body: patch,
    });
  }

  public async deleteDocument(documentId: string): Promise<{ deleted: true; id: string }> {
    return this.request('DELETE', `/documents/${encodeURIComponent(documentId)}`, {
      auth: true,
    });
  }

  public async getDocumentPage(
    documentId: string,
    pageNumber: number
  ): Promise<DocumentPageDetailDto> {
    return this.request(
      'GET',
      `/documents/${encodeURIComponent(documentId)}/pages/${pageNumber}`,
      { auth: 'optional' }
    );
  }

  public async getDocumentChapters(documentId: string): Promise<{ items: DocumentChapterDto[] }> {
    return this.request('GET', `/documents/${encodeURIComponent(documentId)}/chapters`, {
      auth: 'optional',
    });
  }

  public async getDocumentSections(
    documentId: string,
    params?: { chapterId?: string; sectionType?: string; limit?: number; offset?: number }
  ): Promise<PaginatedResult<DocumentSectionDto>> {
    const query = new URLSearchParams();
    if (params?.chapterId) query.set('chapterId', params.chapterId);
    if (params?.sectionType) query.set('sectionType', params.sectionType);
    if (params?.limit !== undefined) query.set('limit', String(params.limit));
    if (params?.offset !== undefined) query.set('offset', String(params.offset));
    const suffix = query.toString() ? `?${query.toString()}` : '';
    return this.request(
      'GET',
      `/documents/${encodeURIComponent(documentId)}/sections${suffix}`,
      { auth: 'optional' }
    );
  }

  public async addDocumentTopicMapping(
    documentId: string,
    payload: {
      chapterId?: string | null;
      sectionId?: string | null;
      syllabusSubjectCode?: string | null;
      syllabusTopicId?: string | null;
      topicTitle: string;
      pageNumber: number;
      endPage?: number | null;
      relevanceNote?: string | null;
    }
  ): Promise<DocumentTopicMappingDto> {
    return this.request('POST', `/documents/${encodeURIComponent(documentId)}/topic-links`, {
      auth: true,
      body: payload,
    });
  }

  public async updateTopicMappingStatus(
    documentId: string,
    linkId: string,
    verificationStatus: 'unverified' | 'pending_review' | 'verified',
    relevanceNote?: string
  ): Promise<DocumentTopicMappingDto> {
    return this.request(
      'PATCH',
      `/documents/${encodeURIComponent(documentId)}/topic-links/${encodeURIComponent(linkId)}`,
      {
        auth: true,
        body: { verificationStatus, relevanceNote },
      }
    );
  }

  public async getKnowledgeFilters(): Promise<KnowledgeFiltersResponseDto> {
    return this.request('GET', '/knowledge/filters', { auth: 'optional' });
  }

  public async searchKnowledge(params: {
    q?: string;
    course?: string;
    subjectCode?: string;
    department?: string;
    category?: AcademicDocumentCategoryTab;
    documentType?: AcademicDocumentType;
    documentId?: string;
    chapterId?: string;
    topicId?: string;
    verifiedOnly?: boolean;
    limit?: number;
    offset?: number;
  }): Promise<
    KnowledgeRetrievalResultDto & {
      pagination: { limit: number; offset: number; count: number; total: number };
    }
  > {
    const query = new URLSearchParams();
    if (params.q) query.set('q', params.q);
    if (params.course) query.set('course', params.course);
    if (params.subjectCode) query.set('subjectCode', params.subjectCode);
    if (params.department) query.set('department', params.department);
    if (params.category && params.category !== 'all') query.set('category', params.category);
    if (params.documentType) query.set('documentType', params.documentType);
    if (params.documentId) query.set('documentId', params.documentId);
    if (params.chapterId) query.set('chapterId', params.chapterId);
    if (params.topicId) query.set('topicId', params.topicId);
    if (params.verifiedOnly) query.set('verifiedOnly', 'true');
    if (params.limit !== undefined) query.set('limit', String(params.limit));
    if (params.offset !== undefined) query.set('offset', String(params.offset));
    return this.request('GET', `/knowledge/search?${query.toString()}`, { auth: 'optional' });
  }

  public async getTopicKnowledgeContext(payload: {
    topicTitle: string;
    query?: string;
    topicId?: string;
    subjectCode?: string;
    course?: string;
    department?: string;
    subtopics?: string[];
    keywords?: string[];
    documentIds?: string[];
    includeAiSynthesis?: boolean;
    verifiedOnly?: boolean;
  }): Promise<KnowledgeTopicContextDto> {
    return this.request('POST', '/knowledge/topic-context', {
      auth: 'optional',
      body: payload,
    });
  }

  public async compareKnowledgeSources(payload: {
    topicTitle: string;
    query?: string;
    subjectCode?: string;
    topicId?: string;
    documentIds?: string[];
  }): Promise<{
    comparison: MultiSourceComparisonDto;
    matchedBooks: MatchedReferenceBookDto[];
    passagesCount: number;
  }> {
    return this.request('POST', '/knowledge/compare', {
      auth: 'optional',
      body: payload,
    });
  }

  public async fetchDocumentPdfBytes(documentId: string): Promise<ArrayBuffer> {
    if (!this.baseUrl) {
      throw new ApiClientError(
        0,
        'BACKEND_UNCONFIGURED',
        'Backend API URL (VITE_API_BASE_URL) is not configured. Running in local offline mode.'
      );
    }

    const headers: Record<string, string> = {};
    const token = this.authTokenProvider ? await this.authTokenProvider() : null;
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const controller = new AbortController();
    const timeoutHandle = setTimeout(() => controller.abort(), Math.max(this.timeoutMs, 60000));
    const targetUrl = `${this.baseUrl}/api/${this.apiVersion}/documents/${encodeURIComponent(
      documentId
    )}/file`;

    try {
      const response = await this.fetchImpl(targetUrl, {
        method: 'GET',
        headers,
        signal: controller.signal,
      });

      if (!response.ok) {
        const contentType = response.headers.get('Content-Type') ?? '';
        if (contentType.includes('application/json')) {
          const errEnv = (await response.json()) as ApiErrorEnvelope;
          throw new ApiClientError(
            response.status,
            errEnv.error?.code ?? 'FILE_FETCH_FAILED',
            errEnv.error?.message ?? `Failed to download PDF (${response.status}).`,
            errEnv.requestId
          );
        }
        throw new ApiClientError(
          response.status,
          'FILE_FETCH_FAILED',
          `Failed to download PDF (${response.status}).`
        );
      }

      return await response.arrayBuffer();
    } finally {
      clearTimeout(timeoutHandle);
    }
  }

  private async request<T>(
    method: string,
    routePath: string,
    options: {
      auth: boolean | 'optional';
      body?: unknown;
    }
  ): Promise<T> {
    return this.requestRaw<T>(method, routePath, {
      auth: options.auth,
      rawBody: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      contentType: options.body !== undefined ? 'application/json' : undefined,
    });
  }

  private async requestRaw<T>(
    method: string,
    routePath: string,
    options: {
      auth: boolean | 'optional';
      rawBody?: BodyInit;
      contentType?: string;
      timeoutMs?: number;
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

    if (options.contentType) {
      headers['Content-Type'] = options.contentType;
    }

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

    const controller = new AbortController();
    const effectiveTimeout = options.timeoutMs ?? this.timeoutMs;
    const timeoutHandle = setTimeout(() => controller.abort(), effectiveTimeout);
    const targetUrl = `${this.baseUrl}/api/${this.apiVersion}${routePath}`;

    try {
      const response = await this.fetchImpl(targetUrl, {
        method,
        headers,
        body: options.rawBody,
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
          `Request timed out after ${effectiveTimeout}ms.`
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

