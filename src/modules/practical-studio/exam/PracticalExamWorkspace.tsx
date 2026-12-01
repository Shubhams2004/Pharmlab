import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Calculator,
  CheckCircle2,
  Clock,
  Eye,
  FileCheck2,
  Filter,
  Flag,
  FlaskConical,
  HelpCircle,
  Image as ImageIcon,
  Layers,
  ListChecks,
  Play,
  RotateCcw,
  Search,
  Shuffle,
  Target,
  Trash2,
  XCircle
} from 'lucide-react';
import { PRACTICAL_CATALOG_ENTRIES } from '../../coverage-analyzer/practicalCatalog';
import { PracticalSemesterId } from '../../coverage-analyzer/practicalTypes';
import { VisualMediaItem } from '../../visual-library/types';
import { PracticalSectionKey, StandardizedPracticalRecord, StudentPracticalNotebook } from '../types';
import PracticalProcedureOrderWidget from './PracticalProcedureOrderWidget';
import PracticalSpottingCard from './PracticalSpottingCard';
import { computePracticalExamAnalytics } from './practicalExamAnalytics';
import {
  buildMockExamQuestions,
  buildPracticalExamQuestionBank,
  evaluateExamCalculationQuestion,
  evaluateProcedureOrder,
  evaluateSpottingAnswer
} from './practicalExamBank';
import {
  getPracticalExamStateSync,
  loadPracticalExamState,
  recordQuestionOutcome,
  resetPracticalExamState,
  saveExamAttempt,
  toggleQuestionDifficultFlag
} from './practicalExamDb';
import {
  ExamAnswerSubmission,
  ExamAttemptRecord,
  MockExamConfig,
  PRACTICAL_EXAM_CATEGORY_LABELS,
  PRACTICAL_EXAM_COMPONENT_LABELS,
  PracticalExamCategory,
  PracticalExamComponent,
  PracticalExamDifficulty,
  PracticalExamPersistedState,
  PracticalExamQuestion,
  PracticalExamStudyMode,
  QUESTION_SOURCE_TIER_LABELS
} from './practicalExamTypes';

interface Props {
  savedMasterRecords: Record<string, StandardizedPracticalRecord>;
  storedNotebooks: Record<string, StudentPracticalNotebook>;
  visualItems: VisualMediaItem[];
  initialEntryId?: string | null;
  initialSubjectCode?: string | null;
  initialSubMode?: PracticalExamStudyMode | null;
  onOpenPracticalSection: (
    catalogEntryId: string,
    section: PracticalSectionKey,
    mode?: 'learn' | 'notebook'
  ) => void;
  onOpenPdfBook?: (bookId: string, pageNumber?: number) => void;
}

const ALL_COMPONENTS: PracticalExamComponent[] = [
  'viva',
  'spotting',
  'procedure',
  'calculation',
  'observation',
  'result_interpretation'
];

const ALL_CATEGORIES = Object.keys(PRACTICAL_EXAM_CATEGORY_LABELS) as PracticalExamCategory[];

const DIFFICULTY_BADGE: Record<PracticalExamDifficulty, string> = {
  easy: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
  moderate: 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800',
  difficult: 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
};

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

interface ActiveDraftResponse {
  selectedOptionIndex?: number | null;
  typedText?: string;
  procedureOrder?: number[];
  calcInput?: string;
  vivaSelfVerdict?: 'correct' | 'incorrect' | null;
  checkedResult?: {
    isCorrect: boolean;
    summary: string;
    feedback: string;
    accuracyPct?: number | null;
  };
}

export default function PracticalExamWorkspace({
  savedMasterRecords,
  storedNotebooks,
  visualItems,
  initialEntryId = null,
  initialSubjectCode = null,
  initialSubMode = null,
  onOpenPracticalSection,
  onOpenPdfBook
}: Props) {
  const [subMode, setSubMode] = useState<PracticalExamStudyMode>(initialSubMode || 'dashboard');
  const [examState, setExamState] = useState<PracticalExamPersistedState>(() =>
    getPracticalExamStateSync()
  );
  const [loadingState, setLoadingState] = useState(true);

  // Global Scope Filters
  const [semesterFilter, setSemesterFilter] = useState<PracticalSemesterId | 'all'>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>(initialSubjectCode || 'all');
  const [experimentFilter, setExperimentFilter] = useState<string>(initialEntryId || 'all');
  const [difficultyFilter, setDifficultyFilter] = useState<PracticalExamDifficulty | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Viva Mode State
  const [vivaCatFilter, setVivaCatFilter] = useState<PracticalExamCategory | 'all'>('all');
  const [vivaRandomized, setVivaRandomized] = useState(false);
  const [vivaIndex, setVivaIndex] = useState(0);
  const [vivaShowHint, setVivaShowHint] = useState(false);
  const [vivaRevealed, setVivaRevealed] = useState(false);
  const [vivaSeed, setVivaSeed] = useState(1);

  // Spotting Mode State
  const [spottingCategoryFilter, setSpottingCategoryFilter] = useState<string>('all');
  const [spottingIndex, setSpottingIndex] = useState(0);
  const [spottingMistakesOnly, setSpottingMistakesOnly] = useState(false);
  const [spottingResultMap, setSpottingResultMap] = useState<
    Record<string, { isCorrect: boolean; userSummary: string; feedback: string }>
  >({});

  // Procedure Mode State
  const [procIndex, setProcIndex] = useState(0);
  const [procResultMap, setProcResultMap] = useState<
    Record<string, { isCorrect: boolean; summary: string; feedback: string }>
  >({});
  const [procMcqPick, setProcMcqPick] = useState<number | null>(null);
  const [procShowHint, setProcShowHint] = useState(false);

  // Calculation Mode State
  const [calcIndex, setCalcIndex] = useState(0);
  const [calcInput, setCalcInput] = useState('');
  const [calcShowHint, setCalcShowHint] = useState(false);
  const [calcCheckResult, setCalcCheckResult] = useState<ReturnType<
    typeof evaluateExamCalculationQuestion
  > | null>(null);

  // Revision Mode State
  const [revFilter, setRevFilter] = useState<'all' | 'incorrect' | 'flagged'>('all');
  const [revIndex, setRevIndex] = useState(0);
  const [revShowAnswer, setRevShowAnswer] = useState(false);
  const [revShowHint, setRevShowHint] = useState(false);
  const [revDrafts, setRevDrafts] = useState<Record<string, ActiveDraftResponse>>({});

  // Mock Exam Configurator & Session State
  const [mockStage, setMockStage] = useState<'setup' | 'instructions' | 'active' | 'results'>(
    'setup'
  );
  const [mockConfig, setMockConfig] = useState<MockExamConfig>({
    title: 'B.Pharm Practical Assessment Mock',
    mode: 'exam',
    semesterId: 'all',
    subjectCode: initialSubjectCode || 'all',
    catalogEntryId: initialEntryId || 'all',
    difficulty: 'all',
    components: [...ALL_COMPONENTS],
    questionCount: 10,
    durationMinutes: 20
  });
  const [mockQuestions, setMockQuestions] = useState<PracticalExamQuestion[]>([]);
  const [mockCurrentIdx, setMockCurrentIdx] = useState(0);
  const [mockStartedAt, setMockStartedAt] = useState<number>(0);
  const [mockRemainingSeconds, setMockRemainingSeconds] = useState<number>(0);
  const [mockDrafts, setMockDrafts] = useState<Record<string, ActiveDraftResponse>>({});
  const [mockAttemptResult, setMockAttemptResult] = useState<ExamAttemptRecord | null>(null);
  const [confirmEarlyFinish, setConfirmEarlyFinish] = useState(false);
  const [reviewMistakesOnly, setReviewMistakesOnly] = useState(false);

  // Analytics Reset Confirm State
  const [confirmResetAnalytics, setConfirmResetAnalytics] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadPracticalExamState()
      .then((loaded) => {
        if (!cancelled) setExamState(loaded);
      })
      .finally(() => {
        if (!cancelled) setLoadingState(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (initialSubMode) setSubMode(initialSubMode);
    if (initialSubjectCode) {
      setSubjectFilter(initialSubjectCode);
      setMockConfig((prev) => ({ ...prev, subjectCode: initialSubjectCode }));
    }
    if (initialEntryId) {
      setExperimentFilter(initialEntryId);
      setMockConfig((prev) => ({ ...prev, catalogEntryId: initialEntryId }));
    }
  }, [initialSubMode, initialSubjectCode, initialEntryId]);

  const questionBank = useMemo(
    () =>
      buildPracticalExamQuestionBank({
        savedRecords: savedMasterRecords,
        notebooks: storedNotebooks,
        visuals: visualItems
      }),
    [savedMasterRecords, storedNotebooks, visualItems]
  );

  const analytics = useMemo(
    () => computePracticalExamAnalytics(examState, questionBank),
    [examState, questionBank]
  );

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

  const experimentOptions = useMemo(() => {
    return PRACTICAL_CATALOG_ENTRIES.filter((entry) => {
      if (semesterFilter !== 'all' && entry.semesterId !== semesterFilter) return false;
      if (subjectFilter !== 'all' && entry.subjectCode !== subjectFilter) return false;
      return true;
    });
  }, [semesterFilter, subjectFilter]);

  const scopedQuestions = useMemo(() => {
    const qLower = searchQuery.trim().toLowerCase();
    return questionBank.filter((q) => {
      if (semesterFilter !== 'all' && q.semesterId !== semesterFilter) return false;
      if (subjectFilter !== 'all' && q.subjectCode !== subjectFilter) return false;
      if (experimentFilter !== 'all' && q.catalogEntryId !== experimentFilter) return false;
      if (difficultyFilter !== 'all' && q.difficulty !== difficultyFilter) return false;
      if (qLower) {
        const hay = `${q.prompt} ${q.answerText} ${q.experimentTitle} ${q.subjectCode} ${PRACTICAL_EXAM_CATEGORY_LABELS[q.category]}`.toLowerCase();
        if (!hay.includes(qLower)) return false;
      }
      return true;
    });
  }, [questionBank, semesterFilter, subjectFilter, experimentFilter, difficultyFilter, searchQuery]);

  const categoryCounts = useMemo(() => {
    const counts: Record<PracticalExamCategory, number> = {
      viva: 0,
      principle_theory: 0,
      apparatus_id: 0,
      instrument_id: 0,
      procedure: 0,
      reagent_id: 0,
      observation: 0,
      calculation: 0,
      result_interpretation: 0,
      precautions_safety: 0,
      troubleshooting: 0,
      applications: 0,
      pharmaceutical_significance: 0
    };
    for (const q of scopedQuestions) {
      counts[q.category] += 1;
    }
    return counts;
  }, [scopedQuestions]);

  // Derived Viva Deck
  const vivaQuestions = useMemo(() => {
    const pool = scopedQuestions.filter((q) => {
      if (q.format === 'spotting' || q.format === 'calculation' || q.format === 'procedure_order') {
        return false;
      }
      if (vivaCatFilter !== 'all' && q.category !== vivaCatFilter) return false;
      return true;
    });
    if (!vivaRandomized) return pool;
    return [...pool].sort((a, b) => {
      const ha = ((a.id.length * 37 + vivaSeed * 131 + a.id.charCodeAt(0)) % 997);
      const hb = ((b.id.length * 37 + vivaSeed * 131 + b.id.charCodeAt(0)) % 997);
      return ha - hb;
    });
  }, [scopedQuestions, vivaCatFilter, vivaRandomized, vivaSeed]);

  const activeVivaQ = vivaQuestions[Math.min(vivaIndex, Math.max(0, vivaQuestions.length - 1))] || null;

  // Derived Spotting Deck
  const allSpottingQuestions = useMemo(
    () => scopedQuestions.filter((q) => q.format === 'spotting' && q.spotting),
    [scopedQuestions]
  );

  const spottingSpecimenCategories = useMemo(() => {
    const set = new Set<string>();
    for (const q of allSpottingQuestions) {
      if (q.spotting?.specimenCategory) set.add(q.spotting.specimenCategory);
    }
    return Array.from(set).sort();
  }, [allSpottingQuestions]);

  const spottingQuestions = useMemo(() => {
    return allSpottingQuestions.filter((q) => {
      if (spottingCategoryFilter !== 'all' && q.spotting?.specimenCategory !== spottingCategoryFilter) {
        return false;
      }
      if (spottingMistakesOnly) {
        const st = examState.questionStats[q.id];
        const localRes = spottingResultMap[q.id];
        const hadMistake =
          (localRes && !localRes.isCorrect) ||
          (st && (st.incorrectCount > 0 || st.flaggedDifficult));
        if (!hadMistake) return false;
      }
      return true;
    });
  }, [allSpottingQuestions, spottingCategoryFilter, spottingMistakesOnly, examState.questionStats, spottingResultMap]);

  const activeSpottingQ =
    spottingQuestions[Math.min(spottingIndex, Math.max(0, spottingQuestions.length - 1))] || null;

  // Derived Procedure Deck
  const procedureQuestions = useMemo(
    () =>
      scopedQuestions.filter(
        (q) =>
          q.format === 'procedure_order' ||
          q.format === 'procedure_decision' ||
          q.component === 'procedure'
      ),
    [scopedQuestions]
  );
  const activeProcQ =
    procedureQuestions[Math.min(procIndex, Math.max(0, procedureQuestions.length - 1))] || null;

  // Derived Calculation Deck
  const calcQuestions = useMemo(
    () => scopedQuestions.filter((q) => q.format === 'calculation' && q.calculation),
    [scopedQuestions]
  );
  const activeCalcQ =
    calcQuestions[Math.min(calcIndex, Math.max(0, calcQuestions.length - 1))] || null;

  // Derived Revision Deck
  const revisionQuestions = useMemo(() => {
    return scopedQuestions.filter((q) => {
      const st = examState.questionStats[q.id];
      if (!st) return false;
      if (revFilter === 'flagged') return st.flaggedDifficult;
      if (revFilter === 'incorrect') return st.incorrectCount > 0 || st.skippedCount > 0;
      return st.incorrectCount > 0 || st.skippedCount > 0 || st.flaggedDifficult;
    });
  }, [scopedQuestions, examState.questionStats, revFilter]);
  const activeRevQ =
    revisionQuestions[Math.min(revIndex, Math.max(0, revisionQuestions.length - 1))] || null;

  // Available Mock Exam preview count
  const mockPreviewPool = useMemo(
    () =>
      buildMockExamQuestions(
        questionBank,
        {
          ...mockConfig,
          questionCount: 500
        },
        examState
      ),
    [questionBank, mockConfig, examState]
  );

  // Handlers for persistence
  const handleRecordOutcome = useCallback(
    async (
      q: PracticalExamQuestion,
      outcome: 'correct' | 'incorrect' | 'skipped',
      userAnswer?: string
    ) => {
      const next = await recordQuestionOutcome(examState, {
        questionId: q.id,
        catalogEntryId: q.catalogEntryId,
        subjectCode: q.subjectCode,
        category: q.category,
        component: q.component,
        outcome,
        userAnswer
      });
      setExamState(next);
    },
    [examState]
  );

  const handleToggleDifficult = useCallback(
    async (q: PracticalExamQuestion) => {
      const next = await toggleQuestionDifficultFlag(examState, {
        questionId: q.id,
        catalogEntryId: q.catalogEntryId,
        subjectCode: q.subjectCode,
        category: q.category,
        component: q.component
      });
      setExamState(next);
    },
    [examState]
  );

  // Finalize Mock Exam submission
  const finalizeMockExam = useCallback(
    async (timedOut: boolean) => {
      if (mockQuestions.length === 0) return;

      const compBreakdown: ExamAttemptRecord['componentBreakdown'] = {
        viva: { total: 0, correct: 0, accuracyPct: null },
        spotting: { total: 0, correct: 0, accuracyPct: null },
        procedure: { total: 0, correct: 0, accuracyPct: null },
        calculation: { total: 0, correct: 0, accuracyPct: null },
        observation: { total: 0, correct: 0, accuracyPct: null },
        result_interpretation: { total: 0, correct: 0, accuracyPct: null }
      };

      const submissions: ExamAnswerSubmission[] = [];
      const metaMap: Record<
        string,
        {
          catalogEntryId: string;
          subjectCode: string;
          category: PracticalExamCategory;
          component: PracticalExamComponent;
        }
      > = {};

      let correctCount = 0;
      let incorrectCount = 0;
      let skippedCount = 0;

      for (const q of mockQuestions) {
        metaMap[q.id] = {
          catalogEntryId: q.catalogEntryId,
          subjectCode: q.subjectCode,
          category: q.category,
          component: q.component
        };
        const draft = mockDrafts[q.id] || {};
        let outcome: 'correct' | 'incorrect' | 'skipped' = 'skipped';
        let userAnswerSummary = 'Skipped';
        let isAutoGraded = true;
        let accuracyPct: number | null = null;

        if (q.format === 'spotting' && q.spotting) {
          if (draft.checkedResult) {
            outcome = draft.checkedResult.isCorrect ? 'correct' : 'incorrect';
            userAnswerSummary = draft.checkedResult.summary;
          } else if (
            (typeof draft.selectedOptionIndex === 'number' && draft.selectedOptionIndex >= 0) ||
            (draft.typedText && draft.typedText.trim().length > 0)
          ) {
            const evalRes = evaluateSpottingAnswer(
              q,
              draft.typedText || '',
              draft.selectedOptionIndex
            );
            outcome = evalRes.isCorrect ? 'correct' : 'incorrect';
            userAnswerSummary =
              typeof draft.selectedOptionIndex === 'number'
                ? q.spotting.options[draft.selectedOptionIndex] || ''
                : draft.typedText || '';
          }
        } else if (q.format === 'procedure_order' && q.procedureOrder) {
          const ord = draft.procedureOrder;
          if (ord && ord.length === q.procedureOrder.canonicalSteps.length) {
            const evalRes = evaluateProcedureOrder(q, ord);
            outcome = evalRes.isCorrect ? 'correct' : 'incorrect';
            userAnswerSummary = `${evalRes.exactPositions}/${evalRes.totalSteps} steps aligned`;
          }
        } else if (q.format === 'calculation' && q.calculation) {
          if (draft.calcInput && draft.calcInput.trim() !== '') {
            const calcRes = evaluateExamCalculationQuestion(q, draft.calcInput, 'exam');
            if (calcRes) {
              outcome = calcRes.isWithinTolerance ? 'correct' : 'incorrect';
              userAnswerSummary = `${draft.calcInput} ${q.calculation.targetUnit}`.trim();
              if (calcRes.percentError !== null) {
                accuracyPct = Math.max(0, Math.round(100 - calcRes.percentError));
              }
            }
          }
        } else if ((q.format === 'mcq' || q.format === 'procedure_decision') && q.options) {
          if (typeof draft.selectedOptionIndex === 'number' && draft.selectedOptionIndex >= 0) {
            const isCorrect = draft.selectedOptionIndex === q.correctIndex;
            outcome = isCorrect ? 'correct' : 'incorrect';
            userAnswerSummary = q.options[draft.selectedOptionIndex] || '';
          }
        } else {
          // Viva / Conceptual written or self-checked question
          isAutoGraded = false;
          if (draft.vivaSelfVerdict === 'correct') {
            outcome = 'correct';
            userAnswerSummary = draft.typedText?.trim() || 'Marked Ready / Self-Verified';
          } else if (draft.vivaSelfVerdict === 'incorrect') {
            outcome = 'incorrect';
            userAnswerSummary = draft.typedText?.trim() || 'Marked Needs Review';
          } else if (draft.typedText && draft.typedText.trim().length >= 8) {
            // Check concept keyword match transparently against expected answer/explanation
            const expectedTokens = `${q.answerText} ${q.explanation}`
              .toLowerCase()
              .split(/[^a-z0-9]+/)
              .filter((w) => w.length >= 5);
            const uniqueExpected = Array.from(new Set(expectedTokens)).slice(0, 12);
            const userLower = draft.typedText.toLowerCase();
            const hits = uniqueExpected.filter((t) => userLower.includes(t)).length;
            const passed = uniqueExpected.length > 0 && hits >= Math.min(2, uniqueExpected.length);
            outcome = passed ? 'correct' : 'incorrect';
            userAnswerSummary = draft.typedText.trim();
          }
        }

        if (outcome === 'correct') correctCount += 1;
        else if (outcome === 'incorrect') incorrectCount += 1;
        else skippedCount += 1;

        compBreakdown[q.component].total += 1;
        if (outcome === 'correct') compBreakdown[q.component].correct += 1;

        submissions.push({
          questionId: q.id,
          outcome,
          userAnswerSummary,
          expectedSummary: q.answerText,
          isAutoGraded,
          accuracyPct
        });
      }

      for (const comp of ALL_COMPONENTS) {
        const b = compBreakdown[comp];
        b.accuracyPct = b.total > 0 ? Math.round((b.correct / b.total) * 100) : null;
      }

      const now = Date.now();
      const durationSpent = Math.max(1, Math.round((now - mockStartedAt) / 1000));
      const scorePct = Math.round((correctCount / mockQuestions.length) * 100);

      const attempt: ExamAttemptRecord = {
        attemptId: `p56_attempt_${now}`,
        title: mockConfig.title.trim() || 'B.Pharm Practical Mock Exam',
        mode: mockConfig.mode,
        startedAt: mockStartedAt || now,
        submittedAt: now,
        durationSecondsSpent: durationSpent,
        timedOut,
        semesterId: mockConfig.semesterId,
        subjectCode: mockConfig.subjectCode,
        totalQuestions: mockQuestions.length,
        attemptedCount: mockQuestions.length - skippedCount,
        correctCount,
        incorrectCount,
        skippedCount,
        scorePct,
        componentBreakdown: compBreakdown,
        submissions
      };

      const nextState = await saveExamAttempt(examState, attempt, metaMap);
      setExamState(nextState);
      setMockAttemptResult(attempt);
      setConfirmEarlyFinish(false);
      setReviewMistakesOnly(false);
      setMockStage('results');
    },
    [mockQuestions, mockDrafts, mockStartedAt, mockConfig, examState]
  );

  // Live Countdown Timer in Active Timed Mock Exam
  useEffect(() => {
    if (
      subMode !== 'mock_exam' ||
      mockStage !== 'active' ||
      mockConfig.durationMinutes <= 0
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setMockRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          void finalizeMockExam(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [subMode, mockStage, mockConfig.durationMinutes, finalizeMockExam]);

  const startMockExamSession = () => {
    const built = buildMockExamQuestions(questionBank, mockConfig, examState);
    if (built.length === 0) return;
    setMockQuestions(built);
    setMockCurrentIdx(0);
    setMockDrafts({});
    setMockAttemptResult(null);
    setMockStartedAt(Date.now());
    setMockRemainingSeconds(mockConfig.durationMinutes > 0 ? mockConfig.durationMinutes * 60 : 0);
    setConfirmEarlyFinish(false);
    setMockStage('active');
  };

  const renderSourceAndLinks = (q: PracticalExamQuestion) => (
    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200 dark:border-slate-800 text-xs">
      <div className="flex flex-wrap items-center gap-1.5 text-slate-600 dark:text-slate-400">
        <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold">
          {QUESTION_SOURCE_TIER_LABELS[q.source.tier]}
        </span>
        <span>{q.source.citation}</span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {q.source.bookId && onOpenPdfBook && (
          <button
            type="button"
            onClick={() => onOpenPdfBook(q.source.bookId!, q.source.pageNumber || 1)}
            className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-emerald-500 text-slate-700 dark:text-slate-200 font-semibold inline-flex items-center gap-1"
          >
            <BookOpen className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Open PDF Page {q.source.pageNumber || 1}</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => onOpenPracticalSection(q.catalogEntryId, q.recommendedSection, 'learn')}
          className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-emerald-500 text-slate-700 dark:text-slate-200 font-semibold inline-flex items-center gap-1"
        >
          <FlaskConical className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>Open Practical Manual</span>
        </button>
        <button
          type="button"
          onClick={() => onOpenPracticalSection(q.catalogEntryId, q.recommendedSection, 'notebook')}
          className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-emerald-500 text-slate-700 dark:text-slate-200 font-semibold inline-flex items-center gap-1"
        >
          <FileCheck2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>Notebook (P5.5)</span>
        </button>
      </div>
    </div>
  );

  const renderQuestionHeader = (q: PracticalExamQuestion) => {
    const stat = examState.questionStats[q.id];
    const flagged = Boolean(stat?.flaggedDifficult);
    return (
      <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="px-2 py-0.5 rounded bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold">
              {q.subjectCode}
            </span>
            <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold">
              {PRACTICAL_EXAM_CATEGORY_LABELS[q.category]}
            </span>
            <span className={`px-2 py-0.5 rounded border font-semibold capitalize ${DIFFICULTY_BADGE[q.difficulty]}`}>
              {q.difficulty}
            </span>
            {q.inStudentNotebook && (
              <span className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-semibold">
                In Your Notebook
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            {q.semesterLabel} · {q.experimentTitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleToggleDifficult(q)}
          className={`min-h-[34px] px-3 py-1 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
            flagged
              ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-400 text-amber-800 dark:text-amber-300'
              : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-amber-400'
          }`}
        >
          <Flag className={`w-3.5 h-3.5 ${flagged ? 'fill-current' : ''}`} />
          <span>{flagged ? 'Flagged Difficult' : 'Flag Difficult'}</span>
        </button>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* P5.6 Header & Sub-Navigation */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              P5.6 · B.Pharm Practical Examination &amp; Viva Preparation Engine
            </p>
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Practical Exam, Spotting, Calculations &amp; Viva Studio
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
              Experiment-linked question bank ({questionBank.length} items across 13 categories), P5.3 image spotting, P5.4 equation-verified calculations, timed practical mock exams, and targeted revision.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 text-xs">
            <span className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
              {analytics.totalAttemptsAcrossAllRuns} Attempts ·{' '}
              {analytics.overallAccuracyPct !== null ? `${analytics.overallAccuracyPct}% Accuracy` : 'No attempts yet'}
            </span>
            <button
              type="button"
              onClick={() => setSubMode('revision')}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 font-semibold inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Revision Queue ({analytics.revisionQueueCount})</span>
            </button>
          </div>
        </div>

        <nav
          aria-label="Practical Exam Modes"
          className="flex flex-wrap items-center gap-1.5 pt-3 border-t border-slate-200 dark:border-slate-800"
        >
          {[
            { id: 'dashboard', label: 'Overview & Bank', icon: Layers },
            { id: 'viva', label: `Viva Practice (${vivaQuestions.length})`, icon: HelpCircle },
            { id: 'spotting', label: `Image Spotting (${allSpottingQuestions.length})`, icon: ImageIcon },
            { id: 'procedure', label: `Procedure & Setup (${procedureQuestions.length})`, icon: ListChecks },
            { id: 'calculation', label: `Calculations (${calcQuestions.length})`, icon: Calculator },
            { id: 'mock_exam', label: 'Mock Practical Exam', icon: Clock },
            { id: 'revision', label: `Revision (${analytics.revisionQueueCount})`, icon: RotateCcw },
            { id: 'analytics', label: 'Performance Analytics', icon: BarChart3 }
          ].map((tab) => {
            const Icon = tab.icon;
            const active = subMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubMode(tab.id as PracticalExamStudyMode)}
                className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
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
      </section>

      {/* Shared Scope Filter Strip (hidden during active timed mock exam to prevent distraction) */}
      {!(subMode === 'mock_exam' && mockStage === 'active') && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Syllabus &amp; Experiment Scope ({scopedQuestions.length} matching questions)</span>
            </p>
            {(semesterFilter !== 'all' ||
              subjectFilter !== 'all' ||
              experimentFilter !== 'all' ||
              difficultyFilter !== 'all' ||
              searchQuery) && (
              <button
                type="button"
                onClick={() => {
                  setSemesterFilter('all');
                  setSubjectFilter('all');
                  setExperimentFilter('all');
                  setDifficultyFilter('all');
                  setSearchQuery('');
                }}
                className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
              >
                Clear Scope Filters
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
            <select
              value={semesterFilter}
              onChange={(e) => {
                setSemesterFilter(e.target.value as PracticalSemesterId | 'all');
                setSubjectFilter('all');
                setExperimentFilter('all');
              }}
              aria-label="Filter exam bank by semester"
              className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200"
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
              onChange={(e) => {
                setSubjectFilter(e.target.value);
                setExperimentFilter('all');
              }}
              aria-label="Filter exam bank by subject"
              className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200"
            >
              <option value="all">All Practical Subjects</option>
              {subjectOptions.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.code} — {s.title}
                </option>
              ))}
            </select>

            <select
              value={experimentFilter}
              onChange={(e) => setExperimentFilter(e.target.value)}
              aria-label="Filter exam bank by practical"
              className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200"
            >
              <option value="all">All Practicals ({experimentOptions.length})</option>
              {experimentOptions.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.subjectCode}: {e.syllabusExperimentTitle}
                </option>
              ))}
            </select>

            <select
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value as PracticalExamDifficulty | 'all')}
              aria-label="Filter exam bank by difficulty"
              className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200"
            >
              <option value="all">All Difficulty Levels</option>
              <option value="easy">Easy</option>
              <option value="moderate">Moderate</option>
              <option value="difficult">Difficult</option>
            </select>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search question, reagent, law..."
                className="w-full min-h-[38px] pl-8 pr-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>
        </section>
      )}

      {/* ==================== 1. DASHBOARD ==================== */}
      {subMode === 'dashboard' && (
        <div className="space-y-5">
          {/* Quick Metrics */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">Active Question Bank</p>
              <p className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums mt-1">
                {scopedQuestions.length}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Deduplicated across {experimentOptions.length} experiments
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">Overall Accuracy</p>
              <p className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums mt-1">
                {analytics.overallAccuracyPct !== null ? `${analytics.overallAccuracyPct}%` : '—'}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                {analytics.hasSufficientData
                  ? `${analytics.totalCorrect}/${analytics.totalAttemptsAcrossAllRuns} correct`
                  : `Attempt ${analytics.minimumSampleThreshold}+ items for insights`}
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">Revision Queue</p>
              <p className="text-2xl font-extrabold text-amber-700 dark:text-amber-400 tabular-nums mt-1">
                {analytics.revisionQueueCount}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Mistakes, skipped &amp; difficult flags
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">Completed Mock Exams</p>
              <p className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums mt-1">
                {examState.attempts.length}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                {loadingState ? 'Syncing IndexedDB…' : 'Saved locally in IndexedDB'}
              </p>
            </div>
          </div>

          {/* Preparation Mode Launch Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              {
                mode: 'viva' as PracticalExamStudyMode,
                title: 'Viva Voce Practice',
                count: `${vivaQuestions.length} items`,
                desc: 'Question-by-question oral defense prep with hints, underlying scientific explanations, textbook links, and self-grading.',
                icon: HelpCircle
              },
              {
                mode: 'spotting' as PracticalExamStudyMode,
                title: 'Image-Based Spotting Exam',
                count: `${allSpottingQuestions.length} plates`,
                desc: 'Authentic P5.3 apparatus, instruments, anatomy, and microscopy plates with Unlabeled Exam View and verified labels.',
                icon: ImageIcon
              },
              {
                mode: 'procedure' as PracticalExamStudyMode,
                title: 'Procedure & Setup Assessment',
                count: `${procedureQuestions.length} tasks`,
                desc: 'Chronological step-ordering exercises plus apparatus, reagent, precaution, and troubleshooting decision checks.',
                icon: ListChecks
              },
              {
                mode: 'calculation' as PracticalExamStudyMode,
                title: 'Practical Calculation Exam',
                count: `${calcQuestions.length} datasets`,
                desc: 'Live P5.4 equation-verified titration assays, limit tests, dilution, displacement, and PK numerical assessments.',
                icon: Calculator
              },
              {
                mode: 'mock_exam' as PracticalExamStudyMode,
                title: 'Timed Mock Practical Exam',
                count: 'Configurable',
                desc: 'Build custom Practice, Timed Exam, or Revision mocks mixing viva, spotting, procedure, and calculations.',
                icon: Clock
              },
              {
                mode: 'analytics' as PracticalExamStudyMode,
                title: 'Performance Analytics & Weaknesses',
                count: `${analytics.weaknessRecommendations.length} flags`,
                desc: 'Track accuracy by component, category, subject, and experiment with direct jumps back to P5.2/P5.4/P5.5.',
                icon: BarChart3
              }
            ].map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.mode}
                  type="button"
                  onClick={() => setSubMode(card.mode)}
                  className="text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/70 rounded-2xl p-5 space-y-2 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400">
                      <Icon className="w-5 h-5" />
                    </span>
                    <span className="px-2.5 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300">
                      {card.count}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">{card.title}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{card.desc}</p>
                </button>
              );
            })}
          </div>

          {/* 13 Question Categories Coverage */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Question Bank Breakdown Across All 13 Practical Exam Categories
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {ALL_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    if (cat === 'calculation') setSubMode('calculation');
                    else if (cat === 'procedure') setSubMode('procedure');
                    else {
                      setVivaCatFilter(cat);
                      setVivaIndex(0);
                      setSubMode('viva');
                    }
                  }}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/60 flex items-center justify-between gap-2 text-left transition-colors"
                >
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    {PRACTICAL_EXAM_CATEGORY_LABELS[cat]}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {categoryCounts[cat]}
                  </span>
                </button>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ==================== 2. VIVA PREPARATION MODE ==================== */}
      {subMode === 'viva' && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <select
                value={vivaCatFilter}
                onChange={(e) => {
                  setVivaCatFilter(e.target.value as PracticalExamCategory | 'all');
                  setVivaIndex(0);
                  setVivaRevealed(false);
                  setVivaShowHint(false);
                }}
                aria-label="Filter viva questions by category"
                className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200"
              >
                <option value="all">All Viva &amp; Conceptual Categories ({vivaQuestions.length})</option>
                {ALL_CATEGORIES.filter((c) => c !== 'calculation').map((c) => (
                  <option key={c} value={c}>
                    {PRACTICAL_EXAM_CATEGORY_LABELS[c]}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => {
                  setVivaRandomized((v) => !v);
                  setVivaSeed((s) => s + 1);
                  setVivaIndex(0);
                  setVivaRevealed(false);
                  setVivaShowHint(false);
                }}
                className={`min-h-[36px] px-3 py-1.5 rounded-xl border font-semibold inline-flex items-center gap-1.5 ${
                  vivaRandomized
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>{vivaRandomized ? 'Randomized Order' : 'Sequential Order'}</span>
              </button>
            </div>

            {vivaQuestions.length > 0 && (
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 tabular-nums">
                Question {Math.min(vivaIndex + 1, vivaQuestions.length)} of {vivaQuestions.length}
              </span>
            )}
          </div>

          {!activeVivaQ ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No viva questions match the current filters. Try clearing filters above.
            </div>
          ) : (
            <div className="space-y-4">
              {renderQuestionHeader(activeVivaQ)}

              <div className="space-y-3">
                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug">
                  {activeVivaQ.prompt}
                </h3>

                {activeVivaQ.options && activeVivaQ.options.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {activeVivaQ.options.map((opt, idx) => {
                      const isCorrect = idx === activeVivaQ.correctIndex;
                      return (
                        <div
                          key={idx}
                          className={`p-3 rounded-xl border text-xs ${
                            vivaRevealed && isCorrect
                              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 font-semibold text-emerald-900 dark:text-emerald-200'
                              : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {String.fromCharCode(65 + idx)}. {opt}
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setVivaShowHint((v) => !v)}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5"
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    <span>{vivaShowHint ? 'Hide Hint' : 'Show Hint'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setVivaRevealed((v) => !v)}
                    className="min-h-[38px] px-4 py-1.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{vivaRevealed ? 'Hide Answer' : 'Reveal Answer & Concept'}</span>
                  </button>
                </div>

                {vivaShowHint && (
                  <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200">
                    <strong>Hint:</strong> {activeVivaQ.hint}
                  </div>
                )}

                {vivaRevealed && (
                  <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-2.5">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                        Model Viva Answer
                      </p>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5 leading-relaxed">
                        {activeVivaQ.answerText}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                        Underlying Scientific Concept
                      </p>
                      <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 mt-0.5 leading-relaxed">
                        {activeVivaQ.explanation}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Self-Assessment & Navigation */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await handleRecordOutcome(activeVivaQ, 'correct', 'Viva self-assessed correct');
                      setVivaShowHint(false);
                      setVivaRevealed(false);
                      setVivaIndex((i) => (i + 1) % vivaQuestions.length);
                    }}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Got It (Next)</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await handleRecordOutcome(activeVivaQ, 'incorrect', 'Marked needs viva review');
                      setVivaShowHint(false);
                      setVivaRevealed(false);
                      setVivaIndex((i) => (i + 1) % vivaQuestions.length);
                    }}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Needs Review (Add to Revision)</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await handleRecordOutcome(activeVivaQ, 'skipped');
                      setVivaShowHint(false);
                      setVivaRevealed(false);
                      setVivaIndex((i) => (i + 1) % vivaQuestions.length);
                    }}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Skip
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setVivaShowHint(false);
                      setVivaRevealed(false);
                      setVivaIndex((i) => (i - 1 + vivaQuestions.length) % vivaQuestions.length);
                    }}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Prev</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setVivaShowHint(false);
                      setVivaRevealed(false);
                      setVivaIndex((i) => (i + 1) % vivaQuestions.length);
                    }}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1"
                  >
                    <span>Next</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {renderSourceAndLinks(activeVivaQ)}
            </div>
          )}
        </section>
      )}

      {/* ==================== 3. IMAGE-BASED SPOTTING MODE ==================== */}
      {subMode === 'spotting' && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <select
                value={spottingCategoryFilter}
                onChange={(e) => {
                  setSpottingCategoryFilter(e.target.value);
                  setSpottingIndex(0);
                }}
                aria-label="Filter spotting items by specimen type"
                className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200"
              >
                <option value="all">All Specimen &amp; Equipment Plates ({allSpottingQuestions.length})</option>
                {spottingSpecimenCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => {
                  setSpottingMistakesOnly((v) => !v);
                  setSpottingIndex(0);
                }}
                className={`min-h-[36px] px-3 py-1.5 rounded-xl border font-semibold ${
                  spottingMistakesOnly
                    ? 'bg-rose-600 border-rose-600 text-white'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                {spottingMistakesOnly ? 'Showing Mistakes / Flagged Only' : 'Review Mistakes Only'}
              </button>
            </div>

            {spottingQuestions.length > 0 && (
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 tabular-nums">
                Spot {Math.min(spottingIndex + 1, spottingQuestions.length)} of {spottingQuestions.length}
              </span>
            )}
          </div>

          {!activeSpottingQ ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No spotting visuals match the current filter. Try turning off "Mistakes Only" or widening the semester filter.
            </div>
          ) : (
            <div className="space-y-4">
              {renderQuestionHeader(activeSpottingQ)}
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {activeSpottingQ.prompt}
              </h3>

              <PracticalSpottingCard
                key={activeSpottingQ.id}
                question={activeSpottingQ}
                hideAnswerUntilSubmit={false}
                submittedResult={spottingResultMap[activeSpottingQ.id] || null}
                onSubmitAnswer={async (isCorrect, userSummary, feedback) => {
                  setSpottingResultMap((prev) => ({
                    ...prev,
                    [activeSpottingQ.id]: { isCorrect, userSummary, feedback }
                  }));
                  await handleRecordOutcome(
                    activeSpottingQ,
                    isCorrect ? 'correct' : 'incorrect',
                    userSummary
                  );
                }}
              />

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() =>
                    setSpottingIndex((i) => (i - 1 + spottingQuestions.length) % spottingQuestions.length)
                  }
                  className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Previous Spot</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSpottingIndex((i) => (i + 1) % spottingQuestions.length)}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold inline-flex items-center gap-1"
                >
                  <span>Next Spot</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {renderSourceAndLinks(activeSpottingQ)}
            </div>
          )}
        </section>
      )}

      {/* ==================== 4. PROCEDURE-BASED ASSESSMENT ==================== */}
      {subMode === 'procedure' && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Procedure Sequencing, Apparatus/Reagent Selection &amp; Troubleshooting
            </h3>
            {procedureQuestions.length > 0 && (
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 tabular-nums">
                Item {Math.min(procIndex + 1, procedureQuestions.length)} of {procedureQuestions.length}
              </span>
            )}
          </div>

          {!activeProcQ ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No procedure tasks match current filters.
            </div>
          ) : (
            <div className="space-y-4">
              {renderQuestionHeader(activeProcQ)}
              <h4 className="text-base font-bold text-slate-900 dark:text-white leading-snug">
                {activeProcQ.prompt}
              </h4>

              {activeProcQ.format === 'procedure_order' && activeProcQ.procedureOrder ? (
                <PracticalProcedureOrderWidget
                  key={activeProcQ.id}
                  question={activeProcQ}
                  submittedResult={procResultMap[activeProcQ.id] || null}
                  onSubmitOrder={async (_order, isCorrect, summary, feedback) => {
                    setProcResultMap((prev) => ({
                      ...prev,
                      [activeProcQ.id]: { isCorrect, summary, feedback }
                    }));
                    await handleRecordOutcome(
                      activeProcQ,
                      isCorrect ? 'correct' : 'incorrect',
                      summary
                    );
                  }}
                />
              ) : activeProcQ.options ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 gap-2">
                    {activeProcQ.options.map((opt, idx) => {
                      const res = procResultMap[activeProcQ.id];
                      const picked = procMcqPick === idx;
                      const isRight = idx === activeProcQ.correctIndex;
                      let cls =
                        'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200';
                      if (res) {
                        if (isRight) {
                          cls =
                            'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-900 dark:text-emerald-200 font-semibold';
                        } else if (picked) {
                          cls =
                            'bg-rose-50 dark:bg-rose-950/40 border-rose-500 text-rose-900 dark:text-rose-200';
                        }
                      } else if (picked) {
                        cls =
                          'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-500 text-emerald-900 dark:text-emerald-200 font-semibold';
                      }
                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={Boolean(res)}
                          onClick={() => setProcMcqPick(idx)}
                          className={`p-3 rounded-xl border text-left text-xs sm:text-sm transition-colors ${cls}`}
                        >
                          {String.fromCharCode(65 + idx)}. {opt}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {!procResultMap[activeProcQ.id] && (
                      <button
                        type="button"
                        disabled={procMcqPick === null}
                        onClick={async () => {
                          if (procMcqPick === null || !activeProcQ.options) return;
                          const isCorrect = procMcqPick === activeProcQ.correctIndex;
                          const summary = activeProcQ.options[procMcqPick] || '';
                          const feedback = isCorrect
                            ? 'Correct procedural decision.'
                            : `Incorrect. Expected: ${activeProcQ.answerText}`;
                          setProcResultMap((prev) => ({
                            ...prev,
                            [activeProcQ.id]: { isCorrect, summary, feedback }
                          }));
                          await handleRecordOutcome(
                            activeProcQ,
                            isCorrect ? 'correct' : 'incorrect',
                            summary
                          );
                        }}
                        className="min-h-[38px] px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold"
                      >
                        Check Procedural Answer
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setProcShowHint((v) => !v)}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
                    >
                      {procShowHint ? 'Hide Hint' : 'Show Hint'}
                    </button>
                  </div>

                  {procShowHint && (
                    <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200">
                      <strong>Hint:</strong> {activeProcQ.hint}
                    </div>
                  )}

                  {procResultMap[activeProcQ.id] && (
                    <div
                      className={`p-4 rounded-xl border text-xs space-y-1.5 ${
                        procResultMap[activeProcQ.id].isCorrect
                          ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                          : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200'
                      }`}
                    >
                      <p className="font-bold text-sm">{procResultMap[activeProcQ.id].feedback}</p>
                      <p>{activeProcQ.explanation}</p>
                    </div>
                  )}
                </div>
              ) : null}

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setProcMcqPick(null);
                    setProcShowHint(false);
                    setProcIndex(
                      (i) => (i - 1 + procedureQuestions.length) % procedureQuestions.length
                    );
                  }}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProcMcqPick(null);
                    setProcShowHint(false);
                    setProcIndex((i) => (i + 1) % procedureQuestions.length);
                  }}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold inline-flex items-center gap-1"
                >
                  <span>Next Task</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {renderSourceAndLinks(activeProcQ)}
            </div>
          )}
        </section>
      )}

      {/* ==================== 5. CALCULATION EXAMINATION ==================== */}
      {subMode === 'calculation' && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Practical Quantitative Calculations (Verified via P5.4 Simulation Equations)
            </h3>
            {calcQuestions.length > 0 && (
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 tabular-nums">
                Problem {Math.min(calcIndex + 1, calcQuestions.length)} of {calcQuestions.length}
              </span>
            )}
          </div>

          {!activeCalcQ || !activeCalcQ.calculation ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No calculation assessments match current filters. Try selecting "All Subjects" or a quantitative practical.
            </div>
          ) : (
            <div className="space-y-4">
              {renderQuestionHeader(activeCalcQ)}

              <div className="space-y-3">
                <h4 className="text-base font-bold text-slate-900 dark:text-white">
                  {activeCalcQ.prompt}
                </h4>

                {/* Governing Equation & Variables */}
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                    Formula &amp; Units
                  </p>
                  <p className="text-sm font-mono font-bold text-slate-900 dark:text-white">
                    {activeCalcQ.calculation.formulaDisplay}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {activeCalcQ.calculation.variableDefinitions}
                  </p>
                </div>

                {/* Given Experimental Dataset */}
                <div className="space-y-2">
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Given Experimental Parameters
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {activeCalcQ.calculation.givenParameters.map((gp, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="text-slate-600 dark:text-slate-400">{gp.label}</span>
                        <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                          {gp.value} {gp.unit}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Answer Entry */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                  <label className="sm:col-span-6 block space-y-1 text-xs">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      Enter {activeCalcQ.calculation.targetLabel} (
                      {activeCalcQ.calculation.targetUnit || 'value'}, tolerance ±
                      {activeCalcQ.calculation.tolerancePct}%)
                    </span>
                    <input
                      type="number"
                      step="any"
                      value={calcInput}
                      onChange={(e) => setCalcInput(e.target.value)}
                      placeholder={`Numeric value in ${activeCalcQ.calculation.targetUnit || 'units'}`}
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm font-mono text-slate-900 dark:text-white"
                    />
                  </label>

                  <div className="sm:col-span-6 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={!calcInput.trim()}
                      onClick={async () => {
                        const res = evaluateExamCalculationQuestion(
                          activeCalcQ,
                          calcInput,
                          'practice'
                        );
                        setCalcCheckResult(res);
                        if (res) {
                          await handleRecordOutcome(
                            activeCalcQ,
                            res.isWithinTolerance ? 'correct' : 'incorrect',
                            `${calcInput} ${res.unit}`.trim()
                          );
                        }
                      }}
                      className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold"
                    >
                      Verify Calculation
                    </button>

                    <button
                      type="button"
                      onClick={() => setCalcShowHint((v) => !v)}
                      className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
                    >
                      {calcShowHint ? 'Hide Hint' : 'Show Hint'}
                    </button>
                  </div>
                </div>

                {calcShowHint && (
                  <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 space-y-1">
                    <p>
                      <strong>Hint:</strong> {activeCalcQ.hint}
                    </p>
                    <p>
                      <strong>Common Pitfall:</strong> {activeCalcQ.calculation.mistakeGuidance}
                    </p>
                  </div>
                )}

                {calcCheckResult && (
                  <div
                    className={`p-4 rounded-xl border space-y-3 text-xs ${
                      calcCheckResult.isWithinTolerance
                        ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                        : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-bold text-sm flex items-center gap-1.5">
                        {calcCheckResult.isWithinTolerance ? (
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                        ) : (
                          <XCircle className="w-4 h-4 shrink-0" />
                        )}
                        <span>{calcCheckResult.feedback}</span>
                      </p>
                      <span className="font-mono font-bold tabular-nums">
                        Expected: {calcCheckResult.expectedFormatted}
                      </span>
                    </div>

                    <div className="space-y-1.5 bg-white/70 dark:bg-slate-900/70 p-3 rounded-lg border border-slate-200/70 dark:border-slate-700/70">
                      <p className="font-bold text-slate-800 dark:text-slate-200">
                        Step-by-Step Worked Solution:
                      </p>
                      {calcCheckResult.intermediateSteps.map((st, i) => (
                        <div
                          key={i}
                          className="flex flex-wrap items-center justify-between gap-2 text-slate-700 dark:text-slate-300 border-b last:border-b-0 border-slate-200/60 dark:border-slate-800 pb-1 last:pb-0"
                        >
                          <span>
                            {i + 1}. {st.label}:{' '}
                            <code className="font-mono">{st.expression}</code>
                          </span>
                          <span className="font-mono font-bold text-slate-900 dark:text-white">
                            {st.value}
                          </span>
                        </div>
                      ))}
                    </div>

                    {!calcCheckResult.isWithinTolerance && (
                      <p className="font-medium">
                        <strong>Check Mistake:</strong> {activeCalcQ.calculation.mistakeGuidance}
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setCalcInput('');
                    setCalcCheckResult(null);
                    setCalcShowHint(false);
                    setCalcIndex((i) => (i - 1 + calcQuestions.length) % calcQuestions.length);
                  }}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Prev Calculation</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCalcInput('');
                    setCalcCheckResult(null);
                    setCalcShowHint(false);
                    setCalcIndex((i) => (i + 1) % calcQuestions.length);
                  }}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold inline-flex items-center gap-1"
                >
                  <span>Next Calculation</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {renderSourceAndLinks(activeCalcQ)}
            </div>
          )}
        </section>
      )}

      {/* ==================== 6. MOCK PRACTICAL EXAM ==================== */}
      {subMode === 'mock_exam' && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-5">
          {mockStage === 'setup' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Configure Practical Mock Examination
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Choose syllabus scope, mixed exam components, difficulty, mode, and timer duration.
                  </p>
                </div>
                <span className="px-3 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                  {mockPreviewPool.length} matching questions available
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                <label className="block space-y-1">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Exam Title</span>
                  <input
                    type="text"
                    value={mockConfig.title}
                    onChange={(e) => setMockConfig((p) => ({ ...p, title: e.target.value }))}
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Assessment Mode</span>
                  <select
                    value={mockConfig.mode}
                    onChange={(e) =>
                      setMockConfig((p) => ({
                        ...p,
                        mode: e.target.value as MockExamConfig['mode']
                      }))
                    }
                    className="w-full min-h-[38px] px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200"
                  >
                    <option value="exam">Timed Exam Mode (Answers hidden until submit)</option>
                    <option value="practice">Practice Mode (Immediate check &amp; hints)</option>
                    <option value="revision">Revision Mode (Prioritize mistakes &amp; flagged)</option>
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Difficulty</span>
                  <select
                    value={mockConfig.difficulty}
                    onChange={(e) =>
                      setMockConfig((p) => ({
                        ...p,
                        difficulty: e.target.value as PracticalExamDifficulty | 'all'
                      }))
                    }
                    className="w-full min-h-[38px] px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200"
                  >
                    <option value="all">Mixed (Easy / Moderate / Difficult)</option>
                    <option value="easy">Easy</option>
                    <option value="moderate">Moderate</option>
                    <option value="difficult">Difficult</option>
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Semester</span>
                  <select
                    value={mockConfig.semesterId}
                    onChange={(e) =>
                      setMockConfig((p) => ({
                        ...p,
                        semesterId: e.target.value as PracticalSemesterId | 'all',
                        subjectCode: 'all',
                        catalogEntryId: 'all'
                      }))
                    }
                    className="w-full min-h-[38px] px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200"
                  >
                    <option value="all">All Semesters</option>
                    <option value="sem_1">Semester I (Verified)</option>
                    <option value="sem_2">Semester II</option>
                    <option value="sem_3">Semester III</option>
                    <option value="sem_4">Semester IV</option>
                    <option value="sem_5">Semester V</option>
                    <option value="sem_6">Semester VI</option>
                    <option value="sem_7">Semester VII</option>
                    <option value="sem_8">Semester VIII</option>
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Subject</span>
                  <select
                    value={mockConfig.subjectCode}
                    onChange={(e) =>
                      setMockConfig((p) => ({
                        ...p,
                        subjectCode: e.target.value,
                        catalogEntryId: 'all'
                      }))
                    }
                    className="w-full min-h-[38px] px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200"
                  >
                    <option value="all">All Subjects</option>
                    {subjectOptions.map((s) => (
                      <option key={s.code} value={s.code}>
                        {s.code} — {s.title}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="grid grid-cols-2 gap-2">
                  <label className="block space-y-1">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">Questions</span>
                    <select
                      value={mockConfig.questionCount}
                      onChange={(e) =>
                        setMockConfig((p) => ({ ...p, questionCount: Number(e.target.value) }))
                      }
                      className="w-full min-h-[38px] px-2 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200"
                    >
                      {[5, 10, 15, 20, 25].map((n) => (
                        <option key={n} value={n}>
                          {n} Questions
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block space-y-1">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">Timer</span>
                    <select
                      value={mockConfig.durationMinutes}
                      onChange={(e) =>
                        setMockConfig((p) => ({ ...p, durationMinutes: Number(e.target.value) }))
                      }
                      className="w-full min-h-[38px] px-2 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200"
                    >
                      <option value={0}>Untimed</option>
                      <option value={10}>10 mins</option>
                      <option value={15}>15 mins</option>
                      <option value={20}>20 mins</option>
                      <option value={30}>30 mins</option>
                      <option value={45}>45 mins</option>
                    </select>
                  </label>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Included Practical Exam Components
                </p>
                <div className="flex flex-wrap gap-2">
                  {ALL_COMPONENTS.map((comp) => {
                    const checked = mockConfig.components.includes(comp);
                    return (
                      <button
                        key={comp}
                        type="button"
                        onClick={() =>
                          setMockConfig((p) => {
                            const exists = p.components.includes(comp);
                            const next = exists
                              ? p.components.filter((c) => c !== comp)
                              : [...p.components, comp];
                            return { ...p, components: next.length > 0 ? next : [comp] };
                          })
                        }
                        className={`min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors ${
                          checked
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {PRACTICAL_EXAM_COMPONENT_LABELS[comp]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={mockPreviewPool.length === 0}
                  onClick={() => setMockStage('instructions')}
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-2"
                >
                  <Play className="w-4 h-4" />
                  <span>Review Exam Instructions</span>
                </button>
              </div>
            </div>
          )}

          {mockStage === 'instructions' && (
            <div className="space-y-4">
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Exam Instructions — {mockConfig.title}
              </h3>
              <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                <li>
                  Question Count:{' '}
                  <strong>{Math.min(mockConfig.questionCount, mockPreviewPool.length)}</strong>{' '}
                  experiment-linked questions balanced across{' '}
                  {mockConfig.components.map((c) => PRACTICAL_EXAM_COMPONENT_LABELS[c]).join(', ')}.
                </li>
                <li>
                  Mode:{' '}
                  <strong>
                    {mockConfig.mode === 'exam'
                      ? 'Timed Examination (answers & explanations remain locked until final submission)'
                      : mockConfig.mode === 'practice'
                      ? 'Practice Mode (hints & immediate checking available)'
                      : 'Revision Mode (focused on previously missed and difficult items)'}
                  </strong>
                  .
                </li>
                <li>
                  Duration:{' '}
                  <strong>
                    {mockConfig.durationMinutes > 0
                      ? `${mockConfig.durationMinutes} minutes (auto-submits when countdown reaches 00:00)`
                      : 'Untimed'}
                  </strong>
                  .
                </li>
                <li>
                  All scores, component accuracies, and mistakes are saved automatically to your local IndexedDB profile.
                </li>
              </ul>

              <div className="flex flex-wrap items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setMockStage('setup')}
                  className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Back to Configuration
                </button>
                <button
                  type="button"
                  onClick={startMockExamSession}
                  className="min-h-[40px] px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Play className="w-4 h-4" />
                  <span>Start Mock Practical Exam</span>
                </button>
              </div>
            </div>
          )}

          {mockStage === 'active' && mockQuestions[mockCurrentIdx] && (
            <div className="space-y-4">
              {/* Exam Top Status Strip */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                    Question {mockCurrentIdx + 1} / {mockQuestions.length}
                  </span>
                  <span className="text-slate-600 dark:text-slate-400 tabular-nums">
                    Answered: {Object.keys(mockDrafts).length} / {mockQuestions.length}
                  </span>
                  {mockConfig.durationMinutes > 0 && (
                    <span
                      className={`px-2.5 py-1 rounded-lg font-mono font-bold tabular-nums inline-flex items-center gap-1 ${
                        mockRemainingSeconds <= 120
                          ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                          : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>{formatClock(mockRemainingSeconds)}</span>
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {confirmEarlyFinish ? (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-amber-700 dark:text-amber-300 font-semibold">
                        Confirm final submit?
                      </span>
                      <button
                        type="button"
                        onClick={() => void finalizeMockExam(false)}
                        className="min-h-[34px] px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold"
                      >
                        Yes, Submit
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmEarlyFinish(false)}
                        className="min-h-[34px] px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-xs"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmEarlyFinish(true)}
                      className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold"
                    >
                      Submit &amp; Finish Exam
                    </button>
                  )}
                </div>
              </div>

              {/* Question Number Navigator */}
              <div className="flex flex-wrap gap-1.5">
                {mockQuestions.map((mq, idx) => {
                  const d = mockDrafts[mq.id];
                  const answered = Boolean(
                    d &&
                      (d.checkedResult ||
                        (typeof d.selectedOptionIndex === 'number' && d.selectedOptionIndex >= 0) ||
                        (d.typedText && d.typedText.trim()) ||
                        (d.calcInput && d.calcInput.trim()) ||
                        (d.procedureOrder && d.procedureOrder.length > 0) ||
                        d.vivaSelfVerdict)
                  );
                  const current = idx === mockCurrentIdx;
                  return (
                    <button
                      key={mq.id}
                      type="button"
                      onClick={() => setMockCurrentIdx(idx)}
                      className={`min-w-[34px] min-h-[34px] px-2 rounded-lg text-xs font-bold tabular-nums border transition-colors ${
                        current
                          ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                          : answered
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-400 text-emerald-800 dark:text-emerald-300'
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              {/* Active Mock Question Body */}
              {(() => {
                const q = mockQuestions[mockCurrentIdx];
                const draft = mockDrafts[q.id] || {};
                const updateDraft = (patch: Partial<ActiveDraftResponse>) =>
                  setMockDrafts((prev) => ({
                    ...prev,
                    [q.id]: { ...prev[q.id], ...patch }
                  }));

                return (
                  <div className="space-y-4 pt-2 border-t border-slate-200 dark:border-slate-800">
                    {renderQuestionHeader(q)}
                    <h4 className="text-base font-bold text-slate-900 dark:text-white leading-snug">
                      {q.prompt}
                    </h4>

                    {q.format === 'spotting' && q.spotting && (
                      <PracticalSpottingCard
                        key={q.id}
                        question={q}
                        hideAnswerUntilSubmit={mockConfig.mode === 'exam'}
                        submittedResult={
                          mockConfig.mode === 'exam' ? null : draft.checkedResult ? {
                            isCorrect: draft.checkedResult.isCorrect,
                            userSummary: draft.checkedResult.summary,
                            feedback: draft.checkedResult.feedback
                          } : null
                        }
                        onSubmitAnswer={(isCorrect, summary, feedback) =>
                          updateDraft({
                            checkedResult: { isCorrect, summary, feedback },
                            typedText: summary
                          })
                        }
                      />
                    )}

                    {q.format === 'procedure_order' && q.procedureOrder && (
                      <PracticalProcedureOrderWidget
                        key={q.id}
                        question={q}
                        submittedResult={
                          mockConfig.mode === 'exam' ? null : draft.checkedResult || null
                        }
                        onSubmitOrder={(order, isCorrect, summary, feedback) =>
                          updateDraft({
                            procedureOrder: order,
                            checkedResult: { isCorrect, summary, feedback }
                          })
                        }
                      />
                    )}

                    {q.format === 'calculation' && q.calculation && (
                      <div className="space-y-3">
                        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1 text-xs">
                          <p className="font-mono font-bold text-slate-900 dark:text-white">
                            {q.calculation.formulaDisplay}
                          </p>
                          <div className="flex flex-wrap gap-3 pt-1">
                            {q.calculation.givenParameters.map((gp, i) => (
                              <span key={i} className="text-slate-700 dark:text-slate-300">
                                {gp.label}:{' '}
                                <strong className="font-mono">
                                  {gp.value} {gp.unit}
                                </strong>
                              </span>
                            ))}
                          </div>
                        </div>

                        <label className="block space-y-1 text-xs">
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            Enter {q.calculation.targetLabel} ({q.calculation.targetUnit || 'value'})
                          </span>
                          <input
                            type="number"
                            step="any"
                            value={draft.calcInput || ''}
                            onChange={(e) => updateDraft({ calcInput: e.target.value })}
                            placeholder="Enter numeric calculation result"
                            className="w-full max-w-sm min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm font-mono text-slate-900 dark:text-white"
                          />
                        </label>

                        {mockConfig.mode !== 'exam' && (
                          <div className="space-y-2">
                            <button
                              type="button"
                              disabled={!draft.calcInput?.trim()}
                              onClick={() => {
                                const res = evaluateExamCalculationQuestion(
                                  q,
                                  draft.calcInput,
                                  'practice'
                                );
                                if (res) {
                                  updateDraft({
                                    checkedResult: {
                                      isCorrect: res.isWithinTolerance,
                                      summary: `${draft.calcInput} ${res.unit}`.trim(),
                                      feedback: res.feedback,
                                      accuracyPct:
                                        res.percentError !== null
                                          ? Math.max(0, Math.round(100 - res.percentError))
                                          : null
                                    }
                                  });
                                }
                              }}
                              className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold"
                            >
                              Check Calculation
                            </button>
                            {draft.checkedResult && (
                              <div
                                className={`p-3 rounded-xl border text-xs ${
                                  draft.checkedResult.isCorrect
                                    ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                                    : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200'
                                }`}
                              >
                                <p className="font-bold">{draft.checkedResult.feedback}</p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {(q.format === 'mcq' || q.format === 'procedure_decision') && q.options && (
                      <div className="grid grid-cols-1 gap-2">
                        {q.options.map((opt, idx) => {
                          const picked = draft.selectedOptionIndex === idx;
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => updateDraft({ selectedOptionIndex: idx })}
                              className={`p-3 rounded-xl border text-left text-xs sm:text-sm transition-colors ${
                                picked
                                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 font-semibold text-emerald-900 dark:text-emerald-200'
                                  : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200'
                              }`}
                            >
                              {String.fromCharCode(65 + idx)}. {opt}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {q.format === 'viva_qa' && (
                      <div className="space-y-3">
                        <label className="block space-y-1 text-xs">
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            Written Viva Response (evaluated on submission against key scientific concepts)
                          </span>
                          <textarea
                            rows={3}
                            value={draft.typedText || ''}
                            onChange={(e) => updateDraft({ typedText: e.target.value })}
                            placeholder="Write your scientific explanation / viva defense..."
                            className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white"
                          />
                        </label>
                        {mockConfig.mode !== 'exam' && (
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => updateDraft({ vivaSelfVerdict: 'correct' })}
                              className={`min-h-[34px] px-3 py-1 rounded-lg border text-xs font-semibold ${
                                draft.vivaSelfVerdict === 'correct'
                                  ? 'bg-emerald-600 border-emerald-600 text-white'
                                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              Self-Mark: Confident
                            </button>
                            <button
                              type="button"
                              onClick={() => updateDraft({ vivaSelfVerdict: 'incorrect' })}
                              className={`min-h-[34px] px-3 py-1 rounded-lg border text-xs font-semibold ${
                                draft.vivaSelfVerdict === 'incorrect'
                                  ? 'bg-rose-600 border-rose-600 text-white'
                                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              Self-Mark: Needs Review
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-2">
                      <button
                        type="button"
                        disabled={mockCurrentIdx === 0}
                        onClick={() => setMockCurrentIdx((i) => Math.max(0, i - 1))}
                        className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 disabled:opacity-40 text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Previous</span>
                      </button>
                      <button
                        type="button"
                        disabled={mockCurrentIdx >= mockQuestions.length - 1}
                        onClick={() =>
                          setMockCurrentIdx((i) => Math.min(mockQuestions.length - 1, i + 1))
                        }
                        className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-slate-900 dark:bg-white disabled:opacity-40 text-white dark:text-slate-900 text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <span>Next Question</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {mockStage === 'results' && mockAttemptResult && (
            <div className="space-y-5">
              <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                    <Award className="w-4 h-4" />
                    <span>
                      {mockAttemptResult.timedOut ? 'Time Expired — Auto-Submitted' : 'Mock Practical Exam Completed'}
                    </span>
                  </p>
                  <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">
                    {mockAttemptResult.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {mockAttemptResult.correctCount} correct · {mockAttemptResult.incorrectCount}{' '}
                    incorrect · {mockAttemptResult.skippedCount} skipped · Duration:{' '}
                    {formatClock(mockAttemptResult.durationSecondsSpent)}
                  </p>
                </div>

                <div className="text-left sm:text-right">
                  <p className="text-3xl font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {mockAttemptResult.scorePct}%
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {mockAttemptResult.correctCount} / {mockAttemptResult.totalQuestions}
                  </p>
                </div>
              </div>

              {/* Component Breakdown */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                {ALL_COMPONENTS.map((comp) => {
                  const b = mockAttemptResult.componentBreakdown[comp];
                  return (
                    <div
                      key={comp}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
                    >
                      <p className="font-semibold text-slate-700 dark:text-slate-300">
                        {PRACTICAL_EXAM_COMPONENT_LABELS[comp]}
                      </p>
                      <p className="text-lg font-extrabold text-slate-900 dark:text-white tabular-nums mt-1">
                        {b.accuracyPct !== null ? `${b.accuracyPct}%` : '—'}
                      </p>
                      <p className="text-slate-500 dark:text-slate-400 tabular-nums">
                        {b.correct}/{b.total}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setReviewMistakesOnly((v) => !v)}
                    className={`min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-semibold ${
                      reviewMistakesOnly
                        ? 'bg-rose-600 border-rose-600 text-white'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {reviewMistakesOnly ? 'Showing Mistakes & Skipped Only' : 'Filter Mistakes & Skipped'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubMode('revision')}
                    className="min-h-[36px] px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 text-xs font-semibold"
                  >
                    Practice Mistakes in Revision Mode
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setMockStage('setup')}
                  className="min-h-[38px] px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                >
                  Configure New Mock Exam
                </button>
              </div>

              {/* Per-question Submission Review */}
              <div className="space-y-3">
                {mockAttemptResult.submissions.map((sub, idx) => {
                  if (reviewMistakesOnly && sub.outcome === 'correct') return null;
                  const q = mockQuestions[idx];
                  if (!q) return null;
                  return (
                    <div
                      key={sub.questionId}
                      className={`p-4 rounded-xl border text-xs space-y-2 ${
                        sub.outcome === 'correct'
                          ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800'
                          : sub.outcome === 'incorrect'
                          ? 'bg-rose-50/50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-800'
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-slate-900 dark:text-white">
                          Q{idx + 1}. {q.subjectCode} · {PRACTICAL_EXAM_CATEGORY_LABELS[q.category]}
                        </span>
                        <span className="font-bold uppercase">{sub.outcome}</span>
                      </div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">{q.prompt}</p>
                      <p>
                        <strong>Your Response:</strong> {sub.userAnswerSummary} ·{' '}
                        <strong>Expected:</strong> {sub.expectedSummary}
                      </p>
                      <p className="text-slate-700 dark:text-slate-300">{q.explanation}</p>
                      {renderSourceAndLinks(q)}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      {/* ==================== 7. TARGETED REVISION MODE ==================== */}
      {subMode === 'revision' && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <select
                value={revFilter}
                onChange={(e) => {
                  setRevFilter(e.target.value as 'all' | 'incorrect' | 'flagged');
                  setRevIndex(0);
                  setRevShowAnswer(false);
                  setRevShowHint(false);
                }}
                aria-label="Filter revision queue"
                className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200"
              >
                <option value="all">All Revision Items ({revisionQuestions.length})</option>
                <option value="incorrect">Previously Incorrect / Skipped</option>
                <option value="flagged">Flagged as Difficult</option>
              </select>
            </div>

            {revisionQuestions.length > 0 && (
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 tabular-nums">
                Revision Item {Math.min(revIndex + 1, revisionQuestions.length)} of{' '}
                {revisionQuestions.length}
              </span>
            )}
          </div>

          {!activeRevQ ? (
            <div className="p-8 text-center space-y-2">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Your revision queue is currently empty for the selected filters.
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Items you miss, skip, or flag as difficult during Viva, Spotting, Procedure, Calculation, or Mock Exams appear here automatically.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {renderQuestionHeader(activeRevQ)}
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {activeRevQ.prompt}
              </h3>

              {activeRevQ.format === 'spotting' && activeRevQ.spotting ? (
                <PracticalSpottingCard
                  key={`rev_${activeRevQ.id}`}
                  question={activeRevQ}
                  hideAnswerUntilSubmit={false}
                  submittedResult={
                    revDrafts[activeRevQ.id]?.checkedResult
                      ? {
                          isCorrect: revDrafts[activeRevQ.id].checkedResult!.isCorrect,
                          userSummary: revDrafts[activeRevQ.id].checkedResult!.summary,
                          feedback: revDrafts[activeRevQ.id].checkedResult!.feedback
                        }
                      : null
                  }
                  onSubmitAnswer={async (isCorrect, userSummary, feedback) => {
                    setRevDrafts((p) => ({
                      ...p,
                      [activeRevQ.id]: { checkedResult: { isCorrect, summary: userSummary, feedback } }
                    }));
                    await handleRecordOutcome(
                      activeRevQ,
                      isCorrect ? 'correct' : 'incorrect',
                      userSummary
                    );
                  }}
                />
              ) : activeRevQ.format === 'procedure_order' && activeRevQ.procedureOrder ? (
                <PracticalProcedureOrderWidget
                  key={`rev_${activeRevQ.id}`}
                  question={activeRevQ}
                  submittedResult={revDrafts[activeRevQ.id]?.checkedResult || null}
                  onSubmitOrder={async (_order, isCorrect, summary, feedback) => {
                    setRevDrafts((p) => ({
                      ...p,
                      [activeRevQ.id]: { checkedResult: { isCorrect, summary, feedback } }
                    }));
                    await handleRecordOutcome(
                      activeRevQ,
                      isCorrect ? 'correct' : 'incorrect',
                      summary
                    );
                  }}
                />
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setRevShowHint((v) => !v)}
                      className="min-h-[36px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                    >
                      {revShowHint ? 'Hide Hint' : 'Show Hint'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setRevShowAnswer((v) => !v)}
                      className="min-h-[36px] px-4 py-1.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold"
                    >
                      {revShowAnswer ? 'Hide Answer' : 'Reveal Answer & Concept'}
                    </button>
                  </div>

                  {revShowHint && (
                    <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200">
                      <strong>Hint:</strong> {activeRevQ.hint}
                    </div>
                  )}

                  {revShowAnswer && (
                    <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs space-y-1.5">
                      <p className="font-bold text-sm text-slate-900 dark:text-white">
                        {activeRevQ.answerText}
                      </p>
                      <p className="text-slate-700 dark:text-slate-200">{activeRevQ.explanation}</p>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await handleRecordOutcome(activeRevQ, 'correct', 'Revised and mastered');
                        setRevShowAnswer(false);
                        setRevShowHint(false);
                        setRevIndex((i) => (i + 1) % revisionQuestions.length);
                      }}
                      className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                    >
                      Mark Mastered &amp; Next
                    </button>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setRevShowAnswer(false);
                    setRevShowHint(false);
                    setRevIndex((i) => (i - 1 + revisionQuestions.length) % revisionQuestions.length);
                  }}
                  className="min-h-[36px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                >
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRevShowAnswer(false);
                    setRevShowHint(false);
                    setRevIndex((i) => (i + 1) % revisionQuestions.length);
                  }}
                  className="min-h-[36px] px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold"
                >
                  Next Item
                </button>
              </div>

              {renderSourceAndLinks(activeRevQ)}
            </div>
          )}
        </section>
      )}

      {/* ==================== 8. PERFORMANCE ANALYTICS ==================== */}
      {subMode === 'analytics' && (
        <div className="space-y-5">
          {!analytics.hasSufficientData && (
            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs sm:text-sm text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <strong>Minimum Data Notice:</strong> Only {analytics.totalAttemptsAcrossAllRuns} question
                attempts recorded so far. Attempt at least {analytics.minimumSampleThreshold} questions across
                Viva, Spotting, Procedure, Calculation, or Mock Exams before automated weakness flagging activates.
              </div>
            </div>
          )}

          {/* Component Accuracy */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Component-Wise Performance Accuracy
              </h3>
              {confirmResetAnalytics ? (
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-rose-700 dark:text-rose-300 font-semibold">
                    Reset all P5.6 exam history?
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      const cleared = await resetPracticalExamState();
                      setExamState(cleared);
                      setConfirmResetAnalytics(false);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold"
                  >
                    Confirm Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmResetAnalytics(false)}
                    className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmResetAnalytics(true)}
                  className="min-h-[34px] px-3 py-1 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 inline-flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Reset Progress</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {ALL_COMPONENTS.map((comp) => {
                const stat = analytics.componentPerformance[comp];
                const pct = stat.accuracyPct ?? 0;
                return (
                  <div
                    key={comp}
                    className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {PRACTICAL_EXAM_COMPONENT_LABELS[comp]}
                      </span>
                      <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                        {stat.accuracyPct !== null ? `${stat.accuracyPct}%` : '—'} ({stat.correct}/
                        {stat.attempts})
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 dark:bg-emerald-500"
                        style={{ width: `${stat.accuracyPct !== null ? pct : 0}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Weakness Recommendations */}
          {analytics.weaknessRecommendations.length > 0 && (
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Target className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                <span>Targeted Weakness Recommendations</span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {analytics.weaknessRecommendations.map((w) => (
                  <div
                    key={w.id}
                    className="p-4 rounded-xl bg-rose-50/40 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-800/70 space-y-2 text-xs"
                  >
                    <p className="font-bold text-sm text-slate-900 dark:text-white">{w.title}</p>
                    <p className="font-semibold text-rose-700 dark:text-rose-300">{w.subtitle}</p>
                    <p className="text-slate-700 dark:text-slate-300">{w.reason}</p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {w.catalogEntryId && (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenPracticalSection(w.catalogEntryId!, w.recommendedSection, 'learn')
                          }
                          className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold"
                        >
                          Open Lab Section
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setSubMode('revision')}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 font-semibold"
                      >
                        Go to Revision Queue
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Subject & Experiment Breakdown */}
          {(analytics.subjectPerformance.length > 0 || analytics.experimentPerformance.length > 0) && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {analytics.subjectPerformance.length > 0 && (
                <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Subject-Wise Accuracy
                  </h3>
                  <div className="space-y-2">
                    {analytics.subjectPerformance.map((sp) => (
                      <div
                        key={sp.subjectCode}
                        className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 dark:text-white truncate">
                            {sp.subjectCode} — {sp.subjectTitle}
                          </p>
                          <p className="text-slate-500 dark:text-slate-400">
                            {sp.correct}/{sp.attempts} correct
                          </p>
                        </div>
                        <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums shrink-0">
                          {sp.accuracyPct !== null ? `${sp.accuracyPct}%` : '—'}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {analytics.experimentPerformance.length > 0 && (
                <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Experiment-Level Accuracy
                  </h3>
                  <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                    {analytics.experimentPerformance.slice(0, 12).map((ep) => (
                      <div
                        key={ep.catalogEntryId}
                        className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 dark:text-white truncate">
                            {ep.experimentTitle}
                          </p>
                          <p className="text-slate-500 dark:text-slate-400">
                            {ep.subjectCode} · {ep.correct}/{ep.attempts} correct
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                            {ep.accuracyPct !== null ? `${ep.accuracyPct}%` : '—'}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onOpenPracticalSection(ep.catalogEntryId, 'overview', 'learn')
                            }
                            className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
                          >
                            Manual
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}

          {/* Recent Mock Exam Score Trend */}
          {analytics.recentAttemptsTrend.length > 0 && (
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Recent Mock Practical Exam Trend
              </h3>
              <div className="space-y-2">
                {analytics.recentAttemptsTrend.map((t) => (
                  <div
                    key={t.attemptId}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white">{t.label}</span>
                      <span className="ml-2 text-slate-500 dark:text-slate-400">
                        {t.dateLabel} · {t.totalQuestions} Qs · {t.mode}
                      </span>
                    </div>
                    <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                      {t.scorePct}%
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
