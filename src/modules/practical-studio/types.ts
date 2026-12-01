import { PracticalAuditStatus, PracticalCategory, PracticalSemesterId } from '../coverage-analyzer/practicalTypes';

export type PracticalTemplateId =
  | 'anatomy_physiology'
  | 'pharm_chemistry_synthesis_limit'
  | 'titration_volumetric'
  | 'instrumental_analysis'
  | 'pharmacognosy_microscopy'
  | 'formulation_evaluation'
  | 'pharmacology_simulation'
  | 'microbiology_staining'
  | 'biotechnology'
  | 'industrial_pharmacy'
  | 'quality_assurance'
  | 'clinical_pharmacy_practice';

export type PracticalSectionKey =
  | 'overview'
  | 'theory'
  | 'requirements'
  | 'setup'
  | 'procedure'
  | 'observations'
  | 'calculations'
  | 'result'
  | 'safety'
  | 'troubleshooting'
  | 'viva'
  | 'references'
  | 'simulation';

export type SectionQualityStatus =
  | 'not_applicable'
  | 'missing'
  | 'incomplete'
  | 'draft'
  | 'source_verified'
  | 'ready_for_student_use';

export type ContentProvenance =
  | 'existing_module'
  | 'reconstructed_draft'
  | 'textbook_supported'
  | 'supplementary_explanation';

export type ReconstructionWorkflowStage =
  | 'audit_finding'
  | 'content_reconstruction'
  | 'source_mapping'
  | 'academic_review'
  | 'ready_for_learning';

export type QualityDimensionKey =
  | 'academicFoundation'
  | 'procedure'
  | 'requirements'
  | 'observations'
  | 'calculations'
  | 'results'
  | 'safety'
  | 'visualResources'
  | 'viva'
  | 'assessment'
  | 'references';

export interface PracticalTemplateDefinition {
  id: PracticalTemplateId;
  name: string;
  shortLabel: string;
  description: string;
  applicableSections: Record<PracticalSectionKey, boolean>;
  qualityApplicability: Record<QualityDimensionKey, boolean>;
  defaultObservationColumns: Array<{ key: string; label: string; unit?: string }>;
  defaultCalculationHint: string;
  safetyFocus: string;
  assessmentFocus: string;
}

export interface ObservationColumn {
  key: string;
  label: string;
  unit?: string;
}

export interface ObservationRow {
  id: string;
  trialLabel: string;
  values: Record<string, string>;
}

export interface EquationSpec {
  id: string;
  label: string;
  formula: string;
  variableDefinitions: string;
  units: string;
}

export interface TroubleshootingItem {
  id: string;
  error: string;
  possibleCause: string;
  correctiveMeasure: string;
  accuracyImpact: string;
}

export interface VivaQuestionItem {
  id: string;
  category: 'conceptual' | 'procedure' | 'identification' | 'calculation';
  question: string;
  answer: string;
}

export interface PracticalMcqItem {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface PdfEvidenceAttachment {
  id: string;
  bookId: string;
  referenceId?: string;
  bookTitle: string;
  authors?: string;
  edition?: string;
  pageNumber: number;
  chapterHeading?: string;
  passageExcerpt: string;
  matchedTerms: string[];
  extractionQuality: 'pdf_text' | 'ocr_text' | 'unsearchable';
  attachedAt: number;
}

export interface StandardizedPracticalRecord {
  // Section A: Identity
  experimentId: string;
  catalogEntryId: string;
  preservedIds: string[];
  title: string;
  semesterId: PracticalSemesterId;
  semesterLabel: string;
  subjectCode: string;
  subjectTitle: string;
  unitOrSection: string;
  syllabusReference: string;
  category: PracticalCategory;
  templateId: PracticalTemplateId;
  syllabusVerified: boolean;

  // Section B: Academic Foundation
  aim: string;
  learningObjectives: string[];
  scientificPrinciple: string;
  detailedTheory: string;
  relevantConcepts: string[];
  pharmaceuticalSignificance: string;
  applications: string[];

  // Section C: Requirements
  apparatusAndInstruments: string[];
  chemicalsAndReagents: string[];
  materialsOrSpecimens: string[];
  equipmentSpecifications: string[];

  // Section D: Experimental Setup
  apparatusArrangement: string;
  setupExplanation: string;
  instrumentIdentification: string[];
  visualReferenceIds: string[];
  asset3dIds: string[];
  linkedInteractiveSimId?: string | null;
  departmentModuleId?: string | null;
  departmentModuleTab?: string | null;

  // Section E: Procedure
  preparationSteps: string[];
  executionSteps: string[];
  checkpoints: string[];
  expectedProcess: string;
  criticalPrecautions: string[];

  // Section F: Observation & Data
  observationColumns: ObservationColumn[];
  illustrativeSampleRows: ObservationRow[];
  observationNotes: string;

  // Section G: Calculations
  calculatorMode?:
    | 'none'
    | 'percentage_assay'
    | 'alligation_dilution'
    | 'stomatal_index'
    | 'percentage_yield'
    | 'swelling_ash_qc'
    | 'arrhenius_t90'
    | 'hemocytometry_rbc_wbc'
    | 'limit_test_ppm';
  equations: EquationSpec[];
  calculationSteps: string[];
  workedExample: string;
  calculationInterpretation: string;

  // Section H: Result & Interpretation
  resultFormatTemplate: string;
  interpretationGuidance: string;
  scientificSignificance: string;
  expectedReferenceRange: string;

  // Section I: Safety
  chemicalHandling: string[];
  biologicalSafety: string[];
  instrumentPrecautions: string[];
  wasteDisposal: string[];
  riskWarnings: string[];

  // Section J: Troubleshooting
  troubleshooting: TroubleshootingItem[];

  // Section K: Viva & Assessment
  vivaQuestions: VivaQuestionItem[];
  mcqs: PracticalMcqItem[];
  assessmentCriteria: string[];

  // Section L: References
  textbooks: string[];
  uploadedPdfLinks: PdfEvidenceAttachment[];
  labManuals: string[];
  officialSyllabusRef: string;
  pharmacopoeialRefs: string[];

  // Provenance, Review & Quality Metadata
  workflowStage: ReconstructionWorkflowStage;
  sectionStatuses: Record<PracticalSectionKey, SectionQualityStatus>;
  sectionProvenance: Record<PracticalSectionKey, ContentProvenance>;
  auditNotes: string[];
  reviewerNotes?: string;
  createdAt: number;
  updatedAt: number;
}

export interface PracticalCompletenessBreakdown {
  overallScorePct: number;
  applicableCount: number;
  completedCount: number;
  verifiedCount: number;
  draftCount: number;
  incompleteCount: number;
  missingCount: number;
  dimensions: Record<QualityDimensionKey, SectionQualityStatus>;
  missingLabels: string[];
}

export interface StudentPracticalNotebook {
  experimentId: string;
  lastVisitedSection: PracticalSectionKey;
  visitedSections: PracticalSectionKey[];
  completedSteps: number[];
  observationRows: ObservationRow[];
  calculationInputs: Record<string, string>;
  studentResultText: string;
  studentNotes: string;
  mcqAnswers: Record<string, number>;
  bookmarked: boolean;
  completionStatus: 'not_started' | 'in_progress' | 'completed';
  updatedAt: number;
}

export interface PracticalWorkspaceJumpTarget {
  experimentId?: string | null;
  simulationId?: string | null;
  section?: PracticalSectionKey | null;
  mode?:
    | 'learn'
    | 'reconstruct'
    | 'visual_library'
    | 'visual_gaps'
    | 'sim_library'
    | 'sim_gaps'
    | 'notebook'
    | 'exam'
    | null;
  examMode?: 'dashboard' | 'viva' | 'spotting' | 'procedure' | 'calculation' | 'mock_exam' | 'revision' | 'analytics' | null;
  simMode?: 'guided' | 'practice' | 'assessment' | null;
  semesterFilter?: PracticalSemesterId | 'all' | null;
  subjectCode?: string | null;
  nonce: number;
}

export interface PracticalAuditLinkSummary {
  experimentId: string;
  workflowStage: ReconstructionWorkflowStage;
  completeness: PracticalCompletenessBreakdown;
  hasStudentNotebook: boolean;
  hasUploadedPdfLinks: boolean;
  statusesOverrideHint?: PracticalAuditStatus[];
}
