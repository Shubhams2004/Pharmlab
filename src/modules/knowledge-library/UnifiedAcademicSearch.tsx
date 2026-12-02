import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cloud,
  ExternalLink,
  Filter,
  HardDrive,
  Layers,
  Loader2,
  Scale,
  Search,
  ShieldCheck,
  Sparkles,
  Table as TableIcon,
  X
} from 'lucide-react';
import { pharmalabApi } from '../../services/api';
import type {
  AcademicDocumentCategoryTab,
  KnowledgeFiltersResponseDto,
  MultiSourceComparisonDto
} from '../../services/api/types';
import { getAllSyllabi } from '../study-mode/studyDb';
import type { SyllabusProfile } from '../study-mode/types';
import {
  buildLocalMultiSourceComparison,
  searchUnifiedAcademicKnowledge,
  type UnifiedPassageItem,
  type UnifiedSearchBundle
} from './sourceKnowledgeEngine';
import type { LibraryBookMeta } from './types';

interface UnifiedAcademicSearchProps {
  localBooks: LibraryBookMeta[];
  initialQuery?: string | null;
  onOpenLocalBookPage: (bookId: string, pageNumber: number, query?: string | null) => void;
  onOpenCloudDocumentIdPage: (documentId: string, pageNumber: number) => void;
}

const CATEGORY_TABS: Array<{ id: AcademicDocumentCategoryTab; label: string }> = [
  { id: 'all', label: 'All Categories' },
  { id: 'textbooks', label: 'Textbooks' },
  { id: 'reference_books', label: 'Reference Books' },
  { id: 'pharmacopoeias', label: 'Pharmacopoeias' },
  { id: 'practical_manuals', label: 'Practical Manuals' },
  { id: 'research_papers', label: 'Research Papers' },
  { id: 'official_documents', label: 'Official Documents' }
];

const SUBJECT_OPTIONS = [
  { code: 'all', label: 'All Subjects' },
  { code: 'BP101T', label: 'BP101T · Human Anatomy & Physiology I' },
  { code: 'BP102T', label: 'BP102T · Pharmaceutical Analysis I' },
  { code: 'BP103T', label: 'BP103T · Pharmaceutics I' },
  { code: 'BP104T', label: 'BP104T · Pharmaceutical Inorganic Chemistry' },
  { code: 'BP105T', label: 'BP105T · Communication Skills' },
  { code: 'BP106RBT', label: 'BP106RBT · Remedial Biology' },
  { code: 'BP106RMT', label: 'BP106RMT · Remedial Mathematics' },
  { code: 'BP107P', label: 'BP107P · HAP Practical' },
  { code: 'BP108P', label: 'BP108P · Pharmaceutical Analysis Practical' },
  { code: 'BP109P', label: 'BP109P · Pharmaceutics Practical' },
  { code: 'BP110P', label: 'BP110P · Inorganic Chemistry Practical' }
];

const DOC_TYPE_LABELS: Record<string, string> = {
  textbook: 'Textbook',
  reference_book: 'Reference Book',
  practical_manual: 'Practical Manual',
  lab_manual: 'Lab Manual',
  pharmacopoeia: 'Pharmacopoeia',
  academic_notes: 'Academic Notes',
  research_paper: 'Research Paper',
  official_syllabus: 'Official Syllabus'
};

export default function UnifiedAcademicSearch({
  localBooks,
  initialQuery,
  onOpenLocalBookPage,
  onOpenCloudDocumentIdPage
}: UnifiedAcademicSearchProps) {
  const [query, setQuery] = useState(initialQuery || '');
  const [courseFilter, setCourseFilter] = useState<'all' | 'B.Pharm'>('all');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState<AcademicDocumentCategoryTab>('all');
  const [bookFilter, setBookFilter] = useState('all');
  const [chapterFilter, setChapterFilter] = useState('all');
  const [topicFilter, setTopicFilter] = useState('all');
  const [verifiedOnly, setVerifiedOnly] = useState(false);

  const [cloudFilters, setCloudFilters] = useState<KnowledgeFiltersResponseDto | null>(null);
  const [syllabi, setSyllabi] = useState<SyllabusProfile[]>([]);
  const [bundle, setBundle] = useState<UnifiedSearchBundle | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [expandedPassages, setExpandedPassages] = useState<Record<string, boolean>>({});
  const [selectedCompareIds, setSelectedCompareIds] = useState<string[]>([]);
  const [comparison, setComparison] = useState<MultiSourceComparisonDto | null>(null);
  const [comparing, setComparing] = useState(false);

  useEffect(() => {
    if (typeof initialQuery === 'string' && initialQuery.trim()) {
      setQuery(initialQuery.trim());
    }
  }, [initialQuery]);

  // Load syllabus topics & cloud filter options once on mount
  useEffect(() => {
    let cancelled = false;
    getAllSyllabi()
      .then((list) => {
        if (!cancelled) setSyllabi(list);
      })
      .catch(() => {});

    if (pharmalabApi.isConfigured()) {
      pharmalabApi
        .getKnowledgeFilters()
        .then((res) => {
          if (!cancelled) setCloudFilters(res);
        })
        .catch(() => {});
    }

    return () => {
      cancelled = true;
    };
  }, []);

  const syllabusTopicOptions = useMemo(() => {
    const out: Array<{ id: string; label: string; subjectCode: string }> = [];
    for (const syl of syllabi) {
      for (const subj of syl.subjects) {
        if (subjectFilter !== 'all' && subj.code !== subjectFilter) continue;
        for (const unit of subj.units) {
          for (const topic of unit.topics) {
            out.push({
              id: topic.id,
              subjectCode: subj.code,
              label: `${subj.code} · ${topic.title}`
            });
          }
        }
      }
    }
    return out;
  }, [syllabi, subjectFilter]);

  const combinedBookOptions = useMemo(() => {
    const out: Array<{ id: string; label: string; origin: 'cloud' | 'local'; isScanned?: boolean }> = [];
    if (cloudFilters?.documents) {
      for (const doc of cloudFilters.documents) {
        out.push({
          id: doc.id,
          label: `${doc.title}${doc.edition ? ` (${doc.edition})` : ''}`,
          origin: 'cloud',
          isScanned: doc.is_scanned_pdf === 1
        });
      }
    }
    for (const lb of localBooks) {
      out.push({
        id: lb.id,
        label: `${lb.title}${lb.edition ? ` (${lb.edition})` : ''} [Local]`,
        origin: 'local',
        isScanned: lb.isScannedOrEmpty
      });
    }
    return out;
  }, [cloudFilters, localBooks]);

  const chapterOptions = useMemo(() => {
    if (!cloudFilters?.chapters) return [];
    return cloudFilters.chapters.filter((ch) =>
      bookFilter === 'all' ? true : ch.document_id === bookFilter
    );
  }, [cloudFilters, bookFilter]);

  // Reset chapter filter if book changes and chapter no longer belongs to book
  useEffect(() => {
    if (chapterFilter === 'all') return;
    const stillValid = chapterOptions.some((c) => c.id === chapterFilter);
    if (!stillValid) setChapterFilter('all');
  }, [bookFilter, chapterOptions, chapterFilter]);

  const runSearch = useCallback(async () => {
    setSearching(true);
    setSearchError(null);
    setComparison(null);

    try {
      const selectedChapterTitle =
        chapterFilter !== 'all'
          ? chapterOptions.find((c) => c.id === chapterFilter)?.title
          : undefined;

      const selectedTopic =
        topicFilter !== 'all'
          ? syllabusTopicOptions.find((t) => t.id === topicFilter)
          : undefined;

      const effectiveQuery =
        query.trim() ||
        (selectedTopic ? selectedTopic.label.replace(/^[^·]+·\s*/, '') : '');

      const res = await searchUnifiedAcademicKnowledge({
        query: effectiveQuery || undefined,
        course: courseFilter === 'all' ? undefined : courseFilter,
        subjectCode: subjectFilter === 'all' ? undefined : subjectFilter,
        category: categoryFilter,
        documentId: bookFilter === 'all' ? undefined : bookFilter,
        chapterId: chapterFilter === 'all' ? undefined : chapterFilter,
        chapterTitleFilter: selectedChapterTitle,
        topicId: topicFilter === 'all' ? undefined : topicFilter,
        verifiedOnly,
        limit: 36
      });

      setBundle(res);
      setSelectedCompareIds(res.matchedBooks.slice(0, 3).map((b) => b.documentId));
    } catch (err) {
      setSearchError(
        err instanceof Error ? err.message : 'Search failed across knowledge repositories.'
      );
    } finally {
      setSearching(false);
    }
  }, [
    query,
    courseFilter,
    subjectFilter,
    categoryFilter,
    bookFilter,
    chapterFilter,
    chapterOptions,
    topicFilter,
    syllabusTopicOptions,
    verifiedOnly
  ]);

  // Run initial search when query passed via deep link or when cloud filters load
  useEffect(() => {
    if (initialQuery && initialQuery.trim()) {
      runSearch();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery]);

  const handleCompareSelected = async () => {
    if (!bundle) return;
    const targetIds =
      selectedCompareIds.length >= 2
        ? selectedCompareIds
        : bundle.matchedBooks.slice(0, 3).map((b) => b.documentId);

    const subsetPassages = bundle.passages.filter((p) => targetIds.includes(p.sourceDocumentId));
    const topicLabel =
      query.trim() ||
      (topicFilter !== 'all'
        ? syllabusTopicOptions.find((t) => t.id === topicFilter)?.label || 'Selected Topic'
        : 'Filtered Academic Sources');

    const allCloudDocs = targetIds.every((id) => id.startsWith('doc_'));
    if (pharmalabApi.isConfigured() && allCloudDocs && targetIds.length >= 2) {
      setComparing(true);
      try {
        const res = await pharmalabApi.compareKnowledgeSources({
          topicTitle: topicLabel,
          query: query.trim() || undefined,
          subjectCode: subjectFilter === 'all' ? undefined : subjectFilter,
          topicId: topicFilter === 'all' ? undefined : topicFilter,
          documentIds: targetIds
        });
        setComparison(res.comparison);
        return;
      } catch {
        // fallback cleanly to local multi-source comparison over loaded passages
      } finally {
        setComparing(false);
      }
    }

    setComparison(buildLocalMultiSourceComparison(topicLabel, subsetPassages));
  };

  const handleOpenPassagePage = (passage: UnifiedPassageItem) => {
    if (passage.storageOrigin === 'local_indexeddb') {
      onOpenLocalBookPage(
        passage.localBookId || passage.sourceDocumentId,
        passage.pageNumber,
        query.trim() || null
      );
    } else {
      onOpenCloudDocumentIdPage(passage.sourceDocumentId, passage.pageNumber);
    }
  };

  const toggleCompareDoc = (docId: string) => {
    setSelectedCompareIds((prev) =>
      prev.includes(docId) ? prev.filter((id) => id !== docId) : [...prev, docId]
    );
  };

  const resetFilters = () => {
    setQuery('');
    setCourseFilter('all');
    setSubjectFilter('all');
    setCategoryFilter('all');
    setBookFilter('all');
    setChapterFilter('all');
    setTopicFilter('all');
    setVerifiedOnly(false);
    setBundle(null);
    setComparison(null);
  };

  return (
    <div className="space-y-6">
      {/* Search Bar & 6 Academic Filters */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-sm dark:shadow-none">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Unified Source-Grounded Academic Search</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Search exact keywords and pharmaceutical synonyms across uploaded cloud textbooks, pharmacopoeias, practical manuals, and local offline IndexedDB books with verified page references.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 shrink-0">
            {pharmalabApi.isConfigured() ? (
              <>
                <Cloud className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Cloud R2 + Local IndexedDB</span>
              </>
            ) : (
              <>
                <HardDrive className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span>Local IndexedDB Mode</span>
              </>
            )}
          </span>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runSearch();
          }}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search concepts, mechanisms, limit tests, drug monographs, reagents, or chapters (e.g. Gutzeit, sulfate limit, nephron)..."
              className="w-full h-11 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl pl-10 pr-9 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-800 dark:hover:text-white"
                aria-label="Clear search query"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <button
            type="submit"
            disabled={searching}
            className="h-11 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 transition-colors"
          >
            {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            <span>{searching ? 'Retrieving...' : 'Search Sources'}</span>
          </button>
        </form>

        {/* 6 Filter Dropdowns */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
          <label className="space-y-1 text-xs">
            <span className="font-semibold text-slate-600 dark:text-slate-400 flex items-center gap-1">
              <Filter className="w-3 h-3" /> Course
            </span>
            <select
              value={courseFilter}
              onChange={(e) => setCourseFilter(e.target.value as 'all' | 'B.Pharm')}
              className="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200"
            >
              <option value="all">All Courses</option>
              <option value="B.Pharm">B.Pharm (PCI Syllabus)</option>
            </select>
          </label>

          <label className="space-y-1 text-xs">
            <span className="font-semibold text-slate-600 dark:text-slate-400">Subject</span>
            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200"
            >
              {SUBJECT_OPTIONS.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 text-xs">
            <span className="font-semibold text-slate-600 dark:text-slate-400">Document Category</span>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as AcademicDocumentCategoryTab)}
              className="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200"
            >
              {CATEGORY_TABS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 text-xs">
            <span className="font-semibold text-slate-600 dark:text-slate-400">Book / Source</span>
            <select
              value={bookFilter}
              onChange={(e) => setBookFilter(e.target.value)}
              className="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200"
            >
              <option value="all">All Books &amp; Manuals ({combinedBookOptions.length})</option>
              {combinedBookOptions.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.label}{b.isScanned ? ' [Scanned]' : ''}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 text-xs">
            <span className="font-semibold text-slate-600 dark:text-slate-400">Chapter</span>
            <select
              value={chapterFilter}
              onChange={(e) => setChapterFilter(e.target.value)}
              disabled={chapterOptions.length === 0}
              className="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200 disabled:opacity-50"
            >
              <option value="all">
                {chapterOptions.length === 0
                  ? 'All Chapters (Cloud chapters appear when indexed)'
                  : `All Chapters (${chapterOptions.length})`}
              </option>
              {chapterOptions.map((ch) => (
                <option key={ch.id} value={ch.id}>
                  {ch.chapter_number ? `Ch ${ch.chapter_number}: ` : ''}
                  {ch.title} (p.{ch.start_page})
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 text-xs">
            <span className="font-semibold text-slate-600 dark:text-slate-400">Syllabus Topic</span>
            <select
              value={topicFilter}
              onChange={(e) => setTopicFilter(e.target.value)}
              className="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200"
            >
              <option value="all">All Syllabus Topics ({syllabusTopicOptions.length})</option>
              {syllabusTopicOptions.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={verifiedOnly}
              onChange={(e) => setVerifiedOnly(e.target.checked)}
              className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            <span>Verified cloud sources only</span>
          </label>

          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white"
          >
            Reset All Filters
          </button>
        </div>
      </section>

      {searchError && (
        <div
          role="alert"
          className="bg-rose-500/10 border border-rose-500/35 rounded-2xl p-4 flex items-start gap-2.5 text-sm text-rose-900 dark:text-rose-200"
        >
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
          <span>{searchError}</span>
        </div>
      )}

      {/* Results View */}
      {!bundle && !searching && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center space-y-2">
          <Search className="w-7 h-7 text-emerald-600 dark:text-emerald-400 mx-auto" />
          <p className="text-sm font-bold text-slate-900 dark:text-white">
            Enter a concept or select filters to search across your academic library
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-lg mx-auto">
            Every retrieved passage carries exact source attribution (Title, Author, Edition, Chapter, Section, Page Number, Document ID) and opens directly to the source PDF page.
          </p>
        </div>
      )}

      {bundle && (
        <div className="space-y-6">
          {/* Cloud Fallback / Scanned / Limitation Notices */}
          {(bundle.cloudError || bundle.limitations.length > 0) && (
            <div className="bg-amber-500/10 border border-amber-500/35 rounded-2xl p-4 space-y-1.5 text-xs text-amber-900 dark:text-amber-200">
              {bundle.cloudError && (
                <p className="font-semibold flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>Cloud backend unreachable ({bundle.cloudError}). Displaying local IndexedDB matches only.</span>
                </p>
              )}
              {bundle.limitations.map((lim, i) => (
                <p key={i} className="flex items-start gap-1.5">
                  <span className="mt-0.5">•</span>
                  <span>{lim}</span>
                </p>
              ))}
            </div>
          )}

          {/* Matched Books Summary + Multi-Source Comparison Trigger */}
          {bundle.matchedBooks.length > 0 && (
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Layers className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>Matched Reference Books ({bundle.matchedBooks.length})</span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Select 2 or more books to compare explanations side-by-side, or click any page number to open that PDF page.
                  </p>
                </div>

                {bundle.matchedBooks.length >= 2 && (
                  <button
                    type="button"
                    onClick={handleCompareSelected}
                    disabled={comparing || selectedCompareIds.length < 2}
                    className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors"
                  >
                    {comparing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Scale className="w-3.5 h-3.5" />}
                    <span>Compare Selected ({selectedCompareIds.length})</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {bundle.matchedBooks.map((book) => {
                  const checked = selectedCompareIds.includes(book.documentId);
                  return (
                    <div
                      key={book.documentId}
                      className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <label className="flex items-start gap-2 cursor-pointer min-w-0">
                          {bundle.matchedBooks.length >= 2 && (
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleCompareDoc(book.documentId)}
                              className="mt-1 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                            />
                          )}
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-slate-900 dark:text-white leading-snug truncate">
                              {book.title}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {book.authors || 'Author not recorded'}
                              {book.edition ? ` · ${book.edition}` : ''} · {DOC_TYPE_LABELS[book.documentType] || book.documentType}
                            </p>
                          </div>
                        </label>
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 shrink-0">
                          {book.storageOrigin === 'cloud_r2' ? 'Cloud R2' : 'Local'}
                        </span>
                      </div>

                      {book.matchedChapters.length > 0 && (
                        <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                          Chapters: {book.matchedChapters.slice(0, 3).join(' · ')}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          Pages ({book.matchedPassagesCount} hits):
                        </span>
                        {book.matchedPages.slice(0, 6).map((pg) => (
                          <button
                            key={pg}
                            type="button"
                            onClick={() =>
                              book.storageOrigin === 'local_indexeddb'
                                ? onOpenLocalBookPage(book.documentId, pg, query.trim() || null)
                                : onOpenCloudDocumentIdPage(book.documentId, pg)
                            }
                            className="px-2 py-0.5 rounded-md bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold tabular-nums"
                          >
                            p.{pg}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Multi-Source Comparison Output */}
          {comparison && (
            <section className="bg-white dark:bg-slate-900 border border-emerald-500/35 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Scale className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Side-by-Side Source Comparison ({comparison.sourcesCount} Books)</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setComparison(null)}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white"
                >
                  Close Comparison
                </button>
              </div>

              {!comparison.comparable || comparison.limitationNotice ? (
                <p className="text-xs text-amber-800 dark:text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-xl p-3">
                  {comparison.limitationNotice}
                </p>
              ) : (
                <>
                  {comparison.sharedConcepts.length > 0 && (
                    <div className="text-xs space-y-1">
                      <p className="font-semibold text-slate-700 dark:text-slate-300">
                        Shared Concepts Across Sources:
                      </p>
                      <p className="text-slate-600 dark:text-slate-400">
                        {comparison.sharedConcepts.join(', ')}
                      </p>
                    </div>
                  )}

                  {comparison.differencesDetected.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Detected Differences &amp; Distinctive Perspectives:
                      </p>
                      {comparison.differencesDetected.map((diff, idx) => (
                        <div
                          key={idx}
                          className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5 text-xs"
                        >
                          <p className="font-bold text-slate-900 dark:text-white">{diff.aspect}</p>
                          <p className="text-slate-600 dark:text-slate-400">{diff.summary}</p>
                          <ul className="space-y-1 pt-1">
                            {diff.sourcePositions.map((pos) => (
                              <li key={`${pos.documentId}_${pos.pageNumber}`} className="text-slate-700 dark:text-slate-300">
                                <span className="font-semibold">{pos.documentTitle}</span>
                                {pos.edition ? ` (${pos.edition})` : ''} · p.{pos.pageNumber}: {pos.detail}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                    {comparison.sources.map((src) => (
                      <div
                        key={src.documentId}
                        className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5"
                      >
                        <div>
                          <p className="text-sm font-bold text-slate-900 dark:text-white">
                            {src.documentTitle}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {src.authors || 'Unknown author'}
                            {src.edition ? ` · ${src.edition}` : ''} · {src.verificationStatus}
                          </p>
                        </div>
                        {src.keyExcerpts.map((ex, i) => (
                          <div key={i} className="text-xs text-slate-700 dark:text-slate-300 border-t border-slate-200 dark:border-slate-800 pt-2 space-y-1">
                            <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                              {ex.chapterTitle ? `${ex.chapterTitle} · ` : ''}Page {ex.pageNumber}
                            </p>
                            <p className="leading-relaxed">{ex.excerpt}</p>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </section>
          )}

          {/* Ranked Source-Attributed Passages */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Retrieved Source Passages ({bundle.passages.length})
              </h3>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Ranked by relevance &amp; source verification quality
              </span>
            </div>

            {bundle.passages.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center space-y-2">
                <BookOpen className="w-7 h-7 text-slate-400 mx-auto" />
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  No indexed passages matched your query or filters.
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                  Try broadening subject/chapter filters, or upload and process searchable PDF textbooks in the Repository tab. Scanned image-only PDFs cannot be text-searched unless OCR is applied.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {bundle.passages.map((p) => {
                  const isExpanded = Boolean(expandedPassages[p.passageId]);
                  let parsedTable: { headers: string[]; rows: string[][] } | null = null;
                  if (p.sectionType === 'table' && p.structuredJson) {
                    try {
                      const raw = JSON.parse(p.structuredJson) as {
                        headers?: string[];
                        rows?: string[][];
                      };
                      if (Array.isArray(raw.headers) && Array.isArray(raw.rows)) {
                        parsedTable = { headers: raw.headers, rows: raw.rows };
                      }
                    } catch {
                      // ignore malformed table JSON
                    }
                  }

                  return (
                    <article
                      key={p.passageId}
                      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-bold text-slate-900 dark:text-white">
                              {p.documentTitle}
                            </span>
                            {p.edition && (
                              <span className="text-slate-500 dark:text-slate-400">({p.edition})</span>
                            )}
                            {p.verificationStatus === 'verified' ? (
                              <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
                                <ShieldCheck className="w-3.5 h-3.5" /> Verified
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                                <CheckCircle2 className="w-3.5 h-3.5" /> {p.verificationStatus}
                              </span>
                            )}
                            <span className="text-slate-400">·</span>
                            <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                              Page {p.pageNumber}
                            </span>
                          </div>

                          <p className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span>Author: {p.authors || 'Not specified'}</span>
                            <span>·</span>
                            <span>
                              Chapter: {p.chapterNumber ? `${p.chapterNumber} ` : ''}
                              {p.chapterTitle || 'Front / Unassigned'}
                            </span>
                            {p.sectionHeading && (
                              <>
                                <span>·</span>
                                <span>Section: {p.sectionHeading}</span>
                              </>
                            )}
                            <span>·</span>
                            <span className="font-mono text-[11px]">ID: {p.sourceDocumentId}</span>
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                            Score {p.combinedScore}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleOpenPassagePage(p)}
                            className="min-h-[34px] px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                          >
                            <span>Open PDF p.{p.pageNumber}</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {parsedTable ? (
                        <div className="space-y-1.5">
                          <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                            <TableIcon className="w-3.5 h-3.5" /> Extracted Table ({parsedTable.rows.length} rows)
                          </p>
                          <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
                            <table className="w-full text-xs text-left">
                              <thead className="bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300">
                                <tr>
                                  {parsedTable.headers.map((h, i) => (
                                    <th key={i} className="px-3 py-2 font-semibold border-b border-slate-200 dark:border-slate-800">
                                      {h}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                                {parsedTable.rows.slice(0, isExpanded ? 25 : 5).map((r, rIdx) => (
                                  <tr key={rIdx}>
                                    {parsedTable!.headers.map((_, cIdx) => (
                                      <td key={cIdx} className="px-3 py-1.5 text-slate-700 dark:text-slate-300">
                                        {r[cIdx] || '—'}
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                          {isExpanded ? p.fullExcerpt : p.snippet}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-500 dark:text-slate-400">
                        <span>
                          Origin: {p.storageOrigin === 'cloud_r2' ? 'Cloud R2 + D1' : 'Local IndexedDB'}
                          {p.matchedTopicTitle ? ` · Syllabus Link: ${p.matchedTopicTitle}` : ''}
                        </span>
                        {p.fullExcerpt.length > p.snippet.length && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedPassages((prev) => ({
                                ...prev,
                                [p.passageId]: !prev[p.passageId]
                              }))
                            }
                            className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                          >
                            {isExpanded ? (
                              <>
                                <ChevronUp className="w-3.5 h-3.5" /> Show Less
                              </>
                            ) : (
                              <>
                                <ChevronDown className="w-3.5 h-3.5" /> Read Full Passage
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
