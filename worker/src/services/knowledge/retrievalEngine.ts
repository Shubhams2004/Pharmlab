import { queryAll } from '../../db/d1Client';
import type {
  AcademicDocumentType,
  DocumentAccessLevel,
  DocumentSourceType,
  DocumentVerificationStatus,
} from '../../db/repositories/documentsRepository';

export interface KnowledgeSearchFilters {
  viewerUid: string | null;
  isAdminOrReviewer: boolean;
  query?: string | null;
  course?: string | null;
  subjectCode?: string | null;
  department?: string | null;
  category?: string | null;
  documentType?: string | null;
  documentId?: string | null;
  documentIds?: string[] | null;
  chapterId?: string | null;
  topicId?: string | null;
  verifiedOnly?: boolean;
  limit: number;
  offset: number;
}

export interface RetrievedPassageAttribution {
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

export interface MatchedReferenceBookSummary {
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

export interface KnowledgeRetrievalResult {
  queryUsed: string;
  expandedTerms: string[];
  totalMatchedPassages: number;
  passages: RetrievedPassageAttribution[];
  matchedBooks: MatchedReferenceBookSummary[];
  scannedDocumentsNotice: string[];
  limitations: string[];
}

export interface KnowledgeFilterDocumentFacet {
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
}

export interface KnowledgeFilterChapterFacet {
  id: string;
  document_id: string;
  chapter_number: string | null;
  title: string;
  level: number;
  start_page: number;
  end_page: number | null;
}

interface RawCandidateRow {
  document_id: string;
  document_title: string;
  authors: string | null;
  edition: string | null;
  publisher: string | null;
  publication_year: number | null;
  document_type: AcademicDocumentType;
  source_type: DocumentSourceType;
  access_level: DocumentAccessLevel;
  document_verification_status: DocumentVerificationStatus;
  subject_code: string | null;
  department: string;
  page_count: number;
  searchable_pages_count: number;
  is_scanned_pdf: number;
  chapter_id: string | null;
  chapter_number: string | null;
  chapter_title: string | null;
  chapter_start_page: number | null;
  section_id: string;
  section_type: 'heading' | 'paragraph' | 'table' | 'figure_caption';
  section_heading: string | null;
  page_number: number;
  content_text: string;
  structured_json: string | null;
  content_origin: string;
  section_verification_status: string;
  syllabus_topic_id: string | null;
  syllabus_subject_code: string | null;
  matched_topic_title: string | null;
  topic_mapping_status: string | null;
}

const CATEGORY_MAP: Record<string, AcademicDocumentType[]> = {
  textbooks: ['textbook'],
  reference_books: ['reference_book'],
  pharmacopoeias: ['pharmacopoeia'],
  practical_manuals: ['practical_manual', 'lab_manual'],
  research_papers: ['research_paper'],
  official_documents: ['official_syllabus', 'pharmacopoeia'],
  notes: ['academic_notes'],
};

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'into', 'that', 'this', 'which', 'their',
  'these', 'those', 'such', 'about', 'under', 'after', 'before', 'between',
  'within', 'during', 'study', 'introduction', 'basic', 'basics', 'general',
  'methods', 'principles', 'system', 'systems', 'various', 'pharmacy',
  'pharmaceutical', 'including', 'related', 'topic', 'unit', 'course', 'using',
  'used', 'based', 'role', 'effect', 'effects', 'properties', 'functions', 'explain',
  'describe', 'what', 'how',
]);

const PHARMACY_SYNONYM_GROUPS: string[][] = [
  ['posology', 'dose calculation', 'pediatric dose', 'youngs rule', 'clarks rule', 'dillings rule'],
  ['isotonic', 'isotonicity', 'tonicity', 'freezing point depression', 'sodium chloride equivalent'],
  ['alligation', 'percentage strength', 'dilution', 'proof spirit'],
  ['buffer', 'henderson hasselbalch', 'buffer capacity', 'pka', 'conjugate base', 'weak acid'],
  ['limit test', 'impurity', 'nessler cylinder', 'opalescence', 'turbidity', 'gutzeit apparatus', 'gutzeit'],
  ['chloride', 'silver nitrate', 'agcl', 'nitric acid'],
  ['sulphate', 'sulfate', 'barium chloride', 'baso4'],
  ['arsenic', 'arsine', 'ash3', 'mercuric chloride paper', 'stannous chloride', 'gutzeit'],
  ['iron', 'thioglycolic acid', 'ferrous', 'ferric', 'citric acid'],
  ['heavy metals', 'lead', 'hydrogen sulphide', 'h2s', 'thioacetamide'],
  ['antacid', 'acid neutralizing capacity', 'sodium bicarbonate', 'aluminium hydroxide'],
  ['haematinic', 'hematinic', 'ferrous sulphate', 'ferrous fumarate', 'hemoglobin', 'haemoglobin'],
  ['nephron', 'glomerulus', 'bowman', 'loop of henle', 'proximal convoluted tubule', 'renal', 'filtration'],
  ['homeostasis', 'negative feedback', 'positive feedback', 'baroreceptor', 'thermoregulation'],
  ['action potential', 'depolarization', 'repolarization', 'membrane potential', 'neuron'],
  ['erythropoiesis', 'erythrocyte', 'rbc', 'reticulocyte', 'hemoglobin'],
  ['cardiac cycle', 'systole', 'diastole', 'stroke volume', 'cardiac output', 'ecg'],
  ['stomatal index', 'stomata', 'epidermal cells', 'vein islet', 'palisade ratio', 'lycopodium'],
  ['alkaloid', 'dragendorff', 'mayer', 'wagner', 'hager'],
  ['glycoside', 'aglycone', 'glycone', 'keller kiliani', 'borntrager'],
  ['tannin', 'polyphenol', 'goldbeater', 'ferric chloride', 'astringent'],
  ['esophagus', 'oesophagus', 'stomach', 'duodenum', 'ileum', 'jejunum', 'colon', 'liver', 'pancreas', 'gallbladder'],
  ['histology', 'epithelium', 'mucosa', 'submucosa', 'muscularis', 'serosa', 'villi', 'acini'],
  ['pharmacopoeia', 'indian pharmacopoeia', 'british pharmacopoeia', 'usp', 'monograph'],
];

function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9./+\-\s]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function expandAcademicSearchTerms(rawQuery: string, extraKeywords: string[] = []): string[] {
  const combined = `${rawQuery} ${extraKeywords.join(' ')}`.trim();
  const tokens = normalizeText(combined)
    .replace(/[/+\-.]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !STOP_WORDS.has(t));

  const expanded = new Set<string>(tokens);
  const cleanPhrase = normalizeText(rawQuery);
  if (cleanPhrase.length >= 4 && cleanPhrase.length <= 70) {
    expanded.add(cleanPhrase);
  }

  for (const group of PHARMACY_SYNONYM_GROUPS) {
    const matchesGroup = group.some(
      (term) => cleanPhrase.includes(term) || tokens.some((tok) => term.includes(tok) && tok.length >= 4)
    );
    if (matchesGroup) {
      for (const term of group) {
        expanded.add(term);
      }
    }
  }

  return Array.from(expanded).slice(0, 18);
}

function buildSnippet(content: string, terms: string[]): string {
  const normalized = content.replace(/\s+/g, ' ').trim();
  if (normalized.length <= 360) return normalized;

  const lower = normalized.toLowerCase();
  let bestIdx = -1;
  for (const term of terms) {
    const idx = lower.indexOf(term.toLowerCase());
    if (idx >= 0 && (bestIdx < 0 || idx < bestIdx)) {
      bestIdx = idx;
    }
  }

  if (bestIdx < 0) {
    return `${normalized.slice(0, 355)}…`;
  }

  const start = Math.max(0, bestIdx - 90);
  const end = Math.min(normalized.length, start + 360);
  const prefix = start > 0 ? '…' : '';
  const suffix = end < normalized.length ? '…' : '';
  return `${prefix}${normalized.slice(start, end).trim()}${suffix}`;
}

function computeSourceQualityScore(row: RawCandidateRow): number {
  let score = 0;

  if (row.document_verification_status === 'verified') score += 24;
  else if (row.document_verification_status === 'pending_review') score += 9;
  else if (row.document_verification_status === 'rejected') score -= 40;

  switch (row.source_type) {
    case 'pharmacopoeia_official':
      score += 20;
      break;
    case 'syllabus_official':
      score += 18;
      break;
    case 'institutional_curated':
      score += 15;
      break;
    case 'open_access':
      score += 11;
      break;
    default:
      score += 6;
  }

  switch (row.document_type) {
    case 'pharmacopoeia':
      score += 16;
      break;
    case 'textbook':
      score += 14;
      break;
    case 'reference_book':
      score += 12;
      break;
    case 'practical_manual':
    case 'lab_manual':
      score += 11;
      break;
    case 'research_paper':
      score += 9;
      break;
    default:
      score += 7;
  }

  if (row.authors && row.authors.trim().length > 0) score += 3;
  if (row.edition && row.edition.trim().length > 0) score += 3;
  if (row.section_verification_status === 'verified') score += 6;

  return Math.max(0, score);
}

function scoreCandidateRelevance(
  row: RawCandidateRow,
  rawQuery: string,
  searchTerms: string[],
  filters: KnowledgeSearchFilters
): { relevanceScore: number; matchReasons: string[] } {
  const reasons: string[] = [];
  let score = 0;

  const textLower = row.content_text.toLowerCase();
  const headingLower = (row.section_heading ?? '').toLowerCase();
  const chapterLower = (row.chapter_title ?? '').toLowerCase();
  const titleLower = row.document_title.toLowerCase();
  const phrase = rawQuery.trim().toLowerCase();

  if (phrase.length >= 3 && textLower.includes(phrase)) {
    score += 48;
    reasons.push('exact_phrase_match');
  }
  if (phrase.length >= 3 && (headingLower.includes(phrase) || chapterLower.includes(phrase))) {
    score += 26;
    reasons.push('heading_or_chapter_match');
  }
  if (phrase.length >= 3 && titleLower.includes(phrase)) {
    score += 14;
  }

  // Contextual multi-term density
  const tokenPool = searchTerms.filter((t) => t.length >= 3);
  let matchedTerms = 0;
  for (const term of tokenPool) {
    const lower = term.toLowerCase();
    if (textLower.includes(lower) || headingLower.includes(lower) || chapterLower.includes(lower)) {
      matchedTerms += 1;
    }
  }
  if (tokenPool.length > 0 && matchedTerms > 0) {
    const ratio = matchedTerms / Math.min(tokenPool.length, 6);
    score += Math.round(Math.min(1, ratio) * 34);
    reasons.push(`matched_${matchedTerms}_terms`);
  }

  if (row.section_type === 'heading') {
    score += 10;
  } else if (row.section_type === 'table') {
    score += 14;
    reasons.push('structured_table');
  }

  if (filters.topicId && row.syllabus_topic_id === filters.topicId) {
    score += 24;
    reasons.push(row.topic_mapping_status === 'verified' ? 'verified_syllabus_link' : 'syllabus_topic_link');
  }

  if (
    filters.subjectCode &&
    (row.subject_code?.toUpperCase() === filters.subjectCode.toUpperCase() ||
      row.syllabus_subject_code?.toUpperCase() === filters.subjectCode.toUpperCase())
  ) {
    score += 14;
    reasons.push('subject_code_match');
  }

  if (filters.course && filters.course.toLowerCase().includes('b.pharm')) {
    if (row.subject_code?.toUpperCase().startsWith('BP') || row.syllabus_subject_code?.toUpperCase().startsWith('BP')) {
      score += 6;
    }
  }

  // Slight preference for informative paragraphs over tiny 2-word headers when no heading match
  if (row.content_text.length >= 120) {
    score += 8;
  }

  return { relevanceScore: score, matchReasons: reasons };
}

function buildAccessFilterClause(
  viewerUid: string | null,
  isAdminOrReviewer: boolean,
  params: unknown[],
  alias = 'd'
): string | null {
  if (!viewerUid) {
    return `${alias}.access_level IN ('public', 'shared_curated')`;
  }
  if (!isAdminOrReviewer) {
    params.push(viewerUid);
    return `(${alias}.owner_uid = ? OR ${alias}.access_level IN ('public', 'shared_curated', 'authenticated'))`;
  }
  return null;
}

export async function listKnowledgeFilterOptions(
  db: D1Database,
  viewerUid: string | null,
  isAdminOrReviewer: boolean
): Promise<{
  documents: KnowledgeFilterDocumentFacet[];
  chapters: KnowledgeFilterChapterFacet[];
}> {
  const docConditions: string[] = [];
  const docParams: unknown[] = [];
  const accessClause = buildAccessFilterClause(viewerUid, isAdminOrReviewer, docParams, 'd');
  if (accessClause) docConditions.push(accessClause);

  const docWhere = docConditions.length > 0 ? `WHERE ${docConditions.join(' AND ')}` : '';
  const documents = await queryAll<KnowledgeFilterDocumentFacet>(
    db,
    `SELECT d.id, d.title, d.authors, d.edition, d.document_type, d.department, d.subject_code,
            d.verification_status, d.access_level, d.page_count, d.searchable_pages_count, d.is_scanned_pdf
     FROM academic_documents d
     ${docWhere}
     ORDER BY d.verification_status = 'verified' DESC, d.updated_at DESC
     LIMIT 120`,
    docParams
  );

  if (documents.length === 0) {
    return { documents: [], chapters: [] };
  }

  const chConditions: string[] = [];
  const chParams: unknown[] = [];
  const chAccessClause = buildAccessFilterClause(viewerUid, isAdminOrReviewer, chParams, 'd');
  if (chAccessClause) chConditions.push(chAccessClause);
  const chWhere = chConditions.length > 0 ? `WHERE ${chConditions.join(' AND ')}` : '';

  const chapters = await queryAll<KnowledgeFilterChapterFacet>(
    db,
    `SELECT c.id, c.document_id, c.chapter_number, c.title, c.level, c.start_page, c.end_page
     FROM document_chapters c
     INNER JOIN academic_documents d ON d.id = c.document_id
     ${chWhere}
     ORDER BY c.document_id ASC, c.sort_order ASC, c.start_page ASC
     LIMIT 400`,
    chParams
  );

  return { documents, chapters };
}

export async function retrieveGroundedPassages(
  db: D1Database,
  filters: KnowledgeSearchFilters,
  extraKeywords: string[] = []
): Promise<KnowledgeRetrievalResult> {
  const queryUsed = (filters.query ?? '').trim();
  const expandedTerms = queryUsed || extraKeywords.length > 0
    ? expandAcademicSearchTerms(queryUsed, extraKeywords)
    : [];

  const conditions: string[] = [];
  const params: unknown[] = [];

  const accessClause = buildAccessFilterClause(filters.viewerUid, filters.isAdminOrReviewer, params, 'd');
  if (accessClause) conditions.push(accessClause);

  if (filters.category && filters.category !== 'all' && CATEGORY_MAP[filters.category]) {
    const types = CATEGORY_MAP[filters.category];
    const placeholders = types.map(() => '?').join(', ');
    conditions.push(`d.document_type IN (${placeholders})`);
    params.push(...types);
  }

  if (filters.documentType && filters.documentType !== 'all') {
    conditions.push('d.document_type = ?');
    params.push(filters.documentType);
  }

  if (filters.department && filters.department !== 'all') {
    conditions.push('d.department = ?');
    params.push(filters.department);
  }

  if (filters.subjectCode && filters.subjectCode !== 'all') {
    conditions.push('(UPPER(COALESCE(d.subject_code, \'\')) = UPPER(?) OR UPPER(COALESCE(tm.syllabus_subject_code, \'\')) = UPPER(?))');
    params.push(filters.subjectCode, filters.subjectCode);
  }

  if (filters.course && filters.course.trim().toLowerCase() === 'b.pharm') {
    conditions.push(
      "(d.subject_code IS NULL OR UPPER(d.subject_code) LIKE 'BP%' OR UPPER(COALESCE(tm.syllabus_subject_code, '')) LIKE 'BP%')"
    );
  }

  if (filters.documentId) {
    conditions.push('d.id = ?');
    params.push(filters.documentId);
  } else if (filters.documentIds && filters.documentIds.length > 0) {
    const limitedIds = filters.documentIds.slice(0, 12);
    const placeholders = limitedIds.map(() => '?').join(', ');
    conditions.push(`d.id IN (${placeholders})`);
    params.push(...limitedIds);
  }

  if (filters.chapterId) {
    conditions.push('s.chapter_id = ?');
    params.push(filters.chapterId);
  }

  if (filters.verifiedOnly) {
    conditions.push("d.verification_status = 'verified'");
  }

  // Contextual term + topic matching
  const matchOrClauses: string[] = [];
  if (filters.topicId) {
    matchOrClauses.push('tm.syllabus_topic_id = ?');
    params.push(filters.topicId);
  }

  const sqlSearchTerms = expandedTerms.slice(0, 8);
  for (const term of sqlSearchTerms) {
    const like = `%${term.toLowerCase()}%`;
    matchOrClauses.push(
      "(LOWER(s.content_text) LIKE ? OR LOWER(COALESCE(s.heading, '')) LIKE ? OR LOWER(COALESCE(c.title, '')) LIKE ? OR LOWER(d.title) LIKE ?)"
    );
    params.push(like, like, like, like);
  }

  if (matchOrClauses.length > 0) {
    conditions.push(`(${matchOrClauses.join(' OR ')})`);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const candidateLimit = Math.min(260, Math.max(80, (filters.limit + filters.offset) * 4));
  params.push(candidateLimit);

  const rows = await queryAll<RawCandidateRow>(
    db,
    `SELECT
       d.id AS document_id,
       d.title AS document_title,
       d.authors,
       d.edition,
       d.publisher,
       d.publication_year,
       d.document_type,
       d.source_type,
       d.access_level,
       d.verification_status AS document_verification_status,
       d.subject_code,
       d.department,
       d.page_count,
       d.searchable_pages_count,
       d.is_scanned_pdf,
       s.chapter_id,
       c.chapter_number,
       c.title AS chapter_title,
       c.start_page AS chapter_start_page,
       s.id AS section_id,
       s.section_type,
       s.heading AS section_heading,
       s.page_number,
       s.content_text,
       s.structured_json,
       s.content_origin,
       s.verification_status AS section_verification_status,
       tm.syllabus_topic_id,
       tm.syllabus_subject_code,
       tm.topic_title AS matched_topic_title,
       tm.verification_status AS topic_mapping_status
     FROM document_sections s
     INNER JOIN academic_documents d ON d.id = s.document_id
     LEFT JOIN document_chapters c ON c.id = s.chapter_id
     LEFT JOIN document_topic_mappings tm
       ON tm.document_id = d.id AND (tm.section_id = s.id OR tm.page_number = s.page_number)
     ${where}
     GROUP BY s.id
     LIMIT ?`,
    params
  );

  // Also check accessible scanned-only documents matching subject/filter so we can report honest OCR limitations
  const scanConds: string[] = ['d.is_scanned_pdf = 1'];
  const scanParams: unknown[] = [];
  const scanAccess = buildAccessFilterClause(filters.viewerUid, filters.isAdminOrReviewer, scanParams, 'd');
  if (scanAccess) scanConds.push(scanAccess);
  if (filters.subjectCode && filters.subjectCode !== 'all') {
    scanConds.push('UPPER(COALESCE(d.subject_code, \'\')) = UPPER(?)');
    scanParams.push(filters.subjectCode);
  }
  if (filters.documentId) {
    scanConds.push('d.id = ?');
    scanParams.push(filters.documentId);
  }
  const scannedDocs = await queryAll<{ id: string; title: string; page_count: number }>(
    db,
    `SELECT d.id, d.title, d.page_count
     FROM academic_documents d
     WHERE ${scanConds.join(' AND ')}
     LIMIT 12`,
    scanParams
  );

  const scored: RetrievedPassageAttribution[] = rows.map((row) => {
    const qualityScore = computeSourceQualityScore(row);
    const { relevanceScore, matchReasons } = scoreCandidateRelevance(
      row,
      queryUsed,
      expandedTerms,
      filters
    );
    const combinedScore = relevanceScore + qualityScore;

    return {
      passageId: row.section_id,
      sourceDocumentId: row.document_id,
      documentTitle: row.document_title,
      authors: row.authors,
      edition: row.edition,
      publisher: row.publisher,
      publicationYear: row.publication_year,
      documentType: row.document_type,
      sourceType: row.source_type,
      accessLevel: row.access_level,
      verificationStatus: row.document_verification_status,
      subjectCode: row.subject_code,
      department: row.department,
      chapterId: row.chapter_id,
      chapterNumber: row.chapter_number,
      chapterTitle: row.chapter_title,
      sectionId: row.section_id,
      sectionType: row.section_type,
      sectionHeading: row.section_heading,
      pageNumber: row.page_number,
      snippet: buildSnippet(row.content_text, expandedTerms),
      fullExcerpt: row.content_text.slice(0, 1200),
      structuredJson: row.structured_json,
      contentOrigin: row.content_origin,
      sectionVerificationStatus: row.section_verification_status,
      syllabusTopicId: row.syllabus_topic_id,
      syllabusSubjectCode: row.syllabus_subject_code,
      matchedTopicTitle: row.matched_topic_title,
      pdfPagePath: `/api/v1/documents/${row.document_id}/file#page=${row.page_number}`,
      relevanceScore,
      qualityScore,
      combinedScore,
      matchReasons,
    };
  });

  scored.sort(
    (a, b) =>
      b.combinedScore - a.combinedScore ||
      b.relevanceScore - a.relevanceScore ||
      a.pageNumber - b.pageNumber
  );

  const bookMap = new Map<string, MatchedReferenceBookSummary>();
  for (const hit of scored) {
    let summary = bookMap.get(hit.sourceDocumentId);
    if (!summary) {
      const rawRow = rows.find((r) => r.document_id === hit.sourceDocumentId);
      summary = {
        documentId: hit.sourceDocumentId,
        title: hit.documentTitle,
        authors: hit.authors,
        edition: hit.edition,
        documentType: hit.documentType,
        sourceType: hit.sourceType,
        verificationStatus: hit.verificationStatus,
        subjectCode: hit.subjectCode,
        department: hit.department,
        pageCount: rawRow?.page_count ?? hit.pageNumber,
        searchablePagesCount: rawRow?.searchable_pages_count ?? 1,
        isScannedPdf: rawRow?.is_scanned_pdf === 1,
        matchedPassagesCount: 0,
        matchedPages: [],
        matchedChapters: [],
        topScore: hit.combinedScore,
        qualityScore: hit.qualityScore,
      };
      bookMap.set(hit.sourceDocumentId, summary);
    }
    summary.matchedPassagesCount += 1;
    if (hit.combinedScore > summary.topScore) summary.topScore = hit.combinedScore;
    if (!summary.matchedPages.includes(hit.pageNumber)) {
      summary.matchedPages.push(hit.pageNumber);
    }
    if (
      hit.chapterTitle &&
      !summary.matchedChapters.some((ch) => ch.chapterId === hit.chapterId && ch.title === hit.chapterTitle)
    ) {
      summary.matchedChapters.push({
        chapterId: hit.chapterId,
        chapterNumber: hit.chapterNumber,
        title: hit.chapterTitle,
        startPage: hit.pageNumber,
      });
    }
  }

  for (const summary of bookMap.values()) {
    summary.matchedPages.sort((a, b) => a - b);
  }

  const matchedBooks = Array.from(bookMap.values()).sort((a, b) => b.topScore - a.topScore);
  const slicedPassages = scored.slice(filters.offset, filters.offset + filters.limit);

  const scannedDocumentsNotice = scannedDocs.map(
    (sd) =>
      `"${sd.title}" (${sd.page_count} page(s)) is a scanned image PDF without embedded text and cannot supply text-search passages.`
  );

  const limitations: string[] = [...scannedDocumentsNotice];
  if (scored.length === 0) {
    limitations.push(
      'No indexed passages matched this query in accessible uploaded textbooks or reference documents.'
    );
  }

  return {
    queryUsed,
    expandedTerms,
    totalMatchedPassages: scored.length,
    passages: slicedPassages,
    matchedBooks,
    scannedDocumentsNotice,
    limitations,
  };
}
