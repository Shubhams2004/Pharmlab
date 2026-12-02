import { executeStatement, queryAll, queryFirst } from '../d1Client';

export type AcademicDocumentType =
  | 'textbook'
  | 'reference_book'
  | 'pharmacopoeia'
  | 'practical_manual'
  | 'lab_manual'
  | 'academic_notes'
  | 'research_paper'
  | 'official_syllabus';

export type DocumentSourceType =
  | 'user_uploaded'
  | 'institutional_curated'
  | 'open_access'
  | 'pharmacopoeia_official'
  | 'syllabus_official'
  | 'external_reference';

export type DocumentAccessLevel = 'private' | 'authenticated' | 'shared_curated' | 'public';

export type DocumentVerificationStatus = 'draft' | 'pending_review' | 'verified' | 'rejected';

export type DocumentProcessingStatus =
  | 'draft_metadata'
  | 'uploaded'
  | 'validating'
  | 'extracting'
  | 'structuring'
  | 'indexed'
  | 'scanned_ocr_required'
  | 'partial'
  | 'failed';

export interface AcademicDocumentRecord {
  id: string;
  owner_uid: string;
  catalog_resource_id: string | null;
  title: string;
  document_type: AcademicDocumentType;
  department: string;
  subject_code: string | null;
  authors: string | null;
  edition: string | null;
  publisher: string | null;
  isbn_or_doi: string | null;
  publication_year: number | null;
  language: string;
  source_type: DocumentSourceType;
  source_name: string | null;
  source_url: string | null;
  license_type: string | null;
  attribution_text: string | null;
  access_level: DocumentAccessLevel;
  verification_status: DocumentVerificationStatus;
  verified_by: string | null;
  verified_at: string | null;
  r2_object_key: string | null;
  file_name: string | null;
  file_mime_type: string | null;
  file_size_bytes: number | null;
  checksum_sha256: string | null;
  page_count: number;
  searchable_pages_count: number;
  is_scanned_pdf: number;
  processing_status: DocumentProcessingStatus;
  processing_error: string | null;
  parser_engine: string | null;
  created_at: string;
  updated_at: string;
}

export interface DocumentProcessingJobRecord {
  id: string;
  document_id: string;
  requested_by: string;
  stage: 'upload' | 'validate' | 'extract' | 'structure' | 'index' | 'review' | 'complete';
  status: 'queued' | 'running' | 'completed' | 'completed_with_warnings' | 'failed';
  progress_percent: number;
  pages_total: number;
  pages_processed: number;
  chapters_detected: number;
  sections_extracted: number;
  tables_detected: number;
  figures_detected: number;
  warnings_json: string;
  error_message: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DocumentChapterRecord {
  id: string;
  document_id: string;
  parent_chapter_id: string | null;
  chapter_number: string | null;
  title: string;
  level: number;
  start_page: number;
  end_page: number | null;
  sort_order: number;
  source_origin: 'pdf_outline' | 'heading_heuristic' | 'manual_review';
  created_at: string;
}

export interface DocumentPageRecord {
  id: string;
  document_id: string;
  page_number: number;
  text_content: string;
  char_count: number;
  paragraph_count: number;
  has_extractable_text: number;
  is_scanned_suspect: number;
  images_count: number;
  tables_count: number;
  extraction_warnings_json: string;
  created_at: string;
}

export interface DocumentPageSummaryRecord {
  id: string;
  document_id: string;
  page_number: number;
  char_count: number;
  paragraph_count: number;
  has_extractable_text: number;
  is_scanned_suspect: number;
  images_count: number;
  tables_count: number;
  extraction_warnings_json: string;
}

export interface DocumentSectionRecord {
  id: string;
  document_id: string;
  chapter_id: string | null;
  page_number: number;
  page_end: number | null;
  section_type: 'heading' | 'paragraph' | 'table' | 'figure_caption';
  heading: string | null;
  content_text: string;
  structured_json: string | null;
  sort_order: number;
  content_origin: 'extracted_pdf_text' | 'extracted_table' | 'extracted_figure_meta' | 'reviewer_edited';
  verification_status: 'unverified' | 'pending_review' | 'verified';
  created_at: string;
}

export interface DocumentFigureRecord {
  id: string;
  document_id: string;
  page_number: number;
  object_name: string;
  width: number | null;
  height: number | null;
  color_space: string | null;
  filter_name: string | null;
  caption_text: string | null;
  r2_object_key: string | null;
  extraction_note: string | null;
  created_at: string;
}

export interface DocumentTopicMappingRecord {
  id: string;
  document_id: string;
  chapter_id: string | null;
  section_id: string | null;
  syllabus_subject_code: string | null;
  syllabus_topic_id: string | null;
  topic_title: string;
  page_number: number;
  end_page: number | null;
  relevance_note: string | null;
  mapping_origin: 'auto_keyword_match' | 'manual';
  verification_status: 'unverified' | 'pending_review' | 'verified';
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface DocumentSearchHitRecord {
  document_id: string;
  document_title: string;
  document_type: AcademicDocumentType;
  authors: string | null;
  edition: string | null;
  subject_code: string | null;
  document_verification_status: DocumentVerificationStatus;
  section_id: string;
  chapter_id: string | null;
  chapter_title: string | null;
  section_type: 'heading' | 'paragraph' | 'table' | 'figure_caption';
  heading: string | null;
  page_number: number;
  snippet: string;
  content_origin: string;
  section_verification_status: string;
  syllabus_topic_id: string | null;
  syllabus_subject_code: string | null;
}

const DOC_SELECT_COLS = `id, owner_uid, catalog_resource_id, title, document_type, department, subject_code,
  authors, edition, publisher, isbn_or_doi, publication_year, language,
  source_type, source_name, source_url, license_type, attribution_text,
  access_level, verification_status, verified_by, verified_at,
  r2_object_key, file_name, file_mime_type, file_size_bytes, checksum_sha256,
  page_count, searchable_pages_count, is_scanned_pdf, processing_status, processing_error, parser_engine,
  created_at, updated_at`;

const CATEGORY_MAP: Record<string, AcademicDocumentType[]> = {
  textbooks: ['textbook'],
  reference_books: ['reference_book'],
  pharmacopoeias: ['pharmacopoeia'],
  practical_manuals: ['practical_manual', 'lab_manual'],
  research_papers: ['research_paper'],
  official_documents: ['official_syllabus', 'pharmacopoeia'],
  notes: ['academic_notes'],
};

export async function createDocumentRecord(
  db: D1Database,
  input: {
    id?: string;
    ownerUid: string;
    title: string;
    documentType: AcademicDocumentType;
    department: string;
    subjectCode: string | null;
    authors: string | null;
    edition: string | null;
    publisher: string | null;
    isbnOrDoi: string | null;
    publicationYear: number | null;
    language: string;
    sourceType: DocumentSourceType;
    sourceName: string | null;
    sourceUrl: string | null;
    licenseType: string | null;
    attributionText: string | null;
    accessLevel: DocumentAccessLevel;
    processingStatus: DocumentProcessingStatus;
  }
): Promise<AcademicDocumentRecord> {
  const id = input.id || `doc_${crypto.randomUUID()}`;
  const now = new Date().toISOString();

  await executeStatement(
    db,
    `INSERT INTO academic_documents (
      id, owner_uid, title, document_type, department, subject_code,
      authors, edition, publisher, isbn_or_doi, publication_year, language,
      source_type, source_name, source_url, license_type, attribution_text,
      access_level, verification_status, processing_status, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?)`,
    [
      id,
      input.ownerUid,
      input.title,
      input.documentType,
      input.department,
      input.subjectCode,
      input.authors,
      input.edition,
      input.publisher,
      input.isbnOrDoi,
      input.publicationYear,
      input.language,
      input.sourceType,
      input.sourceName,
      input.sourceUrl,
      input.licenseType,
      input.attributionText,
      input.accessLevel,
      input.processingStatus,
      now,
      now,
    ]
  );

  const created = await findDocumentById(db, id);
  if (!created) throw new Error('Failed to load newly created academic document.');
  return created;
}

export async function findDocumentById(
  db: D1Database,
  id: string
): Promise<AcademicDocumentRecord | null> {
  return queryFirst<AcademicDocumentRecord>(
    db,
    `SELECT ${DOC_SELECT_COLS} FROM academic_documents WHERE id = ? LIMIT 1`,
    [id]
  );
}

export async function attachUploadedFileToDocument(
  db: D1Database,
  documentId: string,
  fileMeta: {
    r2ObjectKey: string;
    fileName: string;
    mimeType: string;
    fileSizeBytes: number;
    checksumSha256: string;
  }
): Promise<AcademicDocumentRecord> {
  const now = new Date().toISOString();
  await executeStatement(
    db,
    `UPDATE academic_documents
     SET r2_object_key = ?, file_name = ?, file_mime_type = ?, file_size_bytes = ?,
         checksum_sha256 = ?, processing_status = 'uploaded', processing_error = NULL, updated_at = ?
     WHERE id = ?`,
    [
      fileMeta.r2ObjectKey,
      fileMeta.fileName,
      fileMeta.mimeType,
      fileMeta.fileSizeBytes,
      fileMeta.checksumSha256,
      now,
      documentId,
    ]
  );
  const updated = await findDocumentById(db, documentId);
  if (!updated) throw new Error('Document disappeared after file attachment.');
  return updated;
}

export async function listAccessibleDocuments(
  db: D1Database,
  options: {
    viewerUid: string | null;
    isAdminOrReviewer: boolean;
    category?: string | null;
    documentType?: string | null;
    department?: string | null;
    subjectCode?: string | null;
    processingStatus?: string | null;
    verificationStatus?: string | null;
    q?: string | null;
    limit: number;
    offset: number;
  }
): Promise<AcademicDocumentRecord[]> {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (!options.viewerUid) {
    conditions.push("access_level IN ('public', 'shared_curated')");
  } else if (!options.isAdminOrReviewer) {
    conditions.push(
      "(owner_uid = ? OR access_level IN ('public', 'shared_curated', 'authenticated'))"
    );
    params.push(options.viewerUid);
  }

  if (options.documentType) {
    conditions.push('document_type = ?');
    params.push(options.documentType);
  } else if (options.category && options.category !== 'all' && CATEGORY_MAP[options.category]) {
    const allowedTypes = CATEGORY_MAP[options.category];
    conditions.push(`document_type IN (${allowedTypes.map(() => '?').join(', ')})`);
    params.push(...allowedTypes);
  }

  if (options.department && options.department !== 'all') {
    conditions.push('department = ?');
    params.push(options.department);
  }

  if (options.subjectCode) {
    conditions.push('subject_code = ?');
    params.push(options.subjectCode);
  }

  if (options.processingStatus) {
    conditions.push('processing_status = ?');
    params.push(options.processingStatus);
  }

  if (options.verificationStatus) {
    conditions.push('verification_status = ?');
    params.push(options.verificationStatus);
  }

  if (options.q) {
    const like = `%${options.q.toLowerCase()}%`;
    conditions.push(
      "(LOWER(title) LIKE ? OR LOWER(COALESCE(authors, '')) LIKE ? OR LOWER(COALESCE(subject_code, '')) LIKE ? OR LOWER(COALESCE(file_name, '')) LIKE ?)"
    );
    params.push(like, like, like, like);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  params.push(options.limit, options.offset);

  return queryAll<AcademicDocumentRecord>(
    db,
    `SELECT ${DOC_SELECT_COLS}
     FROM academic_documents
     ${where}
     ORDER BY updated_at DESC
     LIMIT ? OFFSET ?`,
    params
  );
}

export async function updateDocumentMetadata(
  db: D1Database,
  documentId: string,
  patch: {
    title?: string;
    documentType?: AcademicDocumentType;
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
    accessLevel?: DocumentAccessLevel;
    verificationStatus?: DocumentVerificationStatus;
    verifiedBy?: string | null;
    verifiedAt?: string | null;
  }
): Promise<AcademicDocumentRecord> {
  const sets: string[] = [];
  const params: unknown[] = [];

  if (patch.title !== undefined) {
    sets.push('title = ?');
    params.push(patch.title);
  }
  if (patch.documentType !== undefined) {
    sets.push('document_type = ?');
    params.push(patch.documentType);
  }
  if (patch.department !== undefined) {
    sets.push('department = ?');
    params.push(patch.department);
  }
  if (patch.subjectCode !== undefined) {
    sets.push('subject_code = ?');
    params.push(patch.subjectCode);
  }
  if (patch.authors !== undefined) {
    sets.push('authors = ?');
    params.push(patch.authors);
  }
  if (patch.edition !== undefined) {
    sets.push('edition = ?');
    params.push(patch.edition);
  }
  if (patch.publisher !== undefined) {
    sets.push('publisher = ?');
    params.push(patch.publisher);
  }
  if (patch.isbnOrDoi !== undefined) {
    sets.push('isbn_or_doi = ?');
    params.push(patch.isbnOrDoi);
  }
  if (patch.publicationYear !== undefined) {
    sets.push('publication_year = ?');
    params.push(patch.publicationYear);
  }
  if (patch.sourceName !== undefined) {
    sets.push('source_name = ?');
    params.push(patch.sourceName);
  }
  if (patch.sourceUrl !== undefined) {
    sets.push('source_url = ?');
    params.push(patch.sourceUrl);
  }
  if (patch.licenseType !== undefined) {
    sets.push('license_type = ?');
    params.push(patch.licenseType);
  }
  if (patch.attributionText !== undefined) {
    sets.push('attribution_text = ?');
    params.push(patch.attributionText);
  }
  if (patch.accessLevel !== undefined) {
    sets.push('access_level = ?');
    params.push(patch.accessLevel);
  }
  if (patch.verificationStatus !== undefined) {
    sets.push('verification_status = ?');
    params.push(patch.verificationStatus);
  }
  if (patch.verifiedBy !== undefined) {
    sets.push('verified_by = ?');
    params.push(patch.verifiedBy);
  }
  if (patch.verifiedAt !== undefined) {
    sets.push('verified_at = ?');
    params.push(patch.verifiedAt);
  }

  sets.push('updated_at = ?');
  params.push(new Date().toISOString());
  params.push(documentId);

  await executeStatement(
    db,
    `UPDATE academic_documents SET ${sets.join(', ')} WHERE id = ?`,
    params
  );

  const updated = await findDocumentById(db, documentId);
  if (!updated) throw new Error('Document not found after update.');
  return updated;
}

export async function updateDocumentProcessingState(
  db: D1Database,
  documentId: string,
  state: {
    processingStatus: DocumentProcessingStatus;
    processingError?: string | null;
    pageCount?: number;
    searchablePagesCount?: number;
    isScannedPdf?: boolean;
    parserEngine?: string | null;
    authorsIfEmpty?: string | null;
  }
): Promise<void> {
  const now = new Date().toISOString();
  await executeStatement(
    db,
    `UPDATE academic_documents
     SET processing_status = ?,
         processing_error = ?,
         page_count = COALESCE(?, page_count),
         searchable_pages_count = COALESCE(?, searchable_pages_count),
         is_scanned_pdf = COALESCE(?, is_scanned_pdf),
         parser_engine = COALESCE(?, parser_engine),
         authors = COALESCE(authors, ?),
         updated_at = ?
     WHERE id = ?`,
    [
      state.processingStatus,
      state.processingError ?? null,
      state.pageCount ?? null,
      state.searchablePagesCount ?? null,
      state.isScannedPdf !== undefined ? (state.isScannedPdf ? 1 : 0) : null,
      state.parserEngine ?? null,
      state.authorsIfEmpty ?? null,
      now,
      documentId,
    ]
  );
}

export async function createProcessingJob(
  db: D1Database,
  documentId: string,
  requestedBy: string
): Promise<DocumentProcessingJobRecord> {
  const id = `job_${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  await executeStatement(
    db,
    `INSERT INTO document_processing_jobs (
      id, document_id, requested_by, stage, status, progress_percent, started_at, created_at, updated_at
    ) VALUES (?, ?, ?, 'validate', 'running', 10, ?, ?, ?)`,
    [id, documentId, requestedBy, now, now, now]
  );
  const job = await queryFirst<DocumentProcessingJobRecord>(
    db,
    'SELECT * FROM document_processing_jobs WHERE id = ? LIMIT 1',
    [id]
  );
  if (!job) throw new Error('Failed to create processing job.');
  return job;
}

export async function updateProcessingJob(
  db: D1Database,
  jobId: string,
  patch: {
    stage: DocumentProcessingJobRecord['stage'];
    status: DocumentProcessingJobRecord['status'];
    progressPercent: number;
    pagesTotal?: number;
    pagesProcessed?: number;
    chaptersDetected?: number;
    sectionsExtracted?: number;
    tablesDetected?: number;
    figuresDetected?: number;
    warnings?: string[];
    errorMessage?: string | null;
    completedAt?: string | null;
  }
): Promise<void> {
  const now = new Date().toISOString();
  await executeStatement(
    db,
    `UPDATE document_processing_jobs
     SET stage = ?, status = ?, progress_percent = ?,
         pages_total = COALESCE(?, pages_total),
         pages_processed = COALESCE(?, pages_processed),
         chapters_detected = COALESCE(?, chapters_detected),
         sections_extracted = COALESCE(?, sections_extracted),
         tables_detected = COALESCE(?, tables_detected),
         figures_detected = COALESCE(?, figures_detected),
         warnings_json = COALESCE(?, warnings_json),
         error_message = ?,
         completed_at = COALESCE(?, completed_at),
         updated_at = ?
     WHERE id = ?`,
    [
      patch.stage,
      patch.status,
      patch.progressPercent,
      patch.pagesTotal ?? null,
      patch.pagesProcessed ?? null,
      patch.chaptersDetected ?? null,
      patch.sectionsExtracted ?? null,
      patch.tablesDetected ?? null,
      patch.figuresDetected ?? null,
      patch.warnings ? JSON.stringify(patch.warnings) : null,
      patch.errorMessage ?? null,
      patch.completedAt ?? null,
      now,
      jobId,
    ]
  );
}

export async function listProcessingJobs(
  db: D1Database,
  documentId: string
): Promise<DocumentProcessingJobRecord[]> {
  return queryAll<DocumentProcessingJobRecord>(
    db,
    'SELECT * FROM document_processing_jobs WHERE document_id = ? ORDER BY created_at DESC LIMIT 10',
    [documentId]
  );
}

export async function clearExtractedDocumentArtifacts(
  db: D1Database,
  documentId: string
): Promise<void> {
  await executeStatement(db, 'DELETE FROM document_topic_mappings WHERE document_id = ? AND mapping_origin = \'auto_keyword_match\'', [
    documentId,
  ]);
  await executeStatement(db, 'DELETE FROM document_sections WHERE document_id = ?', [documentId]);
  await executeStatement(db, 'DELETE FROM document_pages WHERE document_id = ?', [documentId]);
  await executeStatement(db, 'DELETE FROM document_chapters WHERE document_id = ?', [documentId]);
  await executeStatement(db, 'DELETE FROM document_figures WHERE document_id = ?', [documentId]);
}

export async function listDocumentChapters(
  db: D1Database,
  documentId: string
): Promise<DocumentChapterRecord[]> {
  return queryAll<DocumentChapterRecord>(
    db,
    `SELECT * FROM document_chapters WHERE document_id = ? ORDER BY sort_order ASC, start_page ASC`,
    [documentId]
  );
}

export async function listDocumentPageSummaries(
  db: D1Database,
  documentId: string
): Promise<DocumentPageSummaryRecord[]> {
  return queryAll<DocumentPageSummaryRecord>(
    db,
    `SELECT id, document_id, page_number, char_count, paragraph_count,
            has_extractable_text, is_scanned_suspect, images_count, tables_count, extraction_warnings_json
     FROM document_pages
     WHERE document_id = ?
     ORDER BY page_number ASC`,
    [documentId]
  );
}

export async function getDocumentPageDetail(
  db: D1Database,
  documentId: string,
  pageNumber: number
): Promise<{
  page: DocumentPageRecord | null;
  sections: DocumentSectionRecord[];
  figures: DocumentFigureRecord[];
  chapter: DocumentChapterRecord | null;
}> {
  const page = await queryFirst<DocumentPageRecord>(
    db,
    'SELECT * FROM document_pages WHERE document_id = ? AND page_number = ? LIMIT 1',
    [documentId, pageNumber]
  );
  const sections = await queryAll<DocumentSectionRecord>(
    db,
    'SELECT * FROM document_sections WHERE document_id = ? AND page_number = ? ORDER BY sort_order ASC',
    [documentId, pageNumber]
  );
  const figures = await queryAll<DocumentFigureRecord>(
    db,
    'SELECT * FROM document_figures WHERE document_id = ? AND page_number = ? ORDER BY created_at ASC',
    [documentId, pageNumber]
  );
  const chapter = await queryFirst<DocumentChapterRecord>(
    db,
    `SELECT * FROM document_chapters
     WHERE document_id = ? AND start_page <= ? AND (end_page IS NULL OR end_page >= ?)
     ORDER BY level DESC, start_page DESC
     LIMIT 1`,
    [documentId, pageNumber, pageNumber]
  );

  return { page, sections, figures, chapter };
}

export async function listDocumentSections(
  db: D1Database,
  documentId: string,
  options: {
    chapterId?: string | null;
    sectionType?: string | null;
    limit: number;
    offset: number;
  }
): Promise<DocumentSectionRecord[]> {
  const conditions = ['document_id = ?'];
  const params: unknown[] = [documentId];

  if (options.chapterId) {
    conditions.push('chapter_id = ?');
    params.push(options.chapterId);
  }
  if (options.sectionType) {
    conditions.push('section_type = ?');
    params.push(options.sectionType);
  }

  params.push(options.limit, options.offset);

  return queryAll<DocumentSectionRecord>(
    db,
    `SELECT * FROM document_sections
     WHERE ${conditions.join(' AND ')}
     ORDER BY page_number ASC, sort_order ASC
     LIMIT ? OFFSET ?`,
    params
  );
}

export async function listDocumentFigures(
  db: D1Database,
  documentId: string
): Promise<DocumentFigureRecord[]> {
  return queryAll<DocumentFigureRecord>(
    db,
    'SELECT * FROM document_figures WHERE document_id = ? ORDER BY page_number ASC, created_at ASC',
    [documentId]
  );
}

export async function findDocumentFigureById(
  db: D1Database,
  documentId: string,
  figureId: string
): Promise<DocumentFigureRecord | null> {
  return queryFirst<DocumentFigureRecord>(
    db,
    'SELECT * FROM document_figures WHERE document_id = ? AND id = ? LIMIT 1',
    [documentId, figureId]
  );
}

export async function listDocumentTopicMappings(
  db: D1Database,
  documentId: string
): Promise<DocumentTopicMappingRecord[]> {
  return queryAll<DocumentTopicMappingRecord>(
    db,
    'SELECT * FROM document_topic_mappings WHERE document_id = ? ORDER BY page_number ASC, created_at DESC',
    [documentId]
  );
}

export async function createTopicMapping(
  db: D1Database,
  input: {
    documentId: string;
    chapterId: string | null;
    sectionId: string | null;
    syllabusSubjectCode: string | null;
    syllabusTopicId: string | null;
    topicTitle: string;
    pageNumber: number;
    endPage: number | null;
    relevanceNote: string | null;
    mappingOrigin: 'auto_keyword_match' | 'manual';
    verificationStatus: 'unverified' | 'pending_review' | 'verified';
    createdBy: string;
  }
): Promise<DocumentTopicMappingRecord> {
  const id = `tmap_${crypto.randomUUID()}`;
  const now = new Date().toISOString();

  await executeStatement(
    db,
    `INSERT INTO document_topic_mappings (
      id, document_id, chapter_id, section_id, syllabus_subject_code, syllabus_topic_id,
      topic_title, page_number, end_page, relevance_note, mapping_origin, verification_status,
      created_by, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      input.documentId,
      input.chapterId,
      input.sectionId,
      input.syllabusSubjectCode,
      input.syllabusTopicId,
      input.topicTitle,
      input.pageNumber,
      input.endPage,
      input.relevanceNote,
      input.mappingOrigin,
      input.verificationStatus,
      input.createdBy,
      now,
      now,
    ]
  );

  const row = await queryFirst<DocumentTopicMappingRecord>(
    db,
    'SELECT * FROM document_topic_mappings WHERE id = ? LIMIT 1',
    [id]
  );
  if (!row) throw new Error('Failed to read created topic mapping.');
  return row;
}

export async function updateTopicMappingVerification(
  db: D1Database,
  documentId: string,
  linkId: string,
  verificationStatus: 'unverified' | 'pending_review' | 'verified',
  relevanceNote?: string | null
): Promise<DocumentTopicMappingRecord | null> {
  const now = new Date().toISOString();
  await executeStatement(
    db,
    `UPDATE document_topic_mappings
     SET verification_status = ?,
         relevance_note = COALESCE(?, relevance_note),
         updated_at = ?
     WHERE id = ? AND document_id = ?`,
    [verificationStatus, relevanceNote ?? null, now, linkId, documentId]
  );
  return queryFirst<DocumentTopicMappingRecord>(
    db,
    'SELECT * FROM document_topic_mappings WHERE id = ? AND document_id = ? LIMIT 1',
    [linkId, documentId]
  );
}

export async function searchIndexedDocumentSections(
  db: D1Database,
  options: {
    viewerUid: string | null;
    isAdminOrReviewer: boolean;
    q?: string | null;
    documentType?: string | null;
    department?: string | null;
    subjectCode?: string | null;
    topicId?: string | null;
    verifiedOnly?: boolean;
    limit: number;
    offset: number;
  }
): Promise<DocumentSearchHitRecord[]> {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (!options.viewerUid) {
    conditions.push("d.access_level IN ('public', 'shared_curated')");
  } else if (!options.isAdminOrReviewer) {
    conditions.push(
      "(d.owner_uid = ? OR d.access_level IN ('public', 'shared_curated', 'authenticated'))"
    );
    params.push(options.viewerUid);
  }

  if (options.documentType) {
    conditions.push('d.document_type = ?');
    params.push(options.documentType);
  }

  if (options.department && options.department !== 'all') {
    conditions.push('d.department = ?');
    params.push(options.department);
  }

  if (options.subjectCode) {
    conditions.push('(d.subject_code = ? OR tm.syllabus_subject_code = ?)');
    params.push(options.subjectCode, options.subjectCode);
  }

  if (options.topicId) {
    conditions.push('tm.syllabus_topic_id = ?');
    params.push(options.topicId);
  }

  if (options.verifiedOnly) {
    conditions.push("d.verification_status = 'verified'");
  }

  if (options.q) {
    const like = `%${options.q.toLowerCase()}%`;
    conditions.push(
      "(LOWER(s.content_text) LIKE ? OR LOWER(COALESCE(s.heading, '')) LIKE ? OR LOWER(COALESCE(c.title, '')) LIKE ? OR LOWER(d.title) LIKE ?)"
    );
    params.push(like, like, like, like);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  params.push(options.limit, options.offset);

  return queryAll<DocumentSearchHitRecord>(
    db,
    `SELECT
       d.id AS document_id,
       d.title AS document_title,
       d.document_type,
       d.authors,
       d.edition,
       d.subject_code,
       d.verification_status AS document_verification_status,
       s.id AS section_id,
       s.chapter_id,
       c.title AS chapter_title,
       s.section_type,
       s.heading,
       s.page_number,
       SUBSTR(s.content_text, 1, 360) AS snippet,
       s.content_origin,
       s.verification_status AS section_verification_status,
       tm.syllabus_topic_id,
       tm.syllabus_subject_code
     FROM document_sections s
     INNER JOIN academic_documents d ON d.id = s.document_id
     LEFT JOIN document_chapters c ON c.id = s.chapter_id
     LEFT JOIN document_topic_mappings tm
       ON tm.document_id = d.id AND (tm.section_id = s.id OR tm.page_number = s.page_number)
     ${where}
     GROUP BY s.id
     ORDER BY
       CASE WHEN s.section_type = 'heading' THEN 0 WHEN s.section_type = 'table' THEN 1 ELSE 2 END ASC,
       d.updated_at DESC,
       s.page_number ASC
     LIMIT ? OFFSET ?`,
    params
  );
}

export async function deleteDocumentRecord(db: D1Database, documentId: string): Promise<void> {
  await executeStatement(db, 'DELETE FROM academic_documents WHERE id = ?', [documentId]);
}
