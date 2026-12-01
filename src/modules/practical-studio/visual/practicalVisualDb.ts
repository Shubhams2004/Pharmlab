import { PRACTICAL_CATALOG_ENTRIES } from '../../coverage-analyzer/practicalCatalog';
import { getAllBooks, getBookPages, searchAllBooks } from '../../knowledge-library/libraryDb';
import { BookSearchResult, UploadedBookRecord } from '../../knowledge-library/types';
import { resolveAcademicContextForVisual } from '../../visual-library/academicRegistry';
import { InteractiveAnnotation } from '../../visual-library/academicTypes';
import { BUILT_IN_VISUALS } from '../../visual-library/builtInVisuals';
import { OpenAccessCandidate, VisualCategory, VisualMediaItem } from '../../visual-library/types';
import {
  getAllVisuals,
  importOpenAccessImage,
  saveUploadedImage
} from '../../visual-library/visualDb';
import {
  getAllPracticalRecords,
  resolvePracticalAuditLookupKey,
  savePracticalRecord
} from '../practicalDb';
import {
  ImageQualityFlag,
  LabelsAccuracyState,
  mapPracticalCategoryToVisualCategory,
  mapVisualCategoryToPracticalCategory,
  PracticalVisualCategory,
  PracticalVisualLink,
  PracticalVisualQcAssessment,
  PracticalVisualRole,
  RelevanceAssessmentState,
  TextbookPageReference,
  VisualQcStatus
} from './practicalVisualTypes';

const LS_VISUAL_LINKS_KEY = 'pharmlab_practical_visual_links_v1';
const LS_SEEDED_FLAG_KEY = 'pharmlab_practical_visual_seeded_v1';

const BUILT_IN_BY_ID = new Map<string, VisualMediaItem>(
  BUILT_IN_VISUALS.map((v) => [v.id, v])
);

function safeReadLinks(): PracticalVisualLink[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(LS_VISUAL_LINKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PracticalVisualLink[]) : [];
  } catch {
    return [];
  }
}

function safeWriteLinks(links: PracticalVisualLink[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(LS_VISUAL_LINKS_KEY, JSON.stringify(links));
  } catch {
    // ignore storage quota
  }
}

function hasSeededBefore(): boolean {
  if (typeof window === 'undefined' || !window.localStorage) return false;
  return window.localStorage.getItem(LS_SEEDED_FLAG_KEY) === '1';
}

function markSeeded(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(LS_SEEDED_FLAG_KEY, '1');
  } catch {
    // ignore
  }
}

/**
 * Evaluates all 7 P5.3 Visual Quality Control statuses independently across:
 * 1) Academic relevance
 * 2) Component labels accuracy
 * 3) Source verification
 * 4) Attribution completeness
 * 5) License verification
 * 6) Image technical quality
 * Never marks 'Source Verified' or 'Verified Relevant' solely from host reputation.
 */
export function evaluateVisualQcStatuses(
  item: VisualMediaItem | null | undefined,
  assessment: PracticalVisualQcAssessment
): VisualQcStatus[] {
  const statuses: VisualQcStatus[] = [];

  if (assessment.relevanceState === 'incorrect_unrelated') {
    statuses.push('Incorrect or Unrelated');
  } else if (
    assessment.relevanceState === 'verified_relevant' &&
    assessment.labelsAccuracyState !== 'mismatch_flagged'
  ) {
    statuses.push('Verified Relevant');
  } else {
    statuses.push('Needs Review');
  }

  if (
    assessment.labelsAccuracyState === 'mismatch_flagged' &&
    !statuses.includes('Needs Review') &&
    !statuses.includes('Incorrect or Unrelated')
  ) {
    statuses.push('Needs Review');
  }

  if (assessment.sourceVerified && Boolean(item?.sourceName?.trim())) {
    statuses.push('Source Verified');
  }

  const hasAttributionText =
    Boolean(item?.attribution?.trim()) &&
    !/^(unspecified|unknown|none|n\/a)$/i.test((item?.attribution || '').trim());
  if (!assessment.attributionComplete || !hasAttributionText) {
    statuses.push('Missing Attribution');
  }

  const licenseRaw = (item?.license || '').trim();
  const licenseMissingOrUnclear =
    !licenseRaw ||
    /^(unspecified|unknown|none|n\/a)$/i.test(licenseRaw) ||
    /check\s*source|verify.*license|license\s*unspecified/i.test(licenseRaw);
  if (!assessment.licenseVerified || licenseMissingOrUnclear) {
    statuses.push('Missing License Information');
  }

  const isLowRes =
    (typeof item?.width === 'number' && item.width > 0 && item.width < 360) ||
    (typeof item?.height === 'number' && item.height > 0 && item.height < 280);
  if (assessment.qualityFlag !== 'ok' || isLowRes) {
    statuses.push('Low Quality');
  }

  return statuses;
}

function inferPracticalCategoryAndRoles(
  visualId: string,
  entryId: string,
  subjectCode: string,
  title: string
): {
  practicalCategory: PracticalVisualCategory;
  roles: PracticalVisualRole[];
} {
  const lowerTitle = title.toLowerCase();
  if (visualId === 'builtin_compound_microscope') {
    return { practicalCategory: 'Microscope', roles: ['microscope', 'instrument'] };
  }
  if (visualId === 'builtin_botanical_microscopy') {
    return {
      practicalCategory: 'Pharmacognosy',
      roles: ['microscope', 'specimen']
    };
  }
  if (visualId === 'builtin_gutzeit_apparatus') {
    return {
      practicalCategory: 'Experimental setup',
      roles: ['setup', 'apparatus']
    };
  }
  if (visualId === 'builtin_chemistry_apparatus') {
    return {
      practicalCategory:
        lowerTitle.includes('titration') || lowerTitle.includes('limit')
          ? 'Experimental setup'
          : 'Apparatus',
      roles: ['apparatus', 'setup']
    };
  }
  if (visualId === 'builtin_heart_anatomy') {
    return { practicalCategory: 'Anatomy', roles: ['anatomy'] };
  }
  if (visualId === 'builtin_eukaryotic_cell') {
    return { practicalCategory: 'Anatomy', roles: ['anatomy', 'histology'] };
  }
  if (visualId === 'builtin_bacterial_cell_wall') {
    return { practicalCategory: 'Microbiology', roles: ['microscope', 'procedure'] };
  }
  if (visualId === 'builtin_aspirin_molecule') {
    return { practicalCategory: 'Chemistry', roles: ['figure_graph'] };
  }
  if (visualId === 'builtin_nephron_anatomy') {
    return { practicalCategory: 'Anatomy', roles: ['anatomy'] };
  }
  if (visualId === 'builtin_diuretic_pharmacology') {
    return { practicalCategory: 'Instrument', roles: ['figure_graph'] };
  }

  if (subjectCode === 'BP110P') {
    return { practicalCategory: 'Pharmacognosy', roles: ['specimen'] };
  }
  if (entryId.includes('bp107p')) {
    return { practicalCategory: 'Apparatus', roles: ['apparatus', 'formulation'] };
  }
  return { practicalCategory: 'Apparatus', roles: ['apparatus'] };
}

function buildCuratedInitialLinks(): PracticalVisualLink[] {
  const now = Date.now();
  const pairs: Array<{
    practicalCatalogId: string;
    visualId: string;
    relevanceState: RelevanceAssessmentState;
    labelsAccuracyState: LabelsAccuracyState;
    sourceVerified: boolean;
    caption: string;
  }> = [];

  const addPair = (
    practicalCatalogId: string,
    visualId: string,
    relevanceState: RelevanceAssessmentState,
    labelsAccuracyState: LabelsAccuracyState,
    sourceVerified: boolean,
    caption: string
  ) => {
    if (!BUILT_IN_BY_ID.has(visualId)) return;
    if (
      pairs.some(
        (p) => p.practicalCatalogId === practicalCatalogId && p.visualId === visualId
      )
    ) {
      return;
    }
    pairs.push({
      practicalCatalogId,
      visualId,
      relevanceState,
      labelsAccuracyState,
      sourceVerified,
      caption
    });
  };

  for (const entry of PRACTICAL_CATALOG_ENTRIES) {
    for (const vid of entry.linkedVisualIds) {
      // Only seed IDs that actually resolve in BUILT_IN_VISUALS (skip broken legacy ID like builtin_heart_conduction)
      if (!BUILT_IN_BY_ID.has(vid)) continue;
      const isDirectExactPlate =
        (entry.id === 'bp109p_exp1' && vid === 'builtin_compound_microscope') ||
        (entry.id === 'bp111p_1e' && vid === 'builtin_gutzeit_apparatus') ||
        (entry.id === 'bp110p_exp8' && vid === 'builtin_botanical_microscopy');

      addPair(
        entry.id,
        vid,
        isDirectExactPlate ? 'verified_relevant' : 'needs_review',
        isDirectExactPlate ? 'verified_accurate' : 'unlabeled_or_unverified',
        isDirectExactPlate,
        `${entry.subjectCode}: Visual plate attached for ${entry.syllabusExperimentTitle}.`
      );
    }
  }

  // Enrich clean built-in mappings where catalog drifted or omitted existing authentic plates
  addPair(
    'bp109p_exp2',
    'builtin_eukaryotic_cell',
    'verified_relevant',
    'verified_accurate',
    true,
    'Cellular ultrastructure reference supporting epithelial & connective tissue histology.'
  );
  addPair(
    'bp109p_exp3',
    'builtin_eukaryotic_cell',
    'needs_review',
    'verified_accurate',
    true,
    'Cellular organelles reference supporting muscular & nervous histology.'
  );
  addPair(
    'bp109p_exp6',
    'builtin_compound_microscope',
    'verified_relevant',
    'verified_accurate',
    true,
    'Bright-field optical microscope settings (10x/40x condenser adjustment) for hemocytometry.'
  );
  addPair(
    'bp109p_exp8',
    'builtin_compound_microscope',
    'verified_relevant',
    'verified_accurate',
    true,
    'Low-power condenser diaphragm control for unstained WBC chamber counting.'
  );
  addPair(
    'bp109p_exp9',
    'builtin_compound_microscope',
    'verified_relevant',
    'verified_accurate',
    true,
    'High-power compound microscope optics for Neubauer RBC enumeration.'
  );
  addPair(
    'bp109p_exp14',
    'builtin_heart_anatomy',
    'verified_relevant',
    'verified_accurate',
    true,
    'Cardiac chambers, valves, and aortic flow pathway underlying arterial pulse & Korotkoff BP.'
  );
  addPair(
    'bp109p_exp15',
    'builtin_heart_anatomy',
    'verified_relevant',
    'verified_accurate',
    true,
    'SA node -> AV node -> Bundle of His -> Purkinje conduction pathway corresponding to ECG P-QRS-T waves.'
  );
  addPair(
    'bp109p_exp16',
    'builtin_heart_anatomy',
    'verified_relevant',
    'verified_accurate',
    true,
    'Cardiovascular chambers, valves, and conduction anatomy study plate.'
  );
  addPair(
    'bp110p_exp2',
    'builtin_botanical_microscopy',
    'verified_relevant',
    'verified_accurate',
    true,
    'Diagnostic plant microscopy elements (stomata, trichomes, CaOx crystals) for powder identification.'
  );
  addPair(
    'bp110p_exp3',
    'builtin_botanical_microscopy',
    'verified_relevant',
    'verified_accurate',
    true,
    'Diagnostic botanical microscopy reference plate for crude drug powder evaluation.'
  );
  addPair(
    'bp110p_exp4',
    'builtin_botanical_microscopy',
    'needs_review',
    'verified_accurate',
    true,
    'Botanical microscopy reference plate covering epidermal & diagnostic plant structures.'
  );
  addPair(
    'bp110p_exp5',
    'builtin_botanical_microscopy',
    'verified_relevant',
    'verified_accurate',
    true,
    'Diagnostic botanical microscopy elements for powder identification.'
  );
  addPair(
    'bp110p_exp8',
    'builtin_botanical_microscopy',
    'verified_relevant',
    'verified_accurate',
    true,
    'Epidermal stomatal arrangements (paracytic, diacytic, anomocytic) for stomatal index & number.'
  );
  addPair(
    'bp110p_exp9',
    'builtin_botanical_microscopy',
    'needs_review',
    'verified_accurate',
    true,
    'Leaf epidermal & vascular reference supporting vein-islet and veinlet termination microscopy.'
  );
  addPair(
    'bp110p_exp12',
    'builtin_botanical_microscopy',
    'verified_relevant',
    'verified_accurate',
    true,
    'Calcium oxalate crystal morphologies (prisms, clusters, raphides) for micrometry & dimension study.'
  );
  addPair(
    'sem3_microbial_sim',
    'builtin_bacterial_cell_wall',
    'verified_relevant',
    'verified_accurate',
    true,
    'Gram-positive thick peptidoglycan vs Gram-negative LPS outer-membrane cell wall comparison.'
  );

  const catalogMap = new Map(PRACTICAL_CATALOG_ENTRIES.map((e) => [e.id, e]));

  return pairs.map((p) => {
    const entry = catalogMap.get(p.practicalCatalogId);
    const item = BUILT_IN_BY_ID.get(p.visualId);
    const inferred = inferPracticalCategoryAndRoles(
      p.visualId,
      p.practicalCatalogId,
      entry?.subjectCode || '',
      entry?.syllabusExperimentTitle || ''
    );

    const qcAssessment: PracticalVisualQcAssessment = {
      relevanceState: p.relevanceState,
      labelsAccuracyState: p.labelsAccuracyState,
      sourceVerified: p.sourceVerified,
      licenseVerified: Boolean(item?.license && !/unspecified|check/i.test(item.license)),
      attributionComplete: Boolean(item?.attribution?.trim()),
      qualityFlag: 'ok',
      reviewedAt: p.sourceVerified ? now : undefined
    };

    return {
      id: `pvl_${p.practicalCatalogId}__${p.visualId}`,
      practicalCatalogId: p.practicalCatalogId,
      visualId: p.visualId,
      practicalCategory: inferred.practicalCategory,
      roles: inferred.roles,
      practicalCaption: p.caption,
      qcAssessment,
      computedQcStatuses: evaluateVisualQcStatuses(item, qcAssessment),
      attachedAt: now,
      updatedAt: now
    };
  });
}

export function getAllPracticalVisualLinksSync(): PracticalVisualLink[] {
  const existing = safeReadLinks();
  if (existing.length > 0 || hasSeededBefore()) {
    return existing;
  }
  const seeded = buildCuratedInitialLinks();
  safeWriteLinks(seeded);
  markSeeded();
  return seeded;
}

export async function getAllPracticalVisualLinksWithItemQc(): Promise<PracticalVisualLink[]> {
  const [links, visuals] = await Promise.all([
    Promise.resolve(getAllPracticalVisualLinksSync()),
    getAllVisuals()
  ]);
  const visualMap = new Map(visuals.map((v) => [v.id, v]));
  return links.map((link) => {
    const item = visualMap.get(link.visualId);
    return {
      ...link,
      computedQcStatuses: evaluateVisualQcStatuses(item, link.qcAssessment)
    };
  });
}

export function getLinksForPracticalSync(practicalCatalogId: string): PracticalVisualLink[] {
  return getAllPracticalVisualLinksSync().filter(
    (l) => l.practicalCatalogId === practicalCatalogId
  );
}

export function getPracticalIdsForVisualSync(visualId: string): string[] {
  return getAllPracticalVisualLinksSync()
    .filter((l) => l.visualId === visualId)
    .map((l) => l.practicalCatalogId);
}

async function syncVisualIdsIntoSavedPracticalRecord(
  practicalCatalogId: string,
  links: PracticalVisualLink[]
): Promise<void> {
  const entry = PRACTICAL_CATALOG_ENTRIES.find((e) => e.id === practicalCatalogId);
  if (!entry) return;
  const records = await getAllPracticalRecords().catch(() => ({}));
  const key = resolvePracticalAuditLookupKey(
    entry.id,
    entry.existingExperimentId,
    entry.preservedIds
  );
  const existing = records[key];
  if (!existing) return;

  const updatedIds = Array.from(
    new Set(
      links
        .filter((l) => l.practicalCatalogId === practicalCatalogId)
        .map((l) => l.visualId)
    )
  );
  await savePracticalRecord({
    ...existing,
    visualReferenceIds: updatedIds
  });
}

export async function attachVisualToPracticals(opts: {
  visualItem: VisualMediaItem;
  practicalCatalogIds: string[];
  practicalCategory?: PracticalVisualCategory;
  roles?: PracticalVisualRole[];
  practicalCaption?: string;
  textbookPageRef?: TextbookPageReference;
  initialQcOverride?: Partial<PracticalVisualQcAssessment>;
}): Promise<PracticalVisualLink[]> {
  const { visualItem, practicalCatalogIds } = opts;
  const current = getAllPracticalVisualLinksSync();
  const next = [...current];
  const now = Date.now();
  const touchedPracticals = new Set<string>();

  for (const pid of practicalCatalogIds) {
    const entry = PRACTICAL_CATALOG_ENTRIES.find((e) => e.id === pid);
    const linkId = `pvl_${pid}__${visualItem.id}`;
    const existingIdx = next.findIndex(
      (l) => l.practicalCatalogId === pid && l.visualId === visualItem.id
    );

    const defaultCategory =
      opts.practicalCategory ||
      mapVisualCategoryToPracticalCategory(
        visualItem.category,
        `${visualItem.title} ${visualItem.caption} ${entry?.syllabusExperimentTitle || ''}`
      );
    const defaultRoles: PracticalVisualRole[] =
      opts.roles && opts.roles.length > 0
        ? opts.roles
        : [
            defaultCategory === 'Microscope'
              ? 'microscope'
              : defaultCategory === 'Specimen' || defaultCategory === 'Pharmacognosy'
              ? 'specimen'
              : defaultCategory === 'Instrument'
              ? 'instrument'
              : defaultCategory === 'Experimental setup'
              ? 'setup'
              : defaultCategory === 'Anatomy'
              ? 'anatomy'
              : defaultCategory === 'Manufacturing equipment'
              ? 'manufacturing'
              : defaultCategory === 'Pharmaceutical formulation'
              ? 'formulation'
              : 'apparatus'
          ];

    const isPermissiveLicense =
      Boolean(visualItem.license?.trim()) &&
      !/unspecified|unknown|check\s*source|verify/i.test(visualItem.license);

    const hasAttribution =
      Boolean(visualItem.attribution?.trim()) &&
      !/^(unspecified|unknown|none|n\/a)$/i.test(visualItem.attribution.trim());

    const baseQc: PracticalVisualQcAssessment = {
      // Never mark external or newly attached visuals Verified Relevant or Source Verified automatically
      relevanceState: 'needs_review',
      labelsAccuracyState: 'unlabeled_or_unverified',
      sourceVerified: false,
      licenseVerified: isPermissiveLicense,
      attributionComplete: hasAttribution,
      qualityFlag:
        (typeof visualItem.width === 'number' && visualItem.width > 0 && visualItem.width < 360) ||
        (typeof visualItem.height === 'number' && visualItem.height > 0 && visualItem.height < 280)
          ? 'low_resolution'
          : 'ok',
      ...opts.initialQcOverride
    };

    if (existingIdx >= 0) {
      const prev = next[existingIdx];
      const mergedQc = opts.initialQcOverride
        ? { ...prev.qcAssessment, ...opts.initialQcOverride }
        : prev.qcAssessment;
      next[existingIdx] = {
        ...prev,
        practicalCategory: opts.practicalCategory || prev.practicalCategory,
        roles: opts.roles && opts.roles.length > 0 ? opts.roles : prev.roles,
        practicalCaption: opts.practicalCaption ?? prev.practicalCaption,
        textbookPageRef: opts.textbookPageRef ?? prev.textbookPageRef,
        qcAssessment: mergedQc,
        computedQcStatuses: evaluateVisualQcStatuses(visualItem, mergedQc),
        updatedAt: now
      };
    } else {
      next.push({
        id: linkId,
        practicalCatalogId: pid,
        visualId: visualItem.id,
        practicalCategory: defaultCategory,
        roles: defaultRoles,
        practicalCaption: opts.practicalCaption || visualItem.caption,
        textbookPageRef: opts.textbookPageRef,
        qcAssessment: baseQc,
        computedQcStatuses: evaluateVisualQcStatuses(visualItem, baseQc),
        attachedAt: now,
        updatedAt: now
      });
    }
    touchedPracticals.add(pid);
  }

  safeWriteLinks(next);
  markSeeded();

  await Promise.all(
    Array.from(touchedPracticals).map((pid) => syncVisualIdsIntoSavedPracticalRecord(pid, next))
  );

  return next;
}

export async function updatePracticalVisualLink(
  linkId: string,
  patch: Partial<{
    practicalCategory: PracticalVisualCategory;
    roles: PracticalVisualRole[];
    practicalCaption: string;
    textbookPageRef: TextbookPageReference | undefined;
    qcAssessment: Partial<PracticalVisualQcAssessment>;
  }>,
  visualItem?: VisualMediaItem | null
): Promise<PracticalVisualLink | null> {
  const current = getAllPracticalVisualLinksSync();
  const idx = current.findIndex((l) => l.id === linkId);
  if (idx < 0) return null;

  const prev = current[idx];
  const mergedQc: PracticalVisualQcAssessment = {
    ...prev.qcAssessment,
    ...(patch.qcAssessment || {}),
    reviewedAt: Date.now()
  };

  let item = visualItem;
  if (!item) {
    const all = await getAllVisuals();
    item = all.find((v) => v.id === prev.visualId) || null;
  }

  const updated: PracticalVisualLink = {
    ...prev,
    practicalCategory: patch.practicalCategory ?? prev.practicalCategory,
    roles: patch.roles ?? prev.roles,
    practicalCaption:
      patch.practicalCaption !== undefined ? patch.practicalCaption : prev.practicalCaption,
    textbookPageRef:
      'textbookPageRef' in patch ? patch.textbookPageRef : prev.textbookPageRef,
    qcAssessment: mergedQc,
    computedQcStatuses: evaluateVisualQcStatuses(item, mergedQc),
    updatedAt: Date.now()
  };

  current[idx] = updated;
  safeWriteLinks(current);
  return updated;
}

export async function detachVisualFromPractical(
  practicalCatalogId: string,
  visualId: string
): Promise<PracticalVisualLink[]> {
  const next = getAllPracticalVisualLinksSync().filter(
    (l) => !(l.practicalCatalogId === practicalCatalogId && l.visualId === visualId)
  );
  safeWriteLinks(next);
  markSeeded();
  await syncVisualIdsIntoSavedPracticalRecord(practicalCatalogId, next);
  return next;
}

function normalizeUrlKey(url?: string): string {
  if (!url) return '';
  return url.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/+$/, '');
}

function normalizeTextKey(text?: string): string {
  return (text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export async function findDuplicateVisual(input: {
  sourceUrl?: string;
  fullUrl?: string;
  title?: string;
  sourceName?: string;
  fileSize?: number;
  mimeType?: string;
}): Promise<VisualMediaItem | null> {
  const existing = await getAllVisuals();
  const targetUrls = new Set(
    [normalizeUrlKey(input.sourceUrl), normalizeUrlKey(input.fullUrl)].filter(Boolean)
  );
  const targetTitle = normalizeTextKey(input.title);
  const targetSource = normalizeTextKey(input.sourceName);

  for (const item of existing) {
    const itemUrls = [
      normalizeUrlKey(item.sourceUrl),
      normalizeUrlKey(item.remoteUrl),
      normalizeUrlKey(item.assetUrl)
    ].filter(Boolean);
    if (itemUrls.some((u) => targetUrls.has(u))) {
      return item;
    }

    if (
      input.fileSize &&
      input.fileSize > 0 &&
      item.fileSize === input.fileSize &&
      item.mimeType === input.mimeType &&
      targetTitle &&
      normalizeTextKey(item.title) === targetTitle
    ) {
      return item;
    }

    if (
      targetTitle &&
      targetTitle.length >= 6 &&
      normalizeTextKey(item.title) === targetTitle &&
      targetSource &&
      normalizeTextKey(item.sourceName) === targetSource
    ) {
      return item;
    }
  }

  return null;
}

export async function importOpenAccessCandidateForPractical(opts: {
  candidate: OpenAccessCandidate;
  practicalCatalogIds: string[];
  practicalCategory?: PracticalVisualCategory;
  caption?: string;
}): Promise<{ item: VisualMediaItem; deduplicated: boolean; links: PracticalVisualLink[] }> {
  const { candidate } = opts;
  const existing = await findDuplicateVisual({
    sourceUrl: candidate.sourceUrl,
    fullUrl: candidate.fullUrl,
    title: candidate.title,
    sourceName: candidate.repository
  });

  if (existing) {
    const links = await attachVisualToPracticals({
      visualItem: existing,
      practicalCatalogIds: opts.practicalCatalogIds,
      practicalCategory: opts.practicalCategory,
      practicalCaption: opts.caption || candidate.description
    });
    return { item: existing, deduplicated: true, links };
  }

  const imported = await importOpenAccessImage({
    ...candidate,
    suggestedCategory: opts.practicalCategory
      ? mapPracticalCategoryToVisualCategory(opts.practicalCategory)
      : candidate.suggestedCategory
  });

  // Strict QC policy: external open-access imports NEVER auto-verify source or relevance
  const links = await attachVisualToPracticals({
    visualItem: imported,
    practicalCatalogIds: opts.practicalCatalogIds,
    practicalCategory: opts.practicalCategory,
    practicalCaption: opts.caption || imported.caption,
    initialQcOverride: {
      relevanceState: 'needs_review',
      sourceVerified: false,
      labelsAccuracyState: 'unlabeled_or_unverified',
      licenseVerified: candidate.isPermissiveLicense,
      attributionComplete: Boolean(candidate.attribution?.trim() && candidate.creator?.trim())
    }
  });

  return { item: imported, deduplicated: false, links };
}

export async function uploadLocalImageForPractical(opts: {
  file: File;
  title: string;
  caption: string;
  sourceName: string;
  creator: string;
  license: string;
  attribution: string;
  practicalCategory: PracticalVisualCategory;
  practicalCatalogIds: string[];
  tags: string[];
  textbookPageRef?: TextbookPageReference;
  qualityFlag?: ImageQualityFlag;
}): Promise<{ item: VisualMediaItem; deduplicated: boolean; links: PracticalVisualLink[] }> {
  const existing = await findDuplicateVisual({
    title: opts.title,
    sourceName: opts.sourceName,
    fileSize: opts.file.size,
    mimeType: opts.file.type
  });

  if (existing) {
    const links = await attachVisualToPracticals({
      visualItem: existing,
      practicalCatalogIds: opts.practicalCatalogIds,
      practicalCategory: opts.practicalCategory,
      practicalCaption: opts.caption,
      textbookPageRef: opts.textbookPageRef
    });
    return { item: existing, deduplicated: true, links };
  }

  const saved = await saveUploadedImage({
    file: opts.file,
    title: opts.title,
    caption: opts.caption,
    sourceName: opts.sourceName || 'User Uploaded Laboratory Image',
    creator: opts.creator,
    license: opts.license,
    attribution: opts.attribution,
    tags: opts.tags,
    category: mapPracticalCategoryToVisualCategory(opts.practicalCategory),
    departments: ['general_pharmacy'],
    academicSummary: opts.caption
  });

  const links = await attachVisualToPracticals({
    visualItem: saved,
    practicalCatalogIds: opts.practicalCatalogIds,
    practicalCategory: opts.practicalCategory,
    practicalCaption: opts.caption,
    textbookPageRef: opts.textbookPageRef,
    initialQcOverride: {
      relevanceState: 'needs_review',
      sourceVerified: Boolean(opts.textbookPageRef),
      labelsAccuracyState: 'unlabeled_or_unverified',
      licenseVerified:
        Boolean(opts.license.trim()) &&
        !/unspecified|unknown|check/i.test(opts.license.trim()),
      attributionComplete: Boolean(opts.attribution.trim()),
      qualityFlag: opts.qualityFlag || 'ok'
    }
  });

  return { item: saved, deduplicated: false, links };
}

export interface PdfVisualEvidenceHit {
  book: UploadedBookRecord;
  match: BookSearchResult;
  suggestedPageRef: TextbookPageReference;
}

export async function searchPdfKnowledgeVisualEvidence(
  query: string,
  limit = 10
): Promise<{
  totalBooksInLibrary: number;
  hits: PdfVisualEvidenceHit[];
  booksWithPageImages: Array<{ book: UploadedBookRecord; pageCount: number }>;
}> {
  const [books, searchHits] = await Promise.all([
    getAllBooks().catch(() => [] as UploadedBookRecord[]),
    query.trim().length >= 2
      ? searchAllBooks(query.trim(), limit).catch(() => [] as BookSearchResult[])
      : Promise.resolve([] as BookSearchResult[])
  ]);

  const bookMap = new Map(books.map((b) => [b.id, b]));
  const hits: PdfVisualEvidenceHit[] = searchHits
    .map((m) => {
      const book = bookMap.get(m.bookId);
      if (!book) return null;
      return {
        book,
        match: m,
        suggestedPageRef: {
          bookId: book.id,
          bookTitle: book.title,
          pageNumber: m.pageNumber,
          figureLabel: m.chapterHeading || `Page ${m.pageNumber}`,
          sourceTier: 'user_uploaded_pdf' as const
        }
      };
    })
    .filter((h): h is PdfVisualEvidenceHit => Boolean(h));

  const booksWithPageImages = books.map((b) => ({
    book: b,
    pageCount: b.totalPages || 0
  }));

  return {
    totalBooksInLibrary: books.length,
    hits,
    booksWithPageImages
  };
}

export async function getSampleBookPagesForVisualRef(bookId: string) {
  return getBookPages(bookId).catch(() => []);
}

/**
 * Returns ONLY verified interactive annotations matching the exact image:
 * - Built-in vector plates (author-calibrated coordinates)
 * - Explicit user-placed pins on this exact image (`item.userAnnotations`)
 * - Explicitly bound `academicSubjectId` where QC labels are verified accurate
 * Never overlays fuzzy keyword-matched coordinates onto arbitrary uploaded/OA photos.
 */
export function getVerifiedAnnotationsForPracticalVisual(
  item: VisualMediaItem,
  link?: PracticalVisualLink
): InteractiveAnnotation[] {
  if (item.sourceType === 'built-in') {
    return resolveAcademicContextForVisual(item).annotations;
  }
  if (item.userAnnotations && item.userAnnotations.length > 0) {
    return item.userAnnotations;
  }
  if (
    item.academicSubjectId &&
    link?.qcAssessment.labelsAccuracyState === 'verified_accurate'
  ) {
    return resolveAcademicContextForVisual(item).annotations;
  }
  return [];
}
