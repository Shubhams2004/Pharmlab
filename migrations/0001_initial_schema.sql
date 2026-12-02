-- PharmaLab B1 Initial Relational Schema for Cloudflare D1 (SQLite)
-- Versioning: tracked via Cloudflare D1 migrations table (`d1_migrations`)
-- and internal `schema_versions` metadata table.
-- IMPORTANT: Binary assets (PDF textbooks, 3D GLB/GLTF models, images) are NEVER
-- stored in D1. D1 stores metadata and Cloudflare R2 object keys only.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS schema_versions (
  version TEXT PRIMARY KEY,
  description TEXT NOT NULL,
  applied_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

INSERT OR IGNORE INTO schema_versions (version, description)
VALUES ('0001', 'Initial PharmaLab B1 schema: users, academic_resources, metadata, sources, libraries, import_jobs, audit_records');

-- 1. Users (identity grounded in verified Firebase Authentication UID)
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, -- Firebase Auth UID (sub claim)
  email TEXT,
  display_name TEXT,
  role TEXT NOT NULL DEFAULT 'student'
    CHECK (role IN ('student', 'contributor', 'reviewer', 'administrator')),
  department TEXT,
  semester TEXT,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'suspended', 'deactivated')),
  last_login_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role_status ON users(role, status);

-- 2. Academic Resources (catalog records pointing to optional R2 object keys)
CREATE TABLE IF NOT EXISTS academic_resources (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  resource_type TEXT NOT NULL
    CHECK (resource_type IN ('textbook', 'monograph', 'model_3d', 'experiment', 'reference_sheet', 'diagram', 'dataset')),
  department TEXT NOT NULL,
  subject_code TEXT,
  summary TEXT,
  access_level TEXT NOT NULL DEFAULT 'authenticated'
    CHECK (access_level IN ('public', 'authenticated', 'restricted')),
  verification_status TEXT NOT NULL DEFAULT 'draft'
    CHECK (verification_status IN ('draft', 'pending_review', 'verified', 'archived')),
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  r2_object_key TEXT,
  file_mime_type TEXT,
  file_size_bytes INTEGER CHECK (file_size_bytes IS NULL OR file_size_bytes >= 0),
  checksum_sha256 TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_resources_department_type ON academic_resources(department, resource_type);
CREATE INDEX IF NOT EXISTS idx_resources_access_status ON academic_resources(access_level, verification_status);
CREATE INDEX IF NOT EXISTS idx_resources_created_by ON academic_resources(created_by);
CREATE INDEX IF NOT EXISTS idx_resources_updated_at ON academic_resources(updated_at DESC);

-- 3. Resource Metadata (bibliographic, chemical, syllabus alignment)
CREATE TABLE IF NOT EXISTS resource_metadata (
  id TEXT PRIMARY KEY,
  resource_id TEXT NOT NULL UNIQUE REFERENCES academic_resources(id) ON DELETE CASCADE,
  authors TEXT,
  publisher TEXT,
  edition TEXT,
  isbn_or_doi TEXT,
  publication_year INTEGER CHECK (publication_year IS NULL OR (publication_year >= 1800 AND publication_year <= 2200)),
  language TEXT NOT NULL DEFAULT 'en',
  keywords_json TEXT NOT NULL DEFAULT '[]',
  syllabus_tags_json TEXT NOT NULL DEFAULT '[]',
  extra_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_resource_metadata_isbn ON resource_metadata(isbn_or_doi);

-- 4. Resource Source Records (provenance, licensing, verification trail)
CREATE TABLE IF NOT EXISTS resource_source_records (
  id TEXT PRIMARY KEY,
  resource_id TEXT NOT NULL REFERENCES academic_resources(id) ON DELETE CASCADE,
  source_type TEXT NOT NULL
    CHECK (source_type IN ('open_access_repository', 'pharmacopoeia_official', 'institutional_curated', 'user_uploaded', 'syllabus_reference')),
  source_name TEXT NOT NULL,
  source_url TEXT,
  license_type TEXT,
  attribution_text TEXT,
  is_verified INTEGER NOT NULL DEFAULT 0 CHECK (is_verified IN (0, 1)),
  verified_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  verified_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_source_records_resource_id ON resource_source_records(resource_id);
CREATE INDEX IF NOT EXISTS idx_source_records_verified ON resource_source_records(is_verified);

-- 5. Personal Library References (user-owned bookmarks, notes, private R2 key pointers)
CREATE TABLE IF NOT EXISTS personal_library_references (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  resource_id TEXT REFERENCES academic_resources(id) ON DELETE SET NULL,
  local_ref_key TEXT,
  title TEXT NOT NULL,
  notes TEXT,
  r2_object_key TEXT,
  file_mime_type TEXT,
  file_size_bytes INTEGER CHECK (file_size_bytes IS NULL OR file_size_bytes >= 0),
  is_bookmarked INTEGER NOT NULL DEFAULT 0 CHECK (is_bookmarked IN (0, 1)),
  last_accessed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_personal_lib_user_id ON personal_library_references(user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_personal_lib_resource_id ON personal_library_references(resource_id);

-- 6. Shared Library References (curated departmental collections)
CREATE TABLE IF NOT EXISTS shared_library_references (
  id TEXT PRIMARY KEY,
  resource_id TEXT NOT NULL REFERENCES academic_resources(id) ON DELETE CASCADE,
  curated_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  department TEXT NOT NULL,
  syllabus_code TEXT,
  priority_order INTEGER NOT NULL DEFAULT 100,
  curation_note TEXT,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_shared_lib_dept_active ON shared_library_references(department, is_active, priority_order);
CREATE INDEX IF NOT EXISTS idx_shared_lib_resource_id ON shared_library_references(resource_id);

-- 7. Import Jobs (future asynchronous ingestion pipeline scaffold)
CREATE TABLE IF NOT EXISTS import_jobs (
  id TEXT PRIMARY KEY,
  requested_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  job_type TEXT NOT NULL
    CHECK (job_type IN ('pdf_textbook', 'monograph_bundle', 'model_3d_asset', 'metadata_sync')),
  status TEXT NOT NULL DEFAULT 'queued'
    CHECK (status IN ('queued', 'validating', 'processing', 'completed', 'failed', 'cancelled')),
  source_url TEXT,
  r2_staging_key TEXT,
  resulting_resource_id TEXT REFERENCES academic_resources(id) ON DELETE SET NULL,
  error_message TEXT,
  started_at TEXT,
  completed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_import_jobs_user_status ON import_jobs(requested_by, status, created_at DESC);

-- 8. Audit Records (append-only security and governance log)
CREATE TABLE IF NOT EXISTS audit_records (
  id TEXT PRIMARY KEY,
  actor_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT,
  outcome TEXT NOT NULL CHECK (outcome IN ('success', 'denied', 'failure')),
  ip_hash TEXT,
  metadata_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_audit_actor_created ON audit_records(actor_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_action_created ON audit_records(action, created_at DESC);
