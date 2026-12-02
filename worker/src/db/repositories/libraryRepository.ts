import { executeStatement, queryAll, queryFirst } from '../d1Client';
import type { CreatePersonalReferenceInput } from '../../validation/validators';

export interface PersonalLibraryReferenceRecord {
  id: string;
  user_id: string;
  resource_id: string | null;
  local_ref_key: string | null;
  title: string;
  notes: string | null;
  r2_object_key: string | null;
  file_mime_type: string | null;
  file_size_bytes: number | null;
  is_bookmarked: number;
  last_accessed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface SharedLibraryReferenceRecord {
  id: string;
  resource_id: string;
  curated_by: string | null;
  department: string;
  syllabus_code: string | null;
  priority_order: number;
  curation_note: string | null;
  is_active: number;
  resource_title: string;
  resource_slug: string;
  resource_type: string;
  created_at: string;
}

export interface ImportJobRecord {
  id: string;
  requested_by: string;
  job_type: string;
  status: string;
  source_url: string | null;
  r2_staging_key: string | null;
  resulting_resource_id: string | null;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}

export async function listPersonalLibraryReferences(
  db: D1Database,
  userId: string,
  limit: number,
  offset: number
): Promise<PersonalLibraryReferenceRecord[]> {
  return queryAll<PersonalLibraryReferenceRecord>(
    db,
    `SELECT id, user_id, resource_id, local_ref_key, title, notes, r2_object_key,
            file_mime_type, file_size_bytes, is_bookmarked, last_accessed_at,
            created_at, updated_at
     FROM personal_library_references
     WHERE user_id = ?
     ORDER BY updated_at DESC
     LIMIT ? OFFSET ?`,
    [userId, limit, offset]
  );
}

export async function findPersonalLibraryReferenceById(
  db: D1Database,
  id: string
): Promise<PersonalLibraryReferenceRecord | null> {
  return queryFirst<PersonalLibraryReferenceRecord>(
    db,
    `SELECT id, user_id, resource_id, local_ref_key, title, notes, r2_object_key,
            file_mime_type, file_size_bytes, is_bookmarked, last_accessed_at,
            created_at, updated_at
     FROM personal_library_references
     WHERE id = ?
     LIMIT 1`,
    [id]
  );
}

export async function createPersonalLibraryReference(
  db: D1Database,
  userId: string,
  input: CreatePersonalReferenceInput
): Promise<PersonalLibraryReferenceRecord> {
  const id = `plib_${crypto.randomUUID()}`;
  const now = new Date().toISOString();

  await executeStatement(
    db,
    `INSERT INTO personal_library_references (
       id, user_id, resource_id, local_ref_key, title, notes, is_bookmarked, created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      userId,
      input.resourceId,
      input.localRefKey,
      input.title,
      input.notes,
      input.isBookmarked ? 1 : 0,
      now,
      now,
    ]
  );

  const created = await findPersonalLibraryReferenceById(db, id);
  if (!created) {
    throw new Error('Failed to load newly created personal library reference.');
  }
  return created;
}

export async function deletePersonalLibraryReference(
  db: D1Database,
  id: string,
  ownerUid: string
): Promise<void> {
  await executeStatement(
    db,
    'DELETE FROM personal_library_references WHERE id = ? AND user_id = ?',
    [id, ownerUid]
  );
}

export async function listSharedLibraryReferences(
  db: D1Database,
  options: {
    department?: string | null;
    limit: number;
    offset: number;
  }
): Promise<SharedLibraryReferenceRecord[]> {
  const params: unknown[] = [];
  let deptFilter = '';
  if (options.department) {
    deptFilter = 'AND s.department = ?';
    params.push(options.department);
  }
  params.push(options.limit, options.offset);

  return queryAll<SharedLibraryReferenceRecord>(
    db,
    `SELECT s.id, s.resource_id, s.curated_by, s.department, s.syllabus_code,
            s.priority_order, s.curation_note, s.is_active,
            r.title AS resource_title, r.slug AS resource_slug, r.resource_type,
            s.created_at
     FROM shared_library_references s
     INNER JOIN academic_resources r ON r.id = s.resource_id
     WHERE s.is_active = 1 ${deptFilter}
     ORDER BY s.priority_order ASC, s.created_at DESC
     LIMIT ? OFFSET ?`,
    params
  );
}

export async function listImportJobsForUser(
  db: D1Database,
  userId: string,
  limit: number,
  offset: number
): Promise<ImportJobRecord[]> {
  return queryAll<ImportJobRecord>(
    db,
    `SELECT id, requested_by, job_type, status, source_url, r2_staging_key,
            resulting_resource_id, error_message, created_at, updated_at
     FROM import_jobs
     WHERE requested_by = ?
     ORDER BY created_at DESC
     LIMIT ? OFFSET ?`,
    [userId, limit, offset]
  );
}
