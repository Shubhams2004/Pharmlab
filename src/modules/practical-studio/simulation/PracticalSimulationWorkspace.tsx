import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Box,
  Calculator,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Eye,
  FlaskConical,
  HelpCircle,
  Lock,
  Play,
  Plus,
  RotateCcw,
  Save,
  ShieldAlert,
  Sliders,
  Sparkles,
  Trash2
} from 'lucide-react';
import { useLibraryNavigation } from '../../../context/LibraryNavigationContext';
import Experiment3DStage from '../../interactive-experiments/Experiment3DStage';
import { INTERACTIVE_EXPERIMENTS } from '../../interactive-experiments/experiments';
import SimulationChart from '../../interactive-experiments/SimulationChart';
import { ParameterValue } from '../../interactive-experiments/types';
import { BUILT_IN_VISUALS } from '../../visual-library/builtInVisuals';
import PracticalSimulationBenchVisualizer from './PracticalSimulationBenchVisualizer';
import {
  getSimulationProgressSync,
  recordSimulationActivity,
  resetSimulationProgressSync,
  saveSimulationProgressSync,
  syncSimulationObservationToNotebook
} from './practicalSimulationDb';
import {
  exportSimObservationsCsv,
  exportSimObservationsJson,
  ExportableObservationEntry,
  getDefaultSimParams,
  runPracticalSimulation,
  SetupValidationResult,
  StepValidationResult,
  validateSetupSelection,
  validateStepExecution,
  verifyStudentCalculation
} from './practicalSimulationRunner';
import {
  ObservationDataOrigin,
  PracticalSimulationProgressRecord,
  PracticalSimulationSpec,
  SIMULATION_DOMAIN_META,
  SIMULATION_WORKFLOW_STAGES,
  SimulationLearningMode,
  SimulationSavedObservationRecord,
  SimulationWorkflowStage
} from './practicalSimulationTypes';

interface Props {
  spec: PracticalSimulationSpec;
  initialMode?: SimulationLearningMode;
  onBackToManual?: () => void;
  onOpenLibrary?: () => void;
  onProgressUpdated?: (record: PracticalSimulationProgressRecord) => void;
}

const ORIGIN_BADGE_META: Record<
  ObservationDataOrigin,
  { label: string; className: string; description: string }
> = {
  simulated: {
    label: 'Simulated Run Data',
    className: 'bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-800',
    description: 'Generated deterministically by the P5.4 mathematical/process model.'
  },
  student_entered: {
    label: 'Student-Entered Bench Data',
    className: 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800',
    description: 'Entered manually by the student during practical lab execution.'
  },
  illustrative: {
    label: 'Illustrative Example Only',
    className: 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    description: 'Sample demonstration values provided strictly to clarify format — not your live run.'
  },
  reference: {
    label: 'Pharmacopoeial / Textbook Reference',
    className: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700',
    description: 'Published reference benchmarks from IP/USP/standard textbooks.'
  }
};

function triggerBlobDownload(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function PracticalSimulationWorkspace({
  spec,
  initialMode = 'guided',
  onBackToManual,
  onOpenLibrary,
  onProgressUpdated
}: Props) {
  const { openVisualLibrary, openAsset3DEngine } = useLibraryNavigation();

  const [mode, setMode] = useState<SimulationLearningMode>(initialMode);
  const [stage, setStage] = useState<SimulationWorkflowStage>('prepare');
  const [progress, setProgress] = useState<PracticalSimulationProgressRecord>(() =>
    getSimulationProgressSync(spec.id, spec.catalogEntryId)
  );

  // Parameters & Live Simulation State
  const [params, setParams] = useState<Record<string, ParameterValue>>(() =>
    getDefaultSimParams(spec, initialMode)
  );
  const [simResult, setSimResult] = useState(() =>
    runPracticalSimulation(spec, getDefaultSimParams(spec, initialMode))
  );

  // Stage 3 Setup State
  const [selectedApparatus, setSelectedApparatus] = useState<string[]>(() =>
    initialMode === 'guided'
      ? spec.apparatusPool.filter((i) => i.isRequired).map((i) => i.id)
      : []
  );
  const [selectedReagents, setSelectedReagents] = useState<string[]>(() =>
    initialMode === 'guided'
      ? spec.reagentPool.filter((i) => i.isRequired).map((i) => i.id)
      : []
  );
  const [setupValidation, setSetupValidation] = useState<SetupValidationResult | null>(null);

  // Stage 4 Step Execution & Hints
  const [completedStepIds, setCompletedStepIds] = useState<string[]>(() => progress.completedStepIds || []);
  const [stepChoices, setStepChoices] = useState<Record<string, string>>({});
  const [stepFeedback, setStepFeedback] = useState<Record<string, StepValidationResult>>({});
  const [openHints, setOpenHints] = useState<Record<string, boolean>>({});

  // Stage 5 Student-Entered Observations
  const [studentRows, setStudentRows] = useState<Array<{ id: string; label: string; reading: string; unit: string; notes: string }>>([]);
  const [newObsLabel, setNewObsLabel] = useState('Trial 1 Bench Reading');
  const [newObsReading, setNewObsReading] = useState('');
  const [newObsUnit, setNewObsUnit] = useState(spec.calculationSpec.targetUnit || '');
  const [newObsNotes, setNewObsNotes] = useState('');
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  // Stage 6 Calculation Verification
  const [studentCalcInput, setStudentCalcInput] = useState('');
  const [calcSubmitted, setCalcSubmitted] = useState(false);
  const [showCalcHintIndex, setShowCalcHintIndex] = useState(0);

  // Stage 7 Interpretation Quiz
  const [interpAnswers, setInterpAnswers] = useState<Record<string, number>>({});
  const [interpSubmitted, setInterpSubmitted] = useState(false);

  // Reset state cleanly when switching to a different simulation
  useEffect(() => {
    const loaded = getSimulationProgressSync(spec.id, spec.catalogEntryId);
    setProgress(loaded);
    const defaults = getDefaultSimParams(spec, mode);
    setParams(defaults);
    setSimResult(runPracticalSimulation(spec, defaults));
    setStage('prepare');
    setSelectedApparatus(mode === 'guided' ? spec.apparatusPool.filter((i) => i.isRequired).map((i) => i.id) : []);
    setSelectedReagents(mode === 'guided' ? spec.reagentPool.filter((i) => i.isRequired).map((i) => i.id) : []);
    setSetupValidation(null);
    setCompletedStepIds(loaded.completedStepIds || []);
    setStepChoices({});
    setStepFeedback({});
    setOpenHints({});
    setStudentCalcInput('');
    setCalcSubmitted(false);
    setInterpAnswers({});
    setInterpSubmitted(false);
    setSyncMessage(null);
    recordSimulationActivity(spec, mode);
  }, [spec.id]);

  const p3Experiment = useMemo(
    () =>
      spec.p3ExperimentId
        ? INTERACTIVE_EXPERIMENTS.find((e) => e.id === spec.p3ExperimentId)
        : undefined,
    [spec.p3ExperimentId]
  );

  const builtInVisualMatches = useMemo(
    () => BUILT_IN_VISUALS.filter((v) => spec.visualIds.includes(v.id)),
    [spec.visualIds]
  );

  const calcVerification = useMemo(
    () => verifyStudentCalculation(spec, simResult, studentCalcInput, mode),
    [spec, simResult, studentCalcInput, mode]
  );

  const answersHiddenInAssessment = mode === 'assessment' && !calcSubmitted;
  const interpAnswersHidden = mode === 'assessment' && !interpSubmitted;

  const persistProgressPatch = (patch: Partial<PracticalSimulationProgressRecord>) => {
    const next: PracticalSimulationProgressRecord = {
      ...progress,
      ...patch,
      updatedAt: Date.now()
    };
    const saved = saveSimulationProgressSync(next);
    setProgress(saved);
    onProgressUpdated?.(saved);
    return saved;
  };

  const markStageVisited = (st: SimulationWorkflowStage) => {
    setStage(st);
    const updatedStages = progress.completedStages.includes(st)
      ? progress.completedStages
      : [...progress.completedStages, st];
    persistProgressPatch({ completedStages: updatedStages });
  };

  const handleModeSwitch = (nextMode: SimulationLearningMode) => {
    setMode(nextMode);
    const nextParams = getDefaultSimParams(spec, nextMode);
    setParams(nextParams);
    setSimResult(runPracticalSimulation(spec, nextParams));
    setCalcSubmitted(false);
    setInterpSubmitted(false);
    setSetupValidation(null);
    if (nextMode === 'guided') {
      setSelectedApparatus(spec.apparatusPool.filter((i) => i.isRequired).map((i) => i.id));
      setSelectedReagents(spec.reagentPool.filter((i) => i.isRequired).map((i) => i.id));
    } else {
      setSelectedApparatus([]);
      setSelectedReagents([]);
    }
    recordSimulationActivity(spec, nextMode);
  };

  const handleParamChange = (paramId: string, value: ParameterValue) => {
    const updated = { ...params, [paramId]: value };
    setParams(updated);
    const nextRun = runPracticalSimulation(spec, updated);
    setSimResult(nextRun);
    setCalcSubmitted(false);
  };

  const handleRunSimulation = () => {
    const nextRun = runPracticalSimulation(spec, params);
    setSimResult(nextRun);
    persistProgressPatch({ attempts: (progress.attempts || 0) + 1 });
  };

  const handleVerifySetup = () => {
    const res = validateSetupSelection(spec, selectedApparatus, selectedReagents, mode);
    setSetupValidation(res);
    if (res.isComplete) {
      const nextStages = progress.completedStages.includes('setup')
        ? progress.completedStages
        : [...progress.completedStages, 'setup'];
      persistProgressPatch({ completedStages: nextStages });
    }
  };

  const handleExecuteStep = (stepIndex: number, choiceId: string) => {
    const step = spec.steps[stepIndex];
    if (!step) return;
    setStepChoices((prev) => ({ ...prev, [step.id]: choiceId }));
    const res = validateStepExecution(spec, stepIndex, choiceId, completedStepIds, mode);
    setStepFeedback((prev) => ({ ...prev, [step.id]: res }));
    if (res.accepted) {
      setCompletedStepIds(res.completedStepIds);
      persistProgressPatch({ completedStepIds: res.completedStepIds });
    }
  };

  const handleCheckCalculation = () => {
    setCalcSubmitted(true);
    const err = calcVerification.percentError;
    const accuracy = err === null ? null : Math.max(0, Math.round((100 - err) * 100) / 100);
    const nextBest =
      accuracy === null
        ? progress.bestCalculationAccuracyPct
        : progress.bestCalculationAccuracyPct === null
        ? accuracy
        : Math.max(progress.bestCalculationAccuracyPct, accuracy);

    const areas = [...progress.improvementAreas];
    if (!calcVerification.isWithinTolerance && !areas.includes(`Review calculation formula: ${spec.calculationSpec.formulaDisplay}`)) {
      areas.push(`Review calculation formula: ${spec.calculationSpec.formulaDisplay}`);
    }

    const stages = progress.completedStages.includes('calculate')
      ? progress.completedStages
      : [...progress.completedStages, 'calculate'];

    persistProgressPatch({
      bestCalculationAccuracyPct: nextBest,
      lastCalculationErrorPct: err,
      completedStages: stages,
      improvementAreas: areas
    });
  };

  const handleSubmitInterpretation = () => {
    setInterpSubmitted(true);
    const totalQ = spec.interpretationPrompts.length;
    const correctQ = spec.interpretationPrompts.filter(
      (q) => interpAnswers[q.id] === q.correctIndex
    ).length;
    const calcPassScore = calcVerification.isWithinTolerance ? 50 : 0;
    const setupPassScore = setupValidation?.isComplete ? 20 : 10;
    const interpPassScore = totalQ > 0 ? Math.round((correctQ / totalQ) * 30) : 30;
    const totalScore = Math.min(100, calcPassScore + setupPassScore + interpPassScore);

    const areas: string[] = [];
    if (!calcVerification.isWithinTolerance) {
      areas.push(`Calculation accuracy (${spec.calculationSpec.targetLabel})`);
    }
    if (correctQ < totalQ) {
      areas.push('Result & pharmacopoeial QC interpretation');
    }
    if (setupValidation && !setupValidation.isComplete) {
      areas.push('Apparatus and reagent selection');
    }

    const stages = progress.completedStages.includes('interpret')
      ? progress.completedStages
      : [...progress.completedStages, 'interpret'];

    persistProgressPatch({
      assessmentAttempts: mode === 'assessment' ? (progress.assessmentAttempts || 0) + 1 : progress.assessmentAttempts,
      assessmentScorePct: mode === 'assessment' ? totalScore : progress.assessmentScorePct,
      assessmentPassed: mode === 'assessment' ? totalScore >= 70 : progress.assessmentPassed,
      completedStages: stages,
      improvementAreas: areas
    });
  };

  const handleCompleteSimulation = () => {
    const nextStages: SimulationWorkflowStage[] = Array.from(
      new Set([...progress.completedStages, stage, 'complete'])
    );
    persistProgressPatch({
      completedStages: nextStages,
      modeCompleted: { ...progress.modeCompleted, [mode]: true }
    });
    setSyncMessage('Simulation completion and assessment metrics saved locally.');
  };

  const handleResetSimulation = () => {
    const reset = resetSimulationProgressSync(spec.id, spec.catalogEntryId);
    setProgress(reset);
    const defaults = getDefaultSimParams(spec, mode);
    setParams(defaults);
    setSimResult(runPracticalSimulation(spec, defaults));
    setCompletedStepIds([]);
    setStepChoices({});
    setStepFeedback({});
    setSetupValidation(null);
    setStudentCalcInput('');
    setCalcSubmitted(false);
    setInterpAnswers({});
    setInterpSubmitted(false);
    setStage('prepare');
    setSyncMessage('Simulation run reset cleanly. Your Practical Studio notebook remains preserved.');
  };

  const buildCombinedExportRows = (): ExportableObservationEntry[] => {
    const out: ExportableObservationEntry[] = simResult.observationRows.map((r) => ({
      label: r.label,
      origin: 'simulated',
      values: r.values
    }));
    for (const sr of studentRows) {
      out.push({
        label: sr.label,
        origin: 'student_entered',
        values: { Reading: sr.reading, Unit: sr.unit, Notes: sr.notes }
      });
    }
    out.push({
      label: 'Illustrative Reference Example',
      origin: 'illustrative',
      values: spec.illustrativeExampleRow
    });
    for (const ref of spec.referenceBenchmarks) {
      out.push({
        label: ref.label,
        origin: 'reference',
        values: { Value: `${ref.value} ${ref.unit}`, Source: ref.source }
      });
    }
    return out;
  };

  const handleSyncToNotebook = async () => {
    const primarySimRow = simResult.observationRows[0];
    const obsRecord: SimulationSavedObservationRecord = {
      id: `${spec.id}_${Date.now()}`,
      simulationId: spec.id,
      catalogEntryId: spec.catalogEntryId,
      origin: studentRows.length > 0 ? 'student_entered' : 'simulated',
      mode,
      timestamp: Date.now(),
      conditions: params as Record<string, string | number>,
      values:
        studentRows.length > 0
          ? { Bench_Reading: studentRows[0].reading, Unit: studentRows[0].unit, Notes: studentRows[0].notes }
          : primarySimRow?.values || { Status: simResult.statusHeadline },
      units: primarySimRow?.units || {},
      calculatedResult: calcSubmitted
        ? {
            label: spec.calculationSpec.targetLabel,
            value: calcVerification.studentValue ?? calcVerification.expectedFormatted,
            unit: spec.calculationSpec.targetUnit,
            verified: calcVerification.isWithinTolerance
          }
        : undefined
    };

    const summaryNote = calcSubmitted
      ? `${spec.shortTitle} (${mode}): ${spec.calculationSpec.targetLabel} = ${calcVerification.studentValue ?? 'N/A'} ${spec.calculationSpec.targetUnit} (${calcVerification.isWithinTolerance ? 'Verified' : 'Needs Review'}).`
      : `${spec.shortTitle} (${mode}): ${simResult.statusHeadline}`;

    const res = await syncSimulationObservationToNotebook(spec, obsRecord, summaryNote);
    persistProgressPatch({
      savedObservations: [obsRecord, ...progress.savedObservations].slice(0, 15)
    });
    setSyncMessage(
      `Synced cleanly to Practical Notebook (${res.totalRows} total observation rows preserved non-destructively).`
    );
  };

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              {onBackToManual && (
                <button
                  type="button"
                  onClick={onBackToManual}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Practical Manual
                </button>
              )}
              {onOpenLibrary && (
                <button
                  type="button"
                  onClick={onOpenLibrary}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
                >
                  All Sims
                </button>
              )}
              <span className="px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
                {spec.semesterLabel} · {spec.subjectCode}
              </span>
              <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                {SIMULATION_DOMAIN_META[spec.domain].label}
              </span>
              <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                {spec.scientificModel.fidelityLabel}
              </span>
            </div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white leading-snug">
              {spec.title}
            </h2>
          </div>

          {/* Learning Mode Switcher + Reset */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-0.5">
              {(['guided', 'practice', 'assessment'] as SimulationLearningMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => handleModeSwitch(m)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold capitalize transition-colors ${
                    mode === m
                      ? m === 'assessment'
                        ? 'bg-rose-600 text-white'
                        : 'bg-teal-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleResetSimulation}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 min-h-[36px]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Run
            </button>
          </div>
        </div>

        {mode === 'assessment' && (
          <div className="rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 px-3 py-2 text-xs text-rose-800 dark:text-rose-200 flex items-center gap-2">
            <Lock className="w-4 h-4 shrink-0" />
            <span>
              <strong>Assessment Mode Active:</strong> Progressive hints, worked calculation steps, target answers, and MCQ solutions are hidden until you submit your answers.
            </span>
          </div>
        )}

        {/* 8-Stage Lab Workflow Stepper */}
        <div className="grid grid-cols-4 md:grid-cols-8 gap-1.5 pt-1">
          {SIMULATION_WORKFLOW_STAGES.map((st) => {
            const active = stage === st.id;
            const visited = progress.completedStages.includes(st.id);
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => markStageVisited(st.id)}
                className={`px-2 py-2 rounded-lg text-xs font-medium border text-left transition-colors min-h-[40px] flex items-center justify-between gap-1 ${
                  active
                    ? 'bg-teal-600 text-white border-teal-600'
                    : visited
                    ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800'
                    : 'bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-teal-400'
                }`}
              >
                <span className="truncate">{st.label}</span>
                {visited && !active && <CheckCircle2 className="w-3 h-3 shrink-0 text-emerald-600 dark:text-emerald-400" />}
              </button>
            );
          })}
        </div>
      </div>

      {syncMessage && (
        <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-3.5 py-2.5 text-xs text-emerald-800 dark:text-emerald-200 flex items-center justify-between gap-2">
          <span>{syncMessage}</span>
          <button
            type="button"
            onClick={() => setSyncMessage(null)}
            className="text-emerald-700 dark:text-emerald-300 font-semibold"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* STAGE 1: PREPARE */}
      {stage === 'prepare' && (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4 text-teal-600" />
              Stage 1 · Prepare for Practical Execution
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              Estimated: ~{spec.estimatedMinutes} min
            </span>
          </div>
          <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
            {spec.suitabilityNote}
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3.5 space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Learning Objectives
              </div>
              <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300 list-disc pl-4">
                {spec.learningObjectives.map((obj, idx) => (
                  <li key={idx}>{obj}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3.5 space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Interactive Capabilities &amp; Mode Guide
              </div>
              <div className="flex flex-wrap gap-1.5">
                {spec.interactionCapabilities.map((cap) => (
                  <span
                    key={cap}
                    className="px-2 py-0.5 rounded-md text-[11px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                  >
                    {cap}
                  </span>
                ))}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 pt-1">
                <strong>Guided:</strong> pre-verified equipment + hints. <strong>Practice:</strong> full manual setup + error feedback. <strong>Assessment:</strong> grading lock until submission.
              </p>
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => markStageVisited('understand')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-teal-600 hover:bg-teal-700 text-white min-h-[40px]"
            >
              Proceed to 2. Understand
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* STAGE 2: UNDERSTAND */}
      {stage === 'understand' && (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-teal-600" />
            Stage 2 · Scientific Principle, Equations &amp; Honest Model Boundaries
          </h3>
          <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg p-3.5">
            {spec.scientificModel.principleSummary}
          </p>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3.5 space-y-2">
              <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">Governing Equations</div>
              {spec.scientificModel.governingEquations.map((eq) => (
                <div key={eq.name} className="rounded-md bg-slate-50 dark:bg-slate-950 p-2.5 space-y-1">
                  <div className="text-xs font-semibold text-teal-700 dark:text-teal-300">{eq.name}</div>
                  <div className="text-xs font-mono text-slate-900 dark:text-slate-100">{eq.formula}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">{eq.conditions}</div>
                </div>
              ))}
            </div>

            <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3.5 space-y-2">
              <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">Variables &amp; Constants</div>
              <div className="space-y-1.5 text-xs">
                {spec.scientificModel.variables.map((v) => (
                  <div key={v.symbol} className="flex items-start justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-1">
                    <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                      {v.symbol} ({v.name})
                    </span>
                    <span className="text-slate-600 dark:text-slate-400 text-right">
                      {v.unit || 'dimensionless'} · {v.role}
                    </span>
                  </div>
                ))}
                {spec.scientificModel.constants.map((c) => (
                  <div key={c.symbol} className="flex items-start justify-between gap-2 text-indigo-700 dark:text-indigo-300">
                    <span className="font-mono font-semibold">{c.symbol} ({c.name})</span>
                    <span className="font-mono">{c.value} {c.unit}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3.5 space-y-1.5">
              <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">Model Assumptions &amp; Expected Behavior</div>
              <ul className="text-xs text-slate-600 dark:text-slate-400 list-disc pl-4 space-y-1">
                {spec.scientificModel.assumptions.map((a, i) => (
                  <li key={i}>{a}</li>
                ))}
                <li>
                  <strong>Expected Trend:</strong> {spec.scientificModel.expectedBehavior}
                </li>
              </ul>
            </div>
            <div className="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50/60 dark:bg-amber-950/20 p-3.5 space-y-1.5">
              <div className="text-xs font-semibold text-amber-800 dark:text-amber-200 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" />
                Explicit Scientific Limitations &amp; Constraints
              </div>
              <ul className="text-xs text-amber-900 dark:text-amber-100 list-disc pl-4 space-y-1">
                {spec.scientificModel.limitations.map((l, i) => (
                  <li key={i}>{l}</li>
                ))}
                {spec.scientificModel.constraints.map((c, i) => (
                  <li key={`c_${i}`}>{c}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex justify-between">
            <button
              type="button"
              onClick={() => setStage('prepare')}
              className="px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
            >
              Back
            </button>
            <button
              type="button"
              onClick={() => markStageVisited('setup')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-teal-600 hover:bg-teal-700 text-white min-h-[40px]"
            >
              Proceed to 3. Setup
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* STAGE 3: SETUP */}
      {stage === 'setup' && (
        <div className="space-y-4">
          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <FlaskConical className="w-4 h-4 text-teal-600" />
                Stage 3 · Apparatus &amp; Reagent Selection
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openVisualLibrary({ query: spec.shortTitle })}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Visual Library
                </button>
                <button
                  type="button"
                  onClick={() => openAsset3DEngine({ query: spec.shortTitle })}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <Box className="w-3.5 h-3.5" />
                  3D Apparatus
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Apparatus Checklist */}
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3.5 space-y-2">
                <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                  Select Required Apparatus
                </div>
                {spec.apparatusPool.map((item) => {
                  const checked = selectedApparatus.includes(item.id);
                  return (
                    <label
                      key={item.id}
                      className="flex items-start gap-2.5 p-2 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 cursor-pointer text-xs"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          setSetupValidation(null);
                          setSelectedApparatus((prev) =>
                            e.target.checked ? [...prev, item.id] : prev.filter((x) => x !== item.id)
                          );
                        }}
                        className="mt-0.5 rounded text-teal-600"
                      />
                      <span className="text-slate-800 dark:text-slate-200 font-medium">{item.label}</span>
                    </label>
                  );
                })}
              </div>

              {/* Reagent Checklist */}
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3.5 space-y-2">
                <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                  Select Required Reagents &amp; Consumables
                </div>
                {spec.reagentPool.map((item) => {
                  const checked = selectedReagents.includes(item.id);
                  return (
                    <label
                      key={item.id}
                      className="flex items-start gap-2.5 p-2 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 cursor-pointer text-xs"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          setSetupValidation(null);
                          setSelectedReagents((prev) =>
                            e.target.checked ? [...prev, item.id] : prev.filter((x) => x !== item.id)
                          );
                        }}
                        className="mt-0.5 rounded text-teal-600"
                      />
                      <span className="text-slate-800 dark:text-slate-200 font-medium">{item.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {setupValidation && (
              <div
                className={`rounded-lg border p-3.5 text-xs space-y-2 ${
                  setupValidation.isComplete
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                    : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
                }`}
              >
                <div className="font-semibold flex items-center gap-1.5">
                  {setupValidation.isComplete ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <ShieldAlert className="w-4 h-4" />
                  )}
                  {setupValidation.feedbackSummary}
                </div>
                {mode !== 'assessment' &&
                  setupValidation.wrongSelected.map((w) => (
                    <div key={w.id} className="pl-5">
                      • <strong>{w.label}:</strong> {w.reason}
                    </div>
                  ))}
                {mode !== 'assessment' &&
                  setupValidation.missingRequired.map((m) => (
                    <div key={m.id} className="pl-5">
                      • <strong>Missing {m.label}:</strong> {m.reason}
                    </div>
                  ))}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleVerifySetup}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white min-h-[40px]"
              >
                Verify Bench Setup
              </button>
              <button
                type="button"
                onClick={() => markStageVisited('perform')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-teal-600 hover:bg-teal-700 text-white min-h-[40px]"
              >
                Proceed to 4. Perform
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Linked P5.3 Built-In Plates & P3 3D Stage */}
          {(builtInVisualMatches.length > 0 || p3Experiment) && (
            <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Linked Reference Visuals &amp; 3D Apparatus Context
              </div>
              {builtInVisualMatches.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {builtInVisualMatches.map((vis) => (
                    <div
                      key={vis.id}
                      className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">{vis.title}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{vis.sourceName}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => openVisualLibrary({ visualId: vis.id })}
                        className="px-2.5 py-1 rounded-md text-[11px] font-medium bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 shrink-0"
                      >
                        Inspect
                      </button>
                    </div>
                  ))}
                </div>
              )}
              {p3Experiment && p3Experiment.asset3dBindings.length > 0 && (
                <Experiment3DStage experiment={p3Experiment} compact />
              )}
            </div>
          )}
        </div>
      )}

      {/* STAGE 4: PERFORM */}
      {stage === 'perform' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Parameter Controls + Sequential Step Checkpoints */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-teal-600" />
                  Experimental Parameters
                </h3>
                <button
                  type="button"
                  onClick={handleRunSimulation}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-teal-600 hover:bg-teal-700 text-white"
                >
                  <Play className="w-3.5 h-3.5" />
                  Execute Run
                </button>
              </div>

              <div className="space-y-3">
                {spec.parameters.map((p) => {
                  const val = params[p.id] ?? p.defaultValue;
                  return (
                    <div key={p.id} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <label htmlFor={`param_${p.id}`} className="font-semibold text-slate-800 dark:text-slate-200">
                          {p.label} {p.unit ? `(${p.unit})` : ''}
                        </label>
                        {p.kind === 'number' && (
                          <span className="font-mono font-bold text-teal-700 dark:text-teal-300 tabular-nums">
                            {String(val)} {p.unit}
                          </span>
                        )}
                      </div>
                      {p.kind === 'select' ? (
                        <select
                          id={`param_${p.id}`}
                          value={String(val)}
                          onChange={(e) => handleParamChange(p.id, e.target.value)}
                          className="w-full px-2.5 py-2 rounded-lg text-xs border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                        >
                          {(p.options || []).map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <div className="flex items-center gap-2">
                          <input
                            id={`param_${p.id}`}
                            type="range"
                            min={p.min ?? 0}
                            max={p.max ?? 100}
                            step={p.step ?? 1}
                            value={Number(val)}
                            onChange={(e) => handleParamChange(p.id, Number(e.target.value))}
                            className="flex-1 accent-teal-600"
                          />
                          <input
                            aria-label={`${p.label} numeric value`}
                            type="number"
                            min={p.min}
                            max={p.max}
                            step={p.step}
                            value={Number(val)}
                            onChange={(e) => handleParamChange(p.id, Number(e.target.value))}
                            className="w-20 px-2 py-1 text-xs font-mono rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 tabular-nums"
                          />
                        </div>
                      )}
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">{p.description}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Step-by-step Procedural Checkpoints */}
            <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3">
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                Procedural Execution Checkpoints ({completedStepIds.length}/{spec.steps.length})
              </div>
              {spec.steps.map((st, idx) => {
                const isDone = completedStepIds.includes(st.id);
                const fb = stepFeedback[st.id];
                const hintOpen = openHints[st.id];
                return (
                  <div
                    key={st.id}
                    className={`rounded-lg border p-3 space-y-2 ${
                      isDone
                        ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-slate-900 dark:text-white">
                          Step {idx + 1}: {st.title}
                        </div>
                        <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">{st.instruction}</p>
                      </div>
                      {mode !== 'assessment' && st.progressiveHints.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setOpenHints((prev) => ({ ...prev, [st.id]: !prev[st.id] }))}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/50 shrink-0"
                        >
                          <HelpCircle className="w-3 h-3" />
                          Hint
                        </button>
                      )}
                    </div>
                    {hintOpen && mode !== 'assessment' && (
                      <div className="text-[11px] bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded p-2 text-amber-900 dark:text-amber-100">
                        {st.progressiveHints.join(' ')}
                      </div>
                    )}
                    <div className="text-xs font-medium text-slate-800 dark:text-slate-200">
                      {st.checkpointPrompt}
                    </div>
                    <div className="space-y-1.5">
                      {st.choices.map((ch) => (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() => handleExecuteStep(idx, ch.id)}
                          className={`w-full text-left px-3 py-2 rounded-lg text-xs border transition-colors ${
                            stepChoices[st.id] === ch.id
                              ? isDone && ch.isCorrect
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-rose-600 text-white border-rose-600'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-teal-400'
                          }`}
                        >
                          {ch.label}
                        </button>
                      ))}
                    </div>
                    {fb && (
                      <div
                        className={`text-[11px] font-medium ${
                          fb.accepted ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {fb.feedback}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Live Bench Visualizer + Scientific Readouts + Chart */}
          <div className="lg:col-span-7 space-y-4">
            <PracticalSimulationBenchVisualizer spec={spec} simResult={simResult} />

            {simResult.warnings.length > 0 && (
              <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 p-3.5 space-y-1">
                {simResult.warnings.map((w, i) => (
                  <div key={i} className="text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                    <span>{w}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Live Scientific Metric Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {simResult.metrics.map((m) => (
                <div
                  key={m.key}
                  className={`rounded-xl border p-3 ${
                    m.tone === 'good'
                      ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800'
                      : m.tone === 'bad'
                      ? 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800'
                      : m.tone === 'warn'
                      ? 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{m.label}</div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white tabular-nums mt-0.5">
                    {m.value}
                  </div>
                </div>
              ))}
            </div>

            {spec.chartTemplate && simResult.seriesHistory && (
              <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5">
                <SimulationChart
                  series={spec.chartTemplate.series}
                  seriesHistory={simResult.seriesHistory}
                  xAxisLabel={spec.chartTemplate.xAxisLabel}
                  xAxisUnit={spec.chartTemplate.xAxisUnit}
                  yAxisLabel={spec.chartTemplate.yAxisLabel}
                  yAxisUnit={spec.chartTemplate.yAxisUnit}
                  xMax={spec.chartTemplate.xMax}
                  yDomain={spec.chartTemplate.yDomain}
                />
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => markStageVisited('observe')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-teal-600 hover:bg-teal-700 text-white min-h-[40px]"
              >
                Proceed to 5. Observe &amp; Record
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STAGE 5: OBSERVE */}
      {stage === 'observe' && (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Stage 5 · Observations &amp; Provenance-Tagged Data Hub
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Every measurement strictly distinguishes Simulated output, Student-Entered bench readings, Illustrative examples, and Published References.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  triggerBlobDownload(
                    `${spec.id}_observations.csv`,
                    exportSimObservationsCsv(spec, buildCombinedExportRows(), params),
                    'text/csv'
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
              <button
                type="button"
                onClick={() =>
                  triggerBlobDownload(
                    `${spec.id}_run.json`,
                    exportSimObservationsJson(spec, buildCombinedExportRows(), params, progress),
                    'application/json'
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Download className="w-3.5 h-3.5" />
                Export JSON
              </button>
              <button
                type="button"
                onClick={handleSyncToNotebook}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white"
              >
                <Save className="w-3.5 h-3.5" />
                Sync to Practical Notebook
              </button>
            </div>
          </div>

          {/* 1. Simulated Run Output */}
          <div className="space-y-2">
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-md border text-xs font-semibold ${ORIGIN_BADGE_META.simulated.className}`}>
              {ORIGIN_BADGE_META.simulated.label}
            </span>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {simResult.observationRows.map((row) => (
                <div key={row.id} className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 text-xs space-y-1">
                  <div className="font-semibold text-slate-900 dark:text-white">{row.label}</div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-slate-700 dark:text-slate-300 tabular-nums">
                    {Object.entries(row.values).map(([k, v]) => (
                      <span key={k}>
                        {k}: <strong>{String(v)}</strong> {row.units[k] || ''}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 2. Student-Entered Lab Bench Table */}
          <div className="space-y-2.5 border-t border-slate-200 dark:border-slate-800 pt-4">
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-md border text-xs font-semibold ${ORIGIN_BADGE_META.student_entered.className}`}>
              {ORIGIN_BADGE_META.student_entered.label}
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
              <input
                type="text"
                value={newObsLabel}
                onChange={(e) => setNewObsLabel(e.target.value)}
                placeholder="Trial label"
                className="px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
              <input
                type="text"
                value={newObsReading}
                onChange={(e) => setNewObsReading(e.target.value)}
                placeholder="Measured reading"
                className="px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
              <input
                type="text"
                value={newObsUnit}
                onChange={(e) => setNewObsUnit(e.target.value)}
                placeholder="Unit (e.g. mL)"
                className="px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
              <input
                type="text"
                value={newObsNotes}
                onChange={(e) => setNewObsNotes(e.target.value)}
                placeholder="Observation note"
                className="px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newObsReading.trim()) return;
                  setStudentRows((prev) => [
                    ...prev,
                    {
                      id: `sr_${Date.now()}`,
                      label: newObsLabel.trim() || `Trial ${prev.length + 1}`,
                      reading: newObsReading.trim(),
                      unit: newObsUnit.trim(),
                      notes: newObsNotes.trim()
                    }
                  ]);
                  setNewObsReading('');
                  setNewObsNotes('');
                }}
                className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Bench Row
              </button>
            </div>
            {studentRows.length > 0 && (
              <div className="space-y-1.5">
                {studentRows.map((sr) => (
                  <div
                    key={sr.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-blue-200 dark:border-blue-800/60 bg-blue-50/40 dark:bg-blue-950/20 px-3 py-2 text-xs"
                  >
                    <span className="font-mono text-slate-900 dark:text-slate-100">
                      <strong>{sr.label}:</strong> {sr.reading} {sr.unit} {sr.notes ? `— ${sr.notes}` : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => setStudentRows((prev) => prev.filter((x) => x.id !== sr.id))}
                      className="text-rose-600 hover:text-rose-700"
                      aria-label="Remove student row"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 3 & 4. Illustrative & Reference Provenance */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-200 dark:border-slate-800 pt-4">
            <div className="space-y-2">
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-md border text-xs font-semibold ${ORIGIN_BADGE_META.illustrative.className}`}>
                {ORIGIN_BADGE_META.illustrative.label}
              </span>
              <div className="rounded-lg border border-amber-200 dark:border-amber-800/60 bg-amber-50/40 dark:bg-amber-950/20 p-3 text-xs font-mono text-slate-800 dark:text-slate-200">
                {Object.entries(spec.illustrativeExampleRow).map(([k, v]) => (
                  <div key={k}>
                    {k}: <strong>{String(v)}</strong>
                  </div>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-md border text-xs font-semibold ${ORIGIN_BADGE_META.reference.className}`}>
                {ORIGIN_BADGE_META.reference.label}
              </span>
              <div className="space-y-1.5">
                {spec.referenceBenchmarks.map((ref) => (
                  <div key={ref.label} className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-2.5 text-xs">
                    <div className="font-semibold text-slate-900 dark:text-white">{ref.label}: {ref.value} {ref.unit}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">Source: {ref.source}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => markStageVisited('calculate')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-teal-600 hover:bg-teal-700 text-white min-h-[40px]"
            >
              Proceed to 6. Calculate
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* STAGE 6: CALCULATE */}
      {stage === 'calculate' && (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Calculator className="w-4 h-4 text-teal-600" />
              Stage 6 · Analytical Calculation &amp; Accuracy Check
            </h3>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
              Tolerance: ±{spec.calculationSpec.tolerancePct}%
            </span>
          </div>

          <div className="rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 space-y-2">
            <p className="text-sm font-medium text-slate-900 dark:text-white">
              {spec.calculationSpec.prompt}
            </p>
            <div className="text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded px-3 py-2 text-teal-700 dark:text-teal-300">
              Formula: {spec.calculationSpec.formulaDisplay}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Variables: {spec.calculationSpec.variableDefinitions}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3">
            <div className="flex-1">
              <label htmlFor="calc_student_input" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Your Calculated {spec.calculationSpec.targetLabel} ({spec.calculationSpec.targetUnit})
              </label>
              <input
                id="calc_student_input"
                type="number"
                step="any"
                value={studentCalcInput}
                onChange={(e) => setStudentCalcInput(e.target.value)}
                placeholder={`Enter numeric value in ${spec.calculationSpec.targetUnit || 'units'}`}
                className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 tabular-nums"
              />
            </div>
            <button
              type="button"
              onClick={handleCheckCalculation}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-teal-600 hover:bg-teal-700 text-white min-h-[40px]"
            >
              {mode === 'assessment' ? 'Submit Calculation' : 'Check Calculation'}
            </button>
            {mode !== 'assessment' && spec.calculationSpec.hints.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  setShowCalcHintIndex((prev) =>
                    Math.min(spec.calculationSpec.hints.length, prev + 1)
                  )
                }
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 min-h-[40px]"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                Hint ({showCalcHintIndex}/{spec.calculationSpec.hints.length})
              </button>
            )}
          </div>

          {mode !== 'assessment' && showCalcHintIndex > 0 && (
            <div className="rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 p-3 text-xs text-amber-900 dark:text-amber-100 space-y-1">
              {spec.calculationSpec.hints.slice(0, showCalcHintIndex).map((h, i) => (
                <div key={i}>• {h}</div>
              ))}
            </div>
          )}

          {answersHiddenInAssessment ? (
            <div className="rounded-lg border border-dashed border-slate-300 dark:border-slate-700 p-3.5 text-xs text-slate-600 dark:text-slate-400 flex items-center gap-2">
              <Lock className="w-4 h-4 shrink-0" />
              Expected scientific value and step-by-step derivation are locked in Assessment Mode until you submit your calculation.
            </div>
          ) : (
            calcSubmitted && (
              <div
                className={`rounded-lg border p-4 space-y-3 text-xs ${
                  calcVerification.isWithinTolerance
                    ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800'
                    : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800'
                }`}
              >
                <div className="font-bold text-slate-900 dark:text-white flex items-center justify-between gap-2">
                  <span>{calcVerification.feedback}</span>
                  <span className="font-mono tabular-nums">
                    Expected: {calcVerification.expectedFormatted}
                  </span>
                </div>
                <div className="space-y-1.5 border-t border-slate-200/70 dark:border-slate-700/70 pt-2">
                  <div className="font-semibold text-slate-700 dark:text-slate-200">
                    Step-by-Step Scientific Verification:
                  </div>
                  {calcVerification.intermediateSteps.map((st) => (
                    <div key={st.label} className="flex flex-wrap items-center justify-between gap-2 font-mono text-slate-700 dark:text-slate-300">
                      <span>{st.label}: {st.expression}</span>
                      <strong>{st.value}</strong>
                    </div>
                  ))}
                </div>
              </div>
            )
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => markStageVisited('interpret')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-teal-600 hover:bg-teal-700 text-white min-h-[40px]"
            >
              Proceed to 7. Interpret
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* STAGE 7: INTERPRET */}
      {stage === 'interpret' && (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-teal-600" />
            Stage 7 · Result &amp; Concept Interpretation
          </h3>
          <div className="space-y-4">
            {spec.interpretationPrompts.map((q) => {
              const selectedIdx = interpAnswers[q.id];
              const isCorrect = selectedIdx === q.correctIndex;
              return (
                <div
                  key={q.id}
                  className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-2.5"
                >
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">
                    {q.question}
                  </div>
                  {mode !== 'assessment' && (
                    <div className="text-[11px] text-teal-700 dark:text-teal-300">
                      Hint: {q.progressiveHint}
                    </div>
                  )}
                  <div className="space-y-1.5">
                    {q.options.map((opt, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setInterpAnswers((prev) => ({ ...prev, [q.id]: idx }))}
                        className={`w-full text-left px-3 py-2 rounded-lg text-xs border transition-colors ${
                          selectedIdx === idx
                            ? interpAnswersHidden
                              ? 'bg-teal-600 text-white border-teal-600'
                              : isCorrect
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-rose-600 text-white border-rose-600'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-teal-400'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                  {!interpAnswersHidden && selectedIdx !== undefined && (
                    <div
                      className={`text-xs font-medium ${
                        isCorrect
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : 'text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {isCorrect ? 'Correct! ' : 'Not quite: '}
                      {q.explanation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <div className="flex justify-between">
            <button
              type="button"
              onClick={handleSubmitInterpretation}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white min-h-[40px]"
            >
              {mode === 'assessment' ? 'Submit & Grade Interpretation' : 'Evaluate Interpretation'}
            </button>
            <button
              type="button"
              onClick={() => markStageVisited('complete')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-teal-600 hover:bg-teal-700 text-white min-h-[40px]"
            >
              Proceed to 8. Complete
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* STAGE 8: COMPLETE */}
      {stage === 'complete' && (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            Stage 8 · Simulation Summary &amp; Mastery Record
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3.5">
              <div className="text-xs text-slate-500 dark:text-slate-400">Workflow Stages Visited</div>
              <div className="text-xl font-bold text-slate-900 dark:text-white tabular-nums mt-0.5">
                {progress.completedStages.length} / 8
              </div>
            </div>
            <div className="rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3.5">
              <div className="text-xs text-slate-500 dark:text-slate-400">Best Calculation Accuracy</div>
              <div className="text-xl font-bold text-teal-700 dark:text-teal-300 tabular-nums mt-0.5">
                {progress.bestCalculationAccuracyPct !== null
                  ? `${progress.bestCalculationAccuracyPct.toFixed(1)}%`
                  : 'Pending Check'}
              </div>
            </div>
            <div className="rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3.5">
              <div className="text-xs text-slate-500 dark:text-slate-400">Assessment Mode Score</div>
              <div className="text-xl font-bold text-slate-900 dark:text-white tabular-nums mt-0.5">
                {progress.assessmentScorePct !== null
                  ? `${progress.assessmentScorePct}% (${progress.assessmentPassed ? 'PASS' : 'Review'})`
                  : 'Not Graded Yet'}
              </div>
            </div>
          </div>

          {progress.improvementAreas.length > 0 && (
            <div className="rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 p-3.5 text-xs space-y-1">
              <div className="font-semibold text-amber-800 dark:text-amber-200">Areas Recommended for Review:</div>
              <ul className="list-disc pl-4 text-amber-900 dark:text-amber-100">
                {progress.improvementAreas.map((a, idx) => (
                  <li key={idx}>{a}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleResetSimulation}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[40px]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Repeat Experiment
              </button>
              <button
                type="button"
                onClick={handleSyncToNotebook}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white min-h-[40px]"
              >
                <Save className="w-3.5 h-3.5" />
                Save Result to Practical Notebook
              </button>
            </div>
            <button
              type="button"
              onClick={handleCompleteSimulation}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white min-h-[40px]"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Mark Simulation Complete
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
