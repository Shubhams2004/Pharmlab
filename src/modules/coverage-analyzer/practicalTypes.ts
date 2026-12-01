import { GapActionRoute } from './types';

export type PracticalSemesterId =
  | 'sem_1'
  | 'sem_2'
  | 'sem_3'
  | 'sem_4'
  | 'sem_5'
  | 'sem_6'
  | 'sem_7'
  | 'sem_8';

export type PracticalCategory =
  | 'Wet-Lab Compounding / Preparation'
  | 'Analytical / Volumetric / Titration'
  | 'Instrumental Analysis'
  | 'Pharmacognosy / Microscopy / Herbarium'
  | 'Anatomy / Physiology / Clinical Measurement'
  | 'Pharmacology / Bioassay / Virtual Simulation'
  | 'Microbiology / Aseptic / Sterilization'
  | 'Pharmaceutics / Formulation & Evaluation'
  | 'Pharmaceutical Chemistry Synthesis / Limit Tests'
  | 'Communication / Case Study / Pharmacy Practice'
  | 'Computing / Python / Pharmacokinetic Modeling';

export type PracticalAuditStatus =
  | 'Syllabus Aligned'
  | 'Syllabus Alignment Needs Verification'
  | 'Missing Experiment'
  | 'Content Incomplete'
  | 'Content Adequate'
  | 'Duplicate Experiment'
  | 'Outdated Content'
  | 'Missing References'
  | 'Missing Visual Resources'
  | 'Missing Simulation'
  | 'Requires Academic Review';

export type PracticalVerificationScope = 'verified_official_syllabus' | 'unverified_framework_slot';

export type PracticalPriorityTier = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export interface PracticalPriorityMeta {
  tier: PracticalPriorityTier;
  title: string;
  description: string;
}

export interface PracticalStructuralProfile {
  hasAimAndObjectives: boolean;
  hasApparatusOrMaterials: boolean;
  hasStepwiseProcedure: boolean;
  hasObservationTable: boolean;
  hasCalculationsOrFormulas: boolean;
  hasResultInterpretation: boolean;
  hasVivaOrAssessment: boolean;
  hasReferences: boolean;
  hasVisualResources: boolean;
  has3dApparatus: boolean;
  hasSimulation: boolean;
  hasNotebookPersistence: boolean;
}

export interface PracticalApplicabilityProfile {
  requiresCalculations: boolean;
  requiresObservationTable: boolean;
  requiresVivaAssessment: boolean;
  requiresVisualResources: boolean;
  requires3dApparatus: boolean;
  requiresSimulation: boolean;
  simulationRecommendedNote?: string;
}

export interface PracticalCatalogEntry {
  id: string;
  semesterId: PracticalSemesterId;
  semesterNumber: number;
  semesterLabel: string;
  subjectCode: string;
  subjectTitle: string;
  departmentId: string;
  unitOrSection: string;
  syllabusNumber?: string;
  syllabusExperimentTitle: string;
  syllabusAuthorityStatus: 'official_sem1_syllabus' | 'user_imported_syllabus' | 'needs_official_syllabus_import';
  syllabusVerificationNote?: string;
  category: PracticalCategory;
  existingExperimentId: string | null;
  existingExperimentTitle: string | null;
  existingModuleId: string | null;
  existingModuleTab?: string | null;
  preservedIds: string[];
  linkedAsset3dIds: string[];
  linkedInteractiveSimId?: string | null;
  linkedVisualIds: string[];
  referenceStrings: string[];
  structural: PracticalStructuralProfile;
  applicability: PracticalApplicabilityProfile;
  discrepancies: string[];
  legacyDuplicateRefs: string[];
  isEmbeddedTheoryPractical?: boolean;
  actionRoute: GapActionRoute;
}

export interface PracticalSubjectSlot {
  semesterId: PracticalSemesterId;
  semesterNumber: number;
  semesterLabel: string;
  subjectCode: string;
  subjectTitle: string;
  departmentId: string;
  syllabusAuthorityStatus: 'official_sem1_syllabus' | 'user_imported_syllabus' | 'needs_official_syllabus_import';
  credits?: string;
  hoursPerWeek?: string;
  minimumExperimentsRequired?: number;
  notes?: string;
}

export interface LegacyModuleDuplicateEntry {
  id: string;
  filePath: string;
  reportedTitle: string;
  reportedCourseCode: string;
  activeReplacementPath: string;
  activeCourseCode: string;
  issueType: 'Duplicate Experiment' | 'Outdated Content' | 'Catalog Mismatch';
  details: string;
  isMountedInApp: boolean;
  preservedActionNote: string;
}

export interface PracticalAuditItem extends PracticalCatalogEntry {
  verificationScope: PracticalVerificationScope;
  primaryStatus: PracticalAuditStatus;
  statuses: PracticalAuditStatus[];
  contentCompletenessPct: number;
  missingComponents: string[];
  liveVisualCount: number;
  live3dAssetCount: number;
  liveReferenceCount: number;
  liveSimRunCount: number;
  hasLocalStudentProgress: boolean;
  academicReviewReasons: string[];
  p52Reconstructed?: boolean;
  p52WorkflowStage?: 'audit_finding' | 'content_reconstruction' | 'source_mapping' | 'academic_review' | 'ready_for_learning';
  p52PdfEvidenceCount?: number;
}

export interface PracticalSubjectSummary {
  semesterId: PracticalSemesterId;
  semesterNumber: number;
  subjectCode: string;
  subjectTitle: string;
  departmentId: string;
  syllabusAuthorityStatus: 'official_sem1_syllabus' | 'user_imported_syllabus' | 'needs_official_syllabus_import';
  verificationScope: PracticalVerificationScope;
  totalExperiments: number;
  implementedCount: number;
  missingCount: number;
  syllabusAlignedCount: number;
  adequateCount: number;
  incompleteCount: number;
  needsReviewCount: number;
  duplicateOrConflictCount: number;
  averageCompletenessPct: number;
  simRunsTotal: number;
}

export interface PracticalSemesterSummary {
  semesterId: PracticalSemesterId;
  semesterNumber: number;
  semesterLabel: string;
  verificationScope: PracticalVerificationScope;
  totalSubjects: number;
  verifiedSubjectsCount: number;
  unverifiedSubjectsCount: number;
  totalExperiments: number;
  implementedCount: number;
  missingCount: number;
  verifiedCoveragePct: number | null;
  averageCompletenessPct: number;
}

export interface PracticalPriorityQueueItem {
  id: string;
  priorityTier: PracticalPriorityTier;
  priorityLabel: string;
  semesterId: PracticalSemesterId;
  semesterLabel: string;
  subjectCode: string;
  subjectTitle: string;
  experimentId: string;
  experimentTitle: string;
  statuses: PracticalAuditStatus[];
  reason: string;
  recommendedAction: string;
  actionRoute: GapActionRoute;
}

export interface PracticalAuditReport {
  generatedAt: number;
  totals: {
    semestersCovered: number;
    verifiedSubjectsCount: number;
    unverifiedSubjectSlotsCount: number;
    verifiedPracticalCount: number;
    verifiedImplementedCount: number;
    verifiedMissingCount: number;
    verifiedSyllabusAlignedCount: number;
    verifiedAdequateCount: number;
    verifiedIncompleteCount: number;
    verifiedNeedsReviewCount: number;
    verifiedCoveragePct: number;
    verifiedAdequacyPct: number;
    unverifiedFrameworkItemCount: number;
    unverifiedInteractiveSimsAttachedCount: number;
    legacyDuplicatesAndConflictsCount: number;
    missingReferencesCount: number;
    missingVisualsCount: number;
    simulationCandidateCount: number;
    totalInteractiveSimRuns: number;
  };
  standardizationSummary?: {
    reconstructedCount: number;
    readyForLearningCount: number;
    academicReviewCount: number;
    sourceBackedCount: number;
    studentNotebooksActiveCount: number;
    averageStandardizedScorePct: number;
  };
  semesters: PracticalSemesterSummary[];
  subjects: PracticalSubjectSummary[];
  items: PracticalAuditItem[];
  legacyDuplicates: LegacyModuleDuplicateEntry[];
  priorityQueue: PracticalPriorityQueueItem[];
  categoryBreakdown: Array<{
    category: PracticalCategory;
    count: number;
    implementedCount: number;
  }>;
  statusBreakdown: Array<{
    status: PracticalAuditStatus;
    count: number;
  }>;
}
