import { PRACTICAL_CATALOG_ENTRIES } from '../../coverage-analyzer/practicalCatalog';
import { PracticalCatalogEntry } from '../../coverage-analyzer/practicalTypes';
import { CoverageAuditReport } from '../../coverage-analyzer/types';
import { PRACTICAL_SIMULATION_CATALOG } from './practicalSimulationCatalog';
import {
  PracticalSimulationSpec,
  SIMULATION_DOMAIN_META,
  SimulationCategoryDomain,
  SimulationGapAuditReport,
  SimulationGapClassification,
  SimulationGapItem
} from './practicalSimulationTypes';

function inferDomainForCatalogEntry(entry: PracticalCatalogEntry): SimulationCategoryDomain {
  const subj = `${entry.subjectCode} ${entry.subjectTitle}`.toUpperCase();
  const title = `${entry.syllabusExperimentTitle} ${entry.category}`.toLowerCase();

  if (subj.includes('BP111P') || subj.includes('BP701') || subj.includes('ANALYSIS') || title.includes('titration') || title.includes('assay') || title.includes('spectrophot')) {
    if (title.includes('limit test') || title.includes('preparation') || title.includes('purification') || title.includes('alum') || title.includes('boric')) {
      return 'pharmaceutical_chemistry';
    }
    if (title.includes('antacid')) return 'quality_assurance';
    return 'pharmaceutical_analysis';
  }
  if (subj.includes('POC') || subj.includes('MEDICINAL') || subj.includes('CHEM')) {
    return 'pharmaceutical_chemistry';
  }
  if (subj.includes('BP109P') || subj.includes('ANATOMY') || subj.includes('HAP')) {
    return 'human_anatomy_physiology';
  }
  if (subj.includes('BP110P') || subj.includes('PHARMACOGNOSY')) {
    return 'pharmacognosy';
  }
  if (subj.includes('MICROBIOLOGY')) {
    return 'microbiology';
  }
  if (subj.includes('PHARMACOLOGY') || subj.includes('BP101T')) {
    return 'pharmacology';
  }
  if (subj.includes('INDUSTRIAL')) {
    return 'industrial_pharmacy';
  }
  if (subj.includes('QUALITY') || title.includes('gmp') || title.includes('validation') || title.includes('stability') || title.includes('oos')) {
    return 'quality_assurance';
  }
  return 'pharmaceutics';
}

function assessStaticOrVerbalSuitability(entry: PracticalCatalogEntry): {
  suitable: boolean;
  educationalValue: 'High' | 'Medium' | 'Low';
  feasibility: 'High' | 'Medium' | 'Low';
  rationale: string;
} {
  const titleLower = `${entry.syllabusExperimentTitle} ${entry.category}`.toLowerCase();

  // Purely physical specimen study, human osteology bone handling, or verbal viva/communication exercises
  const isPurelyStaticObservation =
    titleLower.includes('axial skeleton') ||
    titleLower.includes('appendicular skeleton') ||
    titleLower.includes('compound microscope') ||
    titleLower.includes('study of tissues') ||
    titleLower.includes('identification of bones') ||
    titleLower.includes('general glassware') ||
    titleLower.includes('communication') ||
    titleLower.includes('remedial') ||
    titleLower.includes('specimen study') ||
    titleLower.includes('case study');

  if (isPurelyStaticObservation) {
    return {
      suitable: false,
      educationalValue: 'Low',
      feasibility: 'Low',
      rationale:
        'Better served by P5.3 Scientific Visuals, 3D Anatomical Models, and P5.2 Laboratory Procedures than a forced parametric simulation.'
    };
  }

  const isHighQuantOrProcedural =
    titleLower.includes('titration') ||
    titleLower.includes('assay') ||
    titleLower.includes('limit test') ||
    titleLower.includes('dissolution') ||
    titleLower.includes('pharmacokinetic') ||
    titleLower.includes('diffusion') ||
    titleLower.includes('alligation') ||
    titleLower.includes('displacement') ||
    titleLower.includes('syrup') ||
    titleLower.includes('stomatal') ||
    titleLower.includes('ash') ||
    titleLower.includes('hemocytomet') ||
    titleLower.includes('blood group') ||
    titleLower.includes('ecg') ||
    titleLower.includes('blood pressure') ||
    titleLower.includes('pulse') ||
    titleLower.includes('steriliz') ||
    titleLower.includes('microbi') ||
    titleLower.includes('tablet') ||
    titleLower.includes('arrhenius') ||
    titleLower.includes('antacid') ||
    titleLower.includes('bleeding time') ||
    titleLower.includes('clotting time') ||
    titleLower.includes('hemoglobin') ||
    titleLower.includes('esr') ||
    titleLower.includes('emulsion') ||
    titleLower.includes('suspension');

  if (isHighQuantOrProcedural) {
    return {
      suitable: true,
      educationalValue: 'High',
      feasibility: 'High',
      rationale:
        'Involves quantitative formula balance, controllable process parameters, or safety-sensitive clinical/analytical interpretation well suited for P5.4 simulation.'
    };
  }

  return {
    suitable: true,
    educationalValue: 'Medium',
    feasibility: 'Medium',
    rationale:
      'Compounding or bench characterization practical with manipulable formulation ratios, endpoints, or procedural steps.'
  };
}

function getLinkedSimulationsForEntry(entry: PracticalCatalogEntry): PracticalSimulationSpec[] {
  const direct = PRACTICAL_SIMULATION_CATALOG.filter(
    (s) =>
      s.catalogEntryId === entry.id ||
      (entry.linkedInteractiveSimId && s.p3ExperimentId === entry.linkedInteractiveSimId)
  );
  // Deduplicate by id
  const seen = new Set<string>();
  return direct.filter((s) => {
    if (seen.has(s.id)) return false;
    seen.add(s.id);
    return true;
  });
}

function evaluateExistingSimQuality(sims: PracticalSimulationSpec[]): {
  classification: SimulationGapClassification;
  missingElements: string[];
} {
  if (sims.length === 0) {
    return { classification: 'suitable_missing_simulation', missingElements: [] };
  }
  const missing: string[] = [];
  for (const s of sims) {
    if (s.steps.length === 0) missing.push(`${s.shortTitle}: procedural checkpoints`);
    if (s.scientificModel.limitations.length === 0) missing.push(`${s.shortTitle}: model limitations`);
    if (s.interpretationPrompts.length === 0) missing.push(`${s.shortTitle}: interpretation questions`);
  }
  if (missing.length > 0) {
    return { classification: 'existing_incomplete', missingElements: missing };
  }
  // Procedural guided simulations or non-syllabus-verified entries remain flagged for academic review
  const needsReview = sims.some(
    (s) =>
      !s.syllabusVerified ||
      s.scientificModel.fidelityLevel === 'procedural_guided_simulation'
  );
  if (needsReview) {
    return {
      classification: 'existing_needs_review',
      missingElements: ['Procedural/faculty calibration check recommended before high-stakes grading']
    };
  }
  return { classification: 'existing_complete_simulation', missingElements: [] };
}

export function runSimulationGapAudit(
  _coverageReport?: CoverageAuditReport | null
): SimulationGapAuditReport {
  const items: SimulationGapItem[] = [];
  let existingCompleteCount = 0;
  let existingNeedsReviewCount = 0;
  let existingIncompleteCount = 0;
  let suitableMissingCount = 0;
  let notSuitableStaticCount = 0;

  for (const entry of PRACTICAL_CATALOG_ENTRIES) {
    const linked = getLinkedSimulationsForEntry(entry);
    const domain = linked[0]?.domain || inferDomainForCatalogEntry(entry);
    const suit = assessStaticOrVerbalSuitability(entry);
    const isSyllabusVerified = entry.syllabusAuthorityStatus !== 'needs_official_syllabus_import';

    let classification: SimulationGapClassification;
    let missingElements: string[] = [];
    let priorityScore = 0;
    let priorityRankLabel: SimulationGapItem['priorityRankLabel'] = 'Not Applicable';
    let rationale = suit.rationale;

    if (linked.length > 0) {
      const quality = evaluateExistingSimQuality(linked);
      classification = quality.classification;
      missingElements = quality.missingElements;
      if (classification === 'existing_complete_simulation') {
        existingCompleteCount += 1;
        priorityScore = 10;
        priorityRankLabel = 'Low';
        rationale = `Covered by ${linked.map((l) => l.shortTitle).join(', ')} (${linked[0].scientificModel.fidelityLabel}).`;
      } else if (classification === 'existing_needs_review') {
        existingNeedsReviewCount += 1;
        priorityScore = 45;
        priorityRankLabel = 'Medium';
        rationale = `Simulation active (${linked[0].shortTitle}), flagged for academic/procedural review.`;
      } else {
        existingIncompleteCount += 1;
        priorityScore = 75;
        priorityRankLabel = 'High';
        rationale = `Linked simulation lacks elements: ${missingElements.join('; ')}.`;
      }
    } else if (!suit.suitable) {
      classification = 'not_suitable_static_or_verbal';
      notSuitableStaticCount += 1;
      priorityScore = 0;
      priorityRankLabel = 'Not Applicable';
    } else {
      classification = 'suitable_missing_simulation';
      suitableMissingCount += 1;
      const semBonus = entry.semesterId === 'sem_1' && isSyllabusVerified ? 35 : isSyllabusVerified ? 20 : 5;
      const valBonus = suit.educationalValue === 'High' ? 40 : 20;
      const feasBonus = suit.feasibility === 'High' ? 20 : 10;
      priorityScore = semBonus + valBonus + feasBonus;
      priorityRankLabel = priorityScore >= 85 ? 'Critical' : priorityScore >= 65 ? 'High' : 'Medium';
      missingElements = [
        'Interactive setup & reagent validation',
        'Parametric execution engine',
        'Calculation & interpretation verifier'
      ];
    }

    items.push({
      catalogEntryId: entry.id,
      semesterId: entry.semesterId,
      semesterLabel: entry.semesterLabel,
      subjectCode: entry.subjectCode,
      subjectTitle: entry.subjectTitle,
      experimentTitle: entry.syllabusExperimentTitle,
      category: entry.category,
      syllabusVerified: isSyllabusVerified,
      classification,
      linkedSimulationIds: linked.map((l) => l.id),
      recommendedDomain: suit.suitable || linked.length > 0 ? domain : null,
      priorityScore,
      priorityRankLabel,
      educationalValue: suit.educationalValue,
      feasibility: suit.feasibility,
      missingInteractiveElements: missingElements,
      rationale
    });
  }

  items.sort((a, b) => b.priorityScore - a.priorityScore || a.experimentTitle.localeCompare(b.experimentTitle));

  const domainCoverage = (Object.keys(SIMULATION_DOMAIN_META) as SimulationCategoryDomain[]).map((dom) => {
    const simsInDom = PRACTICAL_SIMULATION_CATALOG.filter((s) => s.domain === dom);
    const practicalIds = new Set(
      items
        .filter((it) => it.recommendedDomain === dom && it.classification !== 'not_suitable_static_or_verbal')
        .map((it) => it.catalogEntryId)
    );
    return {
      domain: dom,
      label: SIMULATION_DOMAIN_META[dom].label,
      simulationCount: simsInDom.length,
      practicalCount: practicalIds.size
    };
  });

  return {
    generatedAt: Date.now(),
    totalPracticalsAudited: PRACTICAL_CATALOG_ENTRIES.length,
    totalInteractiveSimulations: PRACTICAL_SIMULATION_CATALOG.length,
    coveredPracticalsCount: existingCompleteCount + existingNeedsReviewCount + existingIncompleteCount,
    existingCompleteCount,
    existingNeedsReviewCount,
    existingIncompleteCount,
    suitableMissingCount,
    notSuitableStaticCount,
    domainCoverage,
    items
  };
}
