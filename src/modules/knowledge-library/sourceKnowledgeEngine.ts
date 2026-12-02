import { pharmalabApi } from '../../services/api';
import type {
  AcademicDocumentCategoryTab,
  AcademicDocumentType,
  GroundedExplanationBundleDto,
  GroundedExplanationStatementDto,
  KnowledgeRetrievalResultDto,
  MultiSourceBookComparisonEntryDto,
  MultiSourceComparisonDto,
  RetrievedPassageDto,
} from '../../services/api/types';
import { PRACTICAL_CATALOG_ENTRIES } from '../coverage-analyzer/practicalCatalog';
import type { PracticalCatalogEntry } from '../coverage-analyzer/practicalTypes';
import {
  assessBooksReadiness,
  detectChapterOrHeading,
  expandScientificQueryTerms,
  searchTextbooksForQuery,
  type PreloadedLibraryData,
} from '../enrichment-workspace/textbookSearchEngine';
import { ALL_HISTOLOGY_SPECIMENS } from '../histology/expandedHistologyCatalog';
import type { DigestiveHistologySpecimen } from '../histology/types';
import { getAllStudentNotebooks } from '../practical-studio/practicalDb';
import type { StudentPracticalNotebook } from '../practical-studio/types';
import type { SyllabusSubjectNode, SyllabusTopicNode } from '../study-mode/types';
import { getAllVisuals } from '../visual-library/visualDb';
import type { VisualMediaItem } from '../visual-library/types';
import { getAllBooks, getBookPages } from './libraryDb';
import type { BookPageText, DocumentCategory, LibraryBookMeta } from './types';

export interface UnifiedPassageItem extends RetrievedPassageDto {
  storageOrigin: 'cloud_r2' | 'local_indexeddb';
  localBookId?: string;
}

export interface UnifiedSearchFiltersInput {
  query?: string;
  course?: string;
  subjectCode?: string;
  department?: string;
  category?: AcademicDocumentCategoryTab;
  documentId?: string;
  chapterId?: string;
  chapterTitleFilter?: string;
  topicId?: string;
  verifiedOnly?: boolean;
  limit?: number;
}

export interface UnifiedSearchBundle {
  passages: UnifiedPassageItem[];
  matchedBooks: Array<{
    documentId: string;
    title: string;
    authors: string | null;
    edition: string | null;
    documentType: AcademicDocumentType;
    verificationStatus: string;
    storageOrigin: 'cloud_r2' | 'local_indexeddb';
    matchedPassagesCount: number;
    matchedPages: number[];
    matchedChapters: string[];
  }>;
  cloudError: string | null;
  limitations: string[];
  localBooksCount: number;
}

export interface PracticalTopicConnectionBundle {
  experiments: PracticalCatalogEntry[];
  histologySlides: DigestiveHistologySpecimen[];
  apparatusVisuals: VisualMediaItem[];
  observationRecords: Array<{
    experimentId: string;
    experimentTitle: string;
    subjectCode: string;
    rowsCount: number;
    completionStatus: StudentPracticalNotebook['completionStatus'];
    lastSavedAt: number;
  }>;
  practicalManuals: Array<{
    documentId: string;
    title: string;
    authors: string | null;
    edition: string | null;
    storageOrigin: 'cloud_r2' | 'local_indexeddb';
    pageNumber: number | null;
    chapterTitle: string | null;
  }>;
}

export interface TopicSourceKnowledgeBundle {
  passages: UnifiedPassageItem[];
  matchedBooks: UnifiedSearchBundle['matchedBooks'];
  explanationBundle: GroundedExplanationBundleDto;
  multiSourceComparison: MultiSourceComparisonDto;
  practicalConnections: PracticalTopicConnectionBundle;
  cloudStatus: 'connected' | 'unconfigured' | 'fallback_offline';
  cloudError: string | null;
}

const LOCAL_CAT_FOR_TAB: Record<AcademicDocumentCategoryTab, DocumentCategory[] | null> = {
  all: null,
  textbooks: ['textbook'],
  reference_books: ['textbook', 'notes'],
  pharmacopoeias: ['manual', 'textbook'],
  practical_manuals: ['manual'],
  research_papers: ['research'],
  official_documents: ['notes', 'manual'],
};

function mapLocalCategoryToDocType(cat: DocumentCategory): AcademicDocumentType {
  if (cat === 'manual') return 'practical_manual';
  if (cat === 'research') return 'research_paper';
  if (cat === 'notes') return 'academic_notes';
  return 'textbook';
}

function splitCleanSentences(text: string): string[] {
  return text
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+(?=[A-Z0-9])/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 24 && s.length <= 520);
}

function deduplicateStatements(
  items: GroundedExplanationStatementDto[],
  limit = 6
): GroundedExplanationStatementDto[] {
  const seen = new Set<string>();
  const out: GroundedExplanationStatementDto[] = [];
  for (const item of items) {
    const key = item.text.toLowerCase().slice(0, 90);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
    if (out.length >= limit) break;
  }
  return out;
}

function buildLocalGroundedExplanation(
  topicTitle: string,
  passages: UnifiedPassageItem[],
  limitations: string[],
  externalAiAvailable: boolean,
  externalAiError: string | null
): GroundedExplanationBundleDto {
  const distinctSources = new Set(passages.map((p) => p.sourceDocumentId));
  const totalChars = passages.reduce((sum, p) => sum + p.fullExcerpt.length, 0);

  if (passages.length === 0 || totalChars < 60) {
    return {
      topicTitle,
      groundingStatus: 'insufficient_sources',
      synthesisMode: 'insufficient_sources',
      externalAiAvailable,
      externalAiError,
      sourcesUsedCount: distinctSources.size,
      passagesAnalyzedCount: passages.length,
      simplified: [],
      detailed: [],
      definitions: [],
      mechanisms: [],
      classifications: [],
      importantExamConcepts: [],
      structuredTables: [],
      limitations: [
        ...limitations,
        `Insufficient indexed source material for "${topicTitle}". Upload or index textbooks, pharmacopoeias, or practical manuals in Knowledge Library to generate source-backed explanations.`,
      ],
    };
  }

  const simplified: GroundedExplanationStatementDto[] = [];
  const detailed: GroundedExplanationStatementDto[] = [];
  const definitions: GroundedExplanationStatementDto[] = [];
  const mechanisms: GroundedExplanationStatementDto[] = [];
  const classifications: GroundedExplanationStatementDto[] = [];
  const importantExamConcepts: GroundedExplanationStatementDto[] = [];
  const structuredTables: GroundedExplanationBundleDto['structuredTables'] = [];

  for (const p of passages.slice(0, 14)) {
    const cit = {
      sourceDocumentId: p.sourceDocumentId,
      documentTitle: p.documentTitle,
      authors: p.authors,
      edition: p.edition,
      chapterTitle: p.chapterTitle,
      pageNumber: p.pageNumber,
      sectionId: p.sectionId,
    };

    if (p.sectionType === 'table' && p.structuredJson) {
      try {
        const parsed = JSON.parse(p.structuredJson) as { headers?: string[]; rows?: string[][] };
        if (Array.isArray(parsed.headers) && Array.isArray(parsed.rows)) {
          structuredTables.push({
            documentId: p.sourceDocumentId,
            documentTitle: p.documentTitle,
            edition: p.edition,
            chapterTitle: p.chapterTitle,
            pageNumber: p.pageNumber,
            caption: p.sectionHeading,
            headers: parsed.headers,
            rows: parsed.rows.slice(0, 10),
          });
        }
      } catch {
        // ignore invalid table JSON
      }
      continue;
    }

    detailed.push({ text: p.fullExcerpt.trim(), citations: [cit] });

    const sentences = splitCleanSentences(p.fullExcerpt);
    if (sentences.length > 0 && simplified.length < 5) {
      simplified.push({ text: sentences[0], citations: [cit] });
    }

    for (const s of sentences) {
      const lower = s.toLowerCase();
      if (/\b(is defined as|defined as|refers to|is a process|consists of|is termed)\b/i.test(lower)) {
        definitions.push({ text: s, citations: [cit] });
      }
      if (
        /\b(mechanism|pathway|principle|reaction|reacts with|produces|liberates|filtration|reabsorption|secretion|transport|mediated by|leads to)\b/i.test(
          lower
        )
      ) {
        mechanisms.push({ text: s, citations: [cit] });
      }
      if (
        /\b(classified into|classification|types of|divided into|categories|classes include|major groups)\b/i.test(
          lower
        ) ||
        s.includes(':')
      ) {
        classifications.push({ text: s, citations: [cit] });
      }
      if (
        /\b(important|standard|limit|maximum|minimum|reagent|indicator|apparatus|nessler|gutzeit|precaution|pharmacopoeia|normal value|rule|formula|clinical)\b/i.test(
          lower
        ) ||
        /\d+\s*(?:ppm|mg|ml|g|%|mmhg|ph|µg|ug)/i.test(s)
      ) {
        importantExamConcepts.push({ text: s, citations: [cit] });
      }
    }
  }

  const finalSimplified = deduplicateStatements(simplified, 5);
  const finalDetailed = deduplicateStatements(detailed, 6);
  const finalDefinitions = deduplicateStatements(definitions, 5);
  const finalMechanisms = deduplicateStatements(mechanisms, 6);
  const finalClassifications = deduplicateStatements(classifications, 5);
  const finalExamConcepts = deduplicateStatements(importantExamConcepts, 6);

  const localLimitations = [...limitations];
  if (finalDefinitions.length === 0) {
    localLimitations.push('No formal definition sentence matched verbatim in retrieved passages.');
  }
  if (finalMechanisms.length === 0) {
    localLimitations.push('No mechanism/principle sentences matched verbatim in retrieved passages.');
  }
  if (distinctSources.size < 2) {
    localLimitations.push('Only one source document contributed passages; add a second reference book for multi-source comparison.');
  }

  return {
    topicTitle,
    groundingStatus: finalDetailed.length >= 2 ? 'grounded' : 'partial',
    synthesisMode: 'deterministic_extractive',
    externalAiAvailable,
    externalAiError,
    sourcesUsedCount: distinctSources.size,
    passagesAnalyzedCount: passages.length,
    simplified: finalSimplified,
    detailed: finalDetailed,
    definitions: finalDefinitions,
    mechanisms: finalMechanisms,
    classifications: finalClassifications,
    importantExamConcepts: finalExamConcepts,
    structuredTables: structuredTables.slice(0, 4),
    limitations: Array.from(new Set(localLimitations)),
  };
}

export function buildLocalMultiSourceComparison(
  topicTitle: string,
  passages: UnifiedPassageItem[]
): MultiSourceComparisonDto {
  const byDoc = new Map<string, UnifiedPassageItem[]>();
  for (const p of passages) {
    const arr = byDoc.get(p.sourceDocumentId) ?? [];
    arr.push(p);
    byDoc.set(p.sourceDocumentId, arr);
  }

  const sources: MultiSourceBookComparisonEntryDto[] = [];
  const termSets: Array<Set<string>> = [];
  const stop = new Set([
    'the', 'and', 'with', 'from', 'that', 'this', 'which', 'into', 'used', 'using',
    'between', 'their', 'under', 'about', 'also', 'when', 'where', 'than', 'then',
  ]);

  for (const [docId, list] of byDoc.entries()) {
    const first = list[0];
    const chaptersReferenced = Array.from(
      new Set(list.map((x) => x.chapterTitle).filter((x): x is string => Boolean(x)))
    );
    const pagesReferenced = Array.from(new Set(list.map((x) => x.pageNumber))).sort((a, b) => a - b);
    const combined = list.map((x) => x.fullExcerpt).join(' ');
    const nums = Array.from(
      new Set(
        (combined.match(/\b\d+(?:\.\d+)?\s*(?:ppm|mg|ml|g|kg|%|mmhg|min|hr|hours|°c|ph|µg|ug)\b/gi) || []).map((m) =>
          m.trim()
        )
      )
    );

    sources.push({
      documentId: docId,
      documentTitle: first.documentTitle,
      authors: first.authors,
      edition: first.edition,
      documentType: first.documentType,
      verificationStatus: first.verificationStatus,
      chaptersReferenced,
      pagesReferenced,
      keyExcerpts: list.slice(0, 3).map((x) => ({
        pageNumber: x.pageNumber,
        chapterTitle: x.chapterTitle,
        sectionHeading: x.sectionHeading,
        excerpt: x.fullExcerpt.slice(0, 400),
      })),
      numericThresholdsFound: nums,
    });

    const words = combined
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 5 && !stop.has(w));
    termSets.push(new Set(words));
  }

  if (sources.length < 2) {
    return {
      comparable: false,
      topicTitle,
      sourcesCount: sources.length,
      sources,
      sharedConcepts: [],
      differencesDetected: [],
      limitationNotice:
        sources.length === 0
          ? `No uploaded reference sources matched "${topicTitle}".`
          : `Only one reference source ("${sources[0].documentTitle}") matched "${topicTitle}". Upload or select at least two books to compare explanations.`,
    };
  }

  const sharedConcepts = Array.from(termSets[0])
    .filter((w) => termSets.slice(1).some((s) => s.has(w)))
    .slice(0, 12);

  const differencesDetected: MultiSourceComparisonDto['differencesDetected'] = [];
  const withNums = sources.filter((s) => s.numericThresholdsFound.length > 0);
  if (withNums.length >= 2) {
    const aNums = new Set(withNums[0].numericThresholdsFound.map((n) => n.toLowerCase()));
    if (withNums[1].numericThresholdsFound.some((n) => !aNums.has(n.toLowerCase()))) {
      differencesDetected.push({
        aspect: 'Quantitative Limits, Concentrations, or Standards',
        summary: 'Sources report distinct quantitative specifications; verify compendial monograph tolerances.',
        sourcePositions: withNums.slice(0, 3).map((s) => ({
          documentId: s.documentId,
          documentTitle: s.documentTitle,
          edition: s.edition,
          pageNumber: s.pagesReferenced[0] ?? 1,
          detail: s.numericThresholdsFound.slice(0, 5).join(', '),
        })),
      });
    }
  }

  const uniquePositions = sources.slice(0, 3).map((s, idx) => {
    const others = new Set<string>();
    termSets.forEach((set, oIdx) => {
      if (oIdx !== idx) set.forEach((w) => others.add(w));
    });
    const unique = Array.from(termSets[idx]).filter((w) => !others.has(w)).slice(0, 6);
    return {
      documentId: s.documentId,
      documentTitle: s.documentTitle,
      edition: s.edition,
      pageNumber: s.pagesReferenced[0] ?? 1,
      detail:
        unique.length > 0
          ? `Distinctive focus terms: ${unique.join(', ')}`
          : `Pages ${s.pagesReferenced.slice(0, 3).join(', ')}`,
    };
  });

  differencesDetected.push({
    aspect: 'Distinctive Scope & Terminology Across Books',
    summary: 'Each source emphasizes complementary pedagogical, chemical, or compendial details.',
    sourcePositions: uniquePositions,
  });

  return {
    comparable: true,
    topicTitle,
    sourcesCount: sources.length,
    sources,
    sharedConcepts,
    differencesDetected,
    limitationNotice: null,
  };
}

async function searchLocalIndexedBooks(
  filters: UnifiedSearchFiltersInput,
  extraKeywords: string[] = []
): Promise<{ passages: UnifiedPassageItem[]; limitations: string[]; localBooksCount: number }> {
  const allBooks = await getAllBooks().catch(() => [] as LibraryBookMeta[]);
  if (allBooks.length === 0) {
    return { passages: [], limitations: [], localBooksCount: 0 };
  }

  const catWhitelist = filters.category ? LOCAL_CAT_FOR_TAB[filters.category] : null;
  const eligibleBooks = allBooks.filter((b) => {
    if (filters.documentId && b.id !== filters.documentId) return false;
    if (catWhitelist && !catWhitelist.includes(b.category)) return false;
    if (filters.department && filters.department !== 'all' && b.department && b.department !== 'all') {
      if (b.department !== filters.department) return false;
    }
    return true;
  });

  if (eligibleBooks.length === 0) {
    return { passages: [], limitations: [], localBooksCount: allBooks.length };
  }

  const pagesByBookId: Record<string, BookPageText[]> = {};
  await Promise.all(
    eligibleBooks.map(async (b) => {
      pagesByBookId[b.id] = await getBookPages(b.id).catch(() => []);
    })
  );

  const preloaded: PreloadedLibraryData = {
    books: eligibleBooks,
    pagesByBookId,
  };

  const readiness = assessBooksReadiness(eligibleBooks);
  const queryText = (filters.query || '').trim();
  const terms = expandScientificQueryTerms(queryText, extraKeywords);
  const effectiveTerms = terms.length > 0 ? terms : extraKeywords.filter((k) => k.length >= 3);

  if (effectiveTerms.length === 0 && !filters.chapterTitleFilter) {
    // Browse mode when a specific book or category is selected without query text
    const browsePassages: UnifiedPassageItem[] = [];
    for (const book of eligibleBooks.slice(0, 6)) {
      const bookPages = pagesByBookId[book.id] || [];
      for (const page of bookPages.slice(0, 6)) {
        if (!page.text.trim()) continue;
        const chapterTitle = detectChapterOrHeading(page.text, page.text.length, []) ?? null;
        if (
          filters.chapterTitleFilter &&
          (!chapterTitle || !chapterTitle.toLowerCase().includes(filters.chapterTitleFilter.toLowerCase()))
        ) {
          continue;
        }
        browsePassages.push({
          passageId: `local_${book.id}_p${page.pageNumber}`,
          sourceDocumentId: book.id,
          documentTitle: book.title,
          authors: book.authors ?? null,
          edition: book.edition ?? null,
          publisher: book.publisher ?? null,
          publicationYear: null,
          documentType: mapLocalCategoryToDocType(book.category),
          sourceType: 'user_uploaded',
          accessLevel: 'private',
          verificationStatus: 'draft',
          subjectCode: filters.subjectCode || null,
          department: book.department || 'general',
          chapterId: null,
          chapterNumber: null,
          chapterTitle,
          sectionId: `local_sec_${book.id}_p${page.pageNumber}`,
          sectionType: 'paragraph',
          sectionHeading: chapterTitle,
          pageNumber: page.pageNumber,
          snippet: page.text.replace(/\s+/g, ' ').trim().slice(0, 340),
          fullExcerpt: page.text.replace(/\s+/g, ' ').trim().slice(0, 1000),
          structuredJson: null,
          contentOrigin: 'extracted_pdf_text',
          sectionVerificationStatus: 'unverified',
          syllabusTopicId: filters.topicId ?? null,
          syllabusSubjectCode: filters.subjectCode ?? null,
          matchedTopicTitle: null,
          pdfPagePath: `local://book/${book.id}#page=${page.pageNumber}`,
          relevanceScore: 50,
          qualityScore: 18,
          combinedScore: 68,
          matchReasons: ['local_library_page'],
          storageOrigin: 'local_indexeddb',
          localBookId: book.id,
        });
      }
    }
    return {
      passages: browsePassages.slice(0, filters.limit ?? 24),
      limitations: readiness.limitationNotices,
      localBooksCount: allBooks.length,
    };
  }

  const retrievalBundle = await searchTextbooksForQuery({
    query: queryText || effectiveTerms.join(' '),
    extraKeywords: effectiveTerms,
    preferredDepartment:
      filters.department && filters.department !== 'all'
        ? (filters.department as LibraryBookMeta['department'])
        : undefined,
    maxTotalHits: filters.limit ?? 24,
    preloaded,
  });
  const hits = retrievalBundle.hits;

  const passages: UnifiedPassageItem[] = hits
    .filter((h) => {
      if (filters.chapterTitleFilter) {
        return Boolean(
          h.chapterHeading &&
            h.chapterHeading.toLowerCase().includes(filters.chapterTitleFilter.toLowerCase())
        );
      }
      return true;
    })
    .map((h) => {
      const bookMeta = eligibleBooks.find((b) => b.id === h.bookId);
      const qualityScore = Math.round(h.qualityBreakdown.conceptualMatchScore * 0.6);
      const relevanceScore = Math.round(h.relevanceScore);
      return {
        passageId: h.id,
        sourceDocumentId: h.bookId,
        documentTitle: h.bookTitle,
        authors: h.authors ?? bookMeta?.authors ?? null,
        edition: h.edition ?? bookMeta?.edition ?? null,
        publisher: bookMeta?.publisher ?? null,
        publicationYear: null,
        documentType: bookMeta ? mapLocalCategoryToDocType(bookMeta.category) : 'textbook',
        sourceType: 'user_uploaded',
        accessLevel: 'private',
        verificationStatus: 'draft',
        subjectCode: filters.subjectCode ?? null,
        department: bookMeta?.department || 'general',
        chapterId: null,
        chapterNumber: null,
        chapterTitle: h.chapterHeading ?? null,
        sectionId: h.id,
        sectionType: 'paragraph',
        sectionHeading: h.chapterHeading ?? null,
        pageNumber: h.pageNumber,
        snippet: `${h.contextBefore}${h.passageExcerpt}${h.contextAfter}`.slice(0, 380),
        fullExcerpt: `${h.contextBefore}${h.passageExcerpt}${h.contextAfter}`.slice(0, 1100),
        structuredJson: null,
        contentOrigin: h.extractionQuality === 'ocr_text' ? 'extracted_pdf_text' : 'extracted_pdf_text',
        sectionVerificationStatus: 'unverified',
        syllabusTopicId: filters.topicId ?? null,
        syllabusSubjectCode: filters.subjectCode ?? null,
        matchedTopicTitle: null,
        pdfPagePath: `local://book/${h.bookId}#page=${h.pageNumber}`,
        relevanceScore,
        qualityScore,
        combinedScore: relevanceScore + qualityScore,
        matchReasons: h.matchedTerms.map((t) => `term:${t}`),
        storageOrigin: 'local_indexeddb',
        localBookId: h.bookId,
      };
    });

  return {
    passages,
    limitations: readiness.limitationNotices,
    localBooksCount: allBooks.length,
  };
}

function summarizeMatchedBooks(passages: UnifiedPassageItem[]): UnifiedSearchBundle['matchedBooks'] {
  const map = new Map<string, UnifiedSearchBundle['matchedBooks'][number]>();
  for (const p of passages) {
    let row = map.get(p.sourceDocumentId);
    if (!row) {
      row = {
        documentId: p.sourceDocumentId,
        title: p.documentTitle,
        authors: p.authors,
        edition: p.edition,
        documentType: p.documentType,
        verificationStatus: p.verificationStatus,
        storageOrigin: p.storageOrigin,
        matchedPassagesCount: 0,
        matchedPages: [],
        matchedChapters: [],
      };
      map.set(p.sourceDocumentId, row);
    }
    row.matchedPassagesCount += 1;
    if (!row.matchedPages.includes(p.pageNumber)) row.matchedPages.push(p.pageNumber);
    if (p.chapterTitle && !row.matchedChapters.includes(p.chapterTitle)) {
      row.matchedChapters.push(p.chapterTitle);
    }
  }
  for (const b of map.values()) {
    b.matchedPages.sort((a, z) => a - z);
  }
  return Array.from(map.values());
}

export async function searchUnifiedAcademicKnowledge(
  filters: UnifiedSearchFiltersInput
): Promise<UnifiedSearchBundle> {
  let cloudPassages: UnifiedPassageItem[] = [];
  let cloudError: string | null = null;
  const cloudLimitations: string[] = [];

  if (pharmalabApi.isConfigured()) {
    try {
      const res: KnowledgeRetrievalResultDto = await pharmalabApi.searchKnowledge({
        q: filters.query,
        course: filters.course,
        subjectCode: filters.subjectCode && filters.subjectCode !== 'all' ? filters.subjectCode : undefined,
        department: filters.department && filters.department !== 'all' ? filters.department : undefined,
        category: filters.category && filters.category !== 'all' ? filters.category : undefined,
        documentId:
          filters.documentId && !filters.documentId.startsWith('book_')
            ? filters.documentId
            : undefined,
        chapterId: filters.chapterId || undefined,
        topicId: filters.topicId || undefined,
        verifiedOnly: filters.verifiedOnly,
        limit: filters.limit ?? 30,
      });

      cloudPassages = res.passages.map((p) => ({
        ...p,
        storageOrigin: 'cloud_r2',
      }));
      cloudLimitations.push(...res.limitations);
    } catch (err) {
      cloudError =
        err instanceof Error ? err.message : 'Unable to reach Cloud Knowledge Retrieval API.';
    }
  }

  const skipLocalBecauseCloudDocFilter =
    Boolean(filters.documentId) && filters.documentId!.startsWith('doc_');

  const localRes = skipLocalBecauseCloudDocFilter
    ? { passages: [], limitations: [], localBooksCount: 0 }
    : await searchLocalIndexedBooks(filters);

  const merged = [...cloudPassages, ...localRes.passages].sort(
    (a, b) => b.combinedScore - a.combinedScore || a.pageNumber - b.pageNumber
  );

  return {
    passages: merged.slice(0, filters.limit ?? 40),
    matchedBooks: summarizeMatchedBooks(merged),
    cloudError,
    limitations: Array.from(new Set([...cloudLimitations, ...localRes.limitations])),
    localBooksCount: localRes.localBooksCount,
  };
}

export async function resolvePracticalConnectionsForTopic(
  topic: SyllabusTopicNode,
  subject: SyllabusSubjectNode,
  allPassages: UnifiedPassageItem[]
): Promise<PracticalTopicConnectionBundle> {
  const subjUpper = subject.code.toUpperCase();
  const practicalSubjMap: Record<string, string> = {
    BP102T: 'BP107P',
    BP103T: 'BP108P',
    BP104T: 'BP109P',
    BP105T: 'BP110P',
    BP106T: 'BP111P',
  };
  const targetPracticalCode = practicalSubjMap[subjUpper] || subjUpper;
  const kwPool = Array.from(
    new Set(
      [
        topic.title,
        ...topic.keywords,
        ...topic.subtopics.map((s) => s.title),
      ]
        .join(' ')
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((w) => w.length >= 4)
    )
  );

  // 1. Real matching Practical Catalog experiments
  const subjectPracticals = PRACTICAL_CATALOG_ENTRIES.filter(
    (e) =>
      e.subjectCode.toUpperCase() === targetPracticalCode ||
      e.subjectCode.toUpperCase() === subjUpper
  );
  const scoredExperiments = subjectPracticals
    .map((e) => {
      const hay = `${e.syllabusExperimentTitle} ${e.category} ${e.unitOrSection}`.toLowerCase();
      let hits = 0;
      for (const kw of kwPool) {
        if (hay.includes(kw)) hits += 1;
      }
      return { e, hits };
    })
    .filter((x) => x.hits > 0 || subjectPracticals.length <= 5)
    .sort((a, b) => b.hits - a.hits)
    .slice(0, 4)
    .map((x) => x.e);

  // 2. Authentic Histology Slides & Microscopy Specimens
  const histologySlides = ALL_HISTOLOGY_SPECIMENS.filter((slide) => {
    if (slide.studyTopicId && slide.studyTopicId === topic.id) return true;
    const hay = `${slide.organName} ${slide.tissueName} ${slide.systemLabel || ''}`.toLowerCase();
    return kwPool.some((kw) => hay.includes(kw));
  }).slice(0, 6);

  // 3. Laboratory Apparatus & Microscopy Visuals from Visual Library
  const allVisuals = await getAllVisuals().catch(() => [] as VisualMediaItem[]);
  const apparatusVisuals = allVisuals
    .filter((v) => {
      const isApparatusOrLab =
        v.category === 'apparatus' || v.category === 'microscopy' || v.equipment.length > 0;
      if (!isApparatusOrLab) return false;
      const matchesDept = v.departments.includes(
        (topic.departmentId === 'python' ? 'python' : topic.departmentId) as VisualMediaItem['departments'][number]
      );
      const hay = `${v.title} ${v.topics.join(' ')} ${v.equipment.join(' ')} ${v.experiments.join(' ')}`.toLowerCase();
      const matchesTopic = kwPool.some((kw) => hay.includes(kw));
      return matchesTopic || (matchesDept && v.category === 'apparatus');
    })
    .slice(0, 4);

  // 4. Actual Saved Student Observation Records for linked experiments
  const notebooks = await getAllStudentNotebooks().catch(
    () => ({}) as Record<string, StudentPracticalNotebook>
  );
  const observationRecords: PracticalTopicConnectionBundle['observationRecords'] = [];
  for (const exp of scoredExperiments) {
    const nb =
      notebooks[exp.id] ||
      (exp.existingExperimentId ? notebooks[exp.existingExperimentId] : undefined);
    if (nb && ((nb.observationRows?.length ?? 0) > 0 || nb.completionStatus !== 'not_started')) {
      observationRecords.push({
        experimentId: exp.id,
        experimentTitle: exp.syllabusExperimentTitle,
        subjectCode: exp.subjectCode,
        rowsCount: nb.observationRows?.length ?? 0,
        completionStatus: nb.completionStatus,
        lastSavedAt: nb.updatedAt,
      });
    }
  }

  // 5. Practical Manuals matching the topic/subject from uploaded Cloud + Local PDFs
  const practicalManuals: PracticalTopicConnectionBundle['practicalManuals'] = [];
  const seenDocs = new Set<string>();
  for (const p of allPassages) {
    if (
      (p.documentType === 'practical_manual' || p.documentType === 'lab_manual') &&
      !seenDocs.has(p.sourceDocumentId)
    ) {
      seenDocs.add(p.sourceDocumentId);
      practicalManuals.push({
        documentId: p.sourceDocumentId,
        title: p.documentTitle,
        authors: p.authors,
        edition: p.edition,
        storageOrigin: p.storageOrigin,
        pageNumber: p.pageNumber,
        chapterTitle: p.chapterTitle,
      });
    }
  }

  const localBooks = await getAllBooks().catch(() => [] as LibraryBookMeta[]);
  for (const b of localBooks) {
    if (b.category === 'manual' && !seenDocs.has(b.id)) {
      const deptMatch = !b.department || b.department === 'all' || b.department === topic.departmentId;
      if (deptMatch) {
        seenDocs.add(b.id);
        practicalManuals.push({
          documentId: b.id,
          title: b.title,
          authors: b.authors ?? null,
          edition: b.edition ?? null,
          storageOrigin: 'local_indexeddb',
          pageNumber: 1,
          chapterTitle: null,
        });
      }
    }
  }

  return {
    experiments: scoredExperiments,
    histologySlides,
    apparatusVisuals,
    observationRecords,
    practicalManuals: practicalManuals.slice(0, 4),
  };
}

export async function loadTopicSourceGroundedBundle(options: {
  course: string;
  subject: SyllabusSubjectNode;
  topic: SyllabusTopicNode;
  includeAiSynthesis?: boolean;
  selectedDocumentIds?: string[];
}): Promise<TopicSourceKnowledgeBundle> {
  const { course, subject, topic, includeAiSynthesis, selectedDocumentIds } = options;
  const subtopics = topic.subtopics.map((s) => s.title).filter(Boolean);

  let cloudStatus: TopicSourceKnowledgeBundle['cloudStatus'] = pharmalabApi.isConfigured()
    ? 'connected'
    : 'unconfigured';
  let cloudError: string | null = null;
  let cloudPassages: UnifiedPassageItem[] = [];
  let cloudExplanation: GroundedExplanationBundleDto | null = null;
  let cloudComparison: MultiSourceComparisonDto | null = null;
  let cloudLimitations: string[] = [];

  if (pharmalabApi.isConfigured()) {
    try {
      const cloudRes = await pharmalabApi.getTopicKnowledgeContext({
        topicTitle: topic.title,
        query: topic.title,
        topicId: topic.id,
        subjectCode: subject.code,
        course,
        department: topic.departmentId === 'python' ? 'python' : topic.departmentId,
        subtopics,
        keywords: topic.keywords,
        documentIds: selectedDocumentIds?.filter((id) => id.startsWith('doc_')),
        includeAiSynthesis: Boolean(includeAiSynthesis),
      });

      cloudPassages = cloudRes.retrieval.passages.map((p) => ({
        ...p,
        storageOrigin: 'cloud_r2',
      }));
      cloudExplanation = cloudRes.explanationBundle;
      cloudComparison = cloudRes.multiSourceComparison;
      cloudLimitations = cloudRes.retrieval.limitations;
    } catch (err) {
      cloudStatus = 'fallback_offline';
      cloudError =
        err instanceof Error ? err.message : 'Cloud Knowledge Engine unreachable; using local IndexedDB fallback.';
    }
  }

  const localRes = await searchLocalIndexedBooks(
    {
      query: topic.title,
      course,
      subjectCode: subject.code,
      department: topic.departmentId,
      topicId: topic.id,
      limit: 16,
    },
    [...topic.keywords, ...subtopics.slice(0, 4)]
  );

  const mergedPassages = [...cloudPassages, ...localRes.passages].sort(
    (a, b) => b.combinedScore - a.combinedScore || a.pageNumber - b.pageNumber
  );

  const matchedBooks = summarizeMatchedBooks(mergedPassages);

  // Use Cloud AI-grounded bundle when available and containing passages; otherwise synthesize from merged passages
  const explanationBundle =
    cloudExplanation &&
    (cloudExplanation.synthesisMode === 'gemini_ai_grounded' || localRes.passages.length === 0)
      ? {
          ...cloudExplanation,
          limitations: Array.from(new Set([...cloudExplanation.limitations, ...localRes.limitations])),
        }
      : buildLocalGroundedExplanation(
          topic.title,
          mergedPassages,
          Array.from(new Set([...cloudLimitations, ...localRes.limitations])),
          cloudExplanation?.externalAiAvailable ?? false,
          cloudExplanation?.externalAiError ?? cloudError
        );

  const multiSourceComparison =
    cloudComparison && cloudComparison.comparable && localRes.passages.length === 0
      ? cloudComparison
      : buildLocalMultiSourceComparison(topic.title, mergedPassages);

  const practicalConnections = await resolvePracticalConnectionsForTopic(
    topic,
    subject,
    mergedPassages
  );

  return {
    passages: mergedPassages.slice(0, 24),
    matchedBooks,
    explanationBundle,
    multiSourceComparison,
    practicalConnections,
    cloudStatus,
    cloudError,
  };
}
