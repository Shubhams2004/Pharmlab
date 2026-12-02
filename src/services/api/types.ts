export type BackendConnectionStatus =
  | 'unconfigured'
  | 'online'
  | 'degraded'
  | 'offline';

export type UserRole = 'student' | 'contributor' | 'reviewer' | 'administrator';

export interface ApiSuccessEnvelope<T> {
  ok: true;
  apiVersion: string;
  requestId: string;
  timestamp: string;
  data: T;
}

export interface ApiErrorEnvelope {
  ok: false;
  apiVersion: string;
  requestId: string;
  timestamp: string;
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
}

export interface HealthStatusData {
  status: 'ok';
  service: string;
  version: string;
  environment: 'development' | 'staging' | 'production';
  timestamp: string;
}

export interface SystemCapabilitiesData {
  service: string;
  apiVersion: string;
  environment: 'development' | 'staging' | 'production';
  capabilities: {
    database: {
      provider: string;
      configured: boolean;
    };
    objectStorage: {
      provider: string;
      configured: boolean;
    };
    authentication: {
      provider: string;
      configured: boolean;
    };
    aiSynthesis?: {
      provider: string;
      configured: boolean;
      model: string;
    };
    readyForAuthenticatedWrites: boolean;
  };
  policies: {
    supportedRoles: UserRole[];
    maxRequestBodyBytes: number;
    maxUploadBytes: number;
    rateLimit: {
      maxRequests: number;
      windowSeconds: number;
    };
  };
}

export interface UserProfileDto {
  id: string;
  email: string | null;
  display_name: string | null;
  role: UserRole;
  department: string | null;
  semester: string | null;
  status: 'active' | 'suspended' | 'deactivated';
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AcademicResourceDto {
  id: string;
  slug: string;
  title: string;
  resource_type: string;
  department: string;
  subject_code: string | null;
  summary: string | null;
  access_level: 'public' | 'authenticated' | 'restricted';
  verification_status: string;
  r2_object_key: string | null;
  file_mime_type: string | null;
  file_size_bytes: number | null;
  created_at: string;
  updated_at: string;
}

export interface PersonalLibraryReferenceDto {
  id: string;
  user_id: string;
  resource_id: string | null;
  local_ref_key: string | null;
  title: string;
  notes: string | null;
  r2_object_key: string | null;
  is_bookmarked: number;
  created_at: string;
  updated_at: string;
}

export interface SharedLibraryReferenceDto {
  id: string;
  resource_id: string;
  department: string;
  syllabus_code: string | null;
  priority_order: number;
  curation_note: string | null;
  resource_title: string;
  resource_slug: string;
  resource_type: string;
}

export interface PaginatedResult<T> {
  items: T[];
  pagination: {
    limit: number;
    offset: number;
    count: number;
  };
}

export type AcademicDocumentType =
  | 'textbook'
  | 'reference_book'
  | 'pharmacopoeia'
  | 'practical_manual'
  | 'lab_manual'
  | 'academic_notes'
  | 'research_paper'
  | 'official_syllabus';

export type AcademicDocumentCategoryTab =
  | 'all'
  | 'textbooks'
  | 'reference_books'
  | 'pharmacopoeias'
  | 'practical_manuals'
  | 'research_papers'
  | 'official_documents';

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

export interface AcademicDocumentDto {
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

export interface DocumentProcessingJobDto {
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

export interface DocumentChapterDto {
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

export interface DocumentPageSummaryDto {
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

export interface DocumentPageFullDto extends DocumentPageSummaryDto {
  text_content: string;
  created_at: string;
}

export interface DocumentSectionDto {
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

export interface DocumentFigureDto {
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

export interface DocumentTopicMappingDto {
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

export interface DocumentDetailBundleDto {
  document: AcademicDocumentDto;
  jobs: DocumentProcessingJobDto[];
  chapters: DocumentChapterDto[];
  pages: DocumentPageSummaryDto[];
  figures: DocumentFigureDto[];
  topicMappings: DocumentTopicMappingDto[];
}

export interface DocumentPageDetailDto {
  documentId: string;
  documentTitle: string;
  verificationStatus: DocumentVerificationStatus;
  pageNumber: number;
  page: DocumentPageFullDto;
  chapter: DocumentChapterDto | null;
  sections: DocumentSectionDto[];
  figures: DocumentFigureDto[];
}

export interface DocumentProcessingResultDto {
  document: AcademicDocumentDto;
  job: DocumentProcessingJobDto;
  chaptersCount: number;
  sectionsCount: number;
  tablesCount: number;
  figuresCount: number;
  suggestedTopicsCount: number;
  warnings: string[];
}

export interface DocumentSearchHitDto {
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

export interface CreateDocumentPayload {
  title: string;
  documentType: AcademicDocumentType;
  department: string;
  subjectCode?: string;
  authors?: string;
  edition?: string;
  publisher?: string;
  isbnOrDoi?: string;
  publicationYear?: number;
  language?: string;
  sourceType?: DocumentSourceType;
  sourceName?: string;
  sourceUrl?: string;
  licenseType?: string;
  attributionText?: string;
  accessLevel?: DocumentAccessLevel;
}

export interface RetrievedPassageDto {
  passageId: string;
  sourceDocumentId: string;
  documentTitle: string;
  authors: string | null;
  edition: string | null;
  publisher: string | null;
  publicationYear: number | null;
  documentType: AcademicDocumentType;
  sourceType: DocumentSourceType;
  accessLevel: DocumentAccessLevel;
  verificationStatus: DocumentVerificationStatus;
  subjectCode: string | null;
  department: string;
  chapterId: string | null;
  chapterNumber: string | null;
  chapterTitle: string | null;
  sectionId: string;
  sectionType: 'heading' | 'paragraph' | 'table' | 'figure_caption';
  sectionHeading: string | null;
  pageNumber: number;
  snippet: string;
  fullExcerpt: string;
  structuredJson: string | null;
  contentOrigin: string;
  sectionVerificationStatus: string;
  syllabusTopicId: string | null;
  syllabusSubjectCode: string | null;
  matchedTopicTitle: string | null;
  pdfPagePath: string;
  relevanceScore: number;
  qualityScore: number;
  combinedScore: number;
  matchReasons: string[];
}

export interface MatchedReferenceBookDto {
  documentId: string;
  title: string;
  authors: string | null;
  edition: string | null;
  documentType: AcademicDocumentType;
  sourceType: DocumentSourceType;
  verificationStatus: DocumentVerificationStatus;
  subjectCode: string | null;
  department: string;
  pageCount: number;
  searchablePagesCount: number;
  isScannedPdf: boolean;
  matchedPassagesCount: number;
  matchedPages: number[];
  matchedChapters: Array<{
    chapterId: string | null;
    chapterNumber: string | null;
    title: string;
    startPage: number;
  }>;
  topScore: number;
  qualityScore: number;
}

export interface KnowledgeRetrievalResultDto {
  queryUsed: string;
  expandedTerms: string[];
  totalMatchedPassages: number;
  passages: RetrievedPassageDto[];
  matchedBooks: MatchedReferenceBookDto[];
  scannedDocumentsNotice: string[];
  limitations: string[];
}

export interface GroundedStatementCitationDto {
  sourceDocumentId: string;
  documentTitle: string;
  authors: string | null;
  edition: string | null;
  chapterTitle: string | null;
  pageNumber: number;
  sectionId: string;
}

export interface GroundedExplanationStatementDto {
  text: string;
  citations: GroundedStatementCitationDto[];
}

export interface GroundedExplanationBundleDto {
  topicTitle: string;
  groundingStatus: 'grounded' | 'partial' | 'insufficient_sources';
  synthesisMode: 'gemini_ai_grounded' | 'deterministic_extractive' | 'insufficient_sources';
  externalAiAvailable: boolean;
  externalAiError?: string | null;
  sourcesUsedCount: number;
  passagesAnalyzedCount: number;
  simplified: GroundedExplanationStatementDto[];
  detailed: GroundedExplanationStatementDto[];
  definitions: GroundedExplanationStatementDto[];
  mechanisms: GroundedExplanationStatementDto[];
  classifications: GroundedExplanationStatementDto[];
  importantExamConcepts: GroundedExplanationStatementDto[];
  structuredTables: Array<{
    documentId: string;
    documentTitle: string;
    edition: string | null;
    chapterTitle: string | null;
    pageNumber: number;
    caption: string | null;
    headers: string[];
    rows: string[][];
  }>;
  limitations: string[];
}

export interface MultiSourceBookComparisonEntryDto {
  documentId: string;
  documentTitle: string;
  authors: string | null;
  edition: string | null;
  documentType: string;
  verificationStatus: string;
  chaptersReferenced: string[];
  pagesReferenced: number[];
  keyExcerpts: Array<{
    pageNumber: number;
    chapterTitle: string | null;
    sectionHeading: string | null;
    excerpt: string;
  }>;
  numericThresholdsFound: string[];
}

export interface MultiSourceComparisonDto {
  comparable: boolean;
  topicTitle: string;
  sourcesCount: number;
  sources: MultiSourceBookComparisonEntryDto[];
  sharedConcepts: string[];
  differencesDetected: Array<{
    aspect: string;
    summary: string;
    sourcePositions: Array<{
      documentId: string;
      documentTitle: string;
      edition: string | null;
      pageNumber: number;
      detail: string;
    }>;
  }>;
  limitationNotice: string | null;
}

export interface KnowledgeTopicContextDto {
  topicTitle: string;
  topicId: string | null;
  subjectCode: string | null;
  retrieval: KnowledgeRetrievalResultDto;
  explanationBundle: GroundedExplanationBundleDto;
  multiSourceComparison: MultiSourceComparisonDto;
}

export interface KnowledgeFiltersResponseDto {
  documents: Array<{
    id: string;
    title: string;
    authors: string | null;
    edition: string | null;
    document_type: AcademicDocumentType;
    department: string;
    subject_code: string | null;
    verification_status: DocumentVerificationStatus;
    access_level: DocumentAccessLevel;
    page_count: number;
    searchable_pages_count: number;
    is_scanned_pdf: number;
  }>;
  chapters: Array<{
    id: string;
    document_id: string;
    chapter_number: string | null;
    title: string;
    level: number;
    start_page: number;
    end_page: number | null;
  }>;
  externalAiAvailable: boolean;
}


