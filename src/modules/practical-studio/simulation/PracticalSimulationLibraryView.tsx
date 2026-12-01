import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  FlaskConical,
  Search
} from 'lucide-react';
import { PRACTICAL_CATALOG_ENTRIES } from '../../coverage-analyzer/practicalCatalog';
import { PRACTICAL_SIMULATION_CATALOG } from './practicalSimulationCatalog';
import { getAllSimulationProgressSync } from './practicalSimulationDb';
import {
  PracticalSimulationSpec,
  SIMULATION_DOMAIN_META,
  SimulationCategoryDomain,
  SimulationDifficulty,
  SimulationLearningMode
} from './practicalSimulationTypes';

interface Props {
  onLaunchSimulation: (simId: string, mode?: SimulationLearningMode) => void;
  onOpenPracticalManual?: (catalogEntryId: string) => void;
}

export default function PracticalSimulationLibraryView({
  onLaunchSimulation,
  onOpenPracticalManual
}: Props) {
  const [search, setSearch] = useState('');
  const [semesterFilter, setSemesterFilter] = useState<string>('all');
  const [domainFilter, setDomainFilter] = useState<string>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'completed' | 'not_started'>('all');

  const progressMap = getAllSimulationProgressSync();

  const semesters = useMemo(() => {
    const seen = new Map<string, string>();
    for (const s of PRACTICAL_SIMULATION_CATALOG) {
      seen.set(s.semesterId, s.semesterLabel);
    }
    return Array.from(seen.entries());
  }, []);

  const filteredSims = useMemo(() => {
    const q = search.trim().toLowerCase();
    return PRACTICAL_SIMULATION_CATALOG.filter((sim) => {
      if (semesterFilter !== 'all' && sim.semesterId !== semesterFilter) return false;
      if (domainFilter !== 'all' && sim.domain !== domainFilter) return false;
      if (difficultyFilter !== 'all' && sim.difficulty !== difficultyFilter) return false;

      const prog = progressMap[sim.id];
      const isDone = Boolean(prog && prog.completedStages.includes('complete'));
      if (statusFilter === 'completed' && !isDone) return false;
      if (statusFilter === 'not_started' && isDone) return false;

      if (!q) return true;
      return (
        sim.title.toLowerCase().includes(q) ||
        sim.subjectCode.toLowerCase().includes(q) ||
        sim.subjectTitle.toLowerCase().includes(q) ||
        sim.simulationTypeLabel.toLowerCase().includes(q)
      );
    });
  }, [search, semesterFilter, domainFilter, difficultyFilter, statusFilter, progressMap]);

  // Hierarchical grouping: Semester -> Subject -> Simulations
  const groupedHierarchy = useMemo(() => {
    const semMap = new Map<
      string,
      {
        semesterLabel: string;
        subjects: Map<string, { subjectCode: string; subjectTitle: string; sims: PracticalSimulationSpec[] }>;
      }
    >();
    for (const sim of filteredSims) {
      if (!semMap.has(sim.semesterId)) {
        semMap.set(sim.semesterId, { semesterLabel: sim.semesterLabel, subjects: new Map() });
      }
      const semGroup = semMap.get(sim.semesterId)!;
      if (!semGroup.subjects.has(sim.subjectCode)) {
        semGroup.subjects.set(sim.subjectCode, {
          subjectCode: sim.subjectCode,
          subjectTitle: sim.subjectTitle,
          sims: []
        });
      }
      semGroup.subjects.get(sim.subjectCode)!.sims.push(sim);
    }
    return Array.from(semMap.entries());
  }, [filteredSims]);

  // Honest list of static / visual-better-suited practicals
  const staticPracticalsSample = useMemo(() => {
    const coveredIds = new Set(PRACTICAL_SIMULATION_CATALOG.map((s) => s.catalogEntryId));
    return PRACTICAL_CATALOG_ENTRIES.filter((e) => {
      if (coveredIds.has(e.id)) return false;
      const t = `${e.syllabusExperimentTitle} ${e.category}`.toLowerCase();
      return (
        t.includes('skeleton') ||
        t.includes('microscope') ||
        t.includes('tissues') ||
        t.includes('bones') ||
        t.includes('glassware')
      );
    });
  }, []);

  return (
    <div className="space-y-5">
      {/* Search & Multi-Facet Filter Bar */}
      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search interactive lab simulations by practical, subject, or analytical method..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <select
              aria-label="Filter by semester"
              value={semesterFilter}
              onChange={(e) => setSemesterFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100"
            >
              <option value="all">All Semesters</option>
              {semesters.map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by domain"
              value={domainFilter}
              onChange={(e) => setDomainFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100"
            >
              <option value="all">All 9 Domains</option>
              {(Object.keys(SIMULATION_DOMAIN_META) as SimulationCategoryDomain[]).map((d) => (
                <option key={d} value={d}>
                  {SIMULATION_DOMAIN_META[d].label}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by difficulty"
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value as SimulationDifficulty | 'all')}
              className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100"
            >
              <option value="all">All Difficulties</option>
              <option value="introductory">Introductory</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
            <select
              aria-label="Filter by completion"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | 'completed' | 'not_started')}
              className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100"
            >
              <option value="all">All Status</option>
              <option value="completed">Completed</option>
              <option value="not_started">Not Completed</option>
            </select>
          </div>
        </div>
        <div className="text-xs text-slate-500 dark:text-slate-400">
          Showing <span className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">{filteredSims.length}</span> of{' '}
          <span className="tabular-nums">{PRACTICAL_SIMULATION_CATALOG.length}</span> syllabus-mapped interactive simulations across all 9 B.Pharm domains.
        </div>
      </div>

      {/* Hierarchical Directory: Semester -> Subject -> Simulation */}
      {groupedHierarchy.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          No simulations match your active filters.
        </div>
      ) : (
        <div className="space-y-5">
          {groupedHierarchy.map(([semId, semGroup]) => (
            <div key={semId} className="space-y-3">
              <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-1.5">
                <span className="text-sm font-bold text-slate-900 dark:text-white">
                  {semGroup.semesterLabel}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  ({Array.from(semGroup.subjects.values()).reduce((sum, s) => sum + s.sims.length, 0)} simulations)
                </span>
              </div>
              {Array.from(semGroup.subjects.values()).map((subj) => (
                <div key={subj.subjectCode} className="space-y-2.5">
                  <div className="text-xs font-semibold text-teal-700 dark:text-teal-300 uppercase tracking-wider">
                    {subj.subjectCode} — {subj.subjectTitle}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {subj.sims.map((sim) => {
                      const prog = progressMap[sim.id];
                      const completedStages = prog?.completedStages.length || 0;
                      const isDone = Boolean(prog?.completedStages.includes('complete'));
                      return (
                        <div
                          key={sim.id}
                          className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between gap-3 hover:border-teal-400 dark:hover:border-teal-600 transition-colors"
                        >
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 text-[11px] font-medium">
                                <FlaskConical className="w-3 h-3" />
                                {SIMULATION_DOMAIN_META[sim.domain].shortLabel}
                              </span>
                              <span className="text-[11px] text-slate-500 dark:text-slate-400 capitalize tabular-nums">
                                {sim.difficulty} · ~{sim.estimatedMinutes} min
                              </span>
                            </div>
                            <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                              {sim.title}
                            </h4>
                            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                              {sim.scientificModel.fidelityLabel} · {sim.simulationTypeLabel}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                            <div className="flex items-center gap-1.5 text-xs">
                              {isDone ? (
                                <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Completed
                                </span>
                              ) : (
                                <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                                  Progress: {completedStages}/8 stages
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => onLaunchSimulation(sim.id, 'assessment')}
                                className="px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 min-h-[36px]"
                              >
                                Assess
                              </button>
                              <button
                                type="button"
                                onClick={() => onLaunchSimulation(sim.id, 'guided')}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-teal-600 hover:bg-teal-700 text-white min-h-[36px]"
                              >
                                Open Lab
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      {/* Honest Static / Specimen Study Practicals Notice */}
      {staticPracticalsSample.length > 0 && (
        <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
            <Eye className="w-4 h-4 text-slate-500" />
            Practicals Intentionally Kept as Visual / 3D Specimen Studies (Not Forced Simulations)
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            These syllabus entries rely on physical anatomy, bone identification, microscopy parts, or verbal communication rather than mathematical simulations, and link directly to P5.3 Visuals &amp; 3D Models:
          </p>
          <div className="flex flex-wrap gap-2">
            {staticPracticalsSample.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onOpenPracticalManual && onOpenPracticalManual(p.id)}
                className="px-2.5 py-1.5 rounded-lg text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-teal-400"
              >
                {p.subjectCode}: {p.syllabusExperimentTitle}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
