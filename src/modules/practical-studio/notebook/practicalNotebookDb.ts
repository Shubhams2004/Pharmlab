import { recordRecentActivity } from '../../../utils/studyWorkspace';
import {
  getAllPracticalRecordsSync,
  getAllStudentNotebooks,
  getAllStudentNotebooksSync,
  resolvePracticalAuditLookupKey,
  saveStudentNotebook
} from '../practicalDb';
import { buildStandardizedPracticalFromAuditEntry } from '../practicalReconstructionEngine';
import { PRACTICAL_CATALOG_ENTRIES } from '../../coverage-analyzer/practicalCatalog';
import {
  DigitalPracticalNotebookRecord,
  NotebookStorageStats
} from './practicalNotebookTypes';
import {
  hydrateDigitalPracticalNotebook,
  MAX_NOTEBOOK_REVISIONS,
  richEntriesToLegacyRows
} from './practicalNotebookEngine';

const LS_NOTEBOOKS_KEY = 'pharmlab_practical_student_v1';

/**
 * Resolves and migrates legacy P5.2 StudentPracticalNotebook records on read without
 * discarding any existing student notes, observations, calculation inputs, or bookmarks.
 */
export async function loadDigitalNotebookRecord(
  catalogEntryId: string
): Promise<DigitalPracticalNotebookRecord | null> {
  const entry = PRACTICAL_CATALOG_ENTRIES.find((e) => e.id === catalogEntryId);
  if (!entry) return null;

  const masterMap = getAllPracticalRecordsSync();
  const lookupKey = resolvePracticalAuditLookupKey(
    entry.id,
    entry.existingExperimentId,
    entry.preservedIds
  );
  const savedMaster = masterMap[lookupKey] || null;
  const master = buildStandardizedPracticalFromAuditEntry(entry, savedMaster);

  const all = await getAllStudentNotebooks();
  const candidates = [
    master.experimentId,
    lookupKey,
    entry.id,
    entry.existingExperimentId,
    ...entry.preservedIds
  ].filter(Boolean) as string[];

  let matched = null;
  for (const k of candidates) {
    if (all[k]) {
      matched = all[k];
      break;
    }
  }

  return hydrateDigitalPracticalNotebook(entry, master, matched);
}

/**
 * Saves a P5.5 DigitalPracticalNotebookRecord directly into the unified student notebook
 * IndexedDB + localStorage architecture so P5.1 Audit, P5.2 Studio, and P5.4 Sync stay in sync.
 */
export async function saveDigitalNotebookRecord(
  record: DigitalPracticalNotebookRecord,
  options?: { recordActivity?: boolean }
): Promise<DigitalPracticalNotebookRecord> {
  const now = Date.now();
  const normalized: DigitalPracticalNotebookRecord = {
    ...record,
    observationRows: richEntriesToLegacyRows(record.richObservationRows),
    calculationInputs: { ...record.calculationRecord.inputs },
    studentNotes:
      record.sectionOverrides.personalNotes !== undefined
        ? record.sectionOverrides.personalNotes
        : record.studentNotes,
    completionStatus:
      record.notebookStatus === 'completed'
        ? 'completed'
        : record.notebookStatus === 'not_started'
        ? 'not_started'
        : 'in_progress',
    revisions: record.revisions.slice(0, MAX_NOTEBOOK_REVISIONS),
    lastSavedAt: now,
    updatedAt: now,
    schemaVersion: 2
  };

  await saveStudentNotebook(normalized);

  if (options?.recordActivity && typeof window !== 'undefined') {
    try {
      recordRecentActivity({
        key: `practical_notebook:${normalized.catalogEntryId}`,
        kind: 'experiment',
        title: normalized.experimentTitle,
        subtitle: `${normalized.subjectCode} · Practical Notebook (${normalized.notebookStatus.replace('_', ' ')})`,
        moduleId: 'practical_studio',
        tab: normalized.catalogEntryId,
        subjectCode: normalized.subjectCode
      });
    } catch {
      // ignore if outside browser context
    }
  }

  return normalized;
}

export function getNotebookStorageStats(): NotebookStorageStats {
  const localStorageAvailable =
    typeof window !== 'undefined' && Boolean(window.localStorage);
  const indexedDbAvailable = typeof indexedDB !== 'undefined';
  const map = getAllStudentNotebooksSync();
  let bytes = 0;
  if (localStorageAvailable) {
    try {
      const raw = window.localStorage.getItem(LS_NOTEBOOKS_KEY) || '';
      bytes = raw.length * 2; // UTF-16 char estimate
    } catch {
      bytes = 0;
    }
  }
  return {
    recordCount: Object.keys(map).length,
    estimatedLocalStorageBytes: bytes,
    indexedDbAvailable,
    localStorageAvailable,
    maxRevisionsPerRecord: MAX_NOTEBOOK_REVISIONS
  };
}
