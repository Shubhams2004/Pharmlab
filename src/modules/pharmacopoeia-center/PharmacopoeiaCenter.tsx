import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookMarked,
  BookOpen,
  ExternalLink,
  FlaskConical,
  GitCompare,
  Globe,
  Loader2,
  Scale,
  Search,
  ShieldCheck
} from 'lucide-react';
import { useLibraryNavigation } from '../../context/LibraryNavigationContext';
import PdfReader from '../knowledge-library/PdfReader';
import { getAllBooks } from '../knowledge-library/libraryDb';
import { LibraryBookMeta } from '../knowledge-library/types';
import { getAllPharmacopoeiaProfiles, getAllReferences } from '../reference-center/referenceDb';
import { PharmacopoeiaProfileMeta, ReferenceItem } from '../reference-center/types';
import { sanitizeHttpUrl } from '../resource-hub/utils';
import DrugIntelligenceView, { DrugIntelligenceSubView } from './DrugIntelligenceView';
import {
  attachEvidenceToDrug,
  deleteDrug,
  getAllDrugs,
  markDrugOpened,
  removeEvidenceFromDrug,
  toggleDrugBookmark,
  updateDrug,
  upsertDrug
} from './drugDb';
import { PHARMACOPOEIA_DIRECTORY } from './pharmacopoeiaCatalog';
import {
  DrugEvidenceAttachment,
  DrugRecord,
  PharmacopoeiaCenterJumpTarget,
  PharmacopoeiaCenterTab,
  PharmacopoeiaDirectoryEntry
} from './types';

interface PharmacopoeiaCenterProps {
  jumpTarget?: PharmacopoeiaCenterJumpTarget;
}

const COMPENDIA_ACCESS_LABELS: Record<PharmacopoeiaDirectoryEntry['accessType'], string> = {
  open_access_portal: 'Open-Access Official Portal',
  national_portal_partial: 'National Portal (Registration / Selective Open Access)',
  subscription_portal: 'Authorized / Institutional Subscription',
  local_pdf_linked: 'Local PDF Linked'
};

export default function PharmacopoeiaCenter({ jumpTarget }: PharmacopoeiaCenterProps) {
  const { setWorkspaceSection, recordActivity, openReferenceCenter } = useLibraryNavigation();

  const [activeTab, setActiveTab] = useState<PharmacopoeiaCenterTab>('dashboard');
  const [selectedEntryId, setSelectedEntryId] = useState<string>('pc_ip');
  const [selectedDrugId, setSelectedDrugId] = useState<string | null>(null);
  const [directoryQuery, setDirectoryQuery] = useState('');

  const [drugs, setDrugs] = useState<DrugRecord[]>([]);
  const [books, setBooks] = useState<LibraryBookMeta[]>([]);
  const [references, setReferences] = useState<ReferenceItem[]>([]);
  const [pharmaProfiles, setPharmaProfiles] = useState<PharmacopoeiaProfileMeta[]>([]);
  const [loading, setLoading] = useState(true);

  const [readerState, setReaderState] = useState<{
    book: LibraryBookMeta;
    pageNumber?: number;
    searchQuery?: string;
    nonce: number;
  } | null>(null);

  const loadWorkspaceData = useCallback(async () => {
    setLoading(true);
    try {
      const [loadedDrugs, loadedBooks, loadedRefs, loadedProfiles] = await Promise.all([
        getAllDrugs(),
        getAllBooks(),
        getAllReferences(),
        getAllPharmacopoeiaProfiles()
      ]);
      setDrugs(loadedDrugs);
      setBooks(loadedBooks);
      setReferences(loadedRefs);
      setPharmaProfiles(loadedProfiles);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWorkspaceData();
  }, [loadWorkspaceData]);

  // Apply external jump target cleanly per nonce
  const lastNonceRef = useRef<number>(0);
  useEffect(() => {
    if (!jumpTarget || jumpTarget.nonce === 0) return;
    if (lastNonceRef.current === jumpTarget.nonce) return;
    lastNonceRef.current = jumpTarget.nonce;

    setReaderState(null);
    if (jumpTarget.drugId) {
      setSelectedDrugId(jumpTarget.drugId);
      setActiveTab(jumpTarget.tab || 'drugs');
      return;
    }
    if (jumpTarget.entryId) {
      setSelectedEntryId(jumpTarget.entryId);
      setActiveTab(jumpTarget.tab || 'directory');
      return;
    }
    if (jumpTarget.tab) {
      setActiveTab(jumpTarget.tab);
    }
    if (jumpTarget.query) {
      setDirectoryQuery(jumpTarget.query);
    }
  }, [jumpTarget]);

  // Sync workspace header breadcrumb
  useEffect(() => {
    if (readerState) return;
    const labels: Record<PharmacopoeiaCenterTab, string> = {
      dashboard: 'Overview',
      directory: 'Compendia Directory',
      compare: 'Compare Compendia',
      portals: 'Official Portals',
      drugs: 'Drug Knowledge Index',
      monographs: 'Monograph Discovery',
      analytical: 'Analytical Methods',
      drug_compare: 'Compare Drugs'
    };
    setWorkspaceSection('Pharmacopoeia & Drug Center', labels[activeTab] || 'Overview');
  }, [activeTab, readerState, setWorkspaceSection]);

  const refById = useMemo(() => new Map(references.map((r) => [r.id, r])), [references]);
  const bookById = useMemo(() => new Map(books.map((b) => [b.id, b])), [books]);

  const filteredDirectory = useMemo(() => {
    const q = directoryQuery.trim().toLowerCase();
    if (!q) return PHARMACOPOEIA_DIRECTORY;
    return PHARMACOPOEIA_DIRECTORY.filter((entry) =>
      `${entry.code} ${entry.name} ${entry.issuingAuthority} ${entry.jurisdiction} ${entry.scopeSummary} ${entry.bpharmRelevance}`
        .toLowerCase()
        .includes(q)
    );
  }, [directoryQuery]);

  const selectedDirectoryEntry = useMemo(
    () =>
      PHARMACOPOEIA_DIRECTORY.find((e) => e.id === selectedEntryId) ||
      PHARMACOPOEIA_DIRECTORY[0],
    [selectedEntryId]
  );

  const handleOpenPdfReader = useCallback(
    (book: LibraryBookMeta, pageNumber?: number, searchQuery?: string) => {
      recordActivity({
        key: `book:${book.id}`,
        kind: 'book',
        title: book.title,
        subtitle: `Page ${pageNumber || book.lastReadPage || 1} of ${book.pageCount}`,
        moduleId: 'pharmacopoeia_center',
        bookId: book.id,
        pageNumber: pageNumber || book.lastReadPage || 1
      });
      setReaderState({
        book,
        pageNumber: pageNumber || book.lastReadPage || 1,
        searchQuery,
        nonce: Date.now()
      });
    },
    [recordActivity]
  );

  // Drug DB mutation wrappers
  const handleToggleDrugBookmark = useCallback(async (drugId: string) => {
    const updated = await toggleDrugBookmark(drugId);
    if (updated) {
      setDrugs((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
    }
  }, []);

  const handleMarkDrugOpened = useCallback(
    async (drugId: string) => {
      const updated = await markDrugOpened(drugId);
      if (updated) {
        setDrugs((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
        recordActivity({
          key: `drug:${updated.id}`,
          kind: 'department',
          title: updated.genericName,
          subtitle: `Drug Workspace · ${updated.drugClass}`,
          moduleId: 'pharmacopoeia_center'
        });
      }
    },
    [recordActivity]
  );

  const handleUpsertDrug = useCallback(async (record: DrugRecord) => {
    const res = await upsertDrug(record);
    if (!res.duplicateOf) {
      setDrugs((prev) => [res.saved, ...prev.filter((d) => d.id !== res.saved.id)]);
    }
    return res;
  }, []);

  const handleUpdateDrug = useCallback(async (drugId: string, patch: Partial<DrugRecord>) => {
    const updated = await updateDrug(drugId, patch);
    if (updated) {
      setDrugs((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
    }
    return updated;
  }, []);

  const handleDeleteDrug = useCallback(async (drugId: string) => {
    await deleteDrug(drugId);
    setDrugs((prev) => prev.filter((d) => d.id !== drugId));
  }, []);

  const handleAttachEvidence = useCallback(
    async (drugId: string, attachment: DrugEvidenceAttachment) => {
      const updated = await attachEvidenceToDrug(drugId, attachment);
      if (updated) {
        setDrugs((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
      }
    },
    []
  );

  const handleRemoveEvidence = useCallback(async (drugId: string, attachmentId: string) => {
    const updated = await removeEvidenceFromDrug(drugId, attachmentId);
    if (updated) {
      setDrugs((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
    }
  }, []);

  if (readerState) {
    return (
      <div className="space-y-4">
        <PdfReader
          book={readerState.book}
          initialPage={readerState.pageNumber}
          initialSearchQuery={readerState.searchQuery}
          jumpNonce={readerState.nonce}
          onBack={() => {
            setReaderState(null);
            loadWorkspaceData();
          }}
        />
      </div>
    );
  }

  const isDrugSubView =
    activeTab === 'drugs' ||
    activeTab === 'monographs' ||
    activeTab === 'analytical' ||
    activeTab === 'drug_compare';

  const mappedDrugSubView: DrugIntelligenceSubView =
    activeTab === 'monographs'
      ? 'monographs'
      : activeTab === 'analytical'
        ? 'analytical'
        : activeTab === 'drug_compare'
          ? 'compare'
          : selectedDrugId
            ? 'workspace'
            : 'index';

  return (
    <div className="space-y-6 pb-12">
      {/* Main Header */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              PharmaLab P4.3.1 &amp; P4.3.2 · Pharmacopoeia Compendia &amp; Drug Monograph Intelligence
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Pharmacopoeia &amp; Drug Intelligence Center
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-3xl leading-relaxed">
              Official pharmacopoeial directory (IP, BP, USP–NF, Ph. Eur., WHO Ph. Int., JP, ChP, Martindale) unified with the normalized Drug &amp; Monograph Knowledge Engine.
            </p>
          </div>

          <button
            type="button"
            onClick={() => openReferenceCenter({ section: 'pharmacopoeias' })}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/40 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200 shrink-0"
          >
            <Scale className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Open Full Reference Center</span>
          </button>
        </div>

        {/* Navigation Strip */}
        <nav
          aria-label="Pharmacopoeia Center tabs"
          className="flex items-center gap-1 overflow-x-auto p-1 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl"
        >
          {(
            [
              { id: 'dashboard', label: 'Overview' },
              { id: 'drugs', label: 'Drug Index & Workspaces' },
              { id: 'monographs', label: 'Monograph Discovery' },
              { id: 'analytical', label: 'Analytical Methods' },
              { id: 'drug_compare', label: 'Compare Drugs' },
              { id: 'directory', label: 'Compendia Directory' },
              { id: 'compare', label: 'Compare Compendia' },
              { id: 'portals', label: 'Official Portals' }
            ] as Array<{ id: PharmacopoeiaCenterTab; label: string }>
          ).map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  if (t.id === 'drugs') setSelectedDrugId(null);
                  setActiveTab(t.id);
                }}
                className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-emerald-600 text-white font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </nav>
      </section>

      {loading ? (
        <div className="py-16 flex items-center justify-center gap-2 text-sm text-slate-500">
          <Loader2 className="w-5 h-5 animate-spin text-emerald-600" />
          <span>Loading Pharmacopoeia &amp; Drug Knowledge Base...</span>
        </div>
      ) : (
        <>
          {/* OVERVIEW DASHBOARD */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              <section className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 dark:border-slate-800 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-900 rounded-2xl overflow-hidden">
                {[
                  {
                    label: 'Official Compendia',
                    val: PHARMACOPOEIA_DIRECTORY.length,
                    onClick: () => setActiveTab('directory')
                  },
                  {
                    label: 'Indexed Drug Substances',
                    val: drugs.length,
                    onClick: () => setActiveTab('drugs')
                  },
                  {
                    label: 'Documented Assays & Tests',
                    val: drugs.reduce((sum, d) => sum + d.analyticalMethods.length, 0),
                    onClick: () => setActiveTab('analytical')
                  },
                  {
                    label: 'Local PDFs Searchable',
                    val: books.filter((b) => b.hasSearchableText).length,
                    onClick: () => setActiveTab('monographs')
                  }
                ].map((stat) => (
                  <button
                    key={stat.label}
                    type="button"
                    onClick={stat.onClick}
                    className="p-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                  >
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{stat.label}</p>
                    <p className="font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
                      {stat.val}
                    </p>
                  </button>
                ))}
              </section>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3.5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <FlaskConical className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <span>Quick Drug Workspaces</span>
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('drugs')}
                      className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
                    >
                      All {drugs.length} Drugs
                    </button>
                  </div>
                  <div className="space-y-2">
                    {drugs.slice(0, 5).map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => {
                          setSelectedDrugId(d.id);
                          setActiveTab('drugs');
                        }}
                        className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/40 flex items-center justify-between gap-3 text-left transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            {d.genericName}
                            {d.molecularFormula ? ` (${d.molecularFormula})` : ''}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {d.drugClass} · {d.analyticalMethods.length} methods
                          </p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-emerald-600 shrink-0" />
                      </button>
                    ))}
                  </div>
                </section>

                <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3.5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <BookMarked className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <span>Global Pharmacopoeial Compendia</span>
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('directory')}
                      className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
                    >
                      Directory ({PHARMACOPOEIA_DIRECTORY.length})
                    </button>
                  </div>
                  <div className="space-y-2">
                    {PHARMACOPOEIA_DIRECTORY.slice(0, 5).map((entry) => (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => {
                          setSelectedEntryId(entry.id);
                          setActiveTab('directory');
                        }}
                        className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/40 flex items-center justify-between gap-3 text-left transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            {entry.name}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {entry.jurisdiction} · {COMPENDIA_ACCESS_LABELS[entry.accessType]}
                          </p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                      </button>
                    ))}
                  </div>
                </section>
              </div>
            </div>
          )}

          {/* P4.3.2 DRUG & MONOGRAPH INTELLIGENCE VIEWS */}
          {isDrugSubView && (
            <DrugIntelligenceView
              drugs={drugs}
              books={books}
              references={references}
              pharmaProfiles={pharmaProfiles}
              initialDrugId={selectedDrugId}
              initialSubView={mappedDrugSubView}
              initialQuery={directoryQuery || null}
              onOpenPdfReader={handleOpenPdfReader}
              onOpenReference={(refId) => openReferenceCenter({ referenceId: refId })}
              onToggleBookmark={handleToggleDrugBookmark}
              onMarkOpened={handleMarkDrugOpened}
              onUpsertDrug={handleUpsertDrug}
              onUpdateDrug={handleUpdateDrug}
              onDeleteDrug={handleDeleteDrug}
              onAttachEvidence={handleAttachEvidence}
              onRemoveEvidence={handleRemoveEvidence}
            />
          )}

          {/* P4.3.1 COMPENDIA DIRECTORY */}
          {activeTab === 'directory' && (
            <div className="space-y-5">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={directoryQuery}
                    onChange={(e) => setDirectoryQuery(e.target.value)}
                    placeholder="Filter compendia by name, authority, jurisdiction, or B.Pharm topic..."
                    className="w-full min-h-[44px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl pl-10 pr-4 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <div className="space-y-2.5">
                  {filteredDirectory.map((entry) => {
                    const selected = entry.id === selectedDirectoryEntry.id;
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => setSelectedEntryId(entry.id)}
                        className={`w-full text-left p-4 rounded-2xl border transition-colors ${
                          selected
                            ? 'bg-emerald-500/10 border-emerald-500/50'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                          {entry.code} · {entry.jurisdiction}
                        </p>
                        <p className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                          {entry.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                          {entry.scopeSummary}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* Selected Compendium Profile */}
                <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
                  {(() => {
                    const entry = selectedDirectoryEntry;
                    const linkedRef = entry.referenceItemId
                      ? refById.get(entry.referenceItemId)
                      : undefined;
                    const linkedBook = linkedRef?.linkedBookId
                      ? bookById.get(linkedRef.linkedBookId)
                      : undefined;
                    const safeUrl = sanitizeHttpUrl(entry.officialPortalUrl);

                    return (
                      <>
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                          <div className="space-y-1">
                            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                              {entry.code} · {COMPENDIA_ACCESS_LABELS[entry.accessType]}
                            </p>
                            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                              {entry.name}
                            </h2>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              Authority: {entry.issuingAuthority}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {linkedBook && (
                              <button
                                type="button"
                                onClick={() => handleOpenPdfReader(linkedBook, 1)}
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                              >
                                <BookOpen className="w-4 h-4" />
                                <span>Open Linked PDF</span>
                              </button>
                            )}
                            {linkedRef && (
                              <button
                                type="button"
                                onClick={() => openReferenceCenter({ referenceId: linkedRef.id })}
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200"
                              >
                                <span>12-Section Workspace</span>
                              </button>
                            )}
                            {safeUrl && (
                              <a
                                href={safeUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                                <span>Official Portal</span>
                              </a>
                            )}
                          </div>
                        </div>

                        <div className="space-y-4 text-xs leading-relaxed">
                          <p className="text-slate-700 dark:text-slate-300">{entry.scopeSummary}</p>

                          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
                            <p className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                              <ShieldCheck className="w-4 h-4 text-emerald-600" />
                              <span>Access &amp; Verification Note</span>
                            </p>
                            <p className="text-slate-600 dark:text-slate-400">{entry.accessSummary}</p>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <h3 className="font-bold text-slate-900 dark:text-white">
                                Typical Monograph Architecture
                              </h3>
                              <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-300">
                                {entry.monographStructure.map((item) => (
                                  <li key={item}>{item}</li>
                                ))}
                              </ul>
                            </div>

                            <div className="space-y-2">
                              <h3 className="font-bold text-slate-900 dark:text-white">
                                Analytical Highlights
                              </h3>
                              <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-300">
                                {entry.analyticalHighlights.map((item) => (
                                  <li key={item}>{item}</li>
                                ))}
                              </ul>
                            </div>
                          </div>

                          <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                            <p className="font-semibold text-slate-800 dark:text-slate-200">
                              B.Pharm Syllabus Relevance
                            </p>
                            <p className="text-slate-600 dark:text-slate-400 mt-0.5">
                              {entry.bpharmRelevance}
                            </p>
                          </div>
                        </div>
                      </>
                    );
                  })()}
                </div>
              </div>
            </div>
          )}

          {/* P4.3.1 COMPENDIA COMPARISON */}
          {activeTab === 'compare' && (
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="space-y-1">
                <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <GitCompare className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Global Pharmacopoeia Compendia Comparison</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Side-by-side regulatory authority, access model, and B.Pharm analytical coverage across major pharmacopoeias.
                </p>
              </div>

              <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
                      <th className="p-3 font-bold text-slate-700 dark:text-slate-300">Code</th>
                      <th className="p-3 font-bold text-slate-700 dark:text-slate-300">Jurisdiction &amp; Authority</th>
                      <th className="p-3 font-bold text-slate-700 dark:text-slate-300">Access Status</th>
                      <th className="p-3 font-bold text-slate-700 dark:text-slate-300">Monograph Focus</th>
                      <th className="p-3 font-bold text-slate-700 dark:text-slate-300">Portal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {PHARMACOPOEIA_DIRECTORY.map((entry) => {
                      const safeUrl = sanitizeHttpUrl(entry.officialPortalUrl);
                      return (
                        <tr key={entry.id} className="align-top">
                          <td className="p-3 font-bold text-slate-900 dark:text-white whitespace-nowrap">
                            {entry.code}
                          </td>
                          <td className="p-3 text-slate-700 dark:text-slate-300">
                            <p className="font-semibold">{entry.jurisdiction}</p>
                            <p className="text-slate-500 dark:text-slate-400">{entry.issuingAuthority}</p>
                          </td>
                          <td className="p-3 text-slate-600 dark:text-slate-300">
                            <p className="font-semibold">{COMPENDIA_ACCESS_LABELS[entry.accessType]}</p>
                            <p className="text-slate-500 dark:text-slate-400">{entry.accessSummary}</p>
                          </td>
                          <td className="p-3 text-slate-600 dark:text-slate-300">
                            {entry.analyticalHighlights[0]}
                          </td>
                          <td className="p-3 whitespace-nowrap">
                            {safeUrl && (
                              <a
                                href={safeUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold hover:underline"
                              >
                                <span>Portal</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* P4.3.1 OFFICIAL PORTALS */}
          {activeTab === 'portals' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {PHARMACOPOEIA_DIRECTORY.map((entry) => {
                const safeUrl = sanitizeHttpUrl(entry.officialPortalUrl);
                return (
                  <article
                    key={entry.id}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        {entry.code} · {COMPENDIA_ACCESS_LABELS[entry.accessType]}
                      </p>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        {entry.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {entry.issuingAuthority}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed pt-1">
                        {entry.accessSummary}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedEntryId(entry.id);
                          setActiveTab('directory');
                        }}
                        className="text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-emerald-600"
                      >
                        Inspect Structure
                      </button>

                      {safeUrl && (
                        <a
                          href={safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                        >
                          <Globe className="w-3.5 h-3.5" />
                          <span>Visit Official Portal</span>
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
