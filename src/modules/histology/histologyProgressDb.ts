import {
  DigestiveHistologySpecimen,
  HistologyIncorrectReviewItem,
  HistologyProgressState,
  HistologySpottingRecord
} from './types';

const STORAGE_KEY = 'pharmlab_histology_progress_v1';

const DEFAULT_PROGRESS: HistologyProgressState = {
  studiedSpecimenIds: [],
  spottingBySpecimen: {},
  notesBySpecimen: {},
  favoriteSpecimenIds: [],
  recentlyViewedIds: [],
  incorrectReviewQueue: []
};

export function loadHistologyProgress(): HistologyProgressState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS };
    const parsed = JSON.parse(raw);
    return {
      studiedSpecimenIds: Array.isArray(parsed?.studiedSpecimenIds)
        ? parsed.studiedSpecimenIds.filter((v: unknown): v is string => typeof v === 'string')
        : [],
      spottingBySpecimen:
        parsed?.spottingBySpecimen && typeof parsed.spottingBySpecimen === 'object'
          ? (parsed.spottingBySpecimen as Record<string, HistologySpottingRecord>)
          : {},
      notesBySpecimen:
        parsed?.notesBySpecimen && typeof parsed.notesBySpecimen === 'object'
          ? (parsed.notesBySpecimen as Record<string, string>)
          : {},
      favoriteSpecimenIds: Array.isArray(parsed?.favoriteSpecimenIds)
        ? parsed.favoriteSpecimenIds.filter((v: unknown): v is string => typeof v === 'string')
        : [],
      recentlyViewedIds: Array.isArray(parsed?.recentlyViewedIds)
        ? parsed.recentlyViewedIds.filter((v: unknown): v is string => typeof v === 'string')
        : [],
      incorrectReviewQueue: Array.isArray(parsed?.incorrectReviewQueue)
        ? (parsed.incorrectReviewQueue as HistologyIncorrectReviewItem[]).filter(
            (item) => item && typeof item.id === 'string' && typeof item.specimenId === 'string'
          )
        : []
    };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export function saveHistologyProgress(state: HistologyProgressState): HistologyProgressState {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
  return state;
}

export function markSpecimenStudied(
  current: HistologyProgressState,
  specimenId: string
): HistologyProgressState {
  if (current.studiedSpecimenIds.includes(specimenId)) return current;
  return saveHistologyProgress({
    ...current,
    studiedSpecimenIds: [...current.studiedSpecimenIds, specimenId]
  });
}

export function recordRecentlyViewedSpecimen(
  current: HistologyProgressState,
  specimenId: string,
  maxItems = 12
): HistologyProgressState {
  const next = [specimenId, ...current.recentlyViewedIds.filter((id) => id !== specimenId)].slice(
    0,
    maxItems
  );
  if (
    next.length === current.recentlyViewedIds.length &&
    next.every((id, i) => id === current.recentlyViewedIds[i])
  ) {
    return current;
  }
  return saveHistologyProgress({
    ...current,
    recentlyViewedIds: next
  });
}

export function toggleFavoriteSpecimen(
  current: HistologyProgressState,
  specimenId: string
): HistologyProgressState {
  const exists = current.favoriteSpecimenIds.includes(specimenId);
  const favoriteSpecimenIds = exists
    ? current.favoriteSpecimenIds.filter((id) => id !== specimenId)
    : [specimenId, ...current.favoriteSpecimenIds];
  return saveHistologyProgress({
    ...current,
    favoriteSpecimenIds
  });
}

export function recordSpotGuess(
  current: HistologyProgressState,
  specimenId: string,
  guessInput: string,
  isCorrect: boolean
): HistologyProgressState {
  const prev = current.spottingBySpecimen[specimenId];
  const updated: HistologySpottingRecord = {
    specimenId,
    attempts: (prev?.attempts || 0) + 1,
    correctCount: (prev?.correctCount || 0) + (isCorrect ? 1 : 0),
    lastAttemptCorrect: isCorrect,
    lastGuess: guessInput.trim(),
    answeredMcqIds: prev?.answeredMcqIds || [],
    correctMcqIds: prev?.correctMcqIds || [],
    updatedAt: Date.now()
  };
  return saveHistologyProgress({
    ...current,
    spottingBySpecimen: {
      ...current.spottingBySpecimen,
      [specimenId]: updated
    }
  });
}

export function recordMcqAnswer(
  current: HistologyProgressState,
  specimenId: string,
  mcqId: string,
  isCorrect: boolean
): HistologyProgressState {
  const prev = current.spottingBySpecimen[specimenId] || {
    specimenId,
    attempts: 0,
    correctCount: 0,
    lastAttemptCorrect: false,
    answeredMcqIds: [],
    correctMcqIds: [],
    updatedAt: Date.now()
  };

  const answeredMcqIds = prev.answeredMcqIds.includes(mcqId)
    ? prev.answeredMcqIds
    : [...prev.answeredMcqIds, mcqId];

  const correctMcqIds = isCorrect
    ? prev.correctMcqIds.includes(mcqId)
      ? prev.correctMcqIds
      : [...prev.correctMcqIds, mcqId]
    : prev.correctMcqIds;

  return saveHistologyProgress({
    ...current,
    spottingBySpecimen: {
      ...current.spottingBySpecimen,
      [specimenId]: {
        ...prev,
        answeredMcqIds,
        correctMcqIds,
        updatedAt: Date.now()
      }
    }
  });
}

export function recordIncorrectReviewItem(
  current: HistologyProgressState,
  entry: Omit<HistologyIncorrectReviewItem, 'createdAt' | 'attempts'>
): HistologyProgressState {
  const existing = current.incorrectReviewQueue.find((item) => item.id === entry.id);
  const nextQueue = existing
    ? [
        {
          ...existing,
          submittedAnswer: entry.submittedAnswer,
          correctAnswer: entry.correctAnswer,
          explanation: entry.explanation,
          attempts: existing.attempts + 1,
          createdAt: Date.now()
        },
        ...current.incorrectReviewQueue.filter((item) => item.id !== entry.id)
      ]
    : [
        {
          ...entry,
          attempts: 1,
          createdAt: Date.now()
        },
        ...current.incorrectReviewQueue
      ].slice(0, 60);

  return saveHistologyProgress({
    ...current,
    incorrectReviewQueue: nextQueue
  });
}

export function resolveIncorrectReviewItem(
  current: HistologyProgressState,
  itemId: string
): HistologyProgressState {
  return saveHistologyProgress({
    ...current,
    incorrectReviewQueue: current.incorrectReviewQueue.filter((item) => item.id !== itemId)
  });
}

export function clearIncorrectReviewQueue(
  current: HistologyProgressState
): HistologyProgressState {
  return saveHistologyProgress({
    ...current,
    incorrectReviewQueue: []
  });
}

export function saveSpecimenNote(
  current: HistologyProgressState,
  specimenId: string,
  note: string
): HistologyProgressState {
  const nextNotes = { ...current.notesBySpecimen };
  if (note.trim()) {
    nextNotes[specimenId] = note;
  } else {
    delete nextNotes[specimenId];
  }
  return saveHistologyProgress({
    ...current,
    notesBySpecimen: nextNotes
  });
}

export function resetSpottingProgress(current: HistologyProgressState): HistologyProgressState {
  return saveHistologyProgress({
    ...current,
    spottingBySpecimen: {},
    incorrectReviewQueue: []
  });
}

export function normalizeHistologyAnswer(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’`]/g, '')
    .replace(
      /\b(the|human|histology|histological|slide|section|tissue|mucosa|biopsy|wall|of|gi|tract|gland|system)\b/g,
      ' '
    )
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function evaluateTypedSpotAnswer(
  guess: string,
  specimen: DigestiveHistologySpecimen
): boolean {
  const normalizedGuess = normalizeHistologyAnswer(guess);
  if (normalizedGuess.length < 3) return false;

  const accepted = [
    specimen.organName,
    specimen.scientificName,
    ...specimen.acceptedSpotAnswers
  ]
    .map((candidate) => normalizeHistologyAnswer(candidate))
    .filter((c) => c.length >= 3);

  return accepted.some((target) => {
    if (normalizedGuess === target) return true;
    if (normalizedGuess.length >= 5 && target.includes(normalizedGuess)) return true;
    if (target.length >= 5 && normalizedGuess.includes(target)) return true;
    return false;
  });
}

/**
 * Generates deterministic 4 multiple-choice organ options per specimen, prioritizing
 * plausible same-system distractors alongside cross-system slides.
 */
export function getSpottingChoices(
  specimen: DigestiveHistologySpecimen,
  allSpecimens: DigestiveHistologySpecimen[],
  salt = 0
): string[] {
  const correctLabel = specimen.organName;
  const specSystem = specimen.systemId || 'digestive';

  const sameSystemPool = allSpecimens
    .filter((item) => item.id !== specimen.id && (item.systemId || 'digestive') === specSystem)
    .map((item) => item.organName);

  const otherSystemPool = allSpecimens
    .filter((item) => item.id !== specimen.id && (item.systemId || 'digestive') !== specSystem)
    .map((item) => item.organName);

  const seed = specimen.orderIndex * 7 + salt * 3;
  const sortFn = (a: string, b: string) => {
    const scoreA = (a.charCodeAt(0) * 13 + a.length * 5 + seed) % 37;
    const scoreB = (b.charCodeAt(0) * 13 + b.length * 5 + seed) % 37;
    return scoreA - scoreB;
  };

  const sameSorted = [...sameSystemPool].sort(sortFn);
  const otherSorted = [...otherSystemPool].sort(sortFn);

  const distractors: string[] = [];
  for (const name of sameSorted.slice(0, 2)) {
    if (!distractors.includes(name)) distractors.push(name);
  }
  for (const name of [...sameSorted.slice(2), ...otherSorted]) {
    if (distractors.length >= 3) break;
    if (!distractors.includes(name)) distractors.push(name);
  }

  const picked = [correctLabel, ...distractors.slice(0, 3)];
  return picked.sort((a, b) => {
    const posA = (a.charCodeAt(0) * 11 + specimen.orderIndex * 17 + salt) % 29;
    const posB = (b.charCodeAt(0) * 11 + specimen.orderIndex * 17 + salt) % 29;
    return posA - posB;
  });
}

