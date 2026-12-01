import { PracticalSemesterId } from '../../coverage-analyzer/practicalTypes';
import { VisualCategory } from '../../visual-library/types';

export type PracticalVisualCategory =
  | 'Apparatus'
  | 'Instrument'
  | 'Specimen'
  | 'Microscope'
  | 'Experimental setup'
  | 'Pharmaceutical formulation'
  | 'Manufacturing equipment'
  | 'Anatomy'
  | 'Chemistry'
  | 'Pharmacognosy'
  | 'Microbiology';

export const PRACTICAL_VISUAL_CATEGORIES: PracticalVisualCategory[] = [
  'Apparatus',
  'Instrument',
  'Specimen',
  'Microscope',
  'Experimental setup',
  'Pharmaceutical formulation',
  'Manufacturing equipment',
  'Anatomy',
  'Chemistry',
  'Pharmacognosy',
  'Microbiology'
];

export type PracticalVisualRole =
  | 'apparatus'
  | 'instrument'
  | 'setup'
  | 'specimen'
  | 'microscope'
  | 'histology'
  | 'anatomy'
  | 'formulation'
  | 'manufacturing'
  | 'procedure'
  | 'figure_graph'
  | 'qc_instrument';

export const PRACTICAL_VISUAL_ROLE_LABELS: Record<PracticalVisualRole, string> = {
  apparatus: 'Laboratory Apparatus',
  instrument: 'Instrument Photograph',
  setup: 'Experimental Setup',
  specimen: 'Crude Drug / Biological Specimen',
  microscope: 'Microscope / Microscopy View',
  histology: 'Histological Slide / Tissue',
  anatomy: 'Anatomical Specimen / Model',
  formulation: 'Pharmaceutical Dosage Form',
  manufacturing: 'Manufacturing Equipment',
  procedure: 'Laboratory Procedure Plate',
  figure_graph: 'Scientific Figure / Graph',
  qc_instrument: 'Quality-Control Instrument'
};

export type VisualQcStatus =
  | 'Verified Relevant'
  | 'Source Verified'
  | 'Needs Review'
  | 'Incorrect or Unrelated'
  | 'Low Quality'
  | 'Missing Attribution'
  | 'Missing License Information';

export const ALL_VISUAL_QC_STATUSES: VisualQcStatus[] = [
  'Verified Relevant',
  'Source Verified',
  'Needs Review',
  'Incorrect or Unrelated',
  'Low Quality',
  'Missing Attribution',
  'Missing License Information'
];

export type RelevanceAssessmentState =
  | 'verified_relevant'
  | 'needs_review'
  | 'incorrect_unrelated';

export type LabelsAccuracyState =
  | 'verified_accurate'
  | 'unlabeled_or_unverified'
  | 'mismatch_flagged';

export type ImageQualityFlag = 'ok' | 'low_resolution' | 'blurry_or_unusable';

export interface PracticalVisualQcAssessment {
  relevanceState: RelevanceAssessmentState;
  labelsAccuracyState: LabelsAccuracyState;
  sourceVerified: boolean;
  licenseVerified: boolean;
  attributionComplete: boolean;
  qualityFlag: ImageQualityFlag;
  reviewerNotes?: string;
  reviewedAt?: number;
}

export interface TextbookPageReference {
  bookId?: string;
  bookTitle: string;
  pageNumber?: number;
  figureLabel?: string;
  sourceTier: 'user_uploaded_pdf' | 'pdf_library' | 'open_access' | 'academic_reference';
}

export interface PracticalVisualLink {
  id: string;
  practicalCatalogId: string;
  visualId: string;
  practicalCategory: PracticalVisualCategory;
  roles: PracticalVisualRole[];
  practicalCaption?: string;
  textbookPageRef?: TextbookPageReference;
  qcAssessment: PracticalVisualQcAssessment;
  computedQcStatuses: VisualQcStatus[];
  attachedAt: number;
  updatedAt: number;
}

export interface PracticalVisualNeedSpec {
  role: PracticalVisualRole;
  category: PracticalVisualCategory;
  label: string;
  rationale: string;
  priority: 'essential' | 'recommended';
}

export interface PracticalVisualRequirementProfile {
  practicalCatalogId: string;
  visualRequirementTier: 'essential_visual' | 'recommended_visual' | 'optional_conceptual';
  needs: PracticalVisualNeedSpec[];
  recommendedSearchQueries: string[];
  shouldShow3D: boolean;
  threeDGuidance: string;
  expectedVisualNote: string;
}

export type PracticalVisualGapKind =
  | 'no_relevant_visuals'
  | 'inadequate_visuals'
  | 'low_quality_images'
  | 'missing_apparatus_visual'
  | 'missing_setup_visual'
  | 'missing_specimen_visual'
  | 'missing_instrument_identification'
  | 'broken_visual_reference'
  | 'qc_attention_needed';

export interface PracticalVisualGapItem {
  practicalCatalogId: string;
  experimentId: string;
  semesterId: PracticalSemesterId;
  semesterLabel: string;
  semesterNumber: number;
  subjectCode: string;
  subjectTitle: string;
  title: string;
  syllabusVerified: boolean;
  priorityRank: 1 | 2 | 3 | 4;
  priorityLabel: string;
  gapKinds: PracticalVisualGapKind[];
  missingNeeds: PracticalVisualNeedSpec[];
  brokenVisualIds: string[];
  linkedVisualCount: number;
  verifiedVisualCount: number;
  qcIssuesCount: number;
  summary: string;
  recommendedNextStep: string;
}

export interface PracticalVisualGapReport {
  generatedAt: number;
  totals: {
    totalPracticals: number;
    visualRequiredPracticals: number;
    optionalNonVisualPracticals: number;
    practicalsWithVerifiedVisuals: number;
    practicalsWithNoRelevantVisuals: number;
    practicalsWithInadequateVisuals: number;
    practicalsWithBrokenRefs: number;
    totalUniqueLinkedVisuals: number;
    totalPracticalLinks: number;
    qcCounts: Record<VisualQcStatus, number>;
    gapKindCounts: Record<PracticalVisualGapKind, number>;
  };
  categoryCounts: Record<PracticalVisualCategory, number>;
  priorityQueue: PracticalVisualGapItem[];
  allEntriesStatus: PracticalVisualGapItem[];
}

export function mapVisualCategoryToPracticalCategory(
  cat: VisualCategory,
  contextText = ''
): PracticalVisualCategory {
  const lower = contextText.toLowerCase();
  if (/dissolution|tablet|compression|granulat|fluid bed|coating|autoclave|capsule filling/.test(lower)) {
    return 'Manufacturing equipment';
  }
  if (/emulsion|suspension|ointment|suppository|syrup|dosage form|compounding|powder paper/.test(lower)) {
    return 'Pharmaceutical formulation';
  }
  if (/bacteria|gram stain|agar|culture|colony|petri|aseptic|inoculation/.test(lower)) {
    return 'Microbiology';
  }
  if (/pharmacognosy|stoma|trichome|crude drug|herbarium|tulsi|ashwagandha|curcuma|senna/.test(lower)) {
    return 'Pharmacognosy';
  }
  if (/spectrophotometer|hplc|chromatograph|ph meter|colorimeter|nephelometer|ecg|sphygmomanometer/.test(lower)) {
    return 'Instrument';
  }
  if (/setup|titration|limit test|gutzeit|nessler|thiele|distillation|diffusion cell/.test(lower)) {
    return 'Experimental setup';
  }

  switch (cat) {
    case 'anatomy':
      return 'Anatomy';
    case 'microscopy':
      return 'Microscope';
    case 'apparatus':
      return 'Apparatus';
    case 'botany':
      return 'Pharmacognosy';
    case 'chemistry':
      return 'Chemistry';
    case 'microbiology':
      return 'Microbiology';
    case 'pharmacology':
    case 'clinical':
      return 'Instrument';
    default:
      return 'Apparatus';
  }
}

export function mapPracticalCategoryToVisualCategory(
  cat: PracticalVisualCategory
): VisualCategory {
  switch (cat) {
    case 'Apparatus':
    case 'Experimental setup':
    case 'Manufacturing equipment':
      return 'apparatus';
    case 'Instrument':
      return 'apparatus';
    case 'Microscope':
      return 'microscopy';
    case 'Specimen':
    case 'Pharmacognosy':
      return 'botany';
    case 'Anatomy':
      return 'anatomy';
    case 'Chemistry':
      return 'chemistry';
    case 'Microbiology':
      return 'microbiology';
    case 'Pharmaceutical formulation':
      return 'clinical';
  }
}
