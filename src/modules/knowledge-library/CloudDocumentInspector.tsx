import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Layers,
  Link2,
  Loader2,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Table as TableIcon,
} from 'lucide-react';
import { ENGINE_TOPICS } from '../../data/academicEngineRegistry';
import { ApiClientError, pharmalabApi } from '../../services/api';
import type {
  AcademicDocumentDto,
  DocumentDetailBundleDto,
  DocumentPageDetailDto,
} from '../../services/api/types';

interface CloudDocumentInspectorProps {
  documentId: string;
  onBack: () => void;
  onOpenOriginalPdfPage: (doc: AcademicDocumentDto, pageNumber: number) => void;
  onDocumentUpdated?: (doc: AcademicDocumentDto) => void;
}

function parseWarnings(jsonStr: string | null | undefined): string[] {
  if (!jsonStr) return [];
  try {
    const parsed = JSON.parse(jsonStr);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function parseTableJson(
  jsonStr: string | null | undefined
): { headers: string[]; rows: string[][] } | null {
  if (!jsonStr) return null;
  try {
    const parsed = JSON.parse(jsonStr) as { headers?: string[]; rows?: string[][] };
    if (Array.isArray(parsed.headers) && Array.isArray(parsed.rows)) {
      return { headers: parsed.headers, rows: parsed.rows };
    }
    return null;
  } catch {
    return null;
  }
}

export default function CloudDocumentInspector({
  documentId,
  onBack,
  onOpenOriginalPdfPage,
  onDocumentUpdated,
}: CloudDocumentInspectorProps) {
  const [bundle, setBundle] = useState<DocumentDetailBundleDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedPageNum, setSelectedPageNum] = useState<number>(1);
  const [pageDetail, setPageDetail] = useState<DocumentPageDetailDto | null>(null);
  const [loadingPage, setLoadingPage] = useState(false);

  const [reprocessing, setReprocessing] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  // Syllabus topic mapping composer
  const topicOptions = Object.values(ENGINE_TOPICS);
  const [mapTopicId, setMapTopicId] = useState<string>(topicOptions[0]?.id || 'topic_limit_tests');
  const [mapSubjectCode, setMapSubjectCode] = useState<string>('BP106T');
  const [mapNote, setMapNote] = useState<string>('');
  const [addingMapping, setAddingMapping] = useState(false);

  const loadBundle = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await pharmalabApi.getDocumentDetails(documentId);
      setBundle(data);
      if (data.pages.length > 0) {
        setSelectedPageNum((prev) =>
          data.pages.some((p) => p.page_number === prev) ? prev : data.pages[0].page_number
        );
      }
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to load structured document details.'
      );
    } finally {
      setLoading(false);
    }
  }, [documentId]);

  useEffect(() => {
    loadBundle();
  }, [loadBundle]);

  useEffect(() => {
    if (!bundle || bundle.pages.length === 0) {
      setPageDetail(null);
      return;
    }
    let cancelled = false;
    setLoadingPage(true);
    pharmalabApi
      .getDocumentPage(documentId, selectedPageNum)
      .then((res) => {
        if (!cancelled) setPageDetail(res);
      })
      .catch(() => {
        if (!cancelled) setPageDetail(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingPage(false);
      });
    return () => {
      cancelled = true;
    };
  }, [documentId, selectedPageNum, bundle]);

  const handleReprocess = async () => {
    setReprocessing(true);
    setActionMessage(null);
    setError(null);
    try {
      const result = await pharmalabApi.processDocument(documentId);
      setActionMessage(
        `Processed ${result.document.page_count} page(s): ${result.chaptersCount} chapter(s), ${result.sectionsCount} structured section(s), ${result.tablesCount} table(s), ${result.figuresCount} figure(s).`
      );
      onDocumentUpdated?.(result.document);
      await loadBundle();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'PDF processing failed.');
    } finally {
      setReprocessing(false);
    }
  };

  const handleVerifyDocument = async (status: 'verified' | 'pending_review') => {
    setError(null);
    setActionMessage(null);
    try {
      const { document: updated } = await pharmalabApi.updateDocument(documentId, {
        verificationStatus: status,
      });
      setBundle((prev) => (prev ? { ...prev, document: updated } : prev));
      onDocumentUpdated?.(updated);
      setActionMessage(
        status === 'verified'
          ? 'Document marked as faculty/reviewer Verified.'
          : 'Document submitted to Pending Review queue.'
      );
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Could not update document verification status.'
      );
    }
  };

  const handleAddTopicMapping = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bundle) return;
    setAddingMapping(true);
    setError(null);
    try {
      const chosen = ENGINE_TOPICS[mapTopicId];
      await pharmalabApi.addDocumentTopicMapping(documentId, {
        chapterId: pageDetail?.chapter?.id ?? null,
        syllabusSubjectCode: mapSubjectCode.trim() || null,
        syllabusTopicId: mapTopicId,
        topicTitle: chosen ? chosen.title : mapTopicId,
        pageNumber: selectedPageNum,
        endPage: selectedPageNum,
        relevanceNote: mapNote.trim() || `Mapped to original page ${selectedPageNum}`,
      });
      setMapNote('');
      await loadBundle();
      setActionMessage(`Added syllabus topic link for page ${selectedPageNum} (Pending Review).`);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to create topic link.');
    } finally {
      setAddingMapping(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 flex items-center justify-center gap-3 text-slate-600 dark:text-slate-300">
        <Loader2 className="w-5 h-5 animate-spin text-emerald-600" />
        <span className="text-sm font-medium">Loading ingested document structure from D1...</span>
      </div>
    );
  }

  if (error && !bundle) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-rose-500/40 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
          <AlertTriangle className="w-5 h-5" />
          <p className="text-sm font-semibold">{error}</p>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Document Library</span>
        </button>
      </div>
    );
  }

  if (!bundle) return null;

  const { document: doc, jobs, chapters, pages, figures, topicMappings } = bundle;
  const latestJob = jobs[0] ?? null;
  const jobWarnings = parseWarnings(latestJob?.warnings_json);

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={onBack}
          className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-emerald-500/40 text-sm font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>All Cloud Documents</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {doc.r2_object_key && (
            <button
              type="button"
              onClick={handleReprocess}
              disabled={reprocessing}
              className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-emerald-500/40 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-2"
            >
              {reprocessing ? (
                <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
              ) : (
                <RefreshCw className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              )}
              <span>{reprocessing ? 'Processing PDF...' : 'Re-Run PDF Pipeline'}</span>
            </button>
          )}

          {doc.verification_status !== 'verified' && (
            <button
              type="button"
              onClick={() => handleVerifyDocument('verified')}
              className="px-3.5 py-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 hover:bg-emerald-500/20 text-xs sm:text-sm font-semibold text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1.5"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Approve &amp; Verify (Reviewer)</span>
            </button>
          )}

          {doc.r2_object_key && (
            <button
              type="button"
              onClick={() => onOpenOriginalPdfPage(doc, selectedPageNum)}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2"
            >
              <BookOpen className="w-4 h-4" />
              <span>Open Original PDF Page {selectedPageNum}</span>
            </button>
          )}
        </div>
      </div>

      {/* Status & Source Attribution Header Card */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 uppercase">
                {doc.document_type.replace('_', ' ')}
              </span>
              {doc.subject_code && (
                <span className="px-2.5 py-1 rounded-lg bg-sky-500/10 border border-sky-500/30 text-sky-700 dark:text-sky-300">
                  {doc.subject_code}
                </span>
              )}
              <span
                className={`px-2.5 py-1 rounded-lg border inline-flex items-center gap-1 ${
                  doc.verification_status === 'verified'
                    ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-700 dark:text-emerald-300'
                    : 'bg-amber-500/10 border-amber-500/35 text-amber-700 dark:text-amber-300'
                }`}
              >
                {doc.verification_status === 'verified' ? (
                  <ShieldCheck className="w-3.5 h-3.5" />
                ) : (
                  <ShieldAlert className="w-3.5 h-3.5" />
                )}
                <span>
                  {doc.verification_status === 'verified'
                    ? 'Verified Academic Source'
                    : `Unverified Extraction (${doc.verification_status.replace('_', ' ')})`}
                </span>
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                Pipeline: {doc.processing_status.replace(/_/g, ' ')}
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              {doc.title}
            </h2>

            <p className="text-sm text-slate-600 dark:text-slate-400">
              {[
                doc.authors ? `Authors: ${doc.authors}` : null,
                doc.edition ? `Edition: ${doc.edition}` : null,
                doc.publisher ? `Publisher: ${doc.publisher}` : null,
                doc.publication_year ? `Year: ${doc.publication_year}` : null,
                doc.isbn_or_doi ? `ID: ${doc.isbn_or_doi}` : null,
              ]
                .filter(Boolean)
                .join(' · ') || 'Source metadata stored in D1; binary stored privately in R2.'}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center shrink-0">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <p className="text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                {doc.page_count}
              </p>
              <p className="text-[11px] text-slate-500">Total Pages</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <p className="text-lg font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                {doc.searchable_pages_count}
              </p>
              <p className="text-[11px] text-slate-500">Indexed Pages</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <p className="text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                {chapters.length}
              </p>
              <p className="text-[11px] text-slate-500">Chapters</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <p className="text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                {figures.length}
              </p>
              <p className="text-[11px] text-slate-500">Figures</p>
            </div>
          </div>
        </div>

        {/* Source Attribution & Academic Integrity Notice */}
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
          <div>
            <span className="font-semibold text-slate-700 dark:text-slate-300">Source:</span>{' '}
            {doc.source_name || doc.source_type.replace(/_/g, ' ')}
            {doc.license_type ? ` · License: ${doc.license_type}` : ''}
            {doc.source_url && (
              <a
                href={doc.source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="ml-2 inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                <span>Reference Link</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
          <div className="font-mono text-[11px] text-slate-500 truncate max-w-md">
            R2 Key: {doc.r2_object_key || 'None attached'}
          </div>
        </div>

        {doc.is_scanned_pdf === 1 && (
          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/35 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Scanned / Image-Only PDF Detected</p>
              <p className="mt-0.5 leading-relaxed">
                {doc.processing_error ||
                  'This PDF contains no selectable text layer on the server. Original PDF pages are preserved in private R2 storage for direct visual reading; no text was fabricated.'}
              </p>
            </div>
          </div>
        )}

        {jobWarnings.length > 0 && doc.is_scanned_pdf !== 1 && (
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-800 dark:text-amber-200 space-y-1">
            {jobWarnings.slice(0, 3).map((w, idx) => (
              <p key={idx}>• {w}</p>
            ))}
          </div>
        )}

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/35 text-xs text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        {actionMessage && (
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/35 text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{actionMessage}</span>
          </div>
        )}
      </section>

      {/* Main 2-Column Workspace: Left = Chapters + Page Selector + Topic Links, Right = Extracted Page Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <aside className="lg:col-span-4 space-y-5">
          {/* Chapter Outline Tree */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white inline-flex items-center gap-2">
                <Layers className="w-4 h-4 text-emerald-600" />
                <span>Book → Chapter Structure</span>
              </h3>
              <span className="text-[11px] text-slate-500">{chapters.length} detected</span>
            </div>

            {chapters.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No distinct chapter headings or PDF outlines detected. Browse page by page below.
              </p>
            ) : (
              <ul className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                {chapters.map((ch) => (
                  <li key={ch.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedPageNum(ch.start_page)}
                      className={`w-full text-left px-3 py-2 rounded-xl border text-xs transition-colors flex items-center justify-between gap-2 ${
                        selectedPageNum >= ch.start_page &&
                        selectedPageNum <= (ch.end_page ?? ch.start_page)
                          ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-800 dark:text-emerald-200'
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-emerald-500/35'
                      }`}
                    >
                      <span className="truncate font-medium">
                        {ch.level > 1 ? '↳ ' : ''}
                        {ch.title}
                      </span>
                      <span className="text-[11px] text-slate-500 shrink-0 tabular-nums">
                        p.{ch.start_page}
                        {ch.end_page && ch.end_page > ch.start_page ? `–${ch.end_page}` : ''}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Page Picker */}
          {pages.length > 0 && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white inline-flex items-center gap-2">
                <FileText className="w-4 h-4 text-emerald-600" />
                <span>Original PDF Pages</span>
              </h3>
              <div className="flex flex-wrap gap-1.5 max-h-44 overflow-y-auto">
                {pages.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedPageNum(p.page_number)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold tabular-nums border transition-colors ${
                      selectedPageNum === p.page_number
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : p.has_extractable_text
                          ? 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-emerald-500/40'
                          : 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    p.{p.page_number}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* PCI Syllabus Topic Mappings */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white inline-flex items-center gap-2">
                <Link2 className="w-4 h-4 text-emerald-600" />
                <span>Syllabus Topic Index</span>
              </h3>
              <span className="text-[11px] text-slate-500">{topicMappings.length} link(s)</span>
            </div>

            {topicMappings.length > 0 && (
              <ul className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {topicMappings.map((tm) => (
                  <li
                    key={tm.id}
                    className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-800 dark:text-slate-100">
                        {tm.syllabus_subject_code || 'Syllabus'} · {tm.topic_title}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedPageNum(tm.page_number)}
                        className="text-emerald-600 dark:text-emerald-400 font-semibold shrink-0 hover:underline"
                      >
                        p.{tm.page_number}
                      </button>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>
                        {tm.mapping_origin === 'auto_keyword_match' ? 'Auto-matched' : 'Manual link'} ·{' '}
                        {tm.verification_status}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <form onSubmit={handleAddTopicMapping} className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                Link Page {selectedPageNum} to B.Pharm Syllabus Topic
              </p>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  value={mapSubjectCode}
                  onChange={(e) => setMapSubjectCode(e.target.value)}
                  placeholder="BP106T"
                  aria-label="Syllabus subject code"
                  className="col-span-1 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200"
                />
                <select
                  aria-label="Select PCI syllabus topic"
                  value={mapTopicId}
                  onChange={(e) => setMapTopicId(e.target.value)}
                  className="col-span-2 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200"
                >
                  {topicOptions.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                value={mapNote}
                onChange={(e) => setMapNote(e.target.value)}
                placeholder="Relevance note (e.g. Limit test diagram & reaction)"
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200"
              />
              <button
                type="submit"
                disabled={addingMapping}
                className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold"
              >
                {addingMapping ? 'Saving Mapping...' : `Link Topic to Page ${selectedPageNum}`}
              </button>
            </form>
          </div>
        </aside>

        {/* Right Column: Extracted Page Viewer */}
        <section className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>Original PDF Page {selectedPageNum}</span>
                {pageDetail?.chapter && (
                  <>
                    <ChevronRight className="w-3.5 h-3.5" />
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                      {pageDetail.chapter.title}
                    </span>
                  </>
                )}
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Extracted Source Text, Tables &amp; Figures
              </h3>
            </div>

            {doc.r2_object_key && (
              <button
                type="button"
                onClick={() => onOpenOriginalPdfPage(doc, selectedPageNum)}
                className="px-3.5 py-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 hover:bg-emerald-500/20 text-xs font-semibold text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1.5"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Inspect Page {selectedPageNum} in PDF Reader</span>
              </button>
            )}
          </div>

          {loadingPage ? (
            <div className="py-12 flex items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
              <span>Loading extracted content for page {selectedPageNum}...</span>
            </div>
          ) : !pageDetail ? (
            <div className="py-12 text-center text-sm text-slate-500">
              No extracted structure available yet for this page. Run the PDF processing pipeline above.
            </div>
          ) : (
            <div className="space-y-5">
              {/* Integrity Distinction Notice */}
              <div className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  Direct PDF Extraction Output
                </span>{' '}
                (not AI-generated summary) · {pageDetail.page.char_count} characters extracted ·{' '}
                {doc.verification_status === 'verified'
                  ? 'Verified against source PDF'
                  : 'Unverified automated extraction — cross-check original PDF page'}
              </div>

              {/* Structured Sections */}
              {pageDetail.sections.length === 0 ? (
                <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-800 dark:text-amber-200">
                  {pageDetail.page.is_scanned_suspect
                    ? 'This page appears to be an image-only scan without selectable text.'
                    : 'No structured text blocks were detected on this page.'}
                </div>
              ) : (
                <div className="space-y-4">
                  {pageDetail.sections.map((sec) => {
                    if (sec.section_type === 'heading') {
                      return (
                        <h4
                          key={sec.id}
                          className="text-base font-bold text-slate-900 dark:text-white pt-2 border-t border-slate-100 dark:border-slate-800 first:border-t-0 first:pt-0"
                        >
                          {sec.content_text}
                        </h4>
                      );
                    }
                    if (sec.section_type === 'table') {
                      const table = parseTableJson(sec.structured_json);
                      return (
                        <div
                          key={sec.id}
                          className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden"
                        >
                          <div className="px-3 py-2 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                            <TableIcon className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Extracted Table · Page {sec.page_number}</span>
                          </div>
                          {table ? (
                            <div className="overflow-x-auto">
                              <table className="w-full text-xs text-left">
                                <thead className="bg-slate-100 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200">
                                  <tr>
                                    {table.headers.map((h, idx) => (
                                      <th key={idx} className="px-3 py-2 font-semibold">
                                        {h}
                                      </th>
                                    ))}
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                                  {table.rows.map((row, rIdx) => (
                                    <tr key={rIdx} className="bg-white dark:bg-slate-900">
                                      {row.map((cell, cIdx) => (
                                        <td
                                          key={cIdx}
                                          className="px-3 py-2 text-slate-700 dark:text-slate-300"
                                        >
                                          {cell}
                                        </td>
                                      ))}
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          ) : (
                            <pre className="p-3 text-xs font-mono text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                              {sec.content_text}
                            </pre>
                          )}
                        </div>
                      );
                    }
                    if (sec.section_type === 'figure_caption') {
                      return (
                        <p
                          key={sec.id}
                          className="px-3 py-2 rounded-xl bg-sky-500/10 border border-sky-500/25 text-xs font-medium text-sky-900 dark:text-sky-200"
                        >
                          {sec.content_text}
                        </p>
                      );
                    }
                    return (
                      <p
                        key={sec.id}
                        className="text-sm leading-relaxed text-slate-700 dark:text-slate-300"
                      >
                        {sec.content_text}
                      </p>
                    );
                  })}
                </div>
              )}

              {/* Figures detected on this page */}
              {pageDetail.figures.length > 0 && (
                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                  <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500 inline-flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Embedded Figures Detected on Page {selectedPageNum}</span>
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {pageDetail.figures.map((fig) => (
                      <div
                        key={fig.id}
                        className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between font-semibold text-slate-800 dark:text-slate-200">
                          <span>/{fig.object_name}</span>
                          {fig.width && fig.height && (
                            <span className="tabular-nums text-slate-500">
                              {fig.width}×{fig.height}px
                            </span>
                          )}
                        </div>
                        {fig.caption_text && (
                          <p className="text-slate-700 dark:text-slate-300">{fig.caption_text}</p>
                        )}
                        <p className="text-[11px] text-slate-500">{fig.extraction_note}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
