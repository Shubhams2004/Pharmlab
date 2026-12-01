import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  FileWarning,
  RefreshCw,
  ShieldAlert
} from 'lucide-react';
import { runPracticalVisualGapAnalysis } from './practicalVisualGapEngine';
import {
  ALL_VISUAL_QC_STATUSES,
  PracticalVisualGapKind,
  PracticalVisualGapReport
} from './practicalVisualTypes';
import { VisualQcStatusChip } from './visualQcBadges';

interface Props {
  onOpenPracticalSetup: (practicalCatalogId: string) => void;
}

const GAP_KIND_LABELS: Record<PracticalVisualGapKind, string> = {
  no_relevant_visuals: 'No Relevant Visuals',
  inadequate_visuals: 'Inadequate Visual Coverage',
  low_quality_images: 'Low Quality Images',
  missing_apparatus_visual: 'Missing Apparatus Visuals',
  missing_setup_visual: 'Missing Experimental Setup Visuals',
  missing_specimen_visual: 'Missing Specimen / Histology Visuals',
  missing_instrument_identification: 'Missing Instrument Identification Visuals',
  broken_visual_reference: 'Broken Catalog Visual Reference',
  qc_attention_needed: 'QC Review / Attribution / License Attention'
};

export default function PracticalVisualGapPanel({ onOpenPracticalSetup }: Props) {
  const [report, setReport] = useState<PracticalVisualGapReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [priorityFilter, setPriorityFilter] = useState<'all' | '1' | '2' | '3' | '4'>('all');
  const [gapKindFilter, setGapKindFilter] = useState<PracticalVisualGapKind | 'all'>('all');
  const [verifiedOnly, setVerifiedOnly] = useState(false);

  const runAnalysis = useCallback(async () => {
    setLoading(true);
    try {
      const next = await runPracticalVisualGapAnalysis();
      setReport(next);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    runAnalysis();
  }, [runAnalysis]);

  const filteredQueue = useMemo(() => {
    if (!report) return [];
    return report.priorityQueue.filter((item) => {
      if (verifiedOnly && !item.syllabusVerified) return false;
      if (priorityFilter !== 'all' && String(item.priorityRank) !== priorityFilter) {
        return false;
      }
      if (gapKindFilter !== 'all' && !item.gapKinds.includes(gapKindFilter)) {
        return false;
      }
      return true;
    });
  }, [report, priorityFilter, gapKindFilter, verifiedOnly]);

  if (loading && !report) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center text-xs text-slate-500">
        Analyzing visual gaps and independent QC flags across all 84 B.Pharm practicals...
      </div>
    );
  }

  if (!report) return null;

  return (
    <div className="space-y-5">
      {/* Summary Header & KPI Cards */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              P5.3 · Visual Gap Analysis &amp; Quality Control Audit (Connected to P5.1 &amp; P5.2)
            </p>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
              Practical Visual Coverage Gaps &amp; Priority Queue
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Excludes non-visual communication &amp; Python modules ({report.totals.optionalNonVisualPracticals}) from mandatory visual deficits; evaluates relevance, labels, source, and licensing independently.
            </p>
          </div>
          <button
            type="button"
            onClick={runAnalysis}
            className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Re-Analyze Visual Gaps</span>
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <p className="text-slate-500 dark:text-slate-400 font-medium">
              Visual-Required Practicals
            </p>
            <p className="text-xl font-extrabold text-slate-900 dark:text-white tabular-nums mt-1">
              {report.totals.visualRequiredPracticals}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {report.totals.practicalsWithVerifiedVisuals} with Verified Relevant media
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60">
            <p className="text-rose-800 dark:text-rose-300 font-medium">
              No Relevant Visuals
            </p>
            <p className="text-xl font-extrabold text-rose-700 dark:text-rose-300 tabular-nums mt-1">
              {report.totals.practicalsWithNoRelevantVisuals}
            </p>
            <p className="text-[11px] text-rose-700/80 dark:text-rose-300/80 mt-0.5 tabular-nums">
              {report.totals.practicalsWithBrokenRefs} with broken catalog IDs
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/60">
            <p className="text-amber-800 dark:text-amber-300 font-medium">
              Inadequate / Partial Visuals
            </p>
            <p className="text-xl font-extrabold text-amber-800 dark:text-amber-300 tabular-nums mt-1">
              {report.totals.practicalsWithInadequateVisuals}
            </p>
            <p className="text-[11px] text-amber-800/80 dark:text-amber-300/80 mt-0.5 tabular-nums">
              Missing apparatus, setup, or specimens
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60">
            <p className="text-emerald-800 dark:text-emerald-300 font-medium">
              Unique Visuals Reused
            </p>
            <p className="text-xl font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums mt-1">
              {report.totals.totalUniqueLinkedVisuals}
            </p>
            <p className="text-[11px] text-emerald-700/80 dark:text-emerald-300/80 mt-0.5 tabular-nums">
              Serving {report.totals.totalPracticalLinks} practical links
            </p>
          </div>
        </div>

        {/* 7 Independent QC Status Totals */}
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <p className="text-xs font-bold text-slate-900 dark:text-white">
            Visual Quality Control Status Breakdown Across Linked Visuals
          </p>
          <div className="flex flex-wrap gap-2">
            {ALL_VISUAL_QC_STATUSES.map((st) => (
              <div key={st} className="inline-flex items-center gap-1.5 text-xs">
                <VisualQcStatusChip status={st} />
                <span className="font-mono font-bold text-slate-700 dark:text-slate-300 tabular-nums">
                  {report.totals.qcCounts[st] || 0}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Specific Gap Kind Counts */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 text-xs pt-2">
          {(Object.entries(GAP_KIND_LABELS) as Array<[PracticalVisualGapKind, string]>).map(
            ([kind, label]) => (
              <button
                key={kind}
                type="button"
                onClick={() =>
                  setGapKindFilter((prev) => (prev === kind ? 'all' : kind))
                }
                className={`p-2.5 rounded-xl border text-left transition-colors ${
                  gapKindFilter === kind
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:border-emerald-500/60'
                }`}
              >
                <p className="text-[11px] opacity-85 line-clamp-1">{label}</p>
                <p className="text-sm font-extrabold tabular-nums mt-0.5">
                  {report.totals.gapKindCounts[kind] || 0}
                </p>
              </button>
            )
          )}
        </div>
      </section>

      {/* Prioritized Queue */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              Visual Enrichment Priority Queue ({filteredQueue.length})
            </h3>
            <p className="text-slate-500 dark:text-slate-400">
              Ordered by academic importance: official verified core practicals and broken catalog references first.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300 font-medium">
              <input
                type="checkbox"
                checked={verifiedOnly}
                onChange={(e) => setVerifiedOnly(e.target.checked)}
              />
              <span>Verified Syllabus Only</span>
            </label>

            <select
              value={priorityFilter}
              onChange={(e) =>
                setPriorityFilter(e.target.value as 'all' | '1' | '2' | '3' | '4')
              }
              aria-label="Filter by priority rank"
              className="min-h-[36px] px-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200"
            >
              <option value="all">All Priorities</option>
              <option value="1">Priority 1 — Critical Missing/Broken</option>
              <option value="2">Priority 2 — High Verified Gaps/QC</option>
              <option value="3">Priority 3 — Active Simulations</option>
              <option value="4">Priority 4 — Sem II–VIII Frameworks</option>
            </select>
          </div>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {filteredQueue.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
              <CheckCircle2 className="w-6 h-6 text-emerald-600 mx-auto mb-1.5" />
              No visual gaps match the selected filter criteria.
            </div>
          ) : (
            filteredQueue.map((item) => (
              <div
                key={item.practicalCatalogId}
                className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold tabular-nums">
                      P{item.priorityRank}
                    </span>
                    <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                      {item.subjectCode}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      {item.semesterLabel}
                    </span>
                    {item.brokenVisualIds.length > 0 && (
                      <span className="inline-flex items-center gap-1 text-rose-700 dark:text-rose-400 font-semibold">
                        <ShieldAlert className="w-3.5 h-3.5" />
                        Broken Ref
                      </span>
                    )}
                    {item.qcIssuesCount > 0 && (
                      <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300 font-semibold tabular-nums">
                        <FileWarning className="w-3.5 h-3.5" />
                        {item.qcIssuesCount} QC Flag(s)
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {item.title}
                  </p>
                  <p className="text-slate-600 dark:text-slate-400">
                    <AlertTriangle className="w-3.5 h-3.5 inline mr-1 text-amber-600" />
                    {item.summary}
                  </p>
                  <p className="text-emerald-700 dark:text-emerald-400">
                    <strong>Action:</strong> {item.recommendedNextStep}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenPracticalSetup(item.practicalCatalogId)}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold inline-flex items-center gap-1.5 shrink-0"
                >
                  <span>Open Setup Visuals</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
