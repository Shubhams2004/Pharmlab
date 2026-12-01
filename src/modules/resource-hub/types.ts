import { Asset3DCategory, BPharmDepartmentId } from '../assets-3d/types';
import { BookDepartmentTag, DocumentCategory } from '../knowledge-library/types';
import { DepartmentId, VisualCategory } from '../visual-library/types';
import { HistologySystemId } from '../histology/types';

export type ResourceHubTab =
  | 'discover'
  | 'categories'
  | 'import'
  | 'visuals'
  | 'sources'
  | 'review'
  | 'saved';

export type ResourceProviderId =
  | 'europepmc'
  | 'pubmed'
  | 'pmc'
  | 'ncbi_bookshelf'
  | 'openstax'
  | 'wikimedia'
  | 'pubchem'
  | 'gbif'
  | 'histology_guide'
  | 'university_histology'
  | 'open_educational_repos'
  | 'direct_url_upload';

export type ResourceType =
  | 'textbook'
  | 'research_paper'
  | 'review_article'
  | 'anatomical_diagram'
  | 'histology_image'
  | 'scientific_illustration'
  | 'medical_reference'
  | 'educational_material'
  | 'model_3d'
  | 'video_embed'
  | 'dataset'
  | 'laboratory_apparatus'
  | 'practical_guide'
  | 'annotation_pack';

export type UniversalResourceCategory =
  | 'books_pdfs'
  | 'images_diagrams'
  | 'microscopy_histology'
  | 'models_3d'
  | 'videos'
  | 'research_papers'
  | 'datasets'
  | 'laboratory_apparatus'
  | 'practical_resources';

export type AcquisitionMethod = 'import' | 'embed' | 'link' | 'upload' | 'connect';

export type VerificationStatus =
  | 'verified_academic'
  | 'pending_review'
  | 'user_unverified'
  | 'rejected';

export type LicenseStatus =
  | 'verified_open'
  | 'verified_restricted'
  | 'license_unverified';

export type StorageLocation =
  | 'visual_library_idb'
  | 'knowledge_library_idb'
  | 'assets_3d_idb'
  | 'resource_hub_idb'
  | 'external_url'
  | 'external_embed';

export type PublicationDateWindow = 'all' | '1y' | '5y' | '10y';
export type ResourceSortMode = 'relevance' | 'date_desc';

export type ImportStatus =
  | 'external'
  | 'saved_reference'
  | 'pending_import'
  | 'imported'
  | 'failed'
  | 'unavailable';

export type AccessType =
  | 'open_access_pdf'
  | 'open_access_web'
  | 'abstract_only'
  | 'open_image'
  | 'embed_media'
  | 'local_upload'
  | 'external_portal'
  | 'wsi_external_only';

export type VisualDiscoveryCategoryId =
  | 'all'
  | 'human_anatomy'
  | 'organ_systems'
  | 'histology'
  | 'microscopy'
  | 'cells'
  | 'microorganisms'
  | 'pharmaceutical_sciences'
  | 'chemical_structures'
  | 'scientific_instruments'
  | 'pathology'
  | 'physiology';

export interface AcademicContextRef {
  id: string;
  kind:
    | 'department'
    | 'structure'
    | 'topic'
    | 'experiment'
    | 'equipment'
    | 'practical'
    | 'specimen'
    | 'subject';
  label: string;
  departmentId?: DepartmentId;
  structureId?: string;
  moduleId?: string;
  tab?: string;
  practicalId?: string;
  specimenId?: string;
  subjectCode?: string;
}

export interface ScientificResourceIdentifiers {
  pmid?: string;
  pmcid?: string;
  doi?: string;
  nbkId?: string;
  isbn?: string;
  openStaxSlug?: string;
  wikimediaPageId?: string;
  pubchemCid?: string;
  videoId?: string;
}

export interface ResourceAnnotationDraft {
  id: string;
  label: string;
  definition: string;
  location?: string;
  shortCode?: string;
  xPercent?: number;
  yPercent?: number;
}

export interface DatasetPreview {
  format: 'csv' | 'json' | 'annotations';
  fileName: string;
  byteSize: number;
  headers?: string[];
  rowCount?: number;
  previewRows?: Array<Record<string, string>>;
  jsonSummary?: string;
  parsedAnnotations?: ResourceAnnotationDraft[];
}

export interface StoredDatasetAsset {
  id: string;
  title: string;
  description: string;
  format: 'csv' | 'json' | 'annotations';
  fileName: string;
  byteSize: number;
  headers?: string[];
  rowCount?: number;
  previewRows?: Array<Record<string, string>>;
  rawText: string;
  parsedAnnotations?: ResourceAnnotationDraft[];
  departments: DepartmentId[];
  topics: string[];
  sourceName: string;
  sourceUrl?: string;
  creator: string;
  license: string;
  licenseStatus: LicenseStatus;
  attribution: string;
  verificationStatus: VerificationStatus;
  createdAt: number;
  updatedAt: number;
}

export interface ScientificResourceItem {
  id: string;
  providerId: ResourceProviderId;
  providerName: string;
  title: string;
  resourceType: ResourceType;
  authors: string[];
  journalOrPublisher: string;
  publicationDate: string;
  year: number | null;
  summary: string;
  abstractText?: string;
  sourceUrl: string;
  pdfUrl?: string;
  imageUrl?: string;
  previewUrl?: string;
  embedUrl?: string;
  embedProvider?: 'youtube' | 'vimeo' | 'wikimedia';
  modelUrl?: string;
  datasetUrl?: string;
  license: string;
  licenseUrl?: string;
  licenseStatus?: LicenseStatus;
  attribution?: string;
  isOpenAccess: boolean;
  isPermissiveLicense: boolean;
  licenseWarning?: string;
  accessType: AccessType;
  canDirectImportVisual: boolean;
  canAttemptDirectPdfImport: boolean;
  isWsiFormat?: boolean;
  wsiFormatNote?: string;
  identifiers: ScientificResourceIdentifiers;
  topics: string[];
  suggestedCategory: VisualCategory;
  suggestedUniversalCategory?: UniversalResourceCategory;
  suggestedDepartments: DepartmentId[];
  mimeType?: string;
  width?: number;
  height?: number;
  byteSize?: number;
  relevanceScore: number;
}

export interface ProviderCapabilities {
  id: ResourceProviderId;
  name: string;
  shortName: string;
  description: string;
  baseDomain: string;
  homepageUrl?: string;
  supportedTypes: ResourceType[];
  corsSearchSupported: boolean;
  accessMode: 'live_cors_api' | 'portal_connect' | 'local_and_url';
  directBrowserPdfImportNote: string;
  apiOrCorsLimitationNote?: string;
  defaultEnabled: boolean;
  requiresApiKey: boolean;
  searchPortalTemplate?: string;
}

export interface SavedResourceRecord {
  id: string;
  resourceKey: string;
  resource: ScientificResourceItem;
  status: ImportStatus;
  universalCategory?: UniversalResourceCategory;
  acquisitionMethod?: AcquisitionMethod;
  verificationStatus?: VerificationStatus;
  licenseStatus?: LicenseStatus;
  storageLocation?: StorageLocation;
  destination?:
    | 'visual_library'
    | 'knowledge_library'
    | 'assets_3d'
    | 'resource_hub_datasets'
    | 'embed_player'
    | 'reference_list';
  linkedBookId?: string;
  linkedVisualId?: string;
  linkedAsset3dId?: string;
  linkedDatasetId?: string;
  histologySystemId?: HistologySystemId;
  histologyReviewNote?: string;
  annotations?: ResourceAnnotationDraft[];
  linkedContexts: AcademicContextRef[];
  linkedTopics: string[];
  importNote?: string;
  lastError?: string;
  savedAt: number;
  updatedAt: number;
}

export interface ImportHistoryEntry {
  id: string;
  timestamp: number;
  title: string;
  sourceUrl?: string;
  resourceType: ResourceType;
  universalCategory: UniversalResourceCategory;
  acquisitionMethod: AcquisitionMethod;
  stage: string;
  status: 'success' | 'failed' | 'blocked_cors' | 'pending_review' | 'wsi_external_only';
  message: string;
  errorDetail?: string;
  resourceKey?: string;
}

export interface UnifiedResourceEntry {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  universalCategory: UniversalResourceCategory;
  resourceType: ResourceType;
  acquisitionMethod: AcquisitionMethod;
  verificationStatus: VerificationStatus;
  licenseStatus: LicenseStatus;
  storageLocation: StorageLocation;
  sourceName: string;
  sourceUrl?: string;
  embedUrl?: string;
  previewImageUrl?: string;
  authors: string[];
  publicationDate: string;
  license: string;
  attribution: string;
  departments: DepartmentId[];
  topics: string[];
  contexts: AcademicContextRef[];
  width?: number;
  height?: number;
  byteSize?: number;
  pageCount?: number;
  modelFormat?: string;
  datasetMeta?: {
    datasetId: string;
    format: 'csv' | 'json' | 'annotations';
    rowCount?: number;
    headers?: string[];
  };
  annotationsCount?: number;
  isBuiltIn: boolean;
  linkedBookId?: string;
  linkedVisualId?: string;
  linkedAsset3dId?: string;
  linkedDatasetId?: string;
  savedRecordId?: string;
  histologySystemId?: HistologySystemId;
  updatedAt: number;
}

export interface ResourceDiscoveryFilters {
  providers?: ResourceProviderId[];
  resourceTypes?: ResourceType[];
  dateWindow?: PublicationDateWindow;
  sortMode?: ResourceSortMode;
}

export interface ProviderSearchResponse {
  providerId: ResourceProviderId;
  items: ScientificResourceItem[];
  warning?: string;
}

export interface UnifiedDiscoveryResult {
  items: ScientificResourceItem[];
  warnings: string[];
  providerCounts: Partial<Record<ResourceProviderId, number>>;
  offline: boolean;
}

export interface DuplicateDetectionResult {
  isDuplicate: boolean;
  reason?: string;
  savedRecord?: SavedResourceRecord;
  existingBookId?: string;
  existingBookTitle?: string;
  existingVisualId?: string;
  existingVisualTitle?: string;
  existingAsset3dId?: string;
  existingAsset3dTitle?: string;
  existingDatasetId?: string;
  existingDatasetTitle?: string;
}

export interface PdfImportOverrides {
  title?: string;
  category: DocumentCategory;
  department: BookDepartmentTag;
  contexts: AcademicContextRef[];
  topics: string[];
  note?: string;
}

export interface VisualImportOverrides {
  title?: string;
  category: VisualCategory;
  departments: DepartmentId[];
  contexts: AcademicContextRef[];
  topics: string[];
  note?: string;
  submitForHistologyReview?: boolean;
  histologySystemId?: HistologySystemId;
  annotations?: ResourceAnnotationDraft[];
}

export interface Model3DImportOverrides {
  title?: string;
  description?: string;
  category: Asset3DCategory;
  departments: BPharmDepartmentId[];
  contexts: AcademicContextRef[];
  topics: string[];
  creator?: string;
  license?: string;
  sourceName?: string;
  sourceUrl?: string;
  note?: string;
}

export interface DatasetImportOverrides {
  title?: string;
  description?: string;
  departments: DepartmentId[];
  contexts: AcademicContextRef[];
  topics: string[];
  creator?: string;
  license?: string;
  sourceName?: string;
  sourceUrl?: string;
  note?: string;
}
