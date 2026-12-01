import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Image as ImageIcon,
  Layers,
  Maximize2,
  RefreshCw,
  Search,
  Share2
} from 'lucide-react';
import { PRACTICAL_CATALOG_ENTRIES } from '../../coverage-analyzer/practicalCatalog';
import { PracticalSemesterId } from '../../coverage-analyzer/practicalTypes';
import ImageViewerModal from '../../visual-library/ImageViewerModal';
import { VisualMediaItem } from '../../visual-library/types';
import { getAllVisuals } from '../../visual-library/visualDb';
import VisualThumbnail from '../../visual-library/VisualThumbnail';
import {
  attachVisualToPracticals,
  detachVisualFromPractical,
  getAllPracticalVisualLinksWithItemQc,
  getPracticalIdsForVisualSync
} from './practicalVisualDb';
import {
  ALL_VISUAL_QC_STATUSES,
  PRACTICAL_VISUAL_CATEGORIES,
  PracticalVisualCategory,
  PracticalVisualLink,
  VisualQcStatus
} from './practicalVisualTypes';
import { VisualQcStatusChip } from './visualQcBadges';

interface Props {
  onOpenPracticalSetup: (practicalCatalogId: string) => void;
}

export default function PracticalVisualLibraryView({ onOpenPracticalSetup }: Props) {
  const [visuals, setVisuals] = useState<VisualMediaItem[]>([]);
  const [links, setLinks] = useState<PracticalVisualLink[]>([]);
  const [loading, setLoading] = useState(true);

  const [semesterFilter, setSemesterFilter] = useState<PracticalSemesterId | 'all'>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<PracticalVisualCategory | 'all'>('all');
  const [qcFilter, setQcFilter] = useState<VisualQcStatus | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [viewerItem, setViewerItem] = useState<VisualMediaItem | null>(null);
  const [assigningVisual, setAssigningVisual] = useState<VisualMediaItem | null>(null);
  const [assignSelectedIds, setAssignSelectedIds] = useState<string[]>([]);
  const [assignSearch, setAssignSearch] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [v, l] = await Promise.all([
        getAllVisuals(),
        getAllPracticalVisualLinksWithItemQc()
      ]);
      setVisuals(v);
      setLinks(l);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const visualMap = useMemo(() => new Map(visuals.map((v) => [v.id, v])), [visuals]);
  const catalogMap = useMemo(
    () => new Map(PRACTICAL_CATALOG_ENTRIES.map((e) => [e.id, e])),
    []
  );

  const subjectOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const e of PRACTICAL_CATALOG_ENTRIES) {
      if (semesterFilter !== 'all' && e.semesterId !== semesterFilter) continue;
      if (!map.has(e.subjectCode)) map.set(e.subjectCode, e.subjectTitle);
    }
    return Array.from(map.entries());
  }, [semesterFilter]);

  const filteredLinks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return links.filter((link) => {
      const item = visualMap.get(link.visualId);
      const entry = catalogMap.get(link.practicalCatalogId);
      if (!item || !entry) return false;
      if (semesterFilter !== 'all' && entry.semesterId !== semesterFilter) return false;
      if (subjectFilter !== 'all' && entry.subjectCode !== subjectFilter) return false;
      if (categoryFilter !== 'all' && link.practicalCategory !== categoryFilter) return false;
      if (qcFilter !== 'all' && !link.computedQcStatuses.includes(qcFilter)) return false;
      if (q) {
        const hay = `${item.title} ${item.caption} ${link.practicalCaption || ''} ${entry.subjectCode} ${entry.subjectTitle} ${entry.syllabusExperimentTitle} ${link.practicalCategory} ${item.sourceName} ${item.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    links,
    visualMap,
    catalogMap,
    semesterFilter,
    subjectFilter,
    categoryFilter,
    qcFilter,
    searchQuery
  ]);

  // Organize hierarchically: Semester -> Subject -> Practical -> Visual Links
  const groupedHierarchy = useMemo(() => {
    const semMap = new Map<
      string,
      {
        semesterLabel: string;
        semesterNumber: number;
        subjects: Map<
          string,
          {
            subjectCode: string;
            subjectTitle: string;
            practicals: Map<
              string,
              {
                practicalCatalogId: string;
                title: string;
                links: PracticalVisualLink[];
              }
            >;
          }
        >;
      }
    >();

    for (const link of filteredLinks) {
      const entry = catalogMap.get(link.practicalCatalogId);
      if (!entry) continue;
      if (!semMap.has(entry.semesterId)) {
        semMap.set(entry.semesterId, {
          semesterLabel: entry.semesterLabel,
          semesterNumber: entry.semesterNumber,
          subjects: new Map()
        });
      }
      const semGroup = semMap.get(entry.semesterId)!;
      if (!semGroup.subjects.has(entry.subjectCode)) {
        semGroup.subjects.set(entry.subjectCode, {
          subjectCode: entry.subjectCode,
          subjectTitle: entry.subjectTitle,
          practicals: new Map()
        });
      }
      const subjGroup = semGroup.subjects.get(entry.subjectCode)!;
      if (!subjGroup.practicals.has(entry.id)) {
        subjGroup.practicals.set(entry.id, {
          practicalCatalogId: entry.id,
          title: entry.syllabusExperimentTitle,
          links: []
        });
      }
      subjGroup.practicals.get(entry.id)!.links.push(link);
    }

    return Array.from(semMap.values()).sort(
      (a, b) => a.semesterNumber - b.semesterNumber
    );
  }, [filteredLinks, catalogMap]);

  const categorySummary = useMemo(() => {
    const counts: Record<PracticalVisualCategory, number> = {
      Apparatus: 0,
      Instrument: 0,
      Specimen: 0,
      Microscope: 0,
      'Experimental setup': 0,
      'Pharmaceutical formulation': 0,
      'Manufacturing equipment': 0,
      Anatomy: 0,
      Chemistry: 0,
      Pharmacognosy: 0,
      Microbiology: 0
    };
    for (const l of links) {
      counts[l.practicalCategory] = (counts[l.practicalCategory] || 0) + 1;
    }
    return counts;
  }, [links]);

  const handleOpenMultiAssign = (item: VisualMediaItem) => {
    setAssigningVisual(item);
    setAssignSelectedIds(getPracticalIdsForVisualSync(item.id));
    setAssignSearch('');
  };

  const handleSaveMultiAssign = async () => {
    if (!assigningVisual) return;
    const prevIds = new Set(getPracticalIdsForVisualSync(assigningVisual.id));
    const nextIds = new Set(assignSelectedIds);

    const toAdd = assignSelectedIds.filter((id) => !prevIds.has(id));
    const toRemove = Array.from(prevIds).filter((id) => !nextIds.has(id));

    if (toAdd.length > 0) {
      await attachVisualToPracticals({
        visualItem: assigningVisual,
        practicalCatalogIds: toAdd
      });
    }
    for (const rid of toRemove) {
      await detachVisualFromPractical(rid, assigningVisual.id);
    }

    await loadAll();
    setFeedback(
      `Assigned "${assigningVisual.title}" across ${assignSelectedIds.length} practical(s) with zero duplicate image records.`
    );
    setAssigningVisual(null);
  };

  const uniqueVisualCount = useMemo(
    () => new Set(filteredLinks.map((l) => l.visualId)).size,
    [filteredLinks]
  );

  return (
    <div className="space-y-5">
      {/* Header & Searchable Filter Bar */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              P5.3 · Centralized Practical Visual Library
            </p>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
              Searchable Practical Visual Index (Semester → Subject → Practical → Visual Category)
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
              Showing {filteredLinks.length} practical visual links across {uniqueVisualCount} unique stored image assets (zero blob duplication).
            </p>
          </div>
          <button
            type="button"
            onClick={loadAll}
            className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-emerald-500 text-xs font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5 shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Library</span>
          </button>
        </div>

        {/* Filter Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search apparatus, microscope, crude drug, caption, or source..."
              className="w-full min-h-[40px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl pl-9 pr-3 text-slate-900 dark:text-white"
            />
          </div>

          <select
            value={semesterFilter}
            onChange={(e) => {
              setSemesterFilter(e.target.value as PracticalSemesterId | 'all');
              setSubjectFilter('all');
            }}
            aria-label="Filter by semester"
            className="min-h-[40px] px-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200"
          >
            <option value="all">All Semesters (I–VIII)</option>
            {(['sem_1', 'sem_2', 'sem_3', 'sem_4', 'sem_5', 'sem_6', 'sem_7', 'sem_8'] as PracticalSemesterId[]).map(
              (s, idx) => (
                <option key={s} value={s}>
                  Semester {['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'][idx]}
                </option>
              )
            )}
          </select>

          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            aria-label="Filter by subject"
            className="min-h-[40px] px-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200"
          >
            <option value="all">All Practical Subjects</option>
            {subjectOptions.map(([code, title]) => (
              <option key={code} value={code}>
                {code} — {title}
              </option>
            ))}
          </select>

          <select
            value={qcFilter}
            onChange={(e) => setQcFilter(e.target.value as VisualQcStatus | 'all')}
            aria-label="Filter by QC status"
            className="min-h-[40px] px-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200"
          >
            <option value="all">All 7 QC Statuses</option>
            {ALL_VISUAL_QC_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        {/* All 11 P5.3 Category Filter Buttons */}
        <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`min-h-[34px] px-3 py-1 rounded-lg font-semibold transition-colors tabular-nums ${
              categoryFilter === 'all'
                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            All Categories ({links.length})
          </button>
          {PRACTICAL_VISUAL_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`min-h-[34px] px-2.5 py-1 rounded-lg font-semibold transition-colors tabular-nums ${
                categoryFilter === cat
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {cat} ({categorySummary[cat] || 0})
            </button>
          ))}
        </div>

        {feedback && (
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-900 dark:text-emerald-200 flex items-center justify-between gap-2">
            <span>{feedback}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="font-semibold underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}
      </section>

      {/* Hierarchical View: Semester -> Subject -> Practical -> Visual Category */}
      {loading ? (
        <div className="p-10 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500">
          Loading practical visual library...
        </div>
      ) : groupedHierarchy.length === 0 ? (
        <div className="p-10 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-2 text-xs">
          <ImageIcon className="w-7 h-7 text-slate-400 mx-auto" />
          <p className="font-bold text-slate-900 dark:text-white">
            No practical visuals match the active filter combination.
          </p>
          <p className="text-slate-500 dark:text-slate-400">
            Clear category/QC filters or open any experiment Setup tab to link new visuals.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {groupedHierarchy.map((sem) => (
            <section
              key={sem.semesterLabel}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-5"
            >
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2.5">
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Layers className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>{sem.semesterLabel}</span>
                </h3>
                <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {sem.subjects.size} subject(s)
                </span>
              </div>

              <div className="space-y-5">
                {Array.from(sem.subjects.values()).map((subj) => (
                  <div key={subj.subjectCode} className="space-y-3">
                    <h4 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">
                      <span className="font-mono text-emerald-700 dark:text-emerald-400 mr-2">
                        {subj.subjectCode}
                      </span>
                      {subj.subjectTitle}
                    </h4>

                    <div className="space-y-4">
                      {Array.from(subj.practicals.values()).map((prac) => (
                        <div
                          key={prac.practicalCatalogId}
                          className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                              {prac.title}
                            </p>
                            <button
                              type="button"
                              onClick={() => onOpenPracticalSetup(prac.practicalCatalogId)}
                              className="min-h-[34px] px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1"
                            >
                              <span>Open in Setup Workspace</span>
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                            {prac.links.map((link) => {
                              const item = visualMap.get(link.visualId);
                              if (!item) return null;
                              return (
                                <div
                                  key={link.id}
                                  className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-2.5"
                                >
                                  <div className="space-y-2">
                                    <button
                                      type="button"
                                      onClick={() => setViewerItem(item)}
                                      className="w-full aspect-[16/10] rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden block"
                                    >
                                      <VisualThumbnail
                                        item={item}
                                        className="w-full h-full"
                                        imgClassName="w-full h-full object-contain p-1.5"
                                      />
                                    </button>
                                    <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                                      {link.practicalCategory} · {item.sourceName}
                                    </div>
                                    <p className="font-bold text-slate-900 dark:text-white line-clamp-2">
                                      {item.title}
                                    </p>
                                    <div className="flex flex-wrap gap-1">
                                      {link.computedQcStatuses.map((st) => (
                                        <VisualQcStatusChip key={st} status={st} />
                                      ))}
                                    </div>
                                  </div>

                                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                                    <button
                                      type="button"
                                      onClick={() => setViewerItem(item)}
                                      className="min-h-[32px] px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-semibold text-slate-700 dark:text-slate-300 inline-flex items-center gap-1"
                                    >
                                      <Maximize2 className="w-3 h-3" />
                                      <span>Inspect</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleOpenMultiAssign(item)}
                                      className="min-h-[32px] px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-semibold text-slate-700 dark:text-slate-300 inline-flex items-center gap-1"
                                    >
                                      <Share2 className="w-3 h-3" />
                                      <span>Reuse</span>
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Multi-Practical Reuse Modal */}
      {assigningVisual && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h4 className="text-base font-bold text-slate-900 dark:text-white">
                  Reuse Visual Across Multiple Practicals
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Link "{assigningVisual.title}" to any relevant experiments without duplicating files.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAssigningVisual(null)}
                className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-semibold"
              >
                Close
              </button>
            </div>

            <input
              type="text"
              value={assignSearch}
              onChange={(e) => setAssignSearch(e.target.value)}
              placeholder="Filter practicals..."
              className="min-h-[38px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 text-xs text-slate-900 dark:text-white"
            />

            <div className="flex-1 overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
              {PRACTICAL_CATALOG_ENTRIES.filter((p) => {
                if (!assignSearch.trim()) return true;
                return `${p.subjectCode} ${p.semesterLabel} ${p.syllabusExperimentTitle}`
                  .toLowerCase()
                  .includes(assignSearch.trim().toLowerCase());
              }).map((p) => (
                <label
                  key={p.id}
                  className="p-2.5 flex items-center gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer text-xs"
                >
                  <input
                    type="checkbox"
                    checked={assignSelectedIds.includes(p.id)}
                    onChange={(e) => {
                      setAssignSelectedIds((prev) =>
                        e.target.checked
                          ? [...prev, p.id]
                          : prev.filter((id) => id !== p.id)
                      );
                    }}
                  />
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {p.subjectCode} · {p.semesterLabel}
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                      {p.syllabusExperimentTitle}
                    </p>
                  </div>
                </label>
              ))}
            </div>

            <div className="flex justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={() => setAssigningVisual(null)}
                className="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveMultiAssign}
                className="min-h-[38px] px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold inline-flex items-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>Save Links ({assignSelectedIds.length})</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {viewerItem && (
        <ImageViewerModal
          item={viewerItem}
          allVisuals={visuals}
          onClose={() => setViewerItem(null)}
          onSelectVisual={(next) => setViewerItem(next)}
          onUpdated={() => loadAll()}
        />
      )}
    </div>
  );
}
