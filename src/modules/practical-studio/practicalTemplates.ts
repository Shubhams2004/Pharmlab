import { PracticalCatalogEntry } from '../coverage-analyzer/practicalTypes';
import {
  PracticalSectionKey,
  PracticalTemplateDefinition,
  PracticalTemplateId,
  QualityDimensionKey
} from './types';

function makeSections(disabled: PracticalSectionKey[]): Record<PracticalSectionKey, boolean> {
  const all: Record<PracticalSectionKey, boolean> = {
    overview: true,
    theory: true,
    requirements: true,
    setup: true,
    procedure: true,
    observations: true,
    calculations: true,
    result: true,
    safety: true,
    troubleshooting: true,
    viva: true,
    references: true
  };
  disabled.forEach((k) => {
    all[k] = false;
  });
  return all;
}

function makeQuality(disabled: QualityDimensionKey[]): Record<QualityDimensionKey, boolean> {
  const all: Record<QualityDimensionKey, boolean> = {
    academicFoundation: true,
    procedure: true,
    requirements: true,
    observations: true,
    calculations: true,
    results: true,
    safety: true,
    visualResources: true,
    viva: true,
    assessment: true,
    references: true
  };
  disabled.forEach((k) => {
    all[k] = false;
  });
  return all;
}

export const PRACTICAL_TEMPLATES: Record<PracticalTemplateId, PracticalTemplateDefinition> = {
  anatomy_physiology: {
    id: 'anatomy_physiology',
    name: 'Anatomy & Physiology Practical',
    shortLabel: 'Anatomy & Physiology',
    description:
      'Morphological, osteological, microscopic, hematological, and cardiovascular physiological practicals prioritizing specimen identification, clinical ranges, and biosafety.',
    applicableSections: makeSections([]),
    qualityApplicability: makeQuality([]),
    defaultObservationColumns: [
      { key: 'parameter', label: 'Anatomical / Physiological Parameter', unit: '' },
      { key: 'observedValue', label: 'Observed Reading / Finding', unit: '' },
      { key: 'referenceRange', label: 'Normal Physiological Range', unit: '' },
      { key: 'clinicalNote', label: 'Clinical / Functional Inference', unit: '' }
    ],
    defaultCalculationHint:
      'Apply hematological dilution factor (Neubauer chamber volume = 0.1 mm³ per square) or hemodynamic MAP = DBP + 1/3(SBP - DBP) only when quantitative measurements are performed.',
    safetyFocus: 'Lancet/sharps disposal, blood/biological fluid asepsis, and delicate objective-lens microscopy handling.',
    assessmentFocus: 'Specimen/bone landmark identification, physiological curve interpretation, and clinical case correlation.'
  },

  pharm_chemistry_synthesis_limit: {
    id: 'pharm_chemistry_synthesis_limit',
    name: 'Pharmaceutical Chemistry Reactions, Preparations & Limit Tests',
    shortLabel: 'Pharm. Chem & Limit Tests',
    description:
      'Balanced chemical equations, stoichiometric theoretical vs practical % yield, and IP Nessler/Gutzeit impurity comparator practicals.',
    applicableSections: makeSections([]),
    qualityApplicability: makeQuality([]),
    defaultObservationColumns: [
      { key: 'sample', label: 'Test / Standard Tube or Batch', unit: '' },
      { key: 'reagentCondition', label: 'Reagent / Optical / Thermal Condition', unit: '' },
      { key: 'observation', label: 'Turbidity / Stain / Crystal Yield', unit: 'g or ppm' },
      { key: 'inference', label: 'Pharmacopoeial Pass / % Yield', unit: '%' }
    ],
    defaultCalculationHint:
      'Compute % Practical Yield = (Actual Yield / Theoretical Stoichiometric Yield) × 100 or trace impurity ppm limit against IP standard.',
    safetyFocus: 'Corrosive mineral acids, toxic arsine/lead acetate/HgCl2 fume-hood containment, and exothermic neutralization precautions.',
    assessmentFocus: 'Balanced reaction mechanisms, interfering-ion masking chemistry, and IP limit pass/fail tolerances.'
  },

  titration_volumetric: {
    id: 'titration_volumetric',
    name: 'Titrations & Volumetric Analysis',
    shortLabel: 'Volumetric Titration',
    description:
      'Primary-standard titrant standardization, triplicate concordant burette readings, indicator equivalence transition, and % w/w IP monograph assay.',
    applicableSections: makeSections([]),
    qualityApplicability: makeQuality([]),
    defaultObservationColumns: [
      { key: 'trial', label: 'Titration Trial', unit: '' },
      { key: 'initialMl', label: 'Initial Burette Reading', unit: 'mL' },
      { key: 'finalMl', label: 'Final Burette Reading', unit: 'mL' },
      { key: 'titerMl', label: 'Volume Used (V)', unit: 'mL' }
    ],
    defaultCalculationHint:
      '% Assay = (Concordant Vol × Actual Normality × Equivalent Factor × 100) / (Sample Weight × Nominal Normality).',
    safetyFocus: 'Zeroing burette below eye level, never mouth-pipetting acids/alkalis/iodine, and silver nitrate/permanganate stain protection.',
    assessmentFocus: 'Concordancy precision (±0.05 mL), equivalent-weight derivation, blank correction, and indicator pH range.'
  },

  instrumental_analysis: {
    id: 'instrumental_analysis',
    name: 'Instrumental Analysis Practical',
    shortLabel: 'Instrumental Analysis',
    description:
      'UV-Vis spectrophotometry, fluorimetry, nephelometry, electrochemistry, and chromatography with blank calibration and linearity regression.',
    applicableSections: makeSections([]),
    qualityApplicability: makeQuality([]),
    defaultObservationColumns: [
      { key: 'conc', label: 'Standard / Test Concentration', unit: 'µg/mL' },
      { key: 'wavelength', label: 'λmax / Detector Channel', unit: 'nm or mV' },
      { key: 'response', label: 'Absorbance / Peak Area / Response', unit: 'AU or mV·s' },
      { key: 'notes', label: 'Blank-Corrected / RSD Note', unit: '' }
    ],
    defaultCalculationHint:
      'Beer-Lambert A = ε·b·c or Calibration Linear Regression y = mx + c for unknown sample concentration and % label claim.',
    safetyFocus: 'Optical cuvette orientation, UV lamp warm-up, high-pressure HPLC solvent degassing, and electrical grounding.',
    assessmentFocus: 'Calibration R² linearity, blank zeroing errors, solvent cutoff limits, and pharmacopoeial system suitability.'
  },

  pharmacognosy_microscopy: {
    id: 'pharmacognosy_microscopy',
    name: 'Pharmacognosy Identification, Microscopy & QC',
    shortLabel: 'Pharmacognosy & Microscopy',
    description:
      'Macroscopic organoleptic evaluation, powder clearing & diagnostic staining, quantitative leaf constants, eyepiece micrometry, and ash/moisture QC.',
    applicableSections: makeSections([]),
    qualityApplicability: makeQuality([]),
    defaultObservationColumns: [
      { key: 'specimen', label: 'Crude Drug / Microscopical Field', unit: '' },
      { key: 'reagent', label: 'Clearing / Staining Reagent', unit: '' },
      { key: 'measurement', label: 'Counts / Dimensions / Weight', unit: 'µm, count or g' },
      { key: 'diagnosticFeature', label: 'Diagnostic Tissue / QC Inference', unit: '' }
    ],
    defaultCalculationHint:
      'Stomatal Index = [S / (E + S)] × 100; Micrometer Calibration Factor = (Stage Divs × 10 µm) / Ocular Divs; Lycopodium % Purity = (N × W × 94000) / (S × M × P) × 100.',
    safetyFocus: 'Corrosive chloral hydrate / concentrated HCl slide clearing precautions and desiccator crucible handling.',
    assessmentFocus: 'Microchemical stain color reactions (lignin red, starch blue), crystal identification, and quantitative QC limits.'
  },

  formulation_evaluation: {
    id: 'formulation_evaluation',
    name: 'Formulation Preparation & Evaluation',
    shortLabel: 'Formulation & Compounding',
    description:
      'Extemporaneous dispensing with Master vs Working Batch Formula, geometric dilution/levigation, auxiliary dispensing labels, and physical evaluation.',
    applicableSections: makeSections([]),
    qualityApplicability: makeQuality([]),
    defaultObservationColumns: [
      { key: 'attribute', label: 'Quality Evaluation Attribute', unit: '' },
      { key: 'specification', label: 'Compendial / Target Appearance', unit: '' },
      { key: 'observed', label: 'Prepared Batch Observation', unit: '' },
      { key: 'dispensingNote', label: 'Container & Auxiliary Label', unit: '' }
    ],
    defaultCalculationHint:
      'Working Quantity = Master Quantity × (Required Batch Size / Master Batch Size); apply Displacement Value (DV) for moulded suppositories.',
    safetyFocus: 'Topical/external-only red auxiliary labeling, cocoa butter temperature ceiling (≤35°C), and volatile/iodine vapour precautions.',
    assessmentFocus: 'Batch factor calculations, excipient roles, auxiliary label selection, and stability/uniformity defects.'
  },

  pharmacology_simulation: {
    id: 'pharmacology_simulation',
    name: 'Pharmacology Experiments & PK/Kinetics Simulations',
    shortLabel: 'Pharmacology & Simulation',
    description:
      'Ethical virtual bioassays, DRC / hemodynamic / compartmental PK modeling, EC50/Emax/AUC calculations, and animal-alternative fidelity.',
    applicableSections: makeSections([]),
    qualityApplicability: makeQuality([]),
    defaultObservationColumns: [
      { key: 'condition', label: 'Dose / Parameter / Timepoint', unit: 'mg, M or h' },
      { key: 'response', label: 'Simulated Physiological / PK Output', unit: 'mmHg, mg/L or %' },
      { key: 'derivedMetric', label: 'Derived Metric (CO / AUC / t90)', unit: '' },
      { key: 'mechanismNote', label: 'Mechanistic Interpretation', unit: '' }
    ],
    defaultCalculationHint:
      'Evaluate EC50, dose ratio, Arrhenius k = A·e^(−Ea/RT), t90 = 0.105/k, or oral Bateman plasma concentration C(t) and AUC0–∞.',
    safetyFocus: '3Rs (Replacement, Reduction, Refinement) ethical simulation principles and clinical overdose window interpretation.',
    assessmentFocus: 'Agonist/antagonist shift analysis, numerical stability, kinetic order fitting, and simulation boundary assumptions.'
  },

  microbiology_staining: {
    id: 'microbiology_staining',
    name: 'Microbiology, Staining & Sterilization',
    shortLabel: 'Microbiology & Asepsis',
    description:
      'Differential staining, aseptic transfer, culture media sterilization (D, z, F0, SAL 10^-6), and antimicrobial zone/growth curve evaluation.',
    applicableSections: makeSections([]),
    qualityApplicability: makeQuality([]),
    defaultObservationColumns: [
      { key: 'specimen', label: 'Culture / Autoclave Cycle / Field', unit: '' },
      { key: 'condition', label: 'Stain / Temp / Incubation Time', unit: '°C or min' },
      { key: 'observation', label: 'Morphology / Color / CFU / F0', unit: 'CFU/mL or min' },
      { key: 'inference', label: 'Gram / Sterility SAL Inference', unit: '' }
    ],
    defaultCalculationHint:
      'D-value = time for 1-log10 (90%) kill; F0 = ∫ 10^((T−121.1)/z) dt; CFU/mL = Colonies / (Dilution × Volume Plated).',
    safetyFocus: 'BSL-1/2 aseptic laminar flow, Bunsen flame & alcohol sterilization safety, and autoclave pressure venting before opening.',
    assessmentFocus: 'Gram differentiation envelope chemistry, decolorization timing artifacts, and SAL 10^-6 sterility assurance.'
  },

  biotechnology: {
    id: 'biotechnology',
    name: 'Pharmaceutical Biotechnology Practical',
    shortLabel: 'Biotechnology',
    description:
      'Enzyme immobilization, fermentation kinetics, DNA/protein isolation, and electrophoresis workflows.',
    applicableSections: makeSections([]),
    qualityApplicability: makeQuality([]),
    defaultObservationColumns: [
      { key: 'sample', label: 'Reaction / Gel Lane / Bioreactor Sample', unit: '' },
      { key: 'bufferCondition', label: 'Buffer pH / Temp / Voltage', unit: '' },
      { key: 'measurement', label: 'Activity / Band Rf / Biomass', unit: 'U/mL or g/L' },
      { key: 'inference', label: 'Yield / Molecular Weight Inference', unit: '' }
    ],
    defaultCalculationHint:
      'Enzyme Specific Activity (U/mg protein), Monod growth rate μ = μmax·S/(Ks+S), and electrophoresis Rf = migration distance / dye front.',
    safetyFocus: 'Cold-chain enzyme handling, electrophoresis power-supply interlocks, nucleic acid stain handling, and bio-waste autoclaving.',
    assessmentFocus: 'Enzyme kinetics Km/Vmax interpretation, aseptic contamination checks, and downstream purification yield.'
  },

  industrial_pharmacy: {
    id: 'industrial_pharmacy',
    name: 'Industrial Pharmacy & Manufacturing Processes',
    shortLabel: 'Industrial Pharmacy',
    description:
      'Preformulation micromeritics, wet/dry granulation, tablet compression IPQC, capsule filling, parenteral evaluation, and USP <711> dissolution.',
    applicableSections: makeSections([]),
    qualityApplicability: makeQuality([]),
    defaultObservationColumns: [
      { key: 'ipcTest', label: 'In-Process / Finished Product QC Test', unit: '' },
      { key: 'sampleSize', label: 'Sample Count (n)', unit: 'units' },
      { key: 'observed', label: 'Mean Observed ± Variation', unit: '%, kp or min' },
      { key: 'ipLimit', label: 'Pharmacopoeial Specification', unit: '' }
    ],
    defaultCalculationHint:
      'Carr’s Index = [(ρt − ρb)/ρt] × 100; % Friability = [(W1 − W2)/W1] × 100 (limit ≤1.0%); Noyes-Whitney Q80 dissolution profile.',
    safetyFocus: 'Rotating friabilator/tablet press pinch-point guarding, fine powder dust inhalation masks, and hot dissolution bath safety.',
    assessmentFocus: 'IP weight variation/friability/DT tolerances, capping/lamination root causes, and dissolution Sink Index.'
  },

  quality_assurance: {
    id: 'quality_assurance',
    name: 'Quality Assurance & Pharmaceutical Testing',
    shortLabel: 'Quality Assurance',
    description:
      'GLP calibration validation, ICH stability evaluation, AQL sampling plans, packaging leak/integrity testing, and OOS root-cause investigation.',
    applicableSections: makeSections([]),
    qualityApplicability: makeQuality([]),
    defaultObservationColumns: [
      { key: 'checkpoint', label: 'QA Verification Parameter / Lot', unit: '' },
      { key: 'acceptance', label: 'AQL / ICH Acceptance Criterion', unit: '' },
      { key: 'observed', label: 'Audit / Test Measurement', unit: '' },
      { key: 'capaStatus', label: 'Compliance / CAPA Decision', unit: '' }
    ],
    defaultCalculationHint:
      'Calculate % RSD = (SD / Mean) × 100, shelf-life t90 extrapolation, and acceptance sampling reject numbers per ISO/AQL tables.',
    safetyFocus: 'Vacuum leak-tester chamber inspection, solvent safety, and tamper-evident data integrity (ALCOA+).',
    assessmentFocus: 'OOS vs OOT distinction, instrument calibration drift impact, and audit trail compliance.'
  },

  clinical_pharmacy_practice: {
    id: 'clinical_pharmacy_practice',
    name: 'Clinical Communication & Pharmacy Practice',
    shortLabel: 'Clinical & Comm. Practice',
    description:
      'Structured patient counseling (SPIKES, SBAR, chronic disease empathy), prescription/ADR case analysis, and IEC health education without irrelevant wet-lab chemical fields.',
    applicableSections: makeSections(['calculations']),
    qualityApplicability: makeQuality(['calculations']),
    defaultObservationColumns: [
      { key: 'domain', label: 'Communication / Clinical Competency Domain', unit: '' },
      { key: 'verbalCue', label: 'Observed Verbal & Non-Verbal Behavior', unit: '' },
      { key: 'patientResponse', label: 'Simulated Patient Response', unit: '' },
      { key: 'rubricScore', label: 'Checklist / Reflection Rating', unit: '/ 5' }
    ],
    defaultCalculationHint: 'Calculations not applicable to qualitative clinical counseling & reflection exercises.',
    safetyFocus: 'Patient confidentiality (privacy protection), non-judgmental psychological safety, and crisis de-escalation boundaries.',
    assessmentFocus: 'Active listening, jargon-free counseling, SBAR handover clarity, and reflective practice depth.'
  }
};

export function inferTemplateIdForAuditItem(entry: Pick<PracticalCatalogEntry, 'subjectCode' | 'category' | 'syllabusExperimentTitle' | 'existingModuleTab'>): PracticalTemplateId {
  const code = entry.subjectCode.toUpperCase();
  const titleLower = entry.syllabusExperimentTitle.toLowerCase();

  if (code === 'BP108P' || entry.category === 'Communication / Case Study / Pharmacy Practice') {
    return 'clinical_pharmacy_practice';
  }
  if (code === 'BP109P' || entry.category === 'Anatomy / Physiology / Clinical Measurement') {
    return 'anatomy_physiology';
  }
  if (code === 'BP110P' || entry.category === 'Pharmacognosy / Microscopy / Herbarium') {
    return 'pharmacognosy_microscopy';
  }
  if (code === 'BP107P' || entry.category === 'Wet-Lab Compounding / Preparation') {
    return 'formulation_evaluation';
  }
  if (code === 'BP111P') {
    if (entry.existingModuleTab === 'titration' || titleLower.includes('assay') || titleLower.includes('titration')) {
      return 'titration_volumetric';
    }
    if (entry.existingModuleTab === 'purity' && titleLower.includes('iodate')) {
      return 'titration_volumetric';
    }
    return 'pharm_chemistry_synthesis_limit';
  }
  if (entry.category === 'Analytical / Volumetric / Titration') return 'titration_volumetric';
  if (entry.category === 'Instrumental Analysis') return 'instrumental_analysis';
  if (entry.category === 'Microbiology / Aseptic / Sterilization') return 'microbiology_staining';
  if (entry.category === 'Pharmacology / Bioassay / Virtual Simulation' || entry.category === 'Computing / Python / Pharmacokinetic Modeling') {
    return 'pharmacology_simulation';
  }
  if (entry.category === 'Pharmaceutical Chemistry Synthesis / Limit Tests') {
    return 'pharm_chemistry_synthesis_limit';
  }
  if (entry.category === 'Pharmaceutics / Formulation & Evaluation') {
    if (titleLower.includes('dissolution') || titleLower.includes('compression') || titleLower.includes('granulation')) {
      return 'industrial_pharmacy';
    }
    return 'formulation_evaluation';
  }
  if (code.includes('QA') || titleLower.includes('quality assurance')) return 'quality_assurance';
  if (code.includes('BIOTECH') || titleLower.includes('biotech')) return 'biotechnology';
  return 'formulation_evaluation';
}
