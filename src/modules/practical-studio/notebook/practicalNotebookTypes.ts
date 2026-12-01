import { PracticalSemesterId } from '../../coverage-analyzer/practicalTypes';
import {
  ObservationRow,
  PracticalSectionKey,
  StandardizedPracticalRecord,
  StudentPracticalNotebook
} from '../types';

export type NotebookRecordStatus =
  | 'not_started'
  | 'draft'
  | 'in_progress'
  | 'completed'
  | 'needs_revision';

export type NotebookCompletionBasis =
  | 'none'
  | 'self_reported'
  | 'academically_verified';

export type NotebookObservationOrigin =
  | 'student_entered'
  | 'simulated';

export interface NotebookObservationEntry extends ObservationRow {
  origin: NotebookObservationOrigin;
  sourceSimulationId?: string;
  sourceSimulationTitle?: string;
  conditions?: string;
  recordedAt: string;
  unitsNote?: string;
  rowNotes?: string;
}

export interface NotebookCalculationRecord {
  inputs: Record<string, string>;
  autoCalculatedLabel: string;
  autoCalculatedValue: string;
  autoCalculatedDetail: string;
  studentEnteredResult: string;
  studentUnit: string;
  intermediateWork: string;
  mistakeCorrectionNote: string;
  verifiedAccuracyPct?: number | null;
  isWithinTolerance?: boolean | null;
  updatedAt: number;
}

export interface NotebookSectionOverrides {
  experimentDate: string;
  aim: string;
  principle: string;
  requirementsText: string;
  procedureText: string;
  interpretation: string;
  precautionsText: string;
  vivaPrepNotes: string;
  referencesText: string;
  personalNotes: string;
}

export interface NotebookRevisionSnapshot {
  id: string;
  savedAt: number;
  summary: string;
  changedSections: string[];
  statusAtRevision: NotebookRecordStatus;
  snapshot: {
    sectionOverrides: Partial<NotebookSectionOverrides>;
    observationRows: NotebookObservationEntry[];
    calculationRecord: NotebookCalculationRecord;
    studentResultText: string;
    studentNotes: string;
  };
}

export interface DigitalPracticalNotebookRecord extends StudentPracticalNotebook {
  recordId: string;
  catalogEntryId: string;
  semesterId: PracticalSemesterId;
  semesterLabel: string;
  subjectCode: string;
  subjectTitle: string;
  experimentTitle: string;
  notebookStatus: NotebookRecordStatus;
  completionBasis: NotebookCompletionBasis;
  academicChecklistPassed: boolean;
  missingAcademicCriteria: string[];
  sectionOverrides: Partial<NotebookSectionOverrides>;
  modifiedSections: string[];
  richObservationRows: NotebookObservationEntry[];
  calculationRecord: NotebookCalculationRecord;
  revisions: NotebookRevisionSnapshot[];
  createdAt: number;
  lastSavedAt: number;
  schemaVersion: 2;
}

export interface ResolvedNotebookDocument {
  record: DigitalPracticalNotebookRecord;
  master: StandardizedPracticalRecord;
  effectiveSections: NotebookSectionOverrides;
}

export interface NotebookCompletionEvaluation {
  applicableCriteriaCount: number;
  satisfiedCriteriaCount: number;
  readinessPct: number;
  academicallyReady: boolean;
  missingCriteria: string[];
  checklist: Array<{ id: string; label: string; met: boolean; applicable: boolean }>;
}

export interface NotebookDashboardStats {
  totalCatalogPracticals: number;
  startedOrCreatedCount: number;
  notStartedCount: number;
  draftCount: number;
  inProgressCount: number;
  completedCount: number;
  academicallyVerifiedCount: number;
  selfReportedOnlyCount: number;
  needsRevisionCount: number;
  totalObservationsLogged: number;
  simulatedObservationsImported: number;
  bookmarkedCount: number;
}

export interface NotebookStorageStats {
  recordCount: number;
  estimatedLocalStorageBytes: number;
  indexedDbAvailable: boolean;
  localStorageAvailable: boolean;
  maxRevisionsPerRecord: number;
}

export type NotebookEditorSectionFocus =
  | PracticalSectionKey
  | 'identity'
  | 'precautions'
  | 'notes';
