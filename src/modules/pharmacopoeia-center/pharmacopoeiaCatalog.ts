import { PharmacopoeiaDirectoryEntry } from './types';

export const PHARMACOPOEIA_DIRECTORY: PharmacopoeiaDirectoryEntry[] = [
  {
    id: 'pc_ip',
    code: 'IP',
    name: 'Indian Pharmacopoeia (IP)',
    issuingAuthority:
      'Indian Pharmacopoeia Commission (IPC), Ministry of Health & Family Welfare, Govt. of India',
    jurisdiction: 'India (Drugs and Cosmetics Act, 1940)',
    scopeSummary:
      'Official legally binding standards for drug substances, dosage forms, vaccines, blood products, and phytopharmaceuticals in India.',
    accessType: 'subscription_portal',
    accessSummary:
      'Print/electronic subscription via IPC; attach your authorized local PDF copy inside PharmaLab for full-text search.',
    officialPortalUrl: 'https://www.ipc.gov.in',
    referenceItemId: 'pharma_ip',
    monographStructure: [
      'Title & Chemical Formula / MW',
      'Category, Dose & Description / Solubility',
      'Identification (IR, UV, Chemical Tests)',
      'Tests (pH, Clarity, Related Substances, Limit Tests, LOD/Sulfated Ash)',
      'Assay & Storage'
    ],
    analyticalHighlights: [
      'Apparatus A (Gutzeit) for Arsenic Limit Test (10 ppm)',
      'Nessler cylinder Chloride, Sulphate, Iron & Heavy Metals limit tests',
      'Volumetric assays (Cerimetry, EDTA, Modified Volhard, Non-aqueous)',
      'Dissolution, Disintegration & Uniformity of Weight/Content chapters'
    ],
    bpharmRelevance:
      'Primary compendial standard for BP102T Unit I (model IP monograph), BP107P compounding, BP106T/BP111P limit tests and volumetric assays.'
  },
  {
    id: 'pc_bp',
    code: 'BP',
    name: 'British Pharmacopoeia (BP)',
    issuingAuthority:
      'British Pharmacopoeia Commission / Medicines and Healthcare products Regulatory Agency (MHRA)',
    jurisdiction: 'United Kingdom & Commonwealth references',
    scopeSummary:
      'Official UK collection of standards for medicinal substances, formulated preparations, herbal drugs, and radiopharmaceuticals.',
    accessType: 'subscription_portal',
    accessSummary: 'Institutional or TSO/MHRA subscription required for full monographs.',
    officialPortalUrl: 'https://www.pharmacopoeia.com',
    referenceItemId: 'pharma_bp',
    monographStructure: [
      'Definition & Action/Use',
      'Characters (Appearance, Solubility)',
      'Identification (First & Second Identification Series)',
      'Tests & Impurities (Ph. Eur. harmonised transparency statements)',
      'Assay & Formulated Preparation Standards'
    ],
    analyticalHighlights: [
      'Harmonised Ph. Eur. analytical methods with UK-specific formulated preparation monographs',
      'Clear separation of First (IR/instrumental) and Second (chemical/TLC) identification series',
      'Comprehensive Appendix methods for UV-Vis, HPLC, Titrimetry, and Dissolution'
    ],
    bpharmRelevance:
      'Referenced in BP102T Unit I (Pharmacopoeias), BP107P BPC formulations (Lugol’s, Zinc Oxide, Whitfield), and analytical assays.'
  },
  {
    id: 'pc_usp',
    code: 'USP-NF',
    name: 'United States Pharmacopeia–National Formulary (USP–NF)',
    issuingAuthority: 'United States Pharmacopeial Convention (USP)',
    jurisdiction: 'United States & Global Compendial Reference',
    scopeSummary:
      'Compendial standards for drug substances, dosage forms (USP), pharmaceutical excipients (NF), and numbered General Chapters (<1>–<2000+>).',
    accessType: 'subscription_portal',
    accessSummary: 'Authorized access via USP–NF Online subscription.',
    officialPortalUrl: 'https://www.uspnf.com',
    referenceItemId: 'pharma_usp_nf',
    monographStructure: [
      'Definition, Packaging & Storage',
      'USP Reference Standards (<11>)',
      'Identification & Assay',
      'Impurities & Organic Impurities (<467> Residual Solvents, <232>/<233> Elemental Impurities)',
      'Specific Tests (Dissolution <711>, Uniformity <905>)'
    ],
    analyticalHighlights: [
      'Standardized General Chapters: <711> Dissolution (Apparatus I/II), <857> UV-Vis, <621> Chromatography',
      'National Formulary (NF) global benchmark for pharmaceutical excipient specifications',
      '<1225> Validation of Compendial Procedures'
    ],
    bpharmRelevance:
      'Essential for USP Apparatus II paddle dissolution modeling, excipient standards, and analytical method validation.'
  },
  {
    id: 'pc_eur',
    code: 'Ph. Eur.',
    name: 'European Pharmacopoeia (Ph. Eur.)',
    issuingAuthority:
      'European Directorate for the Quality of Medicines & HealthCare (EDQM), Council of Europe',
    jurisdiction: 'Council of Europe Member States & EU',
    scopeSummary:
      'Legally binding European standards harmonizing active substances, excipients, general analytical methods (2.x), and reagents (4.x).',
    accessType: 'subscription_portal',
    accessSummary: 'EDQM institutional or personal subscription portal.',
    officialPortalUrl: 'https://www.edqm.eu/en/european-pharmacopoeia',
    referenceItemId: 'pharma_eur',
    monographStructure: [
      'Definition & Characters',
      'Identification (IR, TLC, Chemical)',
      'Tests (Related substances, Loss on drying, Sulphated ash)',
      'Assay & Storage',
      'Transparency Note on Potential Impurities (A, B, C...)'
    ],
    analyticalHighlights: [
      'General Methods Chapter 2.2 (Physical & Physicochemical) & Chapter 2.4 (Limit Tests)',
      'Explicit impurity chemical structures & system suitability acceptance criteria',
      'ICH Q4B harmonized pharmacopoeial analytical procedures'
    ],
    bpharmRelevance:
      'Key international comparator alongside IP, BP, and USP–NF for harmonized analytical testing.'
  },
  {
    id: 'pc_who_int',
    code: 'Ph. Int.',
    name: 'WHO International Pharmacopoeia (Ph. Int.)',
    issuingAuthority:
      'World Health Organization (WHO) — Expert Committee on Specifications for Pharmaceutical Preparations',
    jurisdiction: 'Global Public Health / WHO Essential Medicines',
    scopeSummary:
      'Openly accessible WHO quality specifications prioritizing medicines on the WHO Model List of Essential Medicines.',
    accessType: 'open_access_portal',
    accessSummary: 'Free public online access via official WHO International Pharmacopoeia portal.',
    officialPortalUrl:
      'https://www.who.int/teams/health-product-policy-and-standards/standards-and-specifications/norms-and-standards-for-pharmaceuticals/pharmacopoeia',
    referenceItemId: 'pharma_who_int',
    monographStructure: [
      'Chemical Name, Graphic Formula & Relative Molecular Mass',
      'Description, Solubility, Category & Storage',
      'Requirements & Identity Tests (incl. Basic Tests)',
      'Tests for Impurities, Assay & Additional Information'
    ],
    analyticalHighlights: [
      'Publicly readable monographs and Methods of Analysis for resource-limited settings',
      'Includes Basic Tests for rapid pharmaceutical substance verification',
      'Direct coverage of WHO Essential Medicines including ORS, Paracetamol, Amoxicillin & Ferrous salts'
    ],
    bpharmRelevance:
      'Directly accessible open-access benchmark for BP102T Unit I and WHO-formula ORS/essential medicine monographs.'
  },
  {
    id: 'pc_jp',
    code: 'JP',
    name: 'Japanese Pharmacopoeia (JP)',
    issuingAuthority:
      'Ministry of Health, Labour and Welfare (MHLW) & Pharmaceuticals and Medical Devices Agency (PMDA)',
    jurisdiction: 'Japan (ICH Q4B Pharmacopoeial Discussion Group Member)',
    scopeSummary:
      'Official Japanese drug standards specifying drugs, excipients, general tests, UV/IR reference spectra, and crude/Kampo drugs.',
    accessType: 'open_access_portal',
    accessSummary:
      'English translation editions and supplements are published publicly by PMDA/MHLW.',
    officialPortalUrl: 'https://www.pmda.go.jp/english/rs-sb-std/standards-development/jp/0019.html',
    monographStructure: [
      'General Notices & General Rules for Crude Drugs',
      'Official Monographs (Chemical Drugs, Biologicals & Crude Drugs)',
      'General Tests, Processes and Apparatus',
      'Infrared & Ultraviolet-Visible Reference Spectra'
    ],
    analyticalHighlights: [
      'Openly published official English PDFs via PMDA for educational comparison',
      'Dedicated General Rules for Crude Drugs and natural products',
      'ICH Q4B harmonized general test procedures with USP & Ph. Eur.'
    ],
    bpharmRelevance:
      'Demonstrates ICH tri-regional harmonization (USP, Ph. Eur., JP) and crude-drug monograph standards for Pharmacognosy.'
  },
  {
    id: 'pc_chp',
    code: 'ChP',
    name: 'Pharmacopoeia of the People’s Republic of China (ChP)',
    issuingAuthority:
      'Chinese Pharmacopoeia Commission / National Medical Products Administration (NMPA)',
    jurisdiction: 'People’s Republic of China',
    scopeSummary:
      'Comprehensive national compendium featuring dedicated volumes for Traditional Chinese Materia Medica (Vol. I), Chemical Drugs (Vol. II), Biologicals (Vol. III), and General Chapters/Excipients (Vol. IV).',
    accessType: 'national_portal_partial',
    accessSummary:
      'Official commission portal publishes notices and index updates; full monographs require authorized print/digital editions.',
    officialPortalUrl: 'https://www.chp.org.cn',
    monographStructure: [
      'Vol. I: Traditional Chinese Materia Medica & Prepared Slices',
      'Vol. II: Chemical Drug Substances & Preparations',
      'Vol. III: Biological Products',
      'Vol. IV: General Chapters & Pharmaceutical Excipients'
    ],
    analyticalHighlights: [
      'Distinct Vol. I herbal & microscopy monograph framework',
      'TLC fingerprinting and HPLC marker assays for botanical drugs',
      'Expanded Volume IV general analytical and excipient standards'
    ],
    bpharmRelevance:
      'Valuable comparative model for BP105T Traditional Systems (AYUSH/TCM) and botanical quality control.'
  },
  {
    id: 'pc_martindale',
    code: 'Martindale',
    name: 'Martindale: The Complete Drug Reference',
    issuingAuthority: 'Pharmaceutical Press (Royal Pharmaceutical Society)',
    jurisdiction: 'Global Clinical & Pharmacotherapeutic Reference',
    scopeSummary:
      'Authoritative international drug information encyclopedia summarizing clinical pharmacology, nomenclature, international synonyms, pharmacokinetics, and dosage forms.',
    accessType: 'subscription_portal',
    accessSummary: 'Institutional subscription via MedicinesComplete or print edition.',
    officialPortalUrl: 'https://www.pharmaceuticalpress.com',
    referenceItemId: 'hb_martindale',
    monographStructure: [
      'Synonyms, Chemical Identifiers & Physicochemical Notes',
      'Adverse Effects, Precautions & Interactions',
      'Pharmacokinetics & Therapeutic Uses',
      'Pharmacopoeial Preparation Cross-References (BP, USP, Ph. Eur., IP)'
    ],
    analyticalHighlights: [
      'Cross-references international synonyms and salt forms across global pharmacopoeias',
      'Connects formulation/stability notes to clinical therapeutics'
    ],
    bpharmRelevance:
      'Essential bridge between drug nomenclature/synonyms, dosage forms, and clinical pharmacology.'
  }
];
