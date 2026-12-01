import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Award,
  BarChart3,
  Beaker,
  BookOpen,
  Bookmark,
  Box,
  Check,
  CheckCircle2,
  ClipboardList,
  Compass,
  FileCheck2,
  FileText,
  FlaskConical,
  HelpCircle,
  Layers,
  Library,
  Microscope,
  NotebookPen,
  Plus,
  PlusCircle,
  Search,
  ShieldAlert,
  Sparkles,
  Trash2,
  Wrench
} from 'lucide-react';
import { useLibraryNavigation } from '../../context/LibraryNavigationContext';
import { getAttachedResourcesForContext } from '../resource-hub/resourceHubStorage';
import {
  sanitizeHttpUrl,
  UNIVERSAL_CATEGORY_LABEL_BY_ID,
  VERIFICATION_STATUS_LABELS
} from '../resource-hub/utils';
import { TextbookRetrievalBundle } from '../enrichment-workspace/textbookSearchEngine';
import { PRACTICAL_CATALOG_ENTRIES } from '../coverage-analyzer/practicalCatalog';
import { PracticalCatalogEntry, PracticalSemesterId } from '../coverage-analyzer/practicalTypes';
import { BUILT_IN_VISUALS } from '../visual-library/builtInVisuals';
import { VisualMediaItem } from '../visual-library/types';
import { getAllVisuals } from '../visual-library/visualDb';
import PracticalCalculatorWidget from './PracticalCalculatorWidget';
import PracticalExamWorkspace from './exam/PracticalExamWorkspace';
import PracticalNotebookDashboard from './notebook/PracticalNotebookDashboard';
import PracticalNotebookEditor from './notebook/PracticalNotebookEditor';
import PracticalNotebookPrintView from './notebook/PracticalNotebookPrintView';
import {
  computeAutoCalculationPreview,
  hydrateDigitalPracticalNotebook,
  resolveEffectiveSections
} from './notebook/practicalNotebookEngine';
import {
  DigitalPracticalNotebookRecord,
  ResolvedNotebookDocument
} from './notebook/practicalNotebookTypes';
import PracticalSimulationGapPanel from './simulation/PracticalSimulationGapPanel';
import PracticalSimulationLibraryView from './simulation/PracticalSimulationLibraryView';
import PracticalSimulationWorkspace from './simulation/PracticalSimulationWorkspace';
import { getSimulationById, getSimulationsForCatalogEntry } from './simulation/practicalSimulationCatalog';
import { SimulationLearningMode } from './simulation/practicalSimulationTypes';
import PracticalVisualGapPanel from './visual/PracticalVisualGapPanel';
import PracticalVisualLibraryView from './visual/PracticalVisualLibraryView';
import PracticalVisualWorkspace from './visual/PracticalVisualWorkspace';
import {
  createEmptyNotebook,
  getAllPracticalRecords,
  getAllStudentNotebooks,
  resolvePracticalAuditLookupKey,
  saveMultiplePracticalRecords,
  savePracticalRecord,
  saveStudentNotebook,
  touchLastVisitedSection
} from './practicalDb';
import {
  buildStandardizedPracticalFromAuditEntry,
  computePracticalQualityReport
} from './practicalReconstructionEngine';
import { PRACTICAL_TEMPLATES } from './practicalTemplates';
import {
  searchPracticalPdfEvidence,
  textbookHitToPdfAttachment
} from './practicalTextbookService';
import {
  ContentProvenance,
  ObservationRow,
  PracticalSectionKey,
  PracticalTemplateId,
  PracticalWorkspaceJumpTarget,
  ReconstructionWorkflowStage,
  SectionQualityStatus,
  StandardizedPracticalRecord,
  StudentPracticalNotebook
} from './types';

interface Props {
  jumpTarget?: PracticalWorkspaceJumpTarget | null;
}

const LEARNING_STEP_ORDER: Array<{ key: PracticalSectionKey; label: string }> = [
  { key: 'overview', label: 'Overview' },
  { key: 'theory', label: 'Theory' },
  { key: 'requirements', label: 'Requirements' },
  { key: 'setup', label: 'Setup' },
  { key: 'procedure', label: 'Procedure' },
  { key: 'observations', label: 'Observations' },
  { key: 'calculations', label: 'Calculations' },
  { key: 'result', label: 'Result' },
  { key: 'viva', label: 'Viva' },
  { key: 'references', label: 'References' }
];

const WORKFLOW_STAGES: Array<{ id: ReconstructionWorkflowStage; label: string }> = [
  { id: 'audit_finding', label: '1. Audit Finding' },
  { id: 'content_reconstruction', label: '2. Content Reconstruction' },
  { id: 'source_mapping', label: '3. Source Mapping' },
  { id: 'academic_review', label: '4. Academic Review' },
  { id: 'ready_for_learning', label: '5. Ready for Learning' }
];

const PROVENANCE_LABELS: Record<ContentProvenance, string> = {
  existing_module: 'Existing Module',
  textbook_supported: 'Textbook Supported',
  supplementary_explanation: 'Supplementary Explanation',
  reconstructed_draft: 'Reconstructed Draft'
};

const QUALITY_BADGE_STYLES: Record<SectionQualityStatus, { label: string; cls: string }> = {
  not_applicable: {
    label: 'Not Applicable',
    cls: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
  },
  missing: {
    label: 'Missing',
    cls: 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
  },
  incomplete: {
    label: 'Incomplete',
    cls: 'bg-orange-50 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300 border-orange-200 dark:border-orange-800'
  },
  draft: {
    label: 'Draft',
    cls: 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800'
  },
  source_verified: {
    label: 'Source Verified',
    cls: 'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-800'
  },
  ready_for_student_use: {
    label: 'Ready for Student Use',
    cls: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
  }
};

function matchesQuery(text: string, q: string): boolean {
  if (!q.trim()) return true;
  return text.toLowerCase().includes(q.trim().toLowerCase());
}

export default function PracticalWorkspaceModule({ jumpTarget }: Props) {
  const nav = useLibraryNavigation();

  const [savedRecords, setSavedRecords] = useState<Record<string, StandardizedPracticalRecord>>({});
  const [notebooks, setNotebooks] = useState<Record<string, StudentPracticalNotebook>>({});
  const [visualItems, setVisualItems] = useState<VisualMediaItem[]>(() => BUILT_IN_VISUALS);
  const [loadingDb, setLoadingDb] = useState(true);

  const [selectedEntryId, setSelectedEntryId] = useState<string>(
    () => PRACTICAL_CATALOG_ENTRIES[0]?.id || 'bp107p_exp1_calc'
  );
  const [workspaceMode, setWorkspaceMode] = useState<
    'learn' | 'reconstruct' | 'visual_library' | 'visual_gaps' | 'sim_library' | 'sim_gaps' | 'notebook' | 'exam'
  >('learn');
  const [notebookSubView, setNotebookSubView] = useState<'dashboard' | 'editor' | 'print'>('dashboard');
  const [notebookPrintContext, setNotebookPrintContext] = useState<{
    docs: ResolvedNotebookDocument[];
    title: string;
    subtitle: string;
    returnView: 'dashboard' | 'editor';
  } | null>(null);
  const [selectedSimId, setSelectedSimId] = useState<string | null>(null);
  const [selectedSimMode, setSelectedSimMode] = useState<SimulationLearningMode>('guided');
  const [activeSection, setActiveSection] = useState<PracticalSectionKey>('overview');

  // Catalog Filters
  const [semesterFilter, setSemesterFilter] = useState<PracticalSemesterId | 'all'>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [templateFilter, setTemplateFilter] = useState<PracticalTemplateId | 'all'>('all');
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [catalogSearch, setCatalogSearch] = useState('');
  const [inExpSearch, setInExpSearch] = useState('');

  // Section Interactive State
  const [vivaCatFilter, setVivaCatFilter] = useState<'all' | 'conceptual' | 'procedure' | 'identification' | 'calculation'>('all');
  const [revealedVivaIds, setRevealedVivaIds] = useState<Record<string, boolean>>({});
  const [safetyExpanded, setSafetyExpanded] = useState(true);
  const [troubleshootExpanded, setTroubleshootExpanded] = useState(false);

  // PDF Knowledge Library Search State
  const [pdfBundle, setPdfBundle] = useState<TextbookRetrievalBundle | null>(null);
  const [searchingPdfs, setSearchingPdfs] = useState(false);

  // Reconstruction Draft Form State
  const [draftEdit, setDraftEdit] = useState<StandardizedPracticalRecord | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [batchUpgrading, setBatchUpgrading] = useState(false);

  const loadStorage = useCallback(async () => {
    setLoadingDb(true);
    try {
      const [recs, nbs, loadedVisuals] = await Promise.all([
        getAllPracticalRecords(),
        getAllStudentNotebooks(),
        getAllVisuals().catch(() => BUILT_IN_VISUALS)
      ]);
      setSavedRecords(recs);
      setNotebooks(nbs);
      if (loadedVisuals.length > 0) {
        setVisualItems(loadedVisuals);
      }
    } finally {
      setLoadingDb(false);
    }
  }, []);

  useEffect(() => {
    loadStorage();
  }, [loadStorage]);

  useEffect(() => {
    nav.setWorkspaceSection('Practical Studio (P5.2)', 'Standardized Lab & Reconstruction');
  }, [nav]);

  // Apply deep link jump targets cleanly
  useEffect(() => {
    if (!jumpTarget || jumpTarget.nonce === 0) return;

    if (jumpTarget.semesterFilter) {
      setSemesterFilter(jumpTarget.semesterFilter);
    }
    if (jumpTarget.subjectCode) {
      setSubjectFilter(jumpTarget.subjectCode);
    }
    if (jumpTarget.mode) {
      setWorkspaceMode(jumpTarget.mode);
      if (jumpTarget.mode === 'notebook') {
        setNotebookSubView(jumpTarget.experimentId ? 'editor' : 'dashboard');
      }
    }
    if (jumpTarget.simMode) {
      setSelectedSimMode(jumpTarget.simMode);
    }
    if (jumpTarget.simulationId) {
      setSelectedSimId(jumpTarget.simulationId);
      const simObj = getSimulationById(jumpTarget.simulationId);
      if (simObj && !jumpTarget.experimentId) {
        setSelectedEntryId(simObj.catalogEntryId);
      }
    }
    if (jumpTarget.section) {
      setActiveSection(jumpTarget.section);
    }

    if (jumpTarget.experimentId) {
      const match = PRACTICAL_CATALOG_ENTRIES.find(
        (e) =>
          e.id === jumpTarget.experimentId ||
          e.existingExperimentId === jumpTarget.experimentId ||
          e.preservedIds.includes(jumpTarget.experimentId!)
      );
      if (match) {
        setSelectedEntryId(match.id);
      }
    } else if (jumpTarget.subjectCode) {
      const match = PRACTICAL_CATALOG_ENTRIES.find(
        (e) => e.subjectCode.toUpperCase() === jumpTarget.subjectCode!.toUpperCase()
      );
      if (match) {
        setSelectedEntryId(match.id);
      }
    }
  }, [jumpTarget]);

  const subjectOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const entry of PRACTICAL_CATALOG_ENTRIES) {
      if (semesterFilter !== 'all' && entry.semesterId !== semesterFilter) continue;
      if (!map.has(entry.subjectCode)) {
        map.set(entry.subjectCode, entry.subjectTitle);
      }
    }
    return Array.from(map.entries()).map(([code, title]) => ({ code, title }));
  }, [semesterFilter]);

  const filteredCatalog = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return PRACTICAL_CATALOG_ENTRIES.filter((entry) => {
      if (semesterFilter !== 'all' && entry.semesterId !== semesterFilter) return false;
      if (subjectFilter !== 'all' && entry.subjectCode !== subjectFilter) return false;

      const lookupKey = resolvePracticalAuditLookupKey(
        entry.id,
        entry.existingExperimentId,
        entry.preservedIds
      );
      const saved = savedRecords[lookupKey];
      const rec = buildStandardizedPracticalFromAuditEntry(entry, saved);

      if (templateFilter !== 'all' && rec.templateId !== templateFilter) return false;

      if (bookmarkedOnly) {
        const nb = notebooks[lookupKey] || notebooks[rec.experimentId];
        if (!nb?.bookmarked) return false;
      }

      if (q) {
        const hay = `${entry.subjectCode} ${entry.subjectTitle} ${entry.syllabusExperimentTitle} ${entry.id} ${entry.existingExperimentId || ''} ${entry.preservedIds.join(' ')} ${entry.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [semesterFilter, subjectFilter, templateFilter, bookmarkedOnly, catalogSearch, savedRecords, notebooks]);

  const activeCatalogEntry: PracticalCatalogEntry = useMemo(() => {
    return (
      PRACTICAL_CATALOG_ENTRIES.find((e) => e.id === selectedEntryId) ||
      PRACTICAL_CATALOG_ENTRIES[0]
    );
  }, [selectedEntryId]);

  const activeLookupKey = useMemo(() => {
    return resolvePracticalAuditLookupKey(
      activeCatalogEntry.id,
      activeCatalogEntry.existingExperimentId,
      activeCatalogEntry.preservedIds
    );
  }, [activeCatalogEntry]);

  const activeSavedRecord = useMemo(() => {
    return (
      savedRecords[activeLookupKey] ||
      savedRecords[activeCatalogEntry.id] ||
      (activeCatalogEntry.existingExperimentId
        ? savedRecords[activeCatalogEntry.existingExperimentId]
        : undefined) ||
      null
    );
  }, [savedRecords, activeLookupKey, activeCatalogEntry]);

  const activeRecord = useMemo<StandardizedPracticalRecord>(() => {
    return buildStandardizedPracticalFromAuditEntry(activeCatalogEntry, activeSavedRecord);
  }, [activeCatalogEntry, activeSavedRecord]);

  const activeQuality = useMemo(() => {
    return computePracticalQualityReport(activeRecord);
  }, [activeRecord]);

  const activeTemplate = PRACTICAL_TEMPLATES[activeRecord.templateId];

  const matchingSims = useMemo(() => {
    return getSimulationsForCatalogEntry(activeCatalogEntry.id);
  }, [activeCatalogEntry.id]);

  const activeSim = useMemo(() => {
    if (matchingSims.length === 0) return null;
    if (selectedSimId) {
      const exact = matchingSims.find((s) => s.id === selectedSimId);
      if (exact) return exact;
    }
    return matchingSims[0];
  }, [matchingSims, selectedSimId]);

  const activeNotebook = useMemo<StudentPracticalNotebook>(() => {
    return (
      notebooks[activeRecord.experimentId] ||
      notebooks[activeLookupKey] ||
      createEmptyNotebook(activeRecord.experimentId)
    );
  }, [notebooks, activeRecord.experimentId, activeLookupKey]);

  // Sync draft form cleanly when switching experiments
  useEffect(() => {
    setDraftEdit(activeRecord);
    setPdfBundle(null);
    setRevealedVivaIds({});
  }, [activeRecord]);

  const persistNotebook = useCallback(
    async (next: StudentPracticalNotebook) => {
      // Preserve and synchronize P5.5 v2 fields if present
      const v2 = next as unknown as Partial<DigitalPracticalNotebookRecord>;
      let synced: StudentPracticalNotebook = next;
      if (v2.schemaVersion === 2) {
        const prevRich = v2.richObservationRows || [];
        const prevMap = new Map(prevRich.map((r) => [r.id, r]));
        const nextRich = next.observationRows.map((row) => {
          const existingRich = prevMap.get(row.id);
          return existingRich
            ? { ...existingRich, trialLabel: row.trialLabel, values: { ...row.values } }
            : {
                id: row.id,
                trialLabel: row.trialLabel,
                values: { ...row.values },
                origin: 'student_entered' as const,
                recordedAt: new Date().toISOString().slice(0, 16).replace('T', ' ')
              };
        });
        const preview = computeAutoCalculationPreview(
          activeRecord.calculatorMode,
          next.calculationInputs
        );
        const nextNotebookStatus =
          next.completionStatus === 'completed'
            ? 'completed'
            : next.completionStatus === 'not_started'
            ? 'not_started'
            : v2.notebookStatus === 'needs_revision'
            ? 'needs_revision'
            : 'in_progress';

        synced = {
          ...next,
          richObservationRows: nextRich,
          sectionOverrides: {
            ...(v2.sectionOverrides || {}),
            personalNotes: next.studentNotes
          },
          calculationRecord: {
            ...(v2.calculationRecord || {
              inputs: {},
              autoCalculatedLabel: preview.label,
              autoCalculatedValue: preview.value,
              autoCalculatedDetail: preview.detail,
              studentEnteredResult: '',
              studentUnit: '',
              intermediateWork: '',
              mistakeCorrectionNote: '',
              updatedAt: Date.now()
            }),
            inputs: { ...next.calculationInputs },
            autoCalculatedLabel: preview.label,
            autoCalculatedValue: preview.value,
            autoCalculatedDetail: preview.detail,
            updatedAt: Date.now()
          },
          notebookStatus: nextNotebookStatus,
          lastSavedAt: Date.now()
        } as DigitalPracticalNotebookRecord;
      }
      setNotebooks((prev) => ({ ...prev, [synced.experimentId]: synced }));
      await saveStudentNotebook(synced);
    },
    [activeRecord.calculatorMode]
  );

  const handleSelectSection = useCallback(
    (section: PracticalSectionKey) => {
      setActiveSection(section);
      const nextNb = touchLastVisitedSection(activeNotebook, section);
      persistNotebook(nextNb);
    },
    [activeNotebook, persistNotebook]
  );

  const handleToggleBookmark = () => {
    persistNotebook({
      ...activeNotebook,
      bookmarked: !activeNotebook.bookmarked
    });
  };

  const handleToggleStep = (idx: number) => {
    const exists = activeNotebook.completedSteps.includes(idx);
    const completedSteps = exists
      ? activeNotebook.completedSteps.filter((i) => i !== idx)
      : [...activeNotebook.completedSteps, idx];
    persistNotebook({
      ...activeNotebook,
      completedSteps,
      completionStatus:
        activeNotebook.completionStatus === 'not_started' ? 'in_progress' : activeNotebook.completionStatus
    });
  };

  const handleToggleCompletePractical = () => {
    persistNotebook({
      ...activeNotebook,
      completionStatus:
        activeNotebook.completionStatus === 'completed' ? 'in_progress' : 'completed'
    });
  };

  const handleAddObservationRow = () => {
    const blankValues: Record<string, string> = {};
    activeRecord.observationColumns.forEach((col) => {
      blankValues[col.key] = '';
    });
    const newRow: ObservationRow = {
      id: `obs_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      trialLabel: `Trial ${activeNotebook.observationRows.length + 1}`,
      values: blankValues
    };
    persistNotebook({
      ...activeNotebook,
      observationRows: [...activeNotebook.observationRows, newRow],
      completionStatus:
        activeNotebook.completionStatus === 'not_started' ? 'in_progress' : activeNotebook.completionStatus
    });
  };

  const handleUpdateObservationCell = (rowId: string, colKey: string, val: string) => {
    const nextRows = activeNotebook.observationRows.map((row) =>
      row.id === rowId
        ? { ...row, values: { ...row.values, [colKey]: val } }
        : row
    );
    persistNotebook({ ...activeNotebook, observationRows: nextRows });
  };

  const handleDeleteObservationRow = (rowId: string) => {
    persistNotebook({
      ...activeNotebook,
      observationRows: activeNotebook.observationRows.filter((r) => r.id !== rowId)
    });
  };

  const handleSaveCurrentReconstruction = async (
    targetStage?: ReconstructionWorkflowStage
  ) => {
    const base = draftEdit || activeRecord;
    const stage =
      targetStage ||
      (base.uploadedPdfLinks.length > 0 && base.workflowStage === 'content_reconstruction'
        ? 'source_mapping'
        : base.workflowStage === 'audit_finding'
        ? 'content_reconstruction'
        : base.workflowStage);

    const updated: StandardizedPracticalRecord = {
      ...base,
      workflowStage: stage,
      updatedAt: Date.now()
    };

    const saved = await savePracticalRecord(updated);
    setSavedRecords((prev) => ({ ...prev, [saved.experimentId]: saved }));
    setDraftEdit(saved);
    setStatusMessage(
      `Saved "${saved.title}" at workflow stage: ${WORKFLOW_STAGES.find((w) => w.id === stage)?.label || stage}.`
    );
  };

  const handleBatchUpgradeVerifiedSem1 = async () => {
    setBatchUpgrading(true);
    try {
      const verifiedEntries = PRACTICAL_CATALOG_ENTRIES.filter(
        (e) => e.syllabusAuthorityStatus !== 'needs_official_syllabus_import'
      );
      const toSave: StandardizedPracticalRecord[] = [];
      const updatedMap: Record<string, StandardizedPracticalRecord> = { ...savedRecords };

      for (const entry of verifiedEntries) {
        const key = resolvePracticalAuditLookupKey(
          entry.id,
          entry.existingExperimentId,
          entry.preservedIds
        );
        const existing = savedRecords[key] || null;
        if (existing) continue; // preserve any already edited/saved records
        const built = buildStandardizedPracticalFromAuditEntry(entry, null);
        // Never fabricate source verification; mark as academic_review ready for verification
        const standardized: StandardizedPracticalRecord = {
          ...built,
          workflowStage: 'academic_review'
        };
        toSave.push(standardized);
        updatedMap[standardized.experimentId] = standardized;
      }

      if (toSave.length > 0) {
        await saveMultiplePracticalRecords(toSave);
        setSavedRecords(updatedMap);
        setStatusMessage(
          `Standardized & persisted ${toSave.length} official Sem I practical records into the P5.2 schema (queued in Academic Review until textbook PDF passages are attached or reviewer signs off).`
        );
      } else {
        setStatusMessage(
          'All verified official Sem I practicals are already saved in Practical Studio storage.'
        );
      }
    } finally {
      setBatchUpgrading(false);
    }
  };

  const handleSearchPdfEvidence = async () => {
    setSearchingPdfs(true);
    try {
      const bundle = await searchPracticalPdfEvidence(activeRecord);
      setPdfBundle(bundle);
    } finally {
      setSearchingPdfs(false);
    }
  };

  const handleAttachPdfHit = async (hit: TextbookRetrievalBundle['hits'][number]) => {
    const attachment = textbookHitToPdfAttachment(hit);
    const current = draftEdit || activeRecord;
    const exists = current.uploadedPdfLinks.some((a) => a.id === attachment.id);
    if (exists) return;

    const nextRecord: StandardizedPracticalRecord = {
      ...current,
      uploadedPdfLinks: [...current.uploadedPdfLinks, attachment],
      sectionStatuses: {
        ...current.sectionStatuses,
        references: 'source_verified'
      },
      sectionProvenance: {
        ...current.sectionProvenance,
        references: 'textbook_supported'
      },
      workflowStage:
        current.workflowStage === 'audit_finding' ||
        current.workflowStage === 'content_reconstruction'
          ? 'source_mapping'
          : current.workflowStage
    };
    const saved = await savePracticalRecord(nextRecord);
    setSavedRecords((prev) => ({ ...prev, [saved.experimentId]: saved }));
    setDraftEdit(saved);
    setStatusMessage(`Attached "${attachment.bookTitle}" (Page ${attachment.pageNumber}) as evidence.`);
  };

  const handleRemovePdfAttachment = async (attId: string) => {
    const current = draftEdit || activeRecord;
    const nextLinks = current.uploadedPdfLinks.filter((a) => a.id !== attId);
    const nextRecord: StandardizedPracticalRecord = {
      ...current,
      uploadedPdfLinks: nextLinks
    };
    const saved = await savePracticalRecord(nextRecord);
    setSavedRecords((prev) => ({ ...prev, [saved.experimentId]: saved }));
    setDraftEdit(saved);
  };

  const visibleStepOrder = useMemo(() => {
    const base = LEARNING_STEP_ORDER.filter((s) => activeTemplate.applicableSections[s.key] !== false);
    if (matchingSims.length > 0) {
      return [...base, { key: 'simulation' as PracticalSectionKey, label: 'Lab Simulation (P5.4)' }];
    }
    return base;
  }, [activeTemplate, matchingSims.length]);

  const currentStepIdx = visibleStepOrder.findIndex((s) => s.key === activeSection);
  const prevStep = currentStepIdx > 0 ? visibleStepOrder[currentStepIdx - 1] : null;
  const nextStep =
    currentStepIdx >= 0 && currentStepIdx < visibleStepOrder.length - 1
      ? visibleStepOrder[currentStepIdx + 1]
      : null;

  const savedCount = Object.keys(savedRecords).length;
  const resumeSection =
    activeNotebook.lastVisitedSection !== 'overview' &&
    activeNotebook.lastVisitedSection !== activeSection
      ? LEARNING_STEP_ORDER.find((s) => s.key === activeNotebook.lastVisitedSection)
      : null;

  const filteredViva = useMemo(() => {
    return activeRecord.vivaQuestions.filter((v) => {
      if (vivaCatFilter !== 'all' && v.category !== vivaCatFilter) return false;
      if (inExpSearch.trim() && !matchesQuery(`${v.question} ${v.answer}`, inExpSearch)) return false;
      return true;
    });
  }, [activeRecord.vivaQuestions, vivaCatFilter, inExpSearch]);

  const activeWorkflowIdx = WORKFLOW_STAGES.findIndex((w) => w.id === activeRecord.workflowStage);

  return (
    <div className="space-y-6 pb-12">
      {/* Header Banner */}
      <section className="no-print bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              P5.2 · Standardized B.Pharm Practical Studio &amp; Content Reconstruction
            </p>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Practical Workspace &amp; Laboratory Standardization
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
              Structured 12-section practical standard across 12 academic lab templates with editable observation tables, live calculators, PDF Knowledge Library linking, and P5.1 coverage feedback.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => nav.openCoverageAnalyzer({ tab: 'practicals' })}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/60 text-xs font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5 transition-colors"
            >
              <BarChart3 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>View P5.1 Practical Coverage</span>
            </button>

            <button
              type="button"
              onClick={handleBatchUpgradeVerifiedSem1}
              disabled={batchUpgrading}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <Sparkles className="w-4 h-4" />
              <span>
                {batchUpgrading
                  ? 'Upgrading Sem I Catalog…'
                  : `Standardize Sem I Catalog (${savedCount} saved)`}
              </span>
            </button>
          </div>
        </div>

        {/* P5.2 / P5.3 / P5.4 / P5.5 Top-Level Navigation */}
        <nav
          aria-label="Practical Studio Views"
          className="flex flex-wrap items-center gap-1.5 pt-3 border-t border-slate-200 dark:border-slate-800"
        >
          {[
            { id: 'learn', label: 'Student Lab Workspace', icon: FlaskConical },
            { id: 'notebook', label: 'Digital Practical Notebook (P5.5)', icon: NotebookPen },
            { id: 'exam', label: 'Exam & Viva Prep (P5.6)', icon: Award },
            { id: 'reconstruct', label: 'Reconstruct & Review (P5.2)', icon: Wrench },
            { id: 'visual_library', label: 'Practical Visual Library (P5.3)', icon: Layers },
            { id: 'visual_gaps', label: 'Visual Gap Analyzer (P5.3)', icon: ShieldAlert },
            { id: 'sim_library', label: 'Simulation Library (P5.4)', icon: Beaker },
            { id: 'sim_gaps', label: 'Simulation Gaps (P5.4)', icon: Sparkles }
          ].map((tab) => {
            const Icon = tab.icon;
            const active = workspaceMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  const nextMode = tab.id as
                    | 'learn'
                    | 'reconstruct'
                    | 'visual_library'
                    | 'visual_gaps'
                    | 'sim_library'
                    | 'sim_gaps'
                    | 'notebook'
                    | 'exam';
                  setWorkspaceMode(nextMode);
                  if (nextMode === 'notebook') {
                    setNotebookSubView('dashboard');
                  }
                }}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                  active
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                    : 'bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-emerald-500/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {statusMessage && (
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 text-xs text-emerald-900 dark:text-emerald-200 flex items-center justify-between gap-3">
            <span>{statusMessage}</span>
            <button
              type="button"
              onClick={() => setStatusMessage(null)}
              className="font-semibold underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}
      </section>

      {workspaceMode === 'notebook' ? (
        notebookSubView === 'print' && notebookPrintContext ? (
          <PracticalNotebookPrintView
            documents={notebookPrintContext.docs}
            title={notebookPrintContext.title}
            subtitle={notebookPrintContext.subtitle}
            onClosePrintPreview={() => setNotebookSubView(notebookPrintContext.returnView)}
          />
        ) : notebookSubView === 'editor' ? (
          <PracticalNotebookEditor
            initialRecord={hydrateDigitalPracticalNotebook(
              activeCatalogEntry,
              activeRecord,
              activeNotebook
            )}
            master={activeRecord}
            onRecordSaved={(saved) => {
              setNotebooks((prev) => ({ ...prev, [saved.experimentId]: saved }));
            }}
            onBackToDashboard={() => setNotebookSubView('dashboard')}
            onPrintRecord={(rec) => {
              setNotebookPrintContext({
                docs: [
                  {
                    record: rec,
                    master: activeRecord,
                    effectiveSections: resolveEffectiveSections(rec, activeRecord)
                  }
                ],
                title: `${activeRecord.subjectCode} — Practical Record`,
                subtitle: activeRecord.title,
                returnView: 'editor'
              });
              setNotebookSubView('print');
            }}
            onOpenMasterManual={() => {
              setWorkspaceMode('learn');
              setActiveSection('overview');
            }}
            onOpenSimulation={(simId) => {
              setSelectedSimId(simId);
              setSelectedSimMode('guided');
              setWorkspaceMode('learn');
              setActiveSection('simulation');
            }}
          />
        ) : (
          <PracticalNotebookDashboard
            savedMasterRecords={savedRecords}
            storedNotebooks={notebooks}
            onOpenEditor={(catalogEntryId) => {
              setSelectedEntryId(catalogEntryId);
              setNotebookSubView('editor');
            }}
            onPrintSingleRecord={(doc) => {
              setNotebookPrintContext({
                docs: [doc],
                title: `${doc.record.subjectCode} — Practical Record`,
                subtitle: doc.master.title,
                returnView: 'dashboard'
              });
              setNotebookSubView('print');
            }}
            onPrintSubjectNotebook={(subjectCode, docs) => {
              setNotebookPrintContext({
                docs,
                title: `${subjectCode} — Complete Subject Practical Notebook`,
                subtitle: `${docs[0]?.record.semesterLabel || ''} · ${docs[0]?.record.subjectTitle || ''}`,
                returnView: 'dashboard'
              });
              setNotebookSubView('print');
            }}
          />
        )
      ) : workspaceMode === 'visual_library' ? (
        <PracticalVisualLibraryView
          onOpenPracticalSetup={(catalogId) => {
            setSelectedEntryId(catalogId);
            setWorkspaceMode('learn');
            setActiveSection('setup');
          }}
        />
      ) : workspaceMode === 'visual_gaps' ? (
        <PracticalVisualGapPanel
          onOpenPracticalSetup={(catalogId) => {
            setSelectedEntryId(catalogId);
            setWorkspaceMode('learn');
            setActiveSection('setup');
          }}
        />
      ) : workspaceMode === 'sim_library' ? (
        <PracticalSimulationLibraryView
          onLaunchSimulation={(simId, simMode) => {
            const spec = getSimulationById(simId);
            if (spec) {
              setSelectedEntryId(spec.catalogEntryId);
              setSelectedSimId(spec.id);
              setSelectedSimMode(simMode || 'guided');
              setWorkspaceMode('learn');
              setActiveSection('simulation');
            }
          }}
          onOpenPracticalManual={(catalogId) => {
            setSelectedEntryId(catalogId);
            setWorkspaceMode('learn');
            setActiveSection('overview');
          }}
        />
      ) : workspaceMode === 'exam' ? (
        <PracticalExamWorkspace
          savedMasterRecords={savedRecords}
          storedNotebooks={notebooks}
          visualItems={visualItems}
          initialEntryId={jumpTarget?.experimentId || null}
          initialSubjectCode={jumpTarget?.subjectCode || null}
          initialSubMode={jumpTarget?.examMode || null}
          onOpenPracticalSection={(catalogId, section, mode) => {
            setSelectedEntryId(catalogId);
            if (mode === 'notebook') {
              setWorkspaceMode('notebook');
              setNotebookSubView('editor');
            } else {
              setWorkspaceMode('learn');
              setActiveSection(section);
            }
          }}
          onOpenPdfBook={(bookId, pageNumber) =>
            nav.openKnowledgeLibrary({ bookId, pageNumber: pageNumber || 1 })
          }
        />
      ) : workspaceMode === 'sim_gaps' ? (
        <PracticalSimulationGapPanel
          onOpenSimulation={(simId, catalogId) => {
            setSelectedEntryId(catalogId);
            setSelectedSimId(simId);
            setSelectedSimMode('guided');
            setWorkspaceMode('learn');
            setActiveSection('simulation');
          }}
          onOpenPractical={(catalogId) => {
            setSelectedEntryId(catalogId);
            setWorkspaceMode('learn');
            setActiveSection('overview');
          }}
        />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* ==================== LEFT RAIL: CATALOG NAVIGATOR ==================== */}
        <aside className="xl:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3 xl:sticky xl:top-20">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FlaskConical className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Practical Catalog ({filteredCatalog.length})</span>
            </h2>
            <button
              type="button"
              onClick={() => setBookmarkedOnly((v) => !v)}
              className={`min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-semibold border inline-flex items-center gap-1 transition-colors ${
                bookmarkedOnly
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800'
              }`}
            >
              <Bookmark className="w-3 h-3" />
              <span>Bookmarks</span>
            </button>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={catalogSearch}
              onChange={(e) => setCatalogSearch(e.target.value)}
              placeholder="Filter practical, code (BP111P), ID..."
              className="w-full min-h-[38px] pl-8 pr-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <select
              value={semesterFilter}
              onChange={(e) => {
                setSemesterFilter(e.target.value as PracticalSemesterId | 'all');
                setSubjectFilter('all');
              }}
              aria-label="Filter catalog by semester"
              className="min-h-[36px] px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200"
            >
              <option value="all">All Semesters (I–VIII)</option>
              <option value="sem_1">Semester I (Verified)</option>
              <option value="sem_2">Semester II</option>
              <option value="sem_3">Semester III</option>
              <option value="sem_4">Semester IV</option>
              <option value="sem_5">Semester V</option>
              <option value="sem_6">Semester VI</option>
              <option value="sem_7">Semester VII</option>
              <option value="sem_8">Semester VIII</option>
            </select>

            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              aria-label="Filter catalog by subject"
              className="min-h-[36px] px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200"
            >
              <option value="all">All Subjects</option>
              {subjectOptions.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.code}
                </option>
              ))}
            </select>
          </div>

          <select
            value={templateFilter}
            onChange={(e) => setTemplateFilter(e.target.value as PracticalTemplateId | 'all')}
            aria-label="Filter catalog by template"
            className="w-full min-h-[36px] px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200"
          >
            <option value="all">All 12 Specialized Templates</option>
            {Object.values(PRACTICAL_TEMPLATES).map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>

          <div className="max-h-[540px] overflow-y-auto space-y-1.5 pr-1">
            {loadingDb ? (
              <div className="p-4 text-xs text-slate-500 dark:text-slate-400">
                Loading Practical Studio records…
              </div>
            ) : filteredCatalog.length === 0 ? (
              <div className="p-4 text-xs text-slate-500 dark:text-slate-400 text-center">
                No practicals match active filters.
              </div>
            ) : (
              filteredCatalog.map((entry) => {
                const selected = entry.id === activeCatalogEntry.id;
                const key = resolvePracticalAuditLookupKey(
                  entry.id,
                  entry.existingExperimentId,
                  entry.preservedIds
                );
                const saved = savedRecords[key];
                const nb = notebooks[key] || notebooks[entry.id];
                const isVerified =
                  entry.syllabusAuthorityStatus !== 'needs_official_syllabus_import';

                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => {
                      setSelectedEntryId(entry.id);
                      setActiveSection('overview');
                    }}
                    className={`w-full text-left p-3 rounded-xl border transition-colors space-y-1 ${
                      selected
                        ? 'bg-emerald-500/10 border-emerald-500/50'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                        {entry.subjectCode}
                        {entry.syllabusNumber ? ` · ${entry.syllabusNumber}` : ''}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {nb?.completionStatus === 'completed' && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        )}
                        {nb?.bookmarked && (
                          <Bookmark className="w-3 h-3 text-amber-500 fill-current" />
                        )}
                        <span
                          className={`px-1.5 py-0.5 rounded font-semibold ${
                            saved
                              ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                              : isVerified
                              ? 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                              : 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300'
                          }`}
                        >
                          {saved
                            ? saved.workflowStage === 'ready_for_learning'
                              ? 'Ready'
                              : 'Saved'
                            : isVerified
                            ? 'Template Ready'
                            : 'Draft Slot'}
                        </span>
                      </div>
                    </div>
                    <p className="text-xs font-semibold text-slate-900 dark:text-white line-clamp-2">
                      {entry.syllabusExperimentTitle}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* ==================== MAIN WORKSPACE ==================== */}
        <main className="xl:col-span-8 space-y-5 min-w-0">
          {/* Experiment Identity Header & Mode Switch */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-mono font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white">
                    {activeRecord.subjectCode}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">
                    {activeRecord.semesterLabel} · {activeRecord.unitOrSection}
                  </span>
                  <span className="px-2 py-0.5 rounded border text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800">
                    Template: {activeTemplate.shortLabel}
                  </span>
                  {!activeRecord.syllabusVerified && (
                    <span className="px-2 py-0.5 rounded border text-[11px] font-semibold bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800">
                      Awaiting Official Semester Syllabus Import
                    </span>
                  )}
                </div>

                <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                  {activeRecord.title}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                  ID: {activeRecord.experimentId} · Preserved: {activeRecord.preservedIds.join(', ')}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleToggleBookmark}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                    activeNotebook.bookmarked
                      ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300'
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <Bookmark
                    className={`w-3.5 h-3.5 ${activeNotebook.bookmarked ? 'fill-current' : ''}`}
                  />
                  <span>{activeNotebook.bookmarked ? 'Bookmarked' : 'Bookmark'}</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    nav.openResourceHub({
                      tab: 'import',
                      query: activeRecord.title,
                      context: {
                        id: `practical:${activeRecord.experimentId}`,
                        kind: 'practical',
                        label: `${activeRecord.subjectCode} · ${activeRecord.title}`,
                        subjectCode: activeRecord.subjectCode,
                        practicalId: activeRecord.experimentId,
                        moduleId: 'practical_studio'
                      }
                    })
                  }
                  className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:border-emerald-500/60 text-xs font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5 transition-colors"
                >
                  <PlusCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Add Resource</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleCompletePractical}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                    activeNotebook.completionStatus === 'completed'
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-emerald-500'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>
                    {activeNotebook.completionStatus === 'completed'
                      ? 'Completed'
                      : 'Mark Complete'}
                  </span>
                </button>
              </div>
            </div>

            {/* Quality & Reconstruction Workflow Bar */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-3 border-t border-slate-200 dark:border-slate-800 items-center">
              <div className="md:col-span-7 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    Quality Completeness ({activeQuality.applicableCount} applicable dimensions)
                  </span>
                  <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                    {activeQuality.overallScorePct}% · {activeQuality.verifiedCount} verified /{' '}
                    {activeQuality.draftCount} draft
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 dark:bg-emerald-500 transition-all"
                    style={{ width: `${activeQuality.overallScorePct}%` }}
                  />
                </div>
              </div>

              <div className="md:col-span-5 flex items-center justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => setWorkspaceMode('learn')}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                    workspaceMode === 'learn'
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  Student Lab Mode
                </button>
                <button
                  type="button"
                  onClick={() => setWorkspaceMode('reconstruct')}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                    workspaceMode === 'reconstruct'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  Reconstruct &amp; Review
                </button>
              </div>
            </div>

            {/* Continue where you left off prompt */}
            {workspaceMode === 'learn' && resumeSection && (
              <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/70 flex items-center justify-between gap-3 text-xs">
                <span className="text-emerald-900 dark:text-emerald-200">
                  Continue where you left off: you last visited{' '}
                  <strong>{resumeSection.label}</strong> in this practical.
                </span>
                <button
                  type="button"
                  onClick={() => handleSelectSection(resumeSection.key)}
                  className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shrink-0"
                >
                  Resume {resumeSection.label}
                </button>
              </div>
            )}
          </section>

          {/* ==================== MODE A: CONTENT RECONSTRUCTION & VERIFICATION ==================== */}
          {workspaceMode === 'reconstruct' && draftEdit && (
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-5">
              <div className="space-y-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  5-Stage Content Reconstruction &amp; Verification Workflow
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {WORKFLOW_STAGES.map((st, idx) => {
                    const current = activeWorkflowIdx === idx;
                    const done = activeWorkflowIdx > idx;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() =>
                          setDraftEdit((prev) => (prev ? { ...prev, workflowStage: st.id } : prev))
                        }
                        className={`p-2.5 rounded-xl border text-left text-xs transition-colors ${
                          draftEdit.workflowStage === st.id
                            ? 'bg-emerald-600 text-white border-emerald-600 font-semibold'
                            : current || done
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                            : 'bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        {st.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {!draftEdit.syllabusVerified && (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    This practical belongs to an unimported upper-semester syllabus slot ({draftEdit.semesterLabel}). Reconstructed drafts are preserved with clear provenance and remain flagged for official syllabus alignment verification.
                  </span>
                </div>
              )}

              {/* Quality Matrix Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                {(Object.entries(activeQuality.dimensions) as Array<[string, SectionQualityStatus]>).map(
                  ([dimKey, st]) => (
                    <div
                      key={dimKey}
                      className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2"
                    >
                      <span className="font-medium text-slate-700 dark:text-slate-300 capitalize">
                        {dimKey.replace(/([A-Z])/g, ' $1')}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${QUALITY_BADGE_STYLES[st].cls}`}
                      >
                        {QUALITY_BADGE_STYLES[st].label}
                      </span>
                    </div>
                  )
                )}
              </div>

              {/* Editable Core Scientific Fields */}
              <div className="space-y-4 text-xs">
                <label className="block space-y-1">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    Aim &amp; Experiment Objective
                  </span>
                  <textarea
                    rows={2}
                    value={draftEdit.aim}
                    onChange={(e) => setDraftEdit({ ...draftEdit, aim: e.target.value })}
                    className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    Scientific Principle
                  </span>
                  <textarea
                    rows={3}
                    value={draftEdit.scientificPrinciple}
                    onChange={(e) =>
                      setDraftEdit({ ...draftEdit, scientificPrinciple: e.target.value })
                    }
                    className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    Detailed Theory &amp; Pharmaceutical Significance
                  </span>
                  <textarea
                    rows={4}
                    value={draftEdit.detailedTheory}
                    onChange={(e) =>
                      setDraftEdit({ ...draftEdit, detailedTheory: e.target.value })
                    }
                    className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    Execution Procedure Steps (one step per line)
                  </span>
                  <textarea
                    rows={5}
                    value={draftEdit.executionSteps.join('\n')}
                    onChange={(e) =>
                      setDraftEdit({
                        ...draftEdit,
                        executionSteps: e.target.value
                          .split('\n')
                          .map((s) => s.trim())
                          .filter(Boolean)
                      })
                    }
                    className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white font-sans"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    Academic Reviewer Notes
                  </span>
                  <input
                    type="text"
                    value={draftEdit.reviewerNotes || ''}
                    onChange={(e) =>
                      setDraftEdit({ ...draftEdit, reviewerNotes: e.target.value })
                    }
                    placeholder="Record textbook page checks, faculty review comments, or revision notes..."
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => handleSelectSection('references')}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5"
                >
                  <Library className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Map Knowledge Library PDFs ({draftEdit.uploadedPdfLinks.length})</span>
                </button>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleSaveCurrentReconstruction('academic_review')}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200"
                  >
                    Save to Academic Review
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveCurrentReconstruction('ready_for_learning')}
                    className="min-h-[38px] px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <FileCheck2 className="w-4 h-4" />
                    <span>Approve Ready for Learning</span>
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* ==================== MODE B: STUDENT PRACTICAL WORKSPACE (10-STEP FLOW) ==================== */}
          {workspaceMode === 'learn' && (
            <>
              {/* Stepper Bar + Within-Experiment Search */}
              <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="relative flex-1 max-w-sm">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={inExpSearch}
                      onChange={(e) => setInExpSearch(e.target.value)}
                      placeholder="Search inside this practical (reagents, equations, viva)..."
                      className="w-full min-h-[36px] pl-8 pr-3 py-1 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="text-slate-500 dark:text-slate-400">Provenance:</span>
                    <span className="px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-medium text-slate-700 dark:text-slate-300">
                      {activeSection === 'simulation'
                        ? 'P5.4 Interactive Engine'
                        : PROVENANCE_LABELS[activeRecord.sectionProvenance[activeSection]]}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded border font-semibold ${
                        activeSection === 'simulation'
                          ? QUALITY_BADGE_STYLES.ready_for_student_use.cls
                          : QUALITY_BADGE_STYLES[activeRecord.sectionStatuses[activeSection]].cls
                      }`}
                    >
                      {activeSection === 'simulation'
                        ? 'Interactive Lab Active'
                        : QUALITY_BADGE_STYLES[activeRecord.sectionStatuses[activeSection]].label}
                    </span>
                  </div>
                </div>

                <nav
                  aria-label="Practical learning flow"
                  className="flex items-center gap-1.5 overflow-x-auto pt-1"
                >
                  {LEARNING_STEP_ORDER.map((step, i) => {
                    const applicable = activeTemplate.applicableSections[step.key] !== false;
                    const active = activeSection === step.key;
                    const visited = activeNotebook.visitedSections.includes(step.key);
                    return (
                      <button
                        key={step.key}
                        type="button"
                        onClick={() => handleSelectSection(step.key)}
                        className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                          active
                            ? 'bg-emerald-600 text-white font-semibold'
                            : !applicable
                            ? 'bg-slate-100 dark:bg-slate-950 text-slate-400 dark:text-slate-600 line-through'
                            : visited
                            ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60'
                            : 'bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        <span className="tabular-nums opacity-75">{i + 1}.</span>
                        <span>{step.label}</span>
                      </button>
                    );
                  })}
                  {matchingSims.length > 0 && (
                    <button
                      type="button"
                      onClick={() => handleSelectSection('simulation')}
                      className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                        activeSection === 'simulation'
                          ? 'bg-teal-600 text-white'
                          : 'bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 hover:bg-teal-100 dark:hover:bg-teal-950'
                      }`}
                    >
                      <Beaker className="w-3.5 h-3.5" />
                      <span>Lab Simulation ({matchingSims.length})</span>
                    </button>
                  )}
                </nav>
              </section>

              {/* Active Section Card */}
              <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-5">
                {activeSection === 'overview' && (
                  <div className="space-y-5">
                    <div className="space-y-2">
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        Aim &amp; Experiment Identity
                      </h3>
                      <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
                        {activeRecord.aim}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                        <p className="font-bold text-slate-900 dark:text-white">
                          Learning Objectives
                        </p>
                        <ul className="list-disc pl-4 space-y-1 text-slate-700 dark:text-slate-300">
                          {activeRecord.learningObjectives.map((obj, idx) => (
                            <li key={idx}>{obj}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                        <p className="font-bold text-slate-900 dark:text-white">
                          Integrated Labs, 3D Apparatus &amp; Sims
                        </p>
                        <div className="flex flex-wrap gap-2 pt-1">
                          {activeRecord.departmentModuleId && (
                            <button
                              type="button"
                              onClick={() =>
                                nav.navigateToModule(
                                  activeRecord.departmentModuleId!,
                                  activeRecord.departmentModuleTab ?? null
                                )
                              }
                              className="min-h-[34px] px-3 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-emerald-500 font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5"
                            >
                              <FlaskConical className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                              <span>Open Department Bench</span>
                            </button>
                          )}

                          {activeRecord.asset3dIds.length > 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                nav.openAcademicExplorer({
                                  assetId: activeRecord.asset3dIds[0],
                                  subjectCode: activeRecord.subjectCode,
                                  experimentId: activeRecord.experimentId,
                                  experimentTitle: activeRecord.title
                                })
                              }
                              className="min-h-[34px] px-3 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-emerald-500 font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5"
                            >
                              <Box className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                              <span>Inspect 3D Apparatus ({activeRecord.asset3dIds.length})</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              setWorkspaceMode('notebook');
                              setNotebookSubView('editor');
                            }}
                            className="min-h-[34px] px-3 py-1 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold inline-flex items-center gap-1.5"
                          >
                            <NotebookPen className="w-3.5 h-3.5" />
                            <span>Open in Digital Notebook (P5.5)</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setWorkspaceMode('exam')}
                            className="min-h-[34px] px-3 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-emerald-500 text-slate-800 dark:text-slate-200 font-semibold inline-flex items-center gap-1.5"
                          >
                            <Award className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                            <span>Viva &amp; Exam Prep (P5.6)</span>
                          </button>

                          {matchingSims.length > 0 && (
                            <button
                              type="button"
                              onClick={() => handleSelectSection('simulation')}
                              className="min-h-[34px] px-3 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-semibold inline-flex items-center gap-1.5"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>Open 8-Stage Lab Simulation (P5.4)</span>
                            </button>
                          )}
                          {activeRecord.linkedInteractiveSimId && (
                            <button
                              type="button"
                              onClick={() =>
                                nav.openInteractiveExperiments({
                                  experimentId: activeRecord.linkedInteractiveSimId
                                })
                              }
                              className="min-h-[34px] px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold inline-flex items-center gap-1.5"
                            >
                              <Beaker className="w-3.5 h-3.5" />
                              <span>Open P3 Time-Series Engine</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {activeRecord.auditNotes.length > 0 && (
                      <div className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/60 text-xs space-y-1">
                        <p className="font-bold text-amber-900 dark:text-amber-300">
                          P5.1 Audit Notes &amp; Reconstruction Context
                        </p>
                        <ul className="list-disc pl-4 space-y-0.5 text-amber-800 dark:text-amber-300/90">
                          {activeRecord.auditNotes.map((n, idx) => (
                            <li key={idx}>{n}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                {activeSection === 'theory' && (
                  <div className="space-y-4 text-sm">
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Scientific Principle
                      </h3>
                      <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                        {activeRecord.scientificPrinciple}
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Detailed Academic Theory
                      </h3>
                      <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                        {activeRecord.detailedTheory}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                        <h4 className="font-bold text-slate-900 dark:text-white">
                          Pharmaceutical &amp; Clinical Significance
                        </h4>
                        <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                          {activeRecord.pharmaceuticalSignificance}
                        </p>
                      </div>
                      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                        <h4 className="font-bold text-slate-900 dark:text-white">
                          Key Concepts &amp; Applications
                        </h4>
                        <div className="flex flex-wrap gap-1.5">
                          {[...activeRecord.relevantConcepts, ...activeRecord.applications].map(
                            (tag, idx) => (
                              <span
                                key={idx}
                                className="px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                              >
                                {tag}
                              </span>
                            )
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeSection === 'requirements' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    {[
                      { title: 'Apparatus & Instruments', items: activeRecord.apparatusAndInstruments },
                      { title: 'Chemicals & Reagents', items: activeRecord.chemicalsAndReagents },
                      { title: 'Materials & Specimens', items: activeRecord.materialsOrSpecimens },
                      { title: 'Equipment Specifications', items: activeRecord.equipmentSpecifications }
                    ].map((group) => (
                      <div
                        key={group.title}
                        className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2"
                      >
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          {group.title}
                        </h3>
                        {group.items.length === 0 ? (
                          <p className="text-slate-500 dark:text-slate-400">
                            Not required for this practical template ({activeTemplate.shortLabel}).
                          </p>
                        ) : (
                          <ul className="list-disc pl-4 space-y-1 text-slate-700 dark:text-slate-300">
                            {group.items
                              .filter((item) => matchesQuery(item, inExpSearch))
                              .map((item, idx) => (
                                <li key={idx}>{item}</li>
                              ))}
                          </ul>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {activeSection === 'setup' && (
                  <div className="space-y-5 text-xs">
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Apparatus Arrangement &amp; Experimental Setup
                      </h3>
                      <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                        {activeRecord.apparatusArrangement}
                      </p>
                      <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                        {activeRecord.setupExplanation}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                        <h4 className="font-bold text-slate-900 dark:text-white">
                          Instrument Identification Points
                        </h4>
                        <ul className="list-disc pl-4 space-y-1 text-slate-700 dark:text-slate-300">
                          {activeRecord.instrumentIdentification.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5">
                        <h4 className="font-bold text-slate-900 dark:text-white">
                          Interactive Bench &amp; 3D Explorer Shortcuts
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          {activeRecord.asset3dIds.map((id) => (
                            <button
                              key={id}
                              type="button"
                              onClick={() =>
                                nav.openAcademicExplorer({
                                  assetId: id,
                                  subjectCode: activeRecord.subjectCode,
                                  experimentId: activeRecord.experimentId,
                                  experimentTitle: activeRecord.title
                                })
                              }
                              className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-emerald-500 font-medium text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1"
                            >
                              <Compass className="w-3.5 h-3.5" />
                              <span>3D: {id}</span>
                            </button>
                          ))}
                          {activeRecord.linkedInteractiveSimId && (
                            <button
                              type="button"
                              onClick={() =>
                                nav.openInteractiveExperiments({
                                  experimentId: activeRecord.linkedInteractiveSimId
                                })
                              }
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold inline-flex items-center gap-1"
                            >
                              <Beaker className="w-3.5 h-3.5" />
                              <span>Open Simulator</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    <PracticalVisualWorkspace
                      record={activeRecord}
                      catalogEntry={activeCatalogEntry}
                      onVisualLinksChanged={loadStorage}
                    />
                  </div>
                )}

                {activeSection === 'procedure' && (
                  <div className="space-y-5 text-xs">
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Pre-Lab Preparation
                      </h3>
                      <ol className="list-decimal pl-4 space-y-1 text-slate-700 dark:text-slate-300">
                        {activeRecord.preparationSteps.map((st, idx) => (
                          <li key={idx}>{st}</li>
                        ))}
                      </ol>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          Step-by-Step Laboratory Procedure (Interactive Checklist)
                        </h3>
                        <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          {activeNotebook.completedSteps.length}/{activeRecord.executionSteps.length} checked
                        </span>
                      </div>

                      <div className="space-y-2">
                        {activeRecord.executionSteps
                          .filter((s) => matchesQuery(s, inExpSearch))
                          .map((step, idx) => {
                            const checked = activeNotebook.completedSteps.includes(idx);
                            return (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => handleToggleStep(idx)}
                                className={`w-full text-left p-3.5 rounded-xl border flex items-start gap-3 transition-colors ${
                                  checked
                                    ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800'
                                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                                }`}
                              >
                                <span
                                  className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                                    checked
                                      ? 'bg-emerald-600 border-emerald-600 text-white'
                                      : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900'
                                  }`}
                                >
                                  {checked && <Check className="w-3.5 h-3.5" />}
                                </span>
                                <span className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                                  <strong className="mr-1.5 tabular-nums">Step {idx + 1}.</strong>
                                  {step}
                                </span>
                              </button>
                            );
                          })}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                        <h4 className="font-bold text-slate-900 dark:text-white">
                          Verification Checkpoints &amp; Expected Process
                        </h4>
                        <ul className="list-disc pl-4 space-y-1 text-slate-700 dark:text-slate-300">
                          {activeRecord.checkpoints.map((cp, i) => (
                            <li key={i}>{cp}</li>
                          ))}
                        </ul>
                        <p className="text-slate-600 dark:text-slate-400 pt-1">
                          <strong>Expected Process:</strong> {activeRecord.expectedProcess}
                        </p>
                      </div>

                      {/* Collapsible Section I Safety right inside Procedure */}
                      <div className="p-4 rounded-xl bg-rose-50/60 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-800/60 space-y-2">
                        <button
                          type="button"
                          onClick={() => setSafetyExpanded((v) => !v)}
                          className="w-full flex items-center justify-between text-left font-bold text-rose-900 dark:text-rose-200"
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <ShieldAlert className="w-4 h-4" />
                            Safety, Precautions &amp; Waste Disposal (Section I)
                          </span>
                          <span>{safetyExpanded ? 'Hide' : 'Show'}</span>
                        </button>
                        {safetyExpanded && (
                          <div className="space-y-1.5 text-rose-900/90 dark:text-rose-200/90">
                            <ul className="list-disc pl-4 space-y-1">
                              {[
                                ...activeRecord.criticalPrecautions,
                                ...activeRecord.chemicalHandling,
                                ...activeRecord.biologicalSafety,
                                ...activeRecord.wasteDisposal,
                                ...activeRecord.riskWarnings
                              ]
                                .slice(0, 6)
                                .map((item, idx) => (
                                  <li key={idx}>{item}</li>
                                ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {activeSection === 'observations' && (
                  <div className="space-y-5 text-xs">
                    {activeRecord.illustrativeSampleRows.length > 0 && (
                      <div className="p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/70 space-y-3">
                        <div className="flex items-start gap-2 text-amber-900 dark:text-amber-200">
                          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                          <div>
                            <p className="font-bold">
                              Illustrative Sample Reference Table (Example Only — Do Not Submit As Bench Data)
                            </p>
                            <p className="text-amber-800 dark:text-amber-300/90">
                              {activeRecord.observationNotes}
                            </p>
                          </div>
                        </div>

                        <div className="overflow-x-auto bg-white dark:bg-slate-900 rounded-lg border border-amber-200 dark:border-amber-800/60">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                                <th className="py-2 px-3 font-semibold">Trial</th>
                                {activeRecord.observationColumns.map((col) => (
                                  <th key={col.key} className="py-2 px-3 font-semibold">
                                    {col.label}
                                    {col.unit ? ` (${col.unit})` : ''}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                              {activeRecord.illustrativeSampleRows.map((row) => (
                                <tr key={row.id}>
                                  <td className="py-2 px-3 font-medium text-slate-900 dark:text-white">
                                    {row.trialLabel}
                                  </td>
                                  {activeRecord.observationColumns.map((col) => (
                                    <td key={col.key} className="py-2 px-3 text-slate-700 dark:text-slate-300">
                                      {row.values[col.key] || '—'}
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {/* Editable Student Bench Observation Table */}
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                            Your Student Lab Observation Table
                          </h3>
                          <p className="text-slate-500 dark:text-slate-400">
                            Record your experimental trials or simulator readings directly below (persisted locally).
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={handleAddObservationRow}
                          className="min-h-[36px] px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold inline-flex items-center gap-1.5"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Observation Row</span>
                        </button>
                      </div>

                      {activeNotebook.observationRows.length === 0 ? (
                        <div className="p-6 rounded-xl bg-slate-50 dark:bg-slate-950 border border-dashed border-slate-300 dark:border-slate-700 text-center text-slate-500 dark:text-slate-400">
                          No bench observation rows recorded yet. Click <strong>Add Observation Row</strong> to begin your lab log.
                        </div>
                      ) : (
                        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
                                <th className="py-2 px-3 font-semibold">Trial</th>
                                {activeRecord.observationColumns.map((col) => (
                                  <th key={col.key} className="py-2 px-3 font-semibold">
                                    {col.label}
                                    {col.unit ? ` (${col.unit})` : ''}
                                  </th>
                                ))}
                                <th className="py-2 px-3 text-right">Remove</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                              {activeNotebook.observationRows.map((row) => (
                                <tr key={row.id}>
                                  <td className="p-2 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                                    {row.trialLabel}
                                  </td>
                                  {activeRecord.observationColumns.map((col) => (
                                    <td key={col.key} className="p-2">
                                      <input
                                        type="text"
                                        value={row.values[col.key] || ''}
                                        onChange={(e) =>
                                          handleUpdateObservationCell(row.id, col.key, e.target.value)
                                        }
                                        placeholder="Enter reading"
                                        className="w-full min-h-[32px] px-2 py-1 rounded bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                                      />
                                    </td>
                                  ))}
                                  <td className="p-2 text-right">
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteObservationRow(row.id)}
                                      aria-label={`Delete ${row.trialLabel}`}
                                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {activeSection === 'calculations' && (
                  <div className="space-y-5 text-xs">
                    {!activeTemplate.applicableSections.calculations ? (
                      <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300">
                        <p className="font-bold text-slate-900 dark:text-white mb-1">
                          Quantitative Calculations Not Applicable ({activeTemplate.shortLabel})
                        </p>
                        <p>{activeTemplate.defaultCalculationHint}</p>
                      </div>
                    ) : (
                      <>
                        {activeRecord.equations.length > 0 && (
                          <div className="space-y-2.5">
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                              Governing Equations &amp; Units
                            </h3>
                            <div className="grid grid-cols-1 gap-2.5">
                              {activeRecord.equations.map((eq) => (
                                <div
                                  key={eq.id}
                                  className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1"
                                >
                                  <p className="font-bold text-slate-900 dark:text-white">
                                    {eq.label}
                                  </p>
                                  <p className="font-mono text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                                    {eq.formula}
                                  </p>
                                  <p className="text-slate-600 dark:text-slate-400">
                                    {eq.variableDefinitions} · <strong>Units:</strong> {eq.units}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {activeRecord.calculatorMode && activeRecord.calculatorMode !== 'none' && (
                          <PracticalCalculatorWidget
                            mode={activeRecord.calculatorMode}
                            inputs={activeNotebook.calculationInputs}
                            onChangeInputs={(nextInputs) =>
                              persistNotebook({
                                ...activeNotebook,
                                calculationInputs: nextInputs
                              })
                            }
                          />
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                            <h4 className="font-bold text-slate-900 dark:text-white">
                              Calculation Sequence
                            </h4>
                            <ol className="list-decimal pl-4 space-y-1 text-slate-700 dark:text-slate-300">
                              {activeRecord.calculationSteps.map((st, idx) => (
                                <li key={idx}>{st}</li>
                              ))}
                            </ol>
                          </div>

                          {activeRecord.workedExample && (
                            <div className="p-4 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/60 space-y-1.5">
                              <h4 className="font-bold text-amber-900 dark:text-amber-200">
                                Illustrative Worked Example (Reference Only)
                              </h4>
                              <p className="text-amber-900/90 dark:text-amber-200/90 leading-relaxed">
                                {activeRecord.workedExample}
                              </p>
                              <p className="text-amber-800 dark:text-amber-300 font-medium pt-1">
                                {activeRecord.calculationInterpretation}
                              </p>
                            </div>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                )}

                {activeSection === 'result' && (
                  <div className="space-y-5 text-xs">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          Expected Result Template &amp; Compendial Range
                        </h3>
                        <p className="text-slate-700 dark:text-slate-300">
                          {activeRecord.resultFormatTemplate}
                        </p>
                        <p className="text-emerald-700 dark:text-emerald-400 font-semibold pt-1">
                          Reference Range: {activeRecord.expectedReferenceRange}
                        </p>
                      </div>

                      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          Interpretation &amp; Scientific Significance
                        </h3>
                        <p className="text-slate-700 dark:text-slate-300">
                          {activeRecord.interpretationGuidance}
                        </p>
                        <p className="text-slate-600 dark:text-slate-400">
                          {activeRecord.scientificSignificance}
                        </p>
                      </div>
                    </div>

                    {/* Personal Lab Report & Notes */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <label className="block space-y-1.5">
                        <span className="font-bold text-slate-900 dark:text-white">
                          Your Reported Lab Result
                        </span>
                        <textarea
                          rows={3}
                          value={activeNotebook.studentResultText}
                          onChange={(e) =>
                            persistNotebook({
                              ...activeNotebook,
                              studentResultText: e.target.value
                            })
                          }
                          placeholder="Write your final conclusion using the standard result format..."
                          className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
                        />
                      </label>

                      <label className="block space-y-1.5">
                        <span className="font-bold text-slate-900 dark:text-white">
                          Personal Lab Notes &amp; Reflections
                        </span>
                        <textarea
                          rows={3}
                          value={activeNotebook.studentNotes}
                          onChange={(e) =>
                            persistNotebook({
                              ...activeNotebook,
                              studentNotes: e.target.value
                            })
                          }
                          placeholder="Record observations, examiner tips, or error sources noticed during bench work..."
                          className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
                        />
                      </label>
                    </div>

                    {/* Collapsible Section J Troubleshooting */}
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                      <button
                        type="button"
                        onClick={() => setTroubleshootExpanded((v) => !v)}
                        className="w-full flex items-center justify-between font-bold text-slate-900 dark:text-white"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <Wrench className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                          Troubleshooting &amp; Error Diagnostics (Section J · {activeRecord.troubleshooting.length})
                        </span>
                        <span>{troubleshootExpanded ? 'Hide' : 'Show'}</span>
                      </button>

                      {troubleshootExpanded && (
                        <div className="space-y-2 pt-2">
                          {activeRecord.troubleshooting.map((ts) => (
                            <div
                              key={ts.id}
                              className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1"
                            >
                              <p className="font-semibold text-rose-700 dark:text-rose-400">
                                Issue: {ts.error}
                              </p>
                              <p className="text-slate-600 dark:text-slate-400">
                                <strong>Cause:</strong> {ts.possibleCause}
                              </p>
                              <p className="text-emerald-700 dark:text-emerald-400">
                                <strong>Fix:</strong> {ts.correctiveMeasure} ({ts.accuracyImpact})
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {activeSection === 'viva' && (
                  <div className="space-y-6 text-xs">
                    {/* Viva Voce Q&A */}
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                          <HelpCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                          <span>Viva Voce Practice Bank ({filteredViva.length})</span>
                        </h3>
                        <div className="flex flex-wrap items-center gap-1">
                          {(['all', 'conceptual', 'procedure', 'identification', 'calculation'] as const).map(
                            (cat) => (
                              <button
                                key={cat}
                                type="button"
                                onClick={() => setVivaCatFilter(cat)}
                                className={`px-2.5 py-1 rounded-lg capitalize font-medium ${
                                  vivaCatFilter === cat
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                                }`}
                              >
                                {cat}
                              </button>
                            )
                          )}
                        </div>
                      </div>

                      <div className="space-y-2.5">
                        {filteredViva.map((vq) => {
                          const revealed = Boolean(revealedVivaIds[vq.id]);
                          return (
                            <div
                              key={vq.id}
                              className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2"
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div className="space-y-1">
                                  <span className="inline-block px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-[10px] font-bold uppercase text-slate-700 dark:text-slate-300">
                                    {vq.category}
                                  </span>
                                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                                    {vq.question}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setRevealedVivaIds((prev) => ({
                                      ...prev,
                                      [vq.id]: !prev[vq.id]
                                    }))
                                  }
                                  className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-semibold text-emerald-700 dark:text-emerald-400 shrink-0"
                                >
                                  {revealed ? 'Hide Answer' : 'Reveal Answer'}
                                </button>
                              </div>
                              {revealed && (
                                <p className="text-slate-700 dark:text-slate-300 pt-1 border-t border-slate-200 dark:border-slate-800 leading-relaxed">
                                  {vq.answer}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Self-Graded Practical MCQs */}
                    {activeRecord.mcqs.length > 0 && (
                      <div className="space-y-3">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          Self-Check MCQs
                        </h3>
                        {activeRecord.mcqs.map((mcq) => {
                          const selectedOpt = activeNotebook.mcqAnswers[mcq.id];
                          const answered = selectedOpt !== undefined;
                          return (
                            <div
                              key={mcq.id}
                              className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5"
                            >
                              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                                {mcq.question}
                              </p>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {mcq.options.map((opt, idx) => {
                                  const picked = selectedOpt === idx;
                                  const isRight = idx === mcq.correctIndex;
                                  let cls =
                                    'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200';
                                  if (answered) {
                                    if (isRight) {
                                      cls =
                                        'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-900 dark:text-emerald-200 font-semibold';
                                    } else if (picked) {
                                      cls =
                                        'bg-rose-50 dark:bg-rose-950/60 border-rose-500 text-rose-900 dark:text-rose-200';
                                    }
                                  }
                                  return (
                                    <button
                                      key={idx}
                                      type="button"
                                      onClick={() =>
                                        persistNotebook({
                                          ...activeNotebook,
                                          mcqAnswers: { ...activeNotebook.mcqAnswers, [mcq.id]: idx }
                                        })
                                      }
                                      className={`p-2.5 rounded-lg border text-left transition-colors ${cls}`}
                                    >
                                      {opt}
                                    </button>
                                  );
                                })}
                              </div>
                              {answered && (
                                <p className="text-emerald-700 dark:text-emerald-400">
                                  <strong>Explanation:</strong> {mcq.explanation}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Assessment Rubric */}
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5">
                      <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <ClipboardList className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        <span>Practical Assessment Criteria</span>
                      </h4>
                      <ul className="list-disc pl-4 space-y-1 text-slate-700 dark:text-slate-300">
                        {activeRecord.assessmentCriteria.map((c, idx) => (
                          <li key={idx}>{c}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                {activeSection === 'references' && (
                  <div className="space-y-5 text-xs">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          Recommended Textbooks &amp; Lab Manuals
                        </h3>
                        <ul className="list-disc pl-4 space-y-1 text-slate-700 dark:text-slate-300">
                          {activeRecord.textbooks.map((tb, idx) => (
                            <li key={idx}>{tb}</li>
                          ))}
                          {activeRecord.labManuals.map((lm, idx) => (
                            <li key={`lm_${idx}`}>{lm}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          Official Syllabus &amp; Pharmacopoeias
                        </h3>
                        <p className="font-semibold text-emerald-700 dark:text-emerald-400">
                          {activeRecord.officialSyllabusRef}
                        </p>
                        {activeRecord.pharmacopoeialRefs.length > 0 ? (
                          <ul className="list-disc pl-4 space-y-1 text-slate-700 dark:text-slate-300">
                            {activeRecord.pharmacopoeialRefs.map((pr, idx) => (
                              <li key={idx}>{pr}</li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-slate-500 dark:text-slate-400">
                            Verify pharmacopoeial monograph in Pharmacopoeia Center if applicable.
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Uploaded PDF Knowledge Library Evidence */}
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                            <Library className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                            <span>
                              Linked Knowledge Library PDF Passages ({activeRecord.uploadedPdfLinks.length})
                            </span>
                          </h3>
                          <p className="text-slate-500 dark:text-slate-400">
                            Searches your locally uploaded PDF textbooks in IndexedDB via P4.2.3 Textbook Search Engine. Zero fabricated citations.
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => nav.openKnowledgeLibrary({ searchQuery: activeRecord.title })}
                            className="min-h-[34px] px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold text-slate-700 dark:text-slate-200"
                          >
                            Open PDF Library
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              nav.openResourceHub({
                                tab: 'import',
                                query: activeRecord.title,
                                context: {
                                  id: `practical:${activeRecord.experimentId}`,
                                  kind: 'practical',
                                  label: `${activeRecord.subjectCode} · ${activeRecord.title}`,
                                  subjectCode: activeRecord.subjectCode,
                                  practicalId: activeRecord.experimentId,
                                  moduleId: 'practical_studio'
                                }
                              })
                            }
                            className="min-h-[34px] px-3 py-1 rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-semibold inline-flex items-center gap-1.5"
                          >
                            <PlusCircle className="w-3.5 h-3.5" />
                            <span>Import Practical Resource</span>
                          </button>
                          <button
                            type="button"
                            onClick={handleSearchPdfEvidence}
                            disabled={searchingPdfs}
                            className="min-h-[34px] px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold inline-flex items-center gap-1.5"
                          >
                            <Search className="w-3.5 h-3.5" />
                            <span>
                              {searchingPdfs ? 'Searching Uploaded PDFs…' : 'Find Textbook PDF Evidence'}
                            </span>
                          </button>
                        </div>
                      </div>

                      {activeRecord.uploadedPdfLinks.length > 0 && (
                        <div className="space-y-2">
                          {activeRecord.uploadedPdfLinks.map((att) => (
                            <div
                              key={att.id}
                              className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                            >
                              <div className="space-y-1 min-w-0">
                                <p className="font-bold text-slate-900 dark:text-white">
                                  {att.bookTitle}
                                  {att.edition ? ` (${att.edition})` : ''} · Page {att.pageNumber}
                                </p>
                                {att.chapterHeading && (
                                  <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                                    {att.chapterHeading}
                                  </p>
                                )}
                                <p className="text-slate-600 dark:text-slate-300 line-clamp-2">
                                  “{att.passageExcerpt}”
                                </p>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    nav.openKnowledgeLibrary({
                                      bookId: att.bookId,
                                      pageNumber: att.pageNumber
                                    })
                                  }
                                  className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold inline-flex items-center gap-1"
                                >
                                  <FileText className="w-3.5 h-3.5" />
                                  <span>Open Page</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRemovePdfAttachment(att.id)}
                                  className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                                  aria-label="Detach PDF passage"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {(() => {
                        const hubAttached = getAttachedResourcesForContext({
                          practicalId: activeRecord.experimentId,
                          subjectCode: activeRecord.subjectCode,
                          experiment: activeRecord.title
                        });
                        if (hubAttached.length === 0) return null;
                        return (
                          <div className="space-y-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                            <div className="flex items-center justify-between gap-2">
                              <p className="font-semibold text-slate-800 dark:text-slate-200">
                                Resource Hub Linked Datasets, Papers &amp; Visuals ({hubAttached.length})
                              </p>
                              <button
                                type="button"
                                onClick={() => nav.openResourceHub({ tab: 'saved' })}
                                className="text-emerald-700 dark:text-emerald-400 font-semibold hover:underline"
                              >
                                Manage in Resource Hub
                              </button>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                              {hubAttached.slice(0, 6).map((rec) => {
                                const safeUrl = sanitizeHttpUrl(rec.resource.sourceUrl);
                                return (
                                  <div
                                    key={rec.id}
                                    className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2"
                                  >
                                    <div className="min-w-0 space-y-0.5">
                                      <p className="text-[10px] font-mono text-emerald-700 dark:text-emerald-400 truncate">
                                        {rec.resource.universalCategory
                                          ? UNIVERSAL_CATEGORY_LABEL_BY_ID[rec.resource.universalCategory]
                                          : rec.resource.resourceType}
                                        {rec.verificationStatus
                                          ? ` · ${VERIFICATION_STATUS_LABELS[rec.verificationStatus]}`
                                          : ''}
                                      </p>
                                      <p className="font-bold text-slate-900 dark:text-white truncate">
                                        {rec.resource.title}
                                      </p>
                                      <p className="text-slate-500 dark:text-slate-400 truncate">
                                        {rec.resource.providerName} · {rec.licenseStatus === 'license_unverified' ? 'License Unverified' : rec.resource.license}
                                      </p>
                                    </div>
                                    {safeUrl ? (
                                      <a
                                        href={safeUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="px-2 py-1 rounded-lg bg-emerald-600 text-white font-semibold shrink-0"
                                      >
                                        Open
                                      </a>
                                    ) : null}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })()}

                      {pdfBundle && (
                        <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                          <p className="font-semibold text-slate-800 dark:text-slate-200">
                            Search Results ({pdfBundle.hits.length} passages across {pdfBundle.searchableBooksCount}/{pdfBundle.totalBooksCount} uploaded PDFs)
                          </p>
                          {pdfBundle.limitations.map((lim, idx) => (
                            <p key={idx} className="text-amber-700 dark:text-amber-300">
                              {lim}
                            </p>
                          ))}
                          {pdfBundle.hits.map((hit) => (
                            <div
                              key={`${hit.bookId}_p${hit.pageNumber}`}
                              className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                            >
                              <div className="space-y-0.5 min-w-0">
                                <p className="font-semibold text-slate-900 dark:text-white">
                                  {hit.bookTitle} · Page {hit.pageNumber}
                                </p>
                                <p className="text-slate-600 dark:text-slate-400 line-clamp-2">
                                  {hit.passageExcerpt}
                                </p>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleAttachPdfHit(hit)}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-semibold"
                                >
                                  Attach Evidence
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    nav.openKnowledgeLibrary({
                                      bookId: hit.bookId,
                                      pageNumber: hit.pageNumber
                                    })
                                  }
                                  className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 inline-flex items-center gap-1"
                                >
                                  <ArrowUpRight className="w-3 h-3" />
                                  <span>Read</span>
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {activeSection === 'simulation' && activeSim && (
                  <div className="space-y-4">
                    {matchingSims.length > 1 && (
                      <div className="flex flex-wrap items-center gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          Available Lab Simulations for this Practical:
                        </span>
                        {matchingSims.map((ms) => (
                          <button
                            key={ms.id}
                            type="button"
                            onClick={() => setSelectedSimId(ms.id)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                              activeSim.id === ms.id
                                ? 'bg-teal-600 text-white border-teal-600'
                                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                            }`}
                          >
                            {ms.shortTitle}
                          </button>
                        ))}
                      </div>
                    )}
                    <PracticalSimulationWorkspace
                      spec={activeSim}
                      initialMode={selectedSimMode}
                      onBackToManual={() => handleSelectSection('overview')}
                      onOpenLibrary={() => setWorkspaceMode('sim_library')}
                      onProgressUpdated={() => {
                        void loadStorage();
                      }}
                    />
                  </div>
                )}

                {/* Bottom Step Navigation Footer */}
                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    disabled={!prevStep}
                    onClick={() => prevStep && handleSelectSection(prevStep.key)}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 disabled:opacity-40 text-xs font-semibold text-slate-700 dark:text-slate-300 inline-flex items-center gap-1.5"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>{prevStep ? `Previous: ${prevStep.label}` : 'Start'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={!nextStep}
                    onClick={() => nextStep && handleSelectSection(nextStep.key)}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <span>{nextStep ? `Next: ${nextStep.label}` : 'Completed Flow'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </section>
            </>
          )}
        </main>
        </div>
      )}
    </div>
  );
}
