import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  FlaskConical,
  Images,
  Layers,
  Loader2,
  Microscope,
  NotebookPen,
  RefreshCw,
  Scale,
  ShieldCheck,
  Sparkles,
  Table as TableIcon
} from 'lucide-react';
import { useLibraryNavigation } from '../../context/LibraryNavigationContext';
import type {
  GroundedExplanationStatementDto,
  GroundedStatementCitationDto
} from '../../services/api/types';
import {
  loadTopicSourceGroundedBundle,
  type TopicSourceKnowledgeBundle
} from '../knowledge-library/sourceKnowledgeEngine';
import type { SyllabusProfile, SyllabusSubjectNode, SyllabusTopicNode } from './types';

interface SourceGroundedStudyPanelProps {
  syllabus: SyllabusProfile;
  subject: SyllabusSubjectNode;
  topic: SyllabusTopicNode;
}

type ExplanationModeKey =
  | 'simplified'
  | 'detailed'
  | 'definitions'
  | 'mechanisms'
  | 'classifications'
  | 'importantExamConcepts'
  | 'tables';

type PanelSectionTab = 'explanations' | 'sources' | 'compare' | 'practical';

const EXPLANATION_MODES: Array<{ id: ExplanationModeKey; label: string }> = [
  { id: 'simplified', label: 'Simplified' },
  { id: 'detailed', label: 'Detailed' },
  { id: 'definitions', label: 'Definitions' },
  { id: 'mechanisms', label: 'Mechanisms' },
  { id: 'classifications', label: 'Classifications' },
  { id: 'importantExamConcepts', label: 'Exam Concepts' },
  { id: 'tables', label: 'Tables' }
];

export default function SourceGroundedStudyPanel({
  syllabus,
  subject,
  topic
}: SourceGroundedStudyPanelProps) {
  const {
    openKnowledgeLibrary,
    openPracticalStudio,
    openHistologyLab,
    openVisualLibrary
  } = useLibraryNavigation();

  const [bundle, setBundle] = useState<TopicSourceKnowledgeBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [aiLoading, setAiLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activePanelTab, setActivePanelTab] = useState<PanelSectionTab>('explanations');
  const [explanationMode, setExplanationMode] = useState<ExplanationModeKey>('simplified');
  const [selectedDocFilter, setSelectedDocFilter] = useState<string[]>([]);

  const loadGroundedKnowledge = useCallback(
    async (withAiSynthesis = false, docIds?: string[]) => {
      if (withAiSynthesis) {
        setAiLoading(true);
      } else {
        setLoading(true);
      }
      setError(null);

      try {
        const res = await loadTopicSourceGroundedBundle({
          course: syllabus.course || 'B.Pharm',
          subject,
          topic,
          includeAiSynthesis: withAiSynthesis,
          selectedDocumentIds: docIds && docIds.length > 0 ? docIds : undefined
        });
        setBundle(res);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to retrieve source-grounded academic references for this topic.'
        );
      } finally {
        setLoading(false);
        setAiLoading(false);
      }
    },
    [syllabus.course, subject, topic]
  );

  useEffect(() => {
    setSelectedDocFilter([]);
    loadGroundedKnowledge(false);
  }, [topic.id, subject.code, loadGroundedKnowledge]);

  const handleOpenCitation = (cit: { sourceDocumentId: string; pageNumber: number }) => {
    if (cit.sourceDocumentId.startsWith('doc_')) {
      openKnowledgeLibrary({
        cloudDocumentId: cit.sourceDocumentId,
        pageNumber: cit.pageNumber
      });
    } else {
      openKnowledgeLibrary({
        bookId: cit.sourceDocumentId,
        pageNumber: cit.pageNumber,
        searchQuery: topic.title
      });
    }
  };

  const renderCitationBadge = (cit: GroundedStatementCitationDto, idx: number) => (
    <button
      key={`${cit.sourceDocumentId}_${cit.pageNumber}_${idx}`}
      type="button"
      onClick={() => handleOpenCitation(cit)}
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 text-emerald-800 dark:text-emerald-300 text-[11px] font-medium transition-colors"
      title={`Open ${cit.documentTitle} at Page ${cit.pageNumber} (${cit.sourceDocumentId})`}
    >
      <span>
        {cit.documentTitle}
        {cit.edition ? `, ${cit.edition}` : ''}
        {cit.chapterTitle ? ` · ${cit.chapterTitle}` : ''} · p.{cit.pageNumber}
      </span>
      <ExternalLink className="w-3 h-3 shrink-0" />
    </button>
  );

  const renderStatements = (items: GroundedExplanationStatementDto[], emptyMsg: string) => {
    if (items.length === 0) {
      return (
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
          {emptyMsg}
        </div>
      );
    }

    return (
      <div className="space-y-2.5">
        {items.map((item, idx) => (
          <div
            key={idx}
            className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2"
          >
            <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
              {item.text}
            </p>
            {item.citations.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {item.citations.map((cit, cIdx) => renderCitationBadge(cit, cIdx))}
              </div>
            )}
          </div>
        ))}
      </div>
    );
  };

  const toggleBookFilter = (docId: string) => {
    setSelectedDocFilter((prev) =>
      prev.includes(docId) ? prev.filter((id) => id !== docId) : [...prev, docId]
    );
  };

  return (
    <section className="bg-white dark:bg-slate-900 border border-emerald-500/35 rounded-2xl p-5 space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Source-Grounded Knowledge &amp; Textbooks</span>
            </h2>
            {bundle && (
              <span
                className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${
                  bundle.explanationBundle.groundingStatus === 'grounded'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                    : bundle.explanationBundle.groundingStatus === 'partial'
                      ? 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300'
                      : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {bundle.explanationBundle.groundingStatus === 'grounded'
                  ? `Grounded (${bundle.explanationBundle.sourcesUsedCount} sources)`
                  : bundle.explanationBundle.groundingStatus === 'partial'
                    ? `Partial Grounding (${bundle.explanationBundle.sourcesUsedCount} source)`
                    : 'Insufficient Uploaded Sources'}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Passages, multi-book explanations, and real laboratory links derived strictly from indexed textbooks, pharmacopoeias, manuals, and PharmaLab practicals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {bundle?.explanationBundle.externalAiAvailable && bundle.passages.length > 0 && (
            <button
              type="button"
              onClick={() => loadGroundedKnowledge(true, selectedDocFilter)}
              disabled={aiLoading || loading}
              className="min-h-[34px] px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              {aiLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              <span>
                {bundle.explanationBundle.synthesisMode === 'gemini_ai_grounded'
                  ? 'Refresh AI Synthesis'
                  : 'Synthesize With Cited AI'}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={() => loadGroundedKnowledge(false, selectedDocFilter)}
            disabled={loading}
            className="min-h-[34px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-emerald-500/50 inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() =>
              openKnowledgeLibrary({ initialTab: 'search', searchQuery: topic.title })
            }
            className="min-h-[34px] px-3 py-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-xs font-semibold text-emerald-800 dark:text-emerald-300 inline-flex items-center gap-1.5"
          >
            <span>Open Search Hub</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 dark:border-slate-800 pb-3">
        {[
          {
            id: 'explanations' as const,
            label: 'Academic Explanations',
            icon: <BookOpen className="w-3.5 h-3.5" />
          },
          {
            id: 'sources' as const,
            label: `Matched Books & Passages (${bundle?.passages.length ?? 0})`,
            icon: <Layers className="w-3.5 h-3.5" />
          },
          {
            id: 'compare' as const,
            label: `Compare Books (${bundle?.matchedBooks.length ?? 0})`,
            icon: <Scale className="w-3.5 h-3.5" />
          },
          {
            id: 'practical' as const,
            label: 'Practical & Lab Connections',
            icon: <FlaskConical className="w-3.5 h-3.5" />
          }
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActivePanelTab(tab.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
              activePanelTab === tab.id
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-100 dark:bg-slate-950 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {loading && (
        <div className="py-8 text-center space-y-2">
          <Loader2 className="w-6 h-6 animate-spin text-emerald-600 dark:text-emerald-400 mx-auto" />
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Retrieving textbook passages, page references, and connected lab records for &ldquo;{topic.title}&rdquo;...
          </p>
        </div>
      )}

      {!loading && error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/35 text-xs text-rose-900 dark:text-rose-200 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {!loading && bundle && (
        <>
          {/* Honest Limitations Banner */}
          {(bundle.explanationBundle.limitations.length > 0 || bundle.cloudError) && (
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-1 text-xs text-amber-900 dark:text-amber-200">
              {bundle.cloudError && (
                <p className="font-semibold">
                  Offline Fallback Active: {bundle.cloudError}
                </p>
              )}
              {bundle.explanationBundle.limitations.slice(0, 4).map((lim, i) => (
                <p key={i}>• {lim}</p>
              ))}
            </div>
          )}

          {/* TAB 1: Academic Explanations */}
          {activePanelTab === 'explanations' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {EXPLANATION_MODES.map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setExplanationMode(mode.id)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                        explanationMode === mode.id
                          ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-800 dark:text-emerald-300'
                          : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Mode:{' '}
                  {bundle.explanationBundle.synthesisMode === 'gemini_ai_grounded'
                    ? 'AI-Grounded Over Retrieved Excerpts'
                    : bundle.explanationBundle.synthesisMode === 'deterministic_extractive'
                      ? 'Direct Extractive From Indexed Sources'
                      : 'Insufficient Sources'}
                </span>
              </div>

              {explanationMode === 'simplified' &&
                renderStatements(
                  bundle.explanationBundle.simplified,
                  'No indexed textbook paragraphs found for simplified summary. Upload relevant textbooks in Knowledge Library.'
                )}

              {explanationMode === 'detailed' &&
                renderStatements(
                  bundle.explanationBundle.detailed,
                  'No detailed source excerpts matched this topic yet.'
                )}

              {explanationMode === 'definitions' &&
                renderStatements(
                  bundle.explanationBundle.definitions,
                  'No explicit verbatim definition sentences matched across indexed sources for this topic.'
                )}

              {explanationMode === 'mechanisms' &&
                renderStatements(
                  bundle.explanationBundle.mechanisms,
                  'No mechanism or principle statements matched across indexed sources for this topic.'
                )}

              {explanationMode === 'classifications' &&
                renderStatements(
                  bundle.explanationBundle.classifications,
                  'No structured classification statements matched across indexed sources for this topic.'
                )}

              {explanationMode === 'importantExamConcepts' &&
                renderStatements(
                  bundle.explanationBundle.importantExamConcepts,
                  'No high-yield exam concepts or quantitative limits matched across indexed sources.'
                )}

              {explanationMode === 'tables' && (
                <div className="space-y-3">
                  {bundle.explanationBundle.structuredTables.length === 0 ? (
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
                      No extracted tables matched this topic in uploaded PDFs.
                    </div>
                  ) : (
                    bundle.explanationBundle.structuredTables.map((tbl, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                            <TableIcon className="w-3.5 h-3.5 text-emerald-600" />
                            <span>{tbl.caption || `${tbl.documentTitle} Table`}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              handleOpenCitation({
                                sourceDocumentId: tbl.documentId,
                                pageNumber: tbl.pageNumber
                              })
                            }
                            className="text-emerald-700 dark:text-emerald-400 font-semibold hover:underline"
                          >
                            {tbl.documentTitle} · p.{tbl.pageNumber}
                          </button>
                        </div>
                        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900">
                          <table className="w-full text-xs text-left">
                            <thead className="bg-slate-50 dark:bg-slate-950">
                              <tr>
                                {tbl.headers.map((h, i) => (
                                  <th key={i} className="px-3 py-2 font-semibold border-b border-slate-200 dark:border-slate-800">
                                    {h}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                              {tbl.rows.map((r, rIdx) => (
                                <tr key={rIdx}>
                                  {tbl.headers.map((_, cIdx) => (
                                    <td key={cIdx} className="px-3 py-1.5">
                                      {r[cIdx] || '—'}
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: Matched Reference Books & Passages */}
          {activePanelTab === 'sources' && (
            <div className="space-y-4">
              {bundle.matchedBooks.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Relevant Reference Materials ({bundle.matchedBooks.length})
                    </p>
                    {selectedDocFilter.length > 0 && (
                      <button
                        type="button"
                        onClick={() => loadGroundedKnowledge(false, selectedDocFilter)}
                        className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                      >
                        Apply Selected Book Filter ({selectedDocFilter.length})
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {bundle.matchedBooks.map((book) => (
                      <div
                        key={book.documentId}
                        className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <label className="flex items-start gap-2 cursor-pointer min-w-0">
                            <input
                              type="checkbox"
                              checked={selectedDocFilter.includes(book.documentId)}
                              onChange={() => toggleBookFilter(book.documentId)}
                              className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                {book.title}
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                {book.authors || 'Author unlisted'}
                                {book.edition ? ` · ${book.edition}` : ''} · {book.storageOrigin === 'cloud_r2' ? 'Cloud R2' : 'Local IndexedDB'}
                              </p>
                            </div>
                          </label>
                        </div>
                        {book.matchedChapters.length > 0 && (
                          <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                            Chapters: {book.matchedChapters.slice(0, 2).join(', ')}
                          </p>
                        )}
                        <div className="flex flex-wrap gap-1">
                          {book.matchedPages.slice(0, 6).map((pg) => (
                            <button
                              key={pg}
                              type="button"
                              onClick={() =>
                                handleOpenCitation({
                                  sourceDocumentId: book.documentId,
                                  pageNumber: pg
                                })
                              }
                              className="px-2 py-0.5 rounded bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold tabular-nums"
                            >
                              p.{pg}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {bundle.passages.length === 0 ? (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-2">
                  <p>No uploaded textbook or manual passages matched &ldquo;{topic.title}&rdquo;.</p>
                  <button
                    type="button"
                    onClick={() => openKnowledgeLibrary({ initialTab: 'library' })}
                    className="text-emerald-700 dark:text-emerald-400 font-semibold hover:underline"
                  >
                    Upload &amp; Process Textbooks in Knowledge Library →
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {bundle.passages.slice(0, 10).map((p) => (
                    <div
                      key={p.passageId}
                      className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                          {p.verificationStatus === 'verified' ? (
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5 text-slate-400" />
                          )}
                          <span>
                            {p.documentTitle}
                            {p.edition ? ` (${p.edition})` : ''}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            handleOpenCitation({
                              sourceDocumentId: p.sourceDocumentId,
                              pageNumber: p.pageNumber
                            })
                          }
                          className="text-emerald-700 dark:text-emerald-400 font-semibold hover:underline inline-flex items-center gap-1"
                        >
                          <span>Open PDF p.{p.pageNumber}</span>
                          <ExternalLink className="w-3 h-3" />
                        </button>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Author: {p.authors || 'Not recorded'} · Chapter: {p.chapterTitle || 'General'} · Section: {p.sectionHeading || p.sectionType} · ID: {p.sourceDocumentId}
                      </p>
                      <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                        {p.fullExcerpt.slice(0, 520)}
                        {p.fullExcerpt.length > 520 ? '…' : ''}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: Multi-Source Comparison */}
          {activePanelTab === 'compare' && (
            <div className="space-y-3">
              {!bundle.multiSourceComparison.comparable ? (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
                  {bundle.multiSourceComparison.limitationNotice ||
                    'At least two indexed books matching this topic are required for side-by-side comparison.'}
                </div>
              ) : (
                <>
                  {bundle.multiSourceComparison.sharedConcepts.length > 0 && (
                    <div className="p-3 rounded-xl bg-emerald-500/5 border border-emerald-500/20 text-xs">
                      <span className="font-semibold text-emerald-800 dark:text-emerald-300">
                        Agreed Concepts:{' '}
                      </span>
                      <span className="text-slate-700 dark:text-slate-300">
                        {bundle.multiSourceComparison.sharedConcepts.join(', ')}
                      </span>
                    </div>
                  )}

                  {bundle.multiSourceComparison.differencesDetected.map((diff, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs space-y-1.5"
                    >
                      <p className="font-bold text-slate-900 dark:text-white">{diff.aspect}</p>
                      <p className="text-slate-600 dark:text-slate-400">{diff.summary}</p>
                      <ul className="space-y-1 pt-0.5">
                        {diff.sourcePositions.map((pos) => (
                          <li key={`${pos.documentId}_${pos.pageNumber}`} className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                handleOpenCitation({
                                  sourceDocumentId: pos.documentId,
                                  pageNumber: pos.pageNumber
                                })
                              }
                              className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                            >
                              {pos.documentTitle}
                              {pos.edition ? ` (${pos.edition})` : ''} · p.{pos.pageNumber}:
                            </button>
                            <span className="text-slate-700 dark:text-slate-300">{pos.detail}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {bundle.multiSourceComparison.sources.map((src) => (
                      <div
                        key={src.documentId}
                        className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2"
                      >
                        <div>
                          <p className="text-xs font-bold text-slate-900 dark:text-white">
                            {src.documentTitle}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {src.authors || 'Unknown author'}
                            {src.edition ? ` · ${src.edition}` : ''} · {src.verificationStatus}
                          </p>
                        </div>
                        {src.keyExcerpts.map((ex, i) => (
                          <div key={i} className="border-t border-slate-200 dark:border-slate-800 pt-2 text-xs space-y-1">
                            <button
                              type="button"
                              onClick={() =>
                                handleOpenCitation({
                                  sourceDocumentId: src.documentId,
                                  pageNumber: ex.pageNumber
                                })
                              }
                              className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                            >
                              {ex.chapterTitle ? `${ex.chapterTitle} · ` : ''}Page {ex.pageNumber} ↗
                            </button>
                            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                              {ex.excerpt}
                            </p>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB 4: Genuine Practical & Laboratory Connections */}
          {activePanelTab === 'practical' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Practical Experiments */}
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                <p className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <FlaskConical className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Connected Practicals ({bundle.practicalConnections.experiments.length})</span>
                </p>
                {bundle.practicalConnections.experiments.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    No matching practical experiment mapped directly to this topic.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {bundle.practicalConnections.experiments.map((exp) => (
                      <div key={exp.id} className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                          {exp.subjectCode}: {exp.syllabusExperimentTitle}
                        </span>
                        <button
                          type="button"
                          onClick={() => openPracticalStudio({ experimentId: exp.id, mode: 'learn' })}
                          className="text-emerald-700 dark:text-emerald-400 font-semibold hover:underline shrink-0"
                        >
                          Open Lab
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Histology Microscope Slides */}
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                <p className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Microscope className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Histology &amp; Microscopy Slides ({bundle.practicalConnections.histologySlides.length})</span>
                </p>
                {bundle.practicalConnections.histologySlides.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    No histology specimen directly matches this topic.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {bundle.practicalConnections.histologySlides.map((slide) => (
                      <div key={slide.id} className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                          {slide.organName} · {slide.tissueName} ({slide.stain})
                        </span>
                        <button
                          type="button"
                          onClick={() => openHistologyLab({ specimenId: slide.id, mode: 'learn' })}
                          className="text-emerald-700 dark:text-emerald-400 font-semibold hover:underline shrink-0"
                        >
                          Inspect Slide
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Lab Apparatus Visuals */}
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                <p className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Images className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Laboratory Apparatus Visuals ({bundle.practicalConnections.apparatusVisuals.length})</span>
                </p>
                {bundle.practicalConnections.apparatusVisuals.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    No local apparatus diagram linked to this topic yet.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {bundle.practicalConnections.apparatusVisuals.map((vis) => (
                      <div key={vis.id} className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                          {vis.title}
                        </span>
                        <button
                          type="button"
                          onClick={() => openVisualLibrary({ visualId: vis.id })}
                          className="text-emerald-700 dark:text-emerald-400 font-semibold hover:underline shrink-0"
                        >
                          View Plate
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Saved Student Observation Records + Practical Manuals */}
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                <p className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <NotebookPen className="w-3.5 h-3.5 text-emerald-600" />
                  <span>
                    Observation Records &amp; Lab Manuals (
                    {bundle.practicalConnections.observationRecords.length +
                      bundle.practicalConnections.practicalManuals.length}
                    )
                  </span>
                </p>
                {bundle.practicalConnections.observationRecords.length === 0 &&
                bundle.practicalConnections.practicalManuals.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    No saved student observation records or indexed practical manuals matched this topic.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {bundle.practicalConnections.observationRecords.map((rec) => (
                      <div key={rec.experimentId} className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                          Record: {rec.experimentTitle} ({rec.rowsCount} rows · {rec.completionStatus})
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            openPracticalStudio({ experimentId: rec.experimentId, mode: 'notebook' })
                          }
                          className="text-emerald-700 dark:text-emerald-400 font-semibold hover:underline shrink-0"
                        >
                          Open Record
                        </button>
                      </div>
                    ))}
                    {bundle.practicalConnections.practicalManuals.map((man) => (
                      <div key={man.documentId} className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-slate-800 dark:text-slate-200 truncate flex items-center gap-1">
                          <ClipboardList className="w-3 h-3 shrink-0 text-emerald-600" />
                          <span>
                            {man.title}
                            {man.edition ? ` (${man.edition})` : ''}
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handleOpenCitation({
                              sourceDocumentId: man.documentId,
                              pageNumber: man.pageNumber || 1
                            })
                          }
                          className="text-emerald-700 dark:text-emerald-400 font-semibold hover:underline shrink-0"
                        >
                          Manual p.{man.pageNumber || 1}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
