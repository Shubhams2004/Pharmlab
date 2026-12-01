import { PRACTICAL_CATALOG_ENTRIES } from '../../coverage-analyzer/practicalCatalog';
import {
  PRACTICAL_EXAM_CATEGORY_LABELS,
  PracticalExamAnalyticsSummary,
  PracticalExamCategory,
  PracticalExamComponent,
  PracticalExamPersistedState,
  PracticalExamQuestion,
  WeaknessRecommendation
} from './practicalExamTypes';

const MINIMUM_SAMPLE_THRESHOLD = 3;
const MIN_WEAKNESS_GROUP_ATTEMPTS = 2;

export function computePracticalExamAnalytics(
  state: PracticalExamPersistedState,
  bank: PracticalExamQuestion[]
): PracticalExamAnalyticsSummary {
  const statsList = Object.values(state.questionStats);
  const questionById = new Map(bank.map((q) => [q.id, q]));
  const catalogById = new Map(PRACTICAL_CATALOG_ENTRIES.map((e) => [e.id, e]));

  let totalAttemptsAcrossAllRuns = 0;
  let totalCorrect = 0;
  let totalIncorrect = 0;
  let totalSkipped = 0;

  const compAgg: Record<PracticalExamComponent, { attempts: number; correct: number }> = {
    viva: { attempts: 0, correct: 0 },
    spotting: { attempts: 0, correct: 0 },
    procedure: { attempts: 0, correct: 0 },
    calculation: { attempts: 0, correct: 0 },
    observation: { attempts: 0, correct: 0 },
    result_interpretation: { attempts: 0, correct: 0 }
  };

  const catAgg = new Map<PracticalExamCategory, { attempts: number; correct: number }>();
  const subjAgg = new Map<string, { subjectTitle: string; attempts: number; correct: number }>();
  const expAgg = new Map<
    string,
    { experimentTitle: string; subjectCode: string; attempts: number; correct: number }
  >();

  let revisionQueueCount = 0;

  for (const st of statsList) {
    if (st.incorrectCount > 0 || st.skippedCount > 0 || st.flaggedDifficult) {
      revisionQueueCount += 1;
    }

    totalAttemptsAcrossAllRuns += st.attempts;
    totalCorrect += st.correctCount;
    totalIncorrect += st.incorrectCount;
    totalSkipped += st.skippedCount;

    if (compAgg[st.component]) {
      compAgg[st.component].attempts += st.attempts;
      compAgg[st.component].correct += st.correctCount;
    }

    const cPrev = catAgg.get(st.category) || { attempts: 0, correct: 0 };
    cPrev.attempts += st.attempts;
    cPrev.correct += st.correctCount;
    catAgg.set(st.category, cPrev);

    const entry = catalogById.get(st.catalogEntryId);
    const q = questionById.get(st.questionId);
    const subjTitle = entry?.subjectTitle || q?.subjectTitle || st.subjectCode;
    const sPrev = subjAgg.get(st.subjectCode) || { subjectTitle: subjTitle, attempts: 0, correct: 0 };
    sPrev.attempts += st.attempts;
    sPrev.correct += st.correctCount;
    subjAgg.set(st.subjectCode, sPrev);

    const expTitle = entry?.syllabusExperimentTitle || q?.experimentTitle || st.catalogEntryId;
    const ePrev = expAgg.get(st.catalogEntryId) || {
      experimentTitle: expTitle,
      subjectCode: st.subjectCode,
      attempts: 0,
      correct: 0
    };
    ePrev.attempts += st.attempts;
    ePrev.correct += st.correctCount;
    expAgg.set(st.catalogEntryId, ePrev);
  }

  const uniqueAttempted = statsList.filter((s) => s.attempts > 0).length;
  const hasSufficientData = totalAttemptsAcrossAllRuns >= MINIMUM_SAMPLE_THRESHOLD;
  const overallAccuracyPct =
    totalAttemptsAcrossAllRuns > 0
      ? Math.round((totalCorrect / totalAttemptsAcrossAllRuns) * 100)
      : null;

  const componentPerformance = {
    viva: {
      attempts: compAgg.viva.attempts,
      correct: compAgg.viva.correct,
      accuracyPct:
        compAgg.viva.attempts > 0
          ? Math.round((compAgg.viva.correct / compAgg.viva.attempts) * 100)
          : null
    },
    spotting: {
      attempts: compAgg.spotting.attempts,
      correct: compAgg.spotting.correct,
      accuracyPct:
        compAgg.spotting.attempts > 0
          ? Math.round((compAgg.spotting.correct / compAgg.spotting.attempts) * 100)
          : null
    },
    procedure: {
      attempts: compAgg.procedure.attempts,
      correct: compAgg.procedure.correct,
      accuracyPct:
        compAgg.procedure.attempts > 0
          ? Math.round((compAgg.procedure.correct / compAgg.procedure.attempts) * 100)
          : null
    },
    calculation: {
      attempts: compAgg.calculation.attempts,
      correct: compAgg.calculation.correct,
      accuracyPct:
        compAgg.calculation.attempts > 0
          ? Math.round((compAgg.calculation.correct / compAgg.calculation.attempts) * 100)
          : null
    },
    observation: {
      attempts: compAgg.observation.attempts,
      correct: compAgg.observation.correct,
      accuracyPct:
        compAgg.observation.attempts > 0
          ? Math.round((compAgg.observation.correct / compAgg.observation.attempts) * 100)
          : null
    },
    result_interpretation: {
      attempts: compAgg.result_interpretation.attempts,
      correct: compAgg.result_interpretation.correct,
      accuracyPct:
        compAgg.result_interpretation.attempts > 0
          ? Math.round(
              (compAgg.result_interpretation.correct / compAgg.result_interpretation.attempts) * 100
            )
          : null
    }
  };

  const categoryPerformance = Array.from(catAgg.entries())
    .map(([category, v]) => ({
      category,
      label: PRACTICAL_EXAM_CATEGORY_LABELS[category],
      attempts: v.attempts,
      correct: v.correct,
      accuracyPct: v.attempts > 0 ? Math.round((v.correct / v.attempts) * 100) : null
    }))
    .sort((a, b) => b.attempts - a.attempts);

  const subjectPerformance = Array.from(subjAgg.entries())
    .map(([subjectCode, v]) => ({
      subjectCode,
      subjectTitle: v.subjectTitle,
      attempts: v.attempts,
      correct: v.correct,
      accuracyPct: v.attempts > 0 ? Math.round((v.correct / v.attempts) * 100) : null
    }))
    .sort((a, b) => b.attempts - a.attempts);

  const experimentPerformance = Array.from(expAgg.entries())
    .map(([catalogEntryId, v]) => ({
      catalogEntryId,
      experimentTitle: v.experimentTitle,
      subjectCode: v.subjectCode,
      attempts: v.attempts,
      correct: v.correct,
      accuracyPct: v.attempts > 0 ? Math.round((v.correct / v.attempts) * 100) : null
    }))
    .sort((a, b) => (a.accuracyPct ?? 100) - (b.accuracyPct ?? 100));

  const recentAttemptsTrend = [...state.attempts]
    .slice(0, 12)
    .reverse()
    .map((att) => ({
      attemptId: att.attemptId,
      label: att.title,
      dateLabel: new Date(att.submittedAt).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric'
      }),
      scorePct: att.scorePct,
      totalQuestions: att.totalQuestions,
      mode: att.mode
    }));

  // Guard against misleading weakness flags when data is insufficient
  const weaknessRecommendations: WeaknessRecommendation[] = [];
  if (hasSufficientData) {
    for (const exp of experimentPerformance) {
      if (
        exp.attempts >= MIN_WEAKNESS_GROUP_ATTEMPTS &&
        exp.accuracyPct !== null &&
        exp.accuracyPct < 70
      ) {
        weaknessRecommendations.push({
          id: `weak_exp_${exp.catalogEntryId}`,
          scope: 'experiment',
          title: exp.experimentTitle,
          subtitle: `${exp.subjectCode} · ${exp.correct}/${exp.attempts} correct (${exp.accuracyPct}%)`,
          catalogEntryId: exp.catalogEntryId,
          subjectCode: exp.subjectCode,
          recommendedSection: 'procedure',
          attempts: exp.attempts,
          accuracyPct: exp.accuracyPct,
          reason: `Accuracy (${exp.accuracyPct}%) is below 70% across ${exp.attempts} attempts. Revisit the Practical Manual steps, calculations, and viva bank.`
        });
      }
    }

    for (const cat of categoryPerformance) {
      if (
        cat.attempts >= MIN_WEAKNESS_GROUP_ATTEMPTS &&
        cat.accuracyPct !== null &&
        cat.accuracyPct < 70
      ) {
        const recSection =
          cat.category === 'calculation'
            ? 'calculations'
            : cat.category === 'apparatus_id' || cat.category === 'instrument_id'
            ? 'setup'
            : cat.category === 'observation'
            ? 'observations'
            : cat.category === 'result_interpretation'
            ? 'result'
            : cat.category === 'procedure' || cat.category === 'precautions_safety'
            ? 'procedure'
            : 'theory';
        weaknessRecommendations.push({
          id: `weak_cat_${cat.category}`,
          scope: 'category',
          title: cat.label,
          subtitle: `Question Category · ${cat.correct}/${cat.attempts} correct (${cat.accuracyPct}%)`,
          recommendedSection: recSection,
          attempts: cat.attempts,
          accuracyPct: cat.accuracyPct,
          reason: `Category accuracy is ${cat.accuracyPct}%. Practice targeted ${cat.label.toLowerCase()} items in Revision Mode.`
        });
      }
    }
  }

  return {
    totalQuestionsAttempted: uniqueAttempted,
    totalAttemptsAcrossAllRuns,
    totalCorrect,
    totalIncorrect,
    totalSkipped,
    overallAccuracyPct,
    hasSufficientData,
    minimumSampleThreshold: MINIMUM_SAMPLE_THRESHOLD,
    componentPerformance,
    categoryPerformance,
    subjectPerformance,
    experimentPerformance,
    recentAttemptsTrend,
    weaknessRecommendations: weaknessRecommendations.slice(0, 8),
    revisionQueueCount
  };
}
