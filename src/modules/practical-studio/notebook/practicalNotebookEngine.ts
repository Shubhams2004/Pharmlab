import { PRACTICAL_CATALOG_ENTRIES } from '../../coverage-analyzer/practicalCatalog';
import { PracticalCatalogEntry } from '../../coverage-analyzer/practicalTypes';
import { buildStandardizedPracticalFromAuditEntry } from '../practicalReconstructionEngine';
import { PRACTICAL_TEMPLATES } from '../practicalTemplates';
import { getSimulationsForCatalogEntry } from '../simulation/practicalSimulationCatalog';
import {
  PracticalSimulationProgressRecord,
  PracticalSimulationSpec
} from '../simulation/practicalSimulationTypes';
import {
  ObservationRow,
  StandardizedPracticalRecord,
  StudentPracticalNotebook
} from '../types';
import {
  DigitalPracticalNotebookRecord,
  NotebookCalculationRecord,
  NotebookCompletionEvaluation,
  NotebookObservationEntry,
  NotebookRecordStatus,
  NotebookRevisionSnapshot,
  NotebookSectionOverrides
} from './practicalNotebookTypes';

export const MAX_NOTEBOOK_REVISIONS = 10;

function numVal(inputs: Record<string, string>, key: string, fallback: number): number {
  const raw = inputs[key];
  if (raw === undefined || String(raw).trim() === '') return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function computeAutoCalculationPreview(
  mode: StandardizedPracticalRecord['calculatorMode'],
  inputs: Record<string, string>
): { label: string; value: string; detail: string } {
  switch (mode) {
    case 'percentage_assay': {
      const titer = numVal(inputs, 'titerMl', 24.5);
      const actualN = numVal(inputs, 'actualN', 0.985);
      const nominalN = Math.max(0.0001, numVal(inputs, 'nominalN', 1.0));
      const eqFactor = numVal(inputs, 'eqFactor', 0.053);
      const sampleWt = Math.max(0.0001, numVal(inputs, 'sampleWt', 1.32));
      const assayPct = (titer * actualN * eqFactor * 100) / (sampleWt * nominalN);
      return {
        label: 'Volumetric % Assay Result',
        value: `${assayPct.toFixed(2)} % w/w`,
        detail: `Active mass = ${(titer * (actualN / nominalN) * eqFactor).toFixed(4)} g across ${sampleWt} g sample.`
      };
    }
    case 'alligation_dilution': {
      const high = numVal(inputs, 'highPct', 95);
      const low = numVal(inputs, 'lowPct', 0);
      const target = numVal(inputs, 'targetPct', 70);
      const totalVol = Math.max(1, numVal(inputs, 'totalVol', 100));
      if (target < Math.min(high, low) || target > Math.max(high, low) || high === low) {
        return {
          label: 'Alligation Check',
          value: 'Target % out of range',
          detail: 'Target concentration must lie strictly between High % and Low %.'
        };
      }
      const partsHigh = Math.abs(target - low);
      const partsLow = Math.abs(high - target);
      const totalParts = partsHigh + partsLow;
      const volHigh = (partsHigh / totalParts) * totalVol;
      const volLow = (partsLow / totalParts) * totalVol;
      return {
        label: 'Alligation Alternate Proportions',
        value: `${volHigh.toFixed(2)} mL (High) + ${volLow.toFixed(2)} mL (Low)`,
        detail: `Ratio ${partsHigh.toFixed(2)} : ${partsLow.toFixed(2)} (${totalParts.toFixed(2)} parts) for ${totalVol} mL.`
      };
    }
    case 'stomatal_index': {
      const S = Math.max(0, numVal(inputs, 'stomataS', 18));
      const E = Math.max(1, numVal(inputs, 'epidermalE', 102));
      const si = (S / (E + S)) * 100;
      return {
        label: 'Quantitative Leaf Constant',
        value: `${si.toFixed(2)} %`,
        detail: `S = ${S}, E = ${E}, Total cells (E + S) = ${E + S}.`
      };
    }
    case 'percentage_yield': {
      const reactantMass = Math.max(0.0001, numVal(inputs, 'reactantMass', 10));
      const mwReactant = Math.max(0.01, numVal(inputs, 'mwReactant', 78));
      const mwProduct = Math.max(0.01, numVal(inputs, 'mwProduct', 78));
      const stoichRatio = Math.max(0.01, numVal(inputs, 'stoichRatio', 1));
      const actualYield = Math.max(0, numVal(inputs, 'actualYield', 8.2));
      const theoretical = (reactantMass / mwReactant) * stoichRatio * mwProduct;
      const pctYield = theoretical > 0 ? (actualYield / theoretical) * 100 : 0;
      return {
        label: 'Stoichiometric % Practical Yield',
        value: `${pctYield.toFixed(2)} % Yield`,
        detail: `Theoretical = ${theoretical.toFixed(3)} g · Actual = ${actualYield.toFixed(3)} g.`
      };
    }
    case 'swelling_ash_qc': {
      const sampleWt = Math.max(0.0001, numVal(inputs, 'sampleWt', 2.0));
      const crucibleWt = numVal(inputs, 'crucibleWt', 18.42);
      const postDryWt = numVal(inputs, 'postDryWt', 18.61);
      const residue = Math.max(0, postDryWt - crucibleWt);
      const pct = (residue / sampleWt) * 100;
      return {
        label: 'Gravimetric Ash / Extractive Value',
        value: `${pct.toFixed(2)} % w/w`,
        detail: `Net residue = ${residue.toFixed(4)} g from ${sampleWt} g sample.`
      };
    }
    case 'arrhenius_t90': {
      const k1 = Math.max(1e-8, numVal(inputs, 'k1', 0.0042));
      const t1C = numVal(inputs, 't1C', 60);
      const t2C = numVal(inputs, 't2C', 25);
      const eaKj = numVal(inputs, 'eaKj', 65);
      const R = 8.314;
      const k2 = k1 * Math.exp(((eaKj * 1000) / R) * (1 / (t1C + 273.15) - 1 / (t2C + 273.15)));
      const t90 = k2 > 0 ? 0.105 / k2 : 0;
      return {
        label: 'Arrhenius Shelf-Life (t90)',
        value: `${t90.toFixed(1)} days at ${t2C}°C`,
        detail: `k(${t2C}°C) = ${k2.toExponential(3)} day⁻¹ with Ea = ${eaKj} kJ/mol.`
      };
    }
    case 'hemocytometry_rbc_wbc': {
      const cells = Math.max(0, numVal(inputs, 'cellsCounted', 420));
      const dilution = Math.max(1, numVal(inputs, 'dilution', 200));
      const areaMm2 = Math.max(0.01, numVal(inputs, 'areaMm2', 0.2));
      const depthMm = Math.max(0.01, numVal(inputs, 'depthMm', 0.1));
      const countPerMm3 = (cells * dilution) / (areaMm2 * depthMm);
      return {
        label: 'Neubauer Chamber Cell Count',
        value: `${Math.round(countPerMm3).toLocaleString()} cells/mm³`,
        detail: `(${countPerMm3.toExponential(2)} cells/µL) across ${areaMm2} mm² × ${depthMm} mm depth.`
      };
    }
    case 'limit_test_ppm': {
      const sampleWtG = Math.max(0.001, numVal(inputs, 'sampleWtG', 1.0));
      const stdVolMl = Math.max(0, numVal(inputs, 'stdVolMl', 1.0));
      const stdConcUgPerMl = Math.max(0, numVal(inputs, 'stdConcUgPerMl', 10));
      const ppm = (stdVolMl * stdConcUgPerMl) / sampleWtG;
      return {
        label: 'Pharmacopoeial Impurity Limit',
        value: `${ppm.toFixed(1)} ppm (${(ppm / 10000).toFixed(4)} %)`,
        detail: `Equivalent to ${(stdVolMl * stdConcUgPerMl).toFixed(1)} µg ion in ${sampleWtG} g sample.`
      };
    }
    default:
      return {
        label: 'Manual / Quantitative Calculation',
        value: '',
        detail: 'Record experimental readings, equation substitution, and verified units manually.'
      };
  }
}

export function buildDefaultSectionsFromMaster(
  master: StandardizedPracticalRecord
): NotebookSectionOverrides {
  const reqParts: string[] = [];
  if (master.apparatusAndInstruments.length > 0) {
    reqParts.push('### Apparatus & Instruments\n' + master.apparatusAndInstruments.map((i) => `- ${i}`).join('\n'));
  }
  if (master.chemicalsAndReagents.length > 0) {
    reqParts.push('### Chemicals & Reagents\n' + master.chemicalsAndReagents.map((i) => `- ${i}`).join('\n'));
  }
  if (master.materialsOrSpecimens.length > 0) {
    reqParts.push('### Materials & Specimens\n' + master.materialsOrSpecimens.map((i) => `- ${i}`).join('\n'));
  }

  const procParts: string[] = [];
  if (master.preparationSteps.length > 0) {
    procParts.push('### Preparation\n' + master.preparationSteps.map((s, idx) => `${idx + 1}. ${s}`).join('\n'));
  }
  if (master.executionSteps.length > 0) {
    procParts.push('### Execution Procedure\n' + master.executionSteps.map((s, idx) => `${idx + 1}. ${s}`).join('\n'));
  }

  const precParts = [
    ...master.criticalPrecautions,
    ...master.chemicalHandling,
    ...master.biologicalSafety,
    ...master.instrumentPrecautions,
    ...master.wasteDisposal
  ];

  const vivaText = master.vivaQuestions
    .slice(0, 6)
    .map((v, i) => `${i + 1}. [${v.category}] ${v.question}\n   Answer: ${v.answer}`)
    .join('\n\n');

  const refParts: string[] = [];
  if (master.officialSyllabusRef) refParts.push(`Syllabus: ${master.officialSyllabusRef}`);
  master.pharmacopoeialRefs.forEach((p) => refParts.push(`Pharmacopoeia: ${p}`));
  master.textbooks.forEach((t) => refParts.push(`Textbook: ${t}`));
  master.labManuals.forEach((l) => refParts.push(`Lab Manual: ${l}`));
  master.uploadedPdfLinks.forEach((pdf) =>
    refParts.push(`Uploaded PDF: ${pdf.bookTitle} (p. ${pdf.pageNumber})`)
  );

  return {
    experimentDate: new Date().toISOString().slice(0, 10),
    aim: master.aim,
    principle: [master.scientificPrinciple, master.detailedTheory].filter(Boolean).join('\n\n'),
    requirementsText: reqParts.join('\n\n'),
    procedureText: procParts.join('\n\n'),
    interpretation: [master.interpretationGuidance, master.scientificSignificance]
      .filter(Boolean)
      .join('\n\n'),
    precautionsText: precParts.map((p) => `- ${p}`).join('\n'),
    vivaPrepNotes: vivaText,
    referencesText: refParts.map((r) => `- ${r}`).join('\n'),
    personalNotes: ''
  };
}

export function resolveEffectiveSections(
  record: DigitalPracticalNotebookRecord,
  master: StandardizedPracticalRecord
): NotebookSectionOverrides {
  const defaults = buildDefaultSectionsFromMaster(master);
  return {
    experimentDate: record.sectionOverrides.experimentDate ?? defaults.experimentDate,
    aim: record.sectionOverrides.aim ?? defaults.aim,
    principle: record.sectionOverrides.principle ?? defaults.principle,
    requirementsText: record.sectionOverrides.requirementsText ?? defaults.requirementsText,
    procedureText: record.sectionOverrides.procedureText ?? defaults.procedureText,
    interpretation: record.sectionOverrides.interpretation ?? defaults.interpretation,
    precautionsText: record.sectionOverrides.precautionsText ?? defaults.precautionsText,
    vivaPrepNotes: record.sectionOverrides.vivaPrepNotes ?? defaults.vivaPrepNotes,
    referencesText: record.sectionOverrides.referencesText ?? defaults.referencesText,
    personalNotes:
      record.sectionOverrides.personalNotes !== undefined
        ? record.sectionOverrides.personalNotes
        : record.studentNotes || ''
  };
}

function legacyRowToRichEntry(row: ObservationRow): NotebookObservationEntry {
  const vals = row.values || {};
  const isSim =
    vals._origin === 'simulated' ||
    row.id.startsWith('sim_sync_') ||
    row.trialLabel.toLowerCase().includes('[sim');
  return {
    id: row.id,
    trialLabel: row.trialLabel,
    values: Object.fromEntries(
      Object.entries(vals)
        .filter(([k]) => !k.startsWith('_'))
        .map(([k, v]) => [k, String(v ?? '')])
    ),
    origin: isSim ? 'simulated' : 'student_entered',
    sourceSimulationTitle: vals._simulation ? String(vals._simulation) : undefined,
    conditions: vals._conditions ? String(vals._conditions) : '',
    recordedAt: vals._recordedAt ? String(vals._recordedAt) : new Date().toISOString().slice(0, 16).replace('T', ' '),
    unitsNote: vals._unitsNote ? String(vals._unitsNote) : '',
    rowNotes: vals._rowNotes ? String(vals._rowNotes) : ''
  };
}

export function richEntriesToLegacyRows(entries: NotebookObservationEntry[]): ObservationRow[] {
  return entries.map((e) => {
    const packed: Record<string, string> = { ...e.values };
    if (e.origin === 'simulated') packed._origin = 'simulated';
    if (e.sourceSimulationTitle) packed._simulation = e.sourceSimulationTitle;
    if (e.conditions) packed._conditions = e.conditions;
    if (e.recordedAt) packed._recordedAt = e.recordedAt;
    if (e.unitsNote) packed._unitsNote = e.unitsNote;
    if (e.rowNotes) packed._rowNotes = e.rowNotes;
    return {
      id: e.id,
      trialLabel: e.trialLabel,
      values: packed
    };
  });
}

function mapLegacyStatusToNotebookStatus(
  raw: StudentPracticalNotebook['completionStatus'],
  hasAnyUserContent: boolean
): NotebookRecordStatus {
  if (raw === 'completed') return 'completed';
  if (raw === 'in_progress') return 'in_progress';
  return hasAnyUserContent ? 'draft' : 'not_started';
}

export function evaluateNotebookCompletion(
  record: DigitalPracticalNotebookRecord,
  master: StandardizedPracticalRecord
): NotebookCompletionEvaluation {
  const template = PRACTICAL_TEMPLATES[master.templateId];
  const effective = resolveEffectiveSections(record, master);

  const reqObs = template.applicableSections.observations;
  const reqCalc = template.applicableSections.calculations;

  const hasObservations =
    record.richObservationRows.length > 0 &&
    record.richObservationRows.some((r) =>
      Object.values(r.values).some((v) => String(v || '').trim().length > 0)
    );

  const hasCalc =
    Object.values(record.calculationRecord.inputs).some((v) => String(v || '').trim().length > 0) ||
    record.calculationRecord.studentEnteredResult.trim().length > 0 ||
    record.calculationRecord.intermediateWork.trim().length > 0;

  const hasProcedureProgress =
    record.completedSteps.length > 0 ||
    record.modifiedSections.includes('procedureText') ||
    effective.procedureText.trim().length > 40;

  const hasResult = record.studentResultText.trim().length >= 8;
  const hasInterpretation =
    record.modifiedSections.includes('interpretation')
      ? effective.interpretation.trim().length >= 10
      : effective.interpretation.trim().length >= 10 && (hasResult || hasObservations);
  const hasDate = Boolean(effective.experimentDate && effective.experimentDate.trim().length >= 8);
  const hasSafetyReviewed = effective.precautionsText.trim().length >= 10;

  const checklist = [
    {
      id: 'date',
      label: 'Experiment date recorded',
      met: hasDate,
      applicable: true
    },
    {
      id: 'procedure',
      label: 'Procedure steps checked or personalized',
      met: hasProcedureProgress && (record.completedSteps.length > 0 || record.modifiedSections.includes('procedureText')),
      applicable: true
    },
    {
      id: 'observations',
      label: 'Observation table rows recorded (bench or imported P5.4 simulation)',
      met: hasObservations,
      applicable: reqObs
    },
    {
      id: 'calculations',
      label: 'Experimental calculations & student result recorded',
      met: hasCalc,
      applicable: reqCalc
    },
    {
      id: 'result',
      label: 'Final practical result written',
      met: hasResult,
      applicable: true
    },
    {
      id: 'interpretation',
      label: 'Interpretation & precautions confirmed',
      met: hasInterpretation && hasSafetyReviewed,
      applicable: true
    }
  ];

  const applicable = checklist.filter((c) => c.applicable);
  const satisfied = applicable.filter((c) => c.met);
  const missingCriteria = applicable.filter((c) => !c.met).map((c) => c.label);
  const readinessPct =
    applicable.length > 0 ? Math.round((satisfied.length / applicable.length) * 100) : 100;

  return {
    applicableCriteriaCount: applicable.length,
    satisfiedCriteriaCount: satisfied.length,
    readinessPct,
    academicallyReady: missingCriteria.length === 0,
    missingCriteria,
    checklist
  };
}

export function hydrateDigitalPracticalNotebook(
  catalogEntry: PracticalCatalogEntry,
  master: StandardizedPracticalRecord,
  existing?: Partial<DigitalPracticalNotebookRecord> | StudentPracticalNotebook | null
): DigitalPracticalNotebookRecord {
  const isV2 = Boolean(existing && 'schemaVersion' in existing && existing.schemaVersion === 2);
  const v2 = isV2 ? (existing as DigitalPracticalNotebookRecord) : null;

  const richRows: NotebookObservationEntry[] = v2?.richObservationRows
    ? v2.richObservationRows
    : (existing?.observationRows || []).map(legacyRowToRichEntry);

  const calcInputs = existing?.calculationInputs || v2?.calculationRecord?.inputs || {};
  const preview = computeAutoCalculationPreview(master.calculatorMode, calcInputs);
  const calcRecord: NotebookCalculationRecord = v2?.calculationRecord
    ? {
        ...v2.calculationRecord,
        inputs: Object.keys(v2.calculationRecord.inputs).length > 0 ? v2.calculationRecord.inputs : calcInputs,
        autoCalculatedLabel: preview.label,
        autoCalculatedValue: preview.value,
        autoCalculatedDetail: preview.detail
      }
    : {
        inputs: calcInputs,
        autoCalculatedLabel: preview.label,
        autoCalculatedValue: preview.value,
        autoCalculatedDetail: preview.detail,
        studentEnteredResult: '',
        studentUnit: master.equations[0]?.units || '',
        intermediateWork: '',
        mistakeCorrectionNote: '',
        verifiedAccuracyPct: null,
        isWithinTolerance: null,
        updatedAt: existing?.updatedAt || Date.now()
      };

  const hasAnyUserContent = Boolean(
    richRows.length > 0 ||
      (existing?.studentResultText || '').trim() ||
      (existing?.studentNotes || '').trim() ||
      (existing?.completedSteps || []).length > 0 ||
      Object.keys(calcInputs).length > 0 ||
      (v2?.modifiedSections || []).length > 0
  );

  const rawStatus: NotebookRecordStatus =
    v2?.notebookStatus ||
    mapLegacyStatusToNotebookStatus(existing?.completionStatus || 'not_started', hasAnyUserContent);

  const baseRecord: DigitalPracticalNotebookRecord = {
    experimentId: master.experimentId,
    recordId: v2?.recordId || `nb_${master.catalogEntryId}`,
    catalogEntryId: catalogEntry.id,
    semesterId: catalogEntry.semesterId,
    semesterLabel: catalogEntry.semesterLabel,
    subjectCode: catalogEntry.subjectCode,
    subjectTitle: catalogEntry.subjectTitle,
    experimentTitle: master.title,
    lastVisitedSection: existing?.lastVisitedSection || 'overview',
    visitedSections: existing?.visitedSections || ['overview'],
    completedSteps: existing?.completedSteps || [],
    observationRows: richEntriesToLegacyRows(richRows),
    calculationInputs: calcRecord.inputs,
    studentResultText: existing?.studentResultText || '',
    studentNotes: existing?.studentNotes || '',
    mcqAnswers: existing?.mcqAnswers || {},
    bookmarked: Boolean(existing?.bookmarked),
    completionStatus:
      rawStatus === 'completed'
        ? 'completed'
        : rawStatus === 'not_started'
        ? 'not_started'
        : 'in_progress',
    notebookStatus: rawStatus,
    completionBasis: v2?.completionBasis || (rawStatus === 'completed' ? 'self_reported' : 'none'),
    academicChecklistPassed: false,
    missingAcademicCriteria: [],
    sectionOverrides: v2?.sectionOverrides || {},
    modifiedSections: v2?.modifiedSections || [],
    richObservationRows: richRows,
    calculationRecord: calcRecord,
    revisions: v2?.revisions || [],
    createdAt: v2?.createdAt || existing?.updatedAt || Date.now(),
    updatedAt: existing?.updatedAt || Date.now(),
    lastSavedAt: v2?.lastSavedAt || existing?.updatedAt || Date.now(),
    schemaVersion: 2
  };

  const evalRes = evaluateNotebookCompletion(baseRecord, master);
  const completionBasis =
    baseRecord.notebookStatus === 'completed'
      ? evalRes.academicallyReady
        ? 'academically_verified'
        : 'self_reported'
      : 'none';

  return {
    ...baseRecord,
    completionBasis,
    academicChecklistPassed: evalRes.academicallyReady,
    missingAcademicCriteria: evalRes.missingCriteria
  };
}

export function computeModifiedSectionKeys(
  overrides: Partial<NotebookSectionOverrides>,
  master: StandardizedPracticalRecord,
  studentResultText: string,
  obsCount: number,
  calc: NotebookCalculationRecord
): string[] {
  const defaults = buildDefaultSectionsFromMaster(master);
  const modified: string[] = [];
  const checkPairs: Array<[keyof NotebookSectionOverrides, string]> = [
    ['experimentDate', 'Experiment Date'],
    ['aim', 'Aim'],
    ['principle', 'Theory & Principle'],
    ['requirementsText', 'Requirements'],
    ['procedureText', 'Procedure'],
    ['interpretation', 'Interpretation'],
    ['precautionsText', 'Precautions'],
    ['vivaPrepNotes', 'Viva Preparation'],
    ['referencesText', 'References'],
    ['personalNotes', 'Personal Notes']
  ];
  for (const [key, label] of checkPairs) {
    const val = overrides[key];
    if (val !== undefined && val !== defaults[key]) {
      modified.push(label);
    }
  }
  if (obsCount > 0) modified.push('Observation Table');
  if (
    calc.studentEnteredResult.trim() ||
    calc.intermediateWork.trim() ||
    Object.values(calc.inputs).some((v) => String(v || '').trim())
  ) {
    modified.push('Calculations');
  }
  if (studentResultText.trim()) modified.push('Result');
  return modified;
}

export function createRevisionSnapshot(
  current: DigitalPracticalNotebookRecord,
  previous: DigitalPracticalNotebookRecord | null,
  summary = 'Manual or milestone notebook revision'
): NotebookRevisionSnapshot {
  const changed: string[] = [];
  if (!previous) {
    changed.push('Initial generated record');
  } else {
    const keys: Array<keyof NotebookSectionOverrides> = [
      'experimentDate',
      'aim',
      'principle',
      'requirementsText',
      'procedureText',
      'interpretation',
      'precautionsText',
      'vivaPrepNotes',
      'referencesText',
      'personalNotes'
    ];
    for (const k of keys) {
      if ((current.sectionOverrides[k] ?? '') !== (previous.sectionOverrides[k] ?? '')) {
        changed.push(k);
      }
    }
    if (
      JSON.stringify(current.richObservationRows) !==
      JSON.stringify(previous.richObservationRows)
    ) {
      changed.push('observationRows');
    }
    if (
      JSON.stringify(current.calculationRecord) !== JSON.stringify(previous.calculationRecord)
    ) {
      changed.push('calculations');
    }
    if (current.studentResultText !== previous.studentResultText) {
      changed.push('studentResultText');
    }
    if (current.notebookStatus !== previous.notebookStatus) {
      changed.push(`status (${current.notebookStatus})`);
    }
  }

  return {
    id: `rev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    savedAt: Date.now(),
    summary,
    changedSections: changed.length > 0 ? changed : ['Saved current workspace state'],
    statusAtRevision: current.notebookStatus,
    snapshot: {
      sectionOverrides: { ...current.sectionOverrides },
      observationRows: current.richObservationRows.map((r) => ({ ...r, values: { ...r.values } })),
      calculationRecord: {
        ...current.calculationRecord,
        inputs: { ...current.calculationRecord.inputs }
      },
      studentResultText: current.studentResultText,
      studentNotes: current.studentNotes
    }
  };
}

export function appendRevisionBounded(
  revisions: NotebookRevisionSnapshot[],
  nextRev: NotebookRevisionSnapshot
): NotebookRevisionSnapshot[] {
  return [nextRev, ...revisions].slice(0, MAX_NOTEBOOK_REVISIONS);
}

export function importP54SimulationIntoNotebook(
  record: DigitalPracticalNotebookRecord,
  simSpec: PracticalSimulationSpec,
  simProgress: PracticalSimulationProgressRecord
): { nextRecord: DigitalPracticalNotebookRecord; importedCount: number } {
  const existingIds = new Set(record.richObservationRows.map((r) => r.id));
  const addedRows: NotebookObservationEntry[] = [];

  for (const obs of simProgress.savedObservations) {
    const rowId = `sim_sync_${obs.id}`;
    if (existingIds.has(rowId)) continue;
    const condText = Object.entries(obs.conditions || {})
      .map(([k, v]) => `${k}=${v}`)
      .join(', ');
    const unitText = Object.entries(obs.units || {})
      .filter(([, u]) => Boolean(u))
      .map(([k, u]) => `${k}: ${u}`)
      .join(', ');

    addedRows.push({
      id: rowId,
      trialLabel: `[Simulated · P5.4] ${simSpec.shortTitle}`,
      values: Object.fromEntries(
        Object.entries(obs.values || {}).map(([k, v]) => [k, String(v ?? '')])
      ),
      origin: 'simulated',
      sourceSimulationId: simSpec.id,
      sourceSimulationTitle: simSpec.shortTitle,
      conditions: condText || undefined,
      recordedAt: new Date(obs.timestamp).toISOString().slice(0, 16).replace('T', ' '),
      unitsNote: unitText || undefined,
      rowNotes: obs.calculatedResult
        ? `Sim calc (${obs.calculatedResult.label}): ${obs.calculatedResult.value} ${obs.calculatedResult.unit}`
        : undefined
    });
  }

  if (addedRows.length === 0) {
    return { nextRecord: record, importedCount: 0 };
  }

  const nextRichRows = [...record.richObservationRows, ...addedRows];
  const latestWithCalc = [...simProgress.savedObservations]
    .reverse()
    .find((o) => o.calculatedResult);

  const nextCalc: NotebookCalculationRecord = latestWithCalc?.calculatedResult
    ? {
        ...record.calculationRecord,
        autoCalculatedLabel: `${latestWithCalc.calculatedResult.label} (P5.4 Sim)`,
        autoCalculatedValue: `${latestWithCalc.calculatedResult.value} ${latestWithCalc.calculatedResult.unit}`.trim(),
        verifiedAccuracyPct: simProgress.bestCalculationAccuracyPct,
        isWithinTolerance: latestWithCalc.calculatedResult.verified ?? null,
        updatedAt: Date.now()
      }
    : record.calculationRecord;

  const nextStatus: NotebookRecordStatus =
    record.notebookStatus === 'not_started' || record.notebookStatus === 'draft'
      ? 'in_progress'
      : record.notebookStatus;

  const nextRecord: DigitalPracticalNotebookRecord = {
    ...record,
    richObservationRows: nextRichRows,
    observationRows: richEntriesToLegacyRows(nextRichRows),
    calculationRecord: nextCalc,
    notebookStatus: nextStatus,
    completionStatus: nextStatus === 'completed' ? 'completed' : 'in_progress',
    updatedAt: Date.now()
  };

  return { nextRecord, importedCount: addedRows.length };
}

export function buildAllResolvedNotebookDocs(
  savedMasterRecords: Record<string, StandardizedPracticalRecord>,
  storedNotebooks: Record<string, StudentPracticalNotebook | DigitalPracticalNotebookRecord>,
  resolveKeyFn: (
    catalogId: string,
    existingExperimentId?: string | null,
    preservedIds?: string[]
  ) => string
): Array<{
  entry: PracticalCatalogEntry;
  master: StandardizedPracticalRecord;
  notebook: DigitalPracticalNotebookRecord;
  effective: NotebookSectionOverrides;
  hasLinkedSims: boolean;
}> {
  return PRACTICAL_CATALOG_ENTRIES.map((entry) => {
    const key = resolveKeyFn(entry.id, entry.existingExperimentId, entry.preservedIds);
    const savedMaster =
      savedMasterRecords[key] ||
      savedMasterRecords[entry.id] ||
      (entry.existingExperimentId ? savedMasterRecords[entry.existingExperimentId] : undefined) ||
      null;
    const master = buildStandardizedPracticalFromAuditEntry(entry, savedMaster);
    const existingNb =
      storedNotebooks[master.experimentId] ||
      storedNotebooks[key] ||
      storedNotebooks[entry.id] ||
      (entry.existingExperimentId ? storedNotebooks[entry.existingExperimentId] : undefined) ||
      null;

    const notebook = hydrateDigitalPracticalNotebook(entry, master, existingNb);
    const effective = resolveEffectiveSections(notebook, master);
    const sims = getSimulationsForCatalogEntry(entry.id);

    return {
      entry,
      master,
      notebook,
      effective,
      hasLinkedSims: sims.length > 0
    };
  });
}
