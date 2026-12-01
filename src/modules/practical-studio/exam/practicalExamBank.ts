import { PRACTICAL_CATALOG_ENTRIES } from '../../coverage-analyzer/practicalCatalog';
import { PracticalCatalogEntry } from '../../coverage-analyzer/practicalTypes';
import { ACADEMIC_SUBJECTS } from '../../visual-library/academicRegistry';
import { BUILT_IN_VISUALS } from '../../visual-library/builtInVisuals';
import { VisualMediaItem } from '../../visual-library/types';
import { getAllPracticalRecordsSync, getAllStudentNotebooksSync, resolvePracticalAuditLookupKey } from '../practicalDb';
import { buildStandardizedPracticalFromAuditEntry } from '../practicalReconstructionEngine';
import { PRACTICAL_SIMULATION_CATALOG } from '../simulation/practicalSimulationCatalog';
import {
  getDefaultSimParams,
  runPracticalSimulation,
  verifyStudentCalculation
} from '../simulation/practicalSimulationRunner';
import { ParameterValue } from '../../interactive-experiments/types';
import {
  CalculationVerificationResult,
  PracticalSimulationSpec
} from '../simulation/practicalSimulationTypes';
import { StandardizedPracticalRecord, StudentPracticalNotebook } from '../types';
import {
  getAllPracticalVisualLinksSync,
  getVerifiedAnnotationsForPracticalVisual
} from '../visual/practicalVisualDb';
import { PracticalVisualLink } from '../visual/practicalVisualTypes';
import {
  MockExamConfig,
  PracticalExamCategory,
  PracticalExamComponent,
  PracticalExamDifficulty,
  PracticalExamPersistedState,
  PracticalExamQuestion,
  PracticalExamSourceMeta
} from './practicalExamTypes';

function normKey(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function deterministicHash(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function deterministicShuffleIndices(length: number, seed: string): number[] {
  const arr = Array.from({ length }, (_, i) => i);
  if (length <= 1) return arr;
  let state = deterministicHash(seed) || 1337;
  for (let i = arr.length - 1; i > 0; i--) {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    const j = state % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  // Ensure order is not already identical to [0, 1, 2, ...]
  if (arr.every((v, idx) => v === idx) && arr.length >= 2) {
    const first = arr[0];
    arr[0] = arr[1];
    arr[1] = first;
  }
  return arr;
}

function rotatePickOptions(
  correct: string,
  distractors: string[],
  seed: string
): { options: string[]; correctIndex: number } {
  const uniqueDistractors: string[] = [];
  const seen = new Set<string>([normKey(correct)]);
  for (const d of distractors) {
    const clean = d.trim();
    const k = normKey(clean);
    if (!clean || seen.has(k)) continue;
    seen.add(k);
    uniqueDistractors.push(clean);
    if (uniqueDistractors.length === 3) break;
  }
  const pool = [correct.trim(), ...uniqueDistractors];
  const order = deterministicShuffleIndices(pool.length, seed);
  const options = order.map((idx) => pool[idx]);
  const correctIndex = options.findIndex((o) => o === correct.trim());
  return { options, correctIndex: Math.max(0, correctIndex) };
}

function resolveQuestionSource(
  master: StandardizedPracticalRecord,
  section: keyof StandardizedPracticalRecord['sectionProvenance']
): PracticalExamSourceMeta {
  if (master.uploadedPdfLinks.length > 0) {
    const first = master.uploadedPdfLinks[0];
    return {
      tier: 'uploaded_pdf',
      citation: `${first.bookTitle}${first.edition ? ` (${first.edition})` : ''}, p. ${first.pageNumber}`,
      isReconstructed: false,
      bookId: first.bookId,
      pageNumber: first.pageNumber
    };
  }
  const prov = master.sectionProvenance[section];
  if (prov === 'existing_module' && master.syllabusVerified) {
    return {
      tier: 'official_syllabus',
      citation: master.officialSyllabusRef || `${master.subjectCode} Official Practical Syllabus`,
      isReconstructed: false
    };
  }
  if (master.pharmacopoeialRefs.length > 0 && prov === 'textbook_supported') {
    return {
      tier: 'reference_book',
      citation: master.pharmacopoeialRefs[0],
      isReconstructed: false
    };
  }
  if (prov === 'existing_module') {
    return {
      tier: 'verified_practical_content',
      citation: `${master.subjectCode} Verified PharmaLab Practical Module`,
      isReconstructed: false
    };
  }
  const refCite =
    master.textbooks[0] ||
    master.officialSyllabusRef ||
    `${master.subjectCode} Reconstructed Academic Record`;
  return {
    tier: 'academic_reconstruction',
    citation: `${refCite} (Reconstructed academic answer)`,
    isReconstructed: true
  };
}

function mapVivaCatToExamCat(
  cat: 'conceptual' | 'procedure' | 'identification' | 'calculation',
  questionText: string
): { category: PracticalExamCategory; component: PracticalExamComponent; difficulty: PracticalExamDifficulty } {
  const lower = questionText.toLowerCase();
  if (cat === 'calculation') {
    return { category: 'calculation', component: 'calculation', difficulty: 'moderate' };
  }
  if (cat === 'procedure') {
    if (/precaution|safety|hazard|dispos|corrosive|fume|burn/.test(lower)) {
      return { category: 'precautions_safety', component: 'procedure', difficulty: 'easy' };
    }
    return { category: 'procedure', component: 'procedure', difficulty: 'moderate' };
  }
  if (cat === 'identification') {
    if (/burette|pipette|crucible|nessler|gutzeit|viscometer|apparatus|glassware|chamber/.test(lower)) {
      return { category: 'apparatus_id', component: 'viva', difficulty: 'easy' };
    }
    if (/spectrophotometer|microscope|ph meter|calorimeter|chromatograph|instrument|hplc|dissolution/.test(lower)) {
      return { category: 'instrument_id', component: 'viva', difficulty: 'moderate' };
    }
    return { category: 'reagent_id', component: 'viva', difficulty: 'easy' };
  }
  if (/why|principle|mechanism|theory|law|thermodynamic|equilibrium/.test(lower)) {
    return { category: 'principle_theory', component: 'viva', difficulty: 'moderate' };
  }
  if (/application|clinical|industrial|pharmaceutical significance|role/.test(lower)) {
    return {
      category: /significance|clinical/.test(lower) ? 'pharmaceutical_significance' : 'applications',
      component: 'viva',
      difficulty: 'moderate'
    };
  }
  return { category: 'viva', component: 'viva', difficulty: 'easy' };
}

function mapTemplateToSpottingCategory(visual: VisualMediaItem, link?: PracticalVisualLink): string {
  if (link?.practicalCategory) return link.practicalCategory;
  switch (visual.category) {
    case 'anatomy':
      return 'Anatomical Specimen';
    case 'microscopy':
      return 'Microscopic / Histological Plate';
    case 'botany':
      return 'Pharmacognosy Specimen';
    case 'microbiology':
      return 'Microbiology Plate';
    case 'chemistry':
      return 'Chemical Structure / Analytical';
    case 'pharmacology':
    case 'clinical':
      return 'Dosage Form / Pharmacology';
    default:
      return 'Laboratory Apparatus / Instrument';
  }
}

function buildAltCalcParams(
  spec: PracticalSimulationSpec
): Record<string, ParameterValue> | null {
  const base = getDefaultSimParams(spec, 'guided');
  const numParams = spec.parameters.filter(
    (p) => p.kind === 'number' && typeof p.min === 'number' && typeof p.max === 'number'
  );
  if (numParams.length === 0) return null;
  const next = { ...base };
  const targetParam = numParams[0];
  const min = targetParam.min ?? 1;
  const max = targetParam.max ?? 10;
  const def = Number(targetParam.defaultValue);
  const candidate =
    Math.abs(max - def) > Math.abs(def - min)
      ? Number((def + (max - def) * 0.4).toFixed(2))
      : Number((def - (def - min) * 0.35).toFixed(2));
  if (!Number.isFinite(candidate) || candidate === def) return null;
  next[targetParam.id] = candidate;
  return next;
}

const GENERIC_APPARATUS_DISTRACTORS = [
  'Soxhlet Continuous Hot Extractor & Reflux Condenser',
  'Sintered Glass Buchner Funnel (G4) with Vacuum Pump',
  'Ostwald U-Tube Capillary Viscometer',
  'Kjeldahl Nitrogen Digestion & Distillation Assembly',
  'Karl Fischer Moisture Titrator Cell',
  'Abbe Refractometer with Sodium D-line Prism'
];

const GENERIC_REAGENT_DISTRACTORS = [
  '0.1 N Ethanolic Potassium Hydroxide (Alcoholic KOH)',
  'Dragendorff Reagent (Potassium Bismuth Iodide)',
  'Fehling Solution A & B (Alkaline Cupric Tartrate)',
  'Eriochrome Black T Indicator in pH 10 Ammonia Buffer',
  '0.05 M Ceric Ammonium Sulphate in Dilute H2SO4',
  'Barfoed Reagent (Cupric Acetate in Acetic Acid)'
];

export interface BuildQuestionBankInput {
  savedMasterRecords?: Record<string, StandardizedPracticalRecord>;
  storedNotebooks?: Record<string, StudentPracticalNotebook>;
  visualItems?: VisualMediaItem[];
  visualLinks?: PracticalVisualLink[];
}

/**
 * Deterministically builds the experiment-linked P5.6 Question Bank by unifying:
 * - P5.2 StandardizedPracticalRecords (viva, mcqs, steps, precautions, troubleshooting, applications, significance)
 * - P5.3 Visual Intelligence (authentic built-in, uploaded, and open-access verified visuals for spotting)
 * - P5.4 Interactive Simulations (setup items, interpretation prompts, and exact simulation calculation specs)
 * - P5.5 Student Practical Notebook status
 */
export function buildPracticalExamQuestionBank(
  input: BuildQuestionBankInput = {}
): PracticalExamQuestion[] {
  const savedMaster = input.savedMasterRecords || getAllPracticalRecordsSync();
  const notebooks = input.storedNotebooks || getAllStudentNotebooksSync();
  const visualItems = input.visualItems && input.visualItems.length > 0 ? input.visualItems : BUILT_IN_VISUALS;
  const visualLinks = input.visualLinks || getAllPracticalVisualLinksSync();

  const visualMap = new Map<string, VisualMediaItem>(visualItems.map((v) => [v.id, v]));
  const linksByPractical = new Map<string, PracticalVisualLink[]>();
  for (const link of visualLinks) {
    if (link.computedQcStatuses.includes('Incorrect or Unrelated')) continue;
    const arr = linksByPractical.get(link.practicalCatalogId) || [];
    arr.push(link);
    linksByPractical.set(link.practicalCatalogId, arr);
  }

  const questions: PracticalExamQuestion[] = [];
  const seenKeys = new Set<string>();

  const pushUnique = (q: PracticalExamQuestion) => {
    if (seenKeys.has(q.dedupeKey)) return;
    seenKeys.add(q.dedupeKey);
    questions.push(q);
  };

  // Pre-build global pools for clean cross-practical distractors
  const allVisualTitles = visualItems.map((v) => v.title);

  // Build entry map for fast lookup
  const entryById = new Map<string, PracticalCatalogEntry>(
    PRACTICAL_CATALOG_ENTRIES.map((e) => [e.id, e])
  );

  for (const entry of PRACTICAL_CATALOG_ENTRIES) {
    const key = resolvePracticalAuditLookupKey(
      entry.id,
      entry.existingExperimentId,
      entry.preservedIds
    );
    const savedRec =
      savedMaster[key] ||
      savedMaster[entry.id] ||
      (entry.existingExperimentId ? savedMaster[entry.existingExperimentId] : undefined) ||
      null;
    const master = buildStandardizedPracticalFromAuditEntry(entry, savedRec);
    const nb =
      notebooks[master.experimentId] ||
      notebooks[key] ||
      notebooks[entry.id] ||
      null;
    const inNotebook = Boolean(nb && nb.completionStatus !== 'not_started');

    const baseInfo = {
      catalogEntryId: entry.id,
      experimentId: master.experimentId,
      experimentTitle: master.title,
      semesterId: entry.semesterId,
      semesterLabel: entry.semesterLabel,
      subjectCode: entry.subjectCode,
      subjectTitle: entry.subjectTitle,
      inStudentNotebook: inNotebook
    };

    // 1. P5.2 Viva Questions (all categories mapped cleanly)
    master.vivaQuestions.forEach((vq, idx) => {
      const mapped = mapVivaCatToExamCat(vq.category, vq.question);
      const isShortSimple = vq.answer.length < 110 && mapped.difficulty === 'moderate';
      const difficulty: PracticalExamDifficulty =
        idx >= 4 && vq.answer.length > 150 ? 'difficult' : isShortSimple ? 'easy' : mapped.difficulty;

      pushUnique({
        ...baseInfo,
        id: `p56_viva_${entry.id}_${vq.id}`,
        dedupeKey: `${entry.id}:viva:${normKey(vq.question)}`,
        recommendedSection:
          mapped.category === 'calculation'
            ? 'calculations'
            : mapped.category === 'procedure' || mapped.category === 'precautions_safety'
            ? 'procedure'
            : 'viva',
        category: mapped.category,
        component: mapped.component,
        format: 'viva_qa',
        difficulty,
        prompt: vq.question,
        hint: `Review ${master.subjectCode} (${master.unitOrSection}) — Focus on ${master.relevantConcepts[0] || master.scientificPrinciple.slice(0, 75)}`,
        answerText: vq.answer,
        explanation: `${vq.answer} Scientific Principle: ${master.scientificPrinciple}`,
        source: resolveQuestionSource(master, 'viva')
      });
    });

    // 2. P5.2 MCQs
    master.mcqs.forEach((mcq) => {
      pushUnique({
        ...baseInfo,
        id: `p56_mcq_${entry.id}_${mcq.id}`,
        dedupeKey: `${entry.id}:mcq:${normKey(mcq.question)}`,
        recommendedSection: 'viva',
        category: /calculat|formula|value|index|yield|ppm/i.test(mcq.question)
          ? 'calculation'
          : /step|procedure|wash|heat|boil|filter/i.test(mcq.question)
          ? 'procedure'
          : 'principle_theory',
        component: /calculat|formula/i.test(mcq.question) ? 'calculation' : 'viva',
        format: 'mcq',
        difficulty: 'moderate',
        prompt: mcq.question,
        hint: `Check ${master.title} governing principle and standard conditions.`,
        answerText: mcq.options[mcq.correctIndex] || '',
        explanation: mcq.explanation,
        options: mcq.options,
        correctIndex: mcq.correctIndex,
        source: resolveQuestionSource(master, 'viva')
      });
    });

    // 3. Interactive Procedure Step-Ordering Assessment (only when >= 4 distinct execution steps exist)
    if (master.executionSteps.length >= 4) {
      const stepsSubset = master.executionSteps.slice(0, 5);
      const shuffled = deterministicShuffleIndices(stepsSubset.length, `order_${entry.id}`);
      pushUnique({
        ...baseInfo,
        id: `p56_proc_order_${entry.id}`,
        dedupeKey: `${entry.id}:procedure_order:${stepsSubset.length}`,
        recommendedSection: 'procedure',
        category: 'procedure',
        component: 'procedure',
        format: 'procedure_order',
        difficulty: 'moderate',
        prompt: `Arrange the laboratory execution steps for "${master.title}" in the scientifically correct chronological sequence.`,
        hint: `Begin with sample/apparatus preparation (${stepsSubset[0].slice(0, 55)}...) and end with final measurement/inspection.`,
        answerText: stepsSubset.map((s, i) => `${i + 1}. ${s}`).join('\n'),
        explanation: `Correct procedural order prevents contamination, reagent loss, and systematic error. Expected outcome: ${master.expectedProcess}`,
        procedureOrder: {
          canonicalSteps: stepsSubset,
          initialShuffledOrder: shuffled,
          stepRationale: master.expectedProcess
        },
        source: resolveQuestionSource(master, 'procedure')
      });
    }

    // 4. Apparatus & Reagent Identification Questions (only when authentic list exists)
    if (master.apparatusAndInstruments.length > 0) {
      const primaryApparatus = master.apparatusAndInstruments[0];
      const isInstrument = /spectrophotometer|microscope|ph meter|colorimeter|viscometer|hplc|chromatograph|electrode|dissolution|incubator|autoclave|centrifuge/i.test(
        primaryApparatus
      );
      const { options, correctIndex } = rotatePickOptions(
        primaryApparatus,
        GENERIC_APPARATUS_DISTRACTORS,
        `app_${entry.id}`
      );
      pushUnique({
        ...baseInfo,
        id: `p56_apparatus_${entry.id}`,
        dedupeKey: `${entry.id}:apparatus:${normKey(primaryApparatus)}`,
        recommendedSection: 'requirements',
        category: isInstrument ? 'instrument_id' : 'apparatus_id',
        component: 'procedure',
        format: 'procedure_decision',
        difficulty: 'easy',
        prompt: `Which primary ${isInstrument ? 'instrument' : 'laboratory apparatus'} is essential to perform "${master.title}"?`,
        hint: `Think about the physical measurement or separation performed: ${master.aim.slice(0, 90)}`,
        answerText: primaryApparatus,
        explanation: `${primaryApparatus} is required for ${master.title}. Full setup arrangement: ${master.apparatusArrangement}`,
        options,
        correctIndex,
        source: resolveQuestionSource(master, 'requirements')
      });
    }

    if (master.chemicalsAndReagents.length > 0) {
      const primaryReagent = master.chemicalsAndReagents[0];
      const { options, correctIndex } = rotatePickOptions(
        primaryReagent,
        GENERIC_REAGENT_DISTRACTORS,
        `reag_${entry.id}`
      );
      pushUnique({
        ...baseInfo,
        id: `p56_reagent_${entry.id}`,
        dedupeKey: `${entry.id}:reagent:${normKey(primaryReagent)}`,
        recommendedSection: 'requirements',
        category: 'reagent_id',
        component: 'procedure',
        format: 'procedure_decision',
        difficulty: 'easy',
        prompt: `Select the essential chemical/reagent required for "${master.title}":`,
        hint: `Recall the reaction medium or indicator used in ${master.subjectCode} (${master.unitOrSection}).`,
        answerText: primaryReagent,
        explanation: `${primaryReagent} participates directly in the assay/test chemistry: ${master.scientificPrinciple}`,
        options,
        correctIndex,
        source: resolveQuestionSource(master, 'requirements')
      });
    }

    // 5. Troubleshooting & Mistake Recognition (from P5.2 troubleshooting items)
    if (master.troubleshooting.length > 0) {
      const ts = master.troubleshooting[0];
      const { options, correctIndex } = rotatePickOptions(
        ts.correctiveMeasure,
        [
          'Ignore the deviation and double the sample mass in the final formula',
          'Heat the reaction vessel directly over an open Bunsen flame to accelerate completion',
          'Substitute distilled water with tap water to maintain ionic strength'
        ],
        `ts_${entry.id}`
      );
      pushUnique({
        ...baseInfo,
        id: `p56_trouble_${entry.id}`,
        dedupeKey: `${entry.id}:trouble:${normKey(ts.error)}`,
        recommendedSection: 'troubleshooting',
        category: 'troubleshooting',
        component: 'procedure',
        format: 'procedure_decision',
        difficulty: 'difficult',
        prompt: `During "${master.title}", a student observes: "${ts.error}". What is the scientifically appropriate corrective action?`,
        hint: `Root cause: ${ts.possibleCause}`,
        answerText: ts.correctiveMeasure,
        explanation: `Cause: ${ts.possibleCause}. Corrective measure: ${ts.correctiveMeasure} (Accuracy impact: ${ts.accuracyImpact}).`,
        options,
        correctIndex,
        source: resolveQuestionSource(master, 'troubleshooting')
      });
    }

    // 6. Precautions & Safety Decision
    const safetyList = [
      ...master.criticalPrecautions,
      ...master.chemicalHandling,
      ...master.biologicalSafety
    ];
    if (safetyList.length > 0) {
      const precaution = safetyList[0];
      const { options, correctIndex } = rotatePickOptions(
        precaution,
        [
          'Mouth-pipette concentrated reagents rapidly to avoid atmospheric moisture absorption',
          'Discard heavy-metal or organic solvent residues directly into the general municipal sink',
          'Skip blank calibration whenever freshly prepared stock reagents are used'
        ],
        `safe_${entry.id}`
      );
      pushUnique({
        ...baseInfo,
        id: `p56_safety_${entry.id}`,
        dedupeKey: `${entry.id}:safety:${normKey(precaution)}`,
        recommendedSection: 'safety',
        category: 'precautions_safety',
        component: 'procedure',
        format: 'procedure_decision',
        difficulty: 'easy',
        prompt: `Which mandatory laboratory safety precaution applies directly to "${master.title}"?`,
        hint: `Focus on ${master.wasteDisposal[0] || 'reagent handling, sterility, or volumetric calibration safety'}.`,
        answerText: precaution,
        explanation: `${precaution}. Waste disposal protocol: ${master.wasteDisposal[0] || 'Segregate and neutralize lab waste per institutional SOP.'}`,
        options,
        correctIndex,
        source: resolveQuestionSource(master, 'safety')
      });
    }

    // 7. Result Interpretation, Applications & Pharmaceutical Significance
    if (master.expectedReferenceRange && master.interpretationGuidance) {
      const correctInterp = `${master.expectedReferenceRange} — ${master.interpretationGuidance}`;
      const { options, correctIndex } = rotatePickOptions(
        master.expectedReferenceRange,
        [
          'Any reading below 10% of nominal value indicates complete pharmacopoeial compliance',
          'Results are valid only if all blank trials yield zero absorbance and zero mass',
          'Qualitative visual color change alone replaces quantitative endpoint standardization'
        ],
        `res_${entry.id}`
      );
      pushUnique({
        ...baseInfo,
        id: `p56_result_${entry.id}`,
        dedupeKey: `${entry.id}:result:${normKey(master.expectedReferenceRange)}`,
        recommendedSection: 'result',
        category: 'result_interpretation',
        component: 'result_interpretation',
        format: 'mcq',
        difficulty: 'moderate',
        prompt: `Which acceptance range or benchmark governs result interpretation for "${master.title}"?`,
        hint: master.resultFormatTemplate,
        answerText: correctInterp,
        explanation: `${master.interpretationGuidance} Significance: ${master.scientificSignificance}`,
        options,
        correctIndex,
        source: resolveQuestionSource(master, 'result')
      });
    }

    if (master.pharmaceuticalSignificance && master.applications.length > 0) {
      pushUnique({
        ...baseInfo,
        id: `p56_sig_${entry.id}`,
        dedupeKey: `${entry.id}:sig:${normKey(master.pharmaceuticalSignificance)}`,
        recommendedSection: 'theory',
        category: entry.id.endsWith('a') || entry.id.endsWith('1') ? 'pharmaceutical_significance' : 'applications',
        component: 'viva',
        format: 'viva_qa',
        difficulty: 'moderate',
        prompt: `Explain the pharmaceutical significance and practical laboratory/industrial applications of "${master.title}".`,
        hint: `Consider quality control, clinical diagnostics, or formulation stability (${master.applications[0]}).`,
        answerText: `${master.pharmaceuticalSignificance} Key applications: ${master.applications.join('; ')}.`,
        explanation: `${master.pharmaceuticalSignificance} Applications include: ${master.applications.join('; ')}.`,
        source: resolveQuestionSource(master, 'theory')
      });
    }

    // 8. P5.3 Image-Based Spotting Questions (linked authentic visuals + built-in plates)
    const linkedVisuals = linksByPractical.get(entry.id) || [];
    const candidateVisualIds = Array.from(
      new Set([
        ...linkedVisuals.map((l) => l.visualId),
        ...master.visualReferenceIds
      ])
    );

    for (const vid of candidateVisualIds) {
      const visual = visualMap.get(vid);
      if (!visual || !visual.assetUrl) continue;
      const link = linkedVisuals.find((l) => l.visualId === vid);
      if (link?.computedQcStatuses.includes('Incorrect or Unrelated')) continue;

      const annotations = getVerifiedAnnotationsForPracticalVisual(visual, link);
      const academicSubj = visual.academicSubjectId ? ACADEMIC_SUBJECTS[visual.academicSubjectId] : undefined;
      const acceptAnswers = Array.from(
        new Set(
          [
            visual.title,
            academicSubj?.identification.primaryName,
            ...(academicSubj?.identification.commonNames || []),
            ...(visual.equipment || []),
            ...(visual.tags.slice(0, 4))
          ].filter((x): x is string => Boolean(x && x.trim().length >= 3))
        )
      );

      const { options, correctIndex } = rotatePickOptions(
        visual.title,
        allVisualTitles.filter((t) => t !== visual.title),
        `spot_${entry.id}_${vid}`
      );

      pushUnique({
        ...baseInfo,
        id: `p56_spot_${entry.id}_${vid}`,
        dedupeKey: `${entry.id}:spotting:${vid}`,
        recommendedSection: 'setup',
        category: visual.category === 'apparatus' ? 'apparatus_id' : 'instrument_id',
        component: 'spotting',
        format: 'spotting',
        difficulty: annotations.length > 0 ? 'moderate' : 'easy',
        prompt: `Identify the scientific ${mapTemplateToSpottingCategory(visual, link).toLowerCase()} shown in this plate and state its role in "${master.title}".`,
        hint: `Domain: ${mapTemplateToSpottingCategory(visual, link)}. Key features: ${annotations.slice(0, 3).map((a) => a.label).join(', ') || visual.tags.slice(0, 3).join(', ')}.`,
        answerText: visual.title,
        explanation: `${visual.caption} ${visual.description}`.trim(),
        options,
        correctIndex,
        spotting: {
          visualId: visual.id,
          imageUrl: visual.assetUrl,
          title: visual.title,
          specimenCategory: mapTemplateToSpottingCategory(visual, link),
          acceptAnswers,
          options,
          correctOptionIndex: correctIndex,
          annotations,
          labeledByDefault: false,
          attribution: visual.attribution || 'PharmaLab Scientific Reference',
          license: visual.license || 'PharmaLab Curriculum Resource',
          sourceName: visual.sourceName || 'PharmaLab Visual Library'
        },
        source: link?.textbookPageRef?.bookId
          ? {
              tier: 'uploaded_pdf',
              citation: `${link.textbookPageRef.bookTitle}${link.textbookPageRef.pageNumber ? `, p. ${link.textbookPageRef.pageNumber}` : ''}`,
              isReconstructed: false,
              bookId: link.textbookPageRef.bookId,
              pageNumber: link.textbookPageRef.pageNumber || null
            }
          : {
              tier: 'verified_practical_content',
              citation: `${visual.sourceName} — ${visual.attribution}`,
              isReconstructed: false
            }
      });
    }
  }

  // 9. P5.4 Simulation-Derived Calculation Examination, Setup & Observation/Interpretation Questions
  for (const simSpec of PRACTICAL_SIMULATION_CATALOG) {
    const entry = entryById.get(simSpec.catalogEntryId);
    if (!entry) continue;
    const savedRec =
      savedMaster[entry.id] ||
      (entry.existingExperimentId ? savedMaster[entry.existingExperimentId] : undefined) ||
      null;
    const master = buildStandardizedPracticalFromAuditEntry(entry, savedRec);
    const nb =
      notebooks[master.experimentId] ||
      notebooks[entry.id] ||
      null;
    const inNotebook = Boolean(nb && nb.completionStatus !== 'not_started');

    const baseInfo = {
      catalogEntryId: entry.id,
      experimentId: master.experimentId,
      experimentTitle: master.title,
      semesterId: entry.semesterId,
      semesterLabel: entry.semesterLabel,
      subjectCode: entry.subjectCode,
      subjectTitle: entry.subjectTitle,
      inStudentNotebook: inNotebook
    };

    // 9a. Quantitative Calculation Examination Questions (default + alternate consistent parameter set)
    const isCodeBasedNonNumeric =
      simSpec.calculationSpec.kind === 'organic_functional_test' ||
      simSpec.calculationSpec.kind === 'abo_blood_group' ||
      simSpec.calculationSpec.kind === 'gram_stain_outcome';

    if (!isCodeBasedNonNumeric) {
      const variants: Array<{ tag: string; diff: PracticalExamDifficulty; params: Record<string, ParameterValue> }> = [
        { tag: 'std', diff: 'moderate', params: getDefaultSimParams(simSpec, 'guided') }
      ];
      const alt = buildAltCalcParams(simSpec);
      if (alt) {
        variants.push({ tag: 'alt', diff: 'difficult', params: alt });
      }

      variants.forEach((v) => {
        const simRun = runPracticalSimulation(simSpec, v.params);
        const verification = verifyStudentCalculation(simSpec, simRun, null, 'guided');
        const givenParameters = [
          ...simSpec.parameters.map((p) => ({
            label: p.label,
            value: String(simRun.clampedParams[p.id] ?? p.defaultValue),
            unit: p.unit
          })),
          ...simRun.metrics
            .filter((m) => ['titer', 'vScn', 'abs', 'theo', 'actual', 'netAsh', 'naoh'].includes(m.key))
            .map((m) => ({
              label: m.label,
              value: String(m.numericValue ?? m.value),
              unit: m.unit || ''
            }))
        ];

        const stepSummary = verification.intermediateSteps
          .map((s) => `${s.label}: ${s.expression} = ${s.value}`)
          .join(' | ');

        pushUnique({
          ...baseInfo,
          id: `p56_calc_${simSpec.id}_${v.tag}`,
          dedupeKey: `${entry.id}:calc:${simSpec.id}:${v.tag}`,
          recommendedSection: 'calculations',
          category: 'calculation',
          component: 'calculation',
          format: 'calculation',
          difficulty: v.diff,
          prompt: `${simSpec.calculationSpec.prompt} (${simSpec.shortTitle} — ${v.tag === 'alt' ? 'Alternate Dataset' : 'Standard Dataset'})`,
          hint: simSpec.calculationSpec.hints[0] || `Apply ${simSpec.calculationSpec.formulaDisplay}`,
          answerText: verification.expectedFormatted,
          explanation: `${stepSummary}. Formula: ${simSpec.calculationSpec.formulaDisplay}.`,
          calculation: {
            simulationId: simSpec.id,
            calculationKind: simSpec.calculationSpec.kind,
            formulaDisplay: simSpec.calculationSpec.formulaDisplay,
            variableDefinitions: simSpec.calculationSpec.variableDefinitions,
            givenParameters,
            simParams: simRun.clampedParams,
            targetLabel: simSpec.calculationSpec.targetLabel,
            targetUnit: simSpec.calculationSpec.targetUnit,
            tolerancePct: simSpec.calculationSpec.tolerancePct,
            mistakeGuidance:
              simSpec.calculationSpec.hints[1] ||
              simSpec.calculationSpec.hints[0] ||
              'Check stoichiometric equivalence factors, dilution multipliers, and unit conversions.'
          },
          source: resolveQuestionSource(master, 'calculations')
        });
      });
    }

    // 9b. Observation & Result Interpretation Prompts from P5.4 Simulation
    simSpec.interpretationPrompts.forEach((ip) => {
      const isObs = /observation|turbid|precipit|color|stain|agglutin|graph|curve|flux|absorbance/i.test(
        ip.question
      );
      pushUnique({
        ...baseInfo,
        id: `p56_sim_interp_${simSpec.id}_${ip.id}`,
        dedupeKey: `${entry.id}:interp:${normKey(ip.question)}`,
        recommendedSection: isObs ? 'observations' : 'result',
        category: isObs ? 'observation' : 'result_interpretation',
        component: isObs ? 'observation' : 'result_interpretation',
        format: 'mcq',
        difficulty: simSpec.difficulty === 'advanced' ? 'difficult' : 'moderate',
        prompt: ip.question,
        hint: ip.progressiveHint,
        answerText: ip.options[ip.correctIndex] || '',
        explanation: ip.explanation,
        options: ip.options,
        correctIndex: ip.correctIndex,
        source: resolveQuestionSource(master, isObs ? 'observations' : 'result')
      });
    });

    // 9c. Procedural Mistake / Setup Distractor Decision from P5.4 Simulation
    const setupPool = [...(simSpec.apparatusPool || []), ...(simSpec.reagentPool || [])];
    const wrongSetup = setupPool.find((item) => !item.isRequired);
    const reqSetup = setupPool.find((item) => item.isRequired);
    if (wrongSetup && reqSetup) {
      const { options, correctIndex } = rotatePickOptions(
        wrongSetup.label,
        setupPool.filter((i) => i.isRequired).map((i) => i.label),
        `wrong_setup_${simSpec.id}`
      );
      pushUnique({
        ...baseInfo,
        id: `p56_sim_mistake_${simSpec.id}`,
        dedupeKey: `${entry.id}:wrong_setup:${normKey(wrongSetup.label)}`,
        recommendedSection: 'setup',
        category: wrongSetup.category === 'reagent' ? 'reagent_id' : 'apparatus_id',
        component: 'procedure',
        format: 'procedure_decision',
        difficulty: 'moderate',
        prompt: `Which of the following items is INCORRECT or UNSUITABLE for setting up "${simSpec.title}"?`,
        hint: `Identify the distractor whose use would contaminate, interfere with, or invalidate ${simSpec.shortTitle}.`,
        answerText: wrongSetup.label,
        explanation: `${wrongSetup.label} is unsuitable: ${wrongSetup.reasonIfWrongOrMissing}`,
        options,
        correctIndex,
        source: resolveQuestionSource(master, 'setup')
      });
    }
  }

  // 10. Academic Subject MCQs linked through built-in visual plates (no orphan items)
  for (const visual of visualItems) {
    if (!visual.academicSubjectId) continue;
    const subj = ACADEMIC_SUBJECTS[visual.academicSubjectId];
    if (!subj || subj.mcqs.length === 0) continue;
    const linked = visualLinks.find((l) => l.visualId === visual.id);
    const linkedEntry =
      (linked && entryById.get(linked.practicalCatalogId)) ||
      PRACTICAL_CATALOG_ENTRIES.find((e) => e.linkedVisualIds.includes(visual.id));
    if (!linkedEntry) continue;

    subj.mcqs.forEach((mcq) => {
      pushUnique({
        catalogEntryId: linkedEntry.id,
        experimentId: linkedEntry.existingExperimentId || linkedEntry.id,
        experimentTitle: linkedEntry.syllabusExperimentTitle,
        semesterId: linkedEntry.semesterId,
        semesterLabel: linkedEntry.semesterLabel,
        subjectCode: linkedEntry.subjectCode,
        subjectTitle: linkedEntry.subjectTitle,
        inStudentNotebook: Boolean(notebooks[linkedEntry.existingExperimentId || linkedEntry.id]),
        id: `p56_acad_mcq_${visual.id}_${mcq.id}`,
        dedupeKey: `${linkedEntry.id}:acad_mcq:${normKey(mcq.question)}`,
        recommendedSection: 'theory',
        category: 'principle_theory',
        component: 'viva',
        format: 'mcq',
        difficulty: 'moderate',
        prompt: mcq.question,
        hint: subj.examKeyPoints[0] || visual.caption,
        answerText: mcq.options[mcq.correctIndex] || '',
        explanation: mcq.explanation,
        options: mcq.options,
        correctIndex: mcq.correctIndex,
        source: {
          tier: 'verified_practical_content',
          citation: `${subj.identification.taxonomyOrCode} — ${subj.identification.primaryName}`,
          isReconstructed: false
        }
      });
    });
  }

  return questions;
}

export function evaluateSpottingAnswer(
  question: PracticalExamQuestion,
  typedInput: string,
  selectedOptionIndex?: number | null
): { isCorrect: boolean; feedback: string } {
  const sp = question.spotting;
  if (!sp) return { isCorrect: false, feedback: 'Spotting payload missing.' };

  if (typeof selectedOptionIndex === 'number' && selectedOptionIndex >= 0) {
    const isCorrect = selectedOptionIndex === sp.correctOptionIndex;
    return {
      isCorrect,
      feedback: isCorrect
        ? `Correct identification: ${sp.title}.`
        : `Incorrect selection. Expected: ${sp.title}.`
    };
  }

  const normUser = normKey(typedInput);
  if (!normUser || normUser.length < 3) {
    return {
      isCorrect: false,
      feedback: 'Enter an apparatus/specimen name or select one of the options before submitting.'
    };
  }

  const matched = sp.acceptAnswers.some((ans) => {
    const normAns = normKey(ans);
    if (!normAns) return false;
    if (normUser === normAns) return true;
    if (normAns.includes(normUser) && normUser.length >= 5) return true;
    if (normUser.includes(normAns) && normAns.length >= 5) return true;
    // Key-token overlap >= 60%
    const uToks = new Set(normUser.split(' ').filter((t) => t.length >= 3));
    const aToks = normAns.split(' ').filter((t) => t.length >= 3);
    if (aToks.length === 0) return false;
    const hits = aToks.filter((t) => uToks.has(t)).length;
    return hits / aToks.length >= 0.65;
  });

  return {
    isCorrect: matched,
    feedback: matched
      ? `Correct identification! Matched "${sp.title}".`
      : `Not matched. Expected identification: "${sp.title}".`
  };
}

export function evaluateProcedureOrder(
  question: PracticalExamQuestion,
  submittedOrder: number[]
): { isCorrect: boolean; exactPositions: number; totalSteps: number; feedback: string } {
  const proc = question.procedureOrder;
  if (!proc) {
    return { isCorrect: false, exactPositions: 0, totalSteps: 0, feedback: 'Procedure data missing.' };
  }
  const total = proc.canonicalSteps.length;
  let exact = 0;
  for (let i = 0; i < total; i++) {
    if (submittedOrder[i] === i) exact += 1;
  }
  const isCorrect = exact === total;
  return {
    isCorrect,
    exactPositions: exact,
    totalSteps: total,
    feedback: isCorrect
      ? `All ${total} procedural steps are in the exact scientific sequence.`
      : `${exact}/${total} steps are in their exact position. Review the chronological bench sequence below.`
  };
}

export function evaluateExamCalculationQuestion(
  question: PracticalExamQuestion,
  rawStudentInput: string | number | null | undefined,
  mode: 'practice' | 'exam' = 'practice'
): CalculationVerificationResult | null {
  if (!question.calculation) return null;
  const spec = PRACTICAL_SIMULATION_CATALOG.find(
    (s) => s.id === question.calculation!.simulationId
  );
  if (!spec) return null;
  const simRun = runPracticalSimulation(spec, question.calculation.simParams);
  return verifyStudentCalculation(
    spec,
    simRun,
    rawStudentInput,
    mode === 'exam' ? 'assessment' : 'guided'
  );
}

export function buildMockExamQuestions(
  bank: PracticalExamQuestion[],
  config: MockExamConfig,
  persistedState?: PracticalExamPersistedState
): PracticalExamQuestion[] {
  const stats = persistedState?.questionStats || {};
  let filtered = bank.filter((q) => {
    if (config.semesterId !== 'all' && q.semesterId !== config.semesterId) return false;
    if (config.subjectCode !== 'all' && q.subjectCode !== config.subjectCode) return false;
    if (config.catalogEntryId !== 'all' && q.catalogEntryId !== config.catalogEntryId) return false;
    if (config.difficulty !== 'all' && q.difficulty !== config.difficulty) return false;
    if (config.components.length > 0 && !config.components.includes(q.component)) return false;
    return true;
  });

  if (config.mode === 'revision') {
    const revisionOnly = filtered.filter((q) => {
      const st = stats[q.id];
      if (!st) return false;
      return st.incorrectCount > 0 || st.skippedCount > 0 || st.flaggedDifficult;
    });
    if (revisionOnly.length > 0) {
      filtered = revisionOnly;
    }
  }

  // Deterministic but varied ordering prioritizing notebook-active and component balance
  const ordered = [...filtered].sort((a, b) => {
    if (config.mode === 'revision') {
      const sa = stats[a.id];
      const sb = stats[b.id];
      const scoreA = (sa?.incorrectCount || 0) * 3 + (sa?.flaggedDifficult ? 2 : 0) + (sa?.skippedCount || 0);
      const scoreB = (sb?.incorrectCount || 0) * 3 + (sb?.flaggedDifficult ? 2 : 0) + (sb?.skippedCount || 0);
      if (scoreB !== scoreA) return scoreB - scoreA;
    }
    const nbDiff = Number(b.inStudentNotebook) - Number(a.inStudentNotebook);
    if (nbDiff !== 0) return nbDiff;
    return deterministicHash(a.id + config.title) - deterministicHash(b.id + config.title);
  });

  // Spread across selected components when multiple components are enabled
  if (config.components.length > 1 && ordered.length > config.questionCount) {
    const byComp = new Map<PracticalExamComponent, PracticalExamQuestion[]>();
    for (const c of config.components) byComp.set(c, []);
    for (const q of ordered) {
      const bucket = byComp.get(q.component);
      if (bucket) bucket.push(q);
    }
    const picked: PracticalExamQuestion[] = [];
    let round = 0;
    while (picked.length < config.questionCount) {
      let addedThisRound = false;
      for (const c of config.components) {
        const bucket = byComp.get(c) || [];
        if (round < bucket.length && picked.length < config.questionCount) {
          picked.push(bucket[round]);
          addedThisRound = true;
        }
      }
      if (!addedThisRound) break;
      round += 1;
    }
    return picked;
  }

  return ordered.slice(0, config.questionCount);
}
