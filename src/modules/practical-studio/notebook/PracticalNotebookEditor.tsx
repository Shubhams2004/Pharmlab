import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Beaker,
  Bookmark,
  Calculator,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  History,
  List,
  Plus,
  Printer,
  Redo2,
  RotateCcw,
  Save,
  Table,
  Trash2,
  Undo2
} from 'lucide-react';
import PracticalCalculatorWidget from '../PracticalCalculatorWidget';
import { getSimulationsForCatalogEntry } from '../simulation/practicalSimulationCatalog';
import { getAllSimulationProgressSync } from '../simulation/practicalSimulationDb';
import { StandardizedPracticalRecord } from '../types';
import { saveDigitalNotebookRecord } from './practicalNotebookDb';
import {
  appendRevisionBounded,
  buildDefaultSectionsFromMaster,
  computeAutoCalculationPreview,
  computeModifiedSectionKeys,
  createRevisionSnapshot,
  evaluateNotebookCompletion,
  importP54SimulationIntoNotebook,
  resolveEffectiveSections,
  richEntriesToLegacyRows
} from './practicalNotebookEngine';
import {
  exportNotebookRecordCsv,
  exportNotebookRecordJson,
  triggerTextDownload
} from './practicalNotebookExport';
import {
  DigitalPracticalNotebookRecord,
  NotebookObservationEntry,
  NotebookRecordStatus,
  NotebookRevisionSnapshot,
  NotebookSectionOverrides
} from './practicalNotebookTypes';

interface Props {
  initialRecord: DigitalPracticalNotebookRecord;
  master: StandardizedPracticalRecord;
  onRecordSaved: (saved: DigitalPracticalNotebookRecord) => void;
  onBackToDashboard: () => void;
  onPrintRecord: (record: DigitalPracticalNotebookRecord) => void;
  onOpenMasterManual?: () => void;
  onOpenSimulation?: (simId: string) => void;
}

const STATUS_OPTIONS: Array<{ value: NotebookRecordStatus; label: string }> = [
  { value: 'not_started', label: 'Not Started' },
  { value: 'draft', label: 'Draft' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'needs_revision', label: 'Needs Revision' }
];

function appendMarkdownSnippet(current: string, snippet: string): string {
  if (!current.trim()) return snippet;
  return `${current.trimEnd()}\n${snippet}`;
}

export default function PracticalNotebookEditor({
  initialRecord,
  master,
  onRecordSaved,
  onBackToDashboard,
  onPrintRecord,
  onOpenMasterManual,
  onOpenSimulation
}: Props) {
  const [draft, setDraft] = useState<DigitalPracticalNotebookRecord>(initialRecord);
  const [undoStack, setUndoStack] = useState<DigitalPracticalNotebookRecord[]>([]);
  const [redoStack, setRedoStack] = useState<DigitalPracticalNotebookRecord[]>([]);
  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'dirty'>('saved');
  const [lastSavedLabel, setLastSavedLabel] = useState<string>(() =>
    new Date(initialRecord.lastSavedAt || Date.now()).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit'
    })
  );
  const [historyOpen, setHistoryOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<
    'overview' | 'procedure' | 'observations' | 'calculations' | 'result' | 'notes'
  >('overview');

  const lastPersistedRef = useRef<DigitalPracticalNotebookRecord>(initialRecord);
  const latestDraftRef = useRef<DigitalPracticalNotebookRecord>(initialRecord);
  const saveStateRef = useRef<'saved' | 'saving' | 'dirty'>('saved');
  const debounceTimerRef = useRef<number | null>(null);
  const isFirstMountRef = useRef(true);

  latestDraftRef.current = draft;
  saveStateRef.current = saveState;

  useEffect(() => {
    setDraft(initialRecord);
    lastPersistedRef.current = initialRecord;
    setUndoStack([]);
    setRedoStack([]);
    setSaveState('saved');
    setNotice(null);
    isFirstMountRef.current = true;
  }, [initialRecord.recordId]);

  const masterDefaults = useMemo(() => buildDefaultSectionsFromMaster(master), [master]);
  const effective = useMemo(() => resolveEffectiveSections(draft, master), [draft, master]);
  const completionEval = useMemo(() => evaluateNotebookCompletion(draft, master), [draft, master]);

  const linkedSims = useMemo(
    () => getSimulationsForCatalogEntry(master.catalogEntryId),
    [master.catalogEntryId]
  );

  const availableSimImportCount = useMemo(() => {
    const simProgMap = getAllSimulationProgressSync();
    const existingIds = new Set(draft.richObservationRows.map((r) => r.id));
    let count = 0;
    for (const sim of linkedSims) {
      const prog = simProgMap[sim.id];
      if (!prog) continue;
      for (const obs of prog.savedObservations) {
        if (!existingIds.has(`sim_sync_${obs.id}`)) count += 1;
      }
    }
    return count;
  }, [linkedSims, draft.richObservationRows]);

  const applyEdit = useCallback(
    (updater: (prev: DigitalPracticalNotebookRecord) => DigitalPracticalNotebookRecord) => {
      setDraft((prev) => {
        const nextRaw = updater(prev);
        const modifiedSections = computeModifiedSectionKeys(
          nextRaw.sectionOverrides,
          master,
          nextRaw.studentResultText,
          nextRaw.richObservationRows.length,
          nextRaw.calculationRecord
        );
        const provisional: DigitalPracticalNotebookRecord = {
          ...nextRaw,
          modifiedSections,
          observationRows: richEntriesToLegacyRows(nextRaw.richObservationRows),
          calculationInputs: { ...nextRaw.calculationRecord.inputs },
          studentNotes:
            nextRaw.sectionOverrides.personalNotes !== undefined
              ? nextRaw.sectionOverrides.personalNotes
              : nextRaw.studentNotes
        };
        const evalNow = evaluateNotebookCompletion(provisional, master);
        const autoStatus: NotebookRecordStatus =
          provisional.notebookStatus === 'not_started' && modifiedSections.length > 0
            ? 'draft'
            : provisional.notebookStatus;

        const finalized: DigitalPracticalNotebookRecord = {
          ...provisional,
          notebookStatus: autoStatus,
          completionBasis:
            autoStatus === 'completed'
              ? evalNow.academicallyReady
                ? 'academically_verified'
                : 'self_reported'
              : 'none',
          academicChecklistPassed: evalNow.academicallyReady,
          missingAcademicCriteria: evalNow.missingCriteria,
          updatedAt: Date.now()
        };

        setUndoStack((u) => [...u.slice(-24), prev]);
        setRedoStack([]);
        setSaveState('dirty');
        return finalized;
      });
    },
    [master]
  );

  // Debounced autosave (850ms)
  useEffect(() => {
    if (isFirstMountRef.current) {
      isFirstMountRef.current = false;
      return;
    }
    if (saveState !== 'dirty') return;
    if (debounceTimerRef.current) window.clearTimeout(debounceTimerRef.current);

    debounceTimerRef.current = window.setTimeout(async () => {
      setSaveState('saving');
      const saved = await saveDigitalNotebookRecord(draft, { recordActivity: true });
      lastPersistedRef.current = saved;
      setDraft(saved);
      setSaveState('saved');
      setLastSavedLabel(
        new Date(saved.lastSavedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      );
      onRecordSaved(saved);
    }, 850);

    return () => {
      if (debounceTimerRef.current) window.clearTimeout(debounceTimerRef.current);
    };
  }, [draft, saveState, onRecordSaved]);

  const flushPendingSave = useCallback(async (): Promise<DigitalPracticalNotebookRecord> => {
    if (debounceTimerRef.current) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    if (saveStateRef.current === 'dirty') {
      const saved = await saveDigitalNotebookRecord(latestDraftRef.current, { recordActivity: true });
      lastPersistedRef.current = saved;
      setDraft(saved);
      setSaveState('saved');
      setLastSavedLabel(
        new Date(saved.lastSavedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      );
      onRecordSaved(saved);
      return saved;
    }
    return latestDraftRef.current;
  }, [onRecordSaved]);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) window.clearTimeout(debounceTimerRef.current);
      if (saveStateRef.current === 'dirty') {
        void saveDigitalNotebookRecord(latestDraftRef.current, { recordActivity: true });
      }
    };
  }, []);

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((u) => u.slice(0, -1));
    setRedoStack((r) => [...r.slice(-24), draft]);
    setDraft(prev);
    setSaveState('dirty');
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((r) => r.slice(0, -1));
    setUndoStack((u) => [...u.slice(-24), draft]);
    setDraft(next);
    setSaveState('dirty');
  };

  const handleManualSnapshotSave = async () => {
    if (debounceTimerRef.current) window.clearTimeout(debounceTimerRef.current);
    setSaveState('saving');
    const snapshot = createRevisionSnapshot(
      draft,
      lastPersistedRef.current,
      'Student saved revision snapshot'
    );
    const withRev: DigitalPracticalNotebookRecord = {
      ...draft,
      revisions: appendRevisionBounded(draft.revisions, snapshot)
    };
    const saved = await saveDigitalNotebookRecord(withRev, { recordActivity: true });
    lastPersistedRef.current = saved;
    setDraft(saved);
    setSaveState('saved');
    setLastSavedLabel(
      new Date(saved.lastSavedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    );
    onRecordSaved(saved);
    setNotice('Saved revision snapshot to local laboratory notebook history.');
  };

  const handleRestoreRevision = async (rev: NotebookRevisionSnapshot) => {
    const safetySnapshot = createRevisionSnapshot(
      draft,
      lastPersistedRef.current,
      'Pre-restore automatic backup'
    );
    const restored: DigitalPracticalNotebookRecord = {
      ...draft,
      sectionOverrides: { ...rev.snapshot.sectionOverrides },
      richObservationRows: rev.snapshot.observationRows.map((r) => ({ ...r, values: { ...r.values } })),
      calculationRecord: {
        ...rev.snapshot.calculationRecord,
        inputs: { ...rev.snapshot.calculationRecord.inputs }
      },
      studentResultText: rev.snapshot.studentResultText,
      studentNotes: rev.snapshot.studentNotes,
      notebookStatus: rev.statusAtRevision,
      revisions: appendRevisionBounded(draft.revisions, safetySnapshot)
    };
    const saved = await saveDigitalNotebookRecord(restored, { recordActivity: true });
    lastPersistedRef.current = saved;
    setDraft(saved);
    setSaveState('saved');
    onRecordSaved(saved);
    setNotice(`Restored revision from ${new Date(rev.savedAt).toLocaleString()} (current state backed up).`);
  };

  const updateSection = (key: keyof NotebookSectionOverrides, value: string) => {
    applyEdit((prev) => ({
      ...prev,
      sectionOverrides: {
        ...prev.sectionOverrides,
        [key]: value
      }
    }));
  };

  const resetSectionToMaster = (key: keyof NotebookSectionOverrides, label: string) => {
    applyEdit((prev) => {
      const nextOverrides = { ...prev.sectionOverrides };
      delete nextOverrides[key];
      return {
        ...prev,
        sectionOverrides: nextOverrides
      };
    });
    setNotice(`Reset "${label}" to master practical syllabus content (master manual unchanged).`);
  };

  const handleAddObservationRow = () => {
    const emptyVals: Record<string, string> = {};
    master.observationColumns.forEach((c) => {
      emptyVals[c.key] = '';
    });
    const entry: NotebookObservationEntry = {
      id: `obs_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      trialLabel: `Trial ${draft.richObservationRows.length + 1}`,
      values: emptyVals,
      origin: 'student_entered',
      conditions: '',
      recordedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      unitsNote: '',
      rowNotes: ''
    };
    applyEdit((prev) => ({
      ...prev,
      richObservationRows: [...prev.richObservationRows, entry],
      notebookStatus:
        prev.notebookStatus === 'not_started' || prev.notebookStatus === 'draft'
          ? 'in_progress'
          : prev.notebookStatus
    }));
  };

  const handleImportP54Simulations = () => {
    const simProgMap = getAllSimulationProgressSync();
    let working = draft;
    let totalImported = 0;
    for (const sim of linkedSims) {
      const prog = simProgMap[sim.id];
      if (!prog) continue;
      const { nextRecord, importedCount } = importP54SimulationIntoNotebook(working, sim, prog);
      working = nextRecord;
      totalImported += importedCount;
    }
    if (totalImported === 0) {
      setNotice('No new saved P5.4 simulation observations found. Run and save observations in Lab Simulation first.');
      return;
    }
    applyEdit(() => working);
    setNotice(`Imported ${totalImported} simulated observation(s) from P5.4 Simulation Engine (labeled Simulated).`);
  };

  const handleUpdateObsField = (
    rowId: string,
    field: 'trialLabel' | 'conditions' | 'recordedAt' | 'rowNotes',
    value: string
  ) => {
    applyEdit((prev) => ({
      ...prev,
      richObservationRows: prev.richObservationRows.map((r) =>
        r.id === rowId ? { ...r, [field]: value } : r
      )
    }));
  };

  const handleUpdateObsCell = (rowId: string, colKey: string, value: string) => {
    applyEdit((prev) => ({
      ...prev,
      richObservationRows: prev.richObservationRows.map((r) =>
        r.id === rowId ? { ...r, values: { ...r.values, [colKey]: value } } : r
      )
    }));
  };

  const handleDeleteObsRow = (rowId: string) => {
    applyEdit((prev) => ({
      ...prev,
      richObservationRows: prev.richObservationRows.filter((r) => r.id !== rowId)
    }));
  };

  const updateCalcInputs = (nextInputs: Record<string, string>) => {
    const preview = computeAutoCalculationPreview(master.calculatorMode, nextInputs);
    applyEdit((prev) => ({
      ...prev,
      calculationRecord: {
        ...prev.calculationRecord,
        inputs: nextInputs,
        autoCalculatedLabel: preview.label,
        autoCalculatedValue: preview.value,
        autoCalculatedDetail: preview.detail,
        updatedAt: Date.now()
      }
    }));
  };

  const handleToggleProcedureStep = (idx: number) => {
    applyEdit((prev) => {
      const exists = prev.completedSteps.includes(idx);
      const completedSteps = exists
        ? prev.completedSteps.filter((i) => i !== idx)
        : [...prev.completedSteps, idx];
      return {
        ...prev,
        completedSteps,
        notebookStatus:
          prev.notebookStatus === 'not_started' || prev.notebookStatus === 'draft'
            ? 'in_progress'
            : prev.notebookStatus
      };
    });
  };

  const sectionTabs: Array<{ id: typeof activeTab; label: string }> = [
    { id: 'overview', label: 'Record & Aim' },
    { id: 'procedure', label: 'Requirements & Procedure' },
    { id: 'observations', label: `Observations (${draft.richObservationRows.length})` },
    { id: 'calculations', label: 'Calculations' },
    { id: 'result', label: 'Result & Verification' },
    { id: 'notes', label: 'Precautions, Viva & Notes' }
  ];

  return (
    <div className="space-y-5">
      {/* Top Action & Autosave Bar */}
      <div className="no-print bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <button
                type="button"
                onClick={async () => {
                  await flushPendingSave();
                  onBackToDashboard();
                }}
                className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400 hover:underline min-h-[32px]"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>All Notebook Records</span>
              </button>
              <span aria-hidden="true">·</span>
              <span>{draft.semesterLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{draft.subjectCode}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{draft.recordId}</span>
            </div>

            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white leading-snug">
              {master.title}
            </h2>

            <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-600 dark:text-slate-400">
              <span>{draft.subjectTitle}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Clock className="w-3.5 h-3.5" />
                {saveState === 'saving'
                  ? 'Saving locally…'
                  : saveState === 'dirty'
                  ? 'Editing draft (autosave pending)…'
                  : `Autosaved ${lastSavedLabel}`}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                Readiness: {completionEval.satisfiedCriteriaCount}/{completionEval.applicableCriteriaCount} ({completionEval.readinessPct}%)
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleUndo}
              disabled={undoStack.length === 0}
              aria-label="Undo edit"
              className="min-h-[40px] px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>Undo</span>
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={redoStack.length === 0}
              aria-label="Redo edit"
              className="min-h-[40px] px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1"
            >
              <Redo2 className="w-3.5 h-3.5" />
              <span>Redo</span>
            </button>
            <button
              type="button"
              onClick={() =>
                applyEdit((prev) => ({
                  ...prev,
                  bookmarked: !prev.bookmarked
                }))
              }
              className={`min-h-[40px] px-3 py-2 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 ${
                draft.bookmarked
                  ? 'bg-emerald-600 border-emerald-600 text-white'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>{draft.bookmarked ? 'Bookmarked' : 'Bookmark'}</span>
            </button>
            <button
              type="button"
              onClick={() => setHistoryOpen((v) => !v)}
              className="min-h-[40px] px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5"
            >
              <History className="w-3.5 h-3.5" />
              <span>Revisions ({draft.revisions.length})</span>
            </button>
            <button
              type="button"
              onClick={handleManualSnapshotSave}
              className="min-h-[40px] px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Snapshot</span>
            </button>
            <button
              type="button"
              onClick={async () => {
                const flushed = await flushPendingSave();
                onPrintRecord(flushed);
              }}
              className="min-h-[40px] px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / PDF</span>
            </button>
          </div>
        </div>

        {/* Status Selector + Integration Links */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <label className="font-semibold text-slate-700 dark:text-slate-300" htmlFor="nb-status-select">
              Record Status:
            </label>
            <select
              id="nb-status-select"
              value={draft.notebookStatus}
              onChange={(e) => {
                const nextStatus = e.target.value as NotebookRecordStatus;
                applyEdit((prev) => ({
                  ...prev,
                  notebookStatus: nextStatus
                }));
              }}
              className="min-h-[38px] px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-medium"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            {draft.notebookStatus === 'completed' && (
              <span
                className={`text-xs font-medium ${
                  draft.completionBasis === 'academically_verified'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-amber-700 dark:text-amber-300'
                }`}
              >
                {draft.completionBasis === 'academically_verified'
                  ? 'Verified: All applicable record criteria met'
                  : 'Self-reported complete (some checklist criteria still pending)'}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            {onOpenMasterManual && (
              <button
                type="button"
                onClick={async () => {
                  await flushPendingSave();
                  onOpenMasterManual();
                }}
                className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-emerald-500 font-medium inline-flex items-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>View Master Manual (Read-Only)</span>
              </button>
            )}
            {linkedSims.length > 0 && onOpenSimulation && (
              <button
                type="button"
                onClick={async () => {
                  await flushPendingSave();
                  onOpenSimulation(linkedSims[0].id);
                }}
                className="min-h-[36px] px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-medium inline-flex items-center gap-1.5"
              >
                <Beaker className="w-3.5 h-3.5" />
                <span>Open P5.4 Lab Simulation</span>
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                triggerTextDownload(
                  `${draft.subjectCode}_${draft.experimentId}_notebook.csv`,
                  exportNotebookRecordCsv(draft, master),
                  'text/csv;charset=utf-8'
                )
              }
              className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 inline-flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV</span>
            </button>
            <button
              type="button"
              onClick={() =>
                triggerTextDownload(
                  `${draft.subjectCode}_${draft.experimentId}_notebook.json`,
                  exportNotebookRecordJson(draft, master, effective),
                  'application/json;charset=utf-8'
                )
              }
              className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 inline-flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5" />
              <span>JSON</span>
            </button>
          </div>
        </div>

        {notice && (
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-900 dark:text-emerald-200 flex items-center justify-between gap-3">
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice(null)} className="font-semibold underline shrink-0">
              Dismiss
            </button>
          </div>
        )}
      </div>

      {/* Revision History Panel */}
      {historyOpen && (
        <section className="no-print bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Revision History (Last {draft.revisions.length} of 10 Compact Snapshots)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Restoring any earlier snapshot automatically saves your current work as a safety backup first.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setHistoryOpen(false)}
              className="text-xs font-semibold text-slate-600 dark:text-slate-300 underline"
            >
              Close
            </button>
          </div>

          {draft.revisions.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-3">
              No saved snapshots yet. Click <strong>Save Snapshot</strong> after making meaningful edits to record a recoverable milestone.
            </p>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {draft.revisions.map((rev) => (
                <div
                  key={rev.id}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="space-y-0.5">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {rev.summary} · <span className="tabular-nums font-normal text-slate-500">{new Date(rev.savedAt).toLocaleString()}</span>
                    </p>
                    <p className="text-slate-600 dark:text-slate-400">
                      Status: {rev.statusAtRevision.replace('_', ' ')} · Modified: {rev.changedSections.join(', ')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRestoreRevision(rev)}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:border-emerald-500 font-semibold shrink-0"
                  >
                    Restore Version
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Section Navigation Strip */}
      <nav
        aria-label="Digital Notebook Sections"
        className="no-print flex items-center gap-1.5 overflow-x-auto pb-1"
      >
        {sectionTabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-emerald-500/60'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>

      {/* Main Distraction-Free Editing Workspace */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-6">
        {activeTab === 'overview' && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <label className="block space-y-1.5 text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-300">Experiment Date</span>
                <input
                  type="date"
                  value={effective.experimentDate}
                  onChange={(e) => updateSection('experimentDate', e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                />
              </label>

              <div className="md:col-span-2 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
                <p className="font-semibold text-slate-800 dark:text-slate-200">
                  Syllabus Record Identity (Auto-Populated — Master Content Protected)
                </p>
                <p className="text-slate-600 dark:text-slate-400">
                  {draft.semesterLabel} · {draft.subjectCode} ({draft.subjectTitle}) · ID: <span className="font-mono">{draft.experimentId}</span>
                </p>
                <p className="text-slate-500 dark:text-slate-400">
                  Your notebook edits are stored privately in your student record without altering PharmaLab&apos;s master syllabus practical.
                </p>
              </div>
            </div>

            <EditableProseBlock
              label="Aim"
              value={effective.aim}
              isModified={effective.aim !== masterDefaults.aim}
              rows={3}
              onChange={(val) => updateSection('aim', val)}
              onReset={() => resetSectionToMaster('aim', 'Aim')}
            />

            <EditableProseBlock
              label="Scientific Principle & Theory"
              value={effective.principle}
              isModified={effective.principle !== masterDefaults.principle}
              rows={7}
              onChange={(val) => updateSection('principle', val)}
              onReset={() => resetSectionToMaster('principle', 'Scientific Principle & Theory')}
            />
          </div>
        )}

        {activeTab === 'procedure' && (
          <div className="space-y-5">
            <EditableProseBlock
              label="Requirements (Apparatus, Instruments & Reagents)"
              value={effective.requirementsText}
              isModified={effective.requirementsText !== masterDefaults.requirementsText}
              rows={6}
              onChange={(val) => updateSection('requirementsText', val)}
              onReset={() => resetSectionToMaster('requirementsText', 'Requirements')}
            />

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Bench Procedure Checklist ({draft.completedSteps.length}/{master.executionSteps.length} steps completed)
                </h3>
              </div>
              <div className="grid grid-cols-1 gap-2">
                {master.executionSteps.map((step, idx) => {
                  const checked = draft.completedSteps.includes(idx);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleToggleProcedureStep(idx)}
                      className={`w-full text-left p-3 rounded-xl border text-sm transition-colors flex items-start gap-2.5 ${
                        checked
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-slate-900 dark:text-slate-100'
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <span className="font-mono text-xs font-bold pt-0.5 tabular-nums">
                        {checked ? '[✓]' : `[${idx + 1}]`}
                      </span>
                      <span className="leading-relaxed">{step}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <EditableProseBlock
              label="Procedure Record (Student Editable Laboratory Steps)"
              value={effective.procedureText}
              isModified={effective.procedureText !== masterDefaults.procedureText}
              rows={8}
              onChange={(val) => updateSection('procedureText', val)}
              onReset={() => resetSectionToMaster('procedureText', 'Procedure')}
            />
          </div>
        )}

        {activeTab === 'observations' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Laboratory Observation Table
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Supports manual bench readings, units, experimental conditions, timestamps, and P5.4 simulated data import.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {linkedSims.length > 0 && (
                  <button
                    type="button"
                    onClick={handleImportP54Simulations}
                    className="min-h-[40px] px-3.5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Beaker className="w-3.5 h-3.5" />
                    <span>
                      Import P5.4 Simulation Data
                      {availableSimImportCount > 0 ? ` (${availableSimImportCount} new)` : ''}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleAddObservationRow}
                  className="min-h-[40px] px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Observation Row</span>
                </button>
              </div>
            </div>

            {draft.richObservationRows.length === 0 ? (
              <div className="p-6 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-2 text-xs text-slate-500 dark:text-slate-400">
                <p>No observation entries recorded yet.</p>
                <p>
                  Click <strong>Add Observation Row</strong> to record experimental trials, or import saved runs from an interactive P5.4 simulation.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left border-collapse text-xs tabular-nums">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
                      <th className="py-2.5 px-3 font-semibold">Trial / Origin</th>
                      {master.observationColumns.map((col) => (
                        <th key={col.key} className="py-2.5 px-3 font-semibold">
                          {col.label}
                          {col.unit ? ` (${col.unit})` : ''}
                        </th>
                      ))}
                      <th className="py-2.5 px-3 font-semibold">Conditions &amp; Timestamp</th>
                      <th className="py-2.5 px-3 font-semibold">Notes</th>
                      <th className="py-2.5 px-3 text-right">Remove</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {draft.richObservationRows.map((row) => (
                      <tr key={row.id} className="align-top">
                        <td className="p-2.5 space-y-1 min-w-[150px]">
                          <input
                            type="text"
                            value={row.trialLabel}
                            onChange={(e) => handleUpdateObsField(row.id, 'trialLabel', e.target.value)}
                            className="w-full min-h-[36px] px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-medium"
                          />
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {row.origin === 'simulated'
                              ? `Simulated (P5.4${row.sourceSimulationTitle ? ` · ${row.sourceSimulationTitle}` : ''})`
                              : 'Student Bench Entry'}
                          </div>
                        </td>

                        {master.observationColumns.map((col) => (
                          <td key={col.key} className="p-2.5 min-w-[120px]">
                            <input
                              type="text"
                              value={row.values[col.key] || ''}
                              onChange={(e) => handleUpdateObsCell(row.id, col.key, e.target.value)}
                              placeholder={col.unit ? `Value (${col.unit})` : 'Reading'}
                              className="w-full min-h-[36px] px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                            />
                          </td>
                        ))}

                        <td className="p-2.5 space-y-1 min-w-[160px]">
                          <input
                            type="text"
                            value={row.conditions || ''}
                            onChange={(e) => handleUpdateObsField(row.id, 'conditions', e.target.value)}
                            placeholder="Temp / pH / Conc."
                            className="w-full min-h-[34px] px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                          />
                          <input
                            type="text"
                            value={row.recordedAt || ''}
                            onChange={(e) => handleUpdateObsField(row.id, 'recordedAt', e.target.value)}
                            placeholder="YYYY-MM-DD HH:MM"
                            className="w-full min-h-[32px] px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-mono text-[11px]"
                          />
                        </td>

                        <td className="p-2.5 min-w-[150px]">
                          <input
                            type="text"
                            value={row.rowNotes || ''}
                            onChange={(e) => handleUpdateObsField(row.id, 'rowNotes', e.target.value)}
                            placeholder="Endpoint color / note"
                            className="w-full min-h-[36px] px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                          />
                        </td>

                        <td className="p-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteObsRow(row.id)}
                            aria-label={`Remove ${row.trialLabel}`}
                            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Display extra imported P5.4 key-value readings clearly if column keys differ */}
            {draft.richObservationRows.some((r) =>
              Object.keys(r.values).some((k) => !master.observationColumns.some((c) => c.key === k))
            ) && (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
                <p className="font-bold text-slate-800 dark:text-slate-200">
                  Imported P5.4 Simulation Measurements (Preserved Provenance)
                </p>
                <div className="space-y-1.5">
                  {draft.richObservationRows
                    .filter((r) =>
                      Object.keys(r.values).some((k) => !master.observationColumns.some((c) => c.key === k))
                    )
                    .map((r) => (
                      <div key={`sim_extra_${r.id}`} className="text-slate-700 dark:text-slate-300">
                        <strong className="text-teal-700 dark:text-teal-300">{r.trialLabel}</strong>:{' '}
                        {Object.entries(r.values)
                          .map(([k, v]) => `${k} = ${v}`)
                          .join(' · ')}
                        {r.rowNotes ? ` (${r.rowNotes})` : ''}
                      </div>
                    ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'calculations' && (
          <div className="space-y-5">
            {master.equations.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Calculator className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Governing Formulas &amp; Units</span>
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {master.equations.map((eq) => (
                    <div
                      key={eq.id}
                      className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs space-y-1"
                    >
                      <p className="font-bold text-slate-900 dark:text-white">{eq.label}</p>
                      <p className="font-mono text-sm text-emerald-700 dark:text-emerald-400">{eq.formula}</p>
                      <p className="text-slate-600 dark:text-slate-400">
                        {eq.variableDefinitions} · Units: {eq.units}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {master.calculatorMode && master.calculatorMode !== 'none' && (
              <PracticalCalculatorWidget
                mode={master.calculatorMode}
                inputs={draft.calculationRecord.inputs}
                onChangeInputs={updateCalcInputs}
              />
            )}

            {/* Clear Separation: Auto-Calculated vs Student-Entered */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5 text-xs">
                <p className="font-bold text-slate-900 dark:text-white">
                  Auto-Calculated Reference ({draft.calculationRecord.autoCalculatedLabel})
                </p>
                <p className="text-lg font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
                  {draft.calculationRecord.autoCalculatedValue || 'Not computed automatically'}
                </p>
                <p className="text-slate-600 dark:text-slate-400">
                  {draft.calculationRecord.autoCalculatedDetail}
                </p>
                {draft.calculationRecord.verifiedAccuracyPct !== null &&
                  draft.calculationRecord.verifiedAccuracyPct !== undefined && (
                    <p className="text-teal-700 dark:text-teal-300 font-medium pt-1">
                      P5.4 Sim Calculation Accuracy: {draft.calculationRecord.verifiedAccuracyPct}%
                    </p>
                  )}
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
                <p className="font-bold text-slate-900 dark:text-white">
                  Student-Entered Calculation Answer
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <label className="col-span-2 block space-y-1">
                    <span className="text-slate-600 dark:text-slate-400">Final Computed Value</span>
                    <input
                      type="text"
                      value={draft.calculationRecord.studentEnteredResult}
                      onChange={(e) =>
                        applyEdit((prev) => ({
                          ...prev,
                          calculationRecord: {
                            ...prev.calculationRecord,
                            studentEnteredResult: e.target.value,
                            updatedAt: Date.now()
                          }
                        }))
                      }
                      placeholder="e.g. 98.42"
                      className="w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white tabular-nums"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-slate-600 dark:text-slate-400">Unit</span>
                    <input
                      type="text"
                      value={draft.calculationRecord.studentUnit}
                      onChange={(e) =>
                        applyEdit((prev) => ({
                          ...prev,
                          calculationRecord: {
                            ...prev.calculationRecord,
                            studentUnit: e.target.value,
                            updatedAt: Date.now()
                          }
                        }))
                      }
                      placeholder="% w/w"
                      className="w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                    />
                  </label>
                </div>
              </div>
            </div>

            <label className="block space-y-1.5">
              <span className="text-sm font-bold text-slate-900 dark:text-white">
                Intermediate Calculation Working &amp; Handwritten-Style Substitution Notes
              </span>
              <textarea
                rows={6}
                value={draft.calculationRecord.intermediateWork}
                onChange={(e) =>
                  applyEdit((prev) => ({
                    ...prev,
                    calculationRecord: {
                      ...prev.calculationRecord,
                      intermediateWork: e.target.value,
                      updatedAt: Date.now()
                    }
                  }))
                }
                placeholder={'Show step-by-step substitutions, e.g.:\nGiven: V_titrant = 24.5 mL, N_actual = 0.985 N\nActive wt = 24.5 × 0.985 × 0.053 = 1.279 g'}
                className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm font-mono text-slate-900 dark:text-white leading-relaxed"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-sm font-bold text-slate-900 dark:text-white">
                Mistake Corrections &amp; Calculation Error Log
              </span>
              <textarea
                rows={2}
                value={draft.calculationRecord.mistakeCorrectionNote}
                onChange={(e) =>
                  applyEdit((prev) => ({
                    ...prev,
                    calculationRecord: {
                      ...prev.calculationRecord,
                      mistakeCorrectionNote: e.target.value,
                      updatedAt: Date.now()
                    }
                  }))
                }
                placeholder="Note any unit conversion corrections, blank subtraction updates, or parallax fixes..."
                className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
              />
            </label>
          </div>
        )}

        {activeTab === 'result' && (
          <div className="space-y-5">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
              <p className="font-bold text-slate-900 dark:text-white">
                Standard Result Template &amp; Compendial Acceptance Range
              </p>
              <p className="text-slate-700 dark:text-slate-300">{master.resultFormatTemplate}</p>
              <p className="font-semibold text-emerald-700 dark:text-emerald-400">
                Reference Range: {master.expectedReferenceRange}
              </p>
            </div>

            <label className="block space-y-1.5">
              <span className="text-sm font-bold text-slate-900 dark:text-white">
                Student Final Practical Result
              </span>
              <textarea
                rows={3}
                value={draft.studentResultText}
                onChange={(e) =>
                  applyEdit((prev) => ({
                    ...prev,
                    studentResultText: e.target.value
                  }))
                }
                placeholder="Write your concluding practical result with exact units and comparison to IP/BP/USP standards..."
                className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white leading-relaxed"
              />
            </label>

            <EditableProseBlock
              label="Scientific Interpretation"
              value={effective.interpretation}
              isModified={effective.interpretation !== masterDefaults.interpretation}
              rows={4}
              onChange={(val) => updateSection('interpretation', val)}
              onReset={() => resetSectionToMaster('interpretation', 'Scientific Interpretation')}
            />

            {/* Academic Completion Checklist */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Practical Record Completion Criteria ({completionEval.satisfiedCriteriaCount}/{completionEval.applicableCriteriaCount})
                </h3>
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {completionEval.academicallyReady
                    ? 'Ready for Academic Completion'
                    : 'Incomplete for Academic Verification'}
                </span>
              </div>
              <ul className="space-y-1.5 text-xs">
                {completionEval.checklist
                  .filter((c) => c.applicable)
                  .map((c) => (
                    <li
                      key={c.id}
                      className={`flex items-center gap-2 ${
                        c.met
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {c.met ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                      ) : (
                        <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
                      )}
                      <span>{c.label}</span>
                    </li>
                  ))}
              </ul>
            </div>
          </div>
        )}

        {activeTab === 'notes' && (
          <div className="space-y-5">
            <EditableProseBlock
              label="Precautions & Laboratory Safety"
              value={effective.precautionsText}
              isModified={effective.precautionsText !== masterDefaults.precautionsText}
              rows={5}
              onChange={(val) => updateSection('precautionsText', val)}
              onReset={() => resetSectionToMaster('precautionsText', 'Precautions')}
            />

            <EditableProseBlock
              label="Viva Voce Preparation Notes"
              value={effective.vivaPrepNotes}
              isModified={effective.vivaPrepNotes !== masterDefaults.vivaPrepNotes}
              rows={6}
              onChange={(val) => updateSection('vivaPrepNotes', val)}
              onReset={() => resetSectionToMaster('vivaPrepNotes', 'Viva Preparation Notes')}
            />

            <EditableProseBlock
              label="References & Pharmacopoeial Citations"
              value={effective.referencesText}
              isModified={effective.referencesText !== masterDefaults.referencesText}
              rows={4}
              onChange={(val) => updateSection('referencesText', val)}
              onReset={() => resetSectionToMaster('referencesText', 'References')}
            />

            <EditableProseBlock
              label="Personal Laboratory Reflections & Study Notes"
              value={effective.personalNotes}
              isModified={Boolean(effective.personalNotes.trim())}
              rows={5}
              onChange={(val) => updateSection('personalNotes', val)}
              onReset={() => resetSectionToMaster('personalNotes', 'Personal Notes')}
            />
          </div>
        )}
      </section>
    </div>
  );
}

function EditableProseBlock({
  label,
  value,
  isModified,
  rows,
  onChange,
  onReset
}: {
  label: string;
  value: string;
  isModified: boolean;
  rows: number;
  onChange: (next: string) => void;
  onReset: () => void;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm">
          <span className="font-bold text-slate-900 dark:text-white">{label}</span>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            · {isModified ? 'Edited in student record' : 'Master syllabus default'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onChange(appendMarkdownSnippet(value, '### Subheading'))}
            className="min-h-[32px] px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:border-emerald-500"
          >
            + Heading
          </button>
          <button
            type="button"
            onClick={() => onChange(appendMarkdownSnippet(value, '- List item'))}
            className="min-h-[32px] px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:border-emerald-500 inline-flex items-center gap-1"
          >
            <List className="w-3 h-3" />
            <span>+ List</span>
          </button>
          <button
            type="button"
            onClick={() =>
              onChange(
                appendMarkdownSnippet(
                  value,
                  '| Parameter | Reading | Unit |\n| --- | --- | --- |\n| Sample |  |  |'
                )
              )
            }
            className="min-h-[32px] px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:border-emerald-500 inline-flex items-center gap-1"
          >
            <Table className="w-3 h-3" />
            <span>+ Table</span>
          </button>
          {isModified && (
            <button
              type="button"
              onClick={onReset}
              className="min-h-[32px] px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:text-rose-600 inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      <textarea
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-[15px] text-slate-900 dark:text-slate-100 leading-relaxed focus:outline-none focus:border-emerald-500"
      />
    </div>
  );
}
