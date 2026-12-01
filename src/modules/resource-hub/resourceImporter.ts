import { save3DAssetWithFile } from '../assets-3d/asset3dDb';
import {
  Asset3DItem,
  detectModelFormatFromName,
  formatBytes
} from '../assets-3d/types';
import { saveBookPackage } from '../knowledge-library/libraryDb';
import { processPdfFile } from '../knowledge-library/pdfExtractor';
import { LibraryBookMeta, ProcessingProgress } from '../knowledge-library/types';
import { OpenAccessCandidate, VisualMediaItem } from '../visual-library/types';
import {
  importOpenAccessImage,
  saveUploadedImage,
  updateVisualMetadata
} from '../visual-library/visualDb';
import { saveDatasetAsset } from './resourceAssetDb';
import { recordImportHistoryEntry, upsertSavedResourceRecord } from './resourceHubStorage';
import {
  AcademicContextRef,
  DatasetImportOverrides,
  LicenseStatus,
  Model3DImportOverrides,
  PdfImportOverrides,
  SavedResourceRecord,
  ScientificResourceItem,
  StoredDatasetAsset,
  UniversalResourceCategory,
  VerificationStatus,
  VisualImportOverrides
} from './types';
import {
  buildDatasetPreviewFromFileOrText,
  createTimeoutSignal,
  getExtensionFromPath,
  inferLicenseStatus,
  isWsiExtension,
  mapResourceToUniversalCategory,
  parseSupportedVideoEmbed,
  sanitizeHttpUrl
} from './utils';

function buildSafePdfFilename(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64);
  return `${slug || 'scientific_resource'}.pdf`;
}

function resourceToOpenAccessCandidate(item: ScientificResourceItem): OpenAccessCandidate {
  const fullUrl = item.imageUrl || item.previewUrl || item.sourceUrl;
  return {
    id: item.id,
    repository: item.providerName,
    title: item.title,
    description: item.summary || item.abstractText || item.title,
    previewUrl: item.previewUrl || fullUrl,
    fullUrl,
    sourceUrl: item.sourceUrl,
    creator: item.authors.join(', ') || item.providerName,
    license: item.license,
    licenseUrl: item.licenseUrl,
    attribution:
      item.attribution ||
      `${item.title} (${item.license}) via ${item.providerName}`,
    isPermissiveLicense: item.isPermissiveLicense,
    licenseWarning: item.licenseWarning,
    mimeType: item.mimeType || 'image/png',
    width: item.width,
    height: item.height,
    suggestedCategory: item.suggestedCategory,
    suggestedDepartments: item.suggestedDepartments
  };
}

export async function importVisualResourceToLibrary(
  item: ScientificResourceItem,
  overrides: VisualImportOverrides
): Promise<{ visual: VisualMediaItem; record: SavedResourceRecord }> {
  const candidate = resourceToOpenAccessCandidate(item);
  const contextLabels = overrides.contexts.map((c) => c.label);
  const combinedTopics = Array.from(new Set([...overrides.topics, ...contextLabels]));
  const universalCategory = mapResourceToUniversalCategory({
    resourceType: item.resourceType,
    visualCategory: overrides.category
  });
  const licenseStatus = inferLicenseStatus(item.license, item.isPermissiveLicense);
  const verificationStatus: VerificationStatus = overrides.submitForHistologyReview
    ? 'pending_review'
    : item.isPermissiveLicense
      ? 'verified_academic'
      : 'user_unverified';

  try {
    let visual = await importOpenAccessImage(candidate, {
      title: overrides.title?.trim() || item.title,
      category: overrides.category,
      departments: overrides.departments,
      topics: combinedTopics,
      tags: Array.from(new Set([item.providerName, ...combinedTopics])).slice(0, 8)
    });

    if (overrides.annotations && overrides.annotations.length > 0) {
      const updated = await updateVisualMetadata(visual.id, {
        annotations: overrides.annotations.map((a, idx) => ({
          id: a.id,
          shortCode: a.shortCode || String(idx + 1),
          label: a.label,
          definition: a.definition,
          location: a.location,
          xPercent: a.xPercent ?? 50,
          yPercent: a.yPercent ?? 50
        }))
      });
      if (updated) visual = updated;
    }

    const { record } = upsertSavedResourceRecord(item, {
      status: 'imported',
      universalCategory,
      acquisitionMethod: 'import',
      verificationStatus,
      licenseStatus,
      storageLocation: 'visual_library_idb',
      destination: 'visual_library',
      linkedVisualId: visual.id,
      histologySystemId: overrides.histologySystemId,
      annotations: overrides.annotations,
      contexts: overrides.contexts,
      topics: combinedTopics,
      importNote: overrides.note,
      lastError: undefined
    });

    recordImportHistoryEntry({
      title: visual.title,
      sourceUrl: item.sourceUrl,
      resourceType: item.resourceType,
      universalCategory,
      acquisitionMethod: 'import',
      stage: overrides.submitForHistologyReview ? 'Histology Review Queue' : 'Visual Library IndexedDB',
      status: overrides.submitForHistologyReview ? 'pending_review' : 'success',
      message: overrides.submitForHistologyReview
        ? `Imported high-res micrograph (${visual.width || '?'}×${visual.height || '?'} px) into Pending Histology Verification.`
        : `Imported visual into Visual Library IndexedDB.`,
      resourceKey: record.resourceKey
    });

    return { visual, record };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to import visual into Visual Library.';
    upsertSavedResourceRecord(item, {
      status: 'failed',
      universalCategory,
      acquisitionMethod: 'import',
      destination: 'visual_library',
      contexts: overrides.contexts,
      topics: combinedTopics,
      lastError: message
    });
    recordImportHistoryEntry({
      title: overrides.title || item.title,
      sourceUrl: item.sourceUrl,
      resourceType: item.resourceType,
      universalCategory,
      acquisitionMethod: 'import',
      stage: 'Visual Library Import',
      status: 'failed',
      message: 'Failed to import remote image.',
      errorDetail: message
    });
    throw new Error(message);
  }
}

export async function importLocalImageFileToLibrary(
  file: File,
  meta: {
    title: string;
    description: string;
    creator?: string;
    license?: string;
    sourceUrl?: string;
    overrides: VisualImportOverrides;
  }
): Promise<{ visual: VisualMediaItem; record: SavedResourceRecord }> {
  const { overrides } = meta;
  const cleanLicense = meta.license?.trim() || 'License Unverified';
  const licenseStatus = inferLicenseStatus(cleanLicense, false);
  const universalCategory = mapResourceToUniversalCategory({
    visualCategory: overrides.category
  });
  const verificationStatus: VerificationStatus = overrides.submitForHistologyReview
    ? 'pending_review'
    : 'user_unverified';

  const visual = await saveUploadedImage(file, {
    title: meta.title.trim() || file.name.replace(/\.[^.]+$/, ''),
    caption: meta.description.trim() || file.name,
    description: meta.description.trim() || `Uploaded local scientific image (${file.name}).`,
    category: overrides.category,
    departments: overrides.departments,
    topics: overrides.topics,
    experiments: overrides.contexts.filter((c) => c.kind === 'experiment' || c.kind === 'practical').map((c) => c.label),
    equipment: [],
    tags: Array.from(new Set([...overrides.topics, ...(overrides.submitForHistologyReview ? ['Histology'] : [])])),
    creator: meta.creator?.trim() || 'User Upload',
    license: cleanLicense,
    sourceName: meta.sourceUrl ? 'External Reference Upload' : 'Local File Upload'
  });

  if (overrides.annotations && overrides.annotations.length > 0) {
    await updateVisualMetadata(visual.id, {
      annotations: overrides.annotations.map((a, idx) => ({
        id: a.id,
        shortCode: a.shortCode || String(idx + 1),
        label: a.label,
        definition: a.definition,
        location: a.location,
        xPercent: a.xPercent ?? 50,
        yPercent: a.yPercent ?? 50
      }))
    });
  }

  const syntheticItem: ScientificResourceItem = {
    id: `upload_img_${visual.id}`,
    providerId: 'direct_url_upload',
    providerName: 'Local Upload',
    title: visual.title,
    resourceType: overrides.category === 'microscopy' ? 'histology_image' : 'scientific_illustration',
    authors: [visual.creator],
    journalOrPublisher: 'User Upload',
    publicationDate: new Date(visual.createdAt).toISOString().slice(0, 10),
    year: new Date(visual.createdAt).getFullYear(),
    summary: visual.description,
    sourceUrl: sanitizeHttpUrl(meta.sourceUrl) || `https://local.pharmlab/visual/${visual.id}`,
    license: cleanLicense,
    licenseStatus,
    attribution: `${visual.creator} · ${cleanLicense}`,
    isOpenAccess: licenseStatus === 'verified_open',
    isPermissiveLicense: licenseStatus === 'verified_open',
    accessType: 'local_upload',
    canDirectImportVisual: false,
    canAttemptDirectPdfImport: false,
    identifiers: {},
    topics: overrides.topics,
    suggestedCategory: overrides.category,
    suggestedUniversalCategory: universalCategory,
    suggestedDepartments: overrides.departments,
    mimeType: visual.mimeType,
    width: visual.width,
    height: visual.height,
    byteSize: visual.fileSize,
    relevanceScore: 80
  };

  const { record } = upsertSavedResourceRecord(syntheticItem, {
    status: 'imported',
    universalCategory,
    acquisitionMethod: 'upload',
    verificationStatus,
    licenseStatus,
    storageLocation: 'visual_library_idb',
    destination: 'visual_library',
    linkedVisualId: visual.id,
    histologySystemId: overrides.histologySystemId,
    annotations: overrides.annotations,
    contexts: overrides.contexts,
    topics: overrides.topics,
    importNote: overrides.note
  });

  recordImportHistoryEntry({
    title: visual.title,
    resourceType: syntheticItem.resourceType,
    universalCategory,
    acquisitionMethod: 'upload',
    stage: overrides.submitForHistologyReview ? 'Histology Pending Review' : 'Visual Library Upload',
    status: overrides.submitForHistologyReview ? 'pending_review' : 'success',
    message: `Stored full-resolution ${visual.width || '?'}×${visual.height || '?'} image in IndexedDB.`,
    resourceKey: record.resourceKey
  });

  return { visual, record };
}

async function processPdfFileAndSave(
  file: File,
  item: ScientificResourceItem,
  overrides: PdfImportOverrides,
  onProgress: (p: ProcessingProgress) => void,
  acquisitionMethod: 'import' | 'upload' = 'import'
): Promise<{ meta: LibraryBookMeta; record: SavedResourceRecord }> {
  const contextLabels = overrides.contexts.map((c) => c.label);
  const combinedTopics = Array.from(new Set([...overrides.topics, ...contextLabels]));

  const pkg = await processPdfFile(
    file,
    overrides.category,
    onProgress,
    overrides.department
  );

  const customTitle = overrides.title?.trim();
  const finalMeta: LibraryBookMeta = {
    ...pkg.meta,
    title: customTitle && customTitle.length > 2 ? customTitle : item.title || pkg.meta.title
  };

  await saveBookPackage(finalMeta, pkg.fileBuffer, pkg.pages);

  const universalCategory = mapResourceToUniversalCategory({
    documentCategory: overrides.category
  });
  const licenseStatus = inferLicenseStatus(item.license, item.isPermissiveLicense);

  const { record } = upsertSavedResourceRecord(item, {
    status: 'imported',
    universalCategory,
    acquisitionMethod,
    verificationStatus:
      item.providerId !== 'direct_url_upload' ? 'verified_academic' : 'user_unverified',
    licenseStatus,
    storageLocation: 'knowledge_library_idb',
    destination: 'knowledge_library',
    linkedBookId: finalMeta.id,
    contexts: overrides.contexts,
    topics: combinedTopics,
    importNote: overrides.note,
    lastError: undefined
  });

  recordImportHistoryEntry({
    title: finalMeta.title,
    sourceUrl: item.sourceUrl,
    resourceType: item.resourceType,
    universalCategory,
    acquisitionMethod,
    stage: 'Knowledge Library PDF Indexer',
    status: 'success',
    message: `Indexed ${finalMeta.pageCount} PDF pages (${formatBytes(finalMeta.fileSize)}) into Knowledge Library.`,
    resourceKey: record.resourceKey
  });

  return { meta: finalMeta, record };
}

export async function importLocalPdfForResource(
  file: File,
  item: ScientificResourceItem,
  overrides: PdfImportOverrides,
  onProgress: (p: ProcessingProgress) => void
): Promise<{ meta: LibraryBookMeta; record: SavedResourceRecord }> {
  try {
    return await processPdfFileAndSave(file, item, overrides, onProgress, 'upload');
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to process PDF file.';
    upsertSavedResourceRecord(item, {
      status: 'failed',
      universalCategory: mapResourceToUniversalCategory({ documentCategory: overrides.category }),
      acquisitionMethod: 'upload',
      destination: 'knowledge_library',
      contexts: overrides.contexts,
      topics: overrides.topics,
      lastError: message
    });
    recordImportHistoryEntry({
      title: overrides.title || item.title,
      sourceUrl: item.sourceUrl,
      resourceType: item.resourceType,
      universalCategory: mapResourceToUniversalCategory({ documentCategory: overrides.category }),
      acquisitionMethod: 'upload',
      stage: 'PDF Indexing',
      status: 'failed',
      message: 'Failed to parse local PDF file.',
      errorDetail: message
    });
    throw new Error(message);
  }
}

export async function attemptRemotePdfImport(
  item: ScientificResourceItem,
  overrides: PdfImportOverrides,
  onProgress: (p: ProcessingProgress) => void
): Promise<{ meta: LibraryBookMeta; record: SavedResourceRecord }> {
  const safeUrl = sanitizeHttpUrl(item.pdfUrl);
  const universalCategory = mapResourceToUniversalCategory({
    documentCategory: overrides.category
  });
  if (!safeUrl) {
    const msg = 'No direct PDF URL is advertised by this repository record.';
    upsertSavedResourceRecord(item, {
      status: 'unavailable',
      universalCategory,
      acquisitionMethod: 'link',
      destination: 'knowledge_library',
      contexts: overrides.contexts,
      topics: overrides.topics,
      lastError: msg
    });
    throw new Error(msg);
  }

  onProgress({
    stage: 'reading',
    currentPage: 0,
    totalPages: 0,
    percent: 2,
    message: `Connecting to ${item.providerName} PDF endpoint...`
  });

  const { signal, cleanup } = createTimeoutSignal(undefined, 20000);
  try {
    const res = await fetch(safeUrl, { mode: 'cors', signal });
    if (!res.ok) {
      throw new Error(
        `Remote PDF server returned HTTP ${res.status}. Open the official link in a new tab to download the PDF locally, then select it below to import.`
      );
    }

    const contentLength = Number(res.headers.get('content-length') || '0');
    if (contentLength > 65 * 1024 * 1024) {
      throw new Error(
        `Remote PDF is ${(contentLength / (1024 * 1024)).toFixed(0)} MB, exceeding safe in-memory browser download limits.`
      );
    }

    const buf = await res.arrayBuffer();
    const bytes = new Uint8Array(buf);
    const hasPdfMagic =
      bytes.length >= 4 &&
      bytes[0] === 0x25 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x44 &&
      bytes[3] === 0x46;

    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (!hasPdfMagic && !ct.includes('application/pdf')) {
      throw new Error(
        'The remote server returned an HTML/verification page rather than raw PDF bytes. Download via official link, then upload the PDF manually.'
      );
    }

    const file = new File([buf], buildSafePdfFilename(overrides.title || item.title), {
      type: 'application/pdf'
    });
    return await processPdfFileAndSave(file, item, overrides, onProgress, 'import');
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : 'Download failed';
    const isCorsOrNetwork =
      err instanceof TypeError || /failed to fetch|cors|networkerror/i.test(rawMsg);
    const friendly = isCorsOrNetwork
      ? `${item.providerName}'s PDF host restricts cross-origin browser downloads (CORS policy). Save externally or upload the downloaded PDF locally.`
      : rawMsg;

    upsertSavedResourceRecord(item, {
      status: isCorsOrNetwork ? 'unavailable' : 'failed',
      universalCategory,
      acquisitionMethod: 'link',
      destination: 'knowledge_library',
      contexts: overrides.contexts,
      topics: overrides.topics,
      lastError: friendly
    });
    recordImportHistoryEntry({
      title: overrides.title || item.title,
      sourceUrl: safeUrl,
      resourceType: item.resourceType,
      universalCategory,
      acquisitionMethod: 'import',
      stage: 'Remote PDF Fetch',
      status: isCorsOrNetwork ? 'blocked_cors' : 'failed',
      message: isCorsOrNetwork ? 'Blocked by remote server CORS policy.' : 'Remote PDF download failed.',
      errorDetail: friendly
    });
    throw new Error(friendly);
  } finally {
    cleanup();
  }
}

export async function importModel3DResource(params: {
  file?: File;
  arrayBuffer?: ArrayBuffer;
  fileName: string;
  mimeType?: string;
  overrides: Model3DImportOverrides;
}): Promise<{ asset: Asset3DItem; record: SavedResourceRecord }> {
  const { overrides } = params;
  const format = detectModelFormatFromName(params.fileName);
  if (!format) {
    throw new Error('Unsupported 3D format. Use .glb, .gltf, .obj, .stl, .ply, .pdb, .sdf, or .zip.');
  }

  const buffer = params.file ? await params.file.arrayBuffer() : params.arrayBuffer;
  if (!buffer || buffer.byteLength === 0) {
    throw new Error('3D model binary buffer is empty.');
  }

  const now = Date.now();
  const cleanTitle = overrides.title?.trim() || params.fileName.replace(/\.[^.]+$/, '');
  const cleanLicense = overrides.license?.trim() || 'License Unverified';
  const licenseStatus = inferLicenseStatus(cleanLicense, false);
  const cleanCreator = overrides.creator?.trim() || 'User Provided';
  const isUrlImport = Boolean(overrides.sourceUrl && !params.file);

  const assetItem: Asset3DItem = {
    id: `3d_${now}_${Math.random().toString(36).slice(2, 6)}`,
    name: cleanTitle,
    description:
      overrides.description?.trim() ||
      `Imported ${format.toUpperCase()} 3D scientific model (${formatBytes(buffer.byteLength)}).`,
    format,
    fileName: params.fileName,
    byteSize: buffer.byteLength,
    category: overrides.category,
    departments: overrides.departments,
    syllabusLinks: [],
    tags: overrides.topics,
    sourceName: overrides.sourceName || (isUrlImport ? 'Direct 3D URL Import' : 'Local File Upload'),
    sourceUrl: sanitizeHttpUrl(overrides.sourceUrl) || undefined,
    externalFileUrl: isUrlImport ? sanitizeHttpUrl(overrides.sourceUrl) || undefined : undefined,
    creator: cleanCreator,
    attribution: `${cleanCreator} (${cleanLicense})`,
    license: cleanLicense,
    usageRestrictions:
      licenseStatus === 'license_unverified'
        ? 'License Unverified — verify reuse permissions with source creator.'
        : 'Preserve author attribution per source license.',
    importStatus: isUrlImport ? 'imported_binary' : 'user_uploaded',
    hasBinaryBlob: true,
    annotations: [],
    createdAt: now,
    updatedAt: now
  };

  const savedAsset = await save3DAssetWithFile(
    assetItem,
    buffer,
    params.mimeType || params.file?.type || 'model/gltf-binary'
  );

  const universalCategory = mapResourceToUniversalCategory({
    asset3dCategory: overrides.category
  });

  const syntheticItem: ScientificResourceItem = {
    id: `res_3d_${savedAsset.id}`,
    providerId: 'direct_url_upload',
    providerName: savedAsset.sourceName,
    title: savedAsset.name,
    resourceType: overrides.category === 'apparatus' ? 'laboratory_apparatus' : 'model_3d',
    authors: [savedAsset.creator],
    journalOrPublisher: savedAsset.sourceName,
    publicationDate: new Date(now).toISOString().slice(0, 10),
    year: new Date(now).getFullYear(),
    summary: savedAsset.description,
    sourceUrl: savedAsset.sourceUrl || `https://local.pharmlab/3d/${savedAsset.id}`,
    license: cleanLicense,
    licenseStatus,
    attribution: savedAsset.attribution,
    isOpenAccess: licenseStatus === 'verified_open',
    isPermissiveLicense: licenseStatus === 'verified_open',
    accessType: 'local_upload',
    canDirectImportVisual: false,
    canAttemptDirectPdfImport: false,
    identifiers: {},
    topics: overrides.topics,
    suggestedCategory: overrides.category === 'apparatus' ? 'apparatus' : 'anatomy',
    suggestedUniversalCategory: universalCategory,
    suggestedDepartments: ['anatomy'],
    byteSize: savedAsset.byteSize,
    relevanceScore: 85
  };

  const { record } = upsertSavedResourceRecord(syntheticItem, {
    status: 'imported',
    universalCategory,
    acquisitionMethod: isUrlImport ? 'import' : 'upload',
    verificationStatus: isUrlImport && licenseStatus === 'verified_open' ? 'verified_academic' : 'user_unverified',
    licenseStatus,
    storageLocation: 'assets_3d_idb',
    destination: 'assets_3d',
    linkedAsset3dId: savedAsset.id,
    contexts: overrides.contexts,
    topics: overrides.topics,
    importNote: overrides.note
  });

  recordImportHistoryEntry({
    title: savedAsset.name,
    sourceUrl: savedAsset.sourceUrl,
    resourceType: syntheticItem.resourceType,
    universalCategory,
    acquisitionMethod: isUrlImport ? 'import' : 'upload',
    stage: '3D Asset Engine IndexedDB',
    status: 'success',
    message: `Stored ${format.toUpperCase()} 3D asset (${formatBytes(savedAsset.byteSize)}).`,
    resourceKey: record.resourceKey
  });

  return { asset: savedAsset, record };
}

export async function importDatasetOrAnnotationFile(params: {
  fileName: string;
  rawText: string;
  byteSize: number;
  isUrlImport?: boolean;
  overrides: DatasetImportOverrides;
}): Promise<{ dataset: StoredDatasetAsset; record: SavedResourceRecord }> {
  const { overrides } = params;
  const ext = getExtensionFromPath(params.fileName);
  if (ext !== 'csv' && ext !== 'json') {
    throw new Error('Only .csv and .json dataset/annotation files are supported.');
  }

  const preview = buildDatasetPreviewFromFileOrText(params.fileName, params.rawText, params.byteSize);
  const now = Date.now();
  const id = `ds_${now}_${Math.random().toString(36).slice(2, 7)}`;
  const cleanTitle = overrides.title?.trim() || params.fileName.replace(/\.[^.]+$/, '');
  const cleanLicense = overrides.license?.trim() || 'License Unverified';
  const licenseStatus: LicenseStatus = inferLicenseStatus(cleanLicense, false);
  const cleanCreator = overrides.creator?.trim() || 'User Provided';
  const verificationStatus: VerificationStatus = params.isUrlImport && licenseStatus === 'verified_open'
    ? 'verified_academic'
    : 'user_unverified';

  const dataset: StoredDatasetAsset = {
    id,
    title: cleanTitle,
    description:
      overrides.description?.trim() ||
      preview.jsonSummary ||
      `Parsed CSV dataset (${preview.rowCount ?? 0} rows, ${preview.headers?.length ?? 0} columns).`,
    format: preview.format,
    fileName: params.fileName,
    byteSize: params.byteSize,
    headers: preview.headers,
    rowCount: preview.rowCount,
    previewRows: preview.previewRows,
    rawText: params.rawText,
    parsedAnnotations: preview.parsedAnnotations,
    departments: overrides.departments,
    topics: overrides.topics,
    sourceName: overrides.sourceName || (params.isUrlImport ? 'Remote Dataset URL' : 'Local Dataset Upload'),
    sourceUrl: sanitizeHttpUrl(overrides.sourceUrl) || undefined,
    creator: cleanCreator,
    license: cleanLicense,
    licenseStatus,
    attribution: `${cleanCreator} (${cleanLicense})`,
    verificationStatus,
    createdAt: now,
    updatedAt: now
  };

  await saveDatasetAsset(dataset);

  const syntheticItem: ScientificResourceItem = {
    id: `res_ds_${dataset.id}`,
    providerId: 'direct_url_upload',
    providerName: dataset.sourceName,
    title: dataset.title,
    resourceType: dataset.format === 'annotations' ? 'annotation_pack' : 'dataset',
    authors: [dataset.creator],
    journalOrPublisher: dataset.sourceName,
    publicationDate: new Date(now).toISOString().slice(0, 10),
    year: new Date(now).getFullYear(),
    summary: dataset.description,
    sourceUrl: dataset.sourceUrl || `https://local.pharmlab/dataset/${dataset.id}`,
    license: cleanLicense,
    licenseStatus,
    attribution: dataset.attribution,
    isOpenAccess: licenseStatus === 'verified_open',
    isPermissiveLicense: licenseStatus === 'verified_open',
    accessType: 'local_upload',
    canDirectImportVisual: false,
    canAttemptDirectPdfImport: false,
    identifiers: {},
    topics: overrides.topics,
    suggestedCategory: 'clinical',
    suggestedUniversalCategory: 'datasets',
    suggestedDepartments: overrides.departments,
    byteSize: dataset.byteSize,
    relevanceScore: 80
  };

  const { record } = upsertSavedResourceRecord(syntheticItem, {
    status: 'imported',
    universalCategory: 'datasets',
    acquisitionMethod: params.isUrlImport ? 'import' : 'upload',
    verificationStatus,
    licenseStatus,
    storageLocation: 'resource_hub_idb',
    destination: 'resource_hub_datasets',
    linkedDatasetId: dataset.id,
    annotations: preview.parsedAnnotations,
    contexts: overrides.contexts,
    topics: overrides.topics,
    importNote: overrides.note
  });

  recordImportHistoryEntry({
    title: dataset.title,
    sourceUrl: dataset.sourceUrl,
    resourceType: syntheticItem.resourceType,
    universalCategory: 'datasets',
    acquisitionMethod: params.isUrlImport ? 'import' : 'upload',
    stage: 'Resource Hub Datasets IndexedDB',
    status: 'success',
    message: `Parsed & stored ${dataset.format.toUpperCase()} (${dataset.rowCount ?? 0} records).`,
    resourceKey: record.resourceKey
  });

  return { dataset, record };
}

export function saveVideoEmbedResource(params: {
  item: ScientificResourceItem;
  rawVideoUrl: string;
  contexts: AcademicContextRef[];
  topics: string[];
  note?: string;
}): SavedResourceRecord {
  const embed = parseSupportedVideoEmbed(params.rawVideoUrl);
  if (!embed) {
    throw new Error(
      'Unsupported video embed URL. Supported official embed providers: YouTube and Vimeo.'
    );
  }
  const mergedItem: ScientificResourceItem = {
    ...params.item,
    resourceType: 'video_embed',
    embedUrl: embed.embedUrl,
    embedProvider: embed.provider,
    sourceUrl: embed.watchUrl,
    accessType: 'embed_media',
    suggestedUniversalCategory: 'videos'
  };

  const { record } = upsertSavedResourceRecord(mergedItem, {
    status: 'imported',
    universalCategory: 'videos',
    acquisitionMethod: 'embed',
    verificationStatus: 'user_unverified',
    licenseStatus: 'license_unverified',
    storageLocation: 'external_embed',
    destination: 'embed_player',
    contexts: params.contexts,
    topics: params.topics,
    importNote: params.note
  });

  recordImportHistoryEntry({
    title: mergedItem.title,
    sourceUrl: embed.watchUrl,
    resourceType: 'video_embed',
    universalCategory: 'videos',
    acquisitionMethod: 'embed',
    stage: 'Video Embed Validator',
    status: 'success',
    message: `Connected verified ${embed.provider.toUpperCase()} embed player.`,
    resourceKey: record.resourceKey
  });

  return record;
}

export function saveExternalLinkOrConnectResource(params: {
  item: ScientificResourceItem;
  acquisitionMethod: 'link' | 'connect';
  universalCategory?: UniversalResourceCategory;
  contexts: AcademicContextRef[];
  topics: string[];
  note?: string;
}): SavedResourceRecord {
  const universalCategory =
    params.universalCategory ||
    params.item.suggestedUniversalCategory ||
    mapResourceToUniversalCategory({
      resourceType: params.item.resourceType,
      visualCategory: params.item.suggestedCategory
    });

  const licenseStatus =
    params.item.licenseStatus ||
    inferLicenseStatus(params.item.license, params.item.isPermissiveLicense);

  const verificationStatus: VerificationStatus =
    params.item.providerId !== 'direct_url_upload'
      ? 'verified_academic'
      : 'user_unverified';

  const { record } = upsertSavedResourceRecord(params.item, {
    status: 'saved_reference',
    universalCategory,
    acquisitionMethod: params.acquisitionMethod,
    verificationStatus,
    licenseStatus,
    storageLocation: 'external_url',
    destination: 'reference_list',
    contexts: params.contexts,
    topics: params.topics,
    importNote: params.note,
    lastError: params.item.wsiFormatNote
  });

  recordImportHistoryEntry({
    title: params.item.title,
    sourceUrl: params.item.sourceUrl,
    resourceType: params.item.resourceType,
    universalCategory,
    acquisitionMethod: params.acquisitionMethod,
    stage: params.item.isWsiFormat ? 'WSI External Reference' : 'External Reference Link',
    status: params.item.isWsiFormat ? 'wsi_external_only' : 'success',
    message: params.item.isWsiFormat
      ? 'Saved WSI slide link (multi-resolution rendering requires server tile backend).'
      : `Saved ${params.acquisitionMethod} reference with attribution metadata.`,
    resourceKey: record.resourceKey
  });

  return record;
}

export function validateLocalUploadExtension(file: File): {
  supported: boolean;
  kind: 'pdf' | 'image' | 'model_3d' | 'dataset' | 'wsi' | 'unsupported';
  reason?: string;
} {
  const ext = getExtensionFromPath(file.name);
  if (isWsiExtension(ext)) {
    return {
      supported: false,
      kind: 'wsi',
      reason: `Whole-Slide Imaging files (.${ext.toUpperCase()}) require an OpenSlide / IIIF backend tile server and cannot be natively decoded in browser storage. Export a high-resolution PNG/JPG region or link your institutional WSI server URL.`
    };
  }
  if (ext === 'pdf' || file.type === 'application/pdf') {
    return { supported: true, kind: 'pdf' };
  }
  if (['png', 'jpg', 'jpeg', 'webp'].includes(ext)) {
    return { supported: true, kind: 'image' };
  }
  if (detectModelFormatFromName(file.name)) {
    return { supported: true, kind: 'model_3d' };
  }
  if (ext === 'csv' || ext === 'json') {
    return { supported: true, kind: 'dataset' };
  }
  return {
    supported: false,
    kind: 'unsupported',
    reason: `Unsupported file format (.${ext || 'unknown'}). Supported local uploads: PDF, PNG/JPG/WEBP, GLB/GLTF/OBJ/STL/ZIP, CSV, and JSON.`
  };
}
