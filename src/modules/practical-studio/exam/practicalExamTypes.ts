import { PracticalSemesterId } from '../../coverage-analyzer/practicalTypes';
import { ParameterValue } from '../../interactive-experiments/types';
import { SimulationCalculationKind } from '../simulation/practicalSimulationTypes';
import { InteractiveAnnotation } from '../../visual-library/academicTypes';
import { PracticalSectionKey } from '../types';

export type PracticalExamCategory =
  | 'viva'
  | 'principle_theory'
  | 'apparatus_id'
  | 'instrument_id'
  | 'procedure'
  | 'reagent_id'
  | 'observation'
  | 'calculation'
  | 'result_interpretation'
  | 'precautions_safety'
  | 'troubleshooting'
  | 'applications'
  | 'pharmaceutical_significance';

export const PRACTICAL_EXAM_CATEGORY_LABELS: Record<PracticalExamCategory, string> = {
  viva: 'Viva Voce',
  principle_theory: 'Principle & Theory',
  apparatus_id: 'Apparatus Identification',
  instrument_id: 'Instrument Identification',
  procedure: 'Procedure & Sequencing',
  reagent_id: 'Reagent & Chemical ID',
  observation: 'Observation Analysis',
  calculation: 'Practical Calculations',
  result_interpretation: 'Result Interpretation',
  precautions_safety: 'Precautions & Safety',
  troubleshooting: 'Troubleshooting',
  applications: 'Applications',
  pharmaceutical_significance: 'Pharmaceutical Significance'
};

export type PracticalExamDifficulty = 'easy' | 'moderate' | 'difficult';

export type PracticalExamFormat =
  | 'viva_qa'
  | 'mcq'
  | 'spotting'
  | 'procedure_order'
  | 'procedure_decision'
  | 'calculation';

export type PracticalExamComponent =
  | 'viva'
  | 'spotting'
  | 'procedure'
  | 'calculation'
  | 'observation'
  | 'result_interpretation';

export const PRACTICAL_EXAM_COMPONENT_LABELS: Record<PracticalExamComponent, string> = {
  viva: 'Viva & Conceptual',
  spotting: 'Image-Based Spotting',
  procedure: 'Procedure & Setup',
  calculation: 'Calculations',
  observation: 'Observations',
  result_interpretation: 'Result & Interpretation'
};

export type QuestionSourceTier =
  | 'uploaded_pdf'
  | 'official_syllabus'
  | 'reference_book'
  | 'verified_practical_content'
  | 'academic_reconstruction';

export const QUESTION_SOURCE_TIER_LABELS: Record<QuestionSourceTier, string> = {
  uploaded_pdf: 'Uploaded Textbook PDF',
  official_syllabus: 'Official PCI Syllabus',
  reference_book: 'Academic Reference Book',
  verified_practical_content: 'Verified Practical Module',
  academic_reconstruction: 'Reconstructed Academic Content'
};

export interface PracticalExamSourceMeta {
  tier: QuestionSourceTier;
  citation: string;
  isReconstructed: boolean;
  bookId?: string | null;
  pageNumber?: number | null;
}

export interface SpottingQuestionPayload {
  visualId: string;
  imageUrl: string;
  title: string;
  specimenCategory: string;
  acceptAnswers: string[];
  options: string[];
  correctOptionIndex: number;
  annotations: InteractiveAnnotation[];
  labeledByDefault: boolean;
  attribution: string;
  license: string;
  sourceName: string;
}

export interface ProcedureOrderPayload {
  canonicalSteps: string[];
  initialShuffledOrder: number[]; // indices into canonicalSteps
  stepRationale: string;
}

export interface CalculationQuestionPayload {
  simulationId: string;
  calculationKind: SimulationCalculationKind;
  formulaDisplay: string;
  variableDefinitions: string;
  givenParameters: Array<{ label: string; value: string; unit: string }>;
  simParams: Record<string, ParameterValue>;
  targetLabel: string;
  targetUnit: string;
  tolerancePct: number;
  mistakeGuidance: string;
}

export interface PracticalExamQuestion {
  id: string;
  dedupeKey: string;
  catalogEntryId: string;
  experimentId: string;
  experimentTitle: string;
  semesterId: PracticalSemesterId;
  semesterLabel: string;
  subjectCode: string;
  subjectTitle: string;
  recommendedSection: PracticalSectionKey;
  category: PracticalExamCategory;
  component: PracticalExamComponent;
  format: PracticalExamFormat;
  difficulty: PracticalExamDifficulty;
  prompt: string;
  hint: string;
  answerText: string;
  explanation: string;
  options?: string[];
  correctIndex?: number;
  spotting?: SpottingQuestionPayload;
  procedureOrder?: ProcedureOrderPayload;
  calculation?: CalculationQuestionPayload;
  source: PracticalExamSourceMeta;
  inStudentNotebook: boolean;
}

export type PracticalExamStudyMode =
  | 'dashboard'
  | 'viva'
  | 'spotting'
  | 'procedure'
  | 'calculation'
  | 'mock_exam'
  | 'revision'
  | 'analytics';

export type QuestionAttemptOutcome = 'correct' | 'incorrect' | 'skipped';

export interface QuestionPerformanceStat {
  questionId: string;
  catalogEntryId: string;
  subjectCode: string;
  category: PracticalExamCategory;
  component: PracticalExamComponent;
  attempts: number;
  correctCount: number;
  incorrectCount: number;
  skippedCount: number;
  flaggedDifficult: boolean;
  lastOutcome: QuestionAttemptOutcome;
  lastAttemptAt: number;
  lastUserAnswer?: string;
}

export interface ExamAnswerSubmission {
  questionId: string;
  outcome: QuestionAttemptOutcome;
  userAnswerSummary: string;
  expectedSummary: string;
  isAutoGraded: boolean;
  accuracyPct?: number | null;
}

export interface MockExamConfig {
  title: string;
  mode: 'practice' | 'exam' | 'revision';
  semesterId: PracticalSemesterId | 'all';
  subjectCode: string | 'all';
  catalogEntryId: string | 'all';
  difficulty: PracticalExamDifficulty | 'all';
  components: PracticalExamComponent[];
  questionCount: number;
  durationMinutes: number; // 0 = untimed
}

export interface ExamAttemptRecord {
  attemptId: string;
  title: string;
  mode: 'practice' | 'exam' | 'revision' | 'viva' | 'spotting' | 'calculation' | 'procedure';
  startedAt: number;
  submittedAt: number;
  durationSecondsSpent: number;
  timedOut: boolean;
  semesterId: PracticalSemesterId | 'all';
  subjectCode: string | 'all';
  totalQuestions: number;
  attemptedCount: number;
  correctCount: number;
  incorrectCount: number;
  skippedCount: number;
  scorePct: number;
  componentBreakdown: Record<
    PracticalExamComponent,
    { total: number; correct: number; accuracyPct: number | null }
  >;
  submissions: ExamAnswerSubmission[];
}

export interface PracticalExamPersistedState {
  questionStats: Record<string, QuestionPerformanceStat>;
  attempts: ExamAttemptRecord[];
  updatedAt: number;
  schemaVersion: 1;
}

export interface WeaknessRecommendation {
  id: string;
  scope: 'experiment' | 'subject' | 'category';
  title: string;
  subtitle: string;
  catalogEntryId?: string;
  subjectCode?: string;
  recommendedSection: PracticalSectionKey;
  attempts: number;
  accuracyPct: number;
  reason: string;
}

export interface PracticalExamAnalyticsSummary {
  totalQuestionsAttempted: number;
  totalAttemptsAcrossAllRuns: number;
  totalCorrect: number;
  totalIncorrect: number;
  totalSkipped: number;
  overallAccuracyPct: number | null;
  hasSufficientData: boolean;
  minimumSampleThreshold: number;
  componentPerformance: Record<
    PracticalExamComponent,
    { attempts: number; correct: number; accuracyPct: number | null }
  >;
  categoryPerformance: Array<{
    category: PracticalExamCategory;
    label: string;
    attempts: number;
    correct: number;
    accuracyPct: number | null;
  }>;
  subjectPerformance: Array<{
    subjectCode: string;
    subjectTitle: string;
    attempts: number;
    correct: number;
    accuracyPct: number | null;
  }>;
  experimentPerformance: Array<{
    catalogEntryId: string;
    experimentTitle: string;
    subjectCode: string;
    attempts: number;
    correct: number;
    accuracyPct: number | null;
  }>;
  recentAttemptsTrend: Array<{
    attemptId: string;
    label: string;
    dateLabel: string;
    scorePct: number;
    totalQuestions: number;
    mode: ExamAttemptRecord['mode'];
  }>;
  weaknessRecommendations: WeaknessRecommendation[];
  revisionQueueCount: number;
}
