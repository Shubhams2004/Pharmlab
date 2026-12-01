import { recordRecentActivity } from '../../../utils/studyWorkspace';
import { PRACTICAL_CATALOG_ENTRIES } from '../../coverage-analyzer/practicalCatalog';
import {
  createEmptyNotebook,
  getAllStudentNotebooksSync,
  saveStudentNotebook
} from '../practicalDb';
import {
  PracticalSimulationProgressRecord,
  PracticalSimulationSpec,
  SimulationLearningMode,
  SimulationSavedObservationRecord
} from './practicalSimulationTypes';

const LS_SIM_PROGRESS_KEY = 'pharmlab_practical_simulations_v1';

// In-memory fallback when running outside a browser (e.g., SSR/Node test harness)
const memoryFallbackStore: Record<string, PracticalSimulationProgressRecord> = {};

function hasLocalStorage(): boolean {
  try {
    return typeof window !== 'undefined' && Boolean(window.localStorage);
  } catch {
    return false;
  }
}

export function createEmptySimulationProgress(
  simulationId: string,
  catalogEntryId: string
): PracticalSimulationProgressRecord {
  return {
    simulationId,
    catalogEntryId,
    attempts: 0,
    completedStages: [],
    completedStepIds: [],
    modeCompleted: {},
    bestCalculationAccuracyPct: null,
    lastCalculationErrorPct: null,
    assessmentAttempts: 0,
    assessmentScorePct: null,
    assessmentPassed: false,
    improvementAreas: [],
    savedObservations: [],
    updatedAt: Date.now()
  };
}

export function getAllSimulationProgressSync(): Record<string, PracticalSimulationProgressRecord> {
  if (!hasLocalStorage()) {
    return { ...memoryFallbackStore };
  }
  try {
    const raw = window.localStorage.getItem(LS_SIM_PROGRESS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object'
      ? (parsed as Record<string, PracticalSimulationProgressRecord>)
      : {};
  } catch {
    return {};
  }
}

export function getSimulationProgressSync(
  simulationId: string,
  catalogEntryId = ''
): PracticalSimulationProgressRecord {
  const all = getAllSimulationProgressSync();
  return all[simulationId] || createEmptySimulationProgress(simulationId, catalogEntryId);
}

export function saveSimulationProgressSync(
  record: PracticalSimulationProgressRecord
): PracticalSimulationProgressRecord {
  const stamped: PracticalSimulationProgressRecord = {
    ...record,
    updatedAt: Date.now()
  };
  if (!hasLocalStorage()) {
    memoryFallbackStore[stamped.simulationId] = stamped;
    return stamped;
  }
  try {
    const all = getAllSimulationProgressSync();
    all[stamped.simulationId] = stamped;
    window.localStorage.setItem(LS_SIM_PROGRESS_KEY, JSON.stringify(all));
  } catch {
    memoryFallbackStore[stamped.simulationId] = stamped;
  }
  return stamped;
}

export function resetSimulationProgressSync(
  simulationId: string,
  catalogEntryId: string
): PracticalSimulationProgressRecord {
  // Intentionally resets ONLY the simulation run/stage progress, NEVER touching the student's Practical Studio notebook
  const existing = getSimulationProgressSync(simulationId, catalogEntryId);
  const reset = createEmptySimulationProgress(simulationId, catalogEntryId);
  reset.attempts = existing.attempts; // preserve attempt count audit while resetting stage/step state
  return saveSimulationProgressSync(reset);
}

export function clearSimulationMemoryFallback(): void {
  for (const key of Object.keys(memoryFallbackStore)) {
    delete memoryFallbackStore[key];
  }
}

export function recordSimulationActivity(
  spec: PracticalSimulationSpec,
  mode: SimulationLearningMode
): void {
  if (!hasLocalStorage()) return;
  try {
    recordRecentActivity({
      key: `practical_sim:${spec.id}`,
      kind: 'experiment',
      title: spec.shortTitle,
      subtitle: `${spec.subjectCode} · P5.4 Simulation (${mode})`,
      moduleId: 'practical_studio',
      tab: spec.id,
      subjectCode: spec.subjectCode
    });
  } catch {
    // non-fatal outside browser
  }
}

export async function syncSimulationObservationToNotebook(
  spec: PracticalSimulationSpec,
  obsRecord: SimulationSavedObservationRecord,
  calcSummaryText?: string
): Promise<{ ok: boolean; experimentKey: string; totalRows: number }> {
  const allNotebooks = getAllStudentNotebooksSync();
  const catalogEntry = PRACTICAL_CATALOG_ENTRIES.find((e) => e.id === spec.catalogEntryId);
  const candidateKeys = [
    catalogEntry?.existingExperimentId,
    spec.catalogEntryId,
    ...(catalogEntry?.preservedIds || [])
  ].filter(Boolean) as string[];
  const key =
    candidateKeys.find((k) => Boolean(allNotebooks[k])) ||
    catalogEntry?.existingExperimentId ||
    spec.catalogEntryId;
  const existing = allNotebooks[key] || createEmptyNotebook(key);

  const rowValues: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(obsRecord.values)) {
    rowValues[k] = v;
  }
  rowValues._origin = obsRecord.origin;
  rowValues._simulation = spec.shortTitle;

  const newRow = {
    id: `sim_sync_${obsRecord.id}`,
    trialLabel: `[Sim · ${obsRecord.origin}] ${spec.shortTitle} (${new Date(obsRecord.timestamp).toLocaleTimeString()})`,
    values: rowValues
  };

  const nextRows = existing.observationRows.some((r) => r.id === newRow.id)
    ? existing.observationRows
    : [...existing.observationRows, newRow];

  const noteAddition = calcSummaryText
    ? `\n[P5.4 Simulation Sync — ${new Date(obsRecord.timestamp).toLocaleDateString()}]: ${calcSummaryText}`
    : '';
  const nextNotes = existing.studentNotes.includes(calcSummaryText || '__NONE__')
    ? existing.studentNotes
    : `${existing.studentNotes}${noteAddition}`.trim();

  // Preserve P5.5 v2 rich fields if present on the stored record
  const v2 = existing as unknown as Record<string, unknown>;
  const existingRich = Array.isArray(v2.richObservationRows)
    ? (v2.richObservationRows as Array<Record<string, unknown>>)
    : null;
  const richEntry = {
    id: newRow.id,
    trialLabel: `[Simulated · P5.4] ${spec.shortTitle}`,
    values: Object.fromEntries(
      Object.entries(obsRecord.values).map(([k, v]) => [k, String(v ?? '')])
    ),
    origin: 'simulated',
    sourceSimulationId: spec.id,
    sourceSimulationTitle: spec.shortTitle,
    conditions: Object.entries(obsRecord.conditions || {})
      .map(([k, v]) => `${k}=${v}`)
      .join(', '),
    recordedAt: new Date(obsRecord.timestamp).toISOString().slice(0, 16).replace('T', ' '),
    rowNotes: calcSummaryText || ''
  };
  const nextRich = existingRich
    ? existingRich.some((r) => r.id === richEntry.id)
      ? existingRich
      : [...existingRich, richEntry]
    : undefined;

  const existingOverrides =
    v2.sectionOverrides && typeof v2.sectionOverrides === 'object'
      ? (v2.sectionOverrides as Record<string, unknown>)
      : null;

  await saveStudentNotebook({
    ...existing,
    ...(nextRich ? { richObservationRows: nextRich } : {}),
    ...(existingOverrides
      ? {
          sectionOverrides: {
            ...existingOverrides,
            personalNotes: nextNotes
          }
        }
      : {}),
    observationRows: nextRows,
    studentNotes: nextNotes,
    completionStatus:
      existing.completionStatus === 'not_started' ? 'in_progress' : existing.completionStatus
  } as typeof existing);

  return {
    ok: true,
    experimentKey: key,
    totalRows: nextRows.length
  };
}
