import { PRACTICAL_CATALOG_ENTRIES } from '../../coverage-analyzer/practicalCatalog';
import { getAllVisuals } from '../../visual-library/visualDb';
import { getAllPracticalVisualLinksWithItemQc } from './practicalVisualDb';
import { getPracticalVisualRequirement } from './practicalVisualRequirements';
import {
  ALL_VISUAL_QC_STATUSES,
  PRACTICAL_VISUAL_CATEGORIES,
  PracticalVisualCategory,
  PracticalVisualGapItem,
  PracticalVisualGapKind,
  PracticalVisualGapReport,
  VisualQcStatus
} from './practicalVisualTypes';

export async function runPracticalVisualGapAnalysis(): Promise<PracticalVisualGapReport> {
  const [visuals, links] = await Promise.all([
    getAllVisuals().catch(() => []),
    getAllPracticalVisualLinksWithItemQc().catch(() => [])
  ]);

  const visualMap = new Map(visuals.map((v) => [v.id, v]));
  const linksByPractical = new Map<string, typeof links>();
  for (const link of links) {
    const arr = linksByPractical.get(link.practicalCatalogId) || [];
    arr.push(link);
    linksByPractical.set(link.practicalCatalogId, arr);
  }

  const qcCounts: Record<VisualQcStatus, number> = {
    'Verified Relevant': 0,
    'Source Verified': 0,
    'Needs Review': 0,
    'Incorrect or Unrelated': 0,
    'Low Quality': 0,
    'Missing Attribution': 0,
    'Missing License Information': 0
  };
  for (const link of links) {
    for (const status of link.computedQcStatuses) {
      qcCounts[status] = (qcCounts[status] || 0) + 1;
    }
  }

  const categoryCounts: Record<PracticalVisualCategory, number> = {
    Apparatus: 0,
    Instrument: 0,
    Specimen: 0,
    Microscope: 0,
    'Experimental setup': 0,
    'Pharmaceutical formulation': 0,
    'Manufacturing equipment': 0,
    Anatomy: 0,
    Chemistry: 0,
    Pharmacognosy: 0,
    Microbiology: 0
  };
  for (const link of links) {
    if (PRACTICAL_VISUAL_CATEGORIES.includes(link.practicalCategory)) {
      categoryCounts[link.practicalCategory] += 1;
    }
  }

  const gapKindCounts: Record<PracticalVisualGapKind, number> = {
    no_relevant_visuals: 0,
    inadequate_visuals: 0,
    low_quality_images: 0,
    missing_apparatus_visual: 0,
    missing_setup_visual: 0,
    missing_specimen_visual: 0,
    missing_instrument_identification: 0,
    broken_visual_reference: 0,
    qc_attention_needed: 0
  };

  let optionalNonVisualPracticals = 0;
  let practicalsWithVerifiedVisuals = 0;
  let practicalsWithNoRelevantVisuals = 0;
  let practicalsWithInadequateVisuals = 0;
  let practicalsWithBrokenRefs = 0;

  const allEntriesStatus: PracticalVisualGapItem[] = [];

  for (const entry of PRACTICAL_CATALOG_ENTRIES) {
    const req = getPracticalVisualRequirement(entry);
    const pLinks = linksByPractical.get(entry.id) || [];
    const activeLinks = pLinks.filter(
      (l) =>
        visualMap.has(l.visualId) &&
        !l.computedQcStatuses.includes('Incorrect or Unrelated')
    );
    const verifiedLinks = activeLinks.filter((l) =>
      l.computedQcStatuses.includes('Verified Relevant')
    );
    const brokenCatalogIds = entry.linkedVisualIds.filter((vid) => !visualMap.has(vid));
    const brokenLinkIds = pLinks
      .filter((l) => !visualMap.has(l.visualId))
      .map((l) => l.visualId);
    const brokenVisualIds = Array.from(new Set([...brokenCatalogIds, ...brokenLinkIds]));

    const gapKinds: PracticalVisualGapKind[] = [];

    if (brokenVisualIds.length > 0) {
      gapKinds.push('broken_visual_reference');
      practicalsWithBrokenRefs += 1;
    }

    const lowQualityLinks = pLinks.filter((l) =>
      l.computedQcStatuses.includes('Low Quality')
    );
    if (lowQualityLinks.length > 0) {
      gapKinds.push('low_quality_images');
    }

    const qcAttentionLinks = pLinks.filter(
      (l) =>
        l.computedQcStatuses.includes('Needs Review') ||
        l.computedQcStatuses.includes('Incorrect or Unrelated') ||
        l.computedQcStatuses.includes('Missing Attribution') ||
        l.computedQcStatuses.includes('Missing License Information')
    );
    if (qcAttentionLinks.length > 0) {
      gapKinds.push('qc_attention_needed');
    }

    const coveredRoles = new Set(activeLinks.flatMap((l) => l.roles));
    const coveredCats = new Set(activeLinks.map((l) => l.practicalCategory));
    const missingNeeds = req.needs.filter(
      (need) => !coveredRoles.has(need.role) && !coveredCats.has(need.category)
    );

    if (req.visualRequirementTier === 'optional_conceptual') {
      optionalNonVisualPracticals += 1;
      if (verifiedLinks.length > 0) practicalsWithVerifiedVisuals += 1;
    } else {
      if (activeLinks.length === 0) {
        gapKinds.push('no_relevant_visuals');
        practicalsWithNoRelevantVisuals += 1;
      } else if (missingNeeds.length > 0) {
        gapKinds.push('inadequate_visuals');
        practicalsWithInadequateVisuals += 1;
      }

      if (verifiedLinks.length > 0) {
        practicalsWithVerifiedVisuals += 1;
      }

      for (const need of missingNeeds) {
        if (need.role === 'apparatus' || need.role === 'manufacturing') {
          if (!gapKinds.includes('missing_apparatus_visual')) {
            gapKinds.push('missing_apparatus_visual');
          }
        }
        if (need.role === 'setup' || need.role === 'procedure') {
          if (!gapKinds.includes('missing_setup_visual')) {
            gapKinds.push('missing_setup_visual');
          }
        }
        if (need.role === 'specimen' || need.role === 'histology') {
          if (!gapKinds.includes('missing_specimen_visual')) {
            gapKinds.push('missing_specimen_visual');
          }
        }
        if (
          need.role === 'instrument' ||
          need.role === 'qc_instrument' ||
          need.role === 'microscope'
        ) {
          if (!gapKinds.includes('missing_instrument_identification')) {
            gapKinds.push('missing_instrument_identification');
          }
        }
      }
    }

    for (const gk of gapKinds) {
      gapKindCounts[gk] = (gapKindCounts[gk] || 0) + 1;
    }

    const isVerifiedSyllabus =
      entry.syllabusAuthorityStatus === 'official_sem1_syllabus' ||
      entry.syllabusAuthorityStatus === 'user_imported_syllabus';

    let priorityRank: 1 | 2 | 3 | 4 = 4;
    let priorityLabel = 'Lower-priority framework / optional visual refinement';

    if (
      isVerifiedSyllabus &&
      (gapKinds.includes('no_relevant_visuals') ||
        gapKinds.includes('broken_visual_reference') ||
        pLinks.some((l) => l.computedQcStatuses.includes('Incorrect or Unrelated')))
    ) {
      priorityRank = 1;
      priorityLabel = 'Critical · Verified Syllabus Core Visual Missing or Broken';
    } else if (
      isVerifiedSyllabus &&
      (gapKinds.includes('missing_specimen_visual') ||
        gapKinds.includes('missing_setup_visual') ||
        gapKinds.includes('missing_instrument_identification') ||
        gapKinds.includes('missing_apparatus_visual') ||
        gapKinds.includes('low_quality_images') ||
        qcAttentionLinks.length > 0)
    ) {
      priorityRank = 2;
      priorityLabel = 'High · Verified Practical Visual / QC Enrichment Needed';
    } else if (
      entry.existingExperimentId &&
      (gapKinds.includes('no_relevant_visuals') || gapKinds.includes('inadequate_visuals'))
    ) {
      priorityRank = 3;
      priorityLabel = 'Medium · Active Simulation Lacks Authentic Setup Visuals';
    }

    const summaryParts: string[] = [];
    if (brokenVisualIds.length > 0) {
      summaryParts.push(`Broken catalog IDs: ${brokenVisualIds.join(', ')}`);
    }
    if (gapKinds.includes('no_relevant_visuals')) {
      summaryParts.push('No valid practical visuals attached yet.');
    } else if (missingNeeds.length > 0) {
      summaryParts.push(`Missing: ${missingNeeds.map((n) => n.label).join(', ')}.`);
    }
    if (qcAttentionLinks.length > 0) {
      summaryParts.push(`${qcAttentionLinks.length} visual(s) flagged for QC review or attribution/license check.`);
    }
    if (summaryParts.length === 0) {
      summaryParts.push(
        req.visualRequirementTier === 'optional_conceptual'
          ? 'Non-visual practical (visuals optional).'
          : 'Core visual requirements satisfied.'
      );
    }

    const recommendedNextStep =
      brokenVisualIds.length > 0
        ? 'Audit catalog link & confirm replacement visual relevance.'
        : missingNeeds[0]
        ? `Import or link textbook / open-access "${missingNeeds[0].label}".`
        : qcAttentionLinks.length > 0
        ? 'Review source, attribution, license, and relevance in Setup Visual Workspace.'
        : 'Visual coverage aligned with practical learning needs.';

    allEntriesStatus.push({
      practicalCatalogId: entry.id,
      experimentId: entry.existingExperimentId || entry.id,
      semesterId: entry.semesterId,
      semesterLabel: entry.semesterLabel,
      semesterNumber: entry.semesterNumber,
      subjectCode: entry.subjectCode,
      subjectTitle: entry.subjectTitle,
      title: entry.syllabusExperimentTitle,
      syllabusVerified: isVerifiedSyllabus,
      priorityRank,
      priorityLabel,
      gapKinds,
      missingNeeds,
      brokenVisualIds,
      linkedVisualCount: activeLinks.length,
      verifiedVisualCount: verifiedLinks.length,
      qcIssuesCount: qcAttentionLinks.length + lowQualityLinks.length,
      summary: summaryParts.join(' '),
      recommendedNextStep
    });
  }

  const priorityQueue = allEntriesStatus
    .filter((item) => item.gapKinds.length > 0)
    .sort(
      (a, b) =>
        a.priorityRank - b.priorityRank ||
        a.semesterNumber - b.semesterNumber ||
        a.subjectCode.localeCompare(b.subjectCode)
    );

  const uniqueVisualIds = new Set(links.map((l) => l.visualId));

  // Ensure all 7 QC keys present
  for (const s of ALL_VISUAL_QC_STATUSES) {
    if (!(s in qcCounts)) qcCounts[s] = 0;
  }

  return {
    generatedAt: Date.now(),
    totals: {
      totalPracticals: PRACTICAL_CATALOG_ENTRIES.length,
      visualRequiredPracticals:
        PRACTICAL_CATALOG_ENTRIES.length - optionalNonVisualPracticals,
      optionalNonVisualPracticals,
      practicalsWithVerifiedVisuals,
      practicalsWithNoRelevantVisuals,
      practicalsWithInadequateVisuals,
      practicalsWithBrokenRefs,
      totalUniqueLinkedVisuals: uniqueVisualIds.size,
      totalPracticalLinks: links.length,
      qcCounts,
      gapKindCounts
    },
    categoryCounts,
    priorityQueue,
    allEntriesStatus
  };
}
