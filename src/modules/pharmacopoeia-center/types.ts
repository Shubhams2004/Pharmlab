import { BookDepartmentTag } from '../knowledge-library/types';
import { SourcePriorityTier } from '../study-mode/types';

export type PharmacopoeiaCenterTab =
  | 'dashboard'
  | 'directory'
  | 'compare'
  | 'portals'
  | 'drugs'
  | 'monographs'
  | 'analytical'
  | 'drug_compare';

export interface PharmacopoeiaCenterJumpTarget {
  tab?: PharmacopoeiaCenterTab | null;
  entryId?: string | null;
  drugId?: string | null;
  query?: string | null;
  department?: string | null;
  nonce: number;
}

export type CompendiumAccessType =
  | 'open_access_portal'
  | 'national_portal_partial'
  | 'subscription_portal'
  | 'local_pdf_linked';

export interface PharmacopoeiaDirectoryEntry {
  id: string;
  code: 'IP' | 'BP' | 'USP-NF' | 'Ph. Eur.' | 'Ph. Int.' | 'JP' | 'ChP' | 'Martindale';
  name: string;
  issuingAuthority: string;
  jurisdiction: string;
  scopeSummary: string;
  accessType: CompendiumAccessType;
  accessSummary: string;
  officialPortalUrl: string;
  referenceItemId?: string;
  monographStructure: string[];
  analyticalHighlights: string[];
  bpharmRelevance: string;
}

export type DataProvenanceKind =
  | 'textbook_derived'
  | 'imported_pdf'
  | 'official_pharmacopoeial'
  | 'public_academic'
  | 'user_added'
  | 'ai_draft';

export const PROVENANCE_LABELS: Record<DataProvenanceKind, string> = {
  textbook_derived: 'Textbook-derived',
  imported_pdf: 'Imported PDF',
  official_pharmacopoeial: 'Official pharmacopoeial',
  public_academic: 'Public academic resource',
  user_added: 'User-added',
  ai_draft: 'AI draft (unverified)'
};

export type AnalyticalTechniqueType =
  | 'UV-Vis Spectrophotometry'
  | 'IR Spectroscopy'
  | 'HPLC'
  | 'TLC'
  | 'Titrimetry'
  | 'Potentiometry'
  | 'Gravimetry'
  | 'Dissolution'
  | 'Limit Test'
  | 'Qualitative Chemical Test';

export const ANALYTICAL_TECHNIQUES: AnalyticalTechniqueType[] = [
  'UV-Vis Spectrophotometry',
  'IR Spectroscopy',
  'HPLC',
  'TLC',
  'Titrimetry',
  'Potentiometry',
  'Gravimetry',
  'Dissolution',
  'Limit Test',
  'Qualitative Chemical Test'
];

export type DrugSectionKey =
  | 'identity'
  | 'pharmaceutical'
  | 'analytical'
  | 'academic'
  | 'monographs';

export interface SectionProvenanceRecord {
  provenance: DataProvenanceKind;
  sourceNote: string;
  verified: boolean;
  updatedAt: number;
}

export interface DrugAnalyticalMethod {
  id: string;
  technique: AnalyticalTechniqueType;
  methodName: string;
  purpose: 'Identification' | 'Assay' | 'Purity / Limit Test' | 'Dissolution' | 'Standardization';
  principle: string;
  applicableSubstance: string;
  instrument: string;
  procedureSummary?: string;
  calculations?: string;
  resultInterpretation?: string;
  sourceReferences: string[];
  provenance: DataProvenanceKind;
  relatedExperimentId?: string;
  relatedInteractiveSimId?: string;
  apparatusId?: string;
}

export interface DrugPharmacopoeialRef {
  pharmacopoeiaCode: 'IP' | 'BP' | 'USP-NF' | 'Ph. Eur.' | 'JP' | 'ChP' | 'Ph. Int.';
  pharmacopoeiaName: string;
  monographTitle: string;
  verifiedEdition?: string;
  officialPortalUrl: string;
  monographStatus: 'official_listing_verified' | 'local_pdf_linked' | 'portal_reference_only';
  linkedBookId?: string;
  linkedPageNumber?: number;
  notes?: string;
}

export interface DrugAcademicConnection {
  subjectCode: string;
  subjectTitle: string;
  unitLabel: string;
  topicTitle: string;
  topicId?: string;
  departmentId: BookDepartmentTag | 'general_pharmacy' | 'inorganic' | 'pharmacognosy' | 'anatomy' | 'python';
  experimentId?: string;
  interactiveSimId?: string;
  apparatusId?: string;
  recommendedTextbookTitle?: string;
}

export interface DrugEvidenceAttachment {
  id: string;
  targetSection: DrugSectionKey;
  bookId: string;
  bookTitle: string;
  authors?: string;
  edition?: string;
  chapterHeading?: string;
  pageNumber: number;
  excerpt: string;
  priorityTier: SourcePriorityTier;
  provenance: DataProvenanceKind;
  attachedAt: number;
}

export interface DrugRecord {
  id: string;
  genericName: string;
  chemicalName?: string;
  synonyms: string[];
  salts: string[];
  apiName: string;
  dosageForms: string[];
  drugClass: string;
  molecularFormula?: string;
  molecularWeight?: string;
  pubchemCid?: string;
  chemicalStructureUrl?: string;
  chemicalStructureSource?: string;
  asset3dQuery?: string;

  // Pharmaceutical Information
  physicalProperties?: string;
  solubility?: string;
  stability?: string;
  storage?: string;
  pharmaceuticalApplications?: string;

  // Analytical Intelligence
  identificationTests: string[];
  assayMethods: string[];
  analyticalMethods: DrugAnalyticalMethod[];
  qcTests: string[];
  impurityNotes?: string;
  calculations: string[];

  // Academic & Pharmacopoeial Connections
  academicConnections: DrugAcademicConnection[];
  pharmacopoeialRefs: DrugPharmacopoeialRef[];

  // Evidence, Provenance & User State
  evidenceAttachments: DrugEvidenceAttachment[];
  provenanceBySection: Partial<Record<DrugSectionKey, SectionProvenanceRecord>>;
  personalNotes?: string;
  bookmarked: boolean;
  isSystemCatalog?: boolean;
  createdAt: number;
  updatedAt: number;
  lastOpenedAt: number | null;
}

export interface MonographDiscoveryResult {
  id: string;
  priorityTier: 1 | 2 | 3 | 4 | 5;
  priorityLabel: string;
  pharmacopoeia: string;
  monographTitle: string;
  drugName: string;
  edition?: string;
  sourceType:
    | 'Imported Pharmacopoeia PDF'
    | 'PharmaLab Reference Document'
    | 'Official Pharmacopoeial Portal'
    | 'Academic Reference'
    | 'External Scientific Resource';
  accessStatus:
    | 'full_text_local_pdf'
    | 'catalog_reference_only'
    | 'official_portal_link'
    | 'academic_excerpt'
    | 'external_index';
  isFullMonographAvailable: boolean;
  pageNumber?: number;
  bookId?: string;
  referenceId?: string;
  externalUrl?: string;
  excerpt?: string;
  disclaimer: string;
}

export interface DrugSearchHit {
  drug: DrugRecord;
  score: number;
  matchReason: string;
}
