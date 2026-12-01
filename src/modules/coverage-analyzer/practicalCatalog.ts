import {
  LegacyModuleDuplicateEntry,
  PracticalCatalogEntry,
  PracticalPriorityMeta,
  PracticalPriorityTier,
  PracticalSubjectSlot
} from './practicalTypes';

export const PRACTICAL_PRIORITY_TIERS: Record<PracticalPriorityTier, PracticalPriorityMeta> = {
  1: {
    tier: 1,
    title: 'Missing Official Syllabus Practicals (Semesters I–II Core)',
    description:
      'Verified syllabus experiments without an interactive bench module or structured practical entry.'
  },
  2: {
    tier: 2,
    title: 'Experiments Present with Incomplete Content',
    description:
      'Implemented labs missing procedure steps, calculation worksheets, observation logs, viva banks, or persistence.'
  },
  3: {
    tier: 3,
    title: 'Syllabus Alignment Needs Verification / Mismatch',
    description:
      'Experiments or interactive simulators mapped to unimported Semesters II–VIII or exhibiting catalog step drift.'
  },
  4: {
    tier: 4,
    title: 'Duplicate or Conflicting Experiment Entries',
    description:
      'Legacy unmounted duplicate modules and cross-catalog step-ID mismatches requiring non-destructive reconciliation.'
  },
  5: {
    tier: 5,
    title: 'Experiments Missing Pharmacopoeial & Textbook References',
    description:
      'Practical items lacking direct IP/BP/USP monograph citations or standard textbook page links.'
  },
  6: {
    tier: 6,
    title: 'Experiments Missing Required Visuals or Interactive 3D Apparatus',
    description:
      'Wet-lab, microscopy, or analytical practicals that benefit from apparatus diagrams or P3.7 3D bench panels.'
  },
  7: {
    tier: 7,
    title: 'Experiments Suitable for Interactive Simulation Enhancement',
    description:
      'Quantitative/kinetics/assay practicals where parameterizable P3.7 simulation elevates conceptual mastery.'
  },
  8: {
    tier: 8,
    title: 'Future Semester Framework Placeholders (Semesters III–VIII)',
    description:
      'Unimported upper-semester PCI subject slots awaiting official syllabus import before content authoring.'
  }
};

export const PRACTICAL_SUBJECT_SLOTS: PracticalSubjectSlot[] = [
  // Semester I — Officially Verified from src/data/bpharmSem1Syllabus.ts
  {
    semesterId: 'sem_1',
    semesterNumber: 1,
    semesterLabel: 'Semester I',
    subjectCode: 'BP107P',
    subjectTitle: 'General Pharmacy (Practical)',
    departmentId: 'pharmaceutics',
    syllabusAuthorityStatus: 'official_sem1_syllabus',
    credits: '1',
    hoursPerWeek: '3h / week',
    minimumExperimentsRequired: 12,
    notes: 'Official Sem I syllabus lists 7 sections (16 formulations/calc blocks) + Marketed Compendium note.'
  },
  {
    semesterId: 'sem_1',
    semesterNumber: 1,
    semesterLabel: 'Semester I',
    subjectCode: 'BP108P',
    subjectTitle: 'Healthcare Psychology and Communication Skills (Practical)',
    departmentId: 'psychology',
    syllabusAuthorityStatus: 'official_sem1_syllabus',
    credits: '1',
    hoursPerWeek: '2h / week',
    notes: '5 official practical activity domains focusing on clinical communication and reflection.'
  },
  {
    semesterId: 'sem_1',
    semesterNumber: 1,
    semesterLabel: 'Semester I',
    subjectCode: 'BP109P',
    subjectTitle: 'Human Anatomy, Physiology and Pathophysiology I (Practical)',
    departmentId: 'anatomy',
    syllabusAuthorityStatus: 'official_sem1_syllabus',
    credits: '1',
    hoursPerWeek: '3h / week',
    minimumExperimentsRequired: 12,
    notes: '17 official experiments across microscopy, osteology, hematology, cardiovascular & case files.'
  },
  {
    semesterId: 'sem_1',
    semesterNumber: 1,
    semesterLabel: 'Semester I',
    subjectCode: 'BP110P',
    subjectTitle: 'Introduction to Pharmacognosy (Practical)',
    departmentId: 'pharmacognosy',
    syllabusAuthorityStatus: 'official_sem1_syllabus',
    credits: '1',
    hoursPerWeek: '3h / week',
    minimumExperimentsRequired: 12,
    notes: '14 official experiments covering morphology, powder microscopy, quantitative leaf constants & QC.'
  },
  {
    semesterId: 'sem_1',
    semesterNumber: 1,
    semesterLabel: 'Semester I',
    subjectCode: 'BP111P',
    subjectTitle: 'Pharmaceutical Inorganic and Analytical Chemistry (Practical)',
    departmentId: 'inorganic',
    syllabusAuthorityStatus: 'official_sem1_syllabus',
    credits: '1',
    hoursPerWeek: '3h / week',
    minimumExperimentsRequired: 14,
    notes: '19 official experimental sub-items across Limit Tests (5), Preparations (4), Purity Tests (3), and Volumetric Assays (7).'
  },
  {
    semesterId: 'sem_1',
    semesterNumber: 1,
    semesterLabel: 'Semester I',
    subjectCode: 'BP101T',
    subjectTitle: 'Computational Thinking and Fundamentals of Python (Embedded Lab)',
    departmentId: 'python',
    syllabusAuthorityStatus: 'official_sem1_syllabus',
    credits: '2',
    hoursPerWeek: '2h / week (Theory + Embedded Exercises)',
    notes: 'No separate BP1xxP practical code in Sem I scheme; contains hands-on Python & Pandas PK/Arrhenius exercises.'
  },

  // Semester II — Framework Placeholders (Unimported Official Syllabus)
  {
    semesterId: 'sem_2',
    semesterNumber: 2,
    semesterLabel: 'Semester II',
    subjectCode: 'SEM2_HAP2P',
    subjectTitle: 'Human Anatomy and Physiology II (Practical)',
    departmentId: 'anatomy',
    syllabusAuthorityStatus: 'needs_official_syllabus_import',
    notes: 'Standard PCI Sem II framework slot. Import official Semester II syllabus PDF/JSON to verify course code and practical list.'
  },
  {
    semesterId: 'sem_2',
    semesterNumber: 2,
    semesterLabel: 'Semester II',
    subjectCode: 'SEM2_POC1P',
    subjectTitle: 'Pharmaceutical Organic Chemistry I (Practical)',
    departmentId: 'inorganic',
    syllabusAuthorityStatus: 'needs_official_syllabus_import',
    notes: 'Standard PCI Sem II framework slot awaiting official syllabus import.'
  },
  {
    semesterId: 'sem_2',
    semesterNumber: 2,
    semesterLabel: 'Semester II',
    subjectCode: 'SEM2_BIOCHEMP',
    subjectTitle: 'Biochemistry (Practical)',
    departmentId: 'anatomy',
    syllabusAuthorityStatus: 'needs_official_syllabus_import',
    notes: 'Standard PCI Sem II framework slot awaiting official syllabus import.'
  },

  // Semester III — Framework Placeholders
  {
    semesterId: 'sem_3',
    semesterNumber: 3,
    semesterLabel: 'Semester III',
    subjectCode: 'SEM3_POC2P',
    subjectTitle: 'Pharmaceutical Organic Chemistry II (Practical)',
    departmentId: 'inorganic',
    syllabusAuthorityStatus: 'needs_official_syllabus_import'
  },
  {
    semesterId: 'sem_3',
    semesterNumber: 3,
    semesterLabel: 'Semester III',
    subjectCode: 'SEM3_PHYPHARM1P',
    subjectTitle: 'Physical Pharmaceutics I (Practical)',
    departmentId: 'pharmaceutics',
    syllabusAuthorityStatus: 'needs_official_syllabus_import',
    notes: 'Hosts P3.7 Fick Membrane Diffusion simulator pending Sem III syllabus verification.'
  },
  {
    semesterId: 'sem_3',
    semesterNumber: 3,
    semesterLabel: 'Semester III',
    subjectCode: 'SEM3_MICROBIOP',
    subjectTitle: 'Pharmaceutical Microbiology (Practical)',
    departmentId: 'pharmacognosy',
    syllabusAuthorityStatus: 'needs_official_syllabus_import',
    notes: 'Hosts P3.7 Microbial Growth & Autoclave Sterilization simulator pending Sem III syllabus verification.'
  },
  {
    semesterId: 'sem_3',
    semesterNumber: 3,
    semesterLabel: 'Semester III',
    subjectCode: 'SEM3_PHARMENGP',
    subjectTitle: 'Pharmaceutical Engineering (Practical)',
    departmentId: 'pharmaceutics',
    syllabusAuthorityStatus: 'needs_official_syllabus_import'
  },

  // Semester IV — Framework Placeholders
  {
    semesterId: 'sem_4',
    semesterNumber: 4,
    semesterLabel: 'Semester IV',
    subjectCode: 'SEM4_MEDCHEM1P',
    subjectTitle: 'Medicinal Chemistry I (Practical)',
    departmentId: 'inorganic',
    syllabusAuthorityStatus: 'needs_official_syllabus_import'
  },
  {
    semesterId: 'sem_4',
    semesterNumber: 4,
    semesterLabel: 'Semester IV',
    subjectCode: 'SEM4_PHYPHARM2P',
    subjectTitle: 'Physical Pharmaceutics II (Practical)',
    departmentId: 'pharmaceutics',
    syllabusAuthorityStatus: 'needs_official_syllabus_import',
    notes: 'Candidate placement for Noyes-Whitney Dissolution simulator (currently tagged BP102T in P3.7 catalog).'
  },
  {
    semesterId: 'sem_4',
    semesterNumber: 4,
    semesterLabel: 'Semester IV',
    subjectCode: 'SEM4_PCOL1P',
    subjectTitle: 'Pharmacology I (Practical)',
    departmentId: 'anatomy',
    syllabusAuthorityStatus: 'needs_official_syllabus_import'
  },
  {
    semesterId: 'sem_4',
    semesterNumber: 4,
    semesterLabel: 'Semester IV',
    subjectCode: 'SEM4_COG1P',
    subjectTitle: 'Pharmacognosy and Phytochemistry I (Practical)',
    departmentId: 'pharmacognosy',
    syllabusAuthorityStatus: 'needs_official_syllabus_import'
  },

  // Semester V — Framework Placeholders
  {
    semesterId: 'sem_5',
    semesterNumber: 5,
    semesterLabel: 'Semester V',
    subjectCode: 'SEM5_INDPHARM1P',
    subjectTitle: 'Industrial Pharmacy I (Practical)',
    departmentId: 'pharmaceutics',
    syllabusAuthorityStatus: 'needs_official_syllabus_import'
  },
  {
    semesterId: 'sem_5',
    semesterNumber: 5,
    semesterLabel: 'Semester V',
    subjectCode: 'SEM5_PCOL2P',
    subjectTitle: 'Pharmacology II (Practical)',
    departmentId: 'anatomy',
    syllabusAuthorityStatus: 'needs_official_syllabus_import'
  },
  {
    semesterId: 'sem_5',
    semesterNumber: 5,
    semesterLabel: 'Semester V',
    subjectCode: 'SEM5_COG2P',
    subjectTitle: 'Pharmacognosy and Phytochemistry II (Practical)',
    departmentId: 'pharmacognosy',
    syllabusAuthorityStatus: 'needs_official_syllabus_import'
  },

  // Semester VI — Framework Placeholders
  {
    semesterId: 'sem_6',
    semesterNumber: 6,
    semesterLabel: 'Semester VI',
    subjectCode: 'SEM6_MEDCHEM3P',
    subjectTitle: 'Medicinal Chemistry III (Practical)',
    departmentId: 'inorganic',
    syllabusAuthorityStatus: 'needs_official_syllabus_import'
  },
  {
    semesterId: 'sem_6',
    semesterNumber: 6,
    semesterLabel: 'Semester VI',
    subjectCode: 'SEM6_PCOL3P',
    subjectTitle: 'Pharmacology III (Practical)',
    departmentId: 'anatomy',
    syllabusAuthorityStatus: 'needs_official_syllabus_import'
  },
  {
    semesterId: 'sem_6',
    semesterNumber: 6,
    semesterLabel: 'Semester VI',
    subjectCode: 'SEM6_HERBALP',
    subjectTitle: 'Herbal Drug Technology (Practical)',
    departmentId: 'pharmacognosy',
    syllabusAuthorityStatus: 'needs_official_syllabus_import'
  },
  {
    semesterId: 'sem_6',
    semesterNumber: 6,
    semesterLabel: 'Semester VI',
    subjectCode: 'SEM6_BIOPHARMPK',
    subjectTitle: 'Biopharmaceutics and Pharmacokinetics (Lab / Modeling)',
    departmentId: 'pharmaceutics',
    syllabusAuthorityStatus: 'needs_official_syllabus_import',
    notes: 'Hosts P3.7 One-Compartment PK Simulator pending Sem VI official syllabus import.'
  },

  // Semester VII — Framework Placeholders
  {
    semesterId: 'sem_7',
    semesterNumber: 7,
    semesterLabel: 'Semester VII',
    subjectCode: 'SEM7_INSTANALP',
    subjectTitle: 'Instrumental Methods of Analysis (Practical)',
    departmentId: 'inorganic',
    syllabusAuthorityStatus: 'needs_official_syllabus_import'
  },
  {
    semesterId: 'sem_7',
    semesterNumber: 7,
    semesterLabel: 'Semester VII',
    subjectCode: 'SEM7_PHARMPRAC',
    subjectTitle: 'Pharmacy Practice & Practice School',
    departmentId: 'psychology',
    syllabusAuthorityStatus: 'needs_official_syllabus_import'
  },

  // Semester VIII — Framework Placeholders
  {
    semesterId: 'sem_8',
    semesterNumber: 8,
    semesterLabel: 'Semester VIII',
    subjectCode: 'SEM8_BIOSTAT_PROJ',
    subjectTitle: 'Biostatistics, Research Methodology & Project Work',
    departmentId: 'python',
    syllabusAuthorityStatus: 'needs_official_syllabus_import'
  }
];

const BP107P_REFS = [
  'Carter, S.J., Cooper and Gunn’s Dispensing for Pharmaceutical Students. 12th ed. CBS Publishers.',
  'Indian Pharmacopoeia (IP), Vol. I. IPC Ghaziabad.',
  'British Pharmacopoeia Codex (BPC).'
];

const BP108P_REFS = [
  'Hargie, O., Skilled Interpersonal Communication. Routledge.',
  'Taylor, S.E., Health Psychology. McGraw-Hill.'
];

const BP109P_REFS = [
  'Tortora, G.J. & Grabowski, S.R., Principles of Anatomy and Physiology.',
  'Guyton, A.C. & Hall, J.E., Textbook of Medical Physiology.'
];

const BP110P_REFS = [
  'Evans, W.C., Trease and Evans Pharmacognosy. 16th ed.',
  'Wallis, T.E., Textbook of Pharmacognosy.'
];

const BP111P_REFS = [
  'Vogel’s Textbook of Quantitative Chemical Analysis.',
  'Beckett, A.H. & Stenlake, J.B., Practical Pharmaceutical Chemistry.',
  'Indian Pharmacopoeia (IP) Limit Tests & Monograph Assays.'
];

export const PRACTICAL_CATALOG_ENTRIES: PracticalCatalogEntry[] = [
  // =========================================================================
  // BP107P — General Pharmacy (Practical) [16 official practical items + compendium]
  // =========================================================================
  {
    id: 'bp107p_exp1_calculations',
    semesterId: 'sem_1',
    semesterNumber: 1,
    semesterLabel: 'Semester I',
    subjectCode: 'BP107P',
    subjectTitle: 'General Pharmacy (Practical)',
    departmentId: 'pharmaceutics',
    unitOrSection: 'Section 1 · Pharmaceutical Calculations',
    syllabusNumber: '1.',
    syllabusExperimentTitle: 'Pharmaceutical Calculations: Solutions based on alligation and dilution methods',
    syllabusAuthorityStatus: 'official_sem1_syllabus',
    category: 'Wet-Lab Compounding / Preparation',
    existingExperimentId: 'bp107p_alligation_calc',
    existingExperimentTitle: 'Alligation, Alcohol Dilution, Suppository Displacement & Isotonicity Calculators',
    existingModuleId: 'general_pharmacy',
    existingModuleTab: 'alligation',
    preservedIds: ['general_pharmacy', 'alligation'],
    linkedAsset3dIds: [],
    linkedVisualIds: [],
    referenceStrings: BP107P_REFS,
    structural: {
      hasAimAndObjectives: true,
      hasApparatusOrMaterials: false,
      hasStepwiseProcedure: true,
      hasObservationTable: true,
      hasCalculationsOrFormulas: true,
      hasResultInterpretation: true,
      hasVivaOrAssessment: false,
      hasReferences: true,
      hasVisualResources: false,
      has3dApparatus: false,
      hasSimulation: false,
      hasNotebookPersistence: false
    },
    applicability: {
      requiresCalculations: true,
      requiresObservationTable: true,
      requiresVivaAssessment: true,
      requiresVisualResources: false,
      requires3dApparatus: false,
      requiresSimulation: false
    },
    discrepancies: ['No structured Viva/Assessment question bank or localStorage lab-notebook persistence.'],
    legacyDuplicateRefs: ['src/modules/general-pharmacy/GeneralPharmacyModule.jsx', 'src/modules/pharmaceutics/PharmaceuticsModule.jsx'],
    actionRoute: {
      label: 'Open Alligation Lab',
      targetModule: 'department_lab',
      params: { department: 'general_pharmacy', tab: 'alligation' }
    }
  },
  ...[
    {
      id: 'sol_ammonium',
      num: '2(a)',
      section: 'Section 2 · Solutions',
      title: 'Strong solution of ammonium acetate – IP',
      mismatchNote: 'Synchronized across GeneralPharmacyModule and P3.4 experimentCatalog.ts (exp_pharm_compounding).'
    },
    {
      id: 'sol_cresol',
      num: '2(b)',
      section: 'Section 2 · Solutions',
      title: 'Cresol with soap solution – IP (Lysol)',
      mismatchNote: 'Synchronized across GeneralPharmacyModule and P3.4 experimentCatalog.ts in P5.2.'
    },
    {
      id: 'sol_lugol',
      num: '2(c)',
      section: 'Section 2 · Solutions',
      title: 'Lugol’s solution – BPC',
      mismatchNote: 'Synchronized across GeneralPharmacyModule and P3.4 experimentCatalog.ts.'
    },
    {
      id: 'syp_simple',
      num: '3(a)',
      section: 'Section 3 · Syrups',
      title: 'Simple Syrup – IP (66.7% w/w)',
      mismatchNote: 'Synchronized with Simple Syrup – IP (66.7% w/w) across GeneralPharmacyModule and P3.4 experimentCatalog.ts in P5.2.'
    },
    {
      id: 'pwd_ors',
      num: '4(a)',
      section: 'Section 4 · Powders & Granules',
      title: 'ORS powder – WHO',
      mismatchNote: 'Synchronized across GeneralPharmacyModule and P3.4 experimentCatalog.ts (20.5 g/L WHO formula).'
    },
    {
      id: 'pwd_effervescent',
      num: '4(b)',
      section: 'Section 4 · Powders & Granules',
      title: 'Effervescent granules – IP',
      mismatchNote: 'Synchronized across GeneralPharmacyModule and P3.4 experimentCatalog.ts (pwd_efferv) in P5.2.'
    },
    {
      id: 'pwd_dusting',
      num: '4(c)',
      section: 'Section 4 · Powders & Granules',
      title: 'Dusting powder – IP',
      mismatchNote: 'Synchronized across GeneralPharmacyModule and P3.4 experimentCatalog.ts in P5.2.'
    },
    {
      id: 'pwd_divided',
      num: '4(d)',
      section: 'Section 4 · Powders & Granules',
      title: 'Divided powders – IP',
      mismatchNote: 'Synchronized across GeneralPharmacyModule and P3.4 experimentCatalog.ts in P5.2.'
    },
    {
      id: 'supp_glycerogelatin',
      num: '5(a)',
      section: 'Section 5 · Suppositories',
      title: 'Glycerogelatin suppository – BPC',
      mismatchNote: 'Synchronized as Exp 5(a) Glycerogelatin suppository – BPC across GeneralPharmacyModule and P3.4 experimentCatalog.ts in P5.2.'
    },
    {
      id: 'supp_cocoa_butter',
      num: '5(b)',
      section: 'Section 5 · Suppositories',
      title: 'Cocoa butter suppository – IP',
      mismatchNote: 'Synchronized as Exp 5(b) Cocoa butter suppository – IP across GeneralPharmacyModule and P3.4 experimentCatalog.ts in P5.2.'
    },
    {
      id: 'supp_zinc_oxide',
      num: '5(c)',
      section: 'Section 5 · Suppositories',
      title: 'Zinc Oxide suppository – IP',
      mismatchNote: 'Synchronized as Exp 5(c) Zinc Oxide suppository – IP (supp_zno) across GeneralPharmacyModule and P3.4 experimentCatalog.ts in P5.2.'
    },
    {
      id: 'oint_sulphur',
      num: '6(a)',
      section: 'Section 6 · Semisolids',
      title: 'Sulphur ointment – IP',
      mismatchNote: 'Synchronized as Exp 6(a) Sulphur ointment – IP (semi_sulphur) across GeneralPharmacyModule and P3.4 experimentCatalog.ts in P5.2.'
    },
    {
      id: 'oint_iodine_ms',
      num: '6(b)',
      section: 'Section 6 · Semisolids',
      title: 'Non-staining iodine ointment with methyl salicylate – BPC',
      mismatchNote: 'Synchronized as Exp 6(b) Non-staining iodine ointment – BPC (semi_iodine) across GeneralPharmacyModule and P3.4 experimentCatalog.ts in P5.2.'
    },
    {
      id: 'gargle_iodine',
      num: '7(a)',
      section: 'Section 7 · Gargles & Mouthwashes',
      title: 'Iodine gargle – BPC',
      mismatchNote: 'Synchronized as Exp 7(a) Iodine gargle – BPC across GeneralPharmacyModule and P3.4 experimentCatalog.ts in P5.2.'
    },
    {
      id: 'mouthwash_chx',
      num: '7(b)',
      section: 'Section 7 · Gargles & Mouthwashes',
      title: 'Chlorhexidine mouthwash – IP',
      mismatchNote: 'Synchronized as Exp 7(b) Chlorhexidine mouthwash – IP (mw_chx) across GeneralPharmacyModule and P3.4 experimentCatalog.ts in P5.2.'
    }
  ].map((item): PracticalCatalogEntry => ({
    id: `bp107p_${item.id}`,
    semesterId: 'sem_1',
    semesterNumber: 1,
    semesterLabel: 'Semester I',
    subjectCode: 'BP107P',
    subjectTitle: 'General Pharmacy (Practical)',
    departmentId: 'pharmaceutics',
    unitOrSection: item.section,
    syllabusNumber: item.num,
    syllabusExperimentTitle: item.title,
    syllabusAuthorityStatus: 'official_sem1_syllabus',
    category: 'Wet-Lab Compounding / Preparation',
    existingExperimentId: item.id,
    existingExperimentTitle: `${item.num} · ${item.title} (Compounding Bench)`,
    existingModuleId: 'general_pharmacy',
    existingModuleTab: 'experiments',
    preservedIds: [item.id, 'exp_pharm_compounding'],
    linkedAsset3dIds: ['asset_3d_beaker', 'asset_3d_mortar_pestle'],
    linkedVisualIds: ['builtin_chemistry_apparatus'],
    referenceStrings: BP107P_REFS,
    structural: {
      hasAimAndObjectives: true,
      hasApparatusOrMaterials: true,
      hasStepwiseProcedure: true,
      hasObservationTable: false,
      hasCalculationsOrFormulas: true,
      hasResultInterpretation: false,
      hasVivaOrAssessment: false,
      hasReferences: true,
      hasVisualResources: true,
      has3dApparatus: false,
      hasSimulation: false,
      hasNotebookPersistence: false
    },
    applicability: {
      requiresCalculations: true,
      requiresObservationTable: true,
      requiresVivaAssessment: true,
      requiresVisualResources: true,
      requires3dApparatus: true,
      requiresSimulation: false
    },
    discrepancies: [
      item.mismatchNote,
      'GeneralPharmacyModule does not yet embed <Experiment3DPanel> or persist completed formulation logs to localStorage.'
    ],
    legacyDuplicateRefs: ['src/modules/general-pharmacy/GeneralPharmacyModule.jsx', 'src/modules/pharmaceutics/PharmaceuticsModule.jsx'],
    actionRoute: {
      label: 'Open Compounding Lab',
      targetModule: 'department_lab',
      params: { department: 'general_pharmacy', tab: 'experiments' }
    }
  })),
  {
    id: 'bp107p_compendium_note',
    semesterId: 'sem_1',
    semesterNumber: 1,
    semesterLabel: 'Semester I',
    subjectCode: 'BP107P',
    subjectTitle: 'General Pharmacy (Practical)',
    departmentId: 'pharmaceutics',
    unitOrSection: 'Syllabus Note (a) · Marketed Products Compendium',
    syllabusNumber: 'Note (a)',
    syllabusExperimentTitle: 'Preparation of compendia of dosage forms (marketed products)',
    syllabusAuthorityStatus: 'official_sem1_syllabus',
    category: 'Pharmaceutics / Formulation & Evaluation',
    existingExperimentId: 'bp107p_marketed_compendium',
    existingExperimentTitle: 'Marketed Dosage Forms Compendium & Label Compliance Tab',
    existingModuleId: 'general_pharmacy',
    existingModuleTab: 'compendium',
    preservedIds: ['general_pharmacy', 'compendium'],
    linkedAsset3dIds: [],
    linkedVisualIds: [],
    referenceStrings: BP107P_REFS,
    structural: {
      hasAimAndObjectives: true,
      hasApparatusOrMaterials: true,
      hasStepwiseProcedure: true,
      hasObservationTable: true,
      hasCalculationsOrFormulas: false,
      hasResultInterpretation: true,
      hasVivaOrAssessment: false,
      hasReferences: true,
      hasVisualResources: false,
      has3dApparatus: false,
      hasSimulation: false,
      hasNotebookPersistence: false
    },
    applicability: {
      requiresCalculations: false,
      requiresObservationTable: true,
      requiresVivaAssessment: true,
      requiresVisualResources: false,
      requires3dApparatus: false,
      requiresSimulation: false
    },
    discrepancies: ['No exportable student compendium entry form / viva questions yet.'],
    legacyDuplicateRefs: [],
    actionRoute: {
      label: 'Open Compendium Tab',
      targetModule: 'department_lab',
      params: { department: 'general_pharmacy', tab: 'compendium' }
    }
  },

  // =========================================================================
  // BP108P — Healthcare Psychology & Communication Skills (Practical) [5 Blocks]
  // =========================================================================
  ...[
    {
      id: 'bp108p_p1_roleplays',
      num: '1.',
      section: 'Practical 1 · Role Plays and Simulations',
      title: 'Counselling chronic illness, breaking bad news (SPIKES) & empathetic listening in crisis response',
      tab: 'roleplay',
      simId: 'bp108p_roleplay',
      hasObservation: false,
      discrepancies: ['Observation rubric checklist & peer-scoring export not persisted (only journal reflections persist).']
    },
    {
      id: 'bp108p_p2_cases',
      num: '2.',
      section: 'Practical 2 · Case Study Discussions',
      title: 'Mental health cases in primary care & impact of miscommunication in healthcare errors',
      tab: 'cases',
      simId: 'bp108p_cases',
      hasObservation: true,
      discrepancies: ['Student case analysis responses are session-only without Viva prompts.']
    },
    {
      id: 'bp108p_p3_peer',
      num: '3.',
      section: 'Practical 3 · Peer-to-Peer Practice Sessions',
      title: 'Reflective listening, paraphrasing & effective SBAR team communication and decision-making',
      tab: 'peer',
      simId: 'bp108p_peer',
      hasObservation: false,
      discrepancies: ['Needs structured observation log and Viva/debrief checklist.']
    },
    {
      id: 'bp108p_p4_community',
      num: '4.',
      section: 'Practical 4 · Community Engagement Tasks',
      title: 'Designing IEC materials for public health awareness & conducting mock health education sessions',
      tab: 'community',
      simId: 'bp108p_community',
      hasObservation: false,
      discrepancies: ['Community IEC deliverable checklist is static without upload/export persistence.']
    },
    {
      id: 'bp108p_p5_journal',
      num: '5.',
      section: 'Practical 5 · Journaling & Self-Reflection Logs',
      title: 'Weekly reflection on emotional responses during care simulations & communication growth over semester',
      tab: 'journal',
      simId: 'bp108p_journal',
      hasObservation: true,
      discrepancies: []
    }
  ].map((p): PracticalCatalogEntry => ({
    id: p.id,
    semesterId: 'sem_1',
    semesterNumber: 1,
    semesterLabel: 'Semester I',
    subjectCode: 'BP108P',
    subjectTitle: 'Healthcare Psychology and Communication Skills (Practical)',
    departmentId: 'psychology',
    unitOrSection: p.section,
    syllabusNumber: p.num,
    syllabusExperimentTitle: p.title,
    syllabusAuthorityStatus: 'official_sem1_syllabus',
    category: 'Communication / Case Study / Pharmacy Practice',
    existingExperimentId: p.simId,
    existingExperimentTitle: `${p.section} (${p.tab} workspace)`,
    existingModuleId: 'psychology',
    existingModuleTab: p.tab,
    preservedIds: [p.simId, 'pharmlab_bp108p_reflections'],
    linkedAsset3dIds: [],
    linkedVisualIds: [],
    referenceStrings: BP108P_REFS,
    structural: {
      hasAimAndObjectives: true,
      hasApparatusOrMaterials: true,
      hasStepwiseProcedure: true,
      hasObservationTable: p.hasObservation,
      hasCalculationsOrFormulas: false,
      hasResultInterpretation: true,
      hasVivaOrAssessment: false,
      hasReferences: true,
      hasVisualResources: false,
      has3dApparatus: false,
      hasSimulation: false,
      hasNotebookPersistence: p.tab === 'journal'
    },
    applicability: {
      requiresCalculations: false,
      requiresObservationTable: true,
      requiresVivaAssessment: true,
      requiresVisualResources: false,
      requires3dApparatus: false,
      requiresSimulation: false
    },
    discrepancies: p.discrepancies,
    legacyDuplicateRefs: [],
    actionRoute: {
      label: 'Open Communication Lab',
      targetModule: 'department_lab',
      params: { department: 'psychology', tab: p.tab }
    }
  })),

  // =========================================================================
  // BP109P — Human Anatomy, Physiology & Pathophysiology I (Practical) [17 Exp]
  // =========================================================================
  ...[
    { num: '1.', title: 'Study of compound microscopes.', tab: 'microscopy', cat: 'Anatomy / Physiology / Clinical Measurement' as const, calc: false, sim: false, req3d: true, assets: ['asset_3d_compound_microscope'], visuals: ['builtin_compound_microscope'], notes: [] },
    { num: '2.', title: 'Microscopic study of epithelial and connective tissue.', tab: 'microscopy', cat: 'Anatomy / Physiology / Clinical Measurement' as const, calc: false, sim: false, req3d: true, assets: ['asset_3d_compound_microscope', 'asset_3d_eukaryotic_cell'], visuals: ['builtin_eukaryotic_cell', 'builtin_hist_esophagus', 'builtin_hist_stomach', 'builtin_hist_duodenum', 'builtin_hist_colon'], notes: [] },
    { num: '3.', title: 'Microscopic study of muscular and nervous tissue.', tab: 'microscopy', cat: 'Anatomy / Physiology / Clinical Measurement' as const, calc: false, sim: false, req3d: true, assets: ['asset_3d_compound_microscope', 'asset_3d_neuron_model'], visuals: ['builtin_hist_esophagus', 'builtin_hist_stomach'], notes: [] },
    { num: '4.', title: 'Identification of axial bones.', tab: 'bones', cat: 'Anatomy / Physiology / Clinical Measurement' as const, calc: false, sim: false, req3d: true, assets: ['asset_3d_human_skeleton'], visuals: [], notes: [] },
    { num: '5.', title: 'Identification of appendicular bones.', tab: 'bones', cat: 'Anatomy / Physiology / Clinical Measurement' as const, calc: false, sim: false, req3d: true, assets: ['asset_3d_human_skeleton'], visuals: [], notes: [] },
    { num: '6.', title: 'Introduction to hemocytometry.', tab: 'hematology', cat: 'Anatomy / Physiology / Clinical Measurement' as const, calc: true, sim: false, req3d: true, assets: ['asset_3d_hemocytometer', 'asset_3d_compound_microscope'], visuals: [], notes: ['Hematology trial inputs do not persist to localStorage.'] },
    { num: '7.', title: 'Demonstration of total blood count by cell analyser.', tab: 'hematology', cat: 'Anatomy / Physiology / Clinical Measurement' as const, calc: true, sim: false, req3d: false, assets: [], visuals: [], notes: ['Only text/table summary in hematology bench; lacks dedicated flow-cytometry/aperture visual diagram.'] },
    { num: '8.', title: 'Enumeration and interpretation of white blood cell (WBC) count, differential count.', tab: 'hematology', cat: 'Anatomy / Physiology / Clinical Measurement' as const, calc: true, sim: false, req3d: true, assets: ['asset_3d_hemocytometer'], visuals: [], notes: ['Interactive WBC dilution & DLC counters present; lacks localStorage trial persistence.'] },
    { num: '9.', title: 'Enumeration and interpretation of total red blood corpuscles (RBC) count.', tab: 'hematology', cat: 'Anatomy / Physiology / Clinical Measurement' as const, calc: true, sim: false, req3d: true, assets: ['asset_3d_hemocytometer'], visuals: [], notes: ['Interactive RBC chamber square math present; lacks localStorage trial persistence.'] },
    { num: '10.', title: 'Determination of bleeding time and clotting time.', tab: 'hematology', cat: 'Anatomy / Physiology / Clinical Measurement' as const, calc: false, sim: false, req3d: false, assets: [], visuals: [], notes: ['Duke/Wright capillary timer bench present; lacks viva bank.'] },
    { num: '11.', title: 'Estimation and interpretation of hemoglobin content.', tab: 'hematology', cat: 'Anatomy / Physiology / Clinical Measurement' as const, calc: true, sim: false, req3d: true, assets: [], visuals: [], notes: ['Sahli acid-hematin comparator included; lacks 3D Sahli hemoglobinometer asset.'] },
    { num: '12.', title: 'Determination of blood group.', tab: 'hematology', cat: 'Anatomy / Physiology / Clinical Measurement' as const, calc: false, sim: false, req3d: false, assets: [], visuals: [], notes: ['Agglutination tile matrix implemented cleanly; lacks viva export.'] },
    { num: '13.', title: 'Determination and interpretation of erythrocyte sedimentation rate (ESR).', tab: 'hematology', cat: 'Anatomy / Physiology / Clinical Measurement' as const, calc: false, sim: false, req3d: true, assets: [], visuals: [], notes: ['Westergren calculator implemented; lacks dedicated Westergren tube 3D/visual diagram.'] },
    { num: '14.', title: 'Determination of pulse rate, heart rate and blood pressure.', tab: 'cardio', cat: 'Anatomy / Physiology / Clinical Measurement' as const, calc: true, sim: true, req3d: true, assets: ['asset_3d_heart_anatomy'], visuals: ['builtin_heart_conduction'], simId: 'exp_cardiac_hemodynamics', notes: [] },
    { num: '15.', title: 'Recording and interpretation of ECG.', tab: 'cardio', cat: 'Anatomy / Physiology / Clinical Measurement' as const, calc: true, sim: true, req3d: true, assets: ['asset_3d_heart_anatomy'], visuals: ['builtin_heart_conduction'], simId: 'exp_cardiac_hemodynamics', notes: [] },
    { num: '16.', title: 'To study the cardiovascular system and integumentary system.', tab: 'explorer', cat: 'Anatomy / Physiology / Clinical Measurement' as const, calc: false, sim: false, req3d: true, assets: ['asset_3d_heart_anatomy', 'asset_3d_skin_cross_section'], visuals: ['builtin_heart_conduction'], notes: [] },
    { num: '17.', title: 'Case studies/files of patients with anaemia, thalassemia, haemophilia, leprosy, gout, hypertension and ischemic heart disease.', tab: 'cases', cat: 'Communication / Case Study / Pharmacy Practice' as const, calc: false, sim: false, req3d: false, assets: [], visuals: [], notes: ['Case studies implemented; lacks student case-sheet submission persistence.'] }
  ].map((item, idx): PracticalCatalogEntry => ({
    id: `bp109p_exp${idx + 1}`,
    semesterId: 'sem_1',
    semesterNumber: 1,
    semesterLabel: 'Semester I',
    subjectCode: 'BP109P',
    subjectTitle: 'Human Anatomy, Physiology and Pathophysiology I (Practical)',
    departmentId: 'anatomy',
    unitOrSection: `Experiment ${item.num.replace('.', '')}`,
    syllabusNumber: item.num,
    syllabusExperimentTitle: item.title,
    syllabusAuthorityStatus: 'official_sem1_syllabus',
    category: item.cat,
    existingExperimentId: `bp109p_exp_${idx + 1}`,
    existingExperimentTitle: `Exp ${idx + 1} · ${item.title.slice(0, 56)}${item.title.length > 56 ? '…' : ''}`,
    existingModuleId: 'anatomy',
    existingModuleTab: item.tab,
    preservedIds: ['exp_hap_microscopy_hematology', ...(item.simId ? [item.simId] : [])],
    linkedAsset3dIds: item.assets,
    linkedInteractiveSimId: item.simId ?? null,
    linkedVisualIds: item.visuals,
    referenceStrings: BP109P_REFS,
    structural: {
      hasAimAndObjectives: true,
      hasApparatusOrMaterials: true,
      hasStepwiseProcedure: true,
      hasObservationTable: true,
      hasCalculationsOrFormulas: item.calc,
      hasResultInterpretation: true,
      hasVivaOrAssessment: item.tab === 'microscopy' || item.tab === 'bones' || Boolean(item.simId),
      hasReferences: true,
      hasVisualResources: item.visuals.length > 0 || item.tab === 'explorer' || item.tab === 'bones',
      has3dApparatus: item.assets.length > 0,
      hasSimulation: Boolean(item.simId),
      hasNotebookPersistence: false
    },
    applicability: {
      requiresCalculations: item.calc,
      requiresObservationTable: true,
      requiresVivaAssessment: true,
      requiresVisualResources: item.req3d || item.visuals.length > 0,
      requires3dApparatus: item.req3d,
      requiresSimulation: item.sim
    },
    discrepancies: item.notes,
    legacyDuplicateRefs: [],
    actionRoute: item.simId
      ? {
          label: 'Open Simulation & Lab',
          targetModule: 'interactive_experiments',
          params: { experimentId: item.simId }
        }
      : {
          label: 'Open Anatomy Lab',
          targetModule: 'department_lab',
          params: { department: 'anatomy', tab: item.tab }
        }
  })),

  // =========================================================================
  // BP110P — Introduction to Pharmacognosy (Practical) [14 Experiments]
  // =========================================================================
  ...[
    { num: '1.', title: 'Morphological study of medicinal plants (as mentioned in Unit V Theory).', tab: 'morphology', calc: false, obs: true, mismatch: [] },
    { num: '2.', title: 'Organoleptic evaluation and powder microscopical characters: Tulsi and Ashwagandha.', tab: 'powder_microscopy', calc: false, obs: true, mismatch: [] },
    { num: '3.', title: 'Organoleptic evaluation and powder microscopical characters: Amla and Arjuna.', tab: 'powder_microscopy', calc: false, obs: true, mismatch: [] },
    { num: '4.', title: 'Organoleptic evaluation and powder microscopical characters: Turmeric and Psyllium husk.', tab: 'powder_microscopy', calc: false, obs: true, mismatch: [] },
    { num: '5.', title: 'Organoleptic evaluation and powder microscopical characters: Brahmi and Fenugreek.', tab: 'powder_microscopy', calc: false, obs: true, mismatch: [] },
    { num: '6.', title: 'Determination of moisture content of crude drugs.', tab: 'physicochemical', calc: true, obs: true, mismatch: [] },
    { num: '7.', title: 'Determination of swelling index and foaming index of crude drugs.', tab: 'physicochemical', calc: true, obs: true, mismatch: [] },
    { num: '8.', title: 'Determination of stomatal number and stomatal index of leaf.', tab: 'leaf_constants', calc: true, obs: true, mismatch: [] },
    { num: '9.', title: 'Determination of vein islet and vein termination number of leaf.', tab: 'leaf_constants', calc: true, obs: true, mismatch: [] },
    { num: '10.', title: 'Determination of ash value and extractive values of crude drugs.', tab: 'physicochemical', calc: true, obs: true, mismatch: [] },
    { num: '11.', title: 'Determination of foreign organic matter of crude drugs.', tab: 'physicochemical', calc: true, obs: true, mismatch: [] },
    { num: '12.', title: 'Determination of dimensions of calcium oxalate crystals and phloem fibers by eyepiece micrometry.', tab: 'leaf_constants', calc: true, obs: true, mismatch: [] },
    { num: '13.', title: 'Determination of percentage purity of powder drug using lycopodium spore method.', tab: 'leaf_constants', calc: true, obs: true, mismatch: [] },
    { num: '14.', title: 'Experiential learning: collection, identification of medicinal plant material, voucher specimens & excursion visits.', tab: 'physicochemical', calc: false, obs: true, mismatch: ['Includes digital Voucher Specimen Label Builder; lacks printable PDF voucher export.'] }
  ].map((item, idx): PracticalCatalogEntry => ({
    id: `bp110p_exp${idx + 1}`,
    semesterId: 'sem_1',
    semesterNumber: 1,
    semesterLabel: 'Semester I',
    subjectCode: 'BP110P',
    subjectTitle: 'Introduction to Pharmacognosy (Practical)',
    departmentId: 'pharmacognosy',
    unitOrSection: `Experiment ${item.num.replace('.', '')}`,
    syllabusNumber: item.num,
    syllabusExperimentTitle: item.title,
    syllabusAuthorityStatus: 'official_sem1_syllabus',
    category: 'Pharmacognosy / Microscopy / Herbarium',
    existingExperimentId: `bp110p_exp_${idx + 1}`,
    existingExperimentTitle: `Exp ${idx + 1} · ${item.title.slice(0, 56)}${item.title.length > 56 ? '…' : ''}`,
    existingModuleId: 'pharmacognosy',
    existingModuleTab: item.tab,
    preservedIds: ['exp_cog_powder', 'pharmacognosy:*'],
    linkedAsset3dIds: ['asset_3d_compound_microscope'],
    linkedVisualIds: ['builtin_compound_microscope'],
    referenceStrings: BP110P_REFS,
    structural: {
      hasAimAndObjectives: true,
      hasApparatusOrMaterials: true,
      hasStepwiseProcedure: true,
      hasObservationTable: item.obs,
      hasCalculationsOrFormulas: item.calc,
      hasResultInterpretation: true,
      hasVivaOrAssessment: false,
      hasReferences: true,
      hasVisualResources: true,
      has3dApparatus: true,
      hasSimulation: false,
      hasNotebookPersistence: true
    },
    applicability: {
      requiresCalculations: item.calc,
      requiresObservationTable: true,
      requiresVivaAssessment: true,
      requiresVisualResources: true,
      requires3dApparatus: true,
      requiresSimulation: false
    },
    discrepancies: [
      ...item.mismatch,
      'Missing dedicated per-experiment Viva Voce question set inside PharmacognosyModule.'
    ],
    legacyDuplicateRefs: ['src/modules/pharmacognosy/PharmacognosyModule.jsx'],
    actionRoute: {
      label: 'Open Pharmacognosy Lab',
      targetModule: 'department_lab',
      params: { department: 'pharmacognosy', tab: item.tab }
    }
  })),

  // =========================================================================
  // BP111P — Pharmaceutical Inorganic & Analytical Chemistry [19 Sub-items]
  // =========================================================================
  ...[
    { id: '1a', num: '1(a)', section: '1. Limit Tests (Any 4)', title: 'Limit test and modified limit test for Chloride as per IP', tab: 'limit_tests', cat: 'Pharmaceutical Chemistry Synthesis / Limit Tests' as const, calc: true, simId: null, visual: ['builtin_chemistry_apparatus'] },
    { id: '1b', num: '1(b)', section: '1. Limit Tests (Any 4)', title: 'Limit test and modified limit test for Sulphate as per IP', tab: 'limit_tests', cat: 'Pharmaceutical Chemistry Synthesis / Limit Tests' as const, calc: true, simId: null, visual: ['builtin_chemistry_apparatus'] },
    { id: '1c', num: '1(c)', section: '1. Limit Tests (Any 4)', title: 'Limit test for Iron as per IP', tab: 'limit_tests', cat: 'Pharmaceutical Chemistry Synthesis / Limit Tests' as const, calc: true, simId: null, visual: ['builtin_chemistry_apparatus'] },
    { id: '1d', num: '1(d)', section: '1. Limit Tests (Any 4)', title: 'Limit test for Lead as per IP', tab: 'limit_tests', cat: 'Pharmaceutical Chemistry Synthesis / Limit Tests' as const, calc: true, simId: null, visual: ['builtin_chemistry_apparatus'] },
    { id: '1e', num: '1(e)', section: '1. Limit Tests (Any 4)', title: 'Limit test for Arsenic (Gutzeit apparatus) as per IP', tab: 'limit_tests', cat: 'Pharmaceutical Chemistry Synthesis / Limit Tests' as const, calc: true, simId: null, visual: ['builtin_gutzeit_apparatus'] },
    { id: '2a', num: '2(a)', section: '2. Inorganic Preparations (Any 3)', title: 'Preparation of Aluminium hydroxide', tab: 'preparations', cat: 'Pharmaceutical Chemistry Synthesis / Limit Tests' as const, calc: true, simId: null, visual: ['builtin_chemistry_apparatus'] },
    { id: '2b', num: '2(b)', section: '2. Inorganic Preparations (Any 3)', title: 'Preparation of Potash alum', tab: 'preparations', cat: 'Pharmaceutical Chemistry Synthesis / Limit Tests' as const, calc: true, simId: null, visual: ['builtin_chemistry_apparatus'] },
    { id: '2c', num: '2(c)', section: '2. Inorganic Preparations (Any 3)', title: 'Preparation of Ferrous sulphate', tab: 'preparations', cat: 'Pharmaceutical Chemistry Synthesis / Limit Tests' as const, calc: true, simId: null, visual: ['builtin_chemistry_apparatus'] },
    { id: '2d', num: '2(d)', section: '2. Inorganic Preparations (Any 3)', title: 'Preparation of Magnesium sulphate from magnesium hydroxide/carbonate', tab: 'preparations', cat: 'Pharmaceutical Chemistry Synthesis / Limit Tests' as const, calc: true, simId: null, visual: ['builtin_chemistry_apparatus'] },
    { id: '3a', num: '3(a)', section: '3. Test for Purity (Any 2)', title: 'Assessment of swelling power of bentonite as per IP', tab: 'purity', cat: 'Analytical / Volumetric / Titration' as const, calc: true, simId: null, visual: [] },
    { id: '3b', num: '3(b)', section: '3. Test for Purity (Any 2)', title: 'Evaluation of acid neutralizing capacity of aluminium hydroxide gel', tab: 'purity', cat: 'Analytical / Volumetric / Titration' as const, calc: true, simId: null, visual: [] },
    { id: '3c', num: '3(c)', section: '3. Test for Purity (Any 2)', title: 'Determination of potassium iodate and iodine in potassium iodide', tab: 'purity', cat: 'Analytical / Volumetric / Titration' as const, calc: true, simId: null, visual: [] },
    { id: '4a', num: '4(a)', section: '4. Volumetric Assays (Any 5)', title: 'Assay of ammonium chloride by acid-base titration (with standardization)', tab: 'titration', cat: 'Analytical / Volumetric / Titration' as const, calc: true, simId: 'exp_acid_base_titration', visual: ['builtin_chemistry_apparatus'] },
    { id: '4b', num: '4(b)', section: '4. Volumetric Assays (Any 5)', title: 'Assay of ferrous sulphate by cerimetry', tab: 'titration', cat: 'Analytical / Volumetric / Titration' as const, calc: true, simId: null, visual: ['builtin_chemistry_apparatus'] },
    { id: '4c', num: '4(c)', section: '4. Volumetric Assays (Any 5)', title: 'Assay of copper sulphate by iodometry', tab: 'titration', cat: 'Analytical / Volumetric / Titration' as const, calc: true, simId: null, visual: ['builtin_chemistry_apparatus'] },
    { id: '4d', num: '4(d)', section: '4. Volumetric Assays (Any 5)', title: 'Assay of calcium gluconate by complexometry (EDTA)', tab: 'titration', cat: 'Analytical / Volumetric / Titration' as const, calc: true, simId: null, visual: ['builtin_chemistry_apparatus'] },
    { id: '4e', num: '4(e)', section: '4. Volumetric Assays (Any 5)', title: 'Assay of hydrogen peroxide by permanganometry', tab: 'titration', cat: 'Analytical / Volumetric / Titration' as const, calc: true, simId: null, visual: ['builtin_chemistry_apparatus'] },
    { id: '4f', num: '4(f)', section: '4. Volumetric Assays (Any 5)', title: 'Assay of sodium benzoate by non-aqueous titration', tab: 'titration', cat: 'Analytical / Volumetric / Titration' as const, calc: true, simId: null, visual: ['builtin_chemistry_apparatus'] },
    { id: '4g', num: '4(g)', section: '4. Volumetric Assays (Any 5)', title: 'Assay of sodium chloride by precipitation titration (Modified Volhard’s method)', tab: 'titration', cat: 'Analytical / Volumetric / Titration' as const, calc: true, simId: null, visual: ['builtin_chemistry_apparatus'] }
  ].map((item): PracticalCatalogEntry => ({
    id: `bp111p_${item.id}`,
    semesterId: 'sem_1',
    semesterNumber: 1,
    semesterLabel: 'Semester I',
    subjectCode: 'BP111P',
    subjectTitle: 'Pharmaceutical Inorganic and Analytical Chemistry (Practical)',
    departmentId: 'inorganic',
    unitOrSection: item.section,
    syllabusNumber: item.num,
    syllabusExperimentTitle: item.title,
    syllabusAuthorityStatus: 'official_sem1_syllabus',
    category: item.cat,
    existingExperimentId: `bp111p_${item.id}`,
    existingExperimentTitle: `${item.num} · ${item.title}`,
    existingModuleId: 'inorganic',
    existingModuleTab: item.tab,
    preservedIds: ['exp_inorg_limit_titration', ...(item.simId ? [item.simId] : [])],
    linkedAsset3dIds: ['asset_3d_burette_titration', 'asset_3d_gutzeit_apparatus'],
    linkedInteractiveSimId: item.simId,
    linkedVisualIds: item.visual,
    referenceStrings: BP111P_REFS,
    structural: {
      hasAimAndObjectives: true,
      hasApparatusOrMaterials: true,
      hasStepwiseProcedure: true,
      hasObservationTable: true,
      hasCalculationsOrFormulas: item.calc,
      hasResultInterpretation: true,
      hasVivaOrAssessment: false,
      hasReferences: true,
      hasVisualResources: item.visual.length > 0,
      has3dApparatus: false,
      hasSimulation: Boolean(item.simId),
      hasNotebookPersistence: false
    },
    applicability: {
      requiresCalculations: true,
      requiresObservationTable: true,
      requiresVivaAssessment: true,
      requiresVisualResources: true,
      requires3dApparatus: true,
      requiresSimulation: item.tab === 'titration',
      simulationRecommendedNote: item.tab === 'titration' && !item.simId
        ? 'Redox/Complexometric/Volhard titration curves can leverage P3.7 Volumetric Engine.'
        : undefined
    },
    discrepancies: [
      'InorganicModule uses ephemeral React state (no localStorage lab-notebook persistence) and lacks embedded <Experiment3DPanel> inside tabs.',
      ...(item.tab === 'purity' ? ['Purity tests 3(a)–3(c) lack a dedicated visual plate in InorganicDiagrams.'] : [])
    ],
    legacyDuplicateRefs: [
      'src/modules/analysis/AnalysisModule.jsx',
      'src/modules/bp106t-inorganic-analysis/InorganicChemistryModule.jsx',
      'src/modules/inorganic-chemistry/InorganicChemistryModule.jsx'
    ],
    actionRoute: item.simId
      ? {
          label: 'Open Titration Simulator',
          targetModule: 'interactive_experiments',
          params: { experimentId: item.simId }
        }
      : {
          label: 'Open Inorganic Lab',
          targetModule: 'department_lab',
          params: { department: 'inorganic', tab: item.tab }
        }
  })),

  // =========================================================================
  // BP101T — Embedded Computing & PK Modeling Practicals (Theory Course Lab)
  // =========================================================================
  {
    id: 'bp101t_python_arrhenius',
    semesterId: 'sem_1',
    semesterNumber: 1,
    semesterLabel: 'Semester I',
    subjectCode: 'BP101T',
    subjectTitle: 'Computational Thinking and Fundamentals of Python (Embedded Lab)',
    departmentId: 'python',
    unitOrSection: 'Unit V · Shelf-Life & Reaction Kinetics Practical',
    syllabusNumber: 'Lab 5',
    syllabusExperimentTitle: 'Arrhenius Shelf-Life, T90 Stability & Pharmaceutical Computing Exercises (Python)',
    syllabusAuthorityStatus: 'official_sem1_syllabus',
    syllabusVerificationNote: 'Embedded interactive practicals inside theory course BP101T (no standalone BP1xxP code in Sem I scheme).',
    category: 'Computing / Python / Pharmacokinetic Modeling',
    existingExperimentId: 'bp101t_practical_arrhenius',
    existingExperimentTitle: 'Python Practical 5 (Arrhenius Shelf-Life) & Pyodide Studio',
    existingModuleId: 'python',
    existingModuleTab: 'practical',
    preservedIds: ['python', 'python_studio'],
    linkedAsset3dIds: [],
    linkedVisualIds: [],
    referenceStrings: [
      'BP101T Official Syllabus Unit IV–V: Scientific Computing in Pharmacy',
      'Martin’s Physical Pharmacy and Pharmaceutical Sciences (Chemical Kinetics)'
    ],
    structural: {
      hasAimAndObjectives: true,
      hasApparatusOrMaterials: true,
      hasStepwiseProcedure: true,
      hasObservationTable: true,
      hasCalculationsOrFormulas: true,
      hasResultInterpretation: true,
      hasVivaOrAssessment: true,
      hasReferences: true,
      hasVisualResources: false,
      has3dApparatus: false,
      hasSimulation: true,
      hasNotebookPersistence: false
    },
    applicability: {
      requiresCalculations: true,
      requiresObservationTable: true,
      requiresVivaAssessment: true,
      requiresVisualResources: false,
      requires3dApparatus: false,
      requiresSimulation: true
    },
    discrepancies: [],
    legacyDuplicateRefs: ['src/modules/python/PythonModule.jsx'],
    isEmbeddedTheoryPractical: true,
    actionRoute: {
      label: 'Open Python Practical',
      targetModule: 'department_lab',
      params: { department: 'python', tab: 'practical' }
    }
  },
  {
    id: 'bp101t_pandas_pk_adr',
    semesterId: 'sem_1',
    semesterNumber: 1,
    semesterLabel: 'Semester I',
    subjectCode: 'BP101T',
    subjectTitle: 'Computational Thinking and Fundamentals of Python (Embedded Lab)',
    departmentId: 'python',
    unitOrSection: 'Unit IV–V · Pandas Data Exploration',
    syllabusNumber: 'Lab 4',
    syllabusExperimentTitle: 'Pandas Pharmacokinetic Plasma Curve & ADR Cohort Data Exploration',
    syllabusAuthorityStatus: 'official_sem1_syllabus',
    syllabusVerificationNote: 'Embedded data-science exercise inside theory course BP101T.',
    category: 'Computing / Python / Pharmacokinetic Modeling',
    existingExperimentId: 'bp101t_pandas_lab',
    existingExperimentTitle: 'Pandas & PK Plots Explorer',
    existingModuleId: 'pandas',
    existingModuleTab: null,
    preservedIds: ['pandas'],
    linkedAsset3dIds: [],
    linkedVisualIds: [],
    referenceStrings: ['BP101T Official Syllabus Unit IV: Pandas DataFrames & Matplotlib'],
    structural: {
      hasAimAndObjectives: true,
      hasApparatusOrMaterials: true,
      hasStepwiseProcedure: true,
      hasObservationTable: true,
      hasCalculationsOrFormulas: true,
      hasResultInterpretation: true,
      hasVivaOrAssessment: false,
      hasReferences: true,
      hasVisualResources: false,
      has3dApparatus: false,
      hasSimulation: true,
      hasNotebookPersistence: false
    },
    applicability: {
      requiresCalculations: true,
      requiresObservationTable: true,
      requiresVivaAssessment: true,
      requiresVisualResources: false,
      requires3dApparatus: false,
      requiresSimulation: true
    },
    discrepancies: ['Needs structured computational viva check questions and CSV/notebook export.'],
    legacyDuplicateRefs: [],
    isEmbeddedTheoryPractical: true,
    actionRoute: {
      label: 'Open Pandas PK Lab',
      targetModule: 'department_lab',
      params: { department: 'pandas' }
    }
  },

  // =========================================================================
  // SEMESTERS II–VIII FRAMEWORK SLOTS + EXISTING HIGHER-SEM P3.7 SIMULATORS
  // (Strictly marked needs_official_syllabus_import until official syllabus imported)
  // =========================================================================
  {
    id: 'sem2_hap2_slot',
    semesterId: 'sem_2',
    semesterNumber: 2,
    semesterLabel: 'Semester II',
    subjectCode: 'SEM2_HAP2P',
    subjectTitle: 'Human Anatomy and Physiology II (Practical)',
    departmentId: 'anatomy',
    unitOrSection: 'Awaiting Official Semester II Syllabus Import',
    syllabusExperimentTitle: 'Neurophysiology, Special Senses, Spirometry & Reproductive System Practicals (Framework Slot)',
    syllabusAuthorityStatus: 'needs_official_syllabus_import',
    syllabusVerificationNote: 'Semester II official syllabus PDF/JSON has not been imported yet. Excluded from verified coverage %.',
    category: 'Anatomy / Physiology / Clinical Measurement',
    existingExperimentId: null,
    existingExperimentTitle: null,
    existingModuleId: null,
    preservedIds: [],
    linkedAsset3dIds: ['asset_3d_neuron_model'],
    linkedVisualIds: [],
    referenceStrings: [],
    structural: {
      hasAimAndObjectives: false,
      hasApparatusOrMaterials: false,
      hasStepwiseProcedure: false,
      hasObservationTable: false,
      hasCalculationsOrFormulas: false,
      hasResultInterpretation: false,
      hasVivaOrAssessment: false,
      hasReferences: false,
      hasVisualResources: false,
      has3dApparatus: false,
      hasSimulation: false,
      hasNotebookPersistence: false
    },
    applicability: {
      requiresCalculations: false,
      requiresObservationTable: true,
      requiresVivaAssessment: true,
      requiresVisualResources: true,
      requires3dApparatus: true,
      requiresSimulation: false
    },
    discrepancies: ['Official Semester II syllabus must be imported in Syllabus Module before creating practical entries.'],
    legacyDuplicateRefs: [],
    actionRoute: {
      label: 'Import Sem II Syllabus',
      targetModule: 'syllabus'
    }
  },
  {
    id: 'sem2_poc1_slot',
    semesterId: 'sem_2',
    semesterNumber: 2,
    semesterLabel: 'Semester II',
    subjectCode: 'SEM2_POC1P',
    subjectTitle: 'Pharmaceutical Organic Chemistry I (Practical)',
    departmentId: 'inorganic',
    unitOrSection: 'Awaiting Official Semester II Syllabus Import',
    syllabusExperimentTitle: 'Qualitative Organic Functional Group Analysis & Derivative Preparation (Framework Slot)',
    syllabusAuthorityStatus: 'needs_official_syllabus_import',
    syllabusVerificationNote: 'Unimported PCI Semester II framework slot.',
    category: 'Pharmaceutical Chemistry Synthesis / Limit Tests',
    existingExperimentId: null,
    existingExperimentTitle: null,
    existingModuleId: null,
    preservedIds: [],
    linkedAsset3dIds: [],
    linkedVisualIds: [],
    referenceStrings: [],
    structural: {
      hasAimAndObjectives: false,
      hasApparatusOrMaterials: false,
      hasStepwiseProcedure: false,
      hasObservationTable: false,
      hasCalculationsOrFormulas: false,
      hasResultInterpretation: false,
      hasVivaOrAssessment: false,
      hasReferences: false,
      hasVisualResources: false,
      has3dApparatus: false,
      hasSimulation: false,
      hasNotebookPersistence: false
    },
    applicability: {
      requiresCalculations: true,
      requiresObservationTable: true,
      requiresVivaAssessment: true,
      requiresVisualResources: true,
      requires3dApparatus: false,
      requiresSimulation: false
    },
    discrepancies: ['Awaiting official Semester II syllabus import.'],
    legacyDuplicateRefs: [],
    actionRoute: {
      label: 'Import Sem II Syllabus',
      targetModule: 'syllabus'
    }
  },
  {
    id: 'sem2_biochem_slot',
    semesterId: 'sem_2',
    semesterNumber: 2,
    semesterLabel: 'Semester II',
    subjectCode: 'SEM2_BIOCHEMP',
    subjectTitle: 'Biochemistry (Practical)',
    departmentId: 'anatomy',
    unitOrSection: 'Awaiting Official Semester II Syllabus Import',
    syllabusExperimentTitle: 'Qualitative Biomolecule Tests, Urine Analysis & Enzymatic Assays (Framework Slot)',
    syllabusAuthorityStatus: 'needs_official_syllabus_import',
    syllabusVerificationNote: 'Unimported PCI Semester II framework slot.',
    category: 'Anatomy / Physiology / Clinical Measurement',
    existingExperimentId: null,
    existingExperimentTitle: null,
    existingModuleId: null,
    preservedIds: [],
    linkedAsset3dIds: [],
    linkedVisualIds: [],
    referenceStrings: [],
    structural: {
      hasAimAndObjectives: false,
      hasApparatusOrMaterials: false,
      hasStepwiseProcedure: false,
      hasObservationTable: false,
      hasCalculationsOrFormulas: false,
      hasResultInterpretation: false,
      hasVivaOrAssessment: false,
      hasReferences: false,
      hasVisualResources: false,
      has3dApparatus: false,
      hasSimulation: false,
      hasNotebookPersistence: false
    },
    applicability: {
      requiresCalculations: true,
      requiresObservationTable: true,
      requiresVivaAssessment: true,
      requiresVisualResources: true,
      requires3dApparatus: false,
      requiresSimulation: false
    },
    discrepancies: ['Awaiting official Semester II syllabus import.'],
    legacyDuplicateRefs: [],
    actionRoute: {
      label: 'Import Sem II Syllabus',
      targetModule: 'syllabus'
    }
  },
  {
    id: 'sem3_fick_diffusion_sim',
    semesterId: 'sem_3',
    semesterNumber: 3,
    semesterLabel: 'Semester III',
    subjectCode: 'SEM3_PHYPHARM1P',
    subjectTitle: 'Physical Pharmaceutics I (Practical)',
    departmentId: 'pharmaceutics',
    unitOrSection: 'Physical Pharmaceutics · Diffusion & Mass Transfer',
    syllabusExperimentTitle: 'Membrane Diffusion & Drug Permeation Kinetics (Fick Second Law)',
    syllabusAuthorityStatus: 'needs_official_syllabus_import',
    syllabusVerificationNote: 'Implemented in P3.7 Interactive Experiments (`exp_fick_diffusion_membrane`); awaiting official Sem III syllabus verification.',
    category: 'Pharmaceutics / Formulation & Evaluation',
    existingExperimentId: 'exp_fick_diffusion_membrane',
    existingExperimentTitle: 'Membrane Diffusion & Drug Permeation (Fick Second Law Crank Series)',
    existingModuleId: 'interactive_experiments',
    preservedIds: ['exp_fick_diffusion_membrane'],
    linkedAsset3dIds: [],
    linkedInteractiveSimId: 'exp_fick_diffusion_membrane',
    linkedVisualIds: [],
    referenceStrings: [
      'Sinko, P.J., Martin’s Physical Pharmacy and Pharmaceutical Sciences',
      'Crank, J., Mathematics of Diffusion'
    ],
    structural: {
      hasAimAndObjectives: true,
      hasApparatusOrMaterials: true,
      hasStepwiseProcedure: true,
      hasObservationTable: true,
      hasCalculationsOrFormulas: true,
      hasResultInterpretation: true,
      hasVivaOrAssessment: true,
      hasReferences: true,
      hasVisualResources: true,
      has3dApparatus: false,
      hasSimulation: true,
      hasNotebookPersistence: true
    },
    applicability: {
      requiresCalculations: true,
      requiresObservationTable: true,
      requiresVivaAssessment: true,
      requiresVisualResources: true,
      requires3dApparatus: false,
      requiresSimulation: true
    },
    discrepancies: ['Semester III syllabus not yet imported — verify exact PCI course code & practical number.'],
    legacyDuplicateRefs: [],
    actionRoute: {
      label: 'Launch Diffusion Sim',
      targetModule: 'interactive_experiments',
      params: { experimentId: 'exp_fick_diffusion_membrane' }
    }
  },
  {
    id: 'sem3_microbial_sim',
    semesterId: 'sem_3',
    semesterNumber: 3,
    semesterLabel: 'Semester III',
    subjectCode: 'SEM3_MICROBIOP',
    subjectTitle: 'Pharmaceutical Microbiology (Practical)',
    departmentId: 'pharmacognosy',
    unitOrSection: 'Microbiology · Growth Kinetics & Sterilization',
    syllabusExperimentTitle: 'Microbial Growth Kinetics (Monod) & Autoclave Moist-Heat Sterilization (D, z, F0)',
    syllabusAuthorityStatus: 'needs_official_syllabus_import',
    syllabusVerificationNote: 'Implemented in P3.7 Interactive Experiments (`exp_microbial_growth_sterilization`); awaiting official Sem III syllabus import.',
    category: 'Microbiology / Aseptic / Sterilization',
    existingExperimentId: 'exp_microbial_growth_sterilization',
    existingExperimentTitle: 'Microbial Growth & Autoclave Sterilization (F0 / D / z / SAL)',
    existingModuleId: 'interactive_experiments',
    preservedIds: ['exp_microbial_growth_sterilization'],
    linkedAsset3dIds: [],
    linkedInteractiveSimId: 'exp_microbial_growth_sterilization',
    linkedVisualIds: ['builtin_bacterial_cell_wall'],
    referenceStrings: [
      'USP <1229> Sterilization of Compendial Articles',
      'Pelczar, M.J., Microbiology'
    ],
    structural: {
      hasAimAndObjectives: true,
      hasApparatusOrMaterials: true,
      hasStepwiseProcedure: true,
      hasObservationTable: true,
      hasCalculationsOrFormulas: true,
      hasResultInterpretation: true,
      hasVivaOrAssessment: true,
      hasReferences: true,
      hasVisualResources: true,
      has3dApparatus: false,
      hasSimulation: true,
      hasNotebookPersistence: true
    },
    applicability: {
      requiresCalculations: true,
      requiresObservationTable: true,
      requiresVivaAssessment: true,
      requiresVisualResources: true,
      requires3dApparatus: false,
      requiresSimulation: true
    },
    discrepancies: ['Semester III syllabus not yet imported — verify exact course code & official practical number.'],
    legacyDuplicateRefs: [],
    actionRoute: {
      label: 'Launch Microbiology Sim',
      targetModule: 'interactive_experiments',
      params: { experimentId: 'exp_microbial_growth_sterilization' }
    }
  },
  {
    id: 'sem4_dissolution_sim',
    semesterId: 'sem_4',
    semesterNumber: 4,
    semesterLabel: 'Semester IV',
    subjectCode: 'SEM4_PHYPHARM2P',
    subjectTitle: 'Physical Pharmaceutics II (Practical)',
    departmentId: 'pharmaceutics',
    unitOrSection: 'Dissolution Kinetics & Micromeritics',
    syllabusExperimentTitle: 'USP Type II Tablet Dissolution Kinetics (Noyes-Whitney / Hixson-Crowell)',
    syllabusAuthorityStatus: 'needs_official_syllabus_import',
    syllabusVerificationNote: 'Implemented in P3.7 (`exp_dissolution_noyes_whitney`) but tagged BP102T inside experiment metadata while belonging academically to Physical Pharmaceutics II / Biopharmaceutics (Sem IV/VI).',
    category: 'Pharmaceutics / Formulation & Evaluation',
    existingExperimentId: 'exp_dissolution_noyes_whitney',
    existingExperimentTitle: 'Tablet Dissolution Kinetics (USP Type II Apparatus)',
    existingModuleId: 'interactive_experiments',
    preservedIds: ['exp_dissolution_noyes_whitney'],
    linkedAsset3dIds: [],
    linkedInteractiveSimId: 'exp_dissolution_noyes_whitney',
    linkedVisualIds: [],
    referenceStrings: [
      'USP <711> Dissolution',
      'Shargel, L., Applied Biopharmaceutics & Pharmacokinetics'
    ],
    structural: {
      hasAimAndObjectives: true,
      hasApparatusOrMaterials: true,
      hasStepwiseProcedure: true,
      hasObservationTable: true,
      hasCalculationsOrFormulas: true,
      hasResultInterpretation: true,
      hasVivaOrAssessment: true,
      hasReferences: true,
      hasVisualResources: true,
      has3dApparatus: true,
      hasSimulation: true,
      hasNotebookPersistence: true
    },
    applicability: {
      requiresCalculations: true,
      requiresObservationTable: true,
      requiresVivaAssessment: true,
      requiresVisualResources: true,
      requires3dApparatus: true,
      requiresSimulation: true
    },
    discrepancies: [
      'Course code conflict: tagged BP102T in InteractiveExperiments registry, yet BP107P (Sem I) does not include USP Type II dissolution. Reconcile upon Sem IV/VI syllabus import.'
    ],
    legacyDuplicateRefs: [],
    actionRoute: {
      label: 'Launch Dissolution Sim',
      targetModule: 'interactive_experiments',
      params: { experimentId: 'exp_dissolution_noyes_whitney' }
    }
  },
  {
    id: 'sem5_indpharm1_slot',
    semesterId: 'sem_5',
    semesterNumber: 5,
    semesterLabel: 'Semester V',
    subjectCode: 'SEM5_INDPHARM1P',
    subjectTitle: 'Industrial Pharmacy I (Practical)',
    departmentId: 'pharmaceutics',
    unitOrSection: 'Awaiting Official Semester V Syllabus Import',
    syllabusExperimentTitle: 'Preformulation, Granulation, Tablet Compression/QC, Capsules & Parenterals (Framework Slot)',
    syllabusAuthorityStatus: 'needs_official_syllabus_import',
    category: 'Pharmaceutics / Formulation & Evaluation',
    existingExperimentId: null,
    existingExperimentTitle: null,
    existingModuleId: null,
    preservedIds: [],
    linkedAsset3dIds: [],
    linkedVisualIds: [],
    referenceStrings: [],
    structural: {
      hasAimAndObjectives: false,
      hasApparatusOrMaterials: false,
      hasStepwiseProcedure: false,
      hasObservationTable: false,
      hasCalculationsOrFormulas: false,
      hasResultInterpretation: false,
      hasVivaOrAssessment: false,
      hasReferences: false,
      hasVisualResources: false,
      has3dApparatus: false,
      hasSimulation: false,
      hasNotebookPersistence: false
    },
    applicability: {
      requiresCalculations: true,
      requiresObservationTable: true,
      requiresVivaAssessment: true,
      requiresVisualResources: true,
      requires3dApparatus: true,
      requiresSimulation: true
    },
    discrepancies: ['Awaiting official Semester V syllabus import.'],
    legacyDuplicateRefs: [],
    actionRoute: {
      label: 'Import Sem V Syllabus',
      targetModule: 'syllabus'
    }
  },
  {
    id: 'sem6_one_comp_pk_sim',
    semesterId: 'sem_6',
    semesterNumber: 6,
    semesterLabel: 'Semester VI',
    subjectCode: 'SEM6_BIOPHARMPK',
    subjectTitle: 'Biopharmaceutics and Pharmacokinetics (Lab / Modeling)',
    departmentId: 'pharmaceutics',
    unitOrSection: 'Pharmacokinetics · Compartmental Modeling',
    syllabusExperimentTitle: 'One-Compartment IV Bolus & Oral First-Order Bateman Pharmacokinetics',
    syllabusAuthorityStatus: 'needs_official_syllabus_import',
    syllabusVerificationNote: 'Implemented in P3.7 (`exp_one_compartment_pk`); awaiting official Sem VI syllabus import.',
    category: 'Computing / Python / Pharmacokinetic Modeling',
    existingExperimentId: 'exp_one_compartment_pk',
    existingExperimentTitle: 'One-Compartment Pharmacokinetics (IV & Oral Bateman)',
    existingModuleId: 'interactive_experiments',
    preservedIds: ['exp_one_compartment_pk'],
    linkedAsset3dIds: [],
    linkedInteractiveSimId: 'exp_one_compartment_pk',
    linkedVisualIds: [],
    referenceStrings: [
      'Rowland, M. & Tozer, T.N., Clinical Pharmacokinetics and Pharmacodynamics',
      'Shargel, L., Applied Biopharmaceutics & Pharmacokinetics'
    ],
    structural: {
      hasAimAndObjectives: true,
      hasApparatusOrMaterials: true,
      hasStepwiseProcedure: true,
      hasObservationTable: true,
      hasCalculationsOrFormulas: true,
      hasResultInterpretation: true,
      hasVivaOrAssessment: true,
      hasReferences: true,
      hasVisualResources: true,
      has3dApparatus: false,
      hasSimulation: true,
      hasNotebookPersistence: true
    },
    applicability: {
      requiresCalculations: true,
      requiresObservationTable: true,
      requiresVivaAssessment: true,
      requiresVisualResources: true,
      requires3dApparatus: false,
      requiresSimulation: true
    },
    discrepancies: ['Semester VI syllabus not yet imported — verify course code and official practical numbering.'],
    legacyDuplicateRefs: [],
    actionRoute: {
      label: 'Launch PK Simulator',
      targetModule: 'interactive_experiments',
      params: { experimentId: 'exp_one_compartment_pk' }
    }
  },
  {
    id: 'sem7_inst_analysis_slot',
    semesterId: 'sem_7',
    semesterNumber: 7,
    semesterLabel: 'Semester VII',
    subjectCode: 'SEM7_INSTANALP',
    subjectTitle: 'Instrumental Methods of Analysis (Practical)',
    departmentId: 'inorganic',
    unitOrSection: 'Awaiting Official Semester VII Syllabus Import',
    syllabusExperimentTitle: 'UV-Visible Spectrophotometry, Fluorimetry, Flame Photometry, HPLC & GC Quantitation (Framework Slot)',
    syllabusAuthorityStatus: 'needs_official_syllabus_import',
    category: 'Instrumental Analysis',
    existingExperimentId: null,
    existingExperimentTitle: null,
    existingModuleId: null,
    preservedIds: [],
    linkedAsset3dIds: [],
    linkedVisualIds: [],
    referenceStrings: [],
    structural: {
      hasAimAndObjectives: false,
      hasApparatusOrMaterials: false,
      hasStepwiseProcedure: false,
      hasObservationTable: false,
      hasCalculationsOrFormulas: false,
      hasResultInterpretation: false,
      hasVivaOrAssessment: false,
      hasReferences: false,
      hasVisualResources: false,
      has3dApparatus: false,
      hasSimulation: false,
      hasNotebookPersistence: false
    },
    applicability: {
      requiresCalculations: true,
      requiresObservationTable: true,
      requiresVivaAssessment: true,
      requiresVisualResources: true,
      requires3dApparatus: true,
      requiresSimulation: true
    },
    discrepancies: ['Awaiting official Semester VII syllabus import.'],
    legacyDuplicateRefs: [],
    actionRoute: {
      label: 'Import Sem VII Syllabus',
      targetModule: 'syllabus'
    }
  },
  {
    id: 'sem8_biostat_proj_slot',
    semesterId: 'sem_8',
    semesterNumber: 8,
    semesterLabel: 'Semester VIII',
    subjectCode: 'SEM8_BIOSTAT_PROJ',
    subjectTitle: 'Biostatistics, Research Methodology & Project Work',
    departmentId: 'python',
    unitOrSection: 'Awaiting Official Semester VIII Syllabus Import',
    syllabusExperimentTitle: 'Biostatistical Hypothesis Testing, ANOVA, Regression & Final Year Research Project (Framework Slot)',
    syllabusAuthorityStatus: 'needs_official_syllabus_import',
    category: 'Computing / Python / Pharmacokinetic Modeling',
    existingExperimentId: null,
    existingExperimentTitle: null,
    existingModuleId: null,
    preservedIds: [],
    linkedAsset3dIds: [],
    linkedVisualIds: [],
    referenceStrings: [],
    structural: {
      hasAimAndObjectives: false,
      hasApparatusOrMaterials: false,
      hasStepwiseProcedure: false,
      hasObservationTable: false,
      hasCalculationsOrFormulas: false,
      hasResultInterpretation: false,
      hasVivaOrAssessment: false,
      hasReferences: false,
      hasVisualResources: false,
      has3dApparatus: false,
      hasSimulation: false,
      hasNotebookPersistence: false
    },
    applicability: {
      requiresCalculations: true,
      requiresObservationTable: true,
      requiresVivaAssessment: true,
      requiresVisualResources: false,
      requires3dApparatus: false,
      requiresSimulation: true
    },
    discrepancies: ['Awaiting official Semester VIII syllabus import.'],
    legacyDuplicateRefs: [],
    actionRoute: {
      label: 'Import Sem VIII Syllabus',
      targetModule: 'syllabus'
    }
  }
];

export const LEGACY_DUPLICATE_ENTRIES: LegacyModuleDuplicateEntry[] = [
  {
    id: 'legacy_analysis_dup_1',
    filePath: 'src/modules/analysis/AnalysisModule.jsx',
    reportedTitle: 'Pharmaceutical Analysis Laboratory Suite',
    reportedCourseCode: 'BP102T / BP108P (Earlier PCI scheme)',
    activeReplacementPath: 'src/modules/bp106t-inorganic/InorganicModule.jsx',
    activeCourseCode: 'BP106T / BP111P',
    issueType: 'Duplicate Experiment',
    details: 'Identical byte-for-byte duplicate of bp106t-inorganic-analysis/AnalysisModule.jsx; references legacy BP102T/BP108P scheme whereas current Sem I official syllabus places Analytical & Inorganic practicals under BP111P.',
    isMountedInApp: false,
    preservedActionNote: 'Preserved untouched for audit traceability; not mounted in App.jsx.'
  },
  {
    id: 'legacy_analysis_dup_2',
    filePath: 'src/modules/bp106t-inorganic-analysis/AnalysisModule.jsx',
    reportedTitle: 'Pharmaceutical Analysis Laboratory Suite',
    reportedCourseCode: 'BP102T / BP108P',
    activeReplacementPath: 'src/modules/bp106t-inorganic/InorganicModule.jsx',
    activeCourseCode: 'BP106T / BP111P',
    issueType: 'Duplicate Experiment',
    details: 'Exact duplicate file of analysis/AnalysisModule.jsx stored in unmounted directory.',
    isMountedInApp: false,
    preservedActionNote: 'Preserved untouched; unmounted in App.jsx.'
  },
  {
    id: 'legacy_inorg_dup_1',
    filePath: 'src/modules/bp106t-inorganic-analysis/InorganicChemistryModule.jsx',
    reportedTitle: 'Inorganic Chemistry Limit Tests Prototype',
    reportedCourseCode: 'BP104T / BP110P (Legacy header)',
    activeReplacementPath: 'src/modules/bp106t-inorganic/InorganicModule.jsx',
    activeCourseCode: 'BP106T / BP111P',
    issueType: 'Outdated Content',
    details: 'Early prototype (identical to inorganic-chemistry/InorganicChemistryModule.jsx) using dark-only palette and window.alert() prompts.',
    isMountedInApp: false,
    preservedActionNote: 'Preserved untouched; superseded by active BP106T/BP111P InorganicModule.'
  },
  {
    id: 'legacy_inorg_dup_2',
    filePath: 'src/modules/inorganic-chemistry/InorganicChemistryModule.jsx',
    reportedTitle: 'Inorganic Chemistry Limit Tests Prototype',
    reportedCourseCode: 'BP104T / BP110P (Legacy header)',
    activeReplacementPath: 'src/modules/bp106t-inorganic/InorganicModule.jsx',
    activeCourseCode: 'BP106T / BP111P',
    issueType: 'Duplicate Experiment',
    details: 'Unmounted duplicate prototype of bp106t-inorganic-analysis/InorganicChemistryModule.jsx.',
    isMountedInApp: false,
    preservedActionNote: 'Preserved untouched; unmounted in App.jsx.'
  },
  {
    id: 'legacy_pharm_dup_1',
    filePath: 'src/modules/general-pharmacy/GeneralPharmacyModule.jsx',
    reportedTitle: 'Early General Pharmacy Formulation Subset',
    reportedCourseCode: 'BP102T / BP107P (Subset)',
    activeReplacementPath: 'src/modules/bp102t-general-pharmacy/GeneralPharmacyModule.jsx',
    activeCourseCode: 'BP102T / BP107P',
    issueType: 'Outdated Content',
    details: 'Early subset prototype superseded by the 15-formulation + 6-calculator GeneralPharmacyModule.',
    isMountedInApp: false,
    preservedActionNote: 'Preserved untouched; unmounted in App.jsx.'
  },
  {
    id: 'legacy_pharm_dup_2',
    filePath: 'src/modules/pharmaceutics/PharmaceuticsModule.jsx',
    reportedTitle: 'Pharmaceutics Legacy Prototype',
    reportedCourseCode: 'BP102T / BP107P (Legacy)',
    activeReplacementPath: 'src/modules/bp102t-general-pharmacy/GeneralPharmacyModule.jsx',
    activeCourseCode: 'BP102T / BP107P',
    issueType: 'Duplicate Experiment',
    details: 'Unmounted pharmaceutics prototype duplicating early General Pharmacy tools.',
    isMountedInApp: false,
    preservedActionNote: 'Preserved untouched; unmounted in App.jsx.'
  },
  {
    id: 'legacy_cog_dup',
    filePath: 'src/modules/pharmacognosy/PharmacognosyModule.jsx',
    reportedTitle: 'Early Pharmacognosy Microscopy Subset',
    reportedCourseCode: 'BP105T / BP110P (Subset)',
    activeReplacementPath: 'src/modules/bp105t-pharmacognosy/PharmacognosyModule.jsx',
    activeCourseCode: 'BP105T / BP110P',
    issueType: 'Outdated Content',
    details: '5.6 KB early prototype missing Unit V 20 plants, powder microscopy bank, and voucher builder.',
    isMountedInApp: false,
    preservedActionNote: 'Preserved untouched; unmounted in App.jsx.'
  },
  {
    id: 'legacy_python_dup',
    filePath: 'src/modules/python/PythonModule.jsx',
    reportedTitle: 'Early Python IDE Prototype',
    reportedCourseCode: 'BP101T (Prototype)',
    activeReplacementPath: 'src/modules/bp101t-python/PythonModule.jsx',
    activeCourseCode: 'BP101T',
    issueType: 'Outdated Content',
    details: 'Early Pyodide prototype using alert(); superseded by bp101t-python/PythonModule + PythonStudioWorkspace.',
    isMountedInApp: false,
    preservedActionNote: 'Preserved untouched; unmounted in App.jsx.'
  }
];
