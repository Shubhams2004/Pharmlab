import { Asset3DItem } from '../assets-3d/types';
import { HistologySystemId } from '../histology/types';
import { LibraryBookMeta } from '../knowledge-library/types';
import { DepartmentId, VisualMediaItem } from '../visual-library/types';
import { getDefaultEnabledProviders } from './providers/registry';
import {
  AcademicContextRef,
  AcquisitionMethod,
  DuplicateDetectionResult,
  ImportHistoryEntry,
  ImportStatus,
  LicenseStatus,
  ResourceAnnotationDraft,
  ResourceProviderId,
  SavedResourceRecord,
  ScientificResourceItem,
  StorageLocation,
  StoredDatasetAsset,
  UnifiedResourceEntry,
  UniversalResourceCategory,
  VerificationStatus
} from './types';
import {
  buildCanonicalResourceKey,
  inferLicenseStatus,
  mapResourceToUniversalCategory,
  sanitizeHttpUrl
} from './utils';

const STORAGE_KEY = 'pharmlab_resource_hub_v1';
const MAX_HISTORY_ENTRIES = 120;

export interface ResourceHubPersistedState {
  savedRecords: SavedResourceRecord[];
  enabledProviders: Record<ResourceProviderId, boolean>;
  recentQueries: string[];
  importHistory: ImportHistoryEntry[];
}

function getDefaultState(): ResourceHubPersistedState {
  return {
    savedRecords: [],
    enabledProviders: getDefaultEnabledProviders(),
    recentQueries: [],
    importHistory: []
  };
}

export function loadResourceHubState(): ResourceHubPersistedState {
  if (typeof localStorage === 'undefined') return getDefaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultState();
    const parsed = JSON.parse(raw) as Partial<ResourceHubPersistedState>;
    return {
      savedRecords: Array.isArray(parsed.savedRecords) ? parsed.savedRecords : [],
      enabledProviders: {
        ...getDefaultEnabledProviders(),
        ...(parsed.enabledProviders || {})
      },
      recentQueries: Array.isArray(parsed.recentQueries) ? parsed.recentQueries : [],
      importHistory: Array.isArray(parsed.importHistory) ? parsed.importHistory : []
    };
  } catch {
    return getDefaultState();
  }
}

function persistState(state: ResourceHubPersistedState): ResourceHubPersistedState {
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors on non-critical metadata
    }
  }
  return state;
}

export function setProviderEnabled(
  providerId: ResourceProviderId,
  enabled: boolean
): ResourceHubPersistedState {
  const current = loadResourceHubState();
  return persistState({
    ...current,
    enabledProviders: {
      ...current.enabledProviders,
      [providerId]: enabled
    }
  });
}

export function addRecentSearchQuery(query: string): ResourceHubPersistedState {
  const clean = query.trim();
  const current = loadResourceHubState();
  if (clean.length < 2) return current;
  const next = [
    clean,
    ...current.recentQueries.filter((q) => q.toLowerCase() !== clean.toLowerCase())
  ].slice(0, 8);
  return persistState({
    ...current,
    recentQueries: next
  });
}

export function recordImportHistoryEntry(
  entry: Omit<ImportHistoryEntry, 'id' | 'timestamp'>
): ResourceHubPersistedState {
  const current = loadResourceHubState();
  const full: ImportHistoryEntry = {
    ...entry,
    id: `imp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp: Date.now()
  };
  const nextHistory = [full, ...current.importHistory].slice(0, MAX_HISTORY_ENTRIES);
  return persistState({
    ...current,
    importHistory: nextHistory
  });
}

export function clearImportHistory(): ResourceHubPersistedState {
  const current = loadResourceHubState();
  return persistState({
    ...current,
    importHistory: []
  });
}

function mergeContexts(
  existing: AcademicContextRef[] = [],
  incoming: AcademicContextRef[] = []
): AcademicContextRef[] {
  const map = new Map<string, AcademicContextRef>();
  for (const c of existing || []) map.set(c.id, c);
  for (const c of incoming || []) map.set(c.id, c);
  return Array.from(map.values());
}

function mergeTopics(existing: string[] = [], incoming: string[] = []): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of [...(existing || []), ...(incoming || [])]) {
    const clean = item.trim();
    if (!clean) continue;
    const lower = clean.toLowerCase();
    if (seen.has(lower)) continue;
    seen.add(lower);
    out.push(clean);
  }
  return out;
}

export function upsertSavedResourceRecord(
  item: ScientificResourceItem,
  opts: {
    status: ImportStatus;
    universalCategory?: UniversalResourceCategory;
    acquisitionMethod?: AcquisitionMethod;
    verificationStatus?: VerificationStatus;
    licenseStatus?: LicenseStatus;
    storageLocation?: StorageLocation;
    destination?: SavedResourceRecord['destination'];
    linkedBookId?: string;
    linkedVisualId?: string;
    linkedAsset3dId?: string;
    linkedDatasetId?: string;
    histologySystemId?: HistologySystemId;
    histologyReviewNote?: string;
    annotations?: ResourceAnnotationDraft[];
    contexts?: AcademicContextRef[];
    topics?: string[];
    importNote?: string;
    lastError?: string;
  }
): { state: ResourceHubPersistedState; record: SavedResourceRecord } {
  const current = loadResourceHubState();
  const resourceKey = buildCanonicalResourceKey(item);
  const now = Date.now();
  const existingIdx = current.savedRecords.findIndex(
    (r) => r.resourceKey === resourceKey || r.resource.id === item.id
  );

  const computedUniversalCategory =
    opts.universalCategory ||
    item.suggestedUniversalCategory ||
    mapResourceToUniversalCategory({
      resourceType: item.resourceType,
      visualCategory: item.suggestedCategory,
      hasPracticalContext: Boolean(
        opts.contexts?.some((c) => c.kind === 'practical' || c.kind === 'experiment')
      )
    });

  const computedLicenseStatus =
    opts.licenseStatus ||
    item.licenseStatus ||
    inferLicenseStatus(item.license, item.isPermissiveLicense);

  const computedAcquisition: AcquisitionMethod =
    opts.acquisitionMethod ||
    (opts.destination === 'embed_player' || item.embedUrl
      ? 'embed'
      : opts.destination === 'reference_list'
        ? item.accessType === 'external_portal'
          ? 'connect'
          : 'link'
        : 'import');

  const computedVerification: VerificationStatus =
    opts.verificationStatus ||
    (computedUniversalCategory === 'microscopy_histology' && computedAcquisition === 'upload'
      ? 'pending_review'
      : item.isPermissiveLicense || item.providerId !== 'direct_url_upload'
        ? 'verified_academic'
        : 'user_unverified');

  const computedStorage: StorageLocation =
    opts.storageLocation ||
    (opts.linkedVisualId || opts.destination === 'visual_library'
      ? 'visual_library_idb'
      : opts.linkedBookId || opts.destination === 'knowledge_library'
        ? 'knowledge_library_idb'
        : opts.linkedAsset3dId || opts.destination === 'assets_3d'
          ? 'assets_3d_idb'
          : opts.linkedDatasetId || opts.destination === 'resource_hub_datasets'
            ? 'resource_hub_idb'
            : computedAcquisition === 'embed'
              ? 'external_embed'
              : 'external_url');

  let record: SavedResourceRecord;
  const nextRecords = [...current.savedRecords];

  if (existingIdx >= 0) {
    const prev = current.savedRecords[existingIdx];
    record = {
      ...prev,
      resource: { ...prev.resource, ...item },
      status: opts.status,
      universalCategory: computedUniversalCategory ?? prev.universalCategory,
      acquisitionMethod: opts.acquisitionMethod ?? prev.acquisitionMethod ?? computedAcquisition,
      verificationStatus:
        opts.verificationStatus ?? prev.verificationStatus ?? computedVerification,
      licenseStatus: computedLicenseStatus ?? prev.licenseStatus,
      storageLocation: computedStorage ?? prev.storageLocation,
      destination: opts.destination ?? prev.destination,
      linkedBookId: opts.linkedBookId ?? prev.linkedBookId,
      linkedVisualId: opts.linkedVisualId ?? prev.linkedVisualId,
      linkedAsset3dId: opts.linkedAsset3dId ?? prev.linkedAsset3dId,
      linkedDatasetId: opts.linkedDatasetId ?? prev.linkedDatasetId,
      histologySystemId: opts.histologySystemId ?? prev.histologySystemId,
      histologyReviewNote: opts.histologyReviewNote ?? prev.histologyReviewNote,
      annotations: opts.annotations ?? prev.annotations,
      linkedContexts: mergeContexts(prev.linkedContexts, opts.contexts || []),
      linkedTopics: mergeTopics(prev.linkedTopics, opts.topics || []),
      importNote: opts.importNote ?? prev.importNote,
      lastError: opts.lastError,
      updatedAt: now
    };
    nextRecords[existingIdx] = record;
  } else {
    const id =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? `rh_${crypto.randomUUID()}`
        : `rh_${now}_${Math.random().toString(36).slice(2, 8)}`;
    record = {
      id,
      resourceKey,
      resource: item,
      status: opts.status,
      universalCategory: computedUniversalCategory,
      acquisitionMethod: computedAcquisition,
      verificationStatus: computedVerification,
      licenseStatus: computedLicenseStatus,
      storageLocation: computedStorage,
      destination: opts.destination,
      linkedBookId: opts.linkedBookId,
      linkedVisualId: opts.linkedVisualId,
      linkedAsset3dId: opts.linkedAsset3dId,
      linkedDatasetId: opts.linkedDatasetId,
      histologySystemId: opts.histologySystemId,
      histologyReviewNote: opts.histologyReviewNote,
      annotations: opts.annotations,
      linkedContexts: opts.contexts || [],
      linkedTopics: mergeTopics(item.topics, opts.topics || []),
      importNote: opts.importNote,
      lastError: opts.lastError,
      savedAt: now,
      updatedAt: now
    };
    nextRecords.unshift(record);
  }

  return {
    state: persistState({ ...current, savedRecords: nextRecords }),
    record
  };
}

export function updateSavedVerificationStatus(
  recordId: string,
  verificationStatus: VerificationStatus,
  reviewNote?: string,
  histologySystemId?: HistologySystemId
): ResourceHubPersistedState {
  const current = loadResourceHubState();
  const next = current.savedRecords.map((rec) =>
    rec.id === recordId
      ? {
          ...rec,
          verificationStatus,
          histologyReviewNote: reviewNote ?? rec.histologyReviewNote,
          histologySystemId: histologySystemId ?? rec.histologySystemId,
          updatedAt: Date.now()
        }
      : rec
  );
  return persistState({ ...current, savedRecords: next });
}

export function updateSavedResourceAttachments(
  recordId: string,
  contexts: AcademicContextRef[],
  topics: string[]
): ResourceHubPersistedState {
  const current = loadResourceHubState();
  const next = current.savedRecords.map((rec) =>
    rec.id === recordId
      ? {
          ...rec,
          linkedContexts: contexts,
          linkedTopics: mergeTopics([], topics),
          updatedAt: Date.now()
        }
      : rec
  );
  return persistState({ ...current, savedRecords: next });
}

export function removeSavedResourceRecord(recordId: string): ResourceHubPersistedState {
  const current = loadResourceHubState();
  return persistState({
    ...current,
    savedRecords: current.savedRecords.filter((r) => r.id !== recordId)
  });
}

export function getAttachedResourcesForContext(filter: {
  structureId?: string;
  departmentId?: string;
  topicLabel?: string;
  experiment?: string;
  equipment?: string;
  practicalId?: string;
  specimenId?: string;
  subjectCode?: string;
}): SavedResourceRecord[] {
  const { savedRecords } = loadResourceHubState();
  const topicLower = filter.topicLabel?.trim().toLowerCase();
  const expLower = filter.experiment?.trim().toLowerCase();
  const equipLower = filter.equipment?.trim().toLowerCase();
  const subjLower = filter.subjectCode?.trim().toLowerCase();

  return savedRecords.filter((rec) => {
    if (rec.verificationStatus === 'rejected') return false;
    if (filter.structureId) {
      if (rec.linkedContexts.some((c) => c.structureId === filter.structureId)) return true;
    }
    if (filter.practicalId) {
      if (rec.linkedContexts.some((c) => c.practicalId === filter.practicalId)) return true;
    }
    if (filter.specimenId) {
      if (rec.linkedContexts.some((c) => c.specimenId === filter.specimenId)) return true;
    }
    if (filter.subjectCode) {
      if (
        rec.linkedContexts.some(
          (c) => c.subjectCode?.toLowerCase() === subjLower
        )
      ) {
        return true;
      }
    }
    if (filter.departmentId) {
      if (rec.linkedContexts.some((c) => c.departmentId === filter.departmentId)) {
        return true;
      }
    }
    const haystack = [
      rec.resource.title,
      ...rec.linkedTopics,
      ...rec.linkedContexts.map((c) => c.label)
    ]
      .join(' ')
      .toLowerCase();
    if (topicLower && haystack.includes(topicLower)) return true;
    if (expLower && haystack.includes(expLower)) return true;
    if (equipLower && haystack.includes(equipLower)) return true;
    if (subjLower && haystack.includes(subjLower)) return true;
    return false;
  });
}

function normalizeTitleForCompare(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function detectDuplicateResource(
  item: ScientificResourceItem,
  existingBooks: LibraryBookMeta[],
  existingVisuals: VisualMediaItem[],
  savedRecords: SavedResourceRecord[],
  existingAssets3d: Asset3DItem[] = [],
  existingDatasets: StoredDatasetAsset[] = []
): DuplicateDetectionResult {
  const key = buildCanonicalResourceKey(item);
  const normTitle = normalizeTitleForCompare(item.title);

  const savedRecord = savedRecords.find(
    (rec) => rec.resourceKey === key || rec.resource.id === item.id
  );

  const existingVisual = existingVisuals.find((v) => {
    if (savedRecord?.linkedVisualId && v.id === savedRecord.linkedVisualId) return true;
    if (item.sourceUrl && v.sourceUrl && v.sourceUrl === item.sourceUrl) return true;
    if (item.imageUrl && v.remoteUrl && v.remoteUrl === item.imageUrl) return true;
    return normalizeTitleForCompare(v.title) === normTitle && normTitle.length > 6;
  });

  const existingBook = existingBooks.find((b) => {
    if (savedRecord?.linkedBookId && b.id === savedRecord.linkedBookId) return true;
    return normalizeTitleForCompare(b.title) === normTitle && normTitle.length > 6;
  });

  const existing3d = existingAssets3d.find((a) => {
    if (savedRecord?.linkedAsset3dId && a.id === savedRecord.linkedAsset3dId) return true;
    if (item.sourceUrl && a.sourceUrl && a.sourceUrl === item.sourceUrl) return true;
    return normalizeTitleForCompare(a.name) === normTitle && normTitle.length > 6;
  });

  const existingDataset = existingDatasets.find((d) => {
    if (savedRecord?.linkedDatasetId && d.id === savedRecord.linkedDatasetId) return true;
    if (item.sourceUrl && d.sourceUrl && d.sourceUrl === item.sourceUrl) return true;
    return normalizeTitleForCompare(d.title) === normTitle && normTitle.length > 6;
  });

  if (existingBook) {
    return {
      isDuplicate: true,
      reason: `Already imported into PDF Knowledge Library ("${existingBook.title}").`,
      savedRecord,
      existingBookId: existingBook.id,
      existingBookTitle: existingBook.title
    };
  }

  if (existingVisual) {
    return {
      isDuplicate: true,
      reason: `Already exists in Scientific Visual Library ("${existingVisual.title}").`,
      savedRecord,
      existingVisualId: existingVisual.id,
      existingVisualTitle: existingVisual.title
    };
  }

  if (existing3d) {
    return {
      isDuplicate: true,
      reason: `Already exists in 3D Asset Engine ("${existing3d.name}").`,
      savedRecord,
      existingAsset3dId: existing3d.id,
      existingAsset3dTitle: existing3d.name
    };
  }

  if (existingDataset) {
    return {
      isDuplicate: true,
      reason: `Already exists in Resource Hub Datasets ("${existingDataset.title}").`,
      savedRecord,
      existingDatasetId: existingDataset.id,
      existingDatasetTitle: existingDataset.title
    };
  }

  if (savedRecord) {
    return {
      isDuplicate: true,
      reason:
        savedRecord.status === 'imported'
          ? 'Already imported and tracked in Resource Hub.'
          : 'Already saved in your Resource Hub reference list.',
      savedRecord
    };
  }

  return { isDuplicate: false };
}

function mapBPharmDeptToWorkspaceDept(dept: string): DepartmentId {
  if (dept === 'pharmaceutics') return 'general_pharmacy';
  if (dept === 'pharmacology' || dept === 'pharmaceutical_chemistry') return 'inorganic';
  if (dept === 'biology_microbiology') return 'anatomy';
  if (dept === 'anatomy' || dept === 'pharmacognosy' || dept === 'inorganic' || dept === 'general_pharmacy' || dept === 'psychology' || dept === 'python') {
    return dept as DepartmentId;
  }
  return 'general_pharmacy';
}

export function buildUnifiedResourceIndex(params: {
  books: LibraryBookMeta[];
  visuals: VisualMediaItem[];
  assets3d: Asset3DItem[];
  datasets: StoredDatasetAsset[];
  savedRecords: SavedResourceRecord[];
}): UnifiedResourceEntry[] {
  const entries: UnifiedResourceEntry[] = [];
  const linkedBookIds = new Set<string>();
  const linkedVisualIds = new Set<string>();
  const linked3dIds = new Set<string>();
  const linkedDatasetIds = new Set<string>();

  const bookMap = new Map(params.books.map((b) => [b.id, b]));
  const visualMap = new Map(params.visuals.map((v) => [v.id, v]));
  const asset3dMap = new Map(params.assets3d.map((a) => [a.id, a]));
  const datasetMap = new Map(params.datasets.map((d) => [d.id, d]));

  // 1. Saved / Imported Resource Hub records (merge linked store metadata)
  for (const rec of params.savedRecords) {
    const linkedBook = rec.linkedBookId ? bookMap.get(rec.linkedBookId) : undefined;
    const linkedVisual = rec.linkedVisualId ? visualMap.get(rec.linkedVisualId) : undefined;
    const linked3d = rec.linkedAsset3dId ? asset3dMap.get(rec.linkedAsset3dId) : undefined;
    const linkedDataset = rec.linkedDatasetId ? datasetMap.get(rec.linkedDatasetId) : undefined;

    if (linkedBook) linkedBookIds.add(linkedBook.id);
    if (linkedVisual) linkedVisualIds.add(linkedVisual.id);
    if (linked3d) linked3dIds.add(linked3d.id);
    if (linkedDataset) linkedDatasetIds.add(linkedDataset.id);

    const universalCategory =
      rec.universalCategory ||
      mapResourceToUniversalCategory({
        resourceType: rec.resource.resourceType,
        visualCategory: linkedVisual?.category || rec.resource.suggestedCategory,
        documentCategory: linkedBook?.category,
        asset3dCategory: linked3d?.category
      });

    const acquisitionMethod: AcquisitionMethod =
      rec.acquisitionMethod ||
      (rec.resource.embedUrl
        ? 'embed'
        : rec.status === 'imported'
          ? 'import'
          : rec.resource.accessType === 'external_portal'
            ? 'connect'
            : 'link');

    const storageLocation: StorageLocation =
      rec.storageLocation ||
      (linkedVisual
        ? 'visual_library_idb'
        : linkedBook
          ? 'knowledge_library_idb'
          : linked3d
            ? 'assets_3d_idb'
            : linkedDataset
              ? 'resource_hub_idb'
              : rec.resource.embedUrl
                ? 'external_embed'
                : 'external_url');

    const licenseStatus: LicenseStatus =
      rec.licenseStatus ||
      rec.resource.licenseStatus ||
      inferLicenseStatus(rec.resource.license, rec.resource.isPermissiveLicense);

    const verificationStatus: VerificationStatus =
      rec.verificationStatus ||
      (rec.resource.providerId === 'direct_url_upload' && licenseStatus === 'license_unverified'
        ? 'user_unverified'
        : 'verified_academic');

    entries.push({
      id: rec.id,
      title: linkedBook?.title || linkedVisual?.title || linked3d?.name || linkedDataset?.title || rec.resource.title,
      subtitle: `${rec.resource.providerName} · ${rec.resource.publicationDate}`,
      description:
        linkedVisual?.description ||
        linked3d?.description ||
        linkedDataset?.description ||
        rec.resource.summary,
      universalCategory,
      resourceType: rec.resource.resourceType,
      acquisitionMethod,
      verificationStatus,
      licenseStatus,
      storageLocation,
      sourceName: rec.resource.providerName,
      sourceUrl: sanitizeHttpUrl(rec.resource.sourceUrl) || undefined,
      embedUrl: sanitizeHttpUrl(rec.resource.embedUrl) || undefined,
      previewImageUrl: linkedVisual?.assetUrl || linkedVisual?.remoteUrl || rec.resource.previewUrl || rec.resource.imageUrl,
      authors: rec.resource.authors,
      publicationDate: rec.resource.publicationDate,
      license: rec.resource.license || 'License Unverified',
      attribution:
        rec.resource.attribution ||
        `${rec.resource.title} · ${rec.resource.providerName}`,
      departments:
        linkedVisual?.departments ||
        rec.resource.suggestedDepartments ||
        ['general_pharmacy'],
      topics: rec.linkedTopics,
      contexts: rec.linkedContexts,
      width: linkedVisual?.width || rec.resource.width,
      height: linkedVisual?.height || rec.resource.height,
      byteSize: linkedBook?.fileSize || linkedVisual?.fileSize || linked3d?.byteSize || linkedDataset?.byteSize || rec.resource.byteSize,
      pageCount: linkedBook?.pageCount,
      modelFormat: linked3d?.format,
      datasetMeta: linkedDataset
        ? {
            datasetId: linkedDataset.id,
            format: linkedDataset.format,
            rowCount: linkedDataset.rowCount,
            headers: linkedDataset.headers
          }
        : undefined,
      annotationsCount: rec.annotations?.length || linkedVisual?.annotations?.length || linkedDataset?.parsedAnnotations?.length || 0,
      isBuiltIn: false,
      linkedBookId: linkedBook?.id,
      linkedVisualId: linkedVisual?.id,
      linkedAsset3dId: linked3d?.id,
      linkedDatasetId: linkedDataset?.id,
      savedRecordId: rec.id,
      histologySystemId: rec.histologySystemId,
      updatedAt: rec.updatedAt
    });
  }

  // 2. Remaining Books in Knowledge Library
  for (const book of params.books) {
    if (linkedBookIds.has(book.id)) continue;
    const dept: DepartmentId =
      book.department && book.department !== 'all'
        ? (book.department as DepartmentId)
        : 'general_pharmacy';
    entries.push({
      id: `book_${book.id}`,
      title: book.title,
      subtitle: `PDF Knowledge Library · ${book.pageCount} pages`,
      description: `${book.fileName} indexed locally for offline full-text passage search.`,
      universalCategory: mapResourceToUniversalCategory({ documentCategory: book.category }),
      resourceType: book.category === 'research' ? 'research_paper' : book.category === 'manual' ? 'practical_guide' : 'textbook',
      acquisitionMethod: 'upload',
      verificationStatus: 'user_unverified',
      licenseStatus: 'license_unverified',
      storageLocation: 'knowledge_library_idb',
      sourceName: 'Knowledge Library PDF',
      authors: ['Uploaded PDF Document'],
      publicationDate: new Date(book.uploadedAt).toISOString().slice(0, 10),
      license: 'License Unverified (Personal Textbook PDF)',
      attribution: book.fileName,
      departments: [dept],
      topics: [book.category],
      contexts: [],
      byteSize: book.fileSize,
      pageCount: book.pageCount,
      isBuiltIn: false,
      linkedBookId: book.id,
      updatedAt: book.uploadedAt
    });
  }

  // 3. Remaining Visuals in Visual Library
  for (const vis of params.visuals) {
    if (linkedVisualIds.has(vis.id)) continue;
    const isBuiltIn = vis.sourceType === 'built-in';
    const isOpenAccess = vis.sourceType === 'open-access';
    const licenseStatus = inferLicenseStatus(vis.license, isBuiltIn || isOpenAccess);
    entries.push({
      id: `vis_${vis.id}`,
      title: vis.title,
      subtitle: `${vis.sourceName} · ${vis.category}`,
      description: vis.description || vis.caption,
      universalCategory: mapResourceToUniversalCategory({ visualCategory: vis.category }),
      resourceType:
        vis.category === 'microscopy'
          ? 'histology_image'
          : vis.category === 'apparatus'
            ? 'laboratory_apparatus'
            : vis.category === 'anatomy'
              ? 'anatomical_diagram'
              : 'scientific_illustration',
      acquisitionMethod: vis.sourceType === 'upload' ? 'upload' : 'import',
      verificationStatus: isBuiltIn || isOpenAccess ? 'verified_academic' : 'user_unverified',
      licenseStatus,
      storageLocation: 'visual_library_idb',
      sourceName: vis.sourceName,
      sourceUrl: sanitizeHttpUrl(vis.sourceUrl) || undefined,
      previewImageUrl: vis.assetUrl || vis.remoteUrl,
      authors: vis.creator ? [vis.creator] : [],
      publicationDate: isBuiltIn ? 'Built-in Verified' : new Date(vis.createdAt).toISOString().slice(0, 10),
      license: vis.license || 'License Unverified',
      attribution: vis.attribution || `${vis.title} · ${vis.sourceName}`,
      departments: vis.departments,
      topics: vis.topics,
      contexts: [],
      width: vis.width,
      height: vis.height,
      byteSize: vis.fileSize,
      annotationsCount: vis.annotations?.length || 0,
      isBuiltIn,
      linkedVisualId: vis.id,
      updatedAt: vis.updatedAt
    });
  }

  // 4. Remaining 3D Assets in 3D Engine
  for (const a of params.assets3d) {
    if (linked3dIds.has(a.id)) continue;
    const isBuiltIn = a.importStatus === 'built-in_procedural' || a.importStatus === 'built-in_sample';
    const licenseStatus = inferLicenseStatus(a.license, isBuiltIn || a.importStatus === 'imported_binary');
    entries.push({
      id: `3d_${a.id}`,
      title: a.name,
      subtitle: `3D Model (${a.format.toUpperCase()}) · ${a.sourceName}`,
      description: a.description,
      universalCategory: mapResourceToUniversalCategory({ asset3dCategory: a.category }),
      resourceType: a.category === 'apparatus' ? 'laboratory_apparatus' : 'model_3d',
      acquisitionMethod: a.importStatus === 'user_uploaded' ? 'upload' : 'import',
      verificationStatus: isBuiltIn || a.importStatus === 'imported_binary' ? 'verified_academic' : 'user_unverified',
      licenseStatus,
      storageLocation: 'assets_3d_idb',
      sourceName: a.sourceName,
      sourceUrl: sanitizeHttpUrl(a.sourceUrl) || undefined,
      authors: [a.creator],
      publicationDate: isBuiltIn ? 'Built-in Verified 3D' : new Date(a.createdAt).toISOString().slice(0, 10),
      license: a.license || 'License Unverified',
      attribution: a.attribution || a.creator,
      departments: a.departments.map(mapBPharmDeptToWorkspaceDept),
      topics: a.tags,
      contexts: [],
      byteSize: a.byteSize,
      modelFormat: a.format,
      annotationsCount: a.annotations?.length || 0,
      isBuiltIn,
      linkedAsset3dId: a.id,
      updatedAt: a.updatedAt
    });
  }

  // 5. Remaining Datasets in Resource Hub DB
  for (const d of params.datasets) {
    if (linkedDatasetIds.has(d.id)) continue;
    entries.push({
      id: `ds_${d.id}`,
      title: d.title,
      subtitle: `${d.format.toUpperCase()} Dataset · ${d.rowCount ?? 0} records`,
      description: d.description,
      universalCategory: 'datasets',
      resourceType: d.format === 'annotations' ? 'annotation_pack' : 'dataset',
      acquisitionMethod: d.sourceUrl ? 'import' : 'upload',
      verificationStatus: d.verificationStatus,
      licenseStatus: d.licenseStatus,
      storageLocation: 'resource_hub_idb',
      sourceName: d.sourceName,
      sourceUrl: sanitizeHttpUrl(d.sourceUrl) || undefined,
      authors: [d.creator],
      publicationDate: new Date(d.createdAt).toISOString().slice(0, 10),
      license: d.license,
      attribution: d.attribution,
      departments: d.departments,
      topics: d.topics,
      contexts: [],
      byteSize: d.byteSize,
      datasetMeta: {
        datasetId: d.id,
        format: d.format,
        rowCount: d.rowCount,
        headers: d.headers
      },
      annotationsCount: d.parsedAnnotations?.length || 0,
      isBuiltIn: false,
      linkedDatasetId: d.id,
      updatedAt: d.updatedAt
    });
  }

  return entries.sort((a, b) => b.updatedAt - a.updatedAt);
}
