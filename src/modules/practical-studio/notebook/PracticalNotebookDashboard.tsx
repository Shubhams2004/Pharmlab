import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Clock,
  HardDrive,
  NotebookPen,
  Printer,
  Search
} from 'lucide-react';
import { PracticalSemesterId } from '../../coverage-analyzer/practicalTypes';
import { resolvePracticalAuditLookupKey } from '../practicalDb';
import { StandardizedPracticalRecord, StudentPracticalNotebook } from '../types';
import { getNotebookStorageStats } from './practicalNotebookDb';
import { buildAllResolvedNotebookDocs } from './practicalNotebookEngine';
import {
  DigitalPracticalNotebookRecord,
  NotebookDashboardStats,
  NotebookRecordStatus,
  ResolvedNotebookDocument
} from './practicalNotebookTypes';

interface Props {
  savedMasterRecords: Record<string, StandardizedPracticalRecord>;
  storedNotebooks: Record<string, StudentPracticalNotebook | DigitalPracticalNotebookRecord>;
  onOpenEditor: (catalogEntryId: string) => void;
  onPrintSubjectNotebook: (subjectCode: string, docs: ResolvedNotebookDocument[]) => void;
  onPrintSingleRecord: (doc: ResolvedNotebookDocument) => void;
}

const STATUS_LABELS: Record<NotebookRecordStatus, string> = {
  not_started: 'Not Started',
  draft: 'Draft',
  in_progress: 'In Progress',
  completed: 'Completed',
  needs_revision: 'Needs Revision'
};

export default function PracticalNotebookDashboard({
  savedMasterRecords,
  storedNotebooks,
  onOpenEditor,
  onPrintSubjectNotebook,
  onPrintSingleRecord
}: Props) {
  const [search, setSearch] = useState('');
  const [semesterFilter, setSemesterFilter] = useState<PracticalSemesterId | 'all'>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<NotebookRecordStatus | 'all'>('all');
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);

  const allDocs = useMemo(
    () => buildAllResolvedNotebookDocs(savedMasterRecords, storedNotebooks, resolvePracticalAuditLookupKey),
    [savedMasterRecords, storedNotebooks]
  );

  const stats: NotebookDashboardStats = useMemo(() => {
    let started = 0;
    let notStarted = 0;
    let draft = 0;
    let inProgress = 0;
    let completed = 0;
    let academicallyVerified = 0;
    let selfReportedOnly = 0;
    let needsRevision = 0;
    let totalObs = 0;
    let simObs = 0;
    let bookmarked = 0;

    for (const d of allDocs) {
      const nb = d.notebook;
      if (nb.notebookStatus === 'not_started') notStarted += 1;
      else started += 1;
      if (nb.notebookStatus === 'draft') draft += 1;
      if (nb.notebookStatus === 'in_progress') inProgress += 1;
      if (nb.notebookStatus === 'completed') {
        completed += 1;
        if (nb.completionBasis === 'academically_verified') academicallyVerified += 1;
        else selfReportedOnly += 1;
      }
      if (nb.notebookStatus === 'needs_revision') needsRevision += 1;
      if (nb.bookmarked) bookmarked += 1;
      totalObs += nb.richObservationRows.length;
      simObs += nb.richObservationRows.filter((r) => r.origin === 'simulated').length;
    }

    return {
      totalCatalogPracticals: allDocs.length,
      startedOrCreatedCount: started,
      notStartedCount: notStarted,
      draftCount: draft,
      inProgressCount: inProgress,
      completedCount: completed,
      academicallyVerifiedCount: academicallyVerified,
      selfReportedOnlyCount: selfReportedOnly,
      needsRevisionCount: needsRevision,
      totalObservationsLogged: totalObs,
      simulatedObservationsImported: simObs,
      bookmarkedCount: bookmarked
    };
  }, [allDocs]);

  const storageStats = useMemo(() => getNotebookStorageStats(), [storedNotebooks]);

  const recentlyEditedDocs = useMemo(() => {
    return allDocs
      .filter((d) => d.notebook.notebookStatus !== 'not_started')
      .sort((a, b) => (b.notebook.lastSavedAt || 0) - (a.notebook.lastSavedAt || 0))
      .slice(0, 4);
  }, [allDocs]);

  const subjectOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const d of allDocs) {
      if (semesterFilter !== 'all' && d.entry.semesterId !== semesterFilter) continue;
      if (!map.has(d.entry.subjectCode)) {
        map.set(d.entry.subjectCode, d.entry.subjectTitle);
      }
    }
    return Array.from(map.entries()).map(([code, title]) => ({ code, title }));
  }, [allDocs, semesterFilter]);

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allDocs.filter((d) => {
      if (semesterFilter !== 'all' && d.entry.semesterId !== semesterFilter) return false;
      if (subjectFilter !== 'all' && d.entry.subjectCode !== subjectFilter) return false;
      if (statusFilter !== 'all' && d.notebook.notebookStatus !== statusFilter) return false;
      if (bookmarkedOnly && !d.notebook.bookmarked) return false;
      if (!q) return true;
      return (
        d.master.title.toLowerCase().includes(q) ||
        d.entry.subjectCode.toLowerCase().includes(q) ||
        d.entry.subjectTitle.toLowerCase().includes(q) ||
        d.notebook.studentResultText.toLowerCase().includes(q)
      );
    });
  }, [allDocs, semesterFilter, subjectFilter, statusFilter, bookmarkedOnly, search]);

  // Hierarchical grouping: Semester -> Subject -> Practical Records
  const groupedHierarchy = useMemo(() => {
    const semMap = new Map<
      string,
      {
        semesterLabel: string;
        subjects: Map<string, { subjectCode: string; subjectTitle: string; docs: typeof filteredDocs }>;
      }
    >();

    for (const doc of filteredDocs) {
      if (!semMap.has(doc.entry.semesterId)) {
        semMap.set(doc.entry.semesterId, {
          semesterLabel: doc.entry.semesterLabel,
          subjects: new Map()
        });
      }
      const semGroup = semMap.get(doc.entry.semesterId)!;
      if (!semGroup.subjects.has(doc.entry.subjectCode)) {
        semGroup.subjects.set(doc.entry.subjectCode, {
          subjectCode: doc.entry.subjectCode,
          subjectTitle: doc.entry.subjectTitle,
          docs: []
        });
      }
      semGroup.subjects.get(doc.entry.subjectCode)!.docs.push(doc);
    }

    return Array.from(semMap.entries());
  }, [filteredDocs]);

  return (
    <div className="space-y-6">
      {/* Overview Statistics */}
      <section className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">Active Notebook Records</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {stats.startedOrCreatedCount}{' '}
            <span className="text-xs font-normal text-slate-500">/ {stats.totalCatalogPracticals}</span>
          </p>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">Completed Records</p>
          <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
            {stats.completedCount}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            {stats.academicallyVerifiedCount} verified · {stats.selfReportedOnlyCount} self-reported
          </p>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">Draft &amp; In Progress</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {stats.draftCount + stats.inProgressCount}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            {stats.needsRevisionCount} needing revision
          </p>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">Observations Logged</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {stats.totalObservationsLogged}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            {stats.simulatedObservationsImported} imported from P5.4 sims
          </p>
        </div>

        <div className="col-span-2 lg:col-span-1 p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
            <HardDrive className="w-3.5 h-3.5" />
            <span>Local Storage</span>
          </p>
          <p className="text-lg font-bold text-slate-900 dark:text-white tabular-nums">
            {(storageStats.estimatedLocalStorageBytes / 1024).toFixed(1)} KB
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Browser-only IndexedDB + localStorage (export PDF/JSON for backup)
          </p>
        </div>
      </section>

      {/* Recently Edited / Continue Editing */}
      {recentlyEditedDocs.length > 0 && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Continue Editing Recent Practical Records</span>
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {recentlyEditedDocs.map((doc) => (
              <div
                key={`recent_${doc.notebook.recordId}`}
                className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {doc.entry.subjectCode} · {STATUS_LABELS[doc.notebook.notebookStatus]} · Edited{' '}
                    {new Date(doc.notebook.lastSavedAt).toLocaleDateString()}
                  </p>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {doc.master.title}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenEditor(doc.entry.id)}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1 shrink-0"
                >
                  <span>Continue</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Search & Filter Controls */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search practical records by experiment title, subject code, or written result..."
              className="w-full min-h-[42px] pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              aria-label="Filter by semester"
              value={semesterFilter}
              onChange={(e) => {
                setSemesterFilter(e.target.value as PracticalSemesterId | 'all');
                setSubjectFilter('all');
              }}
              className="min-h-[42px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100"
            >
              <option value="all">All Semesters (I–VIII)</option>
              <option value="sem_1">Semester I</option>
              <option value="sem_2">Semester II</option>
              <option value="sem_3">Semester III</option>
              <option value="sem_4">Semester IV</option>
              <option value="sem_5">Semester V</option>
              <option value="sem_6">Semester VI</option>
              <option value="sem_7">Semester VII</option>
              <option value="sem_8">Semester VIII</option>
            </select>

            <select
              aria-label="Filter by subject"
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="min-h-[42px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100"
            >
              <option value="all">All Subjects</option>
              {subjectOptions.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.code} — {s.title}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by record status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as NotebookRecordStatus | 'all')}
              className="min-h-[42px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100"
            >
              <option value="all">All Statuses</option>
              <option value="not_started">Not Started</option>
              <option value="draft">Draft</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="needs_revision">Needs Revision</option>
            </select>

            <button
              type="button"
              onClick={() => setBookmarkedOnly((v) => !v)}
              className={`min-h-[42px] px-3 py-2 rounded-xl border font-semibold inline-flex items-center gap-1.5 ${
                bookmarkedOnly
                  ? 'bg-emerald-600 border-emerald-600 text-white'
                  : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>Bookmarked ({stats.bookmarkedCount})</span>
            </button>
          </div>
        </div>
      </section>

      {/* Hierarchical Organization: Semester -> Subject -> Practical Record */}
      {groupedHierarchy.length === 0 ? (
        <div className="p-8 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-center text-sm text-slate-500 dark:text-slate-400">
          No practical records match your active search or filters.
        </div>
      ) : (
        <div className="space-y-6">
          {groupedHierarchy.map(([semId, semGroup]) => (
            <section key={semId} className="space-y-4">
              <div className="flex items-baseline justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {semGroup.semesterLabel}
                </h3>
                <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {Array.from(semGroup.subjects.values()).reduce((sum, s) => sum + s.docs.length, 0)} practicals
                </span>
              </div>

              {Array.from(semGroup.subjects.values()).map((subj) => {
                const completedSubj = subj.docs.filter((d) => d.notebook.notebookStatus === 'completed').length;
                return (
                  <div
                    key={subj.subjectCode}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-slate-100 dark:border-slate-800">
                      <div className="space-y-0.5">
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                          {subj.subjectCode} — {subj.subjectTitle}
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          {completedSubj}/{subj.docs.length} practical records completed
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          onPrintSubjectNotebook(
                            subj.subjectCode,
                            subj.docs.map((d) => ({
                              record: d.notebook,
                              master: d.master,
                              effectiveSections: d.effective
                            }))
                          )
                        }
                        className="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-emerald-500 inline-flex items-center gap-1.5"
                      >
                        <Printer className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        <span>Print Subject Notebook ({subj.docs.length})</span>
                      </button>
                    </div>

                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      {subj.docs.map((doc) => {
                        const nb = doc.notebook;
                        const isDone = nb.notebookStatus === 'completed';
                        return (
                          <div
                            key={doc.entry.id}
                            className="py-3 first:pt-0 last:pb-0 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                          >
                            <div className="space-y-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                                <span
                                  className={`font-semibold ${
                                    isDone
                                      ? 'text-emerald-700 dark:text-emerald-400'
                                      : nb.notebookStatus === 'needs_revision'
                                      ? 'text-rose-600 dark:text-rose-400'
                                      : 'text-slate-700 dark:text-slate-300'
                                  }`}
                                >
                                  {STATUS_LABELS[nb.notebookStatus]}
                                  {isDone
                                    ? nb.completionBasis === 'academically_verified'
                                      ? ' (Verified)'
                                      : ' (Self-reported)'
                                    : ''}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="tabular-nums">
                                  {nb.richObservationRows.length} obs rows
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="tabular-nums">
                                  {nb.revisions.length} revisions
                                </span>
                                {doc.hasLinkedSims && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="text-teal-700 dark:text-teal-300 font-medium">
                                      P5.4 Sim Linked
                                    </span>
                                  </>
                                )}
                              </div>
                              <p className="text-sm font-semibold text-slate-900 dark:text-white leading-snug">
                                {doc.master.title}
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  onPrintSingleRecord({
                                    record: nb,
                                    master: doc.master,
                                    effectiveSections: doc.effective
                                  })
                                }
                                className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-emerald-500 inline-flex items-center gap-1"
                              >
                                <Printer className="w-3.5 h-3.5" />
                                <span>Print</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onOpenEditor(doc.entry.id)}
                                className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                              >
                                {isDone ? (
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                ) : (
                                  <NotebookPen className="w-3.5 h-3.5" />
                                )}
                                <span>
                                  {nb.notebookStatus === 'not_started'
                                    ? 'Create & Edit Record'
                                    : 'Open Record'}
                                </span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
