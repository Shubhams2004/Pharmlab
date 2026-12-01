import { getAll3DAssets } from '../assets-3d/asset3dDb';
import { getAllSavedRuns } from '../interactive-experiments/experimentDb';
import { getAllReferences } from '../reference-center/referenceDb';
import { getAllSyllabi } from '../study-mode/studyDb';
import { OFFICIAL_BPHARM_SEM1_SYLLABUS_ID } from '../study-mode/syllabusBridge';
import { getAllVisuals } from '../visual-library/visualDb';
import {
  LEGACY_DUPLICATE_ENTRIES,
  PRACTICAL_CATALOG_ENTRIES,
  PRACTICAL_PRIORITY_TIERS,
  PRACTICAL_SUBJECT_SLOTS
} from './practicalCatalog';
import {
  getAllPracticalRecords,
  getAllStudentNotebooks,
  resolvePracticalAuditLookupKey
} from '../practical-studio/practicalDb';
import { computePracticalQualityReport } from '../practical-studio/practicalReconstructionEngine';
import { getAllSimulationProgressSync } from '../practical-studio/simulation/practicalSimulationDb';
import { getSimulationsForCatalogEntry } from '../practical-studio/simulation/practicalSimulationCatalog';
import { getAllPracticalVisualLinksWithItemQc } from '../practical-studio/visual/practicalVisualDb';
import { PracticalVisualLink } from '../practical-studio/visual/practicalVisualTypes';
import {
  PracticalAuditLinkSummary,
  StandardizedPracticalRecord,
  StudentPracticalNotebook
} from '../practical-studio/types';
import {
  PracticalAuditItem,
  PracticalAuditReport,
  PracticalAuditStatus,
  PracticalCatalogEntry,
  PracticalCategory,
  PracticalPriorityQueueItem,
  PracticalPriorityTier,
  PracticalSemesterId,
  PracticalSemesterSummary,
  PracticalSubjectSummary
} from './practicalTypes';

const ALL_CATEGORIES: PracticalCategory[] = [
  'Wet-Lab Compounding / Preparation',
  'Analytical / Volumetric / Titration',
  'Instrumental Analysis',
  'Pharmacognosy / Microscopy / Herbarium',
  'Anatomy / Physiology / Clinical Measurement',
  'Pharmacology / Bioassay / Virtual Simulation',
  'Microbiology / Aseptic / Sterilization',
  'Pharmaceutics / Formulation & Evaluation',
  'Pharmaceutical Chemistry Synthesis / Limit Tests',
  'Communication / Case Study / Pharmacy Practice',
  'Computing / Python / Pharmacokinetic Modeling'
];

const ALL_STATUSES: PracticalAuditStatus[] = [
  'Syllabus Aligned',
  'Syllabus Alignment Needs Verification',
  'Missing Experiment',
  'Content Incomplete',
  'Content Adequate',
  'Duplicate Experiment',
  'Outdated Content',
  'Missing References',
  'Missing Visual Resources',
  'Missing Simulation',
  'Requires Academic Review'
];

function safeReadLocalProgressFlags(): {
  hasBp108pReflections: boolean;
  hasPharmacognosyState: boolean;
} {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { hasBp108pReflections: false, hasPharmacognosyState: false };
  }
  try {
    const bp108pRaw = window.localStorage.getItem('pharmlab_bp108p_reflections');
    let hasBp108pReflections = false;
    if (bp108pRaw) {
      const parsed = JSON.parse(bp108pRaw);
      hasBp108pReflections = Array.isArray(parsed) && parsed.length > 0;
    }

    let hasPharmacognosyState = false;
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith('pharmacognosy:')) {
        hasPharmacognosyState = true;
        break;
      }
    }
    return { hasBp108pReflections, hasPharmacognosyState };
  } catch {
    return { hasBp108pReflections: false, hasPharmacognosyState: false };
  }
}

function evaluateCatalogEntry(
  entry: PracticalCatalogEntry,
  importedSubjectCodes: Set<string>,
  visualIdsSet: Set<string>,
  asset3dIdsSet: Set<string>,
  referenceCount: number,
  simRunCounts: Record<string, number>,
  localFlags: { hasBp108pReflections: boolean; hasPharmacognosyState: boolean },
  p52Record?: StandardizedPracticalRecord | null,
  p52Notebook?: StudentPracticalNotebook | null,
  p52Summary?: PracticalAuditLinkSummary | null,
  p53VisualLinks: PracticalVisualLink[] = []
): PracticalAuditItem {
  // Dynamic check if user has imported a syllabus covering this higher-semester subject
  const normalizedCode = entry.subjectCode.toUpperCase();
  const isUserImportedMatch =
    entry.syllabusAuthorityStatus === 'needs_official_syllabus_import' &&
    importedSubjectCodes.has(normalizedCode);

  const authorityStatus = isUserImportedMatch
    ? 'user_imported_syllabus'
    : entry.syllabusAuthorityStatus;

  const verificationScope =
    authorityStatus === 'needs_official_syllabus_import'
      ? 'unverified_framework_slot'
      : 'verified_official_syllabus';

  const activeP53VisualIds = new Set(
    p53VisualLinks
      .filter(
        (l) =>
          visualIdsSet.has(l.visualId) &&
          !l.computedQcStatuses.includes('Incorrect or Unrelated')
      )
      .map((l) => l.visualId)
  );
  for (const vid of entry.linkedVisualIds) {
    if (visualIdsSet.has(vid)) activeP53VisualIds.add(vid);
  }
  const liveVisualCount = activeP53VisualIds.size;
  const live3dAssetCount =
    (p52Record ? p52Record.asset3dIds : entry.linkedAsset3dIds).filter((id) =>
      asset3dIdsSet.has(id)
    ).length;
  const liveReferenceCount =
    (p52Record
      ? p52Record.textbooks.length +
        p52Record.uploadedPdfLinks.length +
        p52Record.pharmacopoeialRefs.length
      : entry.referenceStrings.length) +
    (referenceCount > 0 && entry.subjectCode.startsWith('BP1') ? 1 : 0);
  const linkedP54Sims = getSimulationsForCatalogEntry(entry.id);
  const p54ProgressMap = getAllSimulationProgressSync();
  const p54AttemptSum = linkedP54Sims.reduce(
    (sum, s) => sum + (p54ProgressMap[s.id]?.attempts || 0),
    0
  );
  const liveSimRunCount =
    (entry.linkedInteractiveSimId ? simRunCounts[entry.linkedInteractiveSimId] || 0 : 0) +
    p54AttemptSum;
  const hasSimEngineCoverage = entry.structural.hasSimulation || linkedP54Sims.length > 0;

  const nbV2 = p52Notebook as unknown as Record<string, unknown> | null;
  const hasNotebookActivity = Boolean(
    p52Notebook &&
      (p52Notebook.observationRows.length > 0 ||
        p52Notebook.studentNotes.trim().length > 0 ||
        p52Notebook.studentResultText.trim().length > 0 ||
        p52Notebook.completedSteps.length > 0 ||
        p52Notebook.completionStatus !== 'not_started' ||
        (Array.isArray(nbV2?.modifiedSections) && nbV2.modifiedSections.length > 0))
  );

  const hasLocalStudentProgress =
    liveSimRunCount > 0 ||
    hasNotebookActivity ||
    (entry.subjectCode === 'BP108P' && localFlags.hasBp108pReflections) ||
    (entry.subjectCode === 'BP110P' && localFlags.hasPharmacognosyState);

  const missingComponents: string[] = [];
  const academicReviewReasons: string[] = [];

  const hasP52Content = Boolean(p52Record && p52Summary);
  const isImplemented = Boolean(entry.existingExperimentId) || hasP52Content;

  if (!isImplemented) {
    missingComponents.push('Interactive or structured experiment workspace');
  } else if (hasP52Content && p52Summary) {
    missingComponents.push(...p52Summary.completeness.missingLabels);
  } else {
    if (!entry.structural.hasAimAndObjectives) missingComponents.push('Aim & Objectives');
    if (!entry.structural.hasApparatusOrMaterials) missingComponents.push('Apparatus / Materials');
    if (!entry.structural.hasStepwiseProcedure) missingComponents.push('Stepwise Procedure');
    if (entry.applicability.requiresObservationTable && !entry.structural.hasObservationTable) {
      missingComponents.push('Structured Observation Table');
    }
    if (entry.applicability.requiresCalculations && !entry.structural.hasCalculationsOrFormulas) {
      missingComponents.push('Calculations / Formula Sheet');
    }
    if (!entry.structural.hasResultInterpretation) missingComponents.push('Result Interpretation');
    if (entry.applicability.requiresVivaAssessment && !entry.structural.hasVivaOrAssessment) {
      missingComponents.push('Viva Voce / Self-Assessment');
    }
    if (!entry.structural.hasReferences && liveReferenceCount === 0) {
      missingComponents.push('Pharmacopoeial / Textbook References');
    }
    if (
      entry.applicability.requiresVisualResources &&
      !entry.structural.hasVisualResources &&
      liveVisualCount === 0
    ) {
      missingComponents.push('Scientific Visuals / Apparatus Diagrams');
    }
    if (
      entry.applicability.requires3dApparatus &&
      !entry.structural.has3dApparatus &&
      live3dAssetCount === 0
    ) {
      missingComponents.push('3D Apparatus Integration');
    } else if (
      entry.applicability.requires3dApparatus &&
      !entry.structural.has3dApparatus &&
      live3dAssetCount > 0
    ) {
      missingComponents.push('Embedded <Experiment3DPanel> inside practical tab (3D assets exist in library)');
    }
    if (!entry.structural.hasNotebookPersistence && !hasNotebookActivity) {
      missingComponents.push('Persistent Lab Notebook / Run History');
    }
    if (entry.applicability.requiresSimulation && !hasSimEngineCoverage) {
      missingComponents.push(
        entry.applicability.simulationRecommendedNote || 'Interactive Simulation Enhancement'
      );
    }
  }

  // Weighted structural completeness score (only over applicable items)
  let contentCompletenessPct = 0;
  if (hasP52Content && p52Summary) {
    contentCompletenessPct = p52Summary.completeness.overallScorePct;
  } else if (isImplemented) {
    const checks: Array<{ weight: number; passed: boolean }> = [
      { weight: 12, passed: isImplemented && entry.structural.hasAimAndObjectives },
      { weight: 10, passed: isImplemented && entry.structural.hasApparatusOrMaterials },
      { weight: 18, passed: isImplemented && entry.structural.hasStepwiseProcedure },
      { weight: 12, passed: isImplemented && entry.structural.hasResultInterpretation },
      { weight: 10, passed: isImplemented && entry.structural.hasReferences }
    ];

    if (entry.applicability.requiresObservationTable) {
      checks.push({ weight: 12, passed: isImplemented && entry.structural.hasObservationTable });
    }
    if (entry.applicability.requiresCalculations) {
      checks.push({ weight: 12, passed: isImplemented && entry.structural.hasCalculationsOrFormulas });
    }
    if (entry.applicability.requiresVivaAssessment) {
      checks.push({ weight: 10, passed: isImplemented && entry.structural.hasVivaOrAssessment });
    }
    if (entry.applicability.requiresVisualResources) {
      checks.push({
        weight: 8,
        passed: isImplemented && (entry.structural.hasVisualResources || liveVisualCount > 0)
      });
    }
    if (entry.applicability.requires3dApparatus) {
      checks.push({ weight: 8, passed: isImplemented && entry.structural.has3dApparatus });
    }
    if (entry.applicability.requiresSimulation) {
      checks.push({ weight: 10, passed: isImplemented && hasSimEngineCoverage });
    }

    const totalWeight = checks.reduce((acc, c) => acc + c.weight, 0);
    const earnedWeight = checks.reduce((acc, c) => acc + (c.passed ? c.weight : 0), 0);
    contentCompletenessPct = Math.round((earnedWeight / Math.max(1, totalWeight)) * 100);
  }

  // Multi-status evaluation across all 11 official P5.1 statuses
  const statuses: PracticalAuditStatus[] = [];

  if (verificationScope === 'verified_official_syllabus') {
    statuses.push('Syllabus Aligned');
  } else {
    statuses.push('Syllabus Alignment Needs Verification');
    academicReviewReasons.push(
      entry.syllabusVerificationNote ||
        `Official syllabus for ${entry.semesterLabel} (${entry.subjectCode}) has not been imported yet.`
    );
  }

  if (!isImplemented) {
    statuses.push('Missing Experiment');
  } else if (contentCompletenessPct >= 80) {
    statuses.push('Content Adequate');
  } else {
    statuses.push('Content Incomplete');
  }

  const hasCatalogMismatch = entry.discrepancies.some((d) =>
    /mismatch|conflict|instead of|misnumbers|omitted from/i.test(d)
  );

  if (hasCatalogMismatch) {
    statuses.push('Duplicate Experiment');
    if (!statuses.includes('Requires Academic Review')) {
      statuses.push('Requires Academic Review');
    }
    academicReviewReasons.push(
      ...entry.discrepancies.filter((d) =>
        /mismatch|conflict|instead of|misnumbers|omitted from/i.test(d)
      )
    );
  }

  if (isImplemented && liveReferenceCount === 0) {
    statuses.push('Missing References');
  }

  if (
    isImplemented &&
    !hasP52Content &&
    ((entry.applicability.requiresVisualResources &&
      !entry.structural.hasVisualResources &&
      liveVisualCount === 0) ||
      (entry.applicability.requires3dApparatus && !entry.structural.has3dApparatus))
  ) {
    statuses.push('Missing Visual Resources');
  }

  if (isImplemented && entry.applicability.requiresSimulation && !hasSimEngineCoverage) {
    statuses.push('Missing Simulation');
  }

  if (
    (verificationScope === 'unverified_framework_slot' && isImplemented) ||
    (hasP52Content && p52Record?.workflowStage !== 'ready_for_learning')
  ) {
    if (!statuses.includes('Requires Academic Review')) {
      statuses.push('Requires Academic Review');
    }
    if (hasP52Content && p52Record?.workflowStage !== 'ready_for_learning') {
      academicReviewReasons.push(
        `P5.2 reconstruction is in "${p52Record?.workflowStage.replace(/_/g, ' ')}" stage awaiting academic review.`
      );
    }
  }

  // Choose most informative primary status badge for matrix display
  let primaryStatus: PracticalAuditStatus = statuses[0];
  if (!isImplemented && verificationScope === 'verified_official_syllabus') {
    primaryStatus = 'Missing Experiment';
  } else if (!isImplemented) {
    primaryStatus = 'Syllabus Alignment Needs Verification';
  } else if (verificationScope === 'unverified_framework_slot') {
    primaryStatus = 'Syllabus Alignment Needs Verification';
  } else if (statuses.includes('Content Incomplete')) {
    primaryStatus = 'Content Incomplete';
  } else if (statuses.includes('Requires Academic Review') && !hasP52Content) {
    primaryStatus = 'Requires Academic Review';
  } else if (statuses.includes('Content Adequate')) {
    primaryStatus = 'Content Adequate';
  }

  return {
    ...entry,
    structural: {
      ...entry.structural,
      hasSimulation: hasSimEngineCoverage
    },
    existingExperimentTitle:
      entry.existingExperimentTitle ||
      (p52Record ? `${p52Record.title} (P5.2 Reconstructed)` : null),
    syllabusAuthorityStatus: authorityStatus,
    verificationScope,
    primaryStatus,
    statuses,
    contentCompletenessPct,
    missingComponents,
    liveVisualCount,
    live3dAssetCount,
    liveReferenceCount,
    liveSimRunCount,
    hasLocalStudentProgress,
    academicReviewReasons,
    p52Reconstructed: hasP52Content,
    p52WorkflowStage: p52Record?.workflowStage,
    p52PdfEvidenceCount: p52Record?.uploadedPdfLinks.length || 0
  };
}

function buildPriorityQueue(items: PracticalAuditItem[]): PracticalPriorityQueueItem[] {
  const queue: PracticalPriorityQueueItem[] = [];

  const addItem = (
    tier: PracticalPriorityTier,
    item: PracticalAuditItem,
    reason: string,
    recommendedAction: string
  ) => {
    queue.push({
      id: `pq_t${tier}_${item.id}`,
      priorityTier: tier,
      priorityLabel: PRACTICAL_PRIORITY_TIERS[tier].title,
      semesterId: item.semesterId,
      semesterLabel: item.semesterLabel,
      subjectCode: item.subjectCode,
      subjectTitle: item.subjectTitle,
      experimentId: item.existingExperimentId || item.id,
      experimentTitle: item.syllabusExperimentTitle,
      statuses: item.statuses,
      reason,
      recommendedAction,
      actionRoute: item.actionRoute
    });
  };

  for (const item of items) {
    // Tier 1: Missing official syllabus practicals (Sem I-II verified)
    if (
      item.verificationScope === 'verified_official_syllabus' &&
      item.statuses.includes('Missing Experiment')
    ) {
      addItem(
        1,
        item,
        'Official syllabus experiment has no corresponding lab implementation.',
        'Create structured practical bench entry under verified syllabus module.'
      );
      continue;
    }

    // Tier 3: Syllabus Alignment Needs Verification / Conflict
    if (
      item.statuses.includes('Requires Academic Review') &&
      item.existingExperimentId &&
      (item.verificationScope === 'unverified_framework_slot' ||
        item.discrepancies.some((d) => /conflict|instead of|misnumbers/i.test(d)))
    ) {
      addItem(
        3,
        item,
        item.academicReviewReasons[0] || item.discrepancies[0] || 'Requires syllabus mapping verification.',
        'Reconcile course code / step IDs against official PCI syllabus in P5.2.'
      );
    }

    // Tier 2: Present with incomplete content
    if (item.existingExperimentId && item.statuses.includes('Content Incomplete')) {
      addItem(
        2,
        item,
        `Missing: ${item.missingComponents.slice(0, 3).join(', ')}.`,
        'Add missing structured procedure, observation table, viva bank, or lab persistence.'
      );
    }

    // Tier 5: Missing references
    if (item.existingExperimentId && item.statuses.includes('Missing References')) {
      addItem(
        5,
        item,
        'No pharmacopoeial or textbook reference strings attached.',
        'Link IP/BP/USP monograph and textbook references.'
      );
    }

    // Tier 6: Missing required visual or 3D apparatus
    if (item.existingExperimentId && item.statuses.includes('Missing Visual Resources')) {
      addItem(
        6,
        item,
        !item.structural.has3dApparatus && item.applicability.requires3dApparatus
          ? '3D apparatus integration (<Experiment3DPanel>) not yet embedded in this practical lab.'
          : 'Dedicated diagram / apparatus visual plate not yet linked to this practical.',
        'Embed existing 3D Asset Library glassware/instruments or link visual plate.'
      );
    }

    // Tier 7: Suitable for interactive simulation enhancement
    if (item.existingExperimentId && item.statuses.includes('Missing Simulation')) {
      addItem(
        7,
        item,
        item.applicability.simulationRecommendedNote ||
          'Quantitative titration/kinetics practical suitable for interactive parameter simulation.',
        'Link or extend P3.7 Interactive Simulation Engine.'
      );
    }

    // Tier 8: Future Semester Framework Placeholders (Sem III-VIII unimported missing)
    if (
      item.verificationScope === 'unverified_framework_slot' &&
      !item.existingExperimentId
    ) {
      addItem(
        8,
        item,
        item.syllabusVerificationNote || `Unimported ${item.semesterLabel} official syllabus placeholder.`,
        `Import official ${item.semesterLabel} syllabus PDF/JSON before constructing practicals.`
      );
    }
  }

  // Tier 4: Duplicate / conflicting legacy modules and P3.4 catalog drifts
  for (const dup of LEGACY_DUPLICATE_ENTRIES) {
    queue.push({
      id: `pq_t4_${dup.id}`,
      priorityTier: 4,
      priorityLabel: PRACTICAL_PRIORITY_TIERS[4].title,
      semesterId: 'sem_1',
      semesterLabel: 'Semester I',
      subjectCode: dup.activeCourseCode,
      subjectTitle: dup.reportedTitle,
      experimentId: dup.id,
      experimentTitle: dup.filePath,
      statuses: [
        dup.issueType === 'Duplicate Experiment'
          ? 'Duplicate Experiment'
          : dup.issueType === 'Outdated Content'
          ? 'Outdated Content'
          : 'Requires Academic Review'
      ],
      reason: dup.details,
      recommendedAction: dup.preservedActionNote,
      actionRoute: {
        label: 'Open Active Module',
        targetModule: 'study_mode',
        params: { subjectCode: dup.activeCourseCode.split('/')[0].trim() }
      }
    });
  }

  return queue.sort((a, b) => a.priorityTier - b.priorityTier || a.subjectCode.localeCompare(b.subjectCode));
}

export async function runPracticalSyllabusAudit(): Promise<PracticalAuditReport> {
  const [
    syllabi,
    savedRuns,
    visuals,
    assets3d,
    references,
    p52RecordsMap,
    p52NotebooksMap,
    p53VisualLinks
  ] = await Promise.all([
    getAllSyllabi().catch(() => []),
    getAllSavedRuns().catch(() => []),
    getAllVisuals().catch(() => []),
    getAll3DAssets().catch(() => []),
    getAllReferences().catch(() => []),
    getAllPracticalRecords().catch(() => ({} as Record<string, StandardizedPracticalRecord>)),
    getAllStudentNotebooks().catch(() => ({} as Record<string, StudentPracticalNotebook>)),
    getAllPracticalVisualLinksWithItemQc().catch(() => [] as PracticalVisualLink[])
  ]);

  // Check if user imported syllabi beyond Sem I
  const importedSubjectCodes = new Set<string>();
  for (const s of syllabi) {
    if (s.id === OFFICIAL_BPHARM_SEM1_SYLLABUS_ID) continue;
    for (const subj of s.subjects || []) {
      if (subj.code) importedSubjectCodes.add(subj.code.toUpperCase());
    }
  }

  const visualIdsSet = new Set(visuals.map((v) => v.id));
  const asset3dIdsSet = new Set(assets3d.map((a) => a.id));
  const simRunCounts: Record<string, number> = {};
  for (const run of savedRuns) {
    simRunCounts[run.experimentId] = (simRunCounts[run.experimentId] || 0) + 1;
  }

  const p53LinksByCatalogId = new Map<string, PracticalVisualLink[]>();
  for (const l of p53VisualLinks) {
    const arr = p53LinksByCatalogId.get(l.practicalCatalogId) || [];
    arr.push(l);
    p53LinksByCatalogId.set(l.practicalCatalogId, arr);
  }

  const localFlags = safeReadLocalProgressFlags();

  const items = PRACTICAL_CATALOG_ENTRIES.map((entry) => {
    const candidates = [entry.existingExperimentId, entry.id, ...entry.preservedIds].filter(
      Boolean
    ) as string[];
    const matchedKey =
      candidates.find((k) => Boolean(p52RecordsMap[k])) ||
      candidates.find((k) => Boolean(p52NotebooksMap[k])) ||
      resolvePracticalAuditLookupKey(entry.id, entry.existingExperimentId, entry.preservedIds);

    const p52Record = p52RecordsMap[matchedKey] || null;
    const p52Notebook = p52NotebooksMap[matchedKey] || null;
    const p52Summary: PracticalAuditLinkSummary | null = p52Record
      ? {
          experimentId: p52Record.experimentId,
          workflowStage: p52Record.workflowStage,
          completeness: computePracticalQualityReport(p52Record),
          hasStudentNotebook: Boolean(p52Notebook),
          hasUploadedPdfLinks: p52Record.uploadedPdfLinks.length > 0
        }
      : null;

    return evaluateCatalogEntry(
      entry,
      importedSubjectCodes,
      visualIdsSet,
      asset3dIdsSet,
      references.length,
      simRunCounts,
      localFlags,
      p52Record,
      p52Notebook,
      p52Summary,
      p53LinksByCatalogId.get(entry.id) || []
    );
  });

  // Build subject summaries across all Semesters I-VIII
  const subjects: PracticalSubjectSummary[] = PRACTICAL_SUBJECT_SLOTS.map((slot) => {
    const slotItems = items.filter(
      (i) => i.semesterId === slot.semesterId && i.subjectCode === slot.subjectCode
    );
    const isVerified =
      slot.syllabusAuthorityStatus !== 'needs_official_syllabus_import' ||
      importedSubjectCodes.has(slot.subjectCode.toUpperCase());

    const totalExperiments = slotItems.length;
    const implementedCount = slotItems.filter((i) => Boolean(i.existingExperimentId)).length;
    const missingCount = totalExperiments - implementedCount;
    const syllabusAlignedCount = slotItems.filter((i) => i.statuses.includes('Syllabus Aligned')).length;
    const adequateCount = slotItems.filter((i) => i.statuses.includes('Content Adequate')).length;
    const incompleteCount = slotItems.filter(
      (i) => i.existingExperimentId && i.statuses.includes('Content Incomplete')
    ).length;
    const needsReviewCount = slotItems.filter((i) =>
      i.statuses.includes('Requires Academic Review')
    ).length;
    const duplicateOrConflictCount = slotItems.filter(
      (i) =>
        i.statuses.includes('Duplicate Experiment') ||
        i.discrepancies.some((d) => /mismatch|conflict|instead of|misnumbers/i.test(d))
    ).length;
    const avgCompleteness =
      totalExperiments > 0
        ? Math.round(
            slotItems.reduce((acc, i) => acc + i.contentCompletenessPct, 0) / totalExperiments
          )
        : 0;
    const simRunsTotal = slotItems.reduce((acc, i) => acc + i.liveSimRunCount, 0);

    return {
      semesterId: slot.semesterId,
      semesterNumber: slot.semesterNumber,
      subjectCode: slot.subjectCode,
      subjectTitle: slot.subjectTitle,
      departmentId: slot.departmentId,
      syllabusAuthorityStatus: isVerified
        ? slot.syllabusAuthorityStatus === 'needs_official_syllabus_import'
          ? 'user_imported_syllabus'
          : slot.syllabusAuthorityStatus
        : 'needs_official_syllabus_import',
      verificationScope: isVerified ? 'verified_official_syllabus' : 'unverified_framework_slot',
      totalExperiments,
      implementedCount,
      missingCount,
      syllabusAlignedCount,
      adequateCount,
      incompleteCount,
      needsReviewCount,
      duplicateOrConflictCount,
      averageCompletenessPct: avgCompleteness,
      simRunsTotal
    };
  });

  // Build Semester I-VIII summaries (excluding unverified framework slots from verified coverage %)
  const semesterNumbers = [1, 2, 3, 4, 5, 6, 7, 8] as const;
  const semesters: PracticalSemesterSummary[] = semesterNumbers.map((num) => {
    const semesterId = `sem_${num}` as PracticalSemesterId;
    const semSubjects = subjects.filter((s) => s.semesterNumber === num);
    const semItems = items.filter((i) => i.semesterNumber === num);
    const verifiedItems = semItems.filter((i) => i.verificationScope === 'verified_official_syllabus');
    const verifiedSubjectsCount = semSubjects.filter(
      (s) => s.verificationScope === 'verified_official_syllabus'
    ).length;
    const unverifiedSubjectsCount = semSubjects.length - verifiedSubjectsCount;

    const totalExperiments = semItems.length;
    const implementedCount = semItems.filter((i) => Boolean(i.existingExperimentId)).length;
    const missingCount = totalExperiments - implementedCount;

    const verifiedCoveragePct =
      verifiedItems.length > 0
        ? Math.round(
            (verifiedItems.filter((i) => Boolean(i.existingExperimentId)).length /
              verifiedItems.length) *
              100
          )
        : null;

    const avgCompleteness =
      semItems.length > 0
        ? Math.round(semItems.reduce((acc, i) => acc + i.contentCompletenessPct, 0) / semItems.length)
        : 0;

    return {
      semesterId,
      semesterNumber: num,
      semesterLabel: `Semester ${['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'][num - 1]}`,
      verificationScope: verifiedSubjectsCount > 0 ? 'verified_official_syllabus' : 'unverified_framework_slot',
      totalSubjects: semSubjects.length,
      verifiedSubjectsCount,
      unverifiedSubjectsCount,
      totalExperiments,
      implementedCount,
      missingCount,
      verifiedCoveragePct,
      averageCompletenessPct: avgCompleteness
    };
  });

  // Verified totals (strictly separate from unverified framework slots!)
  const verifiedItems = items.filter((i) => i.verificationScope === 'verified_official_syllabus');
  const unverifiedItems = items.filter((i) => i.verificationScope === 'unverified_framework_slot');

  const verifiedImplemented = verifiedItems.filter((i) => Boolean(i.existingExperimentId));
  const verifiedMissingCount = verifiedItems.length - verifiedImplemented.length;
  const verifiedAdequateCount = verifiedItems.filter((i) =>
    i.statuses.includes('Content Adequate')
  ).length;
  const verifiedIncompleteCount = verifiedItems.filter((i) =>
    i.statuses.includes('Content Incomplete')
  ).length;
  const verifiedNeedsReviewCount = verifiedItems.filter((i) =>
    i.statuses.includes('Requires Academic Review')
  ).length;

  const verifiedCoveragePct =
    verifiedItems.length > 0
      ? Math.round((verifiedImplemented.length / verifiedItems.length) * 100)
      : 0;
  const verifiedAdequacyPct =
    verifiedItems.length > 0
      ? Math.round((verifiedAdequateCount / verifiedItems.length) * 100)
      : 0;

  const priorityQueue = buildPriorityQueue(items);

  const categoryBreakdown = ALL_CATEGORIES.map((category) => {
    const matches = items.filter((i) => i.category === category);
    return {
      category,
      count: matches.length,
      implementedCount: matches.filter((i) => Boolean(i.existingExperimentId)).length
    };
  });

  const statusBreakdown = ALL_STATUSES.map((status) => {
    let count = items.filter((i) => i.statuses.includes(status)).length;
    if (status === 'Duplicate Experiment') {
      count += LEGACY_DUPLICATE_ENTRIES.filter((d) => d.issueType === 'Duplicate Experiment').length;
    }
    if (status === 'Outdated Content') {
      count += LEGACY_DUPLICATE_ENTRIES.filter((d) => d.issueType === 'Outdated Content').length;
    }
    return { status, count };
  });

  const reconstructedItems = items.filter((i) => i.p52Reconstructed);
  const standardizationSummary = {
    reconstructedCount: reconstructedItems.length,
    readyForLearningCount: reconstructedItems.filter((i) => i.p52WorkflowStage === 'ready_for_learning').length,
    academicReviewCount: reconstructedItems.filter((i) => i.p52WorkflowStage === 'academic_review').length,
    sourceBackedCount: reconstructedItems.filter((i) => (i.p52PdfEvidenceCount || 0) > 0).length,
    studentNotebooksActiveCount: Object.values(p52NotebooksMap).filter(
      (nb) =>
        nb.observationRows.length > 0 ||
        nb.studentNotes.trim().length > 0 ||
        nb.completedSteps.length > 0 ||
        nb.completionStatus !== 'not_started'
    ).length,
    averageStandardizedScorePct:
      reconstructedItems.length > 0
        ? Math.round(
            reconstructedItems.reduce((acc, i) => acc + i.contentCompletenessPct, 0) /
              reconstructedItems.length
          )
        : 0
  };

  return {
    generatedAt: Date.now(),
    totals: {
      semestersCovered: 8,
      verifiedSubjectsCount: subjects.filter(
        (s) => s.verificationScope === 'verified_official_syllabus'
      ).length,
      unverifiedSubjectSlotsCount: subjects.filter(
        (s) => s.verificationScope === 'unverified_framework_slot'
      ).length,
      verifiedPracticalCount: verifiedItems.length,
      verifiedImplementedCount: verifiedImplemented.length,
      verifiedMissingCount,
      verifiedSyllabusAlignedCount: verifiedItems.filter((i) =>
        i.statuses.includes('Syllabus Aligned')
      ).length,
      verifiedAdequateCount,
      verifiedIncompleteCount,
      verifiedNeedsReviewCount,
      verifiedCoveragePct,
      verifiedAdequacyPct,
      unverifiedFrameworkItemCount: unverifiedItems.length,
      unverifiedInteractiveSimsAttachedCount: unverifiedItems.filter((i) =>
        Boolean(i.existingExperimentId)
      ).length,
      legacyDuplicatesAndConflictsCount: LEGACY_DUPLICATE_ENTRIES.length,
      missingReferencesCount: items.filter((i) => i.statuses.includes('Missing References')).length,
      missingVisualsCount: items.filter((i) => i.statuses.includes('Missing Visual Resources')).length,
      simulationCandidateCount: items.filter((i) => i.statuses.includes('Missing Simulation')).length,
      totalInteractiveSimRuns: savedRuns.length
    },
    standardizationSummary,
    semesters,
    subjects,
    items,
    legacyDuplicates: LEGACY_DUPLICATE_ENTRIES,
    priorityQueue,
    categoryBreakdown,
    statusBreakdown
  };
}
