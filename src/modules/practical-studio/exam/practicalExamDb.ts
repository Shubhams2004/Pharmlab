import { recordRecentActivity } from '../../../utils/studyWorkspace';
import {
  ExamAttemptRecord,
  PracticalExamCategory,
  PracticalExamComponent,
  PracticalExamPersistedState,
  QuestionAttemptOutcome,
  QuestionPerformanceStat
} from './practicalExamTypes';

const DB_NAME = 'pharmlab_practical_exam_v1';
const DB_VERSION = 1;
const STORE_STATE = 'exam_state';
const RECORD_KEY = 'student_practical_exam_state';
const LS_EXAM_KEY = 'pharmlab_practical_exam_state_v1';
const MAX_ATTEMPTS_HISTORY = 40;

let dbPromise: Promise<IDBDatabase> | null = null;

function createEmptyState(): PracticalExamPersistedState {
  return {
    questionStats: {},
    attempts: [],
    updatedAt: Date.now(),
    schemaVersion: 1
  };
}

function openExamDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_STATE)) {
        db.createObjectStore(STORE_STATE);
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
      reject(req.error || new Error('Failed to open Practical Exam database'));
    };
  });
  return dbPromise;
}

function safeReadLs(): PracticalExamPersistedState {
  if (typeof window === 'undefined' || !window.localStorage) return createEmptyState();
  try {
    const raw = window.localStorage.getItem(LS_EXAM_KEY);
    if (!raw) return createEmptyState();
    const parsed = JSON.parse(raw) as Partial<PracticalExamPersistedState>;
    return {
      questionStats: parsed?.questionStats && typeof parsed.questionStats === 'object' ? parsed.questionStats : {},
      attempts: Array.isArray(parsed?.attempts) ? parsed.attempts : [],
      updatedAt: typeof parsed?.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
      schemaVersion: 1
    };
  } catch {
    return createEmptyState();
  }
}

function safeWriteLs(state: PracticalExamPersistedState): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(LS_EXAM_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors; IndexedDB stays primary
  }
}

export function getPracticalExamStateSync(): PracticalExamPersistedState {
  return safeReadLs();
}

export async function loadPracticalExamState(): Promise<PracticalExamPersistedState> {
  const cached = safeReadLs();
  try {
    const db = await openExamDb();
    const tx = db.transaction(STORE_STATE, 'readonly');
    const idbState = await new Promise<PracticalExamPersistedState | undefined>((resolve, reject) => {
      const req = tx.objectStore(STORE_STATE).get(RECORD_KEY);
      req.onsuccess = () => resolve(req.result as PracticalExamPersistedState | undefined);
      req.onerror = () => reject(req.error);
    });
    if (idbState && (idbState.updatedAt || 0) >= (cached.updatedAt || 0)) {
      safeWriteLs(idbState);
      return idbState;
    }
    return cached;
  } catch {
    return cached;
  }
}

export async function savePracticalExamState(
  state: PracticalExamPersistedState
): Promise<PracticalExamPersistedState> {
  const next: PracticalExamPersistedState = {
    ...state,
    attempts: state.attempts.slice(0, MAX_ATTEMPTS_HISTORY),
    updatedAt: Date.now(),
    schemaVersion: 1
  };
  safeWriteLs(next);

  try {
    const db = await openExamDb();
    const tx = db.transaction(STORE_STATE, 'readwrite');
    tx.objectStore(STORE_STATE).put(next, RECORD_KEY);
  } catch {
    // localStorage cache succeeded
  }
  return next;
}

export async function recordQuestionOutcome(
  currentState: PracticalExamPersistedState,
  input: {
    questionId: string;
    catalogEntryId: string;
    subjectCode: string;
    category: PracticalExamCategory;
    component: PracticalExamComponent;
    outcome: QuestionAttemptOutcome;
    userAnswer?: string;
    flaggedDifficult?: boolean;
  }
): Promise<PracticalExamPersistedState> {
  const prev = currentState.questionStats[input.questionId];
  const updatedStat: QuestionPerformanceStat = {
    questionId: input.questionId,
    catalogEntryId: input.catalogEntryId,
    subjectCode: input.subjectCode,
    category: input.category,
    component: input.component,
    attempts: (prev?.attempts || 0) + (input.outcome === 'skipped' ? 0 : 1),
    correctCount: (prev?.correctCount || 0) + (input.outcome === 'correct' ? 1 : 0),
    incorrectCount: (prev?.incorrectCount || 0) + (input.outcome === 'incorrect' ? 1 : 0),
    skippedCount: (prev?.skippedCount || 0) + (input.outcome === 'skipped' ? 1 : 0),
    flaggedDifficult:
      input.flaggedDifficult !== undefined
        ? input.flaggedDifficult
        : prev?.flaggedDifficult || false,
    lastOutcome: input.outcome,
    lastAttemptAt: Date.now(),
    lastUserAnswer: input.userAnswer !== undefined ? input.userAnswer : prev?.lastUserAnswer
  };

  return savePracticalExamState({
    ...currentState,
    questionStats: {
      ...currentState.questionStats,
      [input.questionId]: updatedStat
    }
  });
}

export async function toggleQuestionDifficultFlag(
  currentState: PracticalExamPersistedState,
  input: {
    questionId: string;
    catalogEntryId: string;
    subjectCode: string;
    category: PracticalExamCategory;
    component: PracticalExamComponent;
  }
): Promise<PracticalExamPersistedState> {
  const prev = currentState.questionStats[input.questionId];
  const nextStat: QuestionPerformanceStat = {
    questionId: input.questionId,
    catalogEntryId: input.catalogEntryId,
    subjectCode: input.subjectCode,
    category: input.category,
    component: input.component,
    attempts: prev?.attempts || 0,
    correctCount: prev?.correctCount || 0,
    incorrectCount: prev?.incorrectCount || 0,
    skippedCount: prev?.skippedCount || 0,
    flaggedDifficult: !(prev?.flaggedDifficult || false),
    lastOutcome: prev?.lastOutcome || 'skipped',
    lastAttemptAt: Date.now(),
    lastUserAnswer: prev?.lastUserAnswer
  };

  return savePracticalExamState({
    ...currentState,
    questionStats: {
      ...currentState.questionStats,
      [input.questionId]: nextStat
    }
  });
}

export async function saveExamAttempt(
  currentState: PracticalExamPersistedState,
  attempt: ExamAttemptRecord,
  questionMetaMap: Record<
    string,
    {
      catalogEntryId: string;
      subjectCode: string;
      category: PracticalExamCategory;
      component: PracticalExamComponent;
    }
  >
): Promise<PracticalExamPersistedState> {
  const nextStats = { ...currentState.questionStats };
  for (const sub of attempt.submissions) {
    const meta = questionMetaMap[sub.questionId];
    if (!meta) continue;
    const prev = nextStats[sub.questionId];
    nextStats[sub.questionId] = {
      questionId: sub.questionId,
      catalogEntryId: meta.catalogEntryId,
      subjectCode: meta.subjectCode,
      category: meta.category,
      component: meta.component,
      attempts: (prev?.attempts || 0) + (sub.outcome === 'skipped' ? 0 : 1),
      correctCount: (prev?.correctCount || 0) + (sub.outcome === 'correct' ? 1 : 0),
      incorrectCount: (prev?.incorrectCount || 0) + (sub.outcome === 'incorrect' ? 1 : 0),
      skippedCount: (prev?.skippedCount || 0) + (sub.outcome === 'skipped' ? 1 : 0),
      flaggedDifficult: prev?.flaggedDifficult || false,
      lastOutcome: sub.outcome,
      lastAttemptAt: attempt.submittedAt,
      lastUserAnswer: sub.userAnswerSummary
    };
  }

  const nextState = await savePracticalExamState({
    ...currentState,
    questionStats: nextStats,
    attempts: [attempt, ...currentState.attempts].slice(0, MAX_ATTEMPTS_HISTORY)
  });

  if (typeof window !== 'undefined') {
    try {
      recordRecentActivity({
        key: `practical_exam:${attempt.mode}:${attempt.subjectCode}`,
        kind: 'experiment',
        title: attempt.title,
        subtitle: `P5.6 ${attempt.mode.toUpperCase()} · ${attempt.scorePct}% (${attempt.correctCount}/${attempt.totalQuestions})`,
        moduleId: 'practical_studio',
        tab: attempt.subjectCode === 'all' ? null : attempt.subjectCode,
        subjectCode: attempt.subjectCode === 'all' ? null : attempt.subjectCode
      });
    } catch {
      // ignore outside browser
    }
  }

  return nextState;
}

export async function resetPracticalExamState(): Promise<PracticalExamPersistedState> {
  const empty = createEmptyState();
  return savePracticalExamState(empty);
}
