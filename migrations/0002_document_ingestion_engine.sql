-- Migration 0002: B2 Academic Document Ingestion Engine
-- Extends B1 schema incrementally without altering B1 tables.
-- Stores document metadata, ingestion jobs, chapter/page/section structure,
-- figure metadata, and syllabus topic-page mappings in D1 while binaries stay in R2.

CREATE TABLE IF NOT EXISTS academic_documents (
  id TEXT PRIMARY KEY,
  owner_uid TEXT NOT NULL,
  catalog_resource_id TEXT,
  title TEXT NOT NULL,
  document_type TEXT NOT NULL CHECK (
    document_type IN (
      'textbook',
      'reference_book',
      'pharmacopoeia',
      'practical_manual',
      'lab_manual',
      'academic_notes',
      'research_paper',
      'official_syllabus'
    )
  ),
  department TEXT NOT NULL,
  subject_code TEXT,
  authors TEXT,
  edition TEXT,
  publisher TEXT,
  isbn_or_doi TEXT,
  publication_year INTEGER,
  language TEXT NOT NULL DEFAULT 'en',
  source_type TEXT NOT NULL DEFAULT 'user_uploaded' CHECK (
    source_type IN (
      'user_uploaded',
      'institutional_curated',
      'open_access',
      'pharmacopoeia_official',
      'syllabus_official',
      'external_reference'
    )
  ),
  source_name TEXT,
  source_url TEXT,
  license_type TEXT,
  attribution_text TEXT,
  access_level TEXT NOT NULL DEFAULT 'private' CHECK (
    access_level IN ('private', 'authenticated', 'shared_curated', 'public')
  ),
  verification_status TEXT NOT NULL DEFAULT 'draft' CHECK (
    verification_status IN ('draft', 'pending_review', 'verified', 'rejected')
  ),
  verified_by TEXT,
  verified_at TEXT,
  r2_object_key TEXT,
  file_name TEXT,
  file_mime_type TEXT,
  file_size_bytes INTEGER,
  checksum_sha256 TEXT,
  page_count INTEGER NOT NULL DEFAULT 0,
  searchable_pages_count INTEGER NOT NULL DEFAULT 0,
  is_scanned_pdf INTEGER NOT NULL DEFAULT 0 CHECK (is_scanned_pdf IN (0, 1)),
  processing_status TEXT NOT NULL DEFAULT 'uploaded' CHECK (
    processing_status IN (
      'draft_metadata',
      'uploaded',
      'validating',
      'extracting',
      'structuring',
      'indexed',
      'scanned_ocr_required',
      'partial',
      'failed'
    )
  ),
  processing_error TEXT,
  parser_engine TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (owner_uid) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (catalog_resource_id) REFERENCES academic_resources(id) ON DELETE SET NULL,
  FOREIGN KEY (verified_by) REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_acad_docs_owner
  ON academic_documents (owner_uid, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_acad_docs_type_dept
  ON academic_documents (document_type, department);

CREATE INDEX IF NOT EXISTS idx_acad_docs_access_status
  ON academic_documents (access_level, processing_status, verification_status);

CREATE INDEX IF NOT EXISTS idx_acad_docs_subject
  ON academic_documents (subject_code);

CREATE TABLE IF NOT EXISTS document_processing_jobs (
  id TEXT PRIMARY KEY,
  document_id TEXT NOT NULL,
  requested_by TEXT NOT NULL,
  stage TEXT NOT NULL DEFAULT 'upload' CHECK (
    stage IN ('upload', 'validate', 'extract', 'structure', 'index', 'review', 'complete')
  ),
  status TEXT NOT NULL DEFAULT 'queued' CHECK (
    status IN ('queued', 'running', 'completed', 'completed_with_warnings', 'failed')
  ),
  progress_percent INTEGER NOT NULL DEFAULT 0 CHECK (progress_percent BETWEEN 0 AND 100),
  pages_total INTEGER NOT NULL DEFAULT 0,
  pages_processed INTEGER NOT NULL DEFAULT 0,
  chapters_detected INTEGER NOT NULL DEFAULT 0,
  sections_extracted INTEGER NOT NULL DEFAULT 0,
  tables_detected INTEGER NOT NULL DEFAULT 0,
  figures_detected INTEGER NOT NULL DEFAULT 0,
  warnings_json TEXT NOT NULL DEFAULT '[]',
  error_message TEXT,
  started_at TEXT,
  completed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (document_id) REFERENCES academic_documents(id) ON DELETE CASCADE,
  FOREIGN KEY (requested_by) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_doc_jobs_document
  ON document_processing_jobs (document_id, created_at DESC);

CREATE TABLE IF NOT EXISTS document_chapters (
  id TEXT PRIMARY KEY,
  document_id TEXT NOT NULL,
  parent_chapter_id TEXT,
  chapter_number TEXT,
  title TEXT NOT NULL,
  level INTEGER NOT NULL DEFAULT 1 CHECK (level BETWEEN 1 AND 6),
  start_page INTEGER NOT NULL CHECK (start_page >= 1),
  end_page INTEGER,
  sort_order INTEGER NOT NULL DEFAULT 0,
  source_origin TEXT NOT NULL DEFAULT 'heading_heuristic' CHECK (
    source_origin IN ('pdf_outline', 'heading_heuristic', 'manual_review')
  ),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (document_id) REFERENCES academic_documents(id) ON DELETE CASCADE,
  FOREIGN KEY (parent_chapter_id) REFERENCES document_chapters(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_doc_chapters_doc_order
  ON document_chapters (document_id, sort_order, start_page);

CREATE TABLE IF NOT EXISTS document_pages (
  id TEXT PRIMARY KEY,
  document_id TEXT NOT NULL,
  page_number INTEGER NOT NULL CHECK (page_number >= 1),
  text_content TEXT NOT NULL DEFAULT '',
  char_count INTEGER NOT NULL DEFAULT 0,
  paragraph_count INTEGER NOT NULL DEFAULT 0,
  has_extractable_text INTEGER NOT NULL DEFAULT 0 CHECK (has_extractable_text IN (0, 1)),
  is_scanned_suspect INTEGER NOT NULL DEFAULT 0 CHECK (is_scanned_suspect IN (0, 1)),
  images_count INTEGER NOT NULL DEFAULT 0,
  tables_count INTEGER NOT NULL DEFAULT 0,
  extraction_warnings_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (document_id, page_number),
  FOREIGN KEY (document_id) REFERENCES academic_documents(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_doc_pages_doc_page
  ON document_pages (document_id, page_number);

CREATE TABLE IF NOT EXISTS document_sections (
  id TEXT PRIMARY KEY,
  document_id TEXT NOT NULL,
  chapter_id TEXT,
  page_number INTEGER NOT NULL CHECK (page_number >= 1),
  page_end INTEGER,
  section_type TEXT NOT NULL DEFAULT 'paragraph' CHECK (
    section_type IN ('heading', 'paragraph', 'table', 'figure_caption')
  ),
  heading TEXT,
  content_text TEXT NOT NULL,
  structured_json TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  content_origin TEXT NOT NULL DEFAULT 'extracted_pdf_text' CHECK (
    content_origin IN ('extracted_pdf_text', 'extracted_table', 'extracted_figure_meta', 'reviewer_edited')
  ),
  verification_status TEXT NOT NULL DEFAULT 'unverified' CHECK (
    verification_status IN ('unverified', 'pending_review', 'verified')
  ),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (document_id) REFERENCES academic_documents(id) ON DELETE CASCADE,
  FOREIGN KEY (chapter_id) REFERENCES document_chapters(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_doc_sections_doc_page
  ON document_sections (document_id, page_number, sort_order);

CREATE INDEX IF NOT EXISTS idx_doc_sections_chapter
  ON document_sections (chapter_id, sort_order);

CREATE TABLE IF NOT EXISTS document_figures (
  id TEXT PRIMARY KEY,
  document_id TEXT NOT NULL,
  page_number INTEGER NOT NULL CHECK (page_number >= 1),
  object_name TEXT NOT NULL,
  width INTEGER,
  height INTEGER,
  color_space TEXT,
  filter_name TEXT,
  caption_text TEXT,
  r2_object_key TEXT,
  extraction_note TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (document_id) REFERENCES academic_documents(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_doc_figures_doc_page
  ON document_figures (document_id, page_number);

CREATE TABLE IF NOT EXISTS document_topic_mappings (
  id TEXT PRIMARY KEY,
  document_id TEXT NOT NULL,
  chapter_id TEXT,
  section_id TEXT,
  syllabus_subject_code TEXT,
  syllabus_topic_id TEXT,
  topic_title TEXT NOT NULL,
  page_number INTEGER NOT NULL CHECK (page_number >= 1),
  end_page INTEGER,
  relevance_note TEXT,
  mapping_origin TEXT NOT NULL DEFAULT 'manual' CHECK (
    mapping_origin IN ('auto_keyword_match', 'manual')
  ),
  verification_status TEXT NOT NULL DEFAULT 'unverified' CHECK (
    verification_status IN ('unverified', 'pending_review', 'verified')
  ),
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (document_id) REFERENCES academic_documents(id) ON DELETE CASCADE,
  FOREIGN KEY (chapter_id) REFERENCES document_chapters(id) ON DELETE SET NULL,
  FOREIGN KEY (section_id) REFERENCES document_sections(id) ON DELETE SET NULL,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_doc_topic_map_doc
  ON document_topic_mappings (document_id, page_number);

CREATE INDEX IF NOT EXISTS idx_doc_topic_map_syllabus
  ON document_topic_mappings (syllabus_subject_code, syllabus_topic_id);

INSERT OR IGNORE INTO schema_versions (version, description)
VALUES ('0002', 'B2 Academic Document Ingestion Engine schema (D1 metadata + extracted structure)');
