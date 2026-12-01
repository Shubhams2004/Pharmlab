import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FlaskConical,
  Search,
  ShieldAlert
} from 'lucide-react';
import { CoverageAuditReport } from '../../coverage-analyzer/types';
import { runSimulationGapAudit } from './practicalSimulationGapEngine';
import {
  SIMULATION_DOMAIN_META,
  SimulationGapClassification
} from './practicalSimulationTypes';

interface Props {
  coverageReport?: CoverageAuditReport | null;
  onOpenSimulation: (simulationId: string, catalogEntryId: string) => void;
  onOpenPractical?: (catalogEntryId: string) => void;
}

const CLASSIFICATION_LABELS: Record<
  SimulationGapClassification,
  { label: string; toneClass: string }
> = {
  existing_complete_simulation: {
    label: 'Complete Simulation',
    toneClass: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
  },
  existing_needs_review: {
    label: 'Needs Review',
    toneClass: 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
  },
  existing_incomplete: {
    label: 'Incomplete Simulation',
    toneClass: 'bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300 border-orange-200 dark:border-orange-800'
  },
  suitable_missing_simulation: {
    label: 'Suitable — Missing Sim',
    toneClass: 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
  },
  not_suitable_static_or_verbal: {
    label: 'Static / Visual Better Suited',
    toneClass: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
  }
};

export default function PracticalSimulationGapPanel({
  coverageReport,
  onOpenSimulation,
  onOpenPractical
}: Props) {
  const report = useMemo(() => runSimulationGapAudit(coverageReport), [coverageReport]);
  const [filterClass, setFilterClass] = useState<'all' | SimulationGapClassification>('all');
  const [search, setSearch] = useState('');

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return report.items.filter((item) => {
      if (filterClass !== 'all' && item.classification !== filterClass) return false;
      if (!q) return true;
      return (
        item.experimentTitle.toLowerCase().includes(q) ||
        item.subjectCode.toLowerCase().includes(q) ||
        item.semesterLabel.toLowerCase().includes(q) ||
        item.rationale.toLowerCase().includes(q)
      );
    });
  }, [report.items, filterClass, search]);

  return (
    <div className="space-y-5">
      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Practicals Audited</div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-0.5">
            {report.totalPracticalsAudited}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            {report.totalInteractiveSimulations} P5.4 specs active
          </div>
        </div>
        <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/70 p-3.5">
          <div className="text-xs text-emerald-700 dark:text-emerald-300">Complete Sims</div>
          <div className="text-2xl font-bold text-emerald-800 dark:text-emerald-200 tabular-nums mt-0.5">
            {report.existingCompleteCount}
          </div>
          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-0.5">
            Full 8-stage verified
          </div>
        </div>
        <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 p-3.5">
          <div className="text-xs text-amber-700 dark:text-amber-300">Needs Review</div>
          <div className="text-2xl font-bold text-amber-800 dark:text-amber-200 tabular-nums mt-0.5">
            {report.existingNeedsReviewCount + report.existingIncompleteCount}
          </div>
          <div className="text-[11px] text-amber-600 dark:text-amber-400 mt-0.5">
            Procedural calibration
          </div>
        </div>
        <div className="rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/70 p-3.5">
          <div className="text-xs text-rose-700 dark:text-rose-300">Suitable Missing</div>
          <div className="text-2xl font-bold text-rose-800 dark:text-rose-200 tabular-nums mt-0.5">
            {report.suitableMissingCount}
          </div>
          <div className="text-[11px] text-rose-600 dark:text-rose-400 mt-0.5">
            Ranked expansion queue
          </div>
        </div>
        <div className="rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5 col-span-2 lg:col-span-1">
          <div className="text-xs text-slate-600 dark:text-slate-400">Non-Simulation Better</div>
          <div className="text-2xl font-bold text-slate-800 dark:text-slate-200 tabular-nums mt-0.5">
            {report.notSuitableStaticCount}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Use P5.3 Visuals / 3D
          </div>
        </div>
      </div>

      {/* 9-Domain Simulation Coverage Matrix */}
      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <FlaskConical className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            9-Domain B.Pharm Simulation Coverage
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Audited against {report.totalPracticalsAudited} catalog practicals
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {report.domainCoverage.map((d) => (
            <div
              key={d.domain}
              className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 px-3 py-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                  {SIMULATION_DOMAIN_META[d.domain].shortLabel}
                </span>
                <span className="text-xs font-mono font-bold text-teal-700 dark:text-teal-300 tabular-nums shrink-0">
                  {d.simulationCount} sims
                </span>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                {d.practicalCount} suitable syllabus practicals
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Filters & Priority Queue Table */}
      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search practical title, subject code, or rationale..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['all', 'All'],
                ['suitable_missing_simulation', 'Missing Suitable'],
                ['existing_complete_simulation', 'Complete'],
                ['existing_needs_review', 'Needs Review'],
                ['not_suitable_static_or_verbal', 'Visual/3D Only']
              ] as const
            ).map(([val, lbl]) => (
              <button
                key={val}
                type="button"
                onClick={() => setFilterClass(val)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  filterClass === val
                    ? 'bg-teal-600 text-white border-teal-600'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-slate-800 max-h-[460px] overflow-y-auto">
          {filteredItems.map((item) => {
            const meta = CLASSIFICATION_LABELS[item.classification];
            const firstSimId = item.linkedSimulationIds[0];
            return (
              <div
                key={item.catalogEntryId}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-mono font-semibold text-teal-700 dark:text-teal-300">
                      {item.semesterLabel} · {item.subjectCode}
                    </span>
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-medium ${meta.toneClass}`}>
                      {item.classification === 'existing_complete_simulation' ? (
                        <CheckCircle2 className="w-3 h-3" />
                      ) : item.classification === 'suitable_missing_simulation' ? (
                        <AlertTriangle className="w-3 h-3" />
                      ) : (
                        <ShieldAlert className="w-3 h-3" />
                      )}
                      {meta.label}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      Priority: {item.priorityRankLabel} ({item.priorityScore})
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {item.experimentTitle}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {item.rationale}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {firstSimId ? (
                    <button
                      type="button"
                      onClick={() => onOpenSimulation(firstSimId, item.catalogEntryId)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-teal-600 hover:bg-teal-700 text-white min-h-[38px]"
                    >
                      Launch Lab Sim
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    onOpenPractical && (
                      <button
                        type="button"
                        onClick={() => onOpenPractical(item.catalogEntryId)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 min-h-[38px]"
                      >
                        Open Manual
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
