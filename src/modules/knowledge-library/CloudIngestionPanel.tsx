import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Cloud,
  CloudOff,
  FileSearch,
  FileText,
  Loader2,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { ApiClientError, pharmalabApi } from '../../services/api';
import type {
  AcademicDocumentCategoryTab,
  AcademicDocumentDto,
  AcademicDocumentType,
  DocumentSearchHitDto,
} from '../../services/api/types';
import CloudDocumentInspector from './CloudDocumentInspector';
import { BOOK_DEPARTMENT_LABELS, BookDepartmentTag } from './types';

interface CloudIngestionPanelProps {
  activeCategoryTab: AcademicDocumentCategoryTab;
  activeDepartment: BookDepartmentTag;
  onOpenOriginalPdfPage: (doc: AcademicDocumentDto, pageNumber: number) => void;
}

const DOC_TYPE_OPTIONS: Array<{ id: AcademicDocumentType; label: string }> = [
  { id: 'textbook', label: 'Textbook' },
  { id: 'reference_book', label: 'Reference Book' },
  { id: 'pharmacopoeia', label: 'Pharmacopoeia (IP / BP / USP)' },
  { id: 'practical_manual', label: 'Practical Manual' },
  { id: 'lab_manual', label: 'Laboratory Manual' },
  { id: 'academic_notes', label: 'Academic Notes' },
  { id: 'research_paper', label: 'Research Paper' },
  { id: 'official_syllabus', label: 'Official Syllabus Document' },
];

const SUBJECT_CODES = [
  '',
  'BP101T',
  'BP102T',
  'BP103T',
  'BP104T',
  'BP105T',
  'BP106T',
  'BP107P',
  'BP108P',
  'BP109P',
  'BP110P',
  'BP111P',
];

function formatBytes(bytes: number | null): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function CloudIngestionPanel({
  activeCategoryTab,
  activeDepartment,
  onOpenOriginalPdfPage,
}: CloudIngestionPanelProps) {
  const backendConfigured = pharmalabApi.isConfigured();

  const [documents, setDocuments] = useState<AcademicDocumentDto[]>([]);
  const [loadingDocs, setLoadingDocs] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [inspectingDocId, setInspectingDocId] = useState<string | null>(null);

  // Upload & Ingestion form state
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [title, setTitle] = useState('');
  const [documentType, setDocumentType] = useState<AcademicDocumentType>('textbook');
  const [department, setDepartment] = useState<BookDepartmentTag>('anatomy');
  const [subjectCode, setSubjectCode] = useState('BP104T');
  const [authors, setAuthors] = useState('');
  const [edition, setEdition] = useState('');
  const [sourceName, setSourceName] = useState('Uploaded Academic Textbook');
  const [licenseType, setLicenseType] = useState('Institutional / Personal Study');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Source-Based Academic Index Search (Book -> Chapter -> Section -> Topic -> Page)
  const [indexSearchQuery, setIndexSearchQuery] = useState('');
  const [indexSearching, setIndexSearching] = useState(false);
  const [searchHits, setSearchHits] = useState<DocumentSearchHitDto[] | null>(null);

  const fetchDocuments = useCallback(async () => {
    if (!backendConfigured) return;
    setLoadingDocs(true);
    setError(null);
    try {
      const res = await pharmalabApi.listDocuments({
        category: activeCategoryTab,
        department: activeDepartment === 'all' ? undefined : activeDepartment,
        limit: 50,
      });
      setDocuments(res.items);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to reach PharmaLab Cloud Document Repository.'
      );
    } finally {
      setLoadingDocs(false);
    }
  }, [backendConfigured, activeCategoryTab, activeDepartment]);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const file = fileInputRef.current?.files?.[0];
    if (!file) {
      setError('Select a PDF file first to upload to private R2 storage.');
      return;
    }

    setUploading(true);
    setError(null);
    setNotice(null);

    try {
      const effectiveTitle = title.trim() || file.name.replace(/\.pdf$/i, '');
      const result = await pharmalabApi.uploadDocumentPdf(
        file,
        file.name,
        {
          title: effectiveTitle,
          documentType,
          department: department === 'all' ? 'general' : department,
          subjectCode: subjectCode || undefined,
          authors: authors.trim() || undefined,
          edition: edition.trim() || undefined,
          sourceName: sourceName.trim() || undefined,
          licenseType: licenseType.trim() || undefined,
          accessLevel: 'private',
        },
        true
      );

      if ('job' in result) {
        setNotice(
          result.document.is_scanned_pdf === 1
            ? `"${result.document.title}" stored privately in R2. Scanned PDF detected (${result.document.page_count} pages) — server OCR is unavailable so text search is disabled cleanly.`
            : `Ingested "${result.document.title}": ${result.document.searchable_pages_count}/${result.document.page_count} searchable pages, ${result.chaptersCount} chapter(s), ${result.tablesCount} table(s), ${result.suggestedTopicsCount} syllabus link(s).`
        );
      } else {
        setNotice(`Uploaded "${result.document.title}" to private R2 storage.`);
      }

      setTitle('');
      setAuthors('');
      setEdition('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      setUploadOpen(false);
      await fetchDocuments();
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Cloud upload or PDF processing failed.'
      );
    } finally {
      setUploading(false);
    }
  };

  const handleRunIndexSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!indexSearchQuery.trim()) {
      setSearchHits(null);
      return;
    }
    setIndexSearching(true);
    setError(null);
    try {
      const res = await pharmalabApi.searchDocuments({
        q: indexSearchQuery.trim(),
        department: activeDepartment === 'all' ? undefined : activeDepartment,
        limit: 30,
      });
      setSearchHits(res.items);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Academic index search failed.'
      );
    } finally {
      setIndexSearching(false);
    }
  };

  const handleDeleteCloudDoc = async (doc: AcademicDocumentDto) => {
    setError(null);
    try {
      await pharmalabApi.deleteDocument(doc.id);
      setDocuments((prev) => prev.filter((d) => d.id !== doc.id));
      setNotice(`Removed "${doc.title}" from D1 and R2 storage.`);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to delete document.');
    }
  };

  if (!backendConfigured) {
    return (
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0">
            <CloudOff className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Cloud Document Ingestion Engine (R2 + D1) — Offline Local Mode
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
              <code className="font-mono">VITE_API_BASE_URL</code> is not configured in this browser session. You can continue using the full offline IndexedDB library below; when connected to your Cloudflare Worker backend, PDF uploads, server-side chapter/table extraction, and D1 syllabus indexing appear here automatically.
            </p>
          </div>
        </div>
      </section>
    );
  }

  if (inspectingDocId) {
    return (
      <CloudDocumentInspector
        documentId={inspectingDocId}
        onBack={() => setInspectingDocId(null)}
        onOpenOriginalPdfPage={onOpenOriginalPdfPage}
        onDocumentUpdated={(updated) =>
          setDocuments((prev) => prev.map((d) => (d.id === updated.id ? updated : d)))
        }
      />
    );
  }

  return (
    <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            <Cloud className="w-4 h-4" />
            <span>Cloudflare R2 + D1 Document Ingestion Engine</span>
          </div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Ingested Textbooks, Pharmacopoeias &amp; Source Index
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setUploadOpen((prev) => !prev)}
          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold inline-flex items-center gap-2 shrink-0"
        >
          <Upload className="w-4 h-4" />
          <span>{uploadOpen ? 'Close Cloud Upload' : 'Upload & Ingest PDF (R2)'}</span>
        </button>
      </div>

      {/* Upload Form */}
      {uploadOpen && (
        <form
          onSubmit={handleUploadSubmit}
          className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-emerald-500/35 space-y-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Document Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Tortora Principles of Anatomy"
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Document Category
              </label>
              <select
                value={documentType}
                onChange={(e) => setDocumentType(e.target.value as AcademicDocumentType)}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white"
              >
                {DOC_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Department
                </label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value as BookDepartmentTag)}
                  className="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white"
                >
                  {(Object.keys(BOOK_DEPARTMENT_LABELS) as BookDepartmentTag[]).map((d) => (
                    <option key={d} value={d}>
                      {BOOK_DEPARTMENT_LABELS[d].split(' (')[0]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Subject Code
                </label>
                <select
                  value={subjectCode}
                  onChange={(e) => setSubjectCode(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white"
                >
                  {SUBJECT_CODES.map((code) => (
                    <option key={code || 'none'} value={code}>
                      {code || 'General'}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <input
              type="text"
              value={authors}
              onChange={(e) => setAuthors(e.target.value)}
              placeholder="Authors (optional)"
              className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white"
            />
            <input
              type="text"
              value={edition}
              onChange={(e) => setEdition(e.target.value)}
              placeholder="Edition / Year"
              className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white"
            />
            <input
              type="text"
              value={sourceName}
              onChange={(e) => setSourceName(e.target.value)}
              placeholder="Source / Institution"
              className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white"
            />
            <input
              type="text"
              value={licenseType}
              onChange={(e) => setLicenseType(e.target.value)}
              placeholder="License / Attribution"
              className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              required
              className="text-xs text-slate-700 dark:text-slate-300 file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-slate-200 dark:file:bg-slate-800 file:text-slate-800 dark:file:text-slate-100"
            />
            <button
              type="submit"
              disabled={uploading}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
            >
              {uploading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Upload className="w-4 h-4" />
              )}
              <span>{uploading ? 'Uploading & Processing...' : 'Upload to Private R2 & Extract'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Alerts */}
      {error && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/35 text-xs text-rose-800 dark:text-rose-200 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/35 text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Cross-Document Academic Index Search */}
      <form onSubmit={handleRunIndexSearch} className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={indexSearchQuery}
            onChange={(e) => setIndexSearchQuery(e.target.value)}
            placeholder="Search indexed chapters, tables & paragraphs across ingested documents (e.g. Limit test arsenic, Nephron)..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white"
          />
        </div>
        <button
          type="submit"
          disabled={indexSearching}
          className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 hover:border-emerald-500/40 text-sm font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center gap-2 shrink-0"
        >
          {indexSearching ? (
            <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
          ) : (
            <FileSearch className="w-4 h-4 text-emerald-600" />
          )}
          <span>Search Source Index</span>
        </button>
      </form>

      {/* Academic Index Search Results */}
      {searchHits && (
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              Source-Based Academic Index Matches ({searchHits.length})
            </h3>
            <button
              type="button"
              onClick={() => setSearchHits(null)}
              className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
            >
              Clear Search Results
            </button>
          </div>
          {searchHits.length === 0 ? (
            <p className="text-xs text-slate-500">No indexed textbook sections matched that query.</p>
          ) : (
            <div className="space-y-2.5">
              {searchHits.map((hit) => (
                <div
                  key={hit.section_id}
                  className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-slate-900 dark:text-white">
                      {hit.document_title}
                      {hit.chapter_title ? ` → ${hit.chapter_title}` : ''}
                      {hit.heading && hit.heading !== hit.chapter_title ? ` → ${hit.heading}` : ''}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 tabular-nums">
                        Page {hit.page_number}
                      </span>
                      <button
                        type="button"
                        onClick={() => setInspectingDocId(hit.document_id)}
                        className="text-emerald-600 dark:text-emerald-400 font-semibold hover:underline"
                      >
                        Inspect Structure
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                    {hit.snippet}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {hit.content_origin.replace(/_/g, ' ')} ·{' '}
                    {hit.document_verification_status === 'verified'
                      ? 'Verified Source'
                      : 'Unverified Extraction'}
                    {hit.syllabus_subject_code ? ` · Syllabus: ${hit.syllabus_subject_code}` : ''}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Ingested Cloud Documents Grid */}
      {loadingDocs ? (
        <div className="py-8 flex items-center justify-center gap-2 text-sm text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
          <span>Loading documents from D1...</span>
        </div>
      ) : documents.length === 0 ? (
        <div className="p-6 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center text-xs text-slate-500 dark:text-slate-400">
          No cloud-ingested documents in this category yet. Use &ldquo;Upload &amp; Ingest PDF (R2)&rdquo; above to add a textbook, pharmacopoeia, or lab manual.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {documents.map((doc) => (
            <article
              key={doc.id}
              className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold">
                  <span className="text-emerald-700 dark:text-emerald-400 uppercase">
                    {doc.document_type.replace(/_/g, ' ')}
                    {doc.subject_code ? ` · ${doc.subject_code}` : ''}
                  </span>
                  <span className="text-slate-500 tabular-nums">
                    {formatBytes(doc.file_size_bytes)} · {doc.page_count}p
                  </span>
                </div>

                <div className="flex items-start gap-2.5">
                  <FileText className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white line-clamp-2">
                      {doc.title}
                    </h3>
                    <p className="text-xs text-slate-500 truncate">
                      {doc.authors || doc.file_name || doc.source_name || 'Private R2 document'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border ${
                      doc.verification_status === 'verified'
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                        : 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    {doc.verification_status === 'verified' ? (
                      <ShieldCheck className="w-3 h-3" />
                    ) : (
                      <ShieldAlert className="w-3 h-3" />
                    )}
                    <span>{doc.verification_status}</span>
                  </span>
                  <span className="text-slate-500">
                    Status: {doc.processing_status.replace(/_/g, ' ')} ({doc.searchable_pages_count}/
                    {doc.page_count} indexed)
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleDeleteCloudDoc(doc)}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-rose-600 hover:border-rose-500/40"
                    aria-label={`Delete ${doc.title}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setInspectingDocId(doc.id)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-emerald-500/40 text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    Inspect Chapters &amp; Text
                  </button>
                </div>

                {doc.r2_object_key && (
                  <button
                    type="button"
                    onClick={() => onOpenOriginalPdfPage(doc, 1)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Open PDF</span>
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
