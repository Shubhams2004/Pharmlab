import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  FileCheck2,
  FlaskConical,
  GitBranch,
  Layers,
  ListOrdered,
  RefreshCw,
  Search,
  ShieldAlert
} from 'lucide-react';
import { useLibraryNavigation } from '../../context/LibraryNavigationContext';
import PracticalSimulationGapPanel from '../practical-studio/simulation/PracticalSimulationGapPanel';
import PracticalVisualGapPanel from '../practical-studio/visual/PracticalVisualGapPanel';
import { dispatchGapAction } from './actionDispatcher';
import { runPracticalSyllabusAudit } from './practicalAuditEngine';
import { PRACTICAL_PRIORITY_TIERS } from './practicalCatalog';
import {
  PracticalAuditItem,
  PracticalAuditReport,
  PracticalAuditStatus,
  PracticalCategory,
  PracticalPriorityTier,
  PracticalSemesterId
} from './practicalTypes';
import { CoverageAuditReport } from './types';
import { MetricBar } from './uiHelpers';

interface PracticalAuditPanelProps {
  coverageReport?: CoverageAuditReport | null;
}

type PracticalSubView =
  | 'dashboard'
  | 'matrix'
  | 'missing_duplicates'
  | 'priority_queue'
  | 'visual_gaps'
  | 'sim_gaps';

const STATUS_STYLE_MAP: Record<PracticalAuditStatus, string> = {
  'Syllabus Aligned':
    'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/70',
  'Syllabus Alignment Needs Verification':
    'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/70',
  'Missing Experiment':
    'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/70',
  'Content Incomplete':
    'bg-orange-50 dark:bg-orange-950/50 text-orange-700 dark:text-orange-300 border-orange-200 dark:border-orange-800/70',
  'Content Adequate':
    'bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-800/70',
  'Duplicate Experiment':
    'bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800/70',
  'Outdated Content':
    'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700',
  'Missing References':
    'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800/70',
  'Missing Visual Resources':
    'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800/70',
  'Missing Simulation':
    'bg-cyan-50 dark:bg-cyan-950/50 text-cyan-700 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800/70',
  'Requires Academic Review':
    'bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-300 border-rose-300 dark:border-rose-800'
};

export default function PracticalAuditPanel({ coverageReport }: PracticalAuditPanelProps) {
  const nav = useLibraryNavigation();

  const [report, setReport] = useState<PracticalAuditReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [subView, setSubView] = useState<PracticalSubView>('dashboard');

  // Matrix Filters
  const [semesterFilter, setSemesterFilter] = useState<PracticalSemesterId | 'all'>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<PracticalAuditStatus | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<PracticalCategory | 'all'>('all');
  const [scopeFilter, setScopeFilter] = useState<'all' | 'verified' | 'unverified'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);
  const [priorityTierFilter, setPriorityTierFilter] = useState<PracticalPriorityTier | 'all'>('all');

  const runAudit = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const next = await runPracticalSyllabusAudit();
      setReport(next);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    runAudit(false);
  }, []);

  const subjectOptions = useMemo(() => {
    if (!report) return [];
    const list =
      semesterFilter === 'all'
        ? report.subjects
        : report.subjects.filter((s) => s.semesterId === semesterFilter);
    return list;
  }, [report, semesterFilter]);

  const filteredMatrixItems = useMemo<PracticalAuditItem[]>(() => {
    if (!report) return [];
    const q = searchQuery.trim().toLowerCase();
    return report.items.filter((item) => {
      if (semesterFilter !== 'all' && item.semesterId !== semesterFilter) return false;
      if (subjectFilter !== 'all' && item.subjectCode !== subjectFilter) return false;
      if (statusFilter !== 'all' && !item.statuses.includes(statusFilter)) return false;
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (scopeFilter === 'verified' && item.verificationScope !== 'verified_official_syllabus') {
        return false;
      }
      if (scopeFilter === 'unverified' && item.verificationScope !== 'unverified_framework_slot') {
        return false;
      }
      if (q) {
        const hay = `${item.semesterLabel} ${item.subjectCode} ${item.subjectTitle} ${item.syllabusExperimentTitle} ${item.existingExperimentTitle || ''} ${item.preservedIds.join(' ')} ${item.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    report,
    semesterFilter,
    subjectFilter,
    statusFilter,
    categoryFilter,
    scopeFilter,
    searchQuery
  ]);

  const filteredPriorityItems = useMemo(() => {
    if (!report) return [];
    if (priorityTierFilter === 'all') return report.priorityQueue;
    return report.priorityQueue.filter((p) => p.priorityTier === priorityTierFilter);
  }, [report, priorityTierFilter]);

  const handleExportPracticalJson = () => {
    if (!report) return;
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pharmlab-p51-practical-audit-${new Date(report.generatedAt).toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading && !report) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center text-sm text-slate-600 dark:text-slate-400">
        Reconstructing B.Pharm Semesters I–VIII practical catalog and auditing active lab workspaces…
      </div>
    );
  }

  if (!report) return null;

  return (
    <div className="space-y-6">
      {/* Subheader & Sub-Navigation */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              P5.1 · Non-Destructive Curriculum Audit &amp; Catalog Reconstruction
            </p>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
              B.Pharm Practical Syllabus Audit (Semesters I–VIII)
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              Audits official <code className="font-mono text-xs">BP107P–BP111P</code> + embedded <code className="font-mono text-xs">BP101T</code> practicals, higher-semester P3.7 simulators, catalog mismatches, and legacy duplicates without altering active experiments or student records.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => nav.openPracticalStudio({ mode: 'visual_library' })}
              className="min-h-[40px] px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-emerald-500 text-xs font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5 transition-colors"
            >
              <Layers className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Visual Library (P5.3)</span>
            </button>
            <button
              type="button"
              onClick={() => nav.openPracticalStudio({ mode: 'exam' })}
              className="min-h-[40px] px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-emerald-500 text-xs font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5 transition-colors"
            >
              <FileCheck2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Exam &amp; Viva (P5.6)</span>
            </button>
            <button
              type="button"
              onClick={() => nav.openPracticalStudio({ mode: 'reconstruct' })}
              className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <FlaskConical className="w-4 h-4" />
              <span>Open Practical Studio (P5.2)</span>
            </button>
            <button
              type="button"
              onClick={handleExportPracticalJson}
              className="min-h-[40px] px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 inline-flex items-center gap-1.5 transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Export Practical Audit</span>
            </button>
            <button
              type="button"
              onClick={() => runAudit(true)}
              disabled={refreshing}
              className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
              <span>{refreshing ? 'Re-Auditing…' : 'Refresh Practical Audit'}</span>
            </button>
          </div>
        </div>

        <nav
          aria-label="Practical Audit sections"
          className="flex items-center gap-1.5 overflow-x-auto pt-3 border-t border-slate-200 dark:border-slate-800"
        >
          {[
            { id: 'dashboard', label: 'Coverage Dashboard', icon: FlaskConical },
            { id: 'matrix', label: `Audit Matrix (${report.items.length})`, icon: Layers },
            {
              id: 'missing_duplicates',
              label: `Missing & Legacy Duplicates (${report.legacyDuplicates.length + report.totals.unverifiedFrameworkItemCount})`,
              icon: GitBranch
            },
            {
              id: 'priority_queue',
              label: `Priority Reconstruction Queue (${report.priorityQueue.length})`,
              icon: ListOrdered
            },
            {
              id: 'visual_gaps',
              label: 'Visual Gap Analyzer (P5.3)',
              icon: ShieldAlert
            },
            {
              id: 'sim_gaps',
              label: 'Simulation Gap Analyzer (P5.4)',
              icon: FlaskConical
            }
          ].map((tab) => {
            const Icon = tab.icon;
            const active = subView === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubView(tab.id as PracticalSubView)}
                className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors tabular-nums ${
                  active
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </section>

      {/* Verification Integrity Callout */}
      <div className="bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/60 rounded-xl px-4 py-3 flex items-start gap-3 text-xs text-amber-900 dark:text-amber-200">
        <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-400" />
        <div className="space-y-0.5">
          <p className="font-semibold">
            Academic Integrity Rule Active: Verified Coverage Excludes Unimported Semesters II–VIII
          </p>
          <p className="text-amber-800 dark:text-amber-300/90">
            Currently verified against official <code className="font-mono">bpharmSem1Syllabus.ts</code> ({report.totals.verifiedPracticalCount} practical entries across {report.totals.verifiedSubjectsCount} Sem I subjects). {report.totals.unverifiedSubjectSlotsCount} higher-semester subject slots are flagged <span className="font-semibold">Syllabus Alignment Needs Verification</span> until their official PCI syllabus is imported.
          </p>
        </div>
      </div>

      {/* ==================== 1. COVERAGE DASHBOARD ==================== */}
      {subView === 'dashboard' && (
        <div className="space-y-6">
          {/* Primary Metric Strip */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Verified Practical Implementation
              </p>
              <p className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {report.totals.verifiedCoveragePct}%
              </p>
              <MetricBar pct={report.totals.verifiedCoveragePct} tone="emerald" />
              <p className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                {report.totals.verifiedImplementedCount}/{report.totals.verifiedPracticalCount} verified Sem I practicals live
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Structural Content Adequacy
              </p>
              <p className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {report.totals.verifiedAdequacyPct}%
              </p>
              <MetricBar
                pct={report.totals.verifiedAdequacyPct}
                tone={report.totals.verifiedAdequacyPct >= 70 ? 'emerald' : 'amber'}
              />
              <p className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                {report.totals.verifiedAdequateCount} adequate · {report.totals.verifiedIncompleteCount} incomplete
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-1.5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Academic Review &amp; Drift Items
              </p>
              <p className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {report.totals.verifiedNeedsReviewCount + report.totals.legacyDuplicatesAndConflictsCount}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                {report.totals.legacyDuplicatesAndConflictsCount} legacy duplicates / P3.4 catalog drifts ·{' '}
                {report.totals.verifiedNeedsReviewCount} flagged entries
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-1.5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Semesters II–VIII Scope &amp; Runs
              </p>
              <p className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {report.totals.unverifiedSubjectSlotsCount}{' '}
                <span className="text-sm font-normal text-slate-500 dark:text-slate-400">
                  unimported slots
                </span>
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                {report.totals.unverifiedInteractiveSimsAttachedCount} higher-sem P3.7 sims live ·{' '}
                {report.totals.totalInteractiveSimRuns} saved runs
              </p>
            </div>
          </section>

          {report.standardizationSummary && (
            <section className="bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/70 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="space-y-0.5">
                <p className="font-bold text-emerald-900 dark:text-emerald-200">
                  P5.2 Practical Reconstruction Progress (Live from Practical Studio Storage)
                </p>
                <p className="text-emerald-800 dark:text-emerald-300/90 tabular-nums">
                  <strong>{report.standardizationSummary.reconstructedCount}</strong> standardized records saved ·{' '}
                  <strong>{report.standardizationSummary.readyForLearningCount}</strong> approved Ready for Learning ·{' '}
                  <strong>{report.standardizationSummary.sourceBackedCount}</strong> PDF source-linked ·{' '}
                  <strong>{report.standardizationSummary.studentNotebooksActiveCount}</strong> active student notebooks
                </p>
              </div>
              <button
                type="button"
                onClick={() => nav.openPracticalStudio({ mode: 'reconstruct' })}
                className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shrink-0"
              >
                Reconstruct / Review Practicals →
              </button>
            </section>
          )}

          {/* Semester I-VIII Coverage Overview */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Semester I–VIII Practical Curriculum Hierarchy
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Click any semester card to inspect its subjects and experiments in the Audit Matrix.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {report.semesters.map((sem) => {
                const isVerified = sem.verifiedSubjectsCount > 0;
                return (
                  <button
                    key={sem.semesterId}
                    type="button"
                    onClick={() => {
                      setSemesterFilter(sem.semesterId);
                      setSubjectFilter('all');
                      setSubView('matrix');
                    }}
                    className="text-left p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/60 transition-colors space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-slate-900 dark:text-white">
                        {sem.semesterLabel}
                      </span>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${
                          isVerified
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                            : 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                        }`}
                      >
                        {isVerified ? 'Verified Official' : 'Needs Import'}
                      </span>
                    </div>

                    <div className="text-xs text-slate-600 dark:text-slate-400 tabular-nums space-y-1">
                      <p>
                        {sem.totalSubjects} practical subject(s) · {sem.implementedCount}/{sem.totalExperiments} live
                      </p>
                      <p>
                        Verified Coverage:{' '}
                        <strong className="text-slate-900 dark:text-white">
                          {sem.verifiedCoveragePct !== null ? `${sem.verifiedCoveragePct}%` : 'Unverified'}
                        </strong>
                      </p>
                    </div>

                    <MetricBar
                      pct={sem.verifiedCoveragePct ?? sem.averageCompletenessPct}
                      tone={isVerified ? 'emerald' : 'amber'}
                    />
                  </button>
                );
              })}
            </div>
          </section>

          {/* Verified Subject Breakdown */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Subject-by-Subject Practical Completeness &amp; Resource Gaps
            </h3>
            <div className="space-y-3">
              {report.subjects
                .filter((s) => s.verificationScope === 'verified_official_syllabus' || s.implementedCount > 0)
                .map((subj) => (
                  <div
                    key={`${subj.semesterId}_${subj.subjectCode}`}
                    className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono">
                          {subj.subjectCode}
                        </span>
                        <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {subj.subjectTitle}
                        </span>
                        {subj.verificationScope === 'unverified_framework_slot' && (
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                            Unverified Semester
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {subj.implementedCount}/{subj.totalExperiments} experiments · {subj.adequateCount} adequate ·{' '}
                        {subj.incompleteCount} incomplete · {subj.duplicateOrConflictCount} mismatch/duplicate flags
                      </p>
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      <div className="w-36 space-y-1">
                        <div className="flex justify-between text-xs tabular-nums">
                          <span className="text-slate-500 dark:text-slate-400">Completeness</span>
                          <span className="font-bold text-slate-900 dark:text-white">
                            {subj.averageCompletenessPct}%
                          </span>
                        </div>
                        <MetricBar
                          pct={subj.averageCompletenessPct}
                          tone={subj.averageCompletenessPct >= 75 ? 'emerald' : 'amber'}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSemesterFilter(subj.semesterId);
                          setSubjectFilter(subj.subjectCode);
                          setSubView('matrix');
                        }}
                        className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-emerald-500 text-xs font-medium text-slate-700 dark:text-slate-200"
                      >
                        Inspect
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </section>

          {/* Category & Status Summary */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Practical Categories Taxonomy (11 Categories)
              </h3>
              <div className="divide-y divide-slate-200 dark:divide-slate-800 text-xs tabular-nums">
                {report.categoryBreakdown.map((c) => (
                  <button
                    key={c.category}
                    type="button"
                    onClick={() => {
                      setCategoryFilter(c.category);
                      setSubView('matrix');
                    }}
                    className="w-full py-2 flex items-center justify-between gap-2 text-left hover:text-emerald-700 dark:hover:text-emerald-400"
                  >
                    <span className="text-slate-700 dark:text-slate-300 truncate">{c.category}</span>
                    <span className="font-semibold text-slate-900 dark:text-white shrink-0">
                      {c.implementedCount}/{c.count} live
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Audit Status Distribution (11 Statuses)
              </h3>
              <div className="divide-y divide-slate-200 dark:divide-slate-800 text-xs tabular-nums">
                {report.statusBreakdown.map((s) => (
                  <button
                    key={s.status}
                    type="button"
                    onClick={() => {
                      setStatusFilter(s.status);
                      setSubView('matrix');
                    }}
                    className="w-full py-2 flex items-center justify-between gap-2 text-left hover:text-emerald-700 dark:hover:text-emerald-400"
                  >
                    <span
                      className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${STATUS_STYLE_MAP[s.status]}`}
                    >
                      {s.status}
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-white">{s.count}</span>
                  </button>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* ==================== 2. PRACTICAL AUDIT MATRIX ==================== */}
      {subView === 'matrix' && (
        <div className="space-y-4">
          {/* Filters */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
              <div className="relative lg:col-span-2">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search experiment, drug, apparatus, ID (e.g. sol_ammonium)…"
                  className="w-full min-h-[40px] pl-9 pr-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>

              <select
                value={semesterFilter}
                onChange={(e) => {
                  setSemesterFilter(e.target.value as PracticalSemesterId | 'all');
                  setSubjectFilter('all');
                }}
                aria-label="Filter by semester"
                className="min-h-[40px] px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200"
              >
                <option value="all">All Semesters (I–VIII)</option>
                {report.semesters.map((s) => (
                  <option key={s.semesterId} value={s.semesterId}>
                    {s.semesterLabel}
                  </option>
                ))}
              </select>

              <select
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                aria-label="Filter by subject"
                className="min-h-[40px] px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200"
              >
                <option value="all">All Subjects</option>
                {subjectOptions.map((s) => (
                  <option key={s.subjectCode} value={s.subjectCode}>
                    {s.subjectCode} · {s.subjectTitle}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as PracticalAuditStatus | 'all')}
                aria-label="Filter by status"
                className="min-h-[40px] px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200"
              >
                <option value="all">All 11 Audit Statuses</option>
                {report.statusBreakdown.map((s) => (
                  <option key={s.status} value={s.status}>
                    {s.status} ({s.count})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value as PracticalCategory | 'all')}
                  aria-label="Filter by practical category"
                  className="min-h-[36px] px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200"
                >
                  <option value="all">All 11 Practical Categories</option>
                  {report.categoryBreakdown.map((c) => (
                    <option key={c.category} value={c.category}>
                      {c.category} ({c.count})
                    </option>
                  ))}
                </select>

                <select
                  value={scopeFilter}
                  onChange={(e) => setScopeFilter(e.target.value as 'all' | 'verified' | 'unverified')}
                  aria-label="Filter by syllabus verification scope"
                  className="min-h-[36px] px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200"
                >
                  <option value="all">All Verification Scopes</option>
                  <option value="verified">Verified Official Syllabus Only</option>
                  <option value="unverified">Unverified Sem II–VIII Only</option>
                </select>

                {(semesterFilter !== 'all' ||
                  subjectFilter !== 'all' ||
                  statusFilter !== 'all' ||
                  categoryFilter !== 'all' ||
                  scopeFilter !== 'all' ||
                  searchQuery) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSemesterFilter('all');
                      setSubjectFilter('all');
                      setStatusFilter('all');
                      setCategoryFilter('all');
                      setScopeFilter('all');
                      setSearchQuery('');
                    }}
                    className="px-2.5 py-1 rounded-lg text-emerald-700 dark:text-emerald-400 hover:underline font-medium"
                  >
                    Reset filters
                  </button>
                )}
              </div>

              <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                Showing <strong className="text-slate-900 dark:text-white">{filteredMatrixItems.length}</strong> of{' '}
                {report.items.length} practical records
              </span>
            </div>
          </section>

          {/* Matrix Table */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400">
                    <th className="py-3 px-3 font-semibold whitespace-nowrap">Semester</th>
                    <th className="py-3 px-3 font-semibold whitespace-nowrap">Subject</th>
                    <th className="py-3 px-3 font-semibold whitespace-nowrap">Course Code</th>
                    <th className="py-3 px-3 font-semibold min-w-[240px]">Syllabus Experiment</th>
                    <th className="py-3 px-3 font-semibold min-w-[200px]">Existing Experiment</th>
                    <th className="py-3 px-3 font-semibold whitespace-nowrap">Status</th>
                    <th className="py-3 px-3 font-semibold whitespace-nowrap">Content Coverage</th>
                    <th className="py-3 px-3 font-semibold whitespace-nowrap text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {filteredMatrixItems.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-10 text-center text-slate-500 dark:text-slate-400">
                        No practical audit records match the active filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredMatrixItems.map((item) => {
                      const isExpanded = expandedRowId === item.id;
                      return (
                        <React.Fragment key={item.id}>
                          <tr className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors">
                            <td className="py-3 px-3 whitespace-nowrap font-medium text-slate-700 dark:text-slate-300">
                              {item.semesterLabel}
                            </td>
                            <td className="py-3 px-3 text-slate-700 dark:text-slate-300 max-w-[180px] truncate">
                              {item.subjectTitle}
                            </td>
                            <td className="py-3 px-3 whitespace-nowrap font-mono font-semibold text-slate-900 dark:text-white">
                              {item.subjectCode}
                            </td>
                            <td className="py-3 px-3">
                              <button
                                type="button"
                                onClick={() => setExpandedRowId(isExpanded ? null : item.id)}
                                className="text-left flex items-start gap-1.5 group"
                              >
                                {isExpanded ? (
                                  <ChevronDown className="w-4 h-4 shrink-0 text-slate-400 mt-0.5" />
                                ) : (
                                  <ChevronRight className="w-4 h-4 shrink-0 text-slate-400 mt-0.5" />
                                )}
                                <span>
                                  <span className="font-semibold text-slate-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-400">
                                    {item.syllabusNumber ? `${item.syllabusNumber} ` : ''}
                                    {item.syllabusExperimentTitle}
                                  </span>
                                  <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                    {item.category}
                                  </span>
                                </span>
                              </button>
                            </td>
                            <td className="py-3 px-3 text-slate-700 dark:text-slate-300">
                              {item.existingExperimentTitle ? (
                                <div>
                                  <p className="font-medium text-slate-900 dark:text-slate-100">
                                    {item.existingExperimentTitle}
                                  </p>
                                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                                    ID: {item.existingExperimentId}
                                  </p>
                                </div>
                              ) : (
                                <span className="text-rose-700 dark:text-rose-400 font-medium">
                                  Not Implemented
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-3 whitespace-nowrap">
                              <span
                                className={`inline-block px-2 py-0.5 rounded border text-[11px] font-semibold ${STATUS_STYLE_MAP[item.primaryStatus]}`}
                              >
                                {item.primaryStatus}
                              </span>
                            </td>
                            <td className="py-3 px-3 whitespace-nowrap tabular-nums">
                              <div className="w-24 space-y-1">
                                <span className="font-bold text-slate-900 dark:text-white">
                                  {item.contentCompletenessPct}%
                                </span>
                                <MetricBar
                                  pct={item.contentCompletenessPct}
                                  tone={
                                    item.contentCompletenessPct >= 75
                                      ? 'emerald'
                                      : item.contentCompletenessPct >= 40
                                      ? 'amber'
                                      : 'rose'
                                  }
                                />
                              </div>
                            </td>
                            <td className="py-3 px-3 whitespace-nowrap text-right">
                              <div className="inline-flex items-center gap-1.5 justify-end">
                                <button
                                  type="button"
                                  onClick={() =>
                                    nav.openPracticalStudio({
                                      experimentId: item.id,
                                      mode: item.p52Reconstructed ? 'learn' : 'reconstruct'
                                    })
                                  }
                                  className="min-h-[34px] px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-emerald-500 text-slate-800 dark:text-slate-200 font-semibold"
                                >
                                  {item.p52Reconstructed ? 'Studio' : 'Reconstruct'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => dispatchGapAction(item.actionRoute, nav)}
                                  className="min-h-[34px] px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold inline-flex items-center gap-1 transition-colors"
                                >
                                  <span>{item.actionRoute.label}</span>
                                  <ArrowUpRight className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>

                          {isExpanded && (
                            <tr className="bg-slate-50/90 dark:bg-slate-950/80">
                              <td colSpan={8} className="p-4 border-t border-slate-200 dark:border-slate-800">
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                                  <div className="space-y-2">
                                    <p className="font-bold text-slate-900 dark:text-white">
                                      All Audit Statuses &amp; Preserved IDs
                                    </p>
                                    <div className="flex flex-wrap gap-1.5">
                                      {item.statuses.map((st) => (
                                        <span
                                          key={st}
                                          className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${STATUS_STYLE_MAP[st]}`}
                                        >
                                          {st}
                                        </span>
                                      ))}
                                    </div>
                                    <p className="text-slate-500 dark:text-slate-400">
                                      Preserved IDs:{' '}
                                      <code className="font-mono text-slate-800 dark:text-slate-200">
                                        {item.preservedIds.length > 0 ? item.preservedIds.join(', ') : 'None'}
                                      </code>
                                    </p>
                                    <p className="text-slate-500 dark:text-slate-400 tabular-nums">
                                      Live Visuals: {item.liveVisualCount} · 3D Assets: {item.live3dAssetCount} · Sim Runs:{' '}
                                      {item.liveSimRunCount} · Student Progress:{' '}
                                      {item.hasLocalStudentProgress ? 'Recorded' : 'None yet'}
                                    </p>
                                  </div>

                                  <div className="space-y-1.5">
                                    <p className="font-bold text-slate-900 dark:text-white">
                                      Missing Structural / Resource Components ({item.missingComponents.length})
                                    </p>
                                    {item.missingComponents.length === 0 ? (
                                      <p className="text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                        All applicable practical components present.
                                      </p>
                                    ) : (
                                      <ul className="list-disc pl-4 space-y-0.5 text-slate-700 dark:text-slate-300">
                                        {item.missingComponents.map((mc) => (
                                          <li key={mc}>{mc}</li>
                                        ))}
                                      </ul>
                                    )}
                                  </div>

                                  <div className="space-y-1.5">
                                    <p className="font-bold text-slate-900 dark:text-white">
                                      Discrepancies &amp; Legacy Cross-References
                                    </p>
                                    {item.discrepancies.length === 0 && item.legacyDuplicateRefs.length === 0 ? (
                                      <p className="text-slate-500 dark:text-slate-400">
                                        No catalog discrepancies detected.
                                      </p>
                                    ) : (
                                      <ul className="list-disc pl-4 space-y-1 text-amber-800 dark:text-amber-300">
                                        {item.discrepancies.map((d, i) => (
                                          <li key={i}>{d}</li>
                                        ))}
                                        {item.legacyDuplicateRefs.map((ref) => (
                                          <li key={ref} className="font-mono text-[11px]">
                                            Legacy file: {ref}
                                          </li>
                                        ))}
                                      </ul>
                                    )}
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* ==================== 3. MISSING & LEGACY DUPLICATES ==================== */}
      {subView === 'missing_duplicates' && (
        <div className="space-y-6">
          {/* Unverified / Missing Semester II-VIII Slots */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Missing Syllabus Practicals &amp; Unverified Semester II–VIII Framework Slots
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Semester I verified practicals are 100% present as interactive benches ({report.totals.verifiedImplementedCount}/{report.totals.verifiedPracticalCount}), with specific structural/viva/persistence enrichments queued for P5.2. Upper semesters below require official syllabus import before content authoring.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {report.items
                .filter((i) => !i.existingExperimentId || i.verificationScope === 'unverified_framework_slot')
                .map((slot) => (
                  <div
                    key={slot.id}
                    className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200">
                          {slot.semesterLabel}
                        </span>
                        <span className="text-xs font-mono font-semibold text-slate-900 dark:text-white">
                          {slot.subjectCode}
                        </span>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${
                            STATUS_STYLE_MAP[
                              slot.existingExperimentId
                                ? 'Syllabus Alignment Needs Verification'
                                : 'Missing Experiment'
                            ]
                          }`}
                        >
                          {slot.existingExperimentId
                            ? 'Live Sim · Needs Syllabus Verification'
                            : 'Awaiting Syllabus Import'}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-slate-900 dark:text-white">
                        {slot.subjectTitle}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        {slot.syllabusExperimentTitle}
                      </p>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          nav.openPracticalStudio({ experimentId: slot.id, mode: 'reconstruct' })
                        }
                        className="min-h-[34px] px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-xs font-semibold text-white shrink-0"
                      >
                        Draft in Studio
                      </button>
                      <button
                        type="button"
                        onClick={() => dispatchGapAction(slot.actionRoute, nav)}
                        className="min-h-[34px] px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-emerald-500 text-xs font-semibold text-slate-800 dark:text-slate-200 shrink-0"
                      >
                        {slot.actionRoute.label}
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </section>

          {/* Legacy Duplicate Modules & Catalog Drift Table */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 space-y-1">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Legacy Duplicate Modules &amp; Cross-Catalog Drift ({report.legacyDuplicates.length})
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Detected across unmounted directories in <code className="font-mono">src/modules/</code> and P3.4 <code className="font-mono">experimentCatalog.ts</code>. Preserved non-destructively in P5.1.
              </p>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {report.legacyDuplicates.map((dup) => (
                <div key={dup.id} className="p-4 space-y-1.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${
                          dup.issueType === 'Duplicate Experiment'
                            ? STATUS_STYLE_MAP['Duplicate Experiment']
                            : dup.issueType === 'Outdated Content'
                            ? STATUS_STYLE_MAP['Outdated Content']
                            : STATUS_STYLE_MAP['Requires Academic Review']
                        }`}
                      >
                        {dup.issueType}
                      </span>
                      <code className="font-mono font-semibold text-slate-900 dark:text-white">
                        {dup.filePath}
                      </code>
                    </div>
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {dup.isMountedInApp ? 'Active Cross-Catalog Drift' : 'Unmounted Legacy File'}
                    </span>
                  </div>
                  <p className="text-slate-700 dark:text-slate-300">{dup.details}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Active Canonical Path:{' '}
                    <code className="font-mono text-emerald-700 dark:text-emerald-400">
                      {dup.activeReplacementPath}
                    </code>{' '}
                    ({dup.activeCourseCode}) · {dup.preservedActionNote}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ==================== 4. 8-TIER PRIORITY RECONSTRUCTION QUEUE ==================== */}
      {subView === 'priority_queue' && (
        <div className="space-y-4">
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  8-Tier Practical Reconstruction Queue (For P5.2 Execution)
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Strictly prioritized from verified missing practicals and incomplete structures through catalog drifts and Sem III–VIII syllabus imports.
                </p>
              </div>
              <select
                value={priorityTierFilter === 'all' ? 'all' : String(priorityTierFilter)}
                onChange={(e) =>
                  setPriorityTierFilter(
                    e.target.value === 'all' ? 'all' : (Number(e.target.value) as PracticalPriorityTier)
                  )
                }
                aria-label="Filter priority reconstruction queue by tier"
                className="min-h-[40px] px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200 max-w-sm"
              >
                <option value="all">All 8 Priority Tiers ({report.priorityQueue.length})</option>
                {([1, 2, 3, 4, 5, 6, 7, 8] as PracticalPriorityTier[]).map((tier) => {
                  const cnt = report.priorityQueue.filter((q) => q.priorityTier === tier).length;
                  return (
                    <option key={tier} value={String(tier)}>
                      Priority {tier}: {PRACTICAL_PRIORITY_TIERS[tier].title} ({cnt})
                    </option>
                  );
                })}
              </select>
            </div>
          </section>

          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-200 dark:divide-slate-800">
            {filteredPriorityItems.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                <FileCheck2 className="w-6 h-6 mx-auto mb-2 text-emerald-600 dark:text-emerald-400" />
                No open items in the selected priority tier.
              </div>
            ) : (
              filteredPriorityItems.map((item) => (
                <div
                  key={item.id}
                  className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold tabular-nums">
                        P{item.priorityTier}
                      </span>
                      <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                        {item.subjectCode}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">{item.semesterLabel}</span>
                      <span className="text-[11px] font-medium text-amber-700 dark:text-amber-300 inline-flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        {item.priorityLabel}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {item.experimentTitle}
                    </p>
                    <p className="text-slate-600 dark:text-slate-400">
                      <strong className="text-slate-800 dark:text-slate-200">Audit Finding:</strong>{' '}
                      {item.reason}
                    </p>
                    <p className="text-emerald-700 dark:text-emerald-400">
                      <strong>Next Action:</strong> {item.recommendedAction}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        nav.openPracticalStudio({
                          experimentId: item.experimentId,
                          mode: 'reconstruct'
                        })
                      }
                      className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-emerald-500 text-slate-800 dark:text-slate-200 font-semibold"
                    >
                      Reconstruct
                    </button>
                    <button
                      type="button"
                      onClick={() => dispatchGapAction(item.actionRoute, nav)}
                      className="min-h-[38px] px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold inline-flex items-center gap-1.5 transition-colors"
                    >
                      <span>{item.actionRoute.label}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </section>
        </div>
      )}

      {/* ==================== 5. P5.3 PRACTICAL VISUAL GAP ANALYZER ==================== */}
      {subView === 'visual_gaps' && (
        <PracticalVisualGapPanel
          onOpenPracticalSetup={(catalogId) =>
            nav.openPracticalStudio({
              experimentId: catalogId,
              section: 'setup',
              mode: 'learn'
            })
          }
        />
      )}

      {/* ==================== 6. P5.4 PRACTICAL SIMULATION GAP ANALYZER ==================== */}
      {subView === 'sim_gaps' && (
        <PracticalSimulationGapPanel
          coverageReport={coverageReport}
          onOpenSimulation={(simulationId, catalogEntryId) =>
            nav.openPracticalStudio({
              experimentId: catalogEntryId,
              simulationId,
              section: 'simulation',
              mode: 'learn'
            })
          }
          onOpenPractical={(catalogEntryId) =>
            nav.openPracticalStudio({
              experimentId: catalogEntryId,
              mode: 'learn'
            })
          }
        />
      )}
    </div>
  );
}
