import { Asset3DCategory } from '../assets-3d/types';
import { DocumentCategory } from '../knowledge-library/types';
import { VisualCategory } from '../visual-library/types';
import {
  AcquisitionMethod,
  DatasetPreview,
  LicenseStatus,
  PublicationDateWindow,
  ResourceAnnotationDraft,
  ResourceType,
  ScientificResourceItem,
  UniversalResourceCategory,
  VerificationStatus,
  VisualDiscoveryCategoryId
} from './types';

export const RESOURCE_TYPE_LABELS: Record<ResourceType, string> = {
  textbook: 'Textbooks',
  research_paper: 'Research papers',
  review_article: 'Review articles',
  anatomical_diagram: 'Anatomical diagrams',
  histology_image: 'Histology & microscopy images',
  scientific_illustration: 'Scientific illustrations',
  medical_reference: 'Medical references',
  educational_material: 'Educational materials',
  model_3d: '3D models (GLB/GLTF/OBJ)',
  video_embed: 'Educational videos (Embed)',
  dataset: 'Scientific datasets (CSV/JSON)',
  laboratory_apparatus: 'Laboratory apparatus',
  practical_guide: 'Practical & experimental resources',
  annotation_pack: 'Annotation & label packages'
};

export const ALL_RESOURCE_TYPES: ResourceType[] = [
  'textbook',
  'research_paper',
  'review_article',
  'anatomical_diagram',
  'histology_image',
  'scientific_illustration',
  'medical_reference',
  'educational_material',
  'model_3d',
  'video_embed',
  'dataset',
  'laboratory_apparatus',
  'practical_guide',
  'annotation_pack'
];

export interface UniversalCategoryMeta {
  id: UniversalResourceCategory;
  label: string;
  shortLabel: string;
  description: string;
}

export const UNIVERSAL_RESOURCE_CATEGORIES: UniversalCategoryMeta[] = [
  {
    id: 'books_pdfs',
    label: 'Books and PDFs',
    shortLabel: 'Books & PDFs',
    description: 'Textbooks, laboratory manuals, lecture notes, and open-access PDF references.'
  },
  {
    id: 'images_diagrams',
    label: 'Images and diagrams',
    shortLabel: 'Images & Diagrams',
    description: 'Anatomical figures, botanical plates, chemical structures, and pathways.'
  },
  {
    id: 'microscopy_histology',
    label: 'Microscopy and histology',
    shortLabel: 'Microscopy & Histology',
    description: 'Verified histology micrographs, plant powder microscopy, and slide review queue.'
  },
  {
    id: 'models_3d',
    label: '3D models',
    shortLabel: '3D Models',
    description: 'Interactive GLB, GLTF, OBJ, STL, and molecular 3D assets indexed in PharmaLab.'
  },
  {
    id: 'videos',
    label: 'Videos',
    shortLabel: 'Videos',
    description: 'Embedded educational lectures, titrations, and microscopy demonstrations.'
  },
  {
    id: 'research_papers',
    label: 'Research papers',
    shortLabel: 'Research Papers',
    description: 'Peer-reviewed articles, DOI citations, PubMed/PMC/Europe PMC references.'
  },
  {
    id: 'datasets',
    label: 'Datasets',
    shortLabel: 'Datasets',
    description: 'Experimental CSV tables, calibration logs, JSON datasets, and label annotations.'
  },
  {
    id: 'laboratory_apparatus',
    label: 'Laboratory apparatus',
    shortLabel: 'Lab Apparatus',
    description: 'Analytical balances, glassware, UV-Vis spectrophotometers, microscopes, and rigs.'
  },
  {
    id: 'practical_resources',
    label: 'Practical and experimental resources',
    shortLabel: 'Practical Resources',
    description: 'Protocols, formulation sheets, university portals, and SOP documentation.'
  }
];

export const UNIVERSAL_CATEGORY_LABEL_BY_ID: Record<UniversalResourceCategory, string> =
  UNIVERSAL_RESOURCE_CATEGORIES.reduce(
    (acc, item) => {
      acc[item.id] = item.label;
      return acc;
    },
    {} as Record<UniversalResourceCategory, string>
  );

export const ACQUISITION_METHOD_LABELS: Record<AcquisitionMethod, string> = {
  import: 'Import (Stored Locally)',
  embed: 'Embed (Official Player)',
  link: 'Link (External Reference)',
  upload: 'Upload (User File)',
  connect: 'Connect (Source Portal)'
};

export const VERIFICATION_STATUS_LABELS: Record<VerificationStatus, string> = {
  verified_academic: 'Verified Academic',
  pending_review: 'Pending Review',
  user_unverified: 'User Uploaded (Unverified)',
  rejected: 'Rejected'
};

export const LICENSE_STATUS_LABELS: Record<LicenseStatus, string> = {
  verified_open: 'Verified Open License',
  verified_restricted: 'Restricted / Source Terms',
  license_unverified: 'License Unverified'
};

export interface VisualDiscoveryCategoryMeta {
  id: VisualDiscoveryCategoryId;
  label: string;
  defaultQuery: string;
  queryBoost: string;
  visualCategory: VisualCategory;
}

export const VISUAL_DISCOVERY_CATEGORIES: VisualDiscoveryCategoryMeta[] = [
  {
    id: 'all',
    label: 'All Scientific Visuals',
    defaultQuery: 'Human nephron anatomy',
    queryBoost: '',
    visualCategory: 'anatomy'
  },
  {
    id: 'human_anatomy',
    label: 'Human anatomy',
    defaultQuery: 'Human heart anatomy',
    queryBoost: 'human anatomy diagram',
    visualCategory: 'anatomy'
  },
  {
    id: 'organ_systems',
    label: 'Organ systems',
    defaultQuery: 'Human urinary system',
    queryBoost: 'organ system anatomy',
    visualCategory: 'anatomy'
  },
  {
    id: 'histology',
    label: 'Histology',
    defaultQuery: 'Epithelial tissue histology',
    queryBoost: 'histology stained section',
    visualCategory: 'microscopy'
  },
  {
    id: 'microscopy',
    label: 'Microscopy',
    defaultQuery: 'Plant stomata microscopy',
    queryBoost: 'microscopy micrograph',
    visualCategory: 'microscopy'
  },
  {
    id: 'cells',
    label: 'Cells',
    defaultQuery: 'Eukaryotic cell organelles',
    queryBoost: 'cell biology organelle diagram',
    visualCategory: 'anatomy'
  },
  {
    id: 'microorganisms',
    label: 'Microorganisms',
    defaultQuery: 'Gram positive bacteria cell wall',
    queryBoost: 'microorganism bacteria microscopy',
    visualCategory: 'clinical'
  },
  {
    id: 'pharmaceutical_sciences',
    label: 'Pharmaceutical sciences',
    defaultQuery: 'Tablet dissolution pharmaceutical',
    queryBoost: 'pharmaceutical compounding dosage',
    visualCategory: 'clinical'
  },
  {
    id: 'chemical_structures',
    label: 'Chemical structures',
    defaultQuery: 'Aspirin',
    queryBoost: 'chemical structure molecule',
    visualCategory: 'chemistry'
  },
  {
    id: 'scientific_instruments',
    label: 'Scientific instruments',
    defaultQuery: 'Compound light microscope',
    queryBoost: 'laboratory apparatus instrument',
    visualCategory: 'apparatus'
  },
  {
    id: 'pathology',
    label: 'Pathology',
    defaultQuery: 'Glomerulonephritis pathology',
    queryBoost: 'pathology histopathology',
    visualCategory: 'clinical'
  },
  {
    id: 'physiology',
    label: 'Physiology',
    defaultQuery: 'Cardiac cycle ECG physiology',
    queryBoost: 'physiology mechanism diagram',
    visualCategory: 'anatomy'
  }
];

export const DISCOVER_SEARCH_SUGGESTIONS: string[] = [
  'Nephron filtration',
  'Cardiac conduction system',
  'Acetylsalicylic acid COX inhibition',
  'Anatomy and Physiology',
  'Peptidoglycan beta-lactam',
  'Withania somnifera',
  'Acid base titration burette',
  'Glomerular filtration rate'
];

export function sanitizeHttpUrl(raw?: string | null): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export interface VideoEmbedInfo {
  provider: 'youtube' | 'vimeo';
  videoId: string;
  embedUrl: string;
  watchUrl: string;
}

export function parseSupportedVideoEmbed(rawUrl?: string | null): VideoEmbedInfo | null {
  const safe = sanitizeHttpUrl(rawUrl);
  if (!safe) return null;
  try {
    const u = new URL(safe);
    const host = u.hostname.replace(/^www\./i, '').toLowerCase();

    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      let id = u.searchParams.get('v') || '';
      if (!id && u.pathname.startsWith('/embed/')) {
        id = u.pathname.replace('/embed/', '').split('/')[0];
      } else if (!id && u.pathname.startsWith('/shorts/')) {
        id = u.pathname.replace('/shorts/', '').split('/')[0];
      }
      if (/^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
        return {
          provider: 'youtube',
          videoId: id,
          embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0`,
          watchUrl: `https://www.youtube.com/watch?v=${id}`
        };
      }
    }

    if (host === 'youtu.be') {
      const id = u.pathname.replace(/^\/+/, '').split('/')[0];
      if (/^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
        return {
          provider: 'youtube',
          videoId: id,
          embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0`,
          watchUrl: `https://www.youtube.com/watch?v=${id}`
        };
      }
    }

    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const match = u.pathname.match(/\/(?:video\/)?(\d{5,14})(?:$|\/)/);
      if (match) {
        const id = match[1];
        return {
          provider: 'vimeo',
          videoId: id,
          embedUrl: `https://player.vimeo.com/video/${id}`,
          watchUrl: `https://vimeo.com/${id}`
        };
      }
    }

    return null;
  } catch {
    return null;
  }
}

export function isAllowedEmbedIframeUrl(rawUrl?: string | null): boolean {
  const safe = sanitizeHttpUrl(rawUrl);
  if (!safe) return false;
  try {
    const u = new URL(safe);
    const host = u.hostname.toLowerCase();
    return host === 'www.youtube-nocookie.com' || host === 'player.vimeo.com';
  } catch {
    return false;
  }
}

export type DetectedUrlKind =
  | { kind: 'doi'; doi: string; url: string }
  | { kind: 'pmid'; pmid: string; url: string }
  | { kind: 'pmcid'; pmcid: string; url: string }
  | { kind: 'video_embed'; embed: VideoEmbedInfo; url: string }
  | { kind: 'wikimedia'; url: string; fileTitle?: string }
  | { kind: 'openstax'; url: string; slug: string }
  | { kind: 'wsi_file'; url: string; ext: string }
  | { kind: 'direct_pdf'; url: string }
  | { kind: 'direct_image'; url: string; ext: string }
  | { kind: 'direct_3d'; url: string; ext: string }
  | { kind: 'direct_dataset'; url: string; ext: 'csv' | 'json' }
  | { kind: 'external_webpage'; url: string }
  | { kind: 'invalid'; reason: string };

const WSI_EXTENSIONS = new Set(['svs', 'ndpi', 'mrxs', 'scn', 'bif', 'vms', 'vmu']);
const IMAGE_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'webp', 'svg', 'gif']);
const MODEL_3D_EXTENSIONS = new Set(['glb', 'gltf', 'obj', 'stl', 'ply', 'pdb', 'sdf', 'mol']);

export function getExtensionFromPath(pathStr: string): string {
  const noQuery = pathStr.split('?')[0].split('#')[0];
  const lastDot = noQuery.lastIndexOf('.');
  if (lastDot < 0) return '';
  return noQuery.slice(lastDot + 1).toLowerCase();
}

export function isWsiExtension(extOrName: string): boolean {
  const ext = extOrName.includes('.') ? getExtensionFromPath(extOrName) : extOrName.toLowerCase();
  return WSI_EXTENSIONS.has(ext);
}

export function detectResourceUrlKind(rawInput: string): DetectedUrlKind {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { kind: 'invalid', reason: 'Enter a valid http(s) URL, DOI, PMID, or PMCID.' };
  }

  // Bare DOI e.g. 10.1016/j.ejps.2020.105500
  if (/^10\.\d{4,9}\/[-._;()/:A-Z0-9]+$/i.test(trimmed)) {
    return {
      kind: 'doi',
      doi: trimmed,
      url: `https://doi.org/${trimmed}`
    };
  }

  // Bare PMID or PMCID
  if (/^(?:PMID:\s*)?(\d{5,10})$/i.test(trimmed)) {
    const pmid = trimmed.replace(/^PMID:\s*/i, '');
    return {
      kind: 'pmid',
      pmid,
      url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`
    };
  }
  if (/^PMC\d{4,10}$/i.test(trimmed)) {
    const pmcid = trimmed.toUpperCase();
    return {
      kind: 'pmcid',
      pmcid,
      url: `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`
    };
  }

  const safeUrl = sanitizeHttpUrl(trimmed);
  if (!safeUrl) {
    return {
      kind: 'invalid',
      reason: 'Only http:// and https:// URLs, DOIs (10.xxxx/...), PMIDs, or PMCIDs are permitted.'
    };
  }

  const embed = parseSupportedVideoEmbed(safeUrl);
  if (embed) {
    return { kind: 'video_embed', embed, url: safeUrl };
  }

  try {
    const u = new URL(safeUrl);
    const host = u.hostname.toLowerCase();
    const path = u.pathname;
    const ext = getExtensionFromPath(path);

    if (WSI_EXTENSIONS.has(ext)) {
      return { kind: 'wsi_file', url: safeUrl, ext };
    }
    if (ext === 'pdf') {
      return { kind: 'direct_pdf', url: safeUrl };
    }
    if (MODEL_3D_EXTENSIONS.has(ext)) {
      return { kind: 'direct_3d', url: safeUrl, ext };
    }
    if (ext === 'csv' || ext === 'json') {
      return { kind: 'direct_dataset', url: safeUrl, ext };
    }

    if (host.includes('doi.org')) {
      const doi = decodeURIComponent(path.replace(/^\/+/, ''));
      if (/^10\.\d{4,9}\//.test(doi)) {
        return { kind: 'doi', doi, url: safeUrl };
      }
    }

    if (host === 'pubmed.ncbi.nlm.nih.gov') {
      const m = path.match(/\/(\d{4,10})\/?/);
      if (m) return { kind: 'pmid', pmid: m[1], url: safeUrl };
    }

    if (host.includes('ncbi.nlm.nih.gov') && /PMC\d+/i.test(path)) {
      const m = path.match(/(PMC\d{4,10})/i);
      if (m) return { kind: 'pmcid', pmcid: m[1].toUpperCase(), url: safeUrl };
    }

    if (host === 'commons.wikimedia.org' || host === 'upload.wikimedia.org') {
      const fileMatch = path.match(/\/wiki\/(File:[^/?#]+)/i);
      return {
        kind: 'wikimedia',
        url: safeUrl,
        fileTitle: fileMatch ? decodeURIComponent(fileMatch[1]) : undefined
      };
    }

    if (host.includes('openstax.org')) {
      const slugMatch = path.match(/\/books\/([^/?#]+)/i);
      if (slugMatch) {
        return { kind: 'openstax', url: safeUrl, slug: slugMatch[1] };
      }
    }

    if (IMAGE_EXTENSIONS.has(ext)) {
      return { kind: 'direct_image', url: safeUrl, ext };
    }

    return { kind: 'external_webpage', url: safeUrl };
  } catch {
    return { kind: 'invalid', reason: 'Malformed URL format.' };
  }
}

export function inferLicenseStatus(license?: string, isPermissive?: boolean): LicenseStatus {
  const raw = (license || '').trim().toLowerCase();
  if (
    !raw ||
    raw === 'unspecified' ||
    raw === 'unknown' ||
    raw === 'license unverified' ||
    raw.includes('unverified') ||
    raw.includes('check source')
  ) {
    return 'license_unverified';
  }
  if (
    isPermissive ||
    /cc[-\s]?by|cc0|public domain|pd|open access|mit|bsd|apache/i.test(raw)
  ) {
    return 'verified_open';
  }
  return 'verified_restricted';
}

export function parseCsvSafe(
  rawText: string,
  maxPreviewRows = 25
): { headers: string[]; rowCount: number; previewRows: Array<Record<string, string>> } {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  const cleanText = rawText.replace(/^\uFEFF/, '');
  for (let i = 0; i < cleanText.length; i += 1) {
    const ch = cleanText[i];
    if (inQuotes) {
      if (ch === '"') {
        if (cleanText[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && cleanText[i + 1] === '\n') i += 1;
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) {
        rows.push(row);
      }
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    if (row.some((cell) => cell.length > 0)) {
      rows.push(row);
    }
  }

  if (rows.length === 0) {
    return { headers: [], rowCount: 0, previewRows: [] };
  }

  const headers = rows[0].map((h, idx) => h || `Column ${idx + 1}`);
  const dataRows = rows.slice(1);
  const previewRows = dataRows.slice(0, maxPreviewRows).map((r) => {
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = r[idx] ?? '';
    });
    return obj;
  });

  return {
    headers,
    rowCount: dataRows.length,
    previewRows
  };
}

export function extractAnnotationsFromJsonText(
  rawText: string
): {
  validJson: boolean;
  annotations: ResourceAnnotationDraft[];
  format: 'json' | 'annotations';
  summary: string;
  previewRows?: Array<Record<string, string>>;
  headers?: string[];
  rowCount?: number;
} {
  try {
    const parsed = JSON.parse(rawText) as unknown;
    const candidateArray = Array.isArray(parsed)
      ? parsed
      : parsed &&
          typeof parsed === 'object' &&
          Array.isArray((parsed as { annotations?: unknown }).annotations)
        ? (parsed as { annotations: unknown[] }).annotations
        : null;

    const extractedAnnotations: ResourceAnnotationDraft[] = [];
    if (candidateArray) {
      for (let i = 0; i < candidateArray.length; i += 1) {
        const entry = candidateArray[i];
        if (!entry || typeof entry !== 'object') continue;
        const rec = entry as Record<string, unknown>;
        const label = typeof rec.label === 'string' ? rec.label.trim() : typeof rec.name === 'string' ? rec.name.trim() : '';
        if (!label) continue;
        const def =
          typeof rec.definition === 'string'
            ? rec.definition
            : typeof rec.description === 'string'
              ? rec.description
              : typeof rec.notes === 'string'
                ? rec.notes
                : '';
        const xp = typeof rec.xPercent === 'number' ? rec.xPercent : typeof rec.x === 'number' ? rec.x : undefined;
        const yp = typeof rec.yPercent === 'number' ? rec.yPercent : typeof rec.y === 'number' ? rec.y : undefined;
        extractedAnnotations.push({
          id: typeof rec.id === 'string' ? rec.id : `ann_${i + 1}`,
          label,
          definition: def,
          location: typeof rec.location === 'string' ? rec.location : undefined,
          shortCode: typeof rec.shortCode === 'string' ? rec.shortCode : String(i + 1),
          xPercent: xp,
          yPercent: yp
        });
      }
    }

    if (extractedAnnotations.length > 0 && (extractedAnnotations.some((a) => typeof a.xPercent === 'number') || Boolean((parsed as { annotations?: unknown })?.annotations))) {
      return {
        validJson: true,
        annotations: extractedAnnotations,
        format: 'annotations',
        summary: `Annotation package containing ${extractedAnnotations.length} structured anatomical/microscopy labels.`,
        rowCount: extractedAnnotations.length
      };
    }

    if (Array.isArray(parsed)) {
      const flatRows = parsed
        .slice(0, 25)
        .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'))
        .map((r) => {
          const out: Record<string, string> = {};
          for (const [k, v] of Object.entries(r)) {
            if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
            out[k] = typeof v === 'string' ? v : JSON.stringify(v);
          }
          return out;
        });
      const headers = Array.from(new Set(flatRows.flatMap((r) => Object.keys(r)))).slice(0, 10);
      return {
        validJson: true,
        annotations: [],
        format: 'json',
        summary: `JSON Array dataset with ${parsed.length} records and ${headers.length} fields.`,
        headers,
        previewRows: flatRows,
        rowCount: parsed.length
      };
    }

    if (parsed && typeof parsed === 'object') {
      const keys = Object.keys(parsed as Record<string, unknown>).filter(
        (k) => k !== '__proto__' && k !== 'constructor' && k !== 'prototype'
      );
      return {
        validJson: true,
        annotations: [],
        format: 'json',
        summary: `JSON object with ${keys.length} top-level keys (${keys.slice(0, 6).join(', ')}).`,
        rowCount: keys.length
      };
    }

    return {
      validJson: true,
      annotations: [],
      format: 'json',
      summary: 'Valid JSON primitive value.'
    };
  } catch {
    return {
      validJson: false,
      annotations: [],
      format: 'json',
      summary: 'Invalid JSON syntax.'
    };
  }
}

export function buildDatasetPreviewFromFileOrText(
  fileName: string,
  rawText: string,
  byteSize: number
): DatasetPreview {
  const ext = getExtensionFromPath(fileName);
  if (ext === 'csv') {
    const csv = parseCsvSafe(rawText);
    return {
      format: 'csv',
      fileName,
      byteSize,
      headers: csv.headers,
      rowCount: csv.rowCount,
      previewRows: csv.previewRows
    };
  }
  const j = extractAnnotationsFromJsonText(rawText);
  return {
    format: j.format,
    fileName,
    byteSize,
    headers: j.headers,
    rowCount: j.rowCount,
    previewRows: j.previewRows,
    jsonSummary: j.summary,
    parsedAnnotations: j.annotations
  };
}

export function mapResourceToUniversalCategory(params: {
  resourceType?: ResourceType;
  visualCategory?: VisualCategory;
  documentCategory?: DocumentCategory;
  asset3dCategory?: Asset3DCategory;
  hasPracticalContext?: boolean;
  explicit?: UniversalResourceCategory;
}): UniversalResourceCategory {
  if (params.explicit) return params.explicit;
  if (params.asset3dCategory) {
    if (params.asset3dCategory === 'apparatus' || params.asset3dCategory === 'dosage_form_tooling') {
      return 'laboratory_apparatus';
    }
    return 'models_3d';
  }
  if (params.documentCategory) {
    if (params.documentCategory === 'research') return 'research_papers';
    if (params.documentCategory === 'manual') return 'practical_resources';
    return 'books_pdfs';
  }
  if (params.visualCategory) {
    if (params.visualCategory === 'microscopy') return 'microscopy_histology';
    if (params.visualCategory === 'apparatus') return 'laboratory_apparatus';
    return 'images_diagrams';
  }

  switch (params.resourceType) {
    case 'textbook':
    case 'medical_reference':
      return 'books_pdfs';
    case 'research_paper':
    case 'review_article':
      return 'research_papers';
    case 'histology_image':
      return 'microscopy_histology';
    case 'anatomical_diagram':
    case 'scientific_illustration':
      return 'images_diagrams';
    case 'model_3d':
      return 'models_3d';
    case 'video_embed':
      return 'videos';
    case 'dataset':
    case 'annotation_pack':
      return 'datasets';
    case 'laboratory_apparatus':
      return 'laboratory_apparatus';
    case 'practical_guide':
    case 'educational_material':
      return params.hasPracticalContext ? 'practical_resources' : 'books_pdfs';
    default:
      return 'practical_resources';
  }
}

export function stripMarkup(raw?: string | null): string {
  if (!raw) return '';
  if (typeof DOMParser !== 'undefined') {
    try {
      const doc = new DOMParser().parseFromString(raw, 'text/html');
      return (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
    } catch {
      // fall back to regex cleanup
    }
  }
  return raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractYear(dateInput?: string | number | null): number | null {
  if (typeof dateInput === 'number' && Number.isFinite(dateInput)) {
    return dateInput >= 1800 && dateInput <= 2100 ? dateInput : null;
  }
  if (!dateInput || typeof dateInput !== 'string') return null;
  const match = dateInput.match(/\b(19|20)\d{2}\b/);
  if (!match) return null;
  const parsed = Number(match[0]);
  return parsed >= 1900 && parsed <= 2100 ? parsed : null;
}

export function matchesDateWindow(
  year: number | null | undefined,
  window: PublicationDateWindow
): boolean {
  if (window === 'all') return true;
  if (!year) return false;
  const currentYear = new Date().getFullYear();
  if (window === '1y') return year >= currentYear - 1;
  if (window === '5y') return year >= currentYear - 5;
  if (window === '10y') return year >= currentYear - 10;
  return true;
}

export function buildCanonicalResourceKey(item: ScientificResourceItem): string {
  const identifiers = item.identifiers || {};
  const { sourceUrl, title, providerId } = item;
  if (identifiers.doi) return `doi:${identifiers.doi.toLowerCase().trim()}`;
  if (identifiers.pmid) return `pmid:${identifiers.pmid.trim()}`;
  if (identifiers.pmcid) return `pmcid:${identifiers.pmcid.toUpperCase().trim()}`;
  if (identifiers.nbkId) return `nbk:${identifiers.nbkId.toUpperCase().trim()}`;
  if (identifiers.openStaxSlug) return `openstax:${identifiers.openStaxSlug.toLowerCase().trim()}`;
  if (identifiers.wikimediaPageId) return `wm:${identifiers.wikimediaPageId}`;
  if (identifiers.pubchemCid) return `pubchem:${identifiers.pubchemCid}`;
  if (identifiers.videoId) return `video:${item.embedProvider || 'ext'}:${identifiers.videoId}`;
  const cleanUrl = sanitizeHttpUrl(sourceUrl);
  if (cleanUrl) return `url:${cleanUrl.toLowerCase()}`;
  return `title:${providerId}:${(title || '').toLowerCase().replace(/\s+/g, ' ').trim()}`;
}

export function formatAuthorsLine(authors: string[], max = 3): string {
  if (!authors || authors.length === 0) return 'Author / Contributor listed at source';
  if (authors.length <= max) return authors.join(', ');
  return `${authors.slice(0, max).join(', ')} et al.`;
}

export function createTimeoutSignal(
  externalSignal?: AbortSignal,
  timeoutMs = 12000
): { signal: AbortSignal; cleanup: () => void } {
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort(new Error('Request timed out'));
  }, timeoutMs);

  const onExternalAbort = () => {
    controller.abort(externalSignal?.reason);
  };

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort(externalSignal.reason);
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  return {
    signal: controller.signal,
    cleanup: () => {
      clearTimeout(timer);
      if (externalSignal) {
        externalSignal.removeEventListener('abort', onExternalAbort);
      }
    }
  };
}
