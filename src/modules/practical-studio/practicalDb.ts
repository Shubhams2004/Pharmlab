import { PRACTICAL_CATALOG_ENTRIES } from '../coverage-analyzer/practicalCatalog';
import { computePracticalQualityReport } from './practicalReconstructionEngine';
import {
  PracticalAuditLinkSummary,
  PracticalSectionKey,
  StandardizedPracticalRecord,
  StudentPracticalNotebook
} from './types';

const DB_NAME = 'pharmlab_practical_studio_v1';
const DB_VERSION = 1;
const STORE_RECORDS = 'practical_records';
const STORE_NOTEBOOKS = 'student_notebooks';

const LS_RECORDS_KEY = 'pharmlab_practical_records_v1';
const LS_NOTEBOOKS_KEY = 'pharmlab_practical_student_v1';

let dbPromise: Promise<IDBDatabase> | null = null;

function openPracticalDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_RECORDS)) {
        const s = db.createObjectStore(STORE_RECORDS, { keyPath: 'experimentId' });
        s.createIndex('bySubjectCode', 'subjectCode', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_NOTEBOOKS)) {
        db.createObjectStore(STORE_NOTEBOOKS, { keyPath: 'experimentId' });
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      resolve(db);
    };
    req.onerror = () => {
      dbPromise = null;
      reject(req.error || new Error('Failed to open Practical Studio database'));
    };
  });
  return dbPromise;
}

function safeReadLsMap<T>(key: string): Record<string, T> {
  if (typeof window === 'undefined' || !window.localStorage) return {};
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, T>) : {};
  } catch {
    return {};
  }
}

function safeWriteLsMap<T>(key: string, map: Record<string, T>): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(map));
  } catch {
    // ignore storage quota errors; IndexedDB remains primary backup
  }
}

export function getAllPracticalRecordsSync(): Record<string, StandardizedPracticalRecord> {
  return safeReadLsMap<StandardizedPracticalRecord>(LS_RECORDS_KEY);
}

export function getAllStudentNotebooksSync(): Record<string, StudentPracticalNotebook> {
  return safeReadLsMap<StudentPracticalNotebook>(LS_NOTEBOOKS_KEY);
}

export function resolvePracticalAuditLookupKey(
  catalogEntryId: string,
  existingExperimentId?: string | null,
  preservedIds: string[] = []
): string {
  const savedMap = getAllPracticalRecordsSync();
  const candidates = [existingExperimentId, catalogEntryId, ...preservedIds].filter(Boolean) as string[];
  for (const key of candidates) {
    if (savedMap[key]) return key;
  }
  return existingExperimentId || catalogEntryId;
}

export function getPracticalAuditSummaryMapSync(): Record<string, PracticalAuditLinkSummary> {
  const records = getAllPracticalRecordsSync();
  const notebooks = getAllStudentNotebooksSync();
  const summary: Record<string, PracticalAuditLinkSummary> = {};

  for (const entry of PRACTICAL_CATALOG_ENTRIES) {
    const key = resolvePracticalAuditLookupKey(
      entry.id,
      entry.existingExperimentId,
      entry.preservedIds
    );
    const rec = records[key];
    const nb = notebooks[key];
    if (!rec && !nb) continue;

    if (rec) {
      const completeness = computePracticalQualityReport(rec);
      summary[entry.id] = {
        experimentId: rec.experimentId,
        workflowStage: rec.workflowStage,
        completeness,
        hasStudentNotebook: Boolean(
          nb &&
            (nb.observationRows.length > 0 ||
              nb.studentNotes.trim().length > 0 ||
              nb.completedSteps.length > 0 ||
              nb.completionStatus !== 'not_started')
        ),
        hasUploadedPdfLinks: rec.uploadedPdfLinks.length > 0
      };
    }
  }
  return summary;
}

export async function getAllPracticalRecords(): Promise<Record<string, StandardizedPracticalRecord>> {
  const cached = safeReadLsMap<StandardizedPracticalRecord>(LS_RECORDS_KEY);
  try {
    const db = await openPracticalDb();
    const tx = db.transaction(STORE_RECORDS, 'readonly');
    const list = await new Promise<StandardizedPracticalRecord[]>((resolve, reject) => {
      const req = tx.objectStore(STORE_RECORDS).getAll();
      req.onsuccess = () => resolve((req.result || []) as StandardizedPracticalRecord[]);
      req.onerror = () => reject(req.error);
    });
    const merged: Record<string, StandardizedPracticalRecord> = { ...cached };
    for (const r of list) {
      const existing = merged[r.experimentId];
      if (!existing || (r.updatedAt || 0) >= (existing.updatedAt || 0)) {
        merged[r.experimentId] = r;
      }
    }
    safeWriteLsMap(LS_RECORDS_KEY, merged);
    return merged;
  } catch {
    return cached;
  }
}

export async function savePracticalRecord(
  record: StandardizedPracticalRecord
): Promise<StandardizedPracticalRecord> {
  const stamped: StandardizedPracticalRecord = {
    ...record,
    updatedAt: Date.now()
  };
  const map = safeReadLsMap<StandardizedPracticalRecord>(LS_RECORDS_KEY);
  map[stamped.experimentId] = stamped;
  safeWriteLsMap(LS_RECORDS_KEY, map);

  try {
    const db = await openPracticalDb();
    const tx = db.transaction(STORE_RECORDS, 'readwrite');
    tx.objectStore(STORE_RECORDS).put(stamped);
  } catch {
    // localStorage cache succeeded
  }
  return stamped;
}

export async function saveMultiplePracticalRecords(
  records: StandardizedPracticalRecord[]
): Promise<void> {
  const map = safeReadLsMap<StandardizedPracticalRecord>(LS_RECORDS_KEY);
  const now = Date.now();
  const stampedList = records.map((r) => {
    const next = { ...r, updatedAt: r.updatedAt || now };
    map[next.experimentId] = next;
    return next;
  });
  safeWriteLsMap(LS_RECORDS_KEY, map);

  try {
    const db = await openPracticalDb();
    const tx = db.transaction(STORE_RECORDS, 'readwrite');
    const store = tx.objectStore(STORE_RECORDS);
    stampedList.forEach((r) => store.put(r));
  } catch {
    // localStorage cache succeeded
  }
}

export function createEmptyNotebook(experimentId: string): StudentPracticalNotebook {
  return {
    experimentId,
    lastVisitedSection: 'overview',
    visitedSections: ['overview'],
    completedSteps: [],
    observationRows: [],
    calculationInputs: {},
    studentResultText: '',
    studentNotes: '',
    mcqAnswers: {},
    bookmarked: false,
    completionStatus: 'not_started',
    updatedAt: Date.now()
  };
}

export async function getAllStudentNotebooks(): Promise<Record<string, StudentPracticalNotebook>> {
  const cached = safeReadLsMap<StudentPracticalNotebook>(LS_NOTEBOOKS_KEY);
  try {
    const db = await openPracticalDb();
    const tx = db.transaction(STORE_NOTEBOOKS, 'readonly');
    const list = await new Promise<StudentPracticalNotebook[]>((resolve, reject) => {
      const req = tx.objectStore(STORE_NOTEBOOKS).getAll();
      req.onsuccess = () => resolve((req.result || []) as StudentPracticalNotebook[]);
      req.onerror = () => reject(req.error);
    });
    const merged: Record<string, StudentPracticalNotebook> = { ...cached };
    for (const nb of list) {
      const existing = merged[nb.experimentId];
      if (!existing || (nb.updatedAt || 0) >= (existing.updatedAt || 0)) {
        merged[nb.experimentId] = nb;
      }
    }
    safeWriteLsMap(LS_NOTEBOOKS_KEY, merged);
    return merged;
  } catch {
    return cached;
  }
}

export async function saveStudentNotebook(
  notebook: StudentPracticalNotebook
): Promise<StudentPracticalNotebook> {
  const stamped: StudentPracticalNotebook = {
    ...notebook,
    updatedAt: Date.now()
  };
  const map = safeReadLsMap<StudentPracticalNotebook>(LS_NOTEBOOKS_KEY);
  map[stamped.experimentId] = stamped;
  safeWriteLsMap(LS_NOTEBOOKS_KEY, map);

  try {
    const db = await openPracticalDb();
    const tx = db.transaction(STORE_NOTEBOOKS, 'readwrite');
    tx.objectStore(STORE_NOTEBOOKS).put(stamped);
  } catch {
    // localStorage cache succeeded
  }
  return stamped;
}

export function touchLastVisitedSection(
  notebook: StudentPracticalNotebook,
  section: PracticalSectionKey
): StudentPracticalNotebook {
  const visited = notebook.visitedSections.includes(section)
    ? notebook.visitedSections
    : [...notebook.visitedSections, section];
  return {
    ...notebook,
    lastVisitedSection: section,
    visitedSections: visited,
    completionStatus:
      notebook.completionStatus === 'not_started' ? 'in_progress' : notebook.completionStatus,
    updatedAt: Date.now()
  };
}
