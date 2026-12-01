import { ExperimentVisualizerKind, ParameterValue, SimulationSeriesPoint, SimulationSeriesSpec } from '../../interactive-experiments/types';
import { PracticalSemesterId } from '../../coverage-analyzer/practicalTypes';

export type SimulationCategoryDomain =
  | 'pharmaceutical_chemistry'
  | 'pharmaceutical_analysis'
  | 'pharmaceutics'
  | 'pharmacognosy'
  | 'pharmacology'
  | 'human_anatomy_physiology'
  | 'microbiology'
  | 'industrial_pharmacy'
  | 'quality_assurance';

export const SIMULATION_DOMAIN_META: Record<
  SimulationCategoryDomain,
  { label: string; shortLabel: string; description: string }
> = {
  pharmaceutical_chemistry: {
    label: 'Pharmaceutical Chemistry',
    shortLabel: 'Pharm. Chemistry',
    description: 'Limit tests, stoichiometric inorganic/organic syntheses, reaction stoichiometry, and functional group verification.'
  },
  pharmaceutical_analysis: {
    label: 'Pharmaceutical Analysis',
    shortLabel: 'Pharm. Analysis',
    description: 'Acid-base, complexometric, precipitation titrations, endpoint indicators, assay % purity, and UV-Vis Beer-Lambert calibration.'
  },
  pharmaceutics: {
    label: 'Pharmaceutics',
    shortLabel: 'Pharmaceutics',
    description: 'Alligation calculations, syrup concentration/density, suppository displacement values, membrane diffusion, and tablet dissolution.'
  },
  pharmacognosy: {
    label: 'Pharmacognosy',
    shortLabel: 'Pharmacognosy',
    description: 'Quantitative leaf microscopy (stomatal number, stomatal index) and crude drug ash/extractive quality control.'
  },
  pharmacology: {
    label: 'Pharmacology & Pharmacokinetics',
    shortLabel: 'Pharmacology / PK',
    description: 'Dose-response Hill/Schild antagonism modeling and compartmental plasma pharmacokinetic regimens.'
  },
  human_anatomy_physiology: {
    label: 'Human Anatomy & Physiology',
    shortLabel: 'Anatomy & Physiology',
    description: 'Cardiac hemodynamics/ECG Windkessel physiology, Neubauer hemocytometry counts, and ABO/Rh agglutination.'
  },
  microbiology: {
    label: 'Microbiology',
    shortLabel: 'Microbiology',
    description: 'Monod growth & autoclave F0 sterilization lethality plus differential Gram staining procedural execution.'
  },
  industrial_pharmacy: {
    label: 'Industrial Pharmacy',
    shortLabel: 'Industrial Pharmacy',
    description: 'Powder flow indices, rotary tablet compression force vs hardness/friability/disintegration balance.'
  },
  quality_assurance: {
    label: 'Pharmaceutical Quality Assurance',
    shortLabel: 'Quality Assurance',
    description: 'Pharmacopoeial acid-neutralizing capacity, OOS/acceptance limit verification, and batch QC evaluation.'
  }
};

export type SimulationWorkflowStage =
  | 'prepare'
  | 'understand'
  | 'setup'
  | 'perform'
  | 'observe'
  | 'calculate'
  | 'interpret'
  | 'complete';

export const SIMULATION_WORKFLOW_STAGES: Array<{
  id: SimulationWorkflowStage;
  stepNum: number;
  label: string;
  shortLabel: string;
  description: string;
}> = [
  {
    id: 'prepare',
    stepNum: 1,
    label: '1. Prepare',
    shortLabel: 'Prepare',
    description: 'Review learning objectives, safety rules, and choose Guided, Practice, or Assessment mode.'
  },
  {
    id: 'understand',
    stepNum: 2,
    label: '2. Understand',
    shortLabel: 'Understand',
    description: 'Inspect scientific principles, equations, variables, assumptions, and honest model limitations.'
  },
  {
    id: 'setup',
    stepNum: 3,
    label: '3. Setup',
    shortLabel: 'Setup',
    description: 'Select required apparatus, materials, and reagents with diagnostic validation and 3D/visual aids.'
  },
  {
    id: 'perform',
    stepNum: 4,
    label: '4. Perform',
    shortLabel: 'Perform',
    description: 'Adjust parameters and execute sequential laboratory steps with real-time scientific feedback.'
  },
  {
    id: 'observe',
    stepNum: 5,
    label: '5. Observe',
    shortLabel: 'Observe',
    description: 'Compare simulated observations, student-entered bench readings, illustrative samples, and reference benchmarks.'
  },
  {
    id: 'calculate',
    stepNum: 6,
    label: '6. Calculate',
    shortLabel: 'Calculate',
    description: 'Compute final analytical/formulation results and verify accuracy against safe scientific equations.'
  },
  {
    id: 'interpret',
    stepNum: 7,
    label: '7. Interpret',
    shortLabel: 'Interpret',
    description: 'Draw scientifically valid pharmacological, clinical, or pharmacopoeial pass/fail conclusions.'
  },
  {
    id: 'complete',
    stepNum: 8,
    label: '8. Complete',
    shortLabel: 'Complete',
    description: 'Review stage progress, calculation accuracy, assessment grade, and save to your practical notebook.'
  }
];

export type SimulationLearningMode = 'guided' | 'practice' | 'assessment';
export type ObservationDataOrigin = 'simulated' | 'student_entered' | 'illustrative' | 'reference';
export type SimulationDifficulty = 'introductory' | 'intermediate' | 'advanced';
export type SimulationFidelityLevel =
  | 'scientifically_based_calculation'
  | 'simplified_educational_simulation'
  | 'procedural_guided_simulation';

export interface SimulationItemOption {
  id: string;
  label: string;
  category: 'apparatus' | 'reagent';
  isRequired: boolean;
  reasonIfWrongOrMissing: string;
}

export interface SimulationStepActionChoice {
  id: string;
  label: string;
  isCorrect: boolean;
  feedback: string;
}

export interface SimulationStepSpec {
  id: string;
  title: string;
  instruction: string;
  checkpointPrompt: string;
  choices: SimulationStepActionChoice[];
  prerequisiteStepIds: string[];
  progressiveHints: string[];
  errorFeedbackIfSkipped: string;
}

export interface SimulationParameterDef {
  id: string;
  label: string;
  unit: string;
  kind: 'number' | 'select';
  min?: number;
  max?: number;
  step?: number;
  defaultValue: ParameterValue;
  assessmentDefaultValue?: ParameterValue;
  options?: Array<{ value: string; label: string }>;
  description: string;
}

export interface SimulationScientificModel {
  fidelityLevel: SimulationFidelityLevel;
  fidelityLabel: string;
  principleSummary: string;
  variables: Array<{ symbol: string; name: string; unit: string; role: string }>;
  constants: Array<{ symbol: string; name: string; value: string; unit: string }>;
  governingEquations: Array<{ name: string; formula: string; conditions: string }>;
  assumptions: string[];
  constraints: string[];
  expectedBehavior: string;
  limitations: string[];
}

export type SimulationCalculationKind =
  | 'p3_titration_assay'
  | 'p3_dissolution_q_time'
  | 'p3_pk_auc_t12'
  | 'p3_cardiac_map_co'
  | 'p3_microbial_f0_dvalue'
  | 'p3_fick_flux_lag'
  | 'edta_calcium_assay'
  | 'volhard_chloride_assay'
  | 'beer_lambert_uv'
  | 'chloride_limit_ppm'
  | 'arsenic_gutzeit_limit'
  | 'potash_alum_yield'
  | 'organic_functional_test'
  | 'alligation_dilution'
  | 'simple_syrup_qc'
  | 'suppository_displacement'
  | 'stomatal_index'
  | 'ash_extractive_qc'
  | 'schild_pk_bioassay'
  | 'arrhenius_t90'
  | 'hemocytometry_rbc_wbc'
  | 'abo_blood_group'
  | 'gram_stain_outcome'
  | 'tablet_compression_qc'
  | 'antacid_anc_meq';

export interface SimulationCalculationSpec {
  kind: SimulationCalculationKind;
  prompt: string;
  formulaDisplay: string;
  variableDefinitions: string;
  targetLabel: string;
  targetUnit: string;
  tolerancePct: number;
  hints: string[];
}

export interface SimulationInterpretationPrompt {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  progressiveHint: string;
}

export interface SimulationChartTemplate {
  xAxisLabel: string;
  xAxisUnit: string;
  yAxisLabel: string;
  yAxisUnit: string;
  xMax: number;
  yDomain?: [number, number];
  series: SimulationSeriesSpec[];
}

export interface PracticalSimulationSpec {
  id: string;
  catalogEntryId: string;
  p3ExperimentId?: string;
  semesterId: PracticalSemesterId;
  semesterLabel: string;
  subjectCode: string;
  subjectTitle: string;
  title: string;
  shortTitle: string;
  domain: SimulationCategoryDomain;
  simulationTypeLabel: string;
  difficulty: SimulationDifficulty;
  estimatedMinutes: number;
  syllabusVerified: boolean;
  learningObjectives: string[];
  supportedModes: SimulationLearningMode[];
  interactionCapabilities: string[];
  scientificModel: SimulationScientificModel;
  apparatusPool: SimulationItemOption[];
  reagentPool: SimulationItemOption[];
  parameters: SimulationParameterDef[];
  steps: SimulationStepSpec[];
  calculationSpec: SimulationCalculationSpec;
  interpretationPrompts: SimulationInterpretationPrompt[];
  chartTemplate?: SimulationChartTemplate;
  visualizerKind?: ExperimentVisualizerKind;
  benchVisualizerKind?:
    | 'nessler_cylinders'
    | 'gutzeit_assembly'
    | 'crystallizer_yield'
    | 'organic_test_tubes'
    | 'uv_spectrophotometer'
    | 'alligation_beakers'
    | 'syrup_hydrometer'
    | 'suppository_mould'
    | 'leaf_microscopy_grid'
    | 'muffle_crucible'
    | 'schild_organ_bath'
    | 'arrhenius_stability_bath'
    | 'neubauer_grid'
    | 'blood_group_tile'
    | 'gram_stain_slide'
    | 'tablet_punch_press'
    | 'antacid_flask';
  referenceBenchmarks: Array<{ label: string; value: string; unit: string; source: string }>;
  illustrativeExampleRow: Record<string, string | number>;
  visualIds: string[];
  asset3dIds: string[];
  suitabilityNote: string;
}

export interface SimulationMetricReadout {
  key: string;
  label: string;
  value: string;
  numericValue?: number;
  unit?: string;
  tone?: 'neutral' | 'good' | 'warn' | 'bad';
}

export interface SimulationObservationRow {
  id: string;
  label: string;
  origin: ObservationDataOrigin;
  values: Record<string, string | number>;
  units: Record<string, string>;
}

export interface SimulationExecutionResult {
  simulationId: string;
  executedAt: number;
  clampedParams: Record<string, ParameterValue>;
  warnings: string[];
  metrics: SimulationMetricReadout[];
  statusHeadline: string;
  observationRows: SimulationObservationRow[];
  seriesHistory?: Record<string, SimulationSeriesPoint[]>;
  visualState: Record<string, number | string | boolean>;
  p3SnapshotMetrics?: Record<string, number>;
}

export interface CalculationStepTrace {
  label: string;
  expression: string;
  value: string;
}

export interface CalculationVerificationResult {
  expectedValue: number;
  expectedFormatted: string;
  unit: string;
  formulaUsed: string;
  intermediateSteps: CalculationStepTrace[];
  tolerancePct: number;
  studentValue: number | null;
  percentError: number | null;
  isWithinTolerance: boolean;
  feedback: string;
}

export interface SimulationSavedObservationRecord {
  id: string;
  simulationId: string;
  catalogEntryId: string;
  origin: ObservationDataOrigin;
  mode: SimulationLearningMode;
  timestamp: number;
  conditions: Record<string, number | string>;
  values: Record<string, number | string>;
  units: Record<string, string>;
  calculatedResult?: {
    label: string;
    value: number | string;
    unit: string;
    verified?: boolean;
  };
  notes?: string;
}

export interface PracticalSimulationProgressRecord {
  simulationId: string;
  catalogEntryId: string;
  attempts: number;
  completedStages: SimulationWorkflowStage[];
  completedStepIds: string[];
  modeCompleted: Partial<Record<SimulationLearningMode, boolean>>;
  bestCalculationAccuracyPct: number | null;
  lastCalculationErrorPct: number | null;
  assessmentAttempts: number;
  assessmentScorePct: number | null;
  assessmentPassed: boolean;
  improvementAreas: string[];
  savedObservations: SimulationSavedObservationRecord[];
  updatedAt: number;
}

export type SimulationGapClassification =
  | 'existing_complete_simulation'
  | 'existing_needs_review'
  | 'existing_incomplete'
  | 'suitable_missing_simulation'
  | 'not_suitable_static_or_verbal';

export interface SimulationGapItem {
  catalogEntryId: string;
  semesterId: PracticalSemesterId;
  semesterLabel: string;
  subjectCode: string;
  subjectTitle: string;
  experimentTitle: string;
  category: string;
  syllabusVerified: boolean;
  classification: SimulationGapClassification;
  linkedSimulationIds: string[];
  recommendedDomain: SimulationCategoryDomain | null;
  priorityScore: number;
  priorityRankLabel: 'Critical' | 'High' | 'Medium' | 'Low' | 'Not Applicable';
  educationalValue: 'High' | 'Medium' | 'Low';
  feasibility: 'High' | 'Medium' | 'Low';
  missingInteractiveElements: string[];
  rationale: string;
}

export interface SimulationGapAuditReport {
  generatedAt: number;
  totalPracticalsAudited: number;
  totalInteractiveSimulations: number;
  coveredPracticalsCount: number;
  existingCompleteCount: number;
  existingNeedsReviewCount: number;
  existingIncompleteCount: number;
  suitableMissingCount: number;
  notSuitableStaticCount: number;
  domainCoverage: Array<{
    domain: SimulationCategoryDomain;
    label: string;
    simulationCount: number;
    practicalCount: number;
  }>;
  items: SimulationGapItem[];
}
