import { ConflictError } from '../../errors/AppError';
import { executeStatement, queryAll, queryFirst } from '../d1Client';
import type { AccessLevel, ResourceType, VerificationStatus } from '../../types/env';
import type { CreateResourceInput } from '../../validation/validators';

export interface AcademicResourceRecord {
  id: string;
  slug: string;
  title: string;
  resource_type: ResourceType;
  department: string;
  subject_code: string | null;
  summary: string | null;
  access_level: AccessLevel;
  verification_status: VerificationStatus;
  created_by: string | null;
  r2_object_key: string | null;
  file_mime_type: string | null;
  file_size_bytes: number | null;
  checksum_sha256: string | null;
  created_at: string;
  updated_at: string;
}

export interface ResourceMetadataRecord {
  id: string;
  resource_id: string;
  authors: string | null;
  publisher: string | null;
  edition: string | null;
  isbn_or_doi: string | null;
  publication_year: number | null;
  language: string;
  keywords_json: string;
  syllabus_tags_json: string;
}

export interface ResourceSourceRecord {
  id: string;
  resource_id: string;
  source_type: string;
  source_name: string;
  source_url: string | null;
  license_type: string | null;
  is_verified: number;
}

export async function listResources(
  db: D1Database,
  options: {
    includeAuthenticated: boolean;
    department?: string | null;
    resourceType?: string | null;
    limit: number;
    offset: number;
  }
): Promise<AcademicResourceRecord[]> {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (!options.includeAuthenticated) {
    conditions.push("access_level = 'public'");
  } else {
    conditions.push("access_level IN ('public', 'authenticated')");
  }

  if (options.department) {
    conditions.push('department = ?');
    params.push(options.department);
  }

  if (options.resourceType) {
    conditions.push('resource_type = ?');
    params.push(options.resourceType);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  params.push(options.limit, options.offset);

  return queryAll<AcademicResourceRecord>(
    db,
    `SELECT id, slug, title, resource_type, department, subject_code, summary,
            access_level, verification_status, created_by, r2_object_key,
            file_mime_type, file_size_bytes, checksum_sha256, created_at, updated_at
     FROM academic_resources
     ${whereClause}
     ORDER BY updated_at DESC
     LIMIT ? OFFSET ?`,
    params
  );
}

export async function findResourceWithDetails(
  db: D1Database,
  resourceId: string
): Promise<{
  resource: AcademicResourceRecord;
  metadata: ResourceMetadataRecord | null;
  sources: ResourceSourceRecord[];
} | null> {
  const resource = await queryFirst<AcademicResourceRecord>(
    db,
    `SELECT id, slug, title, resource_type, department, subject_code, summary,
            access_level, verification_status, created_by, r2_object_key,
            file_mime_type, file_size_bytes, checksum_sha256, created_at, updated_at
     FROM academic_resources
     WHERE id = ?
     LIMIT 1`,
    [resourceId]
  );

  if (!resource) return null;

  const metadata = await queryFirst<ResourceMetadataRecord>(
    db,
    `SELECT id, resource_id, authors, publisher, edition, isbn_or_doi,
            publication_year, language, keywords_json, syllabus_tags_json
     FROM resource_metadata
     WHERE resource_id = ?
     LIMIT 1`,
    [resourceId]
  );

  const sources = await queryAll<ResourceSourceRecord>(
    db,
    `SELECT id, resource_id, source_type, source_name, source_url, license_type, is_verified
     FROM resource_source_records
     WHERE resource_id = ?
     ORDER BY created_at DESC`,
    [resourceId]
  );

  return { resource, metadata, sources };
}

export async function createResourceScaffold(
  db: D1Database,
  createdByUid: string,
  input: CreateResourceInput
): Promise<AcademicResourceRecord> {
  const existingSlug = await queryFirst<{ id: string }>(
    db,
    'SELECT id FROM academic_resources WHERE slug = ? LIMIT 1',
    [input.slug]
  );
  if (existingSlug) {
    throw new ConflictError(`An academic resource with slug '${input.slug}' already exists.`);
  }

  const id = `res_${crypto.randomUUID()}`;
  const now = new Date().toISOString();

  await executeStatement(
    db,
    `INSERT INTO academic_resources (
       id, slug, title, resource_type, department, subject_code, summary,
       access_level, verification_status, created_by, created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?)`,
    [
      id,
      input.slug,
      input.title,
      input.resourceType,
      input.department,
      input.subjectCode,
      input.summary,
      input.accessLevel,
      createdByUid,
      now,
      now,
    ]
  );

  if (input.sourceName) {
    const sourceId = `src_${crypto.randomUUID()}`;
    await executeStatement(
      db,
      `INSERT INTO resource_source_records (
         id, resource_id, source_type, source_name, source_url, is_verified, created_at, updated_at
       ) VALUES (?, ?, 'institutional_curated', ?, ?, 0, ?, ?)`,
      [sourceId, id, input.sourceName, input.sourceUrl, now, now]
    );
  }

  const created = await queryFirst<AcademicResourceRecord>(
    db,
    `SELECT id, slug, title, resource_type, department, subject_code, summary,
            access_level, verification_status, created_by, r2_object_key,
            file_mime_type, file_size_bytes, checksum_sha256, created_at, updated_at
     FROM academic_resources WHERE id = ? LIMIT 1`,
    [id]
  );

  if (!created) {
    throw new Error('Failed to load newly created academic resource.');
  }
  return created;
}
