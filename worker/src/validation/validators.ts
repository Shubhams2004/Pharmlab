import { BadRequestError } from '../errors/AppError';
import type { AccessLevel, ResourceType, UserRole } from '../types/env';

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]{3,80}$/;

const VALID_RESOURCE_TYPES: readonly ResourceType[] = [
  'textbook',
  'monograph',
  'model_3d',
  'experiment',
  'reference_sheet',
  'diagram',
  'dataset',
];

const VALID_ACCESS_LEVELS: readonly AccessLevel[] = ['public', 'authenticated', 'restricted'];

const VALID_ROLES: readonly UserRole[] = ['student', 'contributor', 'reviewer', 'administrator'];

export function assertNonEmptyString(
  value: unknown,
  field: string,
  minLen = 1,
  maxLen = 256
): string {
  if (typeof value !== 'string') {
    throw new BadRequestError(`Field '${field}' must be a string.`);
  }
  const trimmed = value.trim();
  if (trimmed.length < minLen || trimmed.length > maxLen) {
    throw new BadRequestError(
      `Field '${field}' must be between ${minLen} and ${maxLen} characters.`
    );
  }
  return trimmed;
}

export function assertOptionalString(
  value: unknown,
  field: string,
  maxLen = 500
): string | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string') {
    throw new BadRequestError(`Field '${field}' must be a string when provided.`);
  }
  const trimmed = value.trim();
  if (trimmed.length === 0) return null;
  if (trimmed.length > maxLen) {
    throw new BadRequestError(`Field '${field}' cannot exceed ${maxLen} characters.`);
  }
  return trimmed;
}

export function assertOptionalHttpUrl(value: unknown, field: string): string | null {
  const str = assertOptionalString(value, field, 1024);
  if (!str) return null;
  let parsed: URL;
  try {
    parsed = new URL(str);
  } catch {
    throw new BadRequestError(`Field '${field}' must be a valid URL.`);
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new BadRequestError(`Field '${field}' must use http or https protocol.`);
  }
  return parsed.toString();
}

export function assertSafeId(value: unknown, field = 'id'): string {
  const str = assertNonEmptyString(value, field, 3, 80);
  if (!SAFE_ID_REGEX.test(str)) {
    throw new BadRequestError(
      `Field '${field}' may only contain alphanumeric characters, hyphens, and underscores.`
    );
  }
  return str;
}

export function assertSlug(value: unknown, field = 'slug'): string {
  const str = assertNonEmptyString(value, field, 3, 120).toLowerCase();
  if (!SLUG_REGEX.test(str)) {
    throw new BadRequestError(
      `Field '${field}' must be a lowercase kebab-case slug (e.g. 'pharmaceutical-analysis-ip').`
    );
  }
  return str;
}

export function assertEnum<T extends string>(
  value: unknown,
  field: string,
  allowed: readonly T[]
): T {
  if (typeof value !== 'string' || !allowed.includes(value as T)) {
    throw new BadRequestError(
      `Field '${field}' must be one of: ${allowed.join(', ')}.`
    );
  }
  return value as T;
}

export function parsePagination(searchParams: URLSearchParams): { limit: number; offset: number } {
  const rawLimit = searchParams.get('limit');
  const rawOffset = searchParams.get('offset');

  let limit = 25;
  let offset = 0;

  if (rawLimit !== null) {
    const parsed = Number.parseInt(rawLimit, 10);
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > 100) {
      throw new BadRequestError("Query parameter 'limit' must be an integer between 1 and 100.");
    }
    limit = parsed;
  }

  if (rawOffset !== null) {
    const parsed = Number.parseInt(rawOffset, 10);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 50000) {
      throw new BadRequestError("Query parameter 'offset' must be an integer between 0 and 50000.");
    }
    offset = parsed;
  }

  return { limit, offset };
}

export interface CreateResourceInput {
  slug: string;
  title: string;
  resourceType: ResourceType;
  department: string;
  subjectCode: string | null;
  summary: string | null;
  accessLevel: AccessLevel;
  sourceName: string | null;
  sourceUrl: string | null;
}

export function validateCreateResourceInput(body: Record<string, unknown>): CreateResourceInput {
  return {
    slug: assertSlug(body.slug, 'slug'),
    title: assertNonEmptyString(body.title, 'title', 3, 220),
    resourceType: assertEnum(body.resourceType, 'resourceType', VALID_RESOURCE_TYPES),
    department: assertNonEmptyString(body.department, 'department', 2, 100),
    subjectCode: assertOptionalString(body.subjectCode, 'subjectCode', 40),
    summary: assertOptionalString(body.summary, 'summary', 2000),
    accessLevel: body.accessLevel !== undefined
      ? assertEnum(body.accessLevel, 'accessLevel', VALID_ACCESS_LEVELS)
      : 'authenticated',
    sourceName: assertOptionalString(body.sourceName, 'sourceName', 200),
    sourceUrl: assertOptionalHttpUrl(body.sourceUrl, 'sourceUrl'),
  };
}

export interface UpdateProfileInput {
  displayName: string | null;
  department: string | null;
  semester: string | null;
}

export function validateUpdateProfileInput(body: Record<string, unknown>): UpdateProfileInput {
  return {
    displayName: assertOptionalString(body.displayName, 'displayName', 120),
    department: assertOptionalString(body.department, 'department', 120),
    semester: assertOptionalString(body.semester, 'semester', 40),
  };
}

export interface CreatePersonalReferenceInput {
  title: string;
  resourceId: string | null;
  localRefKey: string | null;
  notes: string | null;
  isBookmarked: boolean;
}

export function validateCreatePersonalReferenceInput(
  body: Record<string, unknown>
): CreatePersonalReferenceInput {
  const resourceId =
    body.resourceId !== undefined && body.resourceId !== null
      ? assertSafeId(body.resourceId, 'resourceId')
      : null;

  return {
    title: assertNonEmptyString(body.title, 'title', 1, 220),
    resourceId,
    localRefKey: assertOptionalString(body.localRefKey, 'localRefKey', 180),
    notes: assertOptionalString(body.notes, 'notes', 4000),
    isBookmarked: typeof body.isBookmarked === 'boolean' ? body.isBookmarked : true,
  };
}

export function isValidUserRole(role: unknown): role is UserRole {
  return typeof role === 'string' && VALID_ROLES.includes(role as UserRole);
}

const VALID_DOCUMENT_TYPES = [
  'textbook',
  'reference_book',
  'pharmacopoeia',
  'practical_manual',
  'lab_manual',
  'academic_notes',
  'research_paper',
  'official_syllabus',
] as const;

const VALID_SOURCE_TYPES = [
  'user_uploaded',
  'institutional_curated',
  'open_access',
  'pharmacopoeia_official',
  'syllabus_official',
  'external_reference',
] as const;

const VALID_DOC_ACCESS_LEVELS = [
  'private',
  'authenticated',
  'shared_curated',
  'public',
] as const;

const VALID_VERIFICATION_STATUSES = [
  'draft',
  'pending_review',
  'verified',
  'rejected',
] as const;

export interface CreateDocumentInput {
  title: string;
  documentType: (typeof VALID_DOCUMENT_TYPES)[number];
  department: string;
  subjectCode: string | null;
  authors: string | null;
  edition: string | null;
  publisher: string | null;
  isbnOrDoi: string | null;
  publicationYear: number | null;
  language: string;
  sourceType: (typeof VALID_SOURCE_TYPES)[number];
  sourceName: string | null;
  sourceUrl: string | null;
  licenseType: string | null;
  attributionText: string | null;
  accessLevel: (typeof VALID_DOC_ACCESS_LEVELS)[number];
}

export function sanitizeSafeFileName(raw: string, fallback = 'document.pdf'): string {
  const base = raw.split(/[/\\]/).pop() || fallback;
  const cleaned = base.replace(/[^a-zA-Z0-9._-]+/g, '_').replace(/^_+|_+$/g, '');
  if (!cleaned) return fallback;
  const limited = cleaned.slice(0, 120);
  return limited.toLowerCase().endsWith('.pdf') ? limited : `${limited}.pdf`;
}

export function validateCreateDocumentInput(body: Record<string, unknown>): CreateDocumentInput {
  let publicationYear: number | null = null;
  if (body.publicationYear !== undefined && body.publicationYear !== null && body.publicationYear !== '') {
    const parsedYear =
      typeof body.publicationYear === 'number'
        ? body.publicationYear
        : Number.parseInt(String(body.publicationYear), 10);
    if (!Number.isInteger(parsedYear) || parsedYear < 1800 || parsedYear > 2100) {
      throw new BadRequestError("Field 'publicationYear' must be a valid year between 1800 and 2100.");
    }
    publicationYear = parsedYear;
  }

  return {
    title: assertNonEmptyString(body.title, 'title', 2, 260),
    documentType: assertEnum(body.documentType, 'documentType', VALID_DOCUMENT_TYPES),
    department: assertNonEmptyString(body.department, 'department', 2, 100),
    subjectCode: assertOptionalString(body.subjectCode, 'subjectCode', 40),
    authors: assertOptionalString(body.authors, 'authors', 300),
    edition: assertOptionalString(body.edition, 'edition', 100),
    publisher: assertOptionalString(body.publisher, 'publisher', 200),
    isbnOrDoi: assertOptionalString(body.isbnOrDoi, 'isbnOrDoi', 120),
    publicationYear,
    language: assertOptionalString(body.language, 'language', 20) || 'en',
    sourceType:
      body.sourceType !== undefined && body.sourceType !== ''
        ? assertEnum(body.sourceType, 'sourceType', VALID_SOURCE_TYPES)
        : 'user_uploaded',
    sourceName: assertOptionalString(body.sourceName, 'sourceName', 200),
    sourceUrl: assertOptionalHttpUrl(body.sourceUrl, 'sourceUrl'),
    licenseType: assertOptionalString(body.licenseType, 'licenseType', 140),
    attributionText: assertOptionalString(body.attributionText, 'attributionText', 600),
    accessLevel:
      body.accessLevel !== undefined && body.accessLevel !== ''
        ? assertEnum(body.accessLevel, 'accessLevel', VALID_DOC_ACCESS_LEVELS)
        : 'private',
  };
}

export interface UpdateDocumentInput {
  title?: string;
  documentType?: (typeof VALID_DOCUMENT_TYPES)[number];
  department?: string;
  subjectCode?: string | null;
  authors?: string | null;
  edition?: string | null;
  publisher?: string | null;
  isbnOrDoi?: string | null;
  publicationYear?: number | null;
  sourceName?: string | null;
  sourceUrl?: string | null;
  licenseType?: string | null;
  attributionText?: string | null;
  accessLevel?: (typeof VALID_DOC_ACCESS_LEVELS)[number];
  verificationStatus?: (typeof VALID_VERIFICATION_STATUSES)[number];
}

export function validateUpdateDocumentInput(body: Record<string, unknown>): UpdateDocumentInput {
  const out: UpdateDocumentInput = {};
  if (body.title !== undefined) out.title = assertNonEmptyString(body.title, 'title', 2, 260);
  if (body.documentType !== undefined) {
    out.documentType = assertEnum(body.documentType, 'documentType', VALID_DOCUMENT_TYPES);
  }
  if (body.department !== undefined) {
    out.department = assertNonEmptyString(body.department, 'department', 2, 100);
  }
  if (body.subjectCode !== undefined) {
    out.subjectCode = assertOptionalString(body.subjectCode, 'subjectCode', 40);
  }
  if (body.authors !== undefined) out.authors = assertOptionalString(body.authors, 'authors', 300);
  if (body.edition !== undefined) out.edition = assertOptionalString(body.edition, 'edition', 100);
  if (body.publisher !== undefined) out.publisher = assertOptionalString(body.publisher, 'publisher', 200);
  if (body.isbnOrDoi !== undefined) out.isbnOrDoi = assertOptionalString(body.isbnOrDoi, 'isbnOrDoi', 120);
  if (body.publicationYear !== undefined) {
    if (body.publicationYear === null || body.publicationYear === '') {
      out.publicationYear = null;
    } else {
      const y = Number.parseInt(String(body.publicationYear), 10);
      if (!Number.isInteger(y) || y < 1800 || y > 2100) {
        throw new BadRequestError("Field 'publicationYear' must be a valid year.");
      }
      out.publicationYear = y;
    }
  }
  if (body.sourceName !== undefined) out.sourceName = assertOptionalString(body.sourceName, 'sourceName', 200);
  if (body.sourceUrl !== undefined) out.sourceUrl = assertOptionalHttpUrl(body.sourceUrl, 'sourceUrl');
  if (body.licenseType !== undefined) out.licenseType = assertOptionalString(body.licenseType, 'licenseType', 140);
  if (body.attributionText !== undefined) {
    out.attributionText = assertOptionalString(body.attributionText, 'attributionText', 600);
  }
  if (body.accessLevel !== undefined) {
    out.accessLevel = assertEnum(body.accessLevel, 'accessLevel', VALID_DOC_ACCESS_LEVELS);
  }
  if (body.verificationStatus !== undefined) {
    out.verificationStatus = assertEnum(
      body.verificationStatus,
      'verificationStatus',
      VALID_VERIFICATION_STATUSES
    );
  }
  return out;
}

export interface CreateTopicMappingInput {
  chapterId: string | null;
  sectionId: string | null;
  syllabusSubjectCode: string | null;
  syllabusTopicId: string | null;
  topicTitle: string;
  pageNumber: number;
  endPage: number | null;
  relevanceNote: string | null;
}

export function validateCreateTopicMappingInput(
  body: Record<string, unknown>
): CreateTopicMappingInput {
  const pageNum = Number.parseInt(String(body.pageNumber), 10);
  if (!Number.isInteger(pageNum) || pageNum < 1 || pageNum > 10000) {
    throw new BadRequestError("Field 'pageNumber' must be a positive integer.");
  }

  let endPage: number | null = null;
  if (body.endPage !== undefined && body.endPage !== null && body.endPage !== '') {
    const parsedEnd = Number.parseInt(String(body.endPage), 10);
    if (!Number.isInteger(parsedEnd) || parsedEnd < pageNum || parsedEnd > 10000) {
      throw new BadRequestError("Field 'endPage' must be an integer >= pageNumber.");
    }
    endPage = parsedEnd;
  }

  return {
    chapterId:
      body.chapterId !== undefined && body.chapterId !== null && body.chapterId !== ''
        ? assertSafeId(body.chapterId, 'chapterId')
        : null,
    sectionId:
      body.sectionId !== undefined && body.sectionId !== null && body.sectionId !== ''
        ? assertSafeId(body.sectionId, 'sectionId')
        : null,
    syllabusSubjectCode: assertOptionalString(body.syllabusSubjectCode, 'syllabusSubjectCode', 40),
    syllabusTopicId: assertOptionalString(body.syllabusTopicId, 'syllabusTopicId', 120),
    topicTitle: assertNonEmptyString(body.topicTitle, 'topicTitle', 2, 220),
    pageNumber: pageNum,
    endPage,
    relevanceNote: assertOptionalString(body.relevanceNote, 'relevanceNote', 600),
  };
}

