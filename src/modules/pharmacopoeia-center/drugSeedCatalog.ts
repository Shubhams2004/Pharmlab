import { DrugRecord } from './types';

const SEED_TS = 1732500000000;

const IP_URL = 'https://www.ipc.gov.in';
const BP_URL = 'https://www.pharmacopoeia.com';
const USP_URL = 'https://www.uspnf.com';
const EUR_URL = 'https://www.edqm.eu/en/european-pharmacopoeia';
const WHO_URL =
  'https://www.who.int/teams/health-product-policy-and-standards/standards-and-specifications/norms-and-standards-for-pharmaceuticals/pharmacopoeia';
const JP_URL = 'https://www.pmda.go.jp/english/rs-sb-std/standards-development/jp/0019.html';

export const INITIAL_DRUG_CATALOG: DrugRecord[] = [
  {
    id: 'drug_paracetamol',
    genericName: 'Paracetamol',
    chemicalName: 'N-(4-hydroxyphenyl)acetamide',
    synonyms: ['Acetaminophen', 'APAP', '4-Acetamidophenol', 'N-Acetyl-p-aminophenol'],
    salts: ['Paracetamol (Free Base/Amide)', 'Propacetamol Hydrochloride (Prodrug)'],
    apiName: 'Paracetamol',
    dosageForms: ['Tablets', 'Oral Suspension', 'Oral Syrup', 'Suppositories', 'IV Infusion'],
    drugClass: 'Analgesic & Antipyretic (Aniline / Para-aminophenol Derivative)',
    molecularFormula: 'C8H9NO2',
    molecularWeight: '151.16 g/mol',
    pubchemCid: '1983',
    chemicalStructureUrl: 'https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/1983/PNG?image_size=large',
    chemicalStructureSource: 'PubChem CID 1983 (NCBI / Public Domain)',
    asset3dQuery: 'paracetamol acetaminophen',
    physicalProperties:
      'White crystalline powder, odorless with a slightly bitter taste; melting point ~168–172°C (textbook reference).',
    solubility:
      'Sparingly soluble in water, freely soluble in ethanol (95%) and acetone, very slightly soluble in ether and dichloromethane.',
    stability:
      'Relatively stable in solid form; susceptible to amide hydrolysis in aqueous acidic/alkaline conditions yielding p-aminophenol and acetic acid.',
    storage: 'Store in tightly closed, light-resistant containers away from excessive heat and moisture.',
    pharmaceuticalApplications:
      'Widely formulated as immediate-release tablets, pediatric suspensions, and suppositories for mild-to-moderate pain and fever; model poorly-to-moderately soluble tablet API for dissolution kinetics.',
    identificationTests: [
      'Infrared (IR) absorption spectrophotometry matching reference spectrum (authorized pharmacopoeial monograph).',
      'UV absorption spectrum in alkaline or methanolic medium (verify exact wavelength & E(1%,1cm) in authorized IP/BP/USP monograph).',
      'Chromogenic ferric chloride test on phenolic hydroxyl group yielding violet-blue color after appropriate preparation (textbook chemical identity).'
    ],
    assayMethods: [
      'UV-Vis Spectrophotometry (absorbance measurement against reference standard in alkaline/methanolic solution)',
      'RP-HPLC assay with UV detection (compendial dosage-form and related-substances assay)',
      'Nitritometric / Cerimetric back-titration after acid hydrolysis to p-aminophenol (classical textbook titrimetry)'
    ],
    analyticalMethods: [
      {
        id: 'am_para_uv',
        technique: 'UV-Vis Spectrophotometry',
        methodName: 'UV Spectrophotometric Assay of Paracetamol',
        purpose: 'Assay',
        principle:
          'Conjugated phenolic amide chromophore exhibits strong π→π* UV absorption proportional to concentration per Beer–Lambert Law (A = εbc).',
        applicableSubstance: 'Paracetamol API & Tablets',
        instrument: 'Double-beam UV-Vis Spectrophotometer with 1 cm matched quartz cuvettes',
        calculations: 'Content (%) = (A_sample / A_std) × (C_std / C_sample) × Potency_std',
        resultInterpretation:
          'Compare calculated % label claim against the official acceptance range in your authorized IP, BP, or USP–NF monograph.',
        sourceReferences: ["Beckett & Stenlake's Practical Pharmaceutical Chemistry", 'Indian Pharmacopoeia (Official Portal)'],
        provenance: 'textbook_derived'
      },
      {
        id: 'am_para_diss',
        technique: 'Dissolution',
        methodName: 'USP Apparatus II (Paddle) Tablet Dissolution Profile',
        purpose: 'Dissolution',
        principle:
          'Evaluates rate of mass transfer from disintegrating tablets across the hydrodynamic diffusion layer (Noyes–Whitney equation).',
        applicableSubstance: 'Paracetamol Immediate-Release Tablets',
        instrument: 'USP Apparatus II Paddle Dissolution Tester (37 ± 0.5°C) + UV-Vis / HPLC',
        calculations: '% Dissolved(t) = [C(t) × V_medium / Label_Claim] × 100',
        resultInterpretation:
          'Evaluate sink index (Cs × V ≥ 3 × Dose) and verify compendial Q-value tolerance directly in your authorized pharmacopoeia.',
        sourceReferences: ['USP General Chapter <711> Portal Reference', "Aulton's Pharmaceutics"],
        provenance: 'textbook_derived',
        relatedInteractiveSimId: 'exp_dissolution_noyes_whitney'
      },
      {
        id: 'am_para_hplc',
        technique: 'HPLC',
        methodName: 'RP-HPLC Purity & 4-Aminophenol Related-Substances Method',
        purpose: 'Purity / Limit Test',
        principle:
          'Separates paracetamol from hydrolytic impurity 4-aminophenol on C18 stationary phase with UV detection.',
        applicableSubstance: 'Paracetamol API & Formulations',
        instrument: 'HPLC System with RP-C18 column and PDA/UV detector',
        resultInterpretation: 'Verify system suitability and 4-aminophenol limit criteria in authorized IP/BP/USP–NF.',
        sourceReferences: ['Clarke’s Analysis of Drugs and Poisons', 'BP / Ph. Eur. Official Portal'],
        provenance: 'textbook_derived'
      }
    ],
    qcTests: [
      'Tablet Weight Variation / Uniformity of Mass',
      'Disintegration & Dissolution Testing (USP Apparatus II)',
      '4-Aminophenol Hydrolysis Impurity Check',
      'Loss on Drying & Sulfated Ash (API)'
    ],
    impurityNotes:
      '4-Aminophenol is a primary hydrolytic degradation product and synthesis precursor; strict compendial limits apply (verify exact ppm threshold in official monograph).',
    calculations: [
      'Beer–Lambert UV concentration & dilution factor calculation',
      'Noyes–Whitney dissolution sink ratio: C_max / C_s ≤ 0.333',
      'HPLC % Assay: (PeakArea_sample / PeakArea_std) × (W_std / W_sample) × Dilution_Factor × Purity_std'
    ],
    academicConnections: [
      {
        subjectCode: 'BP102T',
        subjectTitle: 'General Pharmacy (Theory)',
        unitLabel: 'Unit I & III',
        topicTitle: 'Pharmacopoeias, Model Monograph & Solid Dosage Forms',
        topicId: 'topic_pharmaceutics_dosage_forms',
        departmentId: 'general_pharmacy',
        interactiveSimId: 'exp_dissolution_noyes_whitney',
        recommendedTextbookTitle: "Aulton's Pharmaceutics"
      },
      {
        subjectCode: 'BP101T',
        subjectTitle: 'Basics of Python Programming for Pharmaceutical Sciences',
        unitLabel: 'Unit IV–V',
        topicTitle: 'Dissolution Profiles & PK/ADR Datasets',
        departmentId: 'python',
        interactiveSimId: 'exp_one_compartment_pk'
      }
    ],
    pharmacopoeialRefs: [
      {
        pharmacopoeiaCode: 'IP',
        pharmacopoeiaName: 'Indian Pharmacopoeia',
        monographTitle: 'Paracetamol / Paracetamol Tablets',
        officialPortalUrl: IP_URL,
        monographStatus: 'portal_reference_only',
        notes: 'Monograph existence referenced; import authorized IP PDF to view official tolerances.'
      },
      {
        pharmacopoeiaCode: 'BP',
        pharmacopoeiaName: 'British Pharmacopoeia',
        monographTitle: 'Paracetamol / Paracetamol Tablets',
        officialPortalUrl: BP_URL,
        monographStatus: 'portal_reference_only'
      },
      {
        pharmacopoeiaCode: 'USP-NF',
        pharmacopoeiaName: 'United States Pharmacopeia',
        monographTitle: 'Acetaminophen / Acetaminophen Tablets',
        officialPortalUrl: USP_URL,
        monographStatus: 'portal_reference_only'
      },
      {
        pharmacopoeiaCode: 'Ph. Int.',
        pharmacopoeiaName: 'WHO International Pharmacopoeia',
        monographTitle: 'Paracetamolum (Paracetamol)',
        officialPortalUrl: WHO_URL,
        monographStatus: 'official_listing_verified',
        notes: 'WHO Essential Medicines monograph accessible online via WHO Ph. Int. portal.'
      }
    ],
    evidenceAttachments: [],
    provenanceBySection: {
      identity: {
        provenance: 'public_academic',
        sourceNote: 'PubChem CID 1983 & academic textbook nomenclature',
        verified: true,
        updatedAt: SEED_TS
      },
      pharmaceutical: {
        provenance: 'textbook_derived',
        sourceNote: "Aulton's Pharmaceutics & Tripathi Pharmacology reference metadata",
        verified: true,
        updatedAt: SEED_TS
      },
      analytical: {
        provenance: 'textbook_derived',
        sourceNote: 'Beckett & Stenlake; USP <711> educational framework (tolerances deferred to official monographs)',
        verified: true,
        updatedAt: SEED_TS
      },
      monographs: {
        provenance: 'official_pharmacopoeial',
        sourceNote: 'Official compendium index pointers (IPC, BP, USP, WHO Ph. Int.)',
        verified: true,
        updatedAt: SEED_TS
      }
    },
    bookmarked: false,
    isSystemCatalog: true,
    createdAt: SEED_TS,
    updatedAt: SEED_TS,
    lastOpenedAt: null
  },
  {
    id: 'drug_aspirin',
    genericName: 'Acetylsalicylic Acid',
    chemicalName: '2-(acetyloxy)benzoic acid',
    synonyms: ['Aspirin', 'ASA', '2-Acetoxybenzoic acid'],
    salts: ['Acetylsalicylic Acid', 'Lysine Acetylsalicylate'],
    apiName: 'Acetylsalicylic Acid',
    dosageForms: ['Tablets', 'Enteric-Coated Tablets', 'Chewable Tablets', 'Dispersible Tablets'],
    drugClass: 'NSAID / Antiplatelet Salicylate (COX Inhibitor)',
    molecularFormula: 'C9H8O4',
    molecularWeight: '180.16 g/mol',
    pubchemCid: '2244',
    chemicalStructureUrl: 'https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/2244/PNG?image_size=large',
    chemicalStructureSource: 'PubChem CID 2244 (NCBI / Public Domain)',
    asset3dQuery: 'aspirin acetylsalicylic',
    physicalProperties:
      'Colorless or white crystals or crystalline powder; weak monoprotic organic acid with pKa ≈ 3.50 at 25°C.',
    solubility:
      'Slightly soluble in water (~3.3 mg/mL at 25°C), freely soluble in ethanol (95%), soluble in chloroform and ether; dissolves in alkaline hydroxide/carbonate solutions with hydrolysis.',
    stability:
      'Moisture triggers ester hydrolysis into salicylic acid and acetic acid (characteristic vinegar odor); avoid wet granulation without moisture protection.',
    storage: 'Store in airtight, moisture-resistant containers at controlled room temperature.',
    pharmaceuticalApplications:
      'Analgesic, antipyretic, anti-inflammatory, and low-dose antiplatelet agent; enteric coating protects gastric mucosa and reduces premature hydrolytic degradation.',
    identificationTests: [
      'Infrared (IR) spectrophotometry against reference standard.',
      'Hydrolysis with NaOH followed by acidification gives salicylic acid precipitate and violet color with ferric chloride reagent (free salicylic acid test).'
    ],
    assayMethods: [
      'Acid-Base Back Titration: Hydrolyze with excess standardized 0.5 N NaOH and back-titrate excess alkali with 0.5 N HCl/H2SO4 using phenol red/phenolphthalein',
      'Direct Neutralization Titration in ethanol at low temperature (minimizing ester hydrolysis)',
      'RP-HPLC with UV detection for simultaneous Aspirin & Free Salicylic Acid determination'
    ],
    analyticalMethods: [
      {
        id: 'am_asa_titration',
        technique: 'Titrimetry',
        methodName: 'Alkalimetric / Back-Titration Assay of Acetylsalicylic Acid',
        purpose: 'Assay',
        principle:
          'Both the carboxylic acid group and phenolic ester undergo quantitative neutralization/saponification with standardized NaOH (2 equivalents per mole in hot saponification back-titration; 1 equivalent in cold ethanol direct titration).',
        applicableSubstance: 'Acetylsalicylic Acid API & Tablets',
        instrument: '50 mL Class-A Burette, Erlenmeyer Flask & Water Bath',
        calculations:
          'Back-titration mEq: (V_blank − V_sample) mL × N_acid; cold direct titration: 1 mL 0.1 M NaOH ≡ 18.02 mg C9H8O4.',
        resultInterpretation: 'Verify assay % limits and blank correction in authorized IP/BP/USP monograph.',
        sourceReferences: ["Beckett & Stenlake", "Vogel's Quantitative Chemical Analysis"],
        provenance: 'textbook_derived',
        relatedInteractiveSimId: 'exp_acid_base_titration',
        relatedExperimentId: 'exp_inorg_titration',
        apparatusId: 'app_burette_titration'
      },
      {
        id: 'am_asa_uv',
        technique: 'UV-Vis Spectrophotometry',
        methodName: 'Free Salicylic Acid Limit & UV Assay',
        purpose: 'Purity / Limit Test',
        principle:
          'Free salicylic acid reacts with Fe(III) in acidic medium to form a colored complex measured spectrophotometrically or visually against standard.',
        applicableSubstance: 'Aspirin API & Tablets',
        instrument: 'UV-Vis Spectrophotometer or Matched Nessler Cylinders',
        resultInterpretation: 'Verify maximum free salicylic acid limit % in authorized pharmacopoeia.',
        sourceReferences: ['Indian Pharmacopoeia / British Pharmacopoeia Portal Reference'],
        provenance: 'textbook_derived'
      }
    ],
    qcTests: [
      'Limit Test for Free Salicylic Acid (Degradation Impurity)',
      'Dissolution (Immediate vs Enteric-Coated Delayed Release)',
      'Friability & Tablet Hardness'
    ],
    impurityNotes:
      'Free salicylic acid arises from hydrolytic degradation in damp environments; compendial monographs strictly limit free salicylic acid.',
    calculations: [
      'Henderson–Hasselbalch ionization at gastric/intestinal pH (pKa = 3.50)',
      '1 mL of 0.1 M NaOH ≡ 18.016 mg C9H8O4 (direct neutralization stoichiometry)'
    ],
    academicConnections: [
      {
        subjectCode: 'BP105T',
        subjectTitle: 'Introduction to Pharmacognosy (Theory)',
        unitLabel: 'Unit I',
        topicTitle: 'Historical Milestones in Drug Discovery (Aspirin)',
        departmentId: 'pharmacognosy',
        recommendedTextbookTitle: "Trease and Evans' Pharmacognosy"
      },
      {
        subjectCode: 'BP106T',
        subjectTitle: 'Pharmaceutical Inorganic and Analytical Chemistry',
        unitLabel: 'Unit III',
        topicTitle: 'Weak Acid Neutralization Curves (pKa 3.50)',
        departmentId: 'inorganic',
        experimentId: 'exp_inorg_titration',
        interactiveSimId: 'exp_acid_base_titration',
        apparatusId: 'app_burette_titration',
        recommendedTextbookTitle: "Vogel's Textbook of Quantitative Chemical Analysis"
      }
    ],
    pharmacopoeialRefs: [
      {
        pharmacopoeiaCode: 'IP',
        pharmacopoeiaName: 'Indian Pharmacopoeia',
        monographTitle: 'Aspirin / Aspirin Tablets',
        officialPortalUrl: IP_URL,
        monographStatus: 'portal_reference_only'
      },
      {
        pharmacopoeiaCode: 'BP',
        pharmacopoeiaName: 'British Pharmacopoeia',
        monographTitle: 'Aspirin / Aspirin Tablets',
        officialPortalUrl: BP_URL,
        monographStatus: 'portal_reference_only'
      },
      {
        pharmacopoeiaCode: 'USP-NF',
        pharmacopoeiaName: 'United States Pharmacopeia',
        monographTitle: 'Aspirin / Aspirin Tablets',
        officialPortalUrl: USP_URL,
        monographStatus: 'portal_reference_only'
      },
      {
        pharmacopoeiaCode: 'Ph. Int.',
        pharmacopoeiaName: 'WHO International Pharmacopoeia',
        monographTitle: 'Acidum acetylsalicylicum',
        officialPortalUrl: WHO_URL,
        monographStatus: 'official_listing_verified'
      }
    ],
    evidenceAttachments: [],
    provenanceBySection: {
      identity: {
        provenance: 'public_academic',
        sourceNote: 'PubChem CID 2244 & PharmaLab Visual Library structure asset',
        verified: true,
        updatedAt: SEED_TS
      },
      pharmaceutical: {
        provenance: 'textbook_derived',
        sourceNote: 'BP105T syllabus & pharmaceutics stability textbooks',
        verified: true,
        updatedAt: SEED_TS
      },
      analytical: {
        provenance: 'textbook_derived',
        sourceNote: 'Titration simulator (pKa 3.50) & Vogel quantitative titrimetry',
        verified: true,
        updatedAt: SEED_TS
      },
      monographs: {
        provenance: 'official_pharmacopoeial',
        sourceNote: 'Official compendium index pointers',
        verified: true,
        updatedAt: SEED_TS
      }
    },
    bookmarked: false,
    isSystemCatalog: true,
    createdAt: SEED_TS + 1,
    updatedAt: SEED_TS + 1,
    lastOpenedAt: null
  },
  {
    id: 'drug_sodium_chloride',
    genericName: 'Sodium Chloride',
    chemicalName: 'Sodium chloride',
    synonyms: ['NaCl', 'Common salt', 'Normal saline electrolyte', 'Saline'],
    salts: ['Sodium Chloride (NaCl)'],
    apiName: 'Sodium Chloride',
    dosageForms: [
      '0.9% w/v IV Infusion (Normal Saline)',
      'Oral Rehydration Salts (ORS)',
      'Ophthalmic Isotonic Vehicles',
      'Nasal Irrigation Solutions'
    ],
    drugClass: 'Electrolyte Replenisher & Pharmaceutical Isotonicity Agent',
    molecularFormula: 'NaCl',
    molecularWeight: '58.44 g/mol',
    pubchemCid: '5234',
    chemicalStructureUrl: 'https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/5234/PNG?image_size=large',
    chemicalStructureSource: 'PubChem CID 5234 (NCBI / Public Domain)',
    asset3dQuery: 'burette titration glassware',
    physicalProperties: 'Colorless cubic crystals or white crystalline powder; saline taste.',
    solubility: 'Freely soluble in water (~1 g in 2.8 mL), soluble in glycerin, very slightly soluble in ethanol.',
    stability: 'Chemically stable solid and aqueous solution; aqueous solutions are heat-sterilizable by autoclaving.',
    storage: 'Store in well-closed containers (for ORS packets, moisture-barrier foil packaging).',
    pharmaceuticalApplications:
      'Primary extracellular fluid electrolyte (Na⁺, Cl⁻) in replacement therapy and WHO ORS; reference solute (0.9% w/v, ΔTf = −0.52°C) for adjusting ophthalmic and parenteral isotonicity.',
    identificationTests: [
      'Flame / wet chemical reactions of Sodium (Na⁺) and Chloride (Cl⁻ with AgNO₃ forming curdy white AgCl soluble in dilute NH₄OH).'
    ],
    assayMethods: [
      'Modified Volhard’s Precipitation Titration (excess standardized 0.1 M AgNO₃ back-titrated with 0.1 M NH₄SCN using ferric alum indicator in presence of nitrobenzene/dibutyl phthalate)',
      'Mohr’s Argentometric Titration (neutral medium with K₂CrO₄ indicator)',
      'Potentiometric argentometric titration'
    ],
    analyticalMethods: [
      {
        id: 'am_nacl_volhard',
        technique: 'Titrimetry',
        methodName: 'Assay of Sodium Chloride by Modified Volhard’s Method',
        purpose: 'Assay',
        principle:
          'Chloride precipitates completely as AgCl with excess standardized AgNO₃; nitrobenzene coats AgCl to prevent reaction with thiocyanate during ferric-alum back-titration.',
        applicableSubstance: 'Sodium Chloride API (BP111P Exp 4g)',
        instrument: '50 mL Class-A Burette, Glass-Stoppered Conical Flask',
        procedureSummary:
          'Dissolve accurately weighed NaCl in water, acidify with dil. HNO₃, add excess 0.1 M AgNO₃ and dibutyl phthalate/nitrobenzene, shake vigorously, and titrate excess Ag⁺ with 0.1 M NH₄SCN until persistent reddish-brown ferric thiocyanate endpoint.',
        calculations: '1 mL of 0.1 M AgNO₃ ≡ 5.844 mg NaCl',
        resultInterpretation: 'Verify % w/w purity against official IP/BP/USP limits.',
        sourceReferences: ['BP111P Practical 4(g)', "Vogel's Quantitative Chemical Analysis", 'Indian Pharmacopoeia'],
        provenance: 'textbook_derived',
        relatedExperimentId: 'exp_inorg_titration',
        apparatusId: 'app_burette_titration'
      },
      {
        id: 'am_nacl_limit',
        technique: 'Limit Test',
        methodName: 'IP Limit Tests for Sulphate, Iron, Heavy Metals & Arsenic',
        purpose: 'Purity / Limit Test',
        principle:
          'Side-by-side turbidity/color matching in 50 mL Nessler cylinders (or Gutzeit apparatus for As) against pharmacopoeial reference standards.',
        applicableSubstance: 'Sodium Chloride API',
        instrument: 'Matched 50 mL Nessler Cylinders / Gutzeit Apparatus',
        sourceReferences: ['BP111P Exp 1a–1e'],
        provenance: 'textbook_derived',
        relatedExperimentId: 'exp_inorg_limit_tests',
        apparatusId: 'app_nessler'
      }
    ],
    qcTests: [
      'Acidity or Alkalinity',
      'Limit Tests (Bromides/Iodides, Sulphates, Iron, Heavy Metals, Arsenic)',
      'Loss on Drying',
      'Sterility & Bacterial Endotoxins (for Parenteral Grade)'
    ],
    calculations: [
      'Isotonicity formula: Additional NaCl (g) = (0.009 × V_mL) − (Drug_g × E_value)',
      'Modified Volhard equivalent: 1 mL 0.1 M AgNO₃ ≡ 0.005844 g NaCl'
    ],
    academicConnections: [
      {
        subjectCode: 'BP106T',
        subjectTitle: 'Pharmaceutical Inorganic and Analytical Chemistry',
        unitLabel: 'Unit II & III',
        topicTitle: 'Major Electrolytes & Precipitation Titration (Modified Volhard)',
        topicId: 'topic_analysis_volumetric',
        departmentId: 'inorganic',
        experimentId: 'exp_inorg_titration',
        apparatusId: 'app_burette_titration',
        recommendedTextbookTitle: "Vogel's Textbook of Quantitative Chemical Analysis"
      },
      {
        subjectCode: 'BP102T',
        subjectTitle: 'General Pharmacy & BP107P',
        unitLabel: 'Unit II / Exp 4(a)',
        topicTitle: 'Isotonicity Calculations & WHO ORS Compounding',
        topicId: 'topic_pharmaceutics_dosage_forms',
        departmentId: 'general_pharmacy',
        experimentId: 'exp_pharm_compounding',
        apparatusId: 'app_compounding_mortar',
        recommendedTextbookTitle: 'Remington: The Science and Practice of Pharmacy'
      }
    ],
    pharmacopoeialRefs: [
      {
        pharmacopoeiaCode: 'IP',
        pharmacopoeiaName: 'Indian Pharmacopoeia',
        monographTitle: 'Sodium Chloride / Sodium Chloride Injection',
        officialPortalUrl: IP_URL,
        monographStatus: 'official_listing_verified',
        notes: 'Core BP106T* starred official monograph compound.'
      },
      {
        pharmacopoeiaCode: 'BP',
        pharmacopoeiaName: 'British Pharmacopoeia',
        monographTitle: 'Sodium Chloride',
        officialPortalUrl: BP_URL,
        monographStatus: 'portal_reference_only'
      },
      {
        pharmacopoeiaCode: 'USP-NF',
        pharmacopoeiaName: 'United States Pharmacopeia',
        monographTitle: 'Sodium Chloride',
        officialPortalUrl: USP_URL,
        monographStatus: 'portal_reference_only'
      },
      {
        pharmacopoeiaCode: 'Ph. Int.',
        pharmacopoeiaName: 'WHO International Pharmacopoeia',
        monographTitle: 'Natrii chloridum (Sodium Chloride)',
        officialPortalUrl: WHO_URL,
        monographStatus: 'official_listing_verified'
      }
    ],
    evidenceAttachments: [],
    provenanceBySection: {
      identity: { provenance: 'public_academic', sourceNote: 'PubChem CID 5234 & BP106T syllabus', verified: true, updatedAt: SEED_TS },
      pharmaceutical: { provenance: 'textbook_derived', sourceNote: 'BP102T/BP106T core textbook curriculum', verified: true, updatedAt: SEED_TS },
      analytical: { provenance: 'textbook_derived', sourceNote: 'BP111P Exp 4(g) & Vogel Argentometry', verified: true, updatedAt: SEED_TS },
      monographs: { provenance: 'official_pharmacopoeial', sourceNote: 'IP/BP/USP/Ph. Int. compendium references', verified: true, updatedAt: SEED_TS }
    },
    bookmarked: false,
    isSystemCatalog: true,
    createdAt: SEED_TS + 2,
    updatedAt: SEED_TS + 2,
    lastOpenedAt: null
  },
  {
    id: 'drug_ferrous_sulphate',
    genericName: 'Ferrous Sulphate',
    chemicalName: 'Iron(II) sulfate heptahydrate',
    synonyms: ['Ferrous sulfate', 'Green vitriol', 'Iron(2+) sulfate', 'FeSO4'],
    salts: ['Ferrous Sulphate Heptahydrate (FeSO4·7H2O)', 'Dried Ferrous Sulphate'],
    apiName: 'Ferrous Sulphate',
    dosageForms: ['Coated Tablets', 'Oral Solution / Drops', 'Dried Powder Capsules'],
    drugClass: 'Haematinic (Iron Replacement Agent)',
    molecularFormula: 'FeSO4·7H2O',
    molecularWeight: '278.01 g/mol (heptahydrate)',
    pubchemCid: '24393',
    chemicalStructureUrl: 'https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/24393/PNG?image_size=large',
    chemicalStructureSource: 'PubChem CID 24393 (NCBI / Public Domain)',
    asset3dQuery: 'burette titration glassware',
    physicalProperties: 'Pale bluish-green crystals or crystalline powder; efflorescent in dry air.',
    solubility: 'Freely soluble in water, practically insoluble in ethanol (95%).',
    stability:
      'Oxidizes in moist air to yellowish-brown basic ferric sulphate; preparation and assay media require dilute H₂SO₄ to suppress Fe²⁺ oxidation and hydrolysis.',
    storage: 'Store in tightly closed containers protected from air and moisture.',
    pharmaceuticalApplications:
      'Essential haematinic for iron-deficiency anaemia; synthesized in BP111P Exp 2(c) from iron filings and dilute sulphuric acid.',
    identificationTests: [
      'Reactions of Ferrous salts (Fe²⁺ with potassium ferricyanide gives Turnbull’s blue precipitate) and Sulphates (SO₄²⁻ with BaCl₂ gives white BaSO₄).'
    ],
    assayMethods: [
      'Cerimetric Redox Titration using 0.1 M Ceric Ammonium Sulphate with ferroin indicator in dil. H₂SO₄ (BP111P Exp 4b)',
      'Permanganometric Redox Titration in dil. H₂SO₄ (self-indicating KMnO₄)'
    ],
    analyticalMethods: [
      {
        id: 'am_feso4_cerimetry',
        technique: 'Titrimetry',
        methodName: 'Assay of Ferrous Sulphate by Cerimetry',
        purpose: 'Assay',
        principle:
          'Ce⁴⁺ quantitatively oxidizes Fe²⁺ to Fe³⁺ in acidic sulphuric medium (Ce⁴⁺ + Fe²⁺ → Ce³⁺ + Fe³⁺) detected sharply by ferroin indicator changing from red to pale blue.',
        applicableSubstance: 'Ferrous Sulphate Heptahydrate (BP111P Exp 4b)',
        instrument: '50 mL Class-A Burette & 250 mL Conical Flask',
        procedureSummary:
          'Dissolve weighed sample in freshly boiled/cooled water containing dil. H₂SO₄, add ferroin indicator, and titrate with standardized 0.1 M ammonium cerium(IV) sulphate until red changes to light blue.',
        calculations: '1 mL of 0.1 M Ce(IV) ≡ 27.80 mg FeSO₄·7H₂O (or 15.19 mg anhydrous FeSO₄)',
        resultInterpretation: 'Compare % purity against official monograph specification.',
        sourceReferences: ['BP111P Exp 4(b)', "Beckett & Stenlake", 'Indian Pharmacopoeia'],
        provenance: 'textbook_derived',
        relatedExperimentId: 'exp_inorg_titration',
        apparatusId: 'app_burette_titration'
      }
    ],
    qcTests: ['pH / Acidity', 'Limit Tests for Chloride, Ferric Iron, Heavy Metals & Arsenic'],
    calculations: ['1 mL 0.1 M Ceric Ammonium Sulphate ≡ 27.80 mg FeSO4·7H2O'],
    academicConnections: [
      {
        subjectCode: 'BP106T',
        subjectTitle: 'Pharmaceutical Inorganic and Analytical Chemistry',
        unitLabel: 'Unit III & V / BP111P Exp 2c, 4b',
        topicTitle: 'Haematinics & Cerimetric Redox Titration',
        topicId: 'topic_analysis_volumetric',
        departmentId: 'inorganic',
        experimentId: 'exp_inorg_titration',
        apparatusId: 'app_burette_titration',
        recommendedTextbookTitle: "Bentley & Driver's Pharmaceutical Chemistry"
      }
    ],
    pharmacopoeialRefs: [
      { pharmacopoeiaCode: 'IP', pharmacopoeiaName: 'Indian Pharmacopoeia', monographTitle: 'Ferrous Sulphate / Ferrous Sulphate Tablets', officialPortalUrl: IP_URL, monographStatus: 'official_listing_verified' },
      { pharmacopoeiaCode: 'BP', pharmacopoeiaName: 'British Pharmacopoeia', monographTitle: 'Ferrous Sulfate', officialPortalUrl: BP_URL, monographStatus: 'portal_reference_only' },
      { pharmacopoeiaCode: 'USP-NF', pharmacopoeiaName: 'United States Pharmacopeia', monographTitle: 'Ferrous Sulfate', officialPortalUrl: USP_URL, monographStatus: 'portal_reference_only' },
      { pharmacopoeiaCode: 'Ph. Int.', pharmacopoeiaName: 'WHO International Pharmacopoeia', monographTitle: 'Ferrosi sulfas', officialPortalUrl: WHO_URL, monographStatus: 'official_listing_verified' }
    ],
    evidenceAttachments: [],
    provenanceBySection: {
      identity: { provenance: 'public_academic', sourceNote: 'PubChem CID 24393 & BP106T syllabus', verified: true, updatedAt: SEED_TS },
      pharmaceutical: { provenance: 'textbook_derived', sourceNote: 'BP106T Unit V & BP111P Exp 2(c)', verified: true, updatedAt: SEED_TS },
      analytical: { provenance: 'textbook_derived', sourceNote: 'BP111P Exp 4(b) Cerimetry & Beckett/Stenlake', verified: true, updatedAt: SEED_TS },
      monographs: { provenance: 'official_pharmacopoeial', sourceNote: 'Official compendium portals', verified: true, updatedAt: SEED_TS }
    },
    bookmarked: false,
    isSystemCatalog: true,
    createdAt: SEED_TS + 3,
    updatedAt: SEED_TS + 3,
    lastOpenedAt: null
  },
  {
    id: 'drug_calcium_gluconate',
    genericName: 'Calcium Gluconate',
    chemicalName: 'Calcium D-gluconate monohydrate',
    synonyms: ['Calcium D-gluconate', 'Gluconic acid calcium salt'],
    salts: ['Calcium Gluconate Monohydrate', 'Calcium Gluconate Injection'],
    apiName: 'Calcium Gluconate',
    dosageForms: ['IV Injection (10% w/v)', 'Chewable Tablets', 'Oral Syrup'],
    drugClass: 'Electrolyte & Calcium Replenisher',
    molecularFormula: 'C12H22CaO14',
    molecularWeight: '430.37 g/mol (anhydrous)',
    pubchemCid: '9290',
    chemicalStructureUrl: 'https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/9290/PNG?image_size=large',
    chemicalStructureSource: 'PubChem CID 9290 (NCBI / Public Domain)',
    physicalProperties: 'White crystalline granules or powder, odorless and tasteless.',
    solubility: 'Slowly soluble in water (~1 in 30), freely soluble in boiling water, practically insoluble in ethanol.',
    stability: 'Supersaturated 10% aqueous injections may crystallize if cooled excessively; often stabilized per official monograph rules.',
    storage: 'Store in well-closed containers at room temperature.',
    pharmaceuticalApplications: 'Restores serum calcium in hypocalcaemia, hyperkalemic cardiac toxicity, and magnesium toxicity.',
    identificationTests: ['Calcium ion tests (ammonium oxalate precipitate) and optical rotation / TLC of gluconate.'],
    assayMethods: [
      'Complexometric Disodium EDTA Titration (substitution/direct with MgSO₄ + ammonia buffer pH 10 using Mordant Black II indicator — BP111P Exp 4d)'
    ],
    analyticalMethods: [
      {
        id: 'am_cagluc_edta',
        technique: 'Titrimetry',
        methodName: 'Complexometric EDTA Assay of Calcium Gluconate',
        purpose: 'Assay',
        principle:
          'Chelation of Ca²⁺ by disodium edetate (1:1 stoichiometry); added Mg²⁺–EDTA complex ensures sharp wine-red to pure blue endpoint with Mordant Black II at pH 10.',
        applicableSubstance: 'Calcium Gluconate API (BP111P Exp 4d)',
        instrument: '50 mL Class-A Burette & Erlenmeyer Flask',
        calculations: '1 mL of 0.05 M Disodium EDTA ≡ 22.42 mg C12H22CaO14·H2O',
        sourceReferences: ['BP111P Exp 4(d)', "Vogel's Quantitative Chemical Analysis"],
        provenance: 'textbook_derived',
        relatedExperimentId: 'exp_inorg_titration',
        apparatusId: 'app_burette_titration'
      }
    ],
    qcTests: ['pH', 'Limit Tests for Chloride, Sulphate, Heavy Metals & Arsenic', 'Sucrose/Reducing Sugars'],
    calculations: ['1 mL 0.05 M Disodium EDTA ≡ 22.42 mg monohydrate'],
    academicConnections: [
      {
        subjectCode: 'BP106T',
        subjectTitle: 'Pharmaceutical Inorganic and Analytical Chemistry',
        unitLabel: 'Unit III / BP111P Exp 4d',
        topicTitle: 'Complexometric EDTA Titrations',
        topicId: 'topic_analysis_volumetric',
        departmentId: 'inorganic',
        experimentId: 'exp_inorg_titration',
        apparatusId: 'app_burette_titration'
      }
    ],
    pharmacopoeialRefs: [
      { pharmacopoeiaCode: 'IP', pharmacopoeiaName: 'Indian Pharmacopoeia', monographTitle: 'Calcium Gluconate', officialPortalUrl: IP_URL, monographStatus: 'official_listing_verified' },
      { pharmacopoeiaCode: 'BP', pharmacopoeiaName: 'British Pharmacopoeia', monographTitle: 'Calcium Gluconate', officialPortalUrl: BP_URL, monographStatus: 'portal_reference_only' },
      { pharmacopoeiaCode: 'USP-NF', pharmacopoeiaName: 'United States Pharmacopeia', monographTitle: 'Calcium Gluconate', officialPortalUrl: USP_URL, monographStatus: 'portal_reference_only' }
    ],
    evidenceAttachments: [],
    provenanceBySection: {
      identity: { provenance: 'public_academic', sourceNote: 'PubChem CID 9290 & BP106T syllabus', verified: true, updatedAt: SEED_TS },
      analytical: { provenance: 'textbook_derived', sourceNote: 'BP111P Exp 4(d) Complexometry', verified: true, updatedAt: SEED_TS },
      monographs: { provenance: 'official_pharmacopoeial', sourceNote: 'IP/BP/USP index', verified: true, updatedAt: SEED_TS }
    },
    bookmarked: false,
    isSystemCatalog: true,
    createdAt: SEED_TS + 4,
    updatedAt: SEED_TS + 4,
    lastOpenedAt: null
  },
  {
    id: 'drug_copper_sulphate',
    genericName: 'Copper Sulphate',
    chemicalName: 'Copper(II) sulfate pentahydrate',
    synonyms: ['Cupric sulfate', 'Blue vitriol', 'CuSO4·5H2O'],
    salts: ['Copper Sulphate Pentahydrate'],
    apiName: 'Copper Sulphate',
    dosageForms: ['Topical Solution', 'Oral Emetic Solution (historical/emergency)', 'Analytical Reagent'],
    drugClass: 'Emetic & Antidote (Phosphorus Poisoning) / Fungicidal Salt',
    molecularFormula: 'CuSO4·5H2O',
    molecularWeight: '249.68 g/mol',
    pubchemCid: '24463',
    chemicalStructureUrl: 'https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/24463/PNG?image_size=large',
    chemicalStructureSource: 'PubChem CID 24463 (NCBI / Public Domain)',
    physicalProperties: 'Deep blue triclinic crystals or blue crystalline powder; efflorescent in dry air.',
    solubility: 'Freely soluble in water and glycerin, slightly soluble in ethanol.',
    storage: 'Store in tightly closed containers.',
    pharmaceuticalApplications:
      'Trace mineral supplement, antidote for yellow phosphorus poisoning, emetic agent in BP106T Unit V, and quantitative iodometry analyte in BP111P Exp 4(c).',
    identificationTests: ['Deep azure-blue cuprammonium complex with excess NH₄OH; BaCl₂ test for sulphate.'],
    assayMethods: ['Iodometric Titration (excess KI liberates I₂ titrated with standardized 0.1 M Na₂S₂O₃ using starch & KSCN — BP111P Exp 4c)'],
    analyticalMethods: [
      {
        id: 'am_cuso4_iodo',
        technique: 'Titrimetry',
        methodName: 'Iodometric Assay of Copper Sulphate',
        purpose: 'Assay',
        principle:
          '2Cu²⁺ + 4I⁻ → Cu₂I₂↓ + I₂; liberated iodine is titrated with standardized sodium thiosulphate. Adding KSCN near endpoint releases adsorbed iodine from Cu₂I₂ precipitate.',
        applicableSubstance: 'Copper Sulphate Pentahydrate (BP111P Exp 4c)',
        instrument: '50 mL Class-A Burette & Iodine Flask',
        calculations: '1 mL of 0.1 M Na₂S₂O₃ ≡ 24.97 mg CuSO₄·5H₂O',
        sourceReferences: ['BP111P Exp 4(c)', "Vogel's Quantitative Chemical Analysis"],
        provenance: 'textbook_derived',
        relatedExperimentId: 'exp_inorg_titration',
        apparatusId: 'app_burette_titration'
      }
    ],
    qcTests: ['Limit Tests for Iron, Lead & Arsenic', 'Clarity & Color of Solution'],
    calculations: ['1 mL 0.1 M Na₂S₂O₃ ≡ 24.97 mg CuSO₄·5H₂O'],
    academicConnections: [
      {
        subjectCode: 'BP106T',
        subjectTitle: 'Pharmaceutical Inorganic and Analytical Chemistry',
        unitLabel: 'Unit III & V / BP111P Exp 4c',
        topicTitle: 'Emetics & Iodometric Redox Titration',
        topicId: 'topic_analysis_volumetric',
        departmentId: 'inorganic',
        experimentId: 'exp_inorg_titration',
        apparatusId: 'app_burette_titration'
      }
    ],
    pharmacopoeialRefs: [
      { pharmacopoeiaCode: 'IP', pharmacopoeiaName: 'Indian Pharmacopoeia', monographTitle: 'Copper Sulphate', officialPortalUrl: IP_URL, monographStatus: 'official_listing_verified' },
      { pharmacopoeiaCode: 'BP', pharmacopoeiaName: 'British Pharmacopoeia', monographTitle: 'Copper Sulfate Pentahydrate', officialPortalUrl: BP_URL, monographStatus: 'portal_reference_only' }
    ],
    evidenceAttachments: [],
    provenanceBySection: {
      identity: { provenance: 'public_academic', sourceNote: 'PubChem CID 24463 & BP106T syllabus', verified: true, updatedAt: SEED_TS },
      analytical: { provenance: 'textbook_derived', sourceNote: 'BP111P Exp 4(c) Iodometry', verified: true, updatedAt: SEED_TS }
    },
    bookmarked: false,
    isSystemCatalog: true,
    createdAt: SEED_TS + 5,
    updatedAt: SEED_TS + 5,
    lastOpenedAt: null
  },
  {
    id: 'drug_sodium_benzoate',
    genericName: 'Sodium Benzoate',
    chemicalName: 'Sodium benzoate',
    synonyms: ['Benzoic acid sodium salt', 'E211'],
    salts: ['Sodium Benzoate'],
    apiName: 'Sodium Benzoate',
    dosageForms: ['Oral Syrups & Elixirs (Preservative 0.1–0.2%)', 'Oral Solution for Urea Cycle Disorders'],
    drugClass: 'Antimicrobial Preservative / Excipient & Metabolic Agent',
    molecularFormula: 'C7H5NaO2',
    molecularWeight: '144.10 g/mol',
    pubchemCid: '517055',
    chemicalStructureUrl: 'https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/517055/PNG?image_size=large',
    chemicalStructureSource: 'PubChem CID 517055 (NCBI / Public Domain)',
    physicalProperties: 'White granules, crystalline powder, or flakes; odorless or slight benzoin odor.',
    solubility: 'Freely soluble in water (~1 in 1.8), sparingly soluble in ethanol (90%).',
    stability: 'Maximum antimicrobial activity occurs in acidic formulations (pH ≤ 4.5 where unionized benzoic acid predominates).',
    storage: 'Store in well-closed containers.',
    pharmaceuticalApplications: 'Broadly used antifungal/antimicrobial preservative in oral syrups/liquids and model weak base salt in non-aqueous titrimetry.',
    identificationTests: ['Ferric chloride test yields buff-colored ferric benzoate precipitate; sodium flame test.'],
    assayMethods: [
      'Non-Aqueous Titration with 0.1 M Perchloric Acid (HClO₄) in glacial acetic acid using crystal violet indicator (BP106T Unit III)',
      'Biphasic Acid-Base Titration with HCl in presence of ether (BP111P Exp 4f)'
    ],
    analyticalMethods: [
      {
        id: 'am_nabenz_nonaq',
        technique: 'Titrimetry',
        methodName: 'Non-Aqueous & Biphasic Assay of Sodium Benzoate',
        purpose: 'Assay',
        principle:
          'Glacial acetic acid enhances basicity of the weakly basic benzoate anion, permitting sharp endpoint titration with perchloric acid; alternatively, ether extracts liberated benzoic acid in biphasic aqueous HCl titration.',
        applicableSubstance: 'Sodium Benzoate API (BP111P Exp 4f)',
        instrument: '50 mL Class-A Burette (Moisture-Protected for Non-Aqueous)',
        calculations: '1 mL of 0.1 M HClO₄ ≡ 14.41 mg C₇H₅NaO₂',
        sourceReferences: ['BP106T Unit III', 'BP111P Exp 4(f)', "Beckett & Stenlake"],
        provenance: 'textbook_derived',
        relatedExperimentId: 'exp_inorg_titration',
        apparatusId: 'app_burette_titration'
      }
    ],
    qcTests: ['Acidity/Alkalinity', 'Halogenated Compounds', 'Loss on Drying', 'Heavy Metals'],
    calculations: ['1 mL 0.1 M HClO₄ ≡ 14.41 mg C7H5NaO2'],
    academicConnections: [
      {
        subjectCode: 'BP106T',
        subjectTitle: 'Pharmaceutical Inorganic and Analytical Chemistry',
        unitLabel: 'Unit III / BP111P Exp 4f',
        topicTitle: 'Non-Aqueous & Biphasic Titration of Sodium Benzoate',
        topicId: 'topic_analysis_volumetric',
        departmentId: 'inorganic',
        experimentId: 'exp_inorg_titration',
        apparatusId: 'app_burette_titration'
      }
    ],
    pharmacopoeialRefs: [
      { pharmacopoeiaCode: 'IP', pharmacopoeiaName: 'Indian Pharmacopoeia', monographTitle: 'Sodium Benzoate', officialPortalUrl: IP_URL, monographStatus: 'official_listing_verified' },
      { pharmacopoeiaCode: 'BP', pharmacopoeiaName: 'British Pharmacopoeia', monographTitle: 'Sodium Benzoate', officialPortalUrl: BP_URL, monographStatus: 'portal_reference_only' },
      { pharmacopoeiaCode: 'USP-NF', pharmacopoeiaName: 'United States Pharmacopeia–NF', monographTitle: 'Sodium Benzoate (NF)', officialPortalUrl: USP_URL, monographStatus: 'portal_reference_only' }
    ],
    evidenceAttachments: [],
    provenanceBySection: {
      identity: { provenance: 'public_academic', sourceNote: 'PubChem CID 517055 & BP106T', verified: true, updatedAt: SEED_TS },
      analytical: { provenance: 'textbook_derived', sourceNote: 'BP106T Non-aqueous titrations & BP111P Exp 4(f)', verified: true, updatedAt: SEED_TS }
    },
    bookmarked: false,
    isSystemCatalog: true,
    createdAt: SEED_TS + 6,
    updatedAt: SEED_TS + 6,
    lastOpenedAt: null
  },
  {
    id: 'drug_ammonium_chloride',
    genericName: 'Ammonium Chloride',
    chemicalName: 'Ammonium chloride',
    synonyms: ['Sal ammoniac', 'NH4Cl'],
    salts: ['Ammonium Chloride'],
    apiName: 'Ammonium Chloride',
    dosageForms: ['Expectorant Cough Mixtures', 'Electrolyte Injections'],
    drugClass: 'Expectorant & Systemic Acidifier',
    molecularFormula: 'NH4Cl',
    molecularWeight: '53.49 g/mol',
    pubchemCid: '25517',
    chemicalStructureUrl: 'https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/25517/PNG?image_size=large',
    chemicalStructureSource: 'PubChem CID 25517 (NCBI / Public Domain)',
    physicalProperties: 'White crystalline powder or colorless crystals; cooling saline taste; sublimes on heating.',
    solubility: 'Freely soluble in water, sparingly soluble in ethanol, soluble in glycerin.',
    storage: 'Store in tightly closed containers.',
    pharmaceuticalApplications: 'Reflex saline expectorant in cough syrups and urinary/systemic acidifier.',
    identificationTests: ['Ammonium reactions (NH₃ gas evolved on warming with NaOH) and Chloride reactions (AgNO₃).'],
    assayMethods: [
      'Formal Titration (reacts with neutralized formaldehyde to form hexamine and liberate stoichiometric HCl titrated with 0.1 M NaOH using phenolphthalein — BP111P Exp 4a)'
    ],
    analyticalMethods: [
      {
        id: 'am_nh4cl_formal',
        technique: 'Titrimetry',
        methodName: 'Formal Titration Assay of Ammonium Chloride',
        purpose: 'Assay',
        principle:
          '4NH₄Cl + 6HCHO → (CH₂)₆N₄ (hexamine) + 4HCl + 6H₂O. Because NH₄⁺ is too weak an acid for direct aqueous NaOH titration, formaldehyde converts it to strong acid HCl.',
        applicableSubstance: 'Ammonium Chloride API (BP111P Exp 4a)',
        instrument: '50 mL Class-A Burette & Erlenmeyer Flask',
        calculations: '1 mL of 0.1 M NaOH ≡ 5.349 mg NH₄Cl',
        sourceReferences: ['BP111P Exp 4(a)', "Beckett & Stenlake"],
        provenance: 'textbook_derived',
        relatedExperimentId: 'exp_inorg_titration',
        apparatusId: 'app_burette_titration'
      }
    ],
    qcTests: ['pH', 'Thiocyanates', 'Heavy Metals', 'Sulphated Ash'],
    calculations: ['1 mL 0.1 M NaOH ≡ 5.349 mg NH₄Cl'],
    academicConnections: [
      {
        subjectCode: 'BP106T',
        subjectTitle: 'Pharmaceutical Inorganic and Analytical Chemistry',
        unitLabel: 'Unit V / BP111P Exp 4a',
        topicTitle: 'Expectorants & Formal Acid-Base Titration',
        topicId: 'topic_analysis_volumetric',
        departmentId: 'inorganic',
        experimentId: 'exp_inorg_titration',
        apparatusId: 'app_burette_titration'
      }
    ],
    pharmacopoeialRefs: [
      { pharmacopoeiaCode: 'IP', pharmacopoeiaName: 'Indian Pharmacopoeia', monographTitle: 'Ammonium Chloride', officialPortalUrl: IP_URL, monographStatus: 'official_listing_verified' },
      { pharmacopoeiaCode: 'BP', pharmacopoeiaName: 'British Pharmacopoeia', monographTitle: 'Ammonium Chloride', officialPortalUrl: BP_URL, monographStatus: 'portal_reference_only' }
    ],
    evidenceAttachments: [],
    provenanceBySection: {
      identity: { provenance: 'public_academic', sourceNote: 'PubChem CID 25517 & BP106T*', verified: true, updatedAt: SEED_TS },
      analytical: { provenance: 'textbook_derived', sourceNote: 'BP111P Exp 4(a) Formal Titration', verified: true, updatedAt: SEED_TS }
    },
    bookmarked: false,
    isSystemCatalog: true,
    createdAt: SEED_TS + 7,
    updatedAt: SEED_TS + 7,
    lastOpenedAt: null
  },
  {
    id: 'drug_hydrogen_peroxide',
    genericName: 'Hydrogen Peroxide',
    chemicalName: 'Hydrogen peroxide',
    synonyms: ['H2O2', 'Perhydrol', '20-Volume Hydrogen Peroxide'],
    salts: ['Hydrogen Peroxide Solution (6% w/v / 20 vol)', 'Strong Hydrogen Peroxide (30% w/v)'],
    apiName: 'Hydrogen Peroxide',
    dosageForms: ['Topical Antiseptic Solution (6% w/v / 20-Volume)', 'Ear Drops / Mouthwash Dilutions'],
    drugClass: 'Topical Oxidative Antimicrobial / Antiseptic',
    molecularFormula: 'H2O2',
    molecularWeight: '34.01 g/mol',
    pubchemCid: '784',
    chemicalStructureUrl: 'https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/784/PNG?image_size=large',
    chemicalStructureSource: 'PubChem CID 784 (NCBI / Public Domain)',
    physicalProperties: 'Clear colorless liquid, odorless or faint ozone-like odor; decomposes vigorously in contact with catalase or organic matter.',
    solubility: 'Miscible with water.',
    stability: 'Light, heat, alkalinity, and trace heavy metals accelerate decomposition (2H₂O₂ → 2H₂O + O₂↑); stabilized with trace phosphoric acid or phenacetin/acetanilide.',
    storage: 'Store in light-resistant, vented or loosely stoppered containers in a cool place.',
    pharmaceuticalApplications: 'Wound cleansing antiseptic liberating nascent oxygen effervescence; earwax softener and oxidative disinfectant.',
    identificationTests: ['Chromium trioxide ether blue perchromic acid test; effervescence with KMnO₄ in dil. H₂SO₄.'],
    assayMethods: [
      'Permanganometric Titration with standardized 0.02 M KMnO₄ in dil. H₂SO₄ (BP111P Exp 4e — read UPPER meniscus)',
      'Iodometric titration alternative'
    ],
    analyticalMethods: [
      {
        id: 'am_h2o2_kmno4',
        technique: 'Titrimetry',
        methodName: 'Permanganometry Assay of Hydrogen Peroxide',
        purpose: 'Assay',
        principle:
          '2MnO₄⁻ + 5H₂O₂ + 6H⁺ → 2Mn²⁺ + 5O₂↑ + 8H₂O; KMnO₄ serves as its own indicator giving a persistent pale pink endpoint.',
        applicableSubstance: 'Hydrogen Peroxide Solution (BP111P Exp 4e)',
        instrument: '50 mL Class-A Burette (read UPPER meniscus due to dark purple KMnO₄)',
        calculations: '1 mL of 0.02 M (0.1 N) KMnO₄ ≡ 1.701 mg H₂O₂ (or 0.56 mL O₂ at NTP)',
        sourceReferences: ['BP111P Exp 4(e)', "Vogel's Quantitative Chemical Analysis"],
        provenance: 'textbook_derived',
        relatedExperimentId: 'exp_inorg_titration',
        apparatusId: 'app_burette_titration'
      }
    ],
    qcTests: ['Acidity', 'Non-volatile Residue', 'Preservative/Stabilizer Limit'],
    calculations: ['1 mL 0.02 M KMnO₄ ≡ 1.701 mg H₂O₂'],
    academicConnections: [
      {
        subjectCode: 'BP106T',
        subjectTitle: 'Pharmaceutical Inorganic and Analytical Chemistry',
        unitLabel: 'Unit IV / BP111P Exp 4e',
        topicTitle: 'Oxidative Antimicrobials & Permanganometry',
        topicId: 'topic_analysis_volumetric',
        departmentId: 'inorganic',
        experimentId: 'exp_inorg_titration',
        apparatusId: 'app_burette_titration'
      }
    ],
    pharmacopoeialRefs: [
      { pharmacopoeiaCode: 'IP', pharmacopoeiaName: 'Indian Pharmacopoeia', monographTitle: 'Hydrogen Peroxide Solution (20 Vol)', officialPortalUrl: IP_URL, monographStatus: 'official_listing_verified' },
      { pharmacopoeiaCode: 'BP', pharmacopoeiaName: 'British Pharmacopoeia', monographTitle: 'Hydrogen Peroxide Solution (6 per cent)', officialPortalUrl: BP_URL, monographStatus: 'portal_reference_only' }
    ],
    evidenceAttachments: [],
    provenanceBySection: {
      identity: { provenance: 'public_academic', sourceNote: 'PubChem CID 784 & BP106T*', verified: true, updatedAt: SEED_TS },
      analytical: { provenance: 'textbook_derived', sourceNote: 'BP111P Exp 4(e) Permanganometry', verified: true, updatedAt: SEED_TS }
    },
    bookmarked: false,
    isSystemCatalog: true,
    createdAt: SEED_TS + 8,
    updatedAt: SEED_TS + 8,
    lastOpenedAt: null
  },
  {
    id: 'drug_sodium_bicarbonate',
    genericName: 'Sodium Bicarbonate',
    chemicalName: 'Sodium hydrogen carbonate',
    synonyms: ['Sodium hydrogen carbonate', 'Baking soda', 'NaHCO3'],
    salts: ['Sodium Bicarbonate'],
    apiName: 'Sodium Bicarbonate',
    dosageForms: ['Antacid Tablets / Powders', 'Effervescent Granules', 'IV Injection (8.4% w/v)', 'Ear Drops'],
    drugClass: 'Systemic & Gastric Antacid / Alkalinizing Electrolyte',
    molecularFormula: 'NaHCO3',
    molecularWeight: '84.01 g/mol',
    pubchemCid: '516892',
    chemicalStructureUrl: 'https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/516892/PNG?image_size=large',
    chemicalStructureSource: 'PubChem CID 516892 (NCBI / Public Domain)',
    physicalProperties: 'White crystalline powder; slightly alkaline saline taste.',
    solubility: 'Soluble in water (~1 in 12), practically insoluble in ethanol.',
    stability: 'Aqueous solutions lose CO₂ above ~40°C forming strongly alkaline sodium carbonate; keep effervescent granules bone-dry.',
    storage: 'Store in tightly closed containers in a dry, cool place.',
    pharmaceuticalApplications: 'Rapid-acting systemic antacid, urinary alkalinizer, and CO₂ source with citric/tartaric acid in BP107P effervescent granules.',
    identificationTests: ['Sodium flame test; brisk CO₂ effervescence with dil. HCl; no red precipitate with cold MgSO₄ until boiled (distinguishes bicarbonate from carbonate).'],
    assayMethods: ['Acidimetric Titration with standardized 1 M HCl using methyl orange indicator'],
    analyticalMethods: [
      {
        id: 'am_nahco3_acid',
        technique: 'Titrimetry',
        methodName: 'Direct Acidimetric Assay of Sodium Bicarbonate',
        purpose: 'Assay',
        principle: 'NaHCO₃ + HCl → NaCl + H₂O + CO₂↑ titrated to methyl orange endpoint.',
        applicableSubstance: 'Sodium Bicarbonate API',
        instrument: '50 mL Class-A Burette & Erlenmeyer Flask',
        calculations: '1 mL of 1 M HCl ≡ 84.01 mg NaHCO₃',
        sourceReferences: ['BP106T Unit IV', 'Indian Pharmacopoeia'],
        provenance: 'textbook_derived',
        relatedExperimentId: 'exp_inorg_titration',
        apparatusId: 'app_burette_titration'
      }
    ],
    qcTests: ['Carbonate Impurity / pH', 'Ammonium Compounds', 'Limit Tests (Cl⁻, SO₄²⁻, Fe, Heavy Metals, As)'],
    calculations: ['1 mL 1 M HCl ≡ 84.01 mg NaHCO₃'],
    academicConnections: [
      {
        subjectCode: 'BP106T',
        subjectTitle: 'Pharmaceutical Inorganic and Analytical Chemistry',
        unitLabel: 'Unit IV',
        topicTitle: 'Antacids (Sodium Bicarbonate*)',
        departmentId: 'inorganic',
        experimentId: 'exp_inorg_purity'
      },
      {
        subjectCode: 'BP107P',
        subjectTitle: 'General Pharmacy (Practical)',
        unitLabel: 'Exp 4(b)',
        topicTitle: 'Effervescent Granules Compounding',
        departmentId: 'general_pharmacy',
        experimentId: 'exp_pharm_compounding',
        apparatusId: 'app_compounding_mortar'
      }
    ],
    pharmacopoeialRefs: [
      { pharmacopoeiaCode: 'IP', pharmacopoeiaName: 'Indian Pharmacopoeia', monographTitle: 'Sodium Bicarbonate', officialPortalUrl: IP_URL, monographStatus: 'official_listing_verified' },
      { pharmacopoeiaCode: 'BP', pharmacopoeiaName: 'British Pharmacopoeia', monographTitle: 'Sodium Hydrogen Carbonate', officialPortalUrl: BP_URL, monographStatus: 'portal_reference_only' },
      { pharmacopoeiaCode: 'USP-NF', pharmacopoeiaName: 'United States Pharmacopeia', monographTitle: 'Sodium Bicarbonate', officialPortalUrl: USP_URL, monographStatus: 'portal_reference_only' }
    ],
    evidenceAttachments: [],
    provenanceBySection: {
      identity: { provenance: 'public_academic', sourceNote: 'PubChem CID 516892 & BP106T*', verified: true, updatedAt: SEED_TS },
      analytical: { provenance: 'textbook_derived', sourceNote: 'BP106T Antacids & Acidimetry', verified: true, updatedAt: SEED_TS }
    },
    bookmarked: false,
    isSystemCatalog: true,
    createdAt: SEED_TS + 9,
    updatedAt: SEED_TS + 9,
    lastOpenedAt: null
  },
  {
    id: 'drug_aluminium_hydroxide',
    genericName: 'Aluminium Hydroxide Gel',
    chemicalName: 'Aluminium trihydroxide',
    synonyms: ['Aluminum hydroxide', 'Hydrated alumina', 'Al(OH)3'],
    salts: ['Dried Aluminium Hydroxide Gel', 'Aluminium Hydroxide Oral Suspension'],
    apiName: 'Aluminium Hydroxide',
    dosageForms: ['Oral Antacid Suspension', 'Chewable Antacid Tablets (often combined with Mg(OH)₂)'],
    drugClass: 'Non-Systemic Antacid & Phosphate Binder',
    molecularFormula: 'Al(OH)3',
    molecularWeight: '78.00 g/mol',
    pubchemCid: '10176082',
    chemicalStructureUrl: 'https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/10176082/PNG?image_size=large',
    chemicalStructureSource: 'PubChem CID 10176082 (NCBI / Public Domain)',
    physicalProperties: 'White viscous suspension (gel) or light white amorphous powder (dried gel); tasteless.',
    solubility: 'Practically insoluble in water and ethanol; dissolves slowly in dilute mineral acids and strong alkali hydroxides (amphoteric).',
    storage: 'Store in tightly closed containers; do not freeze aqueous gel suspensions.',
    pharmaceuticalApplications: 'Non-systemic antacid neutralizing gastric HCl without systemic alkalosis; prepared in BP111P Exp 2(a) and evaluated via Acid Neutralizing Capacity (ANC) in Exp 3(b).',
    identificationTests: ['Gelatinous white precipitate dissolving in excess NaOH and re-precipitating with NH₄Cl; Al³⁺ lake reaction.'],
    assayMethods: [
      'Acid Neutralizing Capacity (ANC) Back-Titration (excess 0.5 N HCl at 37°C back-titrated with 0.5 N NaOH to pH 3.5 — BP111P Exp 3b)',
      'Complexometric Back-Titration of Al³⁺ with excess 0.05 M Disodium EDTA and Zinc Sulphate/Lead Nitrate using dithizone/xylenol orange'
    ],
    analyticalMethods: [
      {
        id: 'am_aloh3_anc',
        technique: 'Titrimetry',
        methodName: 'Acid Neutralizing Capacity (ANC) & Complexometric Assay',
        purpose: 'Purity / Limit Test',
        principle:
          'Al(OH)₃ + 3HCl → AlCl₃ + 3H₂O; unreacted acid is back-titrated to determine mEq HCl neutralized per gram of antacid.',
        applicableSubstance: 'Aluminium Hydroxide Gel (BP111P Exp 3b)',
        instrument: '50 mL Burette, 37°C Water Bath / Magnetic Stirrer, pH Meter',
        calculations: 'ANC (mEq/g) = [(V_HCl × N_HCl) − (V_NaOH × N_NaOH)] / Sample_Weight(g)',
        sourceReferences: ['BP111P Exp 3(b)', 'USP <301> / IP Antacid ANC Framework'],
        provenance: 'textbook_derived',
        relatedExperimentId: 'exp_inorg_purity',
        apparatusId: 'app_burette_titration'
      }
    ],
    qcTests: ['Acid Neutralizing Capacity (ANC)', 'pH', 'Limit Tests for Chloride, Sulphate, Heavy Metals & Arsenic'],
    calculations: ['ANC (mEq/g) = (V_HCl·N_HCl − V_NaOH·N_NaOH) / Weight_g'],
    academicConnections: [
      {
        subjectCode: 'BP106T',
        subjectTitle: 'Pharmaceutical Inorganic and Analytical Chemistry',
        unitLabel: 'Unit IV / BP111P Exp 2a & 3b',
        topicTitle: 'Antacids: Preparation & Acid Neutralizing Capacity',
        departmentId: 'inorganic',
        experimentId: 'exp_inorg_purity',
        apparatusId: 'app_burette_titration'
      }
    ],
    pharmacopoeialRefs: [
      { pharmacopoeiaCode: 'IP', pharmacopoeiaName: 'Indian Pharmacopoeia', monographTitle: 'Dried Aluminium Hydroxide Gel', officialPortalUrl: IP_URL, monographStatus: 'official_listing_verified' },
      { pharmacopoeiaCode: 'USP-NF', pharmacopoeiaName: 'United States Pharmacopeia', monographTitle: 'Aluminum Hydroxide Gel', officialPortalUrl: USP_URL, monographStatus: 'portal_reference_only' }
    ],
    evidenceAttachments: [],
    provenanceBySection: {
      identity: { provenance: 'public_academic', sourceNote: 'PubChem & BP106T*', verified: true, updatedAt: SEED_TS },
      analytical: { provenance: 'textbook_derived', sourceNote: 'BP111P Exp 3(b) ANC Back-Titration', verified: true, updatedAt: SEED_TS }
    },
    bookmarked: false,
    isSystemCatalog: true,
    createdAt: SEED_TS + 10,
    updatedAt: SEED_TS + 10,
    lastOpenedAt: null
  },
  {
    id: 'drug_magnesium_sulphate',
    genericName: 'Magnesium Sulphate',
    chemicalName: 'Magnesium sulfate heptahydrate',
    synonyms: ['Epsom salt', 'Magnesium sulfate', 'MgSO4·7H2O'],
    salts: ['Magnesium Sulphate Heptahydrate'],
    apiName: 'Magnesium Sulphate',
    dosageForms: ['Oral Saline Cathartic Powder', 'IV/IM Injection (Eclampsia)', 'Topical Poultice'],
    drugClass: 'Saline Cathartic / Anticonvulsant Electrolyte',
    molecularFormula: 'MgSO4·7H2O',
    molecularWeight: '246.47 g/mol',
    pubchemCid: '24843',
    chemicalStructureUrl: 'https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/24843/PNG?image_size=large',
    chemicalStructureSource: 'PubChem CID 24843 (NCBI / Public Domain)',
    physicalProperties: 'Colorless prismatic crystals or white crystalline powder; cool, saline, bitter taste; effloresces in warm dry air.',
    solubility: 'Very soluble in water, practically insoluble in ethanol.',
    storage: 'Store in tightly closed containers.',
    pharmaceuticalApplications: 'Osmotic saline purgative orally; parenteral anticonvulsant in pre-eclampsia/eclampsia; synthesized in BP111P Exp 2(d).',
    identificationTests: ['White crystalline MgNH₄PO₄ precipitate with NH₄OH + NH₄Cl + Na₂HPO₄; BaCl₂ test for sulphate.'],
    assayMethods: ['Complexometric Disodium EDTA Titration at pH 10 using Mordant Black II (Eriochrome Black T)'],
    analyticalMethods: [
      {
        id: 'am_mgso4_edta',
        technique: 'Titrimetry',
        methodName: 'Complexometric EDTA Assay of Magnesium Sulphate',
        purpose: 'Assay',
        principle: 'Mg²⁺ forms a 1:1 complex with EDTA at pH 10; Mordant Black II shifts from wine-red to pure blue.',
        applicableSubstance: 'Magnesium Sulphate Heptahydrate',
        instrument: '50 mL Class-A Burette & Erlenmeyer Flask',
        calculations: '1 mL of 0.05 M Disodium EDTA ≡ 12.32 mg MgSO₄·7H₂O',
        sourceReferences: ['BP106T Unit III', 'BP111P Exp 2(d)'],
        provenance: 'textbook_derived',
        relatedExperimentId: 'exp_inorg_titration',
        apparatusId: 'app_burette_titration'
      }
    ],
    qcTests: ['pH / Acidity-Alkalinity', 'Limit Tests (Cl⁻, Fe, Heavy Metals, As)', 'Loss on Ignition'],
    calculations: ['1 mL 0.05 M Disodium EDTA ≡ 12.32 mg MgSO₄·7H₂O'],
    academicConnections: [
      {
        subjectCode: 'BP106T',
        subjectTitle: 'Pharmaceutical Inorganic and Analytical Chemistry',
        unitLabel: 'Unit III & IV / BP111P Exp 2d',
        topicTitle: 'Complexometry & Saline Cathartics',
        departmentId: 'inorganic',
        experimentId: 'exp_inorg_preparations'
      }
    ],
    pharmacopoeialRefs: [
      { pharmacopoeiaCode: 'IP', pharmacopoeiaName: 'Indian Pharmacopoeia', monographTitle: 'Magnesium Sulphate', officialPortalUrl: IP_URL, monographStatus: 'official_listing_verified' },
      { pharmacopoeiaCode: 'BP', pharmacopoeiaName: 'British Pharmacopoeia', monographTitle: 'Magnesium Sulfate Heptahydrate', officialPortalUrl: BP_URL, monographStatus: 'portal_reference_only' }
    ],
    evidenceAttachments: [],
    provenanceBySection: {
      identity: { provenance: 'public_academic', sourceNote: 'PubChem CID 24843 & BP106T', verified: true, updatedAt: SEED_TS },
      analytical: { provenance: 'textbook_derived', sourceNote: 'BP106T Complexometric Titrations', verified: true, updatedAt: SEED_TS }
    },
    bookmarked: false,
    isSystemCatalog: true,
    createdAt: SEED_TS + 11,
    updatedAt: SEED_TS + 11,
    lastOpenedAt: null
  },
  {
    id: 'drug_potassium_permanganate',
    genericName: 'Potassium Permanganate',
    chemicalName: 'Potassium permanganate',
    synonyms: ['KMnO4', 'Condy crystals'],
    salts: ['Potassium Permanganate'],
    apiName: 'Potassium Permanganate',
    dosageForms: ['Dilute Topical Antiseptic Solution (1:5,000–1:10,000)', 'Volumetric Titrant'],
    drugClass: 'Oxidizing Topical Antimicrobial / Primary Analytical Titrant',
    molecularFormula: 'KMnO4',
    molecularWeight: '158.03 g/mol',
    pubchemCid: '516875',
    chemicalStructureUrl: 'https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/516875/PNG?image_size=large',
    chemicalStructureSource: 'PubChem CID 516875 (NCBI / Public Domain)',
    physicalProperties: 'Dark purple or bronze-black prismatic crystals with metallic luster.',
    solubility: 'Soluble in water (~1 in 16), forming intensely purple solutions; reacts with organic solvents/ethanol.',
    stability: 'Aqueous volumetric solutions slowly decompose to MnO₂ unless boiled, aged, filtered through sintered glass, and standardized against oxalic acid/As₂O₃.',
    storage: 'Store in well-closed, light-resistant containers away from combustible or reducing substances.',
    pharmaceuticalApplications: 'Topical oxidizing antiseptic/astringent bath; classical self-indicating oxidizing titrant for H₂O₂ and oxalates.',
    identificationTests: ['Violet-purple solution decolorized by H₂O₂ + dil. H₂SO₄; potassium flame test.'],
    assayMethods: ['Iodometric / Oxalic Acid Standardization Titration at 60–70°C in dil. H₂SO₄'],
    analyticalMethods: [
      {
        id: 'am_kmno4_std',
        technique: 'Titrimetry',
        methodName: 'Permanganometric Standardization against Sodium Oxalate / Oxalic Acid',
        purpose: 'Standardization',
        principle: '2MnO₄⁻ + 5C₂O₄²⁻ + 16H⁺ → 2Mn²⁺ + 10CO₂↑ + 8H₂O at 60–70°C (autocatalyzed by Mn²⁺).',
        applicableSubstance: 'Potassium Permanganate Volumetric Reagent & API',
        instrument: '50 mL Burette (UPPER meniscus reading) & Water Bath',
        calculations: 'N₁V₁ = N₂V₂; 1 mL 0.02 M KMnO₄ ≡ 3.161 mg KMnO₄',
        sourceReferences: ['BP106T Unit III–IV', "Vogel's Quantitative Chemical Analysis"],
        provenance: 'textbook_derived',
        relatedExperimentId: 'exp_inorg_titration',
        apparatusId: 'app_burette_titration'
      }
    ],
    qcTests: ['Insoluble Matter (MnO₂)', 'Limit Tests for Chloride & Sulphate'],
    calculations: ['Read UPPER meniscus of dark KMnO₄ solution in burette'],
    academicConnections: [
      {
        subjectCode: 'BP106T',
        subjectTitle: 'Pharmaceutical Inorganic and Analytical Chemistry',
        unitLabel: 'Unit III & IV',
        topicTitle: 'Antimicrobials & Permanganometry',
        departmentId: 'inorganic',
        experimentId: 'exp_inorg_titration'
      }
    ],
    pharmacopoeialRefs: [
      { pharmacopoeiaCode: 'IP', pharmacopoeiaName: 'Indian Pharmacopoeia', monographTitle: 'Potassium Permanganate', officialPortalUrl: IP_URL, monographStatus: 'official_listing_verified' },
      { pharmacopoeiaCode: 'BP', pharmacopoeiaName: 'British Pharmacopoeia', monographTitle: 'Potassium Permanganate', officialPortalUrl: BP_URL, monographStatus: 'portal_reference_only' }
    ],
    evidenceAttachments: [],
    provenanceBySection: {
      identity: { provenance: 'public_academic', sourceNote: 'PubChem CID 516875 & BP106T', verified: true, updatedAt: SEED_TS },
      analytical: { provenance: 'textbook_derived', sourceNote: 'Vogel Permanganometry & BP111P Exp 4', verified: true, updatedAt: SEED_TS }
    },
    bookmarked: false,
    isSystemCatalog: true,
    createdAt: SEED_TS + 12,
    updatedAt: SEED_TS + 12,
    lastOpenedAt: null
  },
  {
    id: 'drug_potassium_iodide',
    genericName: 'Potassium Iodide',
    chemicalName: 'Potassium iodide',
    synonyms: ['KI', 'Lugol solubilizer'],
    salts: ['Potassium Iodide'],
    apiName: 'Potassium Iodide',
    dosageForms: ['Strong Iodine Solution (Lugol’s Solution)', 'Mandl’s Throat Paint', 'Expectorant Mixtures', 'Thyroid Blocking Tablets'],
    drugClass: 'Expectorant / Antithyroid & Iodine Solubilizing Agent',
    molecularFormula: 'KI',
    molecularWeight: '166.00 g/mol',
    pubchemCid: '4875',
    chemicalStructureUrl: 'https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/4875/PNG?image_size=large',
    chemicalStructureSource: 'PubChem CID 4875 (NCBI / Public Domain)',
    physicalProperties: 'Colorless cubic crystals or white granular powder.',
    solubility: 'Very soluble in water (~1 in 0.7), soluble in glycerin and ethanol.',
    storage: 'Store in tightly closed, light-resistant containers.',
    pharmaceuticalApplications: 'Solubilizes elemental I₂ as triiodide (I₃⁻) in Lugol’s solution & Mandl’s paint; expectorant and radioiodine thyroid blocker.',
    identificationTests: ['Yellow PbI₂ precipitate with lead acetate; potassium flame/tartaric test.'],
    assayMethods: ['Andrews Titration with standardized 0.05 M Potassium Iodate (KIO₃) in concentrated HCl with chloroform layer (violet I₂ → colorless ICl)'],
    analyticalMethods: [
      {
        id: 'am_ki_iodate',
        technique: 'Titrimetry',
        methodName: 'Potassium Iodate Assay & Free Iodine/Iodate Purity Test',
        purpose: 'Assay',
        principle: '2I⁻ + IO₃⁻ + 6H⁺ + 3Cl⁻ → 3ICl + 3H₂O; endpoint is complete disappearance of violet iodine color from immiscible chloroform/CH₂Cl₂ layer.',
        applicableSubstance: 'Potassium Iodide (BP111P Exp 3c)',
        instrument: '50 mL Burette & Glass-Stoppered Titration Bottle',
        calculations: '1 mL of 0.05 M KIO₃ ≡ 16.60 mg KI',
        sourceReferences: ['BP111P Exp 3(c)', "Beckett & Stenlake"],
        provenance: 'textbook_derived',
        relatedExperimentId: 'exp_inorg_purity',
        apparatusId: 'app_burette_titration'
      }
    ],
    qcTests: ['Iodate & Free Iodine Impurity Test (starch-H₂SO₄)', 'Alkalinity', 'Limit Tests for Sulphate, Heavy Metals & Barium'],
    calculations: ['1 mL 0.05 M KIO₃ ≡ 16.60 mg KI'],
    academicConnections: [
      {
        subjectCode: 'BP106T',
        subjectTitle: 'Pharmaceutical Inorganic and Analytical Chemistry',
        unitLabel: 'Unit III & V / BP111P Exp 3c',
        topicTitle: 'Potassium Iodate Titrations & Expectorants',
        departmentId: 'inorganic',
        experimentId: 'exp_inorg_purity'
      },
      {
        subjectCode: 'BP107P',
        subjectTitle: 'General Pharmacy (Practical)',
        unitLabel: 'Exp 2c & 7a',
        topicTitle: 'Lugol’s Solution & Compound Iodine Paint',
        departmentId: 'general_pharmacy',
        experimentId: 'exp_pharm_compounding'
      }
    ],
    pharmacopoeialRefs: [
      { pharmacopoeiaCode: 'IP', pharmacopoeiaName: 'Indian Pharmacopoeia', monographTitle: 'Potassium Iodide', officialPortalUrl: IP_URL, monographStatus: 'official_listing_verified' },
      { pharmacopoeiaCode: 'BP', pharmacopoeiaName: 'British Pharmacopoeia', monographTitle: 'Potassium Iodide', officialPortalUrl: BP_URL, monographStatus: 'portal_reference_only' }
    ],
    evidenceAttachments: [],
    provenanceBySection: {
      identity: { provenance: 'public_academic', sourceNote: 'PubChem CID 4875 & BP106T', verified: true, updatedAt: SEED_TS },
      analytical: { provenance: 'textbook_derived', sourceNote: 'BP111P Exp 3(c) KIO₃ Purity & Assay', verified: true, updatedAt: SEED_TS }
    },
    bookmarked: false,
    isSystemCatalog: true,
    createdAt: SEED_TS + 13,
    updatedAt: SEED_TS + 13,
    lastOpenedAt: null
  },
  {
    id: 'drug_zinc_oxide',
    genericName: 'Zinc Oxide',
    chemicalName: 'Oxozinc',
    synonyms: ['ZnO', 'Calamine base component', 'Flowers of zinc'],
    salts: ['Zinc Oxide'],
    apiName: 'Zinc Oxide',
    dosageForms: ['Suppositories (BP107P Exp 5c)', 'Dusting Powders', 'Zinc Ointment & Paste', 'Calamine Lotion'],
    drugClass: 'Topical Astringent, Soothing Protectant & Mild Antiseptic',
    molecularFormula: 'ZnO',
    molecularWeight: '81.38 g/mol',
    pubchemCid: '14806',
    chemicalStructureUrl: 'https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/14806/PNG?image_size=large',
    chemicalStructureSource: 'PubChem CID 14806 (NCBI / Public Domain)',
    physicalProperties: 'Soft, white or faintly yellowish-white amorphous powder; turns yellow reversibly when heated strongly.',
    solubility: 'Practically insoluble in water and ethanol; dissolves in dilute mineral acids and alkali hydroxides (amphoteric).',
    storage: 'Store in tightly closed containers (absorbs atmospheric CO₂ over time forming basic zinc carbonate).',
    pharmaceuticalApplications: 'Compounded in BP107P suppositories (high density, Displacement Value ≈ 4.0 in cocoa butter), dusting powders, and barrier ointments/pastes.',
    identificationTests: ['Reversible thermochromic yellowing on heating; Zn²⁺ white ZnS precipitate or K₄[Fe(CN)₆] test.'],
    assayMethods: ['Back-titration of excess 0.5 M H₂SO₄ with standardized NaOH (or Complexometric EDTA titration at pH 10)'],
    analyticalMethods: [
      {
        id: 'am_zno_acidbase',
        technique: 'Titrimetry',
        methodName: 'Acid-Base Back Titration / EDTA Assay of Zinc Oxide',
        purpose: 'Assay',
        principle: 'ZnO dissolves quantitatively in measured excess mineral acid or is chelated 1:1 with Disodium EDTA at pH 10.',
        applicableSubstance: 'Zinc Oxide API',
        instrument: '50 mL Class-A Burette & Conical Flask',
        calculations: 'Suppository Displacement Formula: Base_Displaced (g) = Drug_Weight (g) / DV',
        sourceReferences: ['BP107P Suppositories', "Cooper & Gunn's Dispensing"],
        provenance: 'textbook_derived',
        relatedExperimentId: 'exp_pharm_suppository',
        apparatusId: 'app_suppository_mould'
      }
    ],
    qcTests: ['Carbonate & HCl-insoluble Matter', 'Limit Tests for Iron, Lead & Arsenic', 'Loss on Ignition'],
    calculations: ['Displacement Value calculation for Cocoa Butter Suppositories (DV ≈ 4.0 for ZnO)'],
    academicConnections: [
      {
        subjectCode: 'BP107P',
        subjectTitle: 'General Pharmacy (Practical)',
        unitLabel: 'Unit V / Exp 5(c)',
        topicTitle: 'Zinc Oxide Suppository & Displacement Value',
        topicId: 'topic_pharmaceutics_dosage_forms',
        departmentId: 'general_pharmacy',
        experimentId: 'exp_pharm_suppository',
        apparatusId: 'app_suppository_mould',
        recommendedTextbookTitle: "Cooper and Gunn's Dispensing"
      }
    ],
    pharmacopoeialRefs: [
      { pharmacopoeiaCode: 'IP', pharmacopoeiaName: 'Indian Pharmacopoeia', monographTitle: 'Zinc Oxide', officialPortalUrl: IP_URL, monographStatus: 'official_listing_verified' },
      { pharmacopoeiaCode: 'BP', pharmacopoeiaName: 'British Pharmacopoeia', monographTitle: 'Zinc Oxide', officialPortalUrl: BP_URL, monographStatus: 'portal_reference_only' }
    ],
    evidenceAttachments: [],
    provenanceBySection: {
      identity: { provenance: 'public_academic', sourceNote: 'PubChem CID 14806 & BP107P', verified: true, updatedAt: SEED_TS },
      pharmaceutical: { provenance: 'textbook_derived', sourceNote: 'BP107P Suppository Displacement Value & Cooper/Gunn', verified: true, updatedAt: SEED_TS }
    },
    bookmarked: false,
    isSystemCatalog: true,
    createdAt: SEED_TS + 14,
    updatedAt: SEED_TS + 14,
    lastOpenedAt: null
  },
  {
    id: 'drug_benzoic_acid',
    genericName: 'Benzoic Acid',
    chemicalName: 'Benzoic acid',
    synonyms: ['Benzenecarboxylic acid', 'Phenylformic acid', 'E210'],
    salts: ['Benzoic Acid', 'Sodium Benzoate'],
    apiName: 'Benzoic Acid',
    dosageForms: ['Whitfield’s Ointment (Compound Benzoic + Salicylic Acid)', 'Preserved Oral Liquids'],
    drugClass: 'Topical Keratolytic/Antifungal & Antimicrobial Preservative',
    molecularFormula: 'C7H6O2',
    molecularWeight: '122.12 g/mol',
    pubchemCid: '243',
    chemicalStructureUrl: 'https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/243/PNG?image_size=large',
    chemicalStructureSource: 'PubChem CID 243 (NCBI / Public Domain)',
    physicalProperties: 'Colorless feathery crystals or white crystalline needles; faint characteristic odor; weak acid (pKa ≈ 4.20).',
    solubility: 'Slightly soluble in cold water (~1 in 300), freely soluble in boiling water, ethanol (95%), chloroform, and ether.',
    storage: 'Store in well-closed containers.',
    pharmaceuticalApplications: 'Combined 6% w/w with 3% w/w salicylic acid in Whitfield’s ointment for superficial fungal infections; acidic preservative.',
    identificationTests: ['Melting point ~121–124°C; neutralized solution forms buff precipitate with FeCl₃.'],
    assayMethods: ['Direct Alkalimetric Titration in warm ethanol with 0.1 M NaOH using phenolphthalein indicator'],
    analyticalMethods: [
      {
        id: 'am_benz_titration',
        technique: 'Titrimetry',
        methodName: 'Alkalimetric Titration of Weak Acid Benzoic Acid (pKa 4.20)',
        purpose: 'Assay',
        principle: 'Dissolving in neutral ethanol suppresses precipitation while NaOH neutralizes COOH quantitatively to phenolphthalein endpoint (pH 8.2–10.0).',
        applicableSubstance: 'Benzoic Acid API (Acid-Base Simulator Preset)',
        instrument: '50 mL Class-A Burette & Erlenmeyer Flask',
        calculations: '1 mL of 0.1 M NaOH ≡ 12.21 mg C₇H₆O₂',
        sourceReferences: ['Interactive Acid-Base Titration Sim', "Beckett & Stenlake"],
        provenance: 'textbook_derived',
        relatedInteractiveSimId: 'exp_acid_base_titration',
        apparatusId: 'app_burette_titration'
      }
    ],
    qcTests: ['Melting Range', 'Chlorinated Compounds', 'Readily Carbonisable Substances', 'Sulphated Ash'],
    calculations: ['1 mL 0.1 M NaOH ≡ 12.21 mg C7H6O2', 'pKa = 4.20 charge-balance equivalence point > 8.2'],
    academicConnections: [
      {
        subjectCode: 'BP107P',
        subjectTitle: 'General Pharmacy (Practical)',
        unitLabel: 'Exp 6',
        topicTitle: 'Whitfield’s Compound Ointment Formulation',
        departmentId: 'general_pharmacy',
        experimentId: 'exp_pharm_compounding'
      },
      {
        subjectCode: 'BP106T',
        subjectTitle: 'Pharmaceutical Inorganic and Analytical Chemistry',
        unitLabel: 'Unit III',
        topicTitle: 'Weak Acid Neutralization & Indicator Selection',
        departmentId: 'inorganic',
        interactiveSimId: 'exp_acid_base_titration'
      }
    ],
    pharmacopoeialRefs: [
      { pharmacopoeiaCode: 'IP', pharmacopoeiaName: 'Indian Pharmacopoeia', monographTitle: 'Benzoic Acid', officialPortalUrl: IP_URL, monographStatus: 'official_listing_verified' },
      { pharmacopoeiaCode: 'BP', pharmacopoeiaName: 'British Pharmacopoeia', monographTitle: 'Benzoic Acid', officialPortalUrl: BP_URL, monographStatus: 'portal_reference_only' }
    ],
    evidenceAttachments: [],
    provenanceBySection: {
      identity: { provenance: 'public_academic', sourceNote: 'PubChem CID 243 & BP107P', verified: true, updatedAt: SEED_TS },
      analytical: { provenance: 'textbook_derived', sourceNote: 'Interactive Titration Simulator (pKa 4.20) & Beckett/Stenlake', verified: true, updatedAt: SEED_TS }
    },
    bookmarked: false,
    isSystemCatalog: true,
    createdAt: SEED_TS + 15,
    updatedAt: SEED_TS + 15,
    lastOpenedAt: null
  },
  {
    id: 'drug_boric_acid',
    genericName: 'Boric Acid',
    chemicalName: 'Trihydroxyborane (Orthoboric acid)',
    synonyms: ['Orthoboric acid', 'Boracic acid', 'H3BO3'],
    salts: ['Boric Acid'],
    apiName: 'Boric Acid',
    dosageForms: ['Ophthalmic Buffer Solutions', 'Dusting Powders (adult restricted)', 'Ear Drops'],
    drugClass: 'Weak Antimicrobial / Ophthalmic Buffer Component',
    molecularFormula: 'H3BO3',
    molecularWeight: '61.83 g/mol',
    pubchemCid: '7628',
    chemicalStructureUrl: 'https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/7628/PNG?image_size=large',
    chemicalStructureSource: 'PubChem CID 7628 (NCBI / Public Domain)',
    physicalProperties: 'White pearly scales or crystalline powder, unctuous to the touch.',
    solubility: 'Soluble in water (~1 in 18) and ethanol; freely soluble in boiling water and glycerin.',
    storage: 'Store in well-closed containers; label clearly for external/ophthalmic use only (systemic toxicity warning on abraded infant skin).',
    pharmaceuticalApplications: 'Monobasic Lewis acid buffer component in ophthalmic vehicles; very weak acid requiring polyols (glycerol/mannitol) for direct alkalimetric assay.',
    identificationTests: ['Burns with green-edged flame in methanol/H₂SO₄ forming volatile methyl borate; turmeric paper turns brownish-red.'],
    assayMethods: ['Polyol-Enhanced Acid-Base Titration (complexing with glycerol or mannitol to form stronger borato-complex acid titrated with 1 M NaOH using phenolphthalein)'],
    analyticalMethods: [
      {
        id: 'am_boric_polyol',
        technique: 'Titrimetry',
        methodName: 'Glycerol/Mannitol-Enhanced Alkalimetric Assay of Boric Acid',
        purpose: 'Assay',
        principle:
          'Boric acid alone (pKa ~9.24) is too weak for sharp aqueous NaOH titration; cis-diols (mannitol/glycerol) chelate borate to raise acidity (pKa ~4–5) giving a crisp phenolphthalein endpoint.',
        applicableSubstance: 'Boric Acid API',
        instrument: '50 mL Burette & Conical Flask',
        calculations: '1 mL of 1 M NaOH ≡ 61.83 mg H₃BO₃',
        sourceReferences: ['BP106T Unit III & IV', "Beckett & Stenlake"],
        provenance: 'textbook_derived',
        relatedExperimentId: 'exp_inorg_titration',
        apparatusId: 'app_burette_titration'
      }
    ],
    qcTests: ['Solubility in Ethanol', 'pH', 'Limit Tests for Sulphate & Heavy Metals'],
    calculations: ['1 mL 1 M NaOH ≡ 61.83 mg H3BO3'],
    academicConnections: [
      {
        subjectCode: 'BP106T',
        subjectTitle: 'Pharmaceutical Inorganic and Analytical Chemistry',
        unitLabel: 'Unit II–IV',
        topicTitle: 'Very Weak Acid Titrations & Antimicrobial Buffers',
        departmentId: 'inorganic',
        experimentId: 'exp_inorg_titration'
      }
    ],
    pharmacopoeialRefs: [
      { pharmacopoeiaCode: 'IP', pharmacopoeiaName: 'Indian Pharmacopoeia', monographTitle: 'Boric Acid', officialPortalUrl: IP_URL, monographStatus: 'official_listing_verified' },
      { pharmacopoeiaCode: 'BP', pharmacopoeiaName: 'British Pharmacopoeia', monographTitle: 'Boric Acid', officialPortalUrl: BP_URL, monographStatus: 'portal_reference_only' }
    ],
    evidenceAttachments: [],
    provenanceBySection: {
      identity: { provenance: 'public_academic', sourceNote: 'PubChem CID 7628 & BP106T', verified: true, updatedAt: SEED_TS },
      analytical: { provenance: 'textbook_derived', sourceNote: 'Beckett & Stenlake Polyol Boric Acid Assay', verified: true, updatedAt: SEED_TS }
    },
    bookmarked: false,
    isSystemCatalog: true,
    createdAt: SEED_TS + 16,
    updatedAt: SEED_TS + 16,
    lastOpenedAt: null
  },
  {
    id: 'drug_amoxicillin',
    genericName: 'Amoxicillin',
    chemicalName: '(2S,5R,6R)-6-[[(2R)-2-amino-2-(4-hydroxyphenyl)acetyl]amino]-3,3-dimethyl-7-oxo-4-thia-1-azabicyclo[3.2.0]heptane-2-carboxylic acid',
    synonyms: ['Amoxycillin', 'Hydroxyampicillin'],
    salts: ['Amoxicillin Trihydrate', 'Amoxicillin Sodium (Sterile)'],
    apiName: 'Amoxicillin',
    dosageForms: ['Capsules', 'Oral Suspension Powder for Reconstitution', 'Dispersible Tablets', 'Injection (Sodium salt)'],
    drugClass: 'Extended-Spectrum Aminopenicillin (Beta-Lactam Antibiotic)',
    molecularFormula: 'C16H19N3O5S',
    molecularWeight: '365.40 g/mol (anhydrous)',
    pubchemCid: '33613',
    chemicalStructureUrl: 'https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/33613/PNG?image_size=large',
    chemicalStructureSource: 'PubChem CID 33613 (NCBI / Public Domain)',
    physicalProperties: 'White or almost white crystalline powder.',
    solubility: 'Slightly soluble in water and methanol, practically insoluble in fatty oils; dissolves in dilute acids and alkali hydroxides.',
    stability: 'Reconstituted pediatric oral suspensions have short refrigerated/room shelf-life due to hydrolytic beta-lactam ring opening.',
    storage: 'Store capsules/dry powder in tightly closed moisture-protected containers.',
    pharmaceuticalApplications: 'Oral broad-spectrum penicillin with high oral bioavailability (~75–90%) modeled in PharmaLab Pharmacokinetics datasets.',
    identificationTests: ['IR spectrum concordance; TLC / HPLC retention match against reference standard.'],
    assayMethods: ['RP-HPLC Assay with UV detection at ~230–254 nm (official compendial potency assay)', 'Iodometric / Mercurimetric beta-lactam titration (historical)'],
    analyticalMethods: [
      {
        id: 'am_amox_hplc',
        technique: 'HPLC',
        methodName: 'Compendial RP-HPLC Potency & Related-Substances Assay',
        purpose: 'Assay',
        principle: 'Isocratic reversed-phase C18 separation using phosphate buffer/acetonitrile mobile phase resolves intact beta-lactam from penicilloic acid degradation peaks.',
        applicableSubstance: 'Amoxicillin Trihydrate & Formulations',
        instrument: 'HPLC with UV Detector & C18 Column',
        sourceReferences: ['BP / USP–NF Official Compendia Reference', 'WHO Ph. Int. Essential Medicines'],
        provenance: 'textbook_derived'
      }
    ],
    qcTests: ['Water Content (Karl Fischer — Trihydrate check)', 'pH', 'Dissolution (Capsules)', 'Sterility & Endotoxins (Sodium Injection)'],
    calculations: ['One-compartment oral absorption Bateman equation: C(t) = [F·D·ka / (Vd·(ka−ke))]·(e^{−ke·t} − e^{−ka·t})'],
    academicConnections: [
      {
        subjectCode: 'BP101T',
        subjectTitle: 'Basics of Python Programming for Pharmaceutical Sciences',
        unitLabel: 'Unit IV–V',
        topicTitle: 'Amoxicillin Oral vs IV Pharmacokinetic Curve Modeling',
        topicId: 'topic_python_pk',
        departmentId: 'python',
        interactiveSimId: 'exp_one_compartment_pk'
      }
    ],
    pharmacopoeialRefs: [
      { pharmacopoeiaCode: 'IP', pharmacopoeiaName: 'Indian Pharmacopoeia', monographTitle: 'Amoxycillin Trihydrate', officialPortalUrl: IP_URL, monographStatus: 'portal_reference_only' },
      { pharmacopoeiaCode: 'Ph. Int.', pharmacopoeiaName: 'WHO International Pharmacopoeia', monographTitle: 'Amoxicillinum trihydricum', officialPortalUrl: WHO_URL, monographStatus: 'official_listing_verified' },
      { pharmacopoeiaCode: 'JP', pharmacopoeiaName: 'Japanese Pharmacopoeia', monographTitle: 'Amoxicillin Hydrate', officialPortalUrl: JP_URL, monographStatus: 'official_listing_verified' }
    ],
    evidenceAttachments: [],
    provenanceBySection: {
      identity: { provenance: 'public_academic', sourceNote: 'PubChem CID 33613 & PharmaLab PK topic', verified: true, updatedAt: SEED_TS },
      analytical: { provenance: 'textbook_derived', sourceNote: 'HPLC beta-lactam assay principles & PK simulation', verified: true, updatedAt: SEED_TS }
    },
    bookmarked: false,
    isSystemCatalog: true,
    createdAt: SEED_TS + 17,
    updatedAt: SEED_TS + 17,
    lastOpenedAt: null
  },
  {
    id: 'drug_chlorhexidine',
    genericName: 'Chlorhexidine Gluconate',
    chemicalName: "1,1'-hexamethylenebis[5-(4-chlorophenyl)biguanide] digluconate",
    synonyms: ['Chlorhexidine digluconate', 'CHX', 'Chlorhexidine'],
    salts: ['Chlorhexidine Digluconate Solution (20% w/v)', 'Chlorhexidine Acetate', 'Chlorhexidine Hydrochloride'],
    apiName: 'Chlorhexidine',
    dosageForms: ['Mouthwash (0.2% w/v — BP107P Exp 7b)', 'Topical Surgical Scrub', 'Antiseptic Cream'],
    drugClass: 'Cationic Bisbiguanide Antiseptic & Oral Antiplaque Agent',
    molecularFormula: 'C22H30Cl2N10·2C6H12O7',
    molecularWeight: '897.76 g/mol',
    pubchemCid: '9552079',
    chemicalStructureUrl: 'https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/9552079/PNG?image_size=large',
    chemicalStructureSource: 'PubChem CID 9552079 (NCBI / Public Domain)',
    physicalProperties: '20% w/v aqueous concentrate is an almost colorless to pale straw-colored liquid; miscible with water.',
    solubility: 'Digluconate salt is freely miscible with water and soluble in acetone and ethanol.',
    stability: 'Incompatible with anionic surfactants (e.g., SLS), soaps, bicarbonates, and chlorides which precipitate insoluble salts; hydrolysis produces trace 4-chloroaniline.',
    storage: 'Store in tightly closed, light-resistant containers below 25°C.',
    pharmaceuticalApplications: 'Compounded as 0.2% w/v Chlorhexidine Mouthwash – IP in BP107P Exp 7(b).',
    identificationTests: ['Bromine/hypobromite alkaline chromogenic test; optical rotation of gluconate counter-ion.'],
    assayMethods: ['Non-aqueous titration with perchloric acid (for acetate/HCl salts) or RP-HPLC / UV assay for digluconate solution'],
    analyticalMethods: [
      {
        id: 'am_chx_hplc',
        technique: 'HPLC',
        methodName: 'HPLC Related-Substances (4-Chloroaniline) & Assay Method',
        purpose: 'Purity / Limit Test',
        principle: 'Monitors intact bisbiguanide and toxic hydrolytic impurity 4-chloroaniline (p-chloroaniline) by RP-HPLC or colorimetric diazotization.',
        applicableSubstance: 'Chlorhexidine Digluconate Solution',
        instrument: 'HPLC with UV detector / UV-Vis Spectrophotometer',
        sourceReferences: ['BP107P Exp 7(b)', 'BP / Ph. Eur. Compendial Reference'],
        provenance: 'textbook_derived'
      }
    ],
    qcTests: ['4-Chloroaniline Limit Test', 'Relative Density & pH', 'Assay of Digluconate Concentrate'],
    calculations: ['C₁V₁ = C₂V₂ dilution from 20% w/v stock concentrate to 0.2% w/v mouthwash (1:100 dilution)'],
    academicConnections: [
      {
        subjectCode: 'BP107P',
        subjectTitle: 'General Pharmacy (Practical)',
        unitLabel: 'Exp 7(b)',
        topicTitle: 'Chlorhexidine Mouthwash – IP Preparation',
        departmentId: 'general_pharmacy',
        experimentId: 'exp_pharm_compounding',
        apparatusId: 'app_compounding_mortar'
      }
    ],
    pharmacopoeialRefs: [
      { pharmacopoeiaCode: 'IP', pharmacopoeiaName: 'Indian Pharmacopoeia', monographTitle: 'Chlorhexidine Gluconate Solution', officialPortalUrl: IP_URL, monographStatus: 'official_listing_verified' },
      { pharmacopoeiaCode: 'BP', pharmacopoeiaName: 'British Pharmacopoeia', monographTitle: 'Chlorhexidine Digluconate Solution', officialPortalUrl: BP_URL, monographStatus: 'portal_reference_only' },
      { pharmacopoeiaCode: 'Ph. Eur.', pharmacopoeiaName: 'European Pharmacopoeia', monographTitle: 'Chlorhexidine digluconate solution', officialPortalUrl: EUR_URL, monographStatus: 'portal_reference_only' }
    ],
    evidenceAttachments: [],
    provenanceBySection: {
      identity: { provenance: 'public_academic', sourceNote: 'PubChem CID 9552079 & BP107P', verified: true, updatedAt: SEED_TS },
      pharmaceutical: { provenance: 'textbook_derived', sourceNote: 'BP107P Exp 7(b) Mouthwash Formulation & Excipient Compatibility', verified: true, updatedAt: SEED_TS }
    },
    bookmarked: false,
    isSystemCatalog: true,
    createdAt: SEED_TS + 18,
    updatedAt: SEED_TS + 18,
    lastOpenedAt: null
  },
  {
    id: 'drug_curcumin',
    genericName: 'Curcumin (Turmeric / Curcuma longa)',
    chemicalName: '(1E,6E)-1,7-bis(4-hydroxy-3-methoxyphenyl)hepta-1,6-diene-3,5-dione',
    synonyms: ['Turmeric', 'Haldi', 'Curcuma longa rhizome', 'Diferuloylmethane'],
    salts: ['Curcuminoids Standardized Extract'],
    apiName: 'Curcumin / Curcuma longa Rhizome',
    dosageForms: ['Crude Rhizome Powder (BP110P Exp 4)', 'Standardized Extract Capsules', 'Topical Paste'],
    drugClass: 'Natural Anti-inflammatory & Antioxidant Phyto-therapeutic Agent',
    molecularFormula: 'C21H20O6',
    molecularWeight: '368.38 g/mol',
    pubchemCid: '969516',
    chemicalStructureUrl: 'https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/969516/PNG?image_size=large',
    chemicalStructureSource: 'PubChem CID 969516 (NCBI / Public Domain)',
    physicalProperties: 'Bright orange-yellow crystalline diarylheptanoid pigment (curcumin) or deep yellow-orange aromatic rhizome powder.',
    solubility: 'Practically insoluble in water; soluble in ethanol, acetone, glacial acetic acid, and alkali hydroxides (turns reddish-brown).',
    storage: 'Store dried crude rhizome and extracts in tightly closed, light-resistant containers away from moisture.',
    pharmaceuticalApplications: 'Unit V BP105T anti-inflammatory/analgesic crude drug; powder microscopy and physicochemical QC (ash, moisture, extractive values) in BP110P.',
    identificationTests: [
      'Powder Microscopy: gelatinized starch masses, cork cells, spiral/reticulate vessels, bright yellow curcuminoid parenchyma cells (BP110P Exp 4).',
      'HPTLC / TLC Rf comparison of curcuminoids under UV 366 nm; boric acid test turning deep red.'
    ],
    assayMethods: [
      'UV-Vis Spectrophotometry at ~420–425 nm in ethanol/acetone for total curcuminoids',
      'RP-HPLC resolving Curcumin, Demethoxycurcumin, and Bisdemethoxycurcumin'
    ],
    analyticalMethods: [
      {
        id: 'am_curc_tlc',
        technique: 'TLC',
        methodName: 'TLC / HPTLC Identification of Curcuminoids in Curcuma longa',
        purpose: 'Identification',
        principle: 'Separates curcumin, demethoxycurcumin, and bisdemethoxycurcumin on silica gel G with fluorescence/UV detection.',
        applicableSubstance: 'Turmeric Powder & Standardized Extract',
        instrument: 'TLC Chamber, Silica Gel 60 F254 Plate, UV Cabinet',
        sourceReferences: ['Trease & Evans Pharmacognosy', 'WHO Quality Control Methods for Medicinal Plant Materials'],
        provenance: 'textbook_derived',
        relatedExperimentId: 'exp_cog_powder',
        apparatusId: 'app_compound_microscope'
      }
    ],
    qcTests: [
      'Powder Microscopy & Organoleptic Evaluation (BP110P Exp 4)',
      'Loss on Drying, Total Ash & Acid-Insoluble Ash (BP110P Exp 6 & 10)',
      'Alcohol-Soluble & Water-Soluble Extractive Values'
    ],
    calculations: ['Total Ash % = (Ash_wt / Drug_wt) × 100', 'Extractive Value % = (Dried_Residue_wt × Total_Vol / Aliquot_Vol / Drug_wt) × 100'],
    academicConnections: [
      {
        subjectCode: 'BP105T',
        subjectTitle: 'Introduction to Pharmacognosy',
        unitLabel: 'Unit III & V / BP110P Exp 4',
        topicTitle: 'Turmeric Powder Microscopy & Crude Drug QC',
        topicId: 'topic_pharmacognosy_microscopy',
        departmentId: 'pharmacognosy',
        experimentId: 'exp_cog_powder',
        apparatusId: 'app_compound_microscope',
        recommendedTextbookTitle: "Trease and Evans' Pharmacognosy"
      }
    ],
    pharmacopoeialRefs: [
      { pharmacopoeiaCode: 'IP', pharmacopoeiaName: 'Indian Pharmacopoeia', monographTitle: 'Turmeric / Curcuminoids', officialPortalUrl: IP_URL, monographStatus: 'portal_reference_only' },
      { pharmacopoeiaCode: 'ChP', pharmacopoeiaName: 'Chinese Pharmacopoeia (Vol. I)', monographTitle: 'Curcumae Longae Rhizoma (Jianghuang)', officialPortalUrl: 'https://www.chp.org.cn', monographStatus: 'portal_reference_only' }
    ],
    evidenceAttachments: [],
    provenanceBySection: {
      identity: { provenance: 'public_academic', sourceNote: 'PubChem CID 969516 & BP105T Unit V', verified: true, updatedAt: SEED_TS },
      analytical: { provenance: 'textbook_derived', sourceNote: 'BP110P Exp 4 & WHO Crude Drug QC Guidelines', verified: true, updatedAt: SEED_TS }
    },
    bookmarked: false,
    isSystemCatalog: true,
    createdAt: SEED_TS + 19,
    updatedAt: SEED_TS + 19,
    lastOpenedAt: null
  }
];
