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
