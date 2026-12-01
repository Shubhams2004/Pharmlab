import { PRACTICAL_CATALOG_ENTRIES } from '../coverage-analyzer/practicalCatalog';
import { PracticalCatalogEntry } from '../coverage-analyzer/practicalTypes';
import { inferTemplateIdForAuditItem, PRACTICAL_TEMPLATES } from './practicalTemplates';
import { findCuratedSeedForEntry } from './seedReconstructions';
import {
  ContentProvenance,
  PracticalCompletenessBreakdown,
  PracticalSectionKey,
  QualityDimensionKey,
  SectionQualityStatus,
  StandardizedPracticalRecord
} from './types';

const QUALITY_DIMENSION_LABELS: Record<QualityDimensionKey, string> = {
  academicFoundation: 'Academic Foundation (Aim, Principle & Theory)',
  procedure: 'Stepwise Procedure & Checkpoints',
  requirements: 'Apparatus, Chemicals & Requirements',
  observations: 'Structured Observation Table',
  calculations: 'Calculations, Equations & Worked Example',
  results: 'Result Format & Interpretation',
  safety: 'Safety, Precautions & Waste Disposal',
  visualResources: 'Setup Diagrams, 3D Apparatus or Interactive Sim',
  viva: 'Viva Voce Q&A Bank',
  assessment: 'MCQs & Assessment Rubric',
  references: 'Textbooks, Syllabus & Pharmacopoeial Refs'
};

export function computePracticalQualityReport(
  record: StandardizedPracticalRecord
): PracticalCompletenessBreakdown {
  const template = PRACTICAL_TEMPLATES[record.templateId];
  const app = template.qualityApplicability;
  const catalogMatch = PRACTICAL_CATALOG_ENTRIES.find(
    (e) => e.id === record.catalogEntryId || e.existingExperimentId === record.experimentId
  );

  const hasAcademicFoundation =
    record.aim.trim().length > 10 &&
    record.scientificPrinciple.trim().length > 20 &&
    record.detailedTheory.trim().length > 30;
  const hasProcedure = record.executionSteps.length >= 2 && record.preparationSteps.length >= 1;
  const hasRequirements =
    record.apparatusAndInstruments.length > 0 ||
    record.materialsOrSpecimens.length > 0 ||
    record.chemicalsAndReagents.length > 0;
  const hasObservations = record.observationColumns.length >= 2;
  const hasCalculations =
    record.equations.length > 0 || record.calculationSteps.length > 0 || record.workedExample.trim().length > 10;
  const calcApplicable =
    app.calculations &&
    !(catalogMatch && catalogMatch.applicability.requiresCalculations === false && !hasCalculations);
  const hasResults =
    record.resultFormatTemplate.trim().length > 10 && record.interpretationGuidance.trim().length > 10;
  const hasSafety =
    record.criticalPrecautions.length > 0 ||
    record.chemicalHandling.length > 0 ||
    record.biologicalSafety.length > 0 ||
    record.riskWarnings.length > 0;
  const hasVisualResources =
    record.visualReferenceIds.length > 0 ||
    record.asset3dIds.length > 0 ||
    Boolean(record.linkedInteractiveSimId) ||
    record.setupExplanation.trim().length > 30;
  const hasViva = record.vivaQuestions.length >= 2;
  const hasAssessment = record.mcqs.length >= 1 && record.assessmentCriteria.length >= 2;
  const hasReferences =
    record.uploadedPdfLinks.length > 0 ||
    record.textbooks.length > 0 ||
    record.pharmacopoeialRefs.length > 0;

  const isSourceBacked = record.uploadedPdfLinks.length > 0;
  const isReviewedReady = record.workflowStage === 'ready_for_learning';

  const statusFor = (applicable: boolean, present: boolean, partial = false): SectionQualityStatus => {
    if (!applicable) return 'not_applicable';
    if (!present) return partial ? 'incomplete' : 'missing';
    if (isSourceBacked && isReviewedReady) return 'ready_for_student_use';
    if (isSourceBacked) return 'source_verified';
    if (isReviewedReady) return 'ready_for_student_use';
    return 'draft';
  };

  const dimensions: Record<QualityDimensionKey, SectionQualityStatus> = {
    academicFoundation: statusFor(app.academicFoundation, hasAcademicFoundation, record.aim.trim().length > 5),
    procedure: statusFor(app.procedure, hasProcedure, record.executionSteps.length > 0),
    requirements: statusFor(app.requirements, hasRequirements),
    observations: statusFor(app.observations, hasObservations),
    calculations: statusFor(calcApplicable, hasCalculations),
    results: statusFor(app.results, hasResults),
    safety: statusFor(app.safety, hasSafety),
    visualResources: statusFor(
      app.visualResources,
      hasVisualResources,
      record.setupExplanation.trim().length > 0
    ),
    viva: statusFor(app.viva, hasViva, record.vivaQuestions.length === 1),
    assessment: statusFor(app.assessment, hasAssessment, record.assessmentCriteria.length > 0),
    references: statusFor(
      app.references,
      hasReferences,
      record.officialSyllabusRef.trim().length > 0
    )
  };

  const applicableKeys = (Object.keys(dimensions) as QualityDimensionKey[]).filter(
    (k) => dimensions[k] !== 'not_applicable'
  );

  let earnedPoints = 0;
  let completedCount = 0;
  let verifiedCount = 0;
  let draftCount = 0;
  let incompleteCount = 0;
  let missingCount = 0;
  const missingLabels: string[] = [];

  for (const key of applicableKeys) {
    const st = dimensions[key];
    if (st === 'ready_for_student_use' || st === 'source_verified') {
      earnedPoints += 1;
      completedCount += 1;
      verifiedCount += 1;
    } else if (st === 'draft') {
      earnedPoints += 0.88;
      completedCount += 1;
      draftCount += 1;
    } else if (st === 'incomplete') {
      earnedPoints += 0.4;
      incompleteCount += 1;
      missingLabels.push(`${QUALITY_DIMENSION_LABELS[key]} (Incomplete)`);
    } else if (st === 'missing') {
      missingCount += 1;
      missingLabels.push(`${QUALITY_DIMENSION_LABELS[key]} (Missing)`);
    }
  }

  const overallScorePct =
    applicableKeys.length > 0
      ? Math.round((earnedPoints / applicableKeys.length) * 100)
      : 0;

  return {
    overallScorePct,
    applicableCount: applicableKeys.length,
    completedCount,
    verifiedCount,
    draftCount,
    incompleteCount,
    missingCount,
    dimensions,
    missingLabels
  };
}

export function buildStandardizedPracticalFromAuditEntry(
  entry: PracticalCatalogEntry,
  existingSaved?: StandardizedPracticalRecord | null
): StandardizedPracticalRecord {
  const templateId = inferTemplateIdForAuditItem(entry);
  const template = PRACTICAL_TEMPLATES[templateId];
  const curated = findCuratedSeedForEntry(entry.id, entry.syllabusExperimentTitle);
  const now = Date.now();
  const isVerifiedOfficial = entry.syllabusAuthorityStatus !== 'needs_official_syllabus_import';

  const makeInitialStatuses = (
    hasCalc: boolean,
    hasSourceLinks: boolean
  ): Record<PracticalSectionKey, SectionQualityStatus> => ({
    overview: 'draft',
    theory: 'draft',
    requirements: 'draft',
    setup: 'draft',
    procedure: 'draft',
    observations: 'draft',
    calculations: hasCalc ? 'draft' : 'not_applicable',
    result: 'draft',
    safety: 'draft',
    troubleshooting: 'draft',
    viva: 'draft',
    references: hasSourceLinks ? 'source_verified' : 'draft'
  });

  const makeInitialProvenance = (
    hasExistingModule: boolean
  ): Record<PracticalSectionKey, ContentProvenance> => ({
    overview: hasExistingModule ? 'existing_module' : 'reconstructed_draft',
    theory: hasExistingModule ? 'supplementary_explanation' : 'reconstructed_draft',
    requirements: hasExistingModule ? 'existing_module' : 'reconstructed_draft',
    setup: hasExistingModule ? 'existing_module' : 'reconstructed_draft',
    procedure: hasExistingModule ? 'existing_module' : 'reconstructed_draft',
    observations: 'reconstructed_draft',
    calculations: hasExistingModule ? 'existing_module' : 'reconstructed_draft',
    result: 'reconstructed_draft',
    safety: 'reconstructed_draft',
    troubleshooting: 'reconstructed_draft',
    viva: 'reconstructed_draft',
    references: isVerifiedOfficial ? 'textbook_supported' : 'reconstructed_draft'
  });

  const experimentId = entry.existingExperimentId || entry.id;

  let base: StandardizedPracticalRecord;

  if (curated) {
    base = {
      experimentId,
      catalogEntryId: entry.id,
      preservedIds: Array.from(new Set([experimentId, entry.id, ...entry.preservedIds])),
      title: entry.syllabusExperimentTitle,
      semesterId: entry.semesterId,
      semesterLabel: entry.semesterLabel,
      subjectCode: entry.subjectCode,
      subjectTitle: entry.subjectTitle,
      unitOrSection: entry.unitOrSection,
      syllabusReference: `${entry.subjectCode} · ${entry.unitOrSection}${entry.syllabusNumber ? ` (${entry.syllabusNumber})` : ''}`,
      category: entry.category,
      templateId,
      syllabusVerified: isVerifiedOfficial,

      aim: curated.aim,
      learningObjectives: curated.learningObjectives,
      scientificPrinciple: curated.scientificPrinciple,
      detailedTheory: curated.detailedTheory,
      relevantConcepts: curated.relevantConcepts,
      pharmaceuticalSignificance: curated.pharmaceuticalSignificance,
      applications: curated.applications,

      apparatusAndInstruments: curated.apparatusAndInstruments,
      chemicalsAndReagents: curated.chemicalsAndReagents,
      materialsOrSpecimens: curated.materialsOrSpecimens,
      equipmentSpecifications: curated.equipmentSpecifications,

      apparatusArrangement: curated.apparatusArrangement,
      setupExplanation: curated.setupExplanation,
      instrumentIdentification: curated.instrumentIdentification,
      visualReferenceIds: entry.linkedVisualIds,
      asset3dIds: entry.linkedAsset3dIds,
      linkedInteractiveSimId: entry.linkedInteractiveSimId ?? null,
      departmentModuleId: entry.existingModuleId,
      departmentModuleTab: entry.existingModuleTab ?? null,

      preparationSteps: curated.preparationSteps,
      executionSteps: curated.executionSteps,
      checkpoints: curated.checkpoints,
      expectedProcess: curated.expectedProcess,
      criticalPrecautions: curated.criticalPrecautions,

      observationColumns: curated.observationColumns,
      illustrativeSampleRows: curated.illustrativeSampleRows,
      observationNotes: curated.observationNotes,

      calculatorMode: curated.calculatorMode || 'none',
      equations: curated.equations,
      calculationSteps: curated.calculationSteps,
      workedExample: curated.workedExample,
      calculationInterpretation: curated.calculationInterpretation,

      resultFormatTemplate: curated.resultFormatTemplate,
      interpretationGuidance: curated.interpretationGuidance,
      scientificSignificance: curated.scientificSignificance,
      expectedReferenceRange: curated.expectedReferenceRange,

      chemicalHandling: curated.chemicalHandling,
      biologicalSafety: curated.biologicalSafety,
      instrumentPrecautions: curated.instrumentPrecautions,
      wasteDisposal: curated.wasteDisposal,
      riskWarnings: curated.riskWarnings,

      troubleshooting: curated.troubleshooting,
      vivaQuestions: curated.vivaQuestions,
      mcqs: curated.mcqs,
      assessmentCriteria: curated.assessmentCriteria,

      textbooks: curated.textbooks.length > 0 ? curated.textbooks : entry.referenceStrings,
      uploadedPdfLinks: existingSaved?.uploadedPdfLinks || [],
      labManuals: curated.labManuals,
      officialSyllabusRef: isVerifiedOfficial
        ? `Official B.Pharm Semester I Syllabus (${entry.subjectCode})`
        : `${entry.semesterLabel} Slot — Awaiting Official Syllabus Import`,
      pharmacopoeialRefs: curated.pharmacopoeialRefs,

      workflowStage: isVerifiedOfficial ? 'academic_review' : 'content_reconstruction',
      sectionStatuses: makeInitialStatuses(
        template.applicableSections.calculations,
        (existingSaved?.uploadedPdfLinks?.length || 0) > 0
      ),
      sectionProvenance: makeInitialProvenance(Boolean(entry.existingExperimentId)),
      auditNotes: entry.discrepancies,
      reviewerNotes: existingSaved?.reviewerNotes,
      createdAt: existingSaved?.createdAt || now,
      updatedAt: now
    };
  } else {
    // Template-driven structured reconstruction for higher-semester or previously unbuilt slots
    const isImplemented = Boolean(entry.existingExperimentId);
    base = {
      experimentId,
      catalogEntryId: entry.id,
      preservedIds: Array.from(new Set([experimentId, entry.id, ...entry.preservedIds])),
      title: entry.syllabusExperimentTitle,
      semesterId: entry.semesterId,
      semesterLabel: entry.semesterLabel,
      subjectCode: entry.subjectCode,
      subjectTitle: entry.subjectTitle,
      unitOrSection: entry.unitOrSection,
      syllabusReference: `${entry.subjectCode} · ${entry.unitOrSection}`,
      category: entry.category,
      templateId,
      syllabusVerified: isVerifiedOfficial,

      aim: `To perform, observe, and evaluate: ${entry.syllabusExperimentTitle}.`,
      learningObjectives: [
        `Understand the core scientific principles of ${entry.subjectTitle}.`,
        `Execute standardized ${template.shortLabel} methodology and record structured observations.`,
        'Interpret analytical/clinical outcomes with appropriate pharmaceutical safety and quality controls.'
      ],
      scientificPrinciple: isImplemented
        ? `Interactive simulation and quantitative modeling for ${entry.syllabusExperimentTitle} grounded in established physical pharmacy, biopharmaceutical, or microbiological equations.`
        : `Draft structured framework for ${entry.subjectTitle} (${entry.semesterLabel}). Requires official PCI syllabus import and Knowledge Library textbook mapping before academic sign-off.`,
      detailedTheory: `This practical falls under the ${template.name} domain (${template.description}). ${template.assessmentFocus}`,
      relevantConcepts: [entry.subjectTitle, entry.category, template.shortLabel],
      pharmaceuticalSignificance: `Supports B.Pharm competency in ${entry.subjectTitle} laboratory analysis and quality assurance.`,
      applications: [entry.subjectTitle, 'Pharmaceutical Quality Control & Clinical Correlation'],

      apparatusAndInstruments: entry.linkedInteractiveSimId
        ? ['Interactive P3.7 Simulation Bench', 'Digital Data Logging & Curve Plotter']
        : ['Standard Departmental Laboratory Apparatus (confirm against imported official syllabus)'],
      chemicalsAndReagents: template.id === 'clinical_pharmacy_practice' ? [] : ['Monograph-grade reagents / test specimens (verify against official manual)'],
      materialsOrSpecimens: ['Standard laboratory record sheets and reference guidelines'],
      equipmentSpecifications: ['Calibrated volumetric / instrumental tolerances per pharmacopoeia'],

      apparatusArrangement: 'Organized bench setup aligned with departmental SOP and safety clearance.',
      setupExplanation: template.description,
      instrumentIdentification: entry.linkedInteractiveSimId
        ? ['Interactive Parameter Controls', 'Real-Time Kinetic Plot & Table']
        : ['Primary Measurement Instrument'],
      visualReferenceIds: entry.linkedVisualIds,
      asset3dIds: entry.linkedAsset3dIds,
      linkedInteractiveSimId: entry.linkedInteractiveSimId ?? null,
      departmentModuleId: entry.existingModuleId,
      departmentModuleTab: entry.existingModuleTab ?? null,

      preparationSteps: [
        'Review syllabus scope and attach supporting textbook PDF passages via Knowledge Library.',
        'Inspect calibration, blank baseline, and safety PPE prior to initiating measurements.'
      ],
      executionSteps: [
        'Configure baseline experimental parameters or prepare sample/standard solutions accurately.',
        'Collect sequential timepoint or replicate readings in the structured Observation Table.',
        'Compute target kinetic/analytical metrics and cross-check against compendial limits.'
      ],
      checkpoints: ['Zero baseline verified', 'Units checked cleanly before calculation'],
      expectedProcess: 'Reproducible curve or measurement series free of systematic setup error.',
      criticalPrecautions: [template.safetyFocus],

      observationColumns: template.defaultObservationColumns,
      illustrativeSampleRows: [],
      observationNotes: 'Record actual student measurements or interactive simulation run values.',

      calculatorMode: 'none',
      equations: template.applicableSections.calculations
        ? [
            {
              id: 'eq_tpl_1',
              label: `${template.shortLabel} Primary Equation`,
              formula: template.defaultCalculationHint,
              variableDefinitions: 'Verify unit consistency prior to substitution.',
              units: 'Standard SI / Pharmacopoeial units'
            }
          ]
        : [],
      calculationSteps: template.applicableSections.calculations
        ? ['Tabulate raw bench observations.', 'Apply template equation carefully with explicit units.']
        : [],
      workedExample: '',
      calculationInterpretation: template.defaultCalculationHint,

      resultFormatTemplate: `Completed ${entry.syllabusExperimentTitle}; observed outcome documented for review.`,
      interpretationGuidance: template.assessmentFocus,
      scientificSignificance: `Connects ${entry.subjectTitle} theory directly to quantitative laboratory validation.`,
      expectedReferenceRange: isVerifiedOfficial ? 'Per IP monograph' : 'Verify once official semester syllabus is imported',

      chemicalHandling: template.id === 'clinical_pharmacy_practice' ? [] : [template.safetyFocus],
      biologicalSafety: ['Follow standard institutional biosafety level guidelines where specimens apply.'],
      instrumentPrecautions: ['Inspect calibration and clean apparatus promptly after session.'],
      wasteDisposal: ['Segregate chemical/biological waste per institutional SOP.'],
      riskWarnings: isVerifiedOfficial
        ? []
        : ['Draft reconstruction: confirm official university syllabus & safety sheet before wet-lab execution.'],

      troubleshooting: [
        {
          id: 'ts_tpl_1',
          error: 'Baseline drift or unexpected parameter deviation',
          possibleCause: 'Improper blank calibration or unverified unit conversion',
          correctiveMeasure: 'Re-zero baseline and confirm unit scaling across inputs',
          accuracyImpact: 'May skew derived slope or assay purity'
        }
      ],
      vivaQuestions: [
        {
          id: 'vq_tpl_1',
          category: 'conceptual',
          question: `What is the underlying scientific principle of ${entry.syllabusExperimentTitle}?`,
          answer: `${template.description} (${template.defaultCalculationHint})`
        },
        {
          id: 'vq_tpl_2',
          category: 'procedure',
          question: 'Which critical safety and accuracy controls govern this experiment?',
          answer: template.safetyFocus
        }
      ],
      mcqs: [
        {
          id: 'mcq_tpl_1',
          question: `Which assessment focus is primary for this ${template.shortLabel} practical?`,
          options: [
            template.assessmentFocus,
            'Arbitrary qualitative estimation without controls',
            'Omitting baseline blanks and replicates',
            'Ignoring pharmacopoeial units'
          ],
          correctIndex: 0,
          explanation: template.assessmentFocus
        }
      ],
      assessmentCriteria: ['Preparation & Setup (25%)', 'Observation Accuracy & Calculations (45%)', 'Safety & Viva Defense (30%)'],

      textbooks: entry.referenceStrings,
      uploadedPdfLinks: existingSaved?.uploadedPdfLinks || [],
      labManuals: [],
      officialSyllabusRef: isVerifiedOfficial
        ? `Official Syllabus (${entry.subjectCode})`
        : `${entry.semesterLabel} (${entry.subjectCode}) — Needs Official Syllabus Import`,
      pharmacopoeialRefs: [],

      workflowStage: 'content_reconstruction',
      sectionStatuses: makeInitialStatuses(
        template.applicableSections.calculations,
        (existingSaved?.uploadedPdfLinks?.length || 0) > 0
      ),
      sectionProvenance: makeInitialProvenance(isImplemented),
      auditNotes: entry.discrepancies,
      reviewerNotes: existingSaved?.reviewerNotes,
      createdAt: existingSaved?.createdAt || now,
      updatedAt: now
    };
  }

  // If user has already edited/saved customized sections in DB, preserve user edits & uploaded PDF links
  if (existingSaved) {
    return {
      ...base,
      ...existingSaved,
      preservedIds: base.preservedIds,
      syllabusVerified: base.syllabusVerified
    };
  }

  return base;
}
