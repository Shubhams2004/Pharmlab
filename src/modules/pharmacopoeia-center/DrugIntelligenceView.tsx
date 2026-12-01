import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Beaker,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Box,
  CheckCircle2,
  Compass,
  ExternalLink,
  Eye,
  FileText,
  FlaskConical,
  GitCompare,
  Globe,
  GraduationCap,
  Layers,
  Loader2,
  Microscope,
  Plus,
  Save,
  Scale,
  Search,
  ShieldCheck,
  Trash2,
  Wrench
} from 'lucide-react';
import { useLibraryNavigation } from '../../context/LibraryNavigationContext';
import { LibraryBookMeta } from '../knowledge-library/types';
import { TextbookRetrievalBundle, TextbookSearchHit } from '../enrichment-workspace/textbookSearchEngine';
import { discoverResearchPapers } from '../reference-center/researchDiscovery';
import { PharmacopoeiaProfileMeta, ReferenceItem, ResearchDiscoveryCandidate } from '../reference-center/types';
import { sanitizeHttpUrl } from '../resource-hub/utils';
import { resolveDrugLearningChains } from './drugConnections';
import {
  lookupDrugOnPubChem,
  makeStableDrugId,
  PubChemLookupResult,
  searchDrugIndex
} from './drugDb';
import {
  discoverMonographs,
  MonographDiscoveryBundle,
  retrieveTextbookEvidenceForDrug
} from './monographDiscovery';
import {
  ANALYTICAL_TECHNIQUES,
  AnalyticalTechniqueType,
  DataProvenanceKind,
  DrugAnalyticalMethod,
  DrugEvidenceAttachment,
  DrugRecord,
  DrugSectionKey,
  PROVENANCE_LABELS
} from './types';

export type DrugIntelligenceSubView = 'index' | 'workspace' | 'monographs' | 'analytical' | 'compare';

export interface DrugIntelligenceViewProps {
  drugs: DrugRecord[];
  books: LibraryBookMeta[];
  references: ReferenceItem[];
  pharmaProfiles: PharmacopoeiaProfileMeta[];
  initialDrugId?: string | null;
  initialSubView?: DrugIntelligenceSubView;
  initialQuery?: string | null;
  onOpenPdfReader: (book: LibraryBookMeta, pageNumber?: number, searchQuery?: string) => void;
  onOpenReference?: (referenceId: string) => void;
  onToggleBookmark: (drugId: string) => Promise<void> | void;
  onMarkOpened: (drugId: string) => Promise<void> | void;
  onUpsertDrug: (record: DrugRecord) => Promise<{ saved: DrugRecord; duplicateOf: DrugRecord | null }>;
  onUpdateDrug: (drugId: string, patch: Partial<DrugRecord>) => Promise<DrugRecord | null | void>;
  onDeleteDrug: (drugId: string) => Promise<void> | void;
  onAttachEvidence: (drugId: string, attachment: DrugEvidenceAttachment) => Promise<void> | void;
  onRemoveEvidence: (drugId: string, attachmentId: string) => Promise<void> | void;
}

const NOT_DOCUMENTED = 'Not documented in available sources';

const SECTION_LABELS: Record<DrugSectionKey, string> = {
  identity: 'Identity',
  pharmaceutical: 'Pharmaceutical Info',
  analytical: 'Analytical Intelligence',
  academic: 'Academic Connections',
  monographs: 'Pharmacopoeial Monographs'
};

export default function DrugIntelligenceView({
  drugs,
  books,
  references,
  pharmaProfiles,
  initialDrugId,
  initialSubView = 'index',
  initialQuery,
  onOpenPdfReader,
  onOpenReference,
  onToggleBookmark,
  onMarkOpened,
  onUpsertDrug,
  onUpdateDrug,
  onDeleteDrug,
  onAttachEvidence,
  onRemoveEvidence
}: DrugIntelligenceViewProps) {
  const {
    openAsset3DEngine,
    openAcademicExplorer,
    openInteractiveExperiments,
    openStudyMode,
    openVisualLibrary,
    openReferenceCenter,
    navigateToModule
  } = useLibraryNavigation();

  const [subView, setSubView] = useState<DrugIntelligenceSubView>(initialSubView);
  const [selectedDrugId, setSelectedDrugId] = useState<string>(
    initialDrugId || drugs[0]?.id || 'drug_paracetamol'
  );
  const [searchQuery, setSearchQuery] = useState(initialQuery || '');
  const [classFilter, setClassFilter] = useState<string>('all');
  const [techniqueFilter, setTechniqueFilter] = useState<string>('all');
  const [pharmaFilter, setPharmaFilter] = useState<string>('all');
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);

  // Sync external initial selections
  useEffect(() => {
    if (initialSubView) setSubView(initialSubView);
  }, [initialSubView]);

  useEffect(() => {
    if (initialDrugId && drugs.some((d) => d.id === initialDrugId)) {
      setSelectedDrugId(initialDrugId);
      if (initialSubView === 'index') {
        setSubView('workspace');
      }
    }
  }, [initialDrugId, initialSubView, drugs]);

  useEffect(() => {
    if (initialQuery) setSearchQuery(initialQuery);
  }, [initialQuery]);

  // Fallback if selected drug disappears
  useEffect(() => {
    if (drugs.length > 0 && !drugs.some((d) => d.id === selectedDrugId)) {
      setSelectedDrugId(drugs[0].id);
    }
  }, [drugs, selectedDrugId]);

  const selectedDrug = useMemo(
    () => drugs.find((d) => d.id === selectedDrugId) || drugs[0] || null,
    [drugs, selectedDrugId]
  );

  const bookMap = useMemo(() => new Map(books.map((b) => [b.id, b])), [books]);

  // Notice banner
  const [actionNotice, setActionNotice] = useState<{
    type: 'info' | 'warning' | 'error';
    message: string;
  } | null>(null);

  // PubChem lookup & Add manual drug
  const [showAddPanel, setShowAddPanel] = useState<'none' | 'pubchem' | 'manual'>('none');
  const [pubchemQuery, setPubchemQuery] = useState('');
  const [pubchemLoading, setPubchemLoading] = useState(false);
  const [pubchemResult, setPubchemResult] = useState<PubChemLookupResult | null>(null);
  const [pubchemClassInput, setPubchemClassInput] = useState('');

  const [manualName, setManualName] = useState('');
  const [manualChemName, setManualChemName] = useState('');
  const [manualSynonyms, setManualSynonyms] = useState('');
  const [manualClass, setManualClass] = useState('');
  const [manualFormula, setManualFormula] = useState('');
  const [manualMw, setManualMw] = useState('');
  const [manualDosage, setManualDosage] = useState('');
  const [manualSolubility, setManualSolubility] = useState('');

  // Image failure tracker so offline PubChem PNG never displays broken image icon
  const [brokenImgIds, setBrokenImgIds] = useState<Record<string, boolean>>({});

  // Monograph Discovery state
  const [monoQuery, setMonoQuery] = useState('');
  const [monoBundle, setMonoBundle] = useState<MonographDiscoveryBundle | null>(null);
  const [monoLoading, setMonoLoading] = useState(false);
  const [selectedDrugMonoBundle, setSelectedDrugMonoBundle] = useState<MonographDiscoveryBundle | null>(null);

  // Research supplementary lookup inside Monograph Discovery
  const [litLoading, setLitLoading] = useState(false);
  const [litPapers, setLitPapers] = useState<ResearchDiscoveryCandidate[]>([]);
  const [litError, setLitError] = useState<string | null>(null);

  // Textbook Evidence Retrieval state (P4.2.3 reuse)
  const [evidenceSectionFocus, setEvidenceSectionFocus] = useState<DrugSectionKey>('analytical');
  const [textbookBundle, setTextbookBundle] = useState<TextbookRetrievalBundle | null>(null);
  const [textbookLoading, setTextbookLoading] = useState(false);

  // Personal notes draft
  const [notesDraft, setNotesDraft] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);

  useEffect(() => {
    setNotesDraft(selectedDrug?.personalNotes || '');
    setTextbookBundle(null);
  }, [selectedDrug?.id, selectedDrug?.personalNotes]);

  // Automatic 5-tier Monograph Discovery whenever workspace drug changes
  useEffect(() => {
    if (!selectedDrug) return;
    let cancelled = false;
    discoverMonographs({
      query: selectedDrug.genericName,
      drug: selectedDrug,
      preloaded: { books, pagesByBookId: {}, references, pharmaProfiles }
    })
      .then((res) => {
        if (!cancelled) setSelectedDrugMonoBundle(res);
      })
      .catch(() => {
        if (!cancelled) setSelectedDrugMonoBundle(null);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedDrug, books, references, pharmaProfiles]);

  // Compare selection (up to 3 drugs)
  const [compareIds, setCompareIds] = useState<string[]>(() =>
    drugs.slice(0, 2).map((d) => d.id)
  );

  useEffect(() => {
    setCompareIds((prev) => {
      const valid = prev.filter((id) => drugs.some((d) => d.id === id));
      if (valid.length >= 2) return valid;
      return drugs.slice(0, Math.min(3, drugs.length)).map((d) => d.id);
    });
  }, [drugs]);

  const toggleCompareDrug = (drugId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(drugId)) {
        return prev.length <= 2 ? prev : prev.filter((id) => id !== drugId);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), drugId];
      }
      return [...prev, drugId];
    });
  };

  // Distinct filter facets from actual indexed drugs
  const drugClasses = useMemo(
    () => Array.from(new Set(drugs.map((d) => d.drugClass).filter(Boolean))).sort(),
    [drugs]
  );

  const filteredDrugs = useMemo(() => {
    const q = searchQuery.trim();
    const baseList =
      q.length >= 2 ? searchDrugIndex(drugs, q).map((hit) => ({ drug: hit.drug, reason: hit.matchReason })) : drugs.map((d) => ({ drug: d, reason: '' }));

    return baseList.filter(({ drug }) => {
      if (bookmarkedOnly && !drug.bookmarked) return false;
      if (classFilter !== 'all' && drug.drugClass !== classFilter) return false;
      if (
        techniqueFilter !== 'all' &&
        !drug.analyticalMethods.some((m) => m.technique === techniqueFilter)
      ) {
        return false;
      }
      if (
        pharmaFilter !== 'all' &&
        !drug.pharmacopoeialRefs.some((p) => p.pharmacopoeiaCode === pharmaFilter)
      ) {
        return false;
      }
      return true;
    });
  }, [drugs, searchQuery, bookmarkedOnly, classFilter, techniqueFilter, pharmaFilter]);

  // Analytical explorer aggregate list
  const [analyticalTechFilter, setAnalyticalTechFilter] = useState<AnalyticalTechniqueType | 'all'>('all');
  const analyticalIndexRows = useMemo(() => {
    const rows: Array<{ drug: DrugRecord; method: DrugAnalyticalMethod }> = [];
    for (const d of drugs) {
      for (const m of d.analyticalMethods) {
        if (analyticalTechFilter !== 'all' && m.technique !== analyticalTechFilter) continue;
        rows.push({ drug: d, method: m });
      }
    }
    return rows;
  }, [drugs, analyticalTechFilter]);

  const openWorkspaceForDrug = useCallback(
    (drug: DrugRecord) => {
      setSelectedDrugId(drug.id);
      setSubView('workspace');
      onMarkOpened(drug.id);
    },
    [onMarkOpened]
  );

  // PubChem Lookup Handler
  const handleRunPubChemLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionNotice(null);
    setPubchemLoading(true);
    setPubchemResult(null);
    try {
      const res = await lookupDrugOnPubChem(pubchemQuery);
      setPubchemResult(res);
    } catch (err) {
      setActionNotice({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to query NCBI PubChem.'
      });
    } finally {
      setPubchemLoading(false);
    }
  };

  const handleSavePubChemDrug = async () => {
    if (!pubchemResult) return;
    const now = Date.now();
    const record: DrugRecord = {
      id: makeStableDrugId(pubchemResult.genericName),
      genericName: pubchemResult.genericName,
      chemicalName: pubchemResult.iupacName,
      synonyms: pubchemResult.synonyms,
      salts: [],
      apiName: pubchemResult.genericName,
      dosageForms: [],
      drugClass: pubchemClassInput.trim() || 'Pharmaceutical Substance (PubChem Record)',
      molecularFormula: pubchemResult.molecularFormula,
      molecularWeight: pubchemResult.molecularWeight,
      pubchemCid: pubchemResult.cid,
      chemicalStructureUrl: pubchemResult.structureImageUrl,
      chemicalStructureSource: `NCBI PubChem CID ${pubchemResult.cid}`,
      asset3dQuery: pubchemResult.genericName,
      identificationTests: [],
      assayMethods: [],
      analyticalMethods: [],
      qcTests: [],
      calculations: [],
      academicConnections: [],
      pharmacopoeialRefs: [],
      evidenceAttachments: [],
      provenanceBySection: {
        identity: {
          provenance: 'public_academic',
          sourceNote: `NCBI PubChem PUG REST CID ${pubchemResult.cid}`,
          verified: true,
          updatedAt: now
        }
      },
      bookmarked: false,
      isSystemCatalog: false,
      createdAt: now,
      updatedAt: now,
      lastOpenedAt: now
    };

    const { saved, duplicateOf } = await onUpsertDrug(record);
    if (duplicateOf) {
      setActionNotice({
        type: 'warning',
        message: `"${duplicateOf.genericName}" already exists in the Drug Knowledge Index (duplicate prevented). Opened existing workspace.`
      });
      setSelectedDrugId(duplicateOf.id);
      setSubView('workspace');
    } else {
      setActionNotice({
        type: 'info',
        message: `Added "${saved.genericName}" (PubChem CID ${pubchemResult.cid}) to Drug Knowledge Index.`
      });
      setPubchemResult(null);
      setPubchemQuery('');
      setPubchemClassInput('');
      setShowAddPanel('none');
      setSelectedDrugId(saved.id);
      setSubView('workspace');
    }
  };

  const handleSaveManualDrug = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = manualName.trim();
    if (cleanName.length < 2) {
      setActionNotice({ type: 'error', message: 'Enter a generic drug or substance name.' });
      return;
    }
    const now = Date.now();
    const record: DrugRecord = {
      id: makeStableDrugId(cleanName),
      genericName: cleanName,
      chemicalName: manualChemName.trim() || undefined,
      synonyms: manualSynonyms
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      salts: [],
      apiName: cleanName,
      dosageForms: manualDosage
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      drugClass: manualClass.trim() || 'User-Added Pharmaceutical Substance',
      molecularFormula: manualFormula.trim() || undefined,
      molecularWeight: manualMw.trim() || undefined,
      solubility: manualSolubility.trim() || undefined,
      identificationTests: [],
      assayMethods: [],
      analyticalMethods: [],
      qcTests: [],
      calculations: [],
      academicConnections: [],
      pharmacopoeialRefs: [],
      evidenceAttachments: [],
      provenanceBySection: {
        identity: {
          provenance: 'user_added',
          sourceNote: 'Entered manually by user',
          verified: false,
          updatedAt: now
        }
      },
      bookmarked: false,
      isSystemCatalog: false,
      createdAt: now,
      updatedAt: now,
      lastOpenedAt: now
    };

    const { saved, duplicateOf } = await onUpsertDrug(record);
    if (duplicateOf) {
      setActionNotice({
        type: 'warning',
        message: `"${duplicateOf.genericName}" already exists in the index (duplicate prevented).`
      });
      setSelectedDrugId(duplicateOf.id);
      setSubView('workspace');
    } else {
      setActionNotice({
        type: 'info',
        message: `Added "${saved.genericName}" as a User-Added drug record.`
      });
      setManualName('');
      setManualChemName('');
      setManualSynonyms('');
      setManualClass('');
      setManualFormula('');
      setManualMw('');
      setManualDosage('');
      setManualSolubility('');
      setShowAddPanel('none');
      setSelectedDrugId(saved.id);
      setSubView('workspace');
    }
  };

  // Run 5-tier Monograph Discovery manually
  const handleRunMonographSearch = useCallback(
    async (rawTerm?: string) => {
      const term = (rawTerm ?? monoQuery).trim();
      if (term.length < 2) return;
      setMonoLoading(true);
      try {
        const matchedDrug =
          drugs.find(
            (d) =>
              d.genericName.toLowerCase() === term.toLowerCase() ||
              d.synonyms.some((s) => s.toLowerCase() === term.toLowerCase())
          ) || null;
        const bundle = await discoverMonographs({
          query: term,
          drug: matchedDrug
        });
        setMonoBundle(bundle);
      } finally {
        setMonoLoading(false);
      }
    },
    [monoQuery, drugs]
  );

  // Optional live Europe PMC lookup for Monograph Discovery
  const handleRunSupplementaryLit = async (term: string) => {
    setLitLoading(true);
    setLitError(null);
    try {
      const res = await discoverResearchPapers(`${term} assay monograph pharmacopoeia`, 'europe_pmc');
      setLitPapers(res.candidates.slice(0, 6));
      if (res.errors.length > 0 && res.candidates.length === 0) {
        setLitError(res.errors[0].message);
      }
    } catch (err) {
      setLitError(err instanceof Error ? err.message : 'Unable to query Europe PMC.');
    } finally {
      setLitLoading(false);
    }
  };

  // Run P4.2.3 Textbook Evidence Retrieval for selected drug
  const handleRetrieveTextbookEvidence = async () => {
    if (!selectedDrug) return;
    setTextbookLoading(true);
    try {
      const bundle = await retrieveTextbookEvidenceForDrug(selectedDrug, evidenceSectionFocus);
      setTextbookBundle(bundle);
    } finally {
      setTextbookLoading(false);
    }
  };

  const handleAttachTextbookHit = async (hit: TextbookSearchHit) => {
    if (!selectedDrug) return;
    const attachment: DrugEvidenceAttachment = {
      id: `ev_${hit.bookId}_${hit.pageNumber}_${evidenceSectionFocus}`,
      targetSection: evidenceSectionFocus,
      bookId: hit.bookId,
      bookTitle: hit.bookTitle,
      authors: hit.authors,
      edition: hit.edition,
      chapterHeading: hit.chapterHeading,
      pageNumber: hit.pageNumber,
      excerpt: hit.passageExcerpt,
      priorityTier: hit.priorityTier,
      provenance: hit.priorityTier === 1 ? 'imported_pdf' : 'textbook_derived',
      attachedAt: Date.now()
    };
    await onAttachEvidence(selectedDrug.id, attachment);
    setActionNotice({
      type: 'info',
      message: `Attached evidence from "${hit.bookTitle}" (p. ${hit.pageNumber}) to ${SECTION_LABELS[evidenceSectionFocus]}.`
    });
  };

  const handleSaveNotes = async () => {
    if (!selectedDrug) return;
    setSavingNotes(true);
    try {
      await onUpdateDrug(selectedDrug.id, { personalNotes: notesDraft });
      setActionNotice({ type: 'info', message: `Saved notes for ${selectedDrug.genericName}.` });
    } finally {
      setSavingNotes(false);
    }
  };

  const handleSectionProvenanceChange = async (
    section: DrugSectionKey,
    provenance: DataProvenanceKind
  ) => {
    if (!selectedDrug) return;
    const existing = selectedDrug.provenanceBySection?.[section];
    await onUpdateDrug(selectedDrug.id, {
      provenanceBySection: {
        ...selectedDrug.provenanceBySection,
        [section]: {
          provenance,
          sourceNote: existing?.sourceNote || PROVENANCE_LABELS[provenance],
          verified: provenance !== 'ai_draft',
          updatedAt: Date.now()
        }
      }
    });
  };

  const selectedDrugChains = useMemo(
    () => (selectedDrug ? resolveDrugLearningChains(selectedDrug) : null),
    [selectedDrug]
  );

  const comparedDrugs = useMemo(
    () => compareIds.map((id) => drugs.find((d) => d.id === id)).filter((d): d is DrugRecord => Boolean(d)),
    [compareIds, drugs]
  );

  return (
    <div className="space-y-5">
      {/* Sub-Navigation Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
        <div className="space-y-0.5">
          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            P4.3.2 · Drug &amp; Monograph Intelligence Engine
          </p>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
            Normalized Pharmaceutical Substance &amp; Analytical Knowledge Base
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {drugs.length} indexed substances · {drugs.reduce((s, d) => s + d.analyticalMethods.length, 0)} analytical methods · Zero fabricated monographs or tolerance limits
          </p>
        </div>

        <nav
          aria-label="Drug intelligence sections"
          className="flex items-center gap-1 overflow-x-auto p-1 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl shrink-0"
        >
          {(
            [
              { id: 'index', label: 'Drug Index' },
              { id: 'workspace', label: 'Drug Workspace' },
              { id: 'monographs', label: 'Monograph Discovery' },
              { id: 'analytical', label: 'Analytical Methods' },
              { id: 'compare', label: `Compare (${comparedDrugs.length})` }
            ] as const
          ).map((t) => {
            const active = subView === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubView(t.id)}
                className={`px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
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
      </div>

      {actionNotice && (
        <div
          className={`rounded-xl p-3.5 border flex items-center justify-between gap-3 text-xs sm:text-sm ${
            actionNotice.type === 'error'
              ? 'bg-rose-500/10 border-rose-500/40 text-rose-700 dark:text-rose-200'
              : actionNotice.type === 'warning'
                ? 'bg-amber-500/10 border-amber-500/40 text-amber-800 dark:text-amber-200'
                : 'bg-emerald-500/10 border-emerald-500/40 text-emerald-800 dark:text-emerald-200'
          }`}
        >
          <span className="font-medium">{actionNotice.message}</span>
          <button
            type="button"
            onClick={() => setActionNotice(null)}
            className="text-xs font-semibold opacity-80 hover:opacity-100"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* ================================================================= */}
      {/* 1. DRUG KNOWLEDGE INDEX                                           */}
      {/* ================================================================= */}
      {subView === 'index' && (
        <div className="space-y-4">
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search drug, synonym (e.g. Acetaminophen, Epsom salt), chemical name, formula (NaCl), assay (Cerimetry), or monograph..."
                  className="w-full min-h-[44px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl pl-10 pr-4 py-2 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddPanel((p) => (p === 'pubchem' ? 'none' : 'pubchem'))}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap"
                >
                  <Globe className="w-4 h-4" />
                  <span>Lookup via PubChem</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddPanel((p) => (p === 'manual' ? 'none' : 'manual'))}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/40 text-slate-800 dark:text-slate-200 text-xs font-semibold whitespace-nowrap"
                >
                  <Plus className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Add Manually</span>
                </button>
              </div>
            </div>

            {/* Filter Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <select
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
                aria-label="Filter by drug class"
                className="min-h-[40px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200"
              >
                <option value="all">All Drug Classes ({drugClasses.length})</option>
                {drugClasses.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <select
                value={techniqueFilter}
                onChange={(e) => setTechniqueFilter(e.target.value)}
                aria-label="Filter by analytical technique"
                className="min-h-[40px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200"
              >
                <option value="all">All Analytical Techniques</option>
                {ANALYTICAL_TECHNIQUES.map((tech) => (
                  <option key={tech} value={tech}>
                    {tech}
                  </option>
                ))}
              </select>

              <select
                value={pharmaFilter}
                onChange={(e) => setPharmaFilter(e.target.value)}
                aria-label="Filter by pharmacopoeia"
                className="min-h-[40px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200"
              >
                <option value="all">All Pharmacopoeias</option>
                <option value="IP">Indian Pharmacopoeia (IP)</option>
                <option value="BP">British Pharmacopoeia (BP)</option>
                <option value="USP-NF">USP–NF</option>
                <option value="Ph. Eur.">Ph. Eur.</option>
                <option value="JP">Japanese Pharmacopoeia (JP)</option>
                <option value="Ph. Int.">WHO Ph. Int.</option>
              </select>

              <button
                type="button"
                onClick={() => setBookmarkedOnly((v) => !v)}
                className={`min-h-[40px] px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                  bookmarkedOnly
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-700 dark:text-amber-300'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                <BookmarkCheck className="w-3.5 h-3.5" />
                <span>Bookmarked Only</span>
              </button>
            </div>

            {/* PubChem Lookup Drawer */}
            {showAddPanel === 'pubchem' && (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-emerald-500/40 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Fetch Authentic Compound Record from NCBI PubChem (NIH)
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Retrieves verified CID, IUPAC name, molecular formula, molecular weight, synonyms, and 2D PNG structure without inventing any field.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAddPanel('none')}
                    className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white"
                  >
                    Close
                  </button>
                </div>

                <form onSubmit={handleRunPubChemLookup} className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={pubchemQuery}
                    onChange={(e) => setPubchemQuery(e.target.value)}
                    placeholder="Enter drug or substance (e.g. Ibuprofen, Metformin, Caffeine)..."
                    className="flex-1 min-h-[44px] px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white"
                  />
                  <button
                    type="submit"
                    disabled={pubchemLoading}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    {pubchemLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                    <span>Query PubChem</span>
                  </button>
                </form>

                {pubchemResult && (
                  <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-start gap-4">
                    <img
                      src={pubchemResult.structureImageUrl}
                      alt={`${pubchemResult.genericName} chemical structure`}
                      className="w-28 h-28 object-contain rounded-lg bg-white border border-slate-200 shrink-0"
                    />
                    <div className="flex-1 space-y-1.5 text-xs">
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {pubchemResult.genericName} · CID {pubchemResult.cid}
                      </p>
                      <p className="text-slate-600 dark:text-slate-300">
                        {pubchemResult.molecularFormula || NOT_DOCUMENTED} · {pubchemResult.molecularWeight || NOT_DOCUMENTED}
                      </p>
                      {pubchemResult.iupacName && (
                        <p className="text-slate-500 dark:text-slate-400">
                          IUPAC: {pubchemResult.iupacName}
                        </p>
                      )}
                      <div className="flex flex-col sm:flex-row gap-2 pt-2">
                        <input
                          type="text"
                          value={pubchemClassInput}
                          onChange={(e) => setPubchemClassInput(e.target.value)}
                          placeholder="Optional drug class (e.g. NSAID, Biguanide)"
                          className="flex-1 min-h-[38px] px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
                        />
                        <button
                          type="button"
                          onClick={handleSavePubChemDrug}
                          className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                        >
                          Save to Drug Index
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Manual Drug Entry Form */}
            {showAddPanel === 'manual' && (
              <form
                onSubmit={handleSaveManualDrug}
                className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Add User-Authored Pharmaceutical Substance
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowAddPanel('none')}
                    className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white"
                  >
                    Cancel
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                  <input
                    type="text"
                    required
                    value={manualName}
                    onChange={(e) => setManualName(e.target.value)}
                    placeholder="Generic / Official Name *"
                    className="min-h-[40px] px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                  />
                  <input
                    type="text"
                    value={manualChemName}
                    onChange={(e) => setManualChemName(e.target.value)}
                    placeholder="Chemical / IUPAC Name"
                    className="min-h-[40px] px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                  />
                  <input
                    type="text"
                    value={manualSynonyms}
                    onChange={(e) => setManualSynonyms(e.target.value)}
                    placeholder="Synonyms (comma-separated)"
                    className="min-h-[40px] px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                  />
                  <input
                    type="text"
                    value={manualClass}
                    onChange={(e) => setManualClass(e.target.value)}
                    placeholder="Drug Classification"
                    className="min-h-[40px] px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                  />
                  <input
                    type="text"
                    value={manualFormula}
                    onChange={(e) => setManualFormula(e.target.value)}
                    placeholder="Molecular Formula"
                    className="min-h-[40px] px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                  />
                  <input
                    type="text"
                    value={manualMw}
                    onChange={(e) => setManualMw(e.target.value)}
                    placeholder="Molecular Weight (g/mol)"
                    className="min-h-[40px] px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                  />
                  <input
                    type="text"
                    value={manualDosage}
                    onChange={(e) => setManualDosage(e.target.value)}
                    placeholder="Dosage Forms (comma-separated)"
                    className="min-h-[40px] px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                  />
                  <input
                    type="text"
                    value={manualSolubility}
                    onChange={(e) => setManualSolubility(e.target.value)}
                    placeholder="Solubility profile"
                    className="sm:col-span-2 min-h-[40px] px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                  >
                    Create Drug Record
                  </button>
                </div>
              </form>
            )}
          </section>

          {/* Filtered Index Results */}
          {filteredDrugs.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center space-y-2">
              <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                No substances matched your current search or filter criteria.
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Try another synonym, formula, or use Lookup via PubChem above to add a verified chemical substance record.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredDrugs.map(({ drug, reason }) => {
                const isSelectedForCompare = compareIds.includes(drug.id);
                return (
                  <article
                    key={drug.id}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/40 rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4 transition-colors"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400 truncate">
                            {drug.drugClass}
                            {drug.molecularFormula ? (
                              <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                                {' '}· {drug.molecularFormula}
                              </span>
                            ) : null}
                          </p>
                          <button
                            type="button"
                            onClick={() => openWorkspaceForDrug(drug)}
                            className="text-left group block w-full mt-0.5"
                          >
                            <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors truncate">
                              {drug.genericName}
                            </h3>
                          </button>
                          {drug.synonyms.length > 0 && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                              Synonyms: {drug.synonyms.slice(0, 3).join(', ')}
                            </p>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => onToggleBookmark(drug.id)}
                          className={`p-2 rounded-lg border shrink-0 transition-colors ${
                            drug.bookmarked
                              ? 'bg-amber-500/15 border-amber-500/40 text-amber-600 dark:text-amber-400'
                              : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                          }`}
                          aria-label={drug.bookmarked ? `Remove bookmark for ${drug.genericName}` : `Bookmark ${drug.genericName}`}
                        >
                          {drug.bookmarked ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                        </button>
                      </div>

                      {reason && (
                        <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                          Match: {reason}
                        </p>
                      )}

                      <p className="text-xs text-slate-600 dark:text-slate-400 tabular-nums leading-relaxed">
                        {drug.dosageForms.length > 0 ? drug.dosageForms.slice(0, 3).join(', ') : 'Substance monograph'}
                        {' · '}
                        {drug.analyticalMethods.length} analytical methods
                        {' · '}
                        {drug.pharmacopoeialRefs.map((p) => p.pharmacopoeiaCode).join(', ') || 'No compendial listing'}
                        {drug.evidenceAttachments.length > 0
                          ? ` · ${drug.evidenceAttachments.length} PDF citations`
                          : ''}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => toggleCompareDrug(drug.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap transition-colors ${
                          isSelectedForCompare
                            ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                            : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <GitCompare className="w-3.5 h-3.5" />
                        <span>{isSelectedForCompare ? 'In Compare' : 'Compare'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => openWorkspaceForDrug(drug)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap"
                      >
                        <span>Open Drug Workspace</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* 2. UNIFIED DRUG INTELLIGENCE WORKSPACE                            */}
      {/* ================================================================= */}
      {subView === 'workspace' && selectedDrug && (
        <div className="space-y-5">
          {/* Drug Selector & Hero Identity Card */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
              <div className="flex flex-col sm:flex-row items-start gap-4 min-w-0">
                {selectedDrug.chemicalStructureUrl && !brokenImgIds[selectedDrug.id] ? (
                  <div className="w-28 h-28 rounded-xl bg-white border border-slate-200 dark:border-slate-700 p-1.5 shrink-0 flex items-center justify-center">
                    <img
                      src={selectedDrug.chemicalStructureUrl}
                      alt={`${selectedDrug.genericName} chemical structure`}
                      onError={() =>
                        setBrokenImgIds((prev) => ({ ...prev, [selectedDrug.id]: true }))
                      }
                      className="max-w-full max-h-full object-contain"
                    />
                  </div>
                ) : (
                  <div className="w-28 h-28 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-2 shrink-0 flex flex-col items-center justify-center text-center">
                    <FlaskConical className="w-6 h-6 text-slate-400 mb-1" />
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">
                      {selectedDrug.molecularFormula || 'Structure offline'}
                    </span>
                  </div>
                )}

                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={selectedDrug.id}
                      onChange={(e) => openWorkspaceForDrug(drugs.find((d) => d.id === e.target.value) || selectedDrug)}
                      aria-label="Switch active drug"
                      className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-emerald-700 dark:text-emerald-400"
                    >
                      {drugs.map((d) => (
                        <option key={d.id} value={d.id}>
                          Switch: {d.genericName}
                        </option>
                      ))}
                    </select>
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {selectedDrug.drugClass}
                    </span>
                  </div>

                  <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                    {selectedDrug.genericName}
                  </h3>

                  <p className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                    Formula: <strong className="text-slate-900 dark:text-white">{selectedDrug.molecularFormula || NOT_DOCUMENTED}</strong>
                    {' · '}
                    MW: <strong className="text-slate-900 dark:text-white">{selectedDrug.molecularWeight || NOT_DOCUMENTED}</strong>
                    {selectedDrug.pubchemCid ? ` · PubChem CID ${selectedDrug.pubchemCid}` : ''}
                  </p>

                  {selectedDrug.synonyms.length > 0 && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Synonyms: {selectedDrug.synonyms.join(', ')}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onToggleBookmark(selectedDrug.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold ${
                    selectedDrug.bookmarked
                      ? 'bg-amber-500/15 border-amber-500/40 text-amber-700 dark:text-amber-300'
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {selectedDrug.bookmarked ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                  <span>{selectedDrug.bookmarked ? 'Bookmarked' : 'Bookmark'}</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    openAsset3DEngine({
                      query: selectedDrug.asset3dQuery || selectedDrug.genericName
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/40 text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  <Box className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>3D Models</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (!compareIds.includes(selectedDrug.id)) toggleCompareDrug(selectedDrug.id);
                    setSubView('compare');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                >
                  <GitCompare className="w-4 h-4" />
                  <span>Compare</span>
                </button>

                {!selectedDrug.isSystemCatalog && (
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteDrug(selectedDrug.id);
                      setSubView('index');
                    }}
                    className="p-2 rounded-xl border border-rose-500/40 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10"
                    aria-label="Delete user-added drug"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Identity & Pharmaceutical Information Structured Specification Table */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-4 border-t border-slate-200 dark:border-slate-800">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    Chemical Identity
                  </h4>
                  <select
                    value={selectedDrug.provenanceBySection?.identity?.provenance || 'public_academic'}
                    onChange={(e) =>
                      handleSectionProvenanceChange('identity', e.target.value as DataProvenanceKind)
                    }
                    aria-label="Identity provenance"
                    className="px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-300"
                  >
                    {Object.entries(PROVENANCE_LABELS).map(([k, lbl]) => (
                      <option key={k} value={k}>
                        Provenance: {lbl}
                      </option>
                    ))}
                  </select>
                </div>

                <dl className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl text-xs">
                  <div className="p-3 grid grid-cols-3 gap-2">
                    <dt className="font-semibold text-slate-500 dark:text-slate-400">IUPAC / Chemical Name</dt>
                    <dd className="col-span-2 text-slate-900 dark:text-slate-100">{selectedDrug.chemicalName || NOT_DOCUMENTED}</dd>
                  </div>
                  <div className="p-3 grid grid-cols-3 gap-2">
                    <dt className="font-semibold text-slate-500 dark:text-slate-400">API / Salt Forms</dt>
                    <dd className="col-span-2 text-slate-900 dark:text-slate-100">
                      {selectedDrug.apiName}
                      {selectedDrug.salts.length > 0 ? ` (${selectedDrug.salts.join(', ')})` : ''}
                    </dd>
                  </div>
                  <div className="p-3 grid grid-cols-3 gap-2">
                    <dt className="font-semibold text-slate-500 dark:text-slate-400">Dosage Forms</dt>
                    <dd className="col-span-2 text-slate-900 dark:text-slate-100">
                      {selectedDrug.dosageForms.length > 0 ? selectedDrug.dosageForms.join(', ') : NOT_DOCUMENTED}
                    </dd>
                  </div>
                  <div className="p-3 grid grid-cols-3 gap-2">
                    <dt className="font-semibold text-slate-500 dark:text-slate-400">Structure Source</dt>
                    <dd className="col-span-2 text-slate-900 dark:text-slate-100">
                      {selectedDrug.chemicalStructureSource || NOT_DOCUMENTED}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    Pharmaceutical Information
                  </h4>
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {PROVENANCE_LABELS[selectedDrug.provenanceBySection?.pharmaceutical?.provenance || 'textbook_derived']}
                  </span>
                </div>

                <dl className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl text-xs">
                  <div className="p-3 grid grid-cols-3 gap-2">
                    <dt className="font-semibold text-slate-500 dark:text-slate-400">Physical Characters</dt>
                    <dd className="col-span-2 text-slate-900 dark:text-slate-100">{selectedDrug.physicalProperties || NOT_DOCUMENTED}</dd>
                  </div>
                  <div className="p-3 grid grid-cols-3 gap-2">
                    <dt className="font-semibold text-slate-500 dark:text-slate-400">Solubility</dt>
                    <dd className="col-span-2 text-slate-900 dark:text-slate-100">{selectedDrug.solubility || NOT_DOCUMENTED}</dd>
                  </div>
                  <div className="p-3 grid grid-cols-3 gap-2">
                    <dt className="font-semibold text-slate-500 dark:text-slate-400">Stability &amp; Storage</dt>
                    <dd className="col-span-2 text-slate-900 dark:text-slate-100">
                      {[selectedDrug.stability, selectedDrug.storage].filter(Boolean).join(' · ') || NOT_DOCUMENTED}
                    </dd>
                  </div>
                  <div className="p-3 grid grid-cols-3 gap-2">
                    <dt className="font-semibold text-slate-500 dark:text-slate-400">Applications</dt>
                    <dd className="col-span-2 text-slate-900 dark:text-slate-100">{selectedDrug.pharmaceuticalApplications || NOT_DOCUMENTED}</dd>
                  </div>
                </dl>
              </div>
            </div>
          </section>

          {/* SECTION 2: ANALYTICAL INTELLIGENCE */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Beaker className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Analytical &amp; Quality Control Intelligence</span>
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Provenance: {PROVENANCE_LABELS[selectedDrug.provenanceBySection?.analytical?.provenance || 'textbook_derived']}
                  {selectedDrug.provenanceBySection?.analytical?.sourceNote
                    ? ` · ${selectedDrug.provenanceBySection.analytical.sourceNote}`
                    : ''}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5">
                <p className="font-bold text-slate-800 dark:text-slate-200">Identification Tests</p>
                {selectedDrug.identificationTests.length > 0 ? (
                  <ul className="space-y-1 text-slate-600 dark:text-slate-300 list-disc pl-4">
                    {selectedDrug.identificationTests.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-slate-500">{NOT_DOCUMENTED}</p>
                )}
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5">
                <p className="font-bold text-slate-800 dark:text-slate-200">Quality Control &amp; Impurities</p>
                {selectedDrug.qcTests.length > 0 ? (
                  <ul className="space-y-1 text-slate-600 dark:text-slate-300 list-disc pl-4">
                    {selectedDrug.qcTests.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-slate-500">{NOT_DOCUMENTED}</p>
                )}
                {selectedDrug.impurityNotes && (
                  <p className="text-slate-500 dark:text-slate-400 pt-1">
                    Impurities: {selectedDrug.impurityNotes}
                  </p>
                )}
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5">
                <p className="font-bold text-slate-800 dark:text-slate-200">Analytical Calculations</p>
                {selectedDrug.calculations.length > 0 ? (
                  <ul className="space-y-1 text-slate-600 dark:text-slate-300 list-disc pl-4">
                    {selectedDrug.calculations.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-slate-500">{NOT_DOCUMENTED}</p>
                )}
              </div>
            </div>

            {selectedDrug.analyticalMethods.length > 0 ? (
              <div className="space-y-3">
                {selectedDrug.analyticalMethods.map((method) => (
                  <div
                    key={method.id}
                    className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5 text-xs"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-emerald-700 dark:text-emerald-400">
                          {method.technique} · {method.purpose} · {PROVENANCE_LABELS[method.provenance]}
                        </p>
                        <h5 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                          {method.methodName}
                        </h5>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        {method.relatedInteractiveSimId && (
                          <button
                            type="button"
                            onClick={() =>
                              openInteractiveExperiments({ experimentId: method.relatedInteractiveSimId })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold"
                          >
                            <Beaker className="w-3.5 h-3.5" />
                            <span>Run Interactive Sim</span>
                          </button>
                        )}
                        {method.relatedExperimentId && (
                          <button
                            type="button"
                            onClick={() =>
                              openAcademicExplorer({ experimentId: method.relatedExperimentId })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/40 text-slate-800 dark:text-slate-200 font-semibold"
                          >
                            <Compass className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                            <span>Inspect 3D Practical</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-slate-700 dark:text-slate-300">
                      <p>
                        <strong className="text-slate-900 dark:text-white">Principle: </strong>
                        {method.principle}
                      </p>
                      <p>
                        <strong className="text-slate-900 dark:text-white">Instrument &amp; Sample: </strong>
                        {method.instrument} ({method.applicableSubstance})
                      </p>
                      {method.procedureSummary && (
                        <p className="md:col-span-2">
                          <strong className="text-slate-900 dark:text-white">Procedure Overview: </strong>
                          {method.procedureSummary}
                        </p>
                      )}
                      {method.calculations && (
                        <p>
                          <strong className="text-slate-900 dark:text-white">Calculations: </strong>
                          {method.calculations}
                        </p>
                      )}
                      {method.resultInterpretation && (
                        <p>
                          <strong className="text-slate-900 dark:text-white">Interpretation: </strong>
                          {method.resultInterpretation}
                        </p>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Sources: {method.sourceReferences.join(' · ')}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No detailed analytical methods documented yet for this substance. Attach textbook evidence below or consult an official pharmacopoeia.
              </p>
            )}
          </section>

          {/* SECTION 3: ACADEMIC & LABORATORY LEARNING CHAINS */}
          {selectedDrugChains && (
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
              <div>
                <h4 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Layers className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Drug → Method → Instrument → Experiment → Syllabus Connections</span>
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Direct cross-module jumps across PharmaLab Study Mode, 3D Apparatus Explorer, and Practical Labs.
                </p>
              </div>

              {selectedDrugChains.chains.length > 0 && (
                <div className="space-y-2.5">
                  {selectedDrugChains.chains.map((chain) => (
                    <div
                      key={chain.id}
                      className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs"
                    >
                      <div className="space-y-1">
                        <p className="font-bold text-slate-900 dark:text-white">
                          {chain.drugName} → {chain.technique}
                          {chain.instrumentName ? ` → ${chain.instrumentName}` : ''}
                          {chain.experimentTitle ? ` → ${chain.experimentTitle}` : ''}
                        </p>
                        <p className="text-slate-600 dark:text-slate-400">
                          {chain.calculationFormula ? `Formula: ${chain.calculationFormula}` : ''}
                          {chain.academicSubjectCode ? ` · ${chain.academicSubjectCode} (${chain.academicTopicTitle})` : ''}
                          {chain.recommendedTextbookTitle ? ` · ${chain.recommendedTextbookTitle}` : ''}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        {chain.experimentModuleId && (
                          <button
                            type="button"
                            onClick={() => navigateToModule(chain.experimentModuleId!, chain.experimentTab || null)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold"
                          >
                            <FlaskConical className="w-3.5 h-3.5" />
                            <span>Open Lab Module</span>
                          </button>
                        )}
                        {chain.interactiveSimId && (
                          <button
                            type="button"
                            onClick={() => openInteractiveExperiments({ experimentId: chain.interactiveSimId })}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-semibold text-slate-700 dark:text-slate-200"
                          >
                            <Beaker className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Open Sim</span>
                          </button>
                        )}
                        {chain.studyTopicId && chain.academicSubjectCode && (
                          <button
                            type="button"
                            onClick={() =>
                              openStudyMode({
                                syllabusId: 'bpharm_sem1_official',
                                subjectCode: chain.academicSubjectCode,
                                topicId: chain.studyTopicId
                              })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-semibold text-slate-700 dark:text-slate-200"
                          >
                            <GraduationCap className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Study Topic</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {selectedDrugChains.instruments.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Related Apparatus:
                  </span>
                  {selectedDrugChains.instruments.map((inst) => (
                    <button
                      key={inst.id}
                      type="button"
                      onClick={() => openVisualLibrary({ category: 'equipment', query: inst.name })}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/40 text-xs font-medium text-slate-700 dark:text-slate-200"
                    >
                      <Wrench className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{inst.name}</span>
                    </button>
                  ))}
                </div>
              )}

              {selectedDrugChains.chains.length === 0 && selectedDrugChains.matchedCourses.length === 0 && (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No syllabus or practical lab connections mapped for this user-added substance yet.
                </p>
              )}
            </section>
          )}

          {/* SECTION 4: PHARMACOPOEIAL MONOGRAPHS & 5-TIER DISCOVERY */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h4 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Scale className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Pharmacopoeial References &amp; 5-Tier Monograph Status</span>
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {selectedDrugMonoBundle?.localPdfReadinessMessage ||
                    'Checks local imported PDFs first, then Reference Center, Official Compendial Portals, PubChem, and Literature Indexes.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMonoQuery(selectedDrug.genericName);
                  setSubView('monographs');
                  handleRunMonographSearch(selectedDrug.genericName);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/40 text-xs font-semibold text-slate-700 dark:text-slate-200 shrink-0"
              >
                <Search className="w-3.5 h-3.5 text-emerald-600" />
                <span>Full Monograph Discovery</span>
              </button>
            </div>

            {selectedDrugMonoBundle && selectedDrugMonoBundle.results.length > 0 && (
              <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
                {selectedDrugMonoBundle.results.map((item) => {
                  const linkedBook = item.bookId ? bookMap.get(item.bookId) : undefined;
                  const safeUrl = sanitizeHttpUrl(item.externalUrl);
                  return (
                    <div
                      key={item.id}
                      className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <div className="space-y-1 min-w-0">
                        <p className="font-semibold text-emerald-700 dark:text-emerald-400">
                          {item.priorityLabel} · {item.pharmacopoeia}
                          {item.edition ? ` (${item.edition})` : ''}
                        </p>
                        <p className="text-sm font-bold text-slate-900 dark:text-white">
                          {item.monographTitle}
                        </p>
                        {item.excerpt && (
                          <p className="text-slate-600 dark:text-slate-300 line-clamp-2">{item.excerpt}</p>
                        )}
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                          {item.isFullMonographAvailable ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          ) : (
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                          )}
                          <span>{item.disclaimer}</span>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {linkedBook && (
                          <button
                            type="button"
                            onClick={() =>
                              onOpenPdfReader(linkedBook, item.pageNumber || 1, selectedDrug.genericName)
                            }
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>{item.pageNumber ? `Open p. ${item.pageNumber}` : 'Search Local PDF'}</span>
                          </button>
                        )}
                        {item.referenceId && onOpenReference && (
                          <button
                            type="button"
                            onClick={() => onOpenReference(item.referenceId!)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-medium text-slate-700 dark:text-slate-200"
                          >
                            <span>Reference Card</span>
                          </button>
                        )}
                        {safeUrl && (
                          <a
                            href={safeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-medium text-slate-700 dark:text-slate-200"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>Official Portal</span>
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* SECTION 5: TEXTBOOK EVIDENCE RETRIEVAL (REUSING P4.2.3 ENGINE) */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h4 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Textbook Evidence Retrieval (P4.2.3 Engine)</span>
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Searches imported textbooks in Knowledge Library and attaches verified page-level evidence directly to a section of this drug profile.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <select
                  value={evidenceSectionFocus}
                  onChange={(e) => setEvidenceSectionFocus(e.target.value as DrugSectionKey)}
                  aria-label="Target drug section for evidence"
                  className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200"
                >
                  {Object.entries(SECTION_LABELS).map(([k, lbl]) => (
                    <option key={k} value={k}>
                      Focus: {lbl}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleRetrieveTextbookEvidence}
                  disabled={textbookLoading}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold"
                >
                  {textbookLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                  <span>Search Local Textbooks</span>
                </button>
              </div>
            </div>

            {textbookBundle && (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 tabular-nums">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    Scanned {textbookBundle.readiness.searchableBooksCount} indexed textbooks · {textbookBundle.hits.length} page passages matched
                  </span>
                  {textbookBundle.hits.length === 0 && (
                    <button
                      type="button"
                      onClick={() => openReferenceCenter({ section: 'textbooks' })}
                      className="font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
                    >
                      Import Textbook PDFs in Reference Center
                    </button>
                  )}
                </div>

                {textbookBundle.readiness.limitationNotices.length > 0 && textbookBundle.hits.length === 0 && (
                  <p className="text-slate-500 dark:text-slate-400">
                    {textbookBundle.readiness.limitationNotices[0]}
                  </p>
                )}

                {textbookBundle.hits.map((hit) => {
                  const book = bookMap.get(hit.bookId);
                  return (
                    <div
                      key={hit.id}
                      className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <p className="font-bold text-slate-900 dark:text-white">
                          {hit.bookTitle} · Page {hit.pageNumber}
                          {hit.chapterHeading ? ` — ${hit.chapterHeading}` : ''}
                        </p>
                        <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                          &ldquo;{hit.contextBefore}{hit.passageExcerpt}{hit.contextAfter}&rdquo;
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {book && (
                          <button
                            type="button"
                            onClick={() => onOpenPdfReader(book, hit.pageNumber, selectedDrug.genericName)}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-semibold text-slate-700 dark:text-slate-200"
                          >
                            Read p. {hit.pageNumber}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleAttachTextbookHit(hit)}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold"
                        >
                          Attach Citation
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Attached Evidence Citations */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                Attached Textbook Evidence Citations ({selectedDrug.evidenceAttachments.length})
              </p>
              {selectedDrug.evidenceAttachments.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No textbook PDF citations attached yet. Use &ldquo;Search Local Textbooks&rdquo; above to link exact pages.
                </p>
              ) : (
                <div className="space-y-2">
                  {selectedDrug.evidenceAttachments.map((ev) => {
                    const book = bookMap.get(ev.bookId);
                    return (
                      <div
                        key={ev.id}
                        className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                      >
                        <div className="space-y-0.5 min-w-0">
                          <p className="font-semibold text-emerald-700 dark:text-emerald-400">
                            {SECTION_LABELS[ev.targetSection]} · {PROVENANCE_LABELS[ev.provenance]}
                          </p>
                          <p className="font-bold text-slate-900 dark:text-white">
                            {ev.bookTitle} (p. {ev.pageNumber})
                            {ev.chapterHeading ? ` — ${ev.chapterHeading}` : ''}
                          </p>
                          <p className="text-slate-600 dark:text-slate-300 line-clamp-2">{ev.excerpt}</p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {book && (
                            <button
                              type="button"
                              onClick={() => onOpenPdfReader(book, ev.pageNumber)}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold"
                            >
                              Jump p. {ev.pageNumber}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onRemoveEvidence(selectedDrug.id, ev.id)}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-rose-600"
                            aria-label="Remove attached evidence"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* SECTION 6: PERSONAL NOTES */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                Study &amp; Practical Notes for {selectedDrug.genericName}
              </h4>
              <button
                type="button"
                onClick={handleSaveNotes}
                disabled={savingNotes}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingNotes ? 'Saving...' : 'Save Notes'}</span>
              </button>
            </div>
            <textarea
              rows={3}
              value={notesDraft}
              onChange={(e) => setNotesDraft(e.target.value)}
              placeholder="Record burette observations, indicator endpoint notes, or verified monograph page references..."
              className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500"
            />
          </section>
        </div>
      )}

      {/* ================================================================= */}
      {/* 3. MONOGRAPH DISCOVERY ENGINE (5-TIER PRIORITY)                   */}
      {/* ================================================================= */}
      {subView === 'monographs' && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Pharmacopoeial Monograph Discovery Engine (Strict 5-Tier Source Hierarchy)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tier 1 Imported Local PDFs (full text) → Tier 2 PharmaLab References → Tier 3 Official Portals → Tier 4 PubChem → Tier 5 Literature Indexes. Never invents compendial acceptance tolerances.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleRunMonographSearch();
            }}
            className="flex flex-col sm:flex-row gap-2"
          >
            <input
              type="text"
              value={monoQuery}
              onChange={(e) => setMonoQuery(e.target.value)}
              placeholder="Enter drug, chemical, or monograph name (e.g. Paracetamol, Sodium Chloride, Aspirin)..."
              className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white"
            />
            <button
              type="submit"
              disabled={monoLoading}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
            >
              {monoLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              <span>Discover Monographs</span>
            </button>
          </form>

          <div className="flex flex-wrap gap-1.5 text-xs">
            {drugs.slice(0, 6).map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => {
                  setMonoQuery(d.genericName);
                  handleRunMonographSearch(d.genericName);
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/40 font-medium text-slate-700 dark:text-slate-300"
              >
                {d.genericName}
              </button>
            ))}
          </div>

          {monoBundle && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-200">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{monoBundle.localPdfReadinessMessage}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleRunSupplementaryLit(monoBundle.queryUsed)}
                  disabled={litLoading}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-semibold text-slate-700 dark:text-slate-200 shrink-0"
                >
                  <Globe className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{litLoading ? 'Querying Europe PMC...' : 'Search Europe PMC Abstracts'}</span>
                </button>
              </div>

              <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
                {monoBundle.results.map((item) => {
                  const linkedBook = item.bookId ? bookMap.get(item.bookId) : undefined;
                  const safeUrl = sanitizeHttpUrl(item.externalUrl);
                  return (
                    <div
                      key={item.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <div className="space-y-1 min-w-0">
                        <p className="font-semibold text-emerald-700 dark:text-emerald-400">
                          {item.priorityLabel} · {item.sourceType}
                        </p>
                        <p className="text-sm font-bold text-slate-900 dark:text-white">
                          {item.monographTitle}
                        </p>
                        <p className="text-slate-500 dark:text-slate-400">
                          Compendium / Source: {item.pharmacopoeia}
                          {item.edition ? ` · ${item.edition}` : ''}
                        </p>
                        {item.excerpt && (
                          <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{item.excerpt}</p>
                        )}
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">{item.disclaimer}</p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {linkedBook && (
                          <button
                            type="button"
                            onClick={() =>
                              onOpenPdfReader(linkedBook, item.pageNumber || 1, monoBundle.queryUsed)
                            }
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>{item.pageNumber ? `PDF p. ${item.pageNumber}` : 'Open PDF'}</span>
                          </button>
                        )}
                        {safeUrl && (
                          <a
                            href={safeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-semibold text-slate-700 dark:text-slate-200"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>Open Portal</span>
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {litError && <p className="text-xs text-rose-600 dark:text-rose-400">{litError}</p>}

              {litPapers.length > 0 && (
                <div className="space-y-2 pt-2">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    Tier 5 Supplementary Europe PMC Publications
                  </h4>
                  <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
                    {litPapers.map((p) => {
                      const url = sanitizeHttpUrl(p.externalUrl);
                      return (
                        <div key={p.id} className="p-3.5 flex items-center justify-between gap-3 text-xs">
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 dark:text-white truncate">{p.title}</p>
                            <p className="text-slate-500 dark:text-slate-400 truncate">
                              {p.authors} · {p.journal} ({p.publicationYear})
                            </p>
                          </div>
                          {url && (
                            <a
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-semibold shrink-0"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>Article</span>
                            </a>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* ================================================================= */}
      {/* 4. ANALYTICAL METHOD INTELLIGENCE BROWSER                         */}
      {/* ================================================================= */}
      {subView === 'analytical' && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Analytical Method Intelligence Across Drug Index
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                Showing {analyticalIndexRows.length} sourced analytical procedures with instruments, principles, and simulation links.
              </p>
            </div>

            <select
              value={analyticalTechFilter}
              onChange={(e) =>
                setAnalyticalTechFilter(e.target.value as AnalyticalTechniqueType | 'all')
              }
              aria-label="Filter analytical methods by technique"
              className="min-h-[40px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200"
            >
              <option value="all">All Analytical Techniques</option>
              {ANALYTICAL_TECHNIQUES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-3">
            {analyticalIndexRows.map(({ drug, method }) => (
              <div
                key={`${drug.id}_${method.id}`}
                className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-1 min-w-0">
                  <p className="font-semibold text-emerald-700 dark:text-emerald-400">
                    {method.technique} · {method.purpose} · {drug.genericName}
                  </p>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    {method.methodName}
                  </h4>
                  <p className="text-slate-600 dark:text-slate-300">
                    {method.principle} · Instrument: {method.instrument}
                  </p>
                  {method.calculations && (
                    <p className="text-slate-500 dark:text-slate-400">
                      Calculation: {method.calculations}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {method.relatedInteractiveSimId && (
                    <button
                      type="button"
                      onClick={() =>
                        openInteractiveExperiments({ experimentId: method.relatedInteractiveSimId })
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold"
                    >
                      <Beaker className="w-3.5 h-3.5" />
                      <span>Simulate</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openWorkspaceForDrug(drug)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-semibold text-slate-800 dark:text-slate-200"
                  >
                    <span>Open {drug.genericName}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ================================================================= */}
      {/* 5. SIDE-BY-SIDE DRUG COMPARISON WORKSPACE                         */}
      {/* ================================================================= */}
      {subView === 'compare' && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Microscope className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Side-by-Side Drug &amp; Analytical Comparison</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Compare 2 or 3 substances transparently; undocumented attributes are explicitly marked rather than estimated.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {[0, 1, 2].map((slotIdx) => (
                <select
                  key={slotIdx}
                  value={compareIds[slotIdx] || ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    setCompareIds((prev) => {
                      const next = [...prev];
                      if (!val) {
                        return next.filter((_, i) => i !== slotIdx);
                      }
                      next[slotIdx] = val;
                      return Array.from(new Set(next)).slice(0, 3);
                    });
                  }}
                  aria-label={`Select comparison drug ${slotIdx + 1}`}
                  className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
                >
                  {slotIdx === 2 && <option value="">None (2-drug view)</option>}
                  {drugs.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.genericName}
                    </option>
                  ))}
                </select>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
                  <th className="p-3 font-bold text-slate-700 dark:text-slate-300 w-44">Dimension</th>
                  {comparedDrugs.map((d) => (
                    <th key={d.id} className="p-3 font-bold text-slate-900 dark:text-white min-w-[210px]">
                      <button
                        type="button"
                        onClick={() => openWorkspaceForDrug(d)}
                        className="hover:text-emerald-600 dark:hover:text-emerald-400 text-left"
                      >
                        {d.genericName}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {[
                  {
                    label: 'Chemical Name',
                    render: (d: DrugRecord) => d.chemicalName || NOT_DOCUMENTED
                  },
                  {
                    label: 'Formula & MW',
                    render: (d: DrugRecord) =>
                      d.molecularFormula || d.molecularWeight
                        ? `${d.molecularFormula || '—'} · ${d.molecularWeight || '—'}`
                        : NOT_DOCUMENTED
                  },
                  {
                    label: 'Drug Classification',
                    render: (d: DrugRecord) => d.drugClass
                  },
                  {
                    label: 'Pharmaceutical Uses',
                    render: (d: DrugRecord) => d.pharmaceuticalApplications || NOT_DOCUMENTED
                  },
                  {
                    label: 'Dosage Forms',
                    render: (d: DrugRecord) =>
                      d.dosageForms.length > 0 ? d.dosageForms.join(', ') : NOT_DOCUMENTED
                  },
                  {
                    label: 'Solubility Profile',
                    render: (d: DrugRecord) => d.solubility || NOT_DOCUMENTED
                  },
                  {
                    label: 'Stability & Storage',
                    render: (d: DrugRecord) =>
                      [d.stability, d.storage].filter(Boolean).join(' · ') || NOT_DOCUMENTED
                  },
                  {
                    label: 'Identification Tests',
                    render: (d: DrugRecord) =>
                      d.identificationTests.length > 0
                        ? d.identificationTests.join('; ')
                        : NOT_DOCUMENTED
                  },
                  {
                    label: 'Assay & Analytical Methods',
                    render: (d: DrugRecord) =>
                      d.analyticalMethods.length > 0
                        ? d.analyticalMethods.map((m) => `${m.technique}: ${m.methodName}`).join('; ')
                        : NOT_DOCUMENTED
                  },
                  {
                    label: 'Pharmacopoeial Listings',
                    render: (d: DrugRecord) =>
                      d.pharmacopoeialRefs.length > 0
                        ? d.pharmacopoeialRefs.map((p) => `${p.pharmacopoeiaCode} (${p.monographTitle})`).join('; ')
                        : NOT_DOCUMENTED
                  }
                ].map((row) => (
                  <tr key={row.label} className="align-top">
                    <td className="p-3 font-semibold text-slate-600 dark:text-slate-400 bg-slate-50/50 dark:bg-slate-950/40">
                      {row.label}
                    </td>
                    {comparedDrugs.map((d) => (
                      <td key={d.id} className="p-3 text-slate-800 dark:text-slate-200 leading-relaxed tabular-nums">
                        {row.render(d)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
