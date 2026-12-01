import { InteractiveAnnotation } from '../visual-library/academicTypes';
import { VisualMediaItem } from '../visual-library/types';

export type HistologySystemId =
  | 'digestive'
  | 'cardiovascular'
  | 'respiratory'
  | 'urinary'
  | 'nervous'
  | 'endocrine'
  | 'lymphatic'
  | 'musculoskeletal';

export type HistologyStructureLayer =
  | 'epithelium_parenchyma'
  | 'stroma_connective'
  | 'vascular_muscular'
  | 'specialized';

export type HistologyDifficulty = 'easy' | 'moderate' | 'difficult';

export type DigestiveRegionGroup =
  | 'upper_gi'
  | 'accessory_glands'
  | 'small_intestine'
  | 'large_intestine';

export type HistologyLearningMode = 'learn' | 'compare' | 'spot';

export interface HistologyMicroscopicStructure extends InteractiveAnnotation {
  tissueLayer: string;
  diagnosticAppearance: string;
  pharmaceuticalRelevance?: string;
  layerGroup?: HistologyStructureLayer;
}

export interface HistologySecondaryView {
  id: string;
  label: string;
  stain: string;
  magnificationNote: string;
  /** Verified optical objective capture label when distinct optical magnification plates exist */
  opticalMagnificationLabel?: string;
  /** Set true when an alternate plate contains text legends and must be hidden during blind spotting */
  hideInSpotting?: boolean;
  /** Authentic printed scale bar verified directly in the source plate/metadata */
  hasPrintedScaleBar?: {
    label: string;
    micrometers?: number;
  };
  imageUrl: string;
  fullResolutionUrl: string;
  sourceUrl: string;
  width: number;
  height: number;
  creator: string;
  license: string;
  licenseUrl: string;
  caption: string;
  structures: HistologyMicroscopicStructure[];
}

export interface HistologyExamQuestion {
  id: string;
  difficulty: HistologyDifficulty;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  questionKind?: 'organ_spot' | 'structure_id' | 'comparison' | 'theory';
}

export interface DigestiveHistologySpecimen {
  id: string;
  orderIndex: number;
  visualId: string;
  subjectId: string;
  anatomyCatalogId: string;
  /** P6.2 tissue system grouping (defaults to 'digestive' for P6.1 specimens) */
  systemId?: HistologySystemId;
  systemLabel?: string;
  difficulty?: HistologyDifficulty;
  opticalMagnificationLabel?: string;
  /** Authentic printed scale bar verified directly in the source plate/metadata */
  hasPrintedScaleBar?: {
    label: string;
    micrometers?: number;
  };
  studyTopicId?: string;
  studySubjectCode?: string;
  organName: string;
  scientificName: string;
  regionGroup: DigestiveRegionGroup | HistologySystemId;
  tissueName: string;
  stain: string;
  magnificationNote: string;
  specimenScopeNote: string;
  imageUrl: string;
  fullResolutionUrl: string;
  sourceUrl: string;
  width: number;
  height: number;
  creator: string;
  license: string;
  licenseUrl: string;
  attribution: string;
  verificationStatus: 'source_verified';
  tissueIdentificationGuide: string;
  keyMicroscopicStructures: string[];
  histologicalCharacteristics: string[];
  practicalExamPoints: string[];
  differentialFeatures: Array<{
    compareWith: string;
    distinguishingPoint: string;
  }>;
  acceptedSpotAnswers: string[];
  spottingCluePrompt: string;
  structures: HistologyMicroscopicStructure[];
  spottingQuestions: HistologyExamQuestion[];
  secondaryViews?: HistologySecondaryView[];
  /** Optional bridge if inspecting a user-uploaded microscopy slide */
  customVisualItem?: VisualMediaItem;
}

export type HistologySpecimen = DigestiveHistologySpecimen;

export interface HistologySystemMeta {
  id: HistologySystemId;
  label: string;
  shortLabel: string;
  description: string;
  studyTopicId: string;
  studySubjectCode: string;
}

export interface TissueComparisonRow {
  criterion: string;
  leftValue: string;
  rightValue: string;
}

export interface TissueComparisonPreset {
  id: string;
  title: string;
  subtitle: string;
  leftSpecimenId: string;
  rightSpecimenId: string;
  /** Optional third specimen (e.g. Cardiac/Skeletal/Smooth trio quick swap) */
  additionalSpecimenIds?: string[];
  rows: TissueComparisonRow[];
  examTakeaway: string;
  comparisonQuestions: HistologyExamQuestion[];
}

export interface HistologyIncorrectReviewItem {
  id: string;
  specimenId: string;
  kind: 'organ_spot' | 'structure_id' | 'mcq' | 'comparison';
  prompt: string;
  submittedAnswer: string;
  correctAnswer: string;
  explanation: string;
  createdAt: number;
  attempts: number;
}

export interface HistologySpottingRecord {
  specimenId: string;
  attempts: number;
  correctCount: number;
  lastAttemptCorrect: boolean;
  lastGuess?: string;
  answeredMcqIds: string[];
  correctMcqIds: string[];
  updatedAt: number;
}

export interface HistologyProgressState {
  studiedSpecimenIds: string[];
  spottingBySpecimen: Record<string, HistologySpottingRecord>;
  notesBySpecimen: Record<string, string>;
  favoriteSpecimenIds: string[];
  recentlyViewedIds: string[];
  incorrectReviewQueue: HistologyIncorrectReviewItem[];
}

export interface HistologyLabJumpTarget {
  specimenId?: string | null;
  mode?: HistologyLearningMode | null;
  systemId?: HistologySystemId | null;
  comparisonId?: string | null;
  nonce: number;
}

