import { DigestiveHistologySpecimen } from '../types';

export const ENDOCRINE_LYMPHATIC_MSK_SPECIMENS: DigestiveHistologySpecimen[] = [
  // =========================================================================
  // 29. THYROID GLAND
  // =========================================================================
  {
    id: 'hist_thyroid_gland',
    orderIndex: 29,
    visualId: 'builtin_hist_thyroid_gland',
    subjectId: 'subj_hist_thyroid_gland',
    anatomyCatalogId: 'anat_35_thyroid_gland',
    systemId: 'endocrine',
    systemLabel: 'Endocrine System',
    difficulty: 'easy',
    opticalMagnificationLabel: '100× Objective Capture',
    studyTopicId: 'topic_endocrine_system',
    studySubjectCode: 'BP104T',
    organName: 'Thyroid Gland',
    scientificName: 'Glandula thyroidea',
    regionGroup: 'endocrine',
    tissueName: 'Thyroid Gland — Colloid-Filled Follicles, Follicular Epithelium & Parafollicular C-Cells',
    stain: 'H&E',
    magnificationNote: '100× optical capture showcasing spherical thyroid follicles filled with eosinophilic thyroglobulin colloid',
    specimenScopeNote:
      'Authentic 100× CC0 micrograph showing tightly packed spherical thyroid follicles lined by simple cuboidal follicular cells enclosing uniform pink thyroglobulin colloid with scalloped peripheral resorption vacuoles.',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/6/6b/Colloid_Filled_Lumens_in_Human_Thyroid_Gland_%2832546734627%29.jpg',
    fullResolutionUrl:
      'https://upload.wikimedia.org/wikipedia/commons/6/6b/Colloid_Filled_Lumens_in_Human_Thyroid_Gland_%2832546734627%29.jpg',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Colloid_Filled_Lumens_in_Human_Thyroid_Gland_(32546734627).jpg',
    width: 3264,
    height: 1840,
    creator: 'Berkshire Community College Bioscience Image Library',
    license: 'CC0',
    licenseUrl: 'http://creativecommons.org/publicdomain/zero/1.0/deed.en',
    attribution: 'Berkshire Community College Bioscience Image Library · Wikimedia Commons (CC0)',
    verificationStatus: 'source_verified',
    tissueIdentificationGuide:
      'The thyroid is uniquely organized into variable-sized spherical Follicles—unlike all other endocrine glands (which arrange cells in cords or clusters). Each follicle is ringed by simple cuboidal-to-low-columnar thyrocytes enclosing dense pink homogeneous thyroglobulin Colloid, with scattered pale parafollicular C-cells nestled along follicular borders.',
    keyMicroscopicStructures: [
      'Thyroid follicles lined by simple cuboidal follicular cells (synthesize T₃ & T₄)',
      'Eosinophilic homogeneous Colloid core (extracellular thyroglobulin reservoir)',
      'Scalloped colloid resorption vacuoles near active TSH-stimulated cells',
      'Parafollicular (C) cells secreting calcitonin + rich interfollicular fenestrated capillaries'
    ],
    histologicalCharacteristics: [
      'Only endocrine organ storing ~2–3 months of hormone extracellularly inside follicular lumens.',
      'Cell height reflects TSH activity: flat/squamous when hypoactive, tall columnar with scalloped colloid in hyperactive Graves-like stimulation.'
    ],
    practicalExamPoints: [
      'Thyroid Spotting Rule: Round/oval sacs packed with smooth pink colloid + simple cuboidal wall.',
      'Unlike mammary or salivary glands, thyroid has NO excretory ducts.'
    ],
    differentialFeatures: [
      {
        compareWith: 'Alveoli / Renal Tubules',
        distinguishingPoint:
          'Thyroid follicles are packed with dense eosinophilic colloid; lung alveoli are empty angular air sacs and renal tubules are small uniform rings with clear lumens.'
      },
      {
        compareWith: 'Adrenal Gland',
        distinguishingPoint:
          'Thyroid forms colloid-filled follicles; adrenal cortex arranges lipid-rich cells in concentric glomerular/fasciculata cords without follicles.'
      }
    ],
    acceptedSpotAnswers: ['thyroid', 'thyroid gland', 'thyroid follicles', 'glandula thyroidea'],
    spottingCluePrompt:
      'Identify this unique ductless endocrine gland composed of spherical simple-cuboidal follicles packed with smooth pink thyroglobulin colloid.',
    structures: [
      {
        id: 'thy_colloid',
        shortCode: '1',
        label: 'Thyroglobulin Colloid Core',
        tissueLayer: 'Follicular Lumen',
        layerGroup: 'specialized',
        xPercent: 48,
        yPercent: 46,
        regionBox: { x: 34, y: 30, width: 28, height: 30 },
        definition: 'Extracellular glycoprotein storage pool of iodinated thyroglobulin (precursor to T₃ and T₄).',
        location: 'Bright homogeneous pink interior of each spherical sac',
        diagnosticAppearance: 'Smooth glossy eosinophilic fill sometimes showing marginal retraction clefts.',
        functionRole: 'Stores 2–3 months of thyroid hormone capacity for rapid TSH-triggered release.',
        pharmaceuticalRelevance: 'Propylthiouracil (PTU) and methimazole inhibit thyroid peroxidase (TPO) iodination/coupling inside the follicular colloid border.'
      },
      {
        id: 'thy_epith',
        shortCode: '2',
        label: 'Follicular Epithelial Cells (Thyrocytes)',
        tissueLayer: 'Follicular Wall',
        layerGroup: 'epithelium_parenchyma',
        xPercent: 32,
        yPercent: 48,
        regionBox: { x: 26, y: 38, width: 12, height: 20 },
        definition: 'Simple cuboidal cells trapping iodide (NIS symporter), oxidizing it via TPO, and endocytosing colloid.',
        location: 'Cellular necklace ringing each colloid pool',
        diagnosticAppearance: 'Single row of uniform cuboidal cells with dark round central nuclei.',
        functionRole: 'Synthesizes thyroglobulin and releases active triiodothyronine (T₃) and thyroxine (T₄).',
        pharmaceuticalRelevance: 'Levothyroxine replaces T₄ in hypothyroidism; ¹³¹I radioiodine selectively ablates hyperactive follicular cells.'
      },
      {
        id: 'thy_interstitium',
        shortCode: '3',
        label: 'Parafollicular C-Cells & Fenestrated Stroma',
        tissueLayer: 'Interfollicular Space',
        layerGroup: 'stroma_connective',
        xPercent: 68,
        yPercent: 54,
        regionBox: { x: 60, y: 44, width: 18, height: 22 },
        definition: 'Thin interfollicular connective tissue holding fenestrated capillaries and pale parafollicular C-cells.',
        location: 'Narrow septa wedged between adjacent round follicles',
        diagnosticAppearance: 'Vascularized cellular septa with occasional larger pale clear C-cells.',
        functionRole: 'C-cells secrete calcitonin to lower blood Ca²⁺; capillaries transport released T₃/T₄ systemically.'
      }
    ],
    spottingQuestions: [
      {
        id: 'thy_q1',
        difficulty: 'easy',
        questionKind: 'organ_spot',
        question: 'What proteinaceous substance fills the spherical lumens of thyroid follicles on H&E microscopy?',
        options: ['Mucin', 'Thyroglobulin colloid', 'Keratin', 'Hyaline matrix'],
        correctIndex: 1,
        explanation: 'Thyroid follicles store iodinated thyroglobulin colloid extracellularly until TSH stimulates endocytosis and cleavage into T₃ and T₄.'
      },
      {
        id: 'thy_q2',
        difficulty: 'moderate',
        questionKind: 'structure_id',
        question: 'Parafollicular (C) cells situated adjacent to thyroid follicles secrete which calcium-regulating hormone?',
        options: ['Parathyroid hormone (PTH)', 'Calcitonin', 'Aldosterone', 'TSH'],
        correctIndex: 1,
        explanation: 'Neural-crest-derived parafollicular C-cells secrete calcitonin, which inhibits osteoclastic bone resorption and lowers serum Ca²⁺.'
      },
      {
        id: 'thy_q3',
        difficulty: 'difficult',
        questionKind: 'theory',
        question: 'Antithyroid thioamides (methimazole, carbimazole, PTU) act directly inside thyroid follicles by inhibiting:',
        options: ['Calcitonin transcription', 'Thyroid peroxidase (TPO)–catalyzed iodide organification and iodotyrosine coupling', 'Anterior pituitary TSH release', 'Peripheral albumin binding'],
        correctIndex: 1,
        explanation: 'Methimazole and PTU inhibit TPO at the apical follicular-colloid interface, halting MIT/DIT formation and T₃/T₄ synthesis.'
      }
    ]
  },

  // =========================================================================
  // 30. PARATHYROID GLAND
  // =========================================================================
  {
    id: 'hist_parathyroid_gland',
    orderIndex: 30,
    visualId: 'builtin_hist_parathyroid_gland',
    subjectId: 'subj_hist_parathyroid_gland',
    anatomyCatalogId: 'anat_36_parathyroid_glands',
    systemId: 'endocrine',
    systemLabel: 'Endocrine System',
    difficulty: 'moderate',
    opticalMagnificationLabel: 'Intermediate-Power Parenchyma',
    studyTopicId: 'topic_endocrine_system',
    studySubjectCode: 'BP104T',
    organName: 'Parathyroid Gland',
    scientificName: 'Glandula parathyroidea',
    regionGroup: 'endocrine',
    tissueName: 'Parathyroid Gland — Chief Cells, Eosinophilic Oxyphil Cell Nests & Stromal Adipocytes',
    stain: 'H&E',
    magnificationNote: 'Intermediate magnification demonstrating Chief cells, bright pink Oxyphil clusters, and mature adipocytes',
    specimenScopeNote:
      'Authentic CC BY-SA 3.0 micrograph by Nephron illustrating adult human parathyroid architecture: dense cords of small dark Chief cells, cohesive islands of bright pink granular Oxyphil cells, and interspersed clear stromal adipocytes.',
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/4/4a/Parathyroid_gland_intermed_mag.jpg',
    fullResolutionUrl: 'https://upload.wikimedia.org/wikipedia/commons/4/4a/Parathyroid_gland_intermed_mag.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Parathyroid_gland_intermed_mag.jpg',
    width: 4272,
    height: 2848,
    creator: 'Nephron',
    license: 'CC BY-SA 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0',
    attribution: 'Nephron · Wikimedia Commons (CC BY-SA 3.0)',
    verificationStatus: 'source_verified',
    tissueIdentificationGuide:
      'In contrast to adjacent colloid-filled thyroid follicles, the parathyroid gland consists of packed sheets and cords of tiny polygonal Chief (principal) cells intermixed with striking islands of larger deeply pink/eosinophilic Oxyphil cells (mitochondria-rich) and increasing numbers of clear white stromal adipocytes with age.',
    keyMicroscopicStructures: [
      'Chief (Principal) cells (small dark-nucleated cells secreting PTH)',
      'Oxyphil cell nests (larger, intensely eosinophilic mitochondria-rich cells appearing after puberty)',
      'Interspersed white unilocular stromal adipocytes (up to 30–50% of adult gland)',
      'Thin fibrous capsule & sinusoidal capillary network'
    ],
    histologicalCharacteristics: [
      'No follicles and no colloid (rare tiny cystic pseudofollicles may occur, unlike uniform thyroid parenchyma).',
      'Chief cells monitor ionized serum Ca²⁺ directly via Calcium-Sensing Receptors (CaSR) to titrate PTH secretion.'
    ],
    practicalExamPoints: [
      'Parathyroid Triad: (1) Small dark Chief cells + (2) Bright pink Oxyphil nests + (3) Clear white stromal fat cells.',
      'Unlike anterior pituitary (which lacks stromal fat), adult parathyroid is liberally infiltrated by adipocytes.'
    ],
    differentialFeatures: [
      {
        compareWith: 'Thyroid Gland',
        distinguishingPoint:
          'Parathyroid consists of solid cords of Chief + Oxyphil cells mixed with adipocytes; thyroid consists of colloid-filled follicles.'
      }
    ],
    acceptedSpotAnswers: ['parathyroid', 'parathyroid gland', 'glandula parathyroidea'],
    spottingCluePrompt:
      'Identify this compact endocrine gland lacking colloid follicles that displays crowded small Chief cells, clusters of intensely pink granular Oxyphil cells, and scattered clear white stromal adipocytes.',
    structures: [
      {
        id: 'para_chief',
        shortCode: '1',
        label: 'Chief (Principal) Cells',
        tissueLayer: 'Endocrine Parenchyma',
        layerGroup: 'epithelium_parenchyma',
        xPercent: 48,
        yPercent: 42,
        regionBox: { x: 30, y: 26, width: 32, height: 32 },
        definition: 'Predominant small polygonal cells with central round dark nuclei and pale/slightly amphophilic cytoplasm.',
        location: 'Dense blue-purple cellular cords throughout the gland',
        diagnosticAppearance: 'Crowded small nuclei packed with minimal pale cytoplasm.',
        functionRole: 'Synthesizes and secretes Parathyroid Hormone (PTH) to raise serum Ca²⁺ via bone, kidney, and calcitriol activation.',
        pharmaceuticalRelevance: 'Cinacalcet acts as a calcimimetic on chief-cell CaSR receptors to suppress PTH in secondary hyperparathyroidism; teriparatide is recombinant PTH(1–34).'
      },
      {
        id: 'para_oxyphil',
        shortCode: '2',
        label: 'Oxyphil Cell Cluster',
        tissueLayer: 'Endocrine Nest',
        layerGroup: 'specialized',
        xPercent: 25,
        yPercent: 52,
        regionBox: { x: 12, y: 38, width: 22, height: 28 },
        definition: 'Larger polygonal cells packed with dense mitochondria giving intensely pink granular cytoplasm.',
        location: 'Distinct bright eosinophilic pink island on left/center-left',
        diagnosticAppearance: 'Cohesive bright pink island contrasting sharply against darker Chief cells.',
        functionRole: 'Exact physiological role uncertain; increases progressively after puberty.'
      },
      {
        id: 'para_fat',
        shortCode: '3',
        label: 'Stromal Adipocytes',
        tissueLayer: 'Interstitial Stroma',
        layerGroup: 'stroma_connective',
        xPercent: 72,
        yPercent: 60,
        regionBox: { x: 60, y: 46, width: 24, height: 28 },
        definition: 'Mature unilocular fat cells normally interspersed throughout adult parathyroid parenchyma.',
        location: 'Crisp empty white oval rings scattered across right/lower field',
        diagnosticAppearance: 'Large clear white lipid vacuoles with flattened peripheral nuclei.',
        functionRole: 'Normal physiological stromal component; loss of stromal fat indicates parathyroid hyperplasia or adenoma.'
      }
    ],
    spottingQuestions: [
      {
        id: 'para_q1',
        difficulty: 'easy',
        questionKind: 'organ_spot',
        question: 'Which cell population in the parathyroid gland synthesizes and secretes Parathyroid Hormone (PTH)?',
        options: ['Oxyphil cells only', 'Chief (principal) cells', 'Parafollicular C-cells', 'Zona glomerulosa cells'],
        correctIndex: 1,
        explanation: 'Chief cells are the major functional endocrine cells secreting PTH in response to low ionized serum Ca²⁺.'
      },
      {
        id: 'para_q2',
        difficulty: 'moderate',
        questionKind: 'structure_id',
        question: 'Why do oxyphil cells stain intensely bright eosinophilic pink compared with surrounding chief cells?',
        options: ['They store thyroglobulin colloid', 'Their cytoplasm is packed with abundant mitochondria', 'They contain lipid vacuoles', 'They secrete mucin'],
        correctIndex: 1,
        explanation: 'Oxyphil cells are larger than chief cells and are packed with eosinophilic mitochondria.'
      },
      {
        id: 'para_q3',
        difficulty: 'difficult',
        questionKind: 'theory',
        question: 'Cinacalcet lowers elevated PTH secretion in chronic kidney disease by acting as an allosteric agonist on which Chief-cell target?',
        options: ['Vitamin D nuclear receptor', 'Calcium-Sensing Receptor (CaSR)', 'RANKL receptor', 'TSH GPCR'],
        correctIndex: 1,
        explanation: 'Cinacalcet sensitizes Chief-cell Calcium-Sensing Receptors (CaSR) to extracellular Ca²⁺, suppressing PTH synthesis and secretion.'
      }
    ]
  },

  // =========================================================================
  // 31. ADRENAL GLAND
  // =========================================================================
  {
    id: 'hist_adrenal_gland',
    orderIndex: 31,
    visualId: 'builtin_hist_adrenal_gland',
    subjectId: 'subj_hist_adrenal_gland',
    anatomyCatalogId: 'anat_38_adrenal_glands',
    systemId: 'endocrine',
    systemLabel: 'Endocrine System',
    difficulty: 'moderate',
    opticalMagnificationLabel: 'Low-Power Cortex–Medulla Section',
    studyTopicId: 'topic_endocrine_system',
    studySubjectCode: 'BP104T',
    organName: 'Adrenal Gland',
    scientificName: 'Glandula suprarenalis',
    regionGroup: 'endocrine',
    tissueName: 'Adrenal Gland — Capsule, Three Cortical Zones (GFR) & Catecholamine Medulla',
    stain: 'H&E',
    magnificationNote: 'Unlabelled cortex-to-medulla overview (Primary) + labelled learning-only zonal legend (hidden in Spotting)',
    specimenScopeNote:
      'Primary public-domain H&E micrograph captures the layered adrenal cortex transitioning cleanly into the basophilic central adrenal medulla. Secondary zonal-diagram plate is available in Learning Mode only and automatically hidden during blind spotting.',
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/2/21/Adrenal_gland_%28medulla%29.JPG',
    fullResolutionUrl: 'https://upload.wikimedia.org/wikipedia/commons/2/21/Adrenal_gland_%28medulla%29.JPG',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Adrenal_gland_(medulla).JPG',
    width: 2816,
    height: 2112,
    creator: 'Jpogi at English Wikipedia',
    license: 'Public domain',
    licenseUrl: '',
    attribution: 'Jpogi · Wikimedia Commons (Public Domain)',
    verificationStatus: 'source_verified',
    tissueIdentificationGuide:
      'The adrenal gland is encapsulated and clearly divided into an outer lipid-rich yellow/pale Steroid Cortex and a darker, basophilic vascular central Medulla. Within the cortex remember GFR from outside in: Zona Glomerulosa (arched clusters → Aldosterone), broad pale foamy Zona Fasciculata (radial cords of "spongiocytes" → Cortisol), and darker Zona Reticularis (anastomosing cords → Androgens).',
    keyMicroscopicStructures: [
      'Fibrous Capsule & outer Zona Glomerulosa (arched clusters → Mineralocorticoids/Aldosterone)',
      'Broad pale foamy Zona Fasciculata (straight radial cords of lipid-droplet spongiocytes → Cortisol)',
      'Inner darker Zona Reticularis (anastomosing cords → DHEA/Androgens)',
      'Central Adrenal Medulla (basophilic chromaffin cells + thick-walled medullary veins → Epinephrine/Norepinephrine)'
    ],
    histologicalCharacteristics: [
      'Steroidogenic cortical cells store cholesterol esters in clear cytoplasmic droplets (washed out in H&E → foamy spongiocytes in Zona Fasciculata).',
      'Medullary chromaffin cells are modified postganglionic sympathetic neurons innervated directly by preganglionic splanchnic fibers.'
    ],
    practicalExamPoints: [
      'Mnemonic GFR (outside → inside): Glomerulosa (Salt/Aldosterone), Fasciculata (Sugar/Cortisol, thickest pale foamy cords), Reticularis (Sex/Androgens).',
      'Large thick-walled central veins inside cellular basophilic islands identify the Adrenal Medulla.'
    ],
    differentialFeatures: [
      {
        compareWith: 'Thyroid Gland',
        distinguishingPoint:
          'Adrenal arranges cells in radial lipid-rich foamy cords (cortex) around a basophilic vascular medulla with ZERO colloid follicles.'
      }
    ],
    acceptedSpotAnswers: ['adrenal', 'adrenal gland', 'suprarenal gland', 'adrenal cortex', 'adrenal medulla'],
    spottingCluePrompt:
      'Identify this encapsulated endocrine organ displaying an outer radially corded foamy steroid cortex (GFR zones) transitioning abruptly into a darker basophilic central medulla with wide veins.',
    structures: [
      {
        id: 'adr_fasciculata',
        shortCode: '1',
        label: 'Zona Fasciculata (Foamy Spongiocytes)',
        tissueLayer: 'Middle Adrenal Cortex',
        layerGroup: 'epithelium_parenchyma',
        xPercent: 28,
        yPercent: 32,
        regionBox: { x: 10, y: 12, width: 34, height: 38 },
        definition: 'Thickest cortical layer composed of radially arranged straight cords of pale lipid-filled spongiocytes.',
        location: 'Upper-left pale radial cords',
        diagnosticAppearance: 'Pale foamy vacuolated cords separated by straight fenestrated sinusoids.',
        functionRole: 'Secretes glucocorticoids (cortisol) regulated by pituitary ACTH.',
        pharmaceuticalRelevance: 'Exogenous glucocorticoids (prednisolone, dexamethasone) suppress ACTH via negative feedback—causing adrenal cortical atrophy if stopped abruptly.'
      },
      {
        id: 'adr_reticularis',
        shortCode: '2',
        label: 'Zona Reticularis (Cortex–Medulla Border)',
        tissueLayer: 'Inner Adrenal Cortex',
        layerGroup: 'specialized',
        xPercent: 48,
        yPercent: 48,
        regionBox: { x: 36, y: 34, width: 24, height: 28 },
        definition: 'Innermost cortical zone of anastomosing darker eosinophilic cords containing lipofuscin pigment.',
        location: 'Diagonal border transitioning toward deeper basophilic cells',
        diagnosticAppearance: 'Smaller, darker pink cells arranged in an irregular net bordering the medulla.',
        functionRole: 'Synthesizes weak adrenal androgens (DHEA, androstenedione).'
      },
      {
        id: 'adr_medulla',
        shortCode: '3',
        label: 'Adrenal Medulla (Chromaffin Cells & Central Veins)',
        tissueLayer: 'Central Adrenal Medulla',
        layerGroup: 'vascular_muscular',
        xPercent: 72,
        yPercent: 66,
        regionBox: { x: 54, y: 46, width: 36, height: 40 },
        definition: 'Neural-crest-derived clusters of basophilic chromaffin cells surrounding wide medullary venous sinuses.',
        location: 'Lower-right bluish/basophilic cellular zone with open veins',
        diagnosticAppearance: 'Polygonal purplish chromaffin clusters rich in secretory catecholamine granules.',
        functionRole: 'Secretes epinephrine (~80%) and norepinephrine (~20%) during sympathetic fight-or-flight activation.',
        pharmaceuticalRelevance: 'Pheochromocytoma of chromaffin cells causes paroxysmal hypertension managed pre-op with α-blocker (phenoxybenzamine) before β-blockers.'
      }
    ],
    secondaryViews: [
      {
        id: 'adr_zonal_legend',
        label: 'Full Capsule-to-Medulla Zonal Map (Learn Only)',
        stain: 'H&E',
        magnificationNote: 'Panoramic slide showing capsule, glomerulosa, fasciculata, reticularis, and medulla',
        hideInSpotting: true,
        imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/1/1e/Adrenal_gland_histology_2014.jpg',
        fullResolutionUrl: 'https://upload.wikimedia.org/wikipedia/commons/1/1e/Adrenal_gland_histology_2014.jpg',
        sourceUrl: 'https://commons.wikimedia.org/wiki/File:Adrenal_gland_histology_2014.jpg',
        width: 4912,
        height: 3264,
        creator: 'Athikhun.suw',
        license: 'CC BY-SA 4.0',
        licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
        caption: 'Panoramic adrenal capsule-to-medulla teaching slide (shown in Learning Mode only).',
        structures: []
      }
    ],
    spottingQuestions: [
      {
        id: 'adr_q1',
        difficulty: 'easy',
        questionKind: 'organ_spot',
        question: 'Which zone of the adrenal cortex is the thickest and features pale foamy lipid-rich spongiocytes secreting cortisol?',
        options: ['Zona glomerulosa', 'Zona fasciculata', 'Zona reticularis', 'Adrenal medulla'],
        correctIndex: 1,
        explanation: 'Zona fasciculata constitutes ~75% of the adrenal cortex, arranged in radial columns of pale lipid-filled spongiocytes producing cortisol.'
      },
      {
        id: 'adr_q2',
        difficulty: 'moderate',
        questionKind: 'structure_id',
        question: 'Aldosterone (mineralocorticoid) synthesis occurs exclusively in which outermost cortical layer beneath the adrenal capsule?',
        options: ['Zona glomerulosa', 'Zona fasciculata', 'Zona reticularis', 'Chromaffin medulla'],
        correctIndex: 0,
        explanation: 'Zona glomerulosa expresses aldosterone synthase under angiotensin II and serum K⁺ regulation.'
      },
      {
        id: 'adr_q3',
        difficulty: 'difficult',
        questionKind: 'theory',
        question: 'Why must high-dose systemic corticosteroids (e.g., prednisolone >3 weeks) be tapered gradually rather than discontinued abruptly?',
        options: ['To prevent thyroid storm', 'Chronic HPA suppression induces zona fasciculata atrophy and risk of acute adrenal insufficiency', 'To restore aldosterone immediately', 'To regenerate medullary chromaffin nerves'],
        correctIndex: 1,
        explanation: 'Exogenous glucocorticoids suppress CRH/ACTH, causing cortical zona fasciculata atrophy; sudden withdrawal risks life-threatening adrenal crisis.'
      }
    ]
  },

  // =========================================================================
  // 32. PITUITARY GLAND
  // =========================================================================
  {
    id: 'hist_pituitary_gland',
    orderIndex: 32,
    visualId: 'builtin_hist_pituitary_gland',
    subjectId: 'subj_hist_pituitary_gland',
    anatomyCatalogId: 'anat_37_pituitary_gland',
    systemId: 'endocrine',
    systemLabel: 'Endocrine System',
    difficulty: 'moderate',
    opticalMagnificationLabel: 'High-Power Adenohypophysis',
    studyTopicId: 'topic_endocrine_system',
    studySubjectCode: 'BP104T',
    organName: 'Pituitary Gland',
    scientificName: 'Hypophysis (Adenohypophysis)',
    regionGroup: 'endocrine',
    tissueName: 'Anterior Pituitary (Pars Distalis) — Acidophils, Basophils, Chromophobes & Sinusoids',
    stain: 'H&E',
    magnificationNote: 'High-power H&E section of anterior pituitary showcasing three distinct tinctorial cell types and colloid follicles',
    specimenScopeNote:
      'Clean CC0 H&E plate by Dr. Mikael Häggström illustrating clusters and cords of anterior pituitary endocrine cells: bright pink Acidophils (somatotropes/lactotropes), deep purple-blue Basophils (thyrotropes/gonadotropes/corticotropes), pale Chromophobes, occasional eosinophilic Rathke-remnant colloid follicles, and blood sinusoids.',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/f/ff/Histology_of_anterior_pituitary_eosinophilic_follicles.jpg',
    fullResolutionUrl:
      'https://upload.wikimedia.org/wikipedia/commons/f/ff/Histology_of_anterior_pituitary_eosinophilic_follicles.jpg',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Histology_of_anterior_pituitary_eosinophilic_follicles.jpg',
    width: 1709,
    height: 1245,
    creator: 'Mikael Häggström, M.D.',
    license: 'CC0',
    licenseUrl: 'http://creativecommons.org/publicdomain/zero/1.0/deed.en',
    attribution: 'Mikael Häggström, M.D. · Wikimedia Commons (CC0)',
    verificationStatus: 'source_verified',
    tissueIdentificationGuide:
      'The Anterior Pituitary (Adenohypophysis) is recognized instantly on H&E by nests/cords of endocrine cells richly interlaced with wide fenestrated sinusoids containing RBCs—displaying a classic mosaic of three staining populations: bright pink Acidophils (~40%), deep bluish-purple Basophils (~10%), and pale non-staining Chromophobes (~50%).',
    keyMicroscopicStructures: [
      'Acidophils (pink-orange cytoplasm: Somatotropes [GH] & Lactotropes [Prolactin])',
      'Basophils (deep purple-blue granules: Corticotropes [ACTH], Thyrotropes [TSH], Gonadotropes [FSH/LH])',
      'Chromophobes (pale/degranulated cells with scant clear cytoplasm)',
      'Fenestrated Hypophyseal Portal Sinusoids carrying releasing hormones'
    ],
    histologicalCharacteristics: [
      'Contrast with Posterior Pituitary (Neurohypophysis): posterior lobe looks like unmyelinated nervous tissue with pituicytes and Herring bodies rather than epithelial cords.',
      'Occasional small colloid-filled follicles (pars intermedia / Rathke cleft remnants) may be present in anterior pituitary.'
    ],
    practicalExamPoints: [
      'Anterior Pituitary Spotting Cue: Mosaic of pink Acidophils + dark purple Basophils + pale Chromophobes nestled beside RBC-rich sinusoids (NO adipocytes unlike parathyroid!).',
      'Remember "B-FLAT" for Basophil hormones: Beta-endorphin/ACTH, FSH, LH, TSH; "GPA" for Acidophils: GH & Prolactin.'
    ],
    differentialFeatures: [
      {
        compareWith: 'Parathyroid Gland',
        distinguishingPoint:
          'Anterior pituitary shows bright pink Acidophils + blue Basophils + pale Chromophobes without fat; parathyroid contains Chief cells, compact pink Oxyphil islands, and abundant white adipocytes.'
      }
    ],
    acceptedSpotAnswers: ['pituitary', 'pituitary gland', 'hypophysis', 'adenohypophysis', 'anterior pituitary'],
    spottingCluePrompt:
      'Identify this master endocrine gland exhibiting mixed cords of bright pink acidophils, dark purple basophils, and pale chromophobes bordering wide sinusoidal capillaries (with zero stromal fat).',
    structures: [
      {
        id: 'pit_acidophil',
        shortCode: '1',
        label: 'Acidophils (Somatotropes & Lactotropes)',
        tissueLayer: 'Pars Distalis Clusters',
        layerGroup: 'epithelium_parenchyma',
        xPercent: 44,
        yPercent: 48,
        regionBox: { x: 30, y: 34, width: 24, height: 26 },
        definition: 'Plump round cells packed with eosinophilic pink protein hormone granules.',
        location: 'Bright pink-red cell clusters across the parenchyma',
        diagnosticAppearance: 'Distinctly rosy/eosinophilic cytoplasm with round eccentric nuclei.',
        functionRole: 'Secretes Growth Hormone (GH) and Prolactin.',
        pharmaceuticalRelevance: 'Dopamine D₂ agonists (bromocriptine, cabergoline) shrink prolactinomas; octreotide suppresses GH-secreting acromegaly.'
      },
      {
        id: 'pit_basophil',
        shortCode: '2',
        label: 'Basophils (FSH, LH, TSH, ACTH Cells)',
        tissueLayer: 'Pars Distalis Clusters',
        layerGroup: 'specialized',
        xPercent: 64,
        yPercent: 40,
        regionBox: { x: 54, y: 26, width: 22, height: 26 },
        definition: 'Cells containing PAS-positive basophilic glycoprotein hormone granules.',
        location: 'Dark purple-blue granular cells intermixed in cords',
        diagnosticAppearance: 'Intensely basophilic bluish-violet granular cytoplasm.',
        functionRole: 'Secretes trophic glycoprotein hormones (TSH, FSH, LH) and POMC/ACTH.',
        pharmaceuticalRelevance: 'Leuprolide (continuous GnRH agonist) downregulates gonadotrope LH/FSH secretion.'
      },
      {
        id: 'pit_sinusoid',
        shortCode: '3',
        label: 'Chromophobes & Hypophyseal Sinusoids',
        tissueLayer: 'Stroma & Microvasculature',
        layerGroup: 'vascular_muscular',
        xPercent: 36,
        yPercent: 72,
        regionBox: { x: 24, y: 60, width: 26, height: 24 },
        definition: 'Pale degranulated chromophobe reserves beside wide fenestrated sinusoids draining into cavernous sinuses.',
        location: 'Lower pale clusters adjacent to RBC-bearing vascular channels',
        diagnosticAppearance: 'Tightly clustered nuclei with almost colorless cytoplasm bordering pink-red vascular clefts.',
        functionRole: 'Delivers hypothalamic releasing factors and exports anterior pituitary hormones systemically.'
      }
    ],
    spottingQuestions: [
      {
        id: 'pit_q1',
        difficulty: 'easy',
        questionKind: 'organ_spot',
        question: 'Which two anterior pituitary hormones are secreted by eosinophilic Acidophil cells?',
        options: ['TSH and ACTH', 'Growth Hormone (GH) and Prolactin', 'FSH and LH', 'Oxytocin and ADH'],
        correctIndex: 1,
        explanation: 'Acidophils comprise somatotropes (GH) and lactotropes (Prolactin), whereas basophils secrete FSH, LH, TSH, and ACTH.'
      },
      {
        id: 'pit_q2',
        difficulty: 'moderate',
        questionKind: 'theory',
        question: 'Which neurotransmitter acts via D₂ receptors on pituitary lactotropes as the primary tonic inhibitor of prolactin secretion?',
        options: ['Dopamine', 'TRH', 'Acetylcholine', 'Serotonin'],
        correctIndex: 0,
        explanation: 'Hypothalamic tuberoinfundibular dopamine inhibits prolactin; dopamine antagonists (haloperidol, metoclopramide) cause hyperprolactinemia.'
      },
      {
        id: 'pit_q3',
        difficulty: 'difficult',
        questionKind: 'comparison',
        question: 'How does the posterior pituitary (neurohypophysis) differ histologically from the anterior pituitary?',
        options: ['Posterior pituitary consists of unmyelinated hypothalamic axons, Herring bodies, and pituicytes rather than epithelial acidophil/basophil cords', 'Posterior pituitary contains colloid follicles and fat', 'Posterior pituitary contains bone trabeculae', 'They are identical microscopically'],
        correctIndex: 0,
        explanation: 'Neurohypophysis is an extension of hypothalamic neural axons storing ADH and oxytocin inside Herring bodies supported by glial pituicytes.'
      }
    ]
  },

  // =========================================================================
  // 33. LYMPH NODE
  // =========================================================================
  {
    id: 'hist_lymph_node',
    orderIndex: 33,
    visualId: 'builtin_hist_lymph_node',
    subjectId: 'subj_hist_lymph_node',
    anatomyCatalogId: 'anat_42_lymph_nodes',
    systemId: 'lymphatic',
    systemLabel: 'Lymphatic & Immune System',
    difficulty: 'easy',
    opticalMagnificationLabel: 'Low-Power Panoramic Architecture',
    studyTopicId: 'topic_lymphatic_system',
    studySubjectCode: 'BP104T',
    organName: 'Lymph Node',
    scientificName: 'Nodus lymphaticus',
    regionGroup: 'lymphatic',
    tissueName: 'Lymph Node — Fibrous Capsule, Subcapsular Sinus, Cortical Follicles & Germinal Centers',
    stain: 'H&E',
    magnificationNote: 'Low-power panorama capturing capsule, subcapsular sinus, trabeculae, and B-cell lymphoid follicles',
    specimenScopeNote:
      'Authentic CC BY-SA 2.0 de micrograph by Gleiberg clearly displaying a fibrous capsule, clear subcapsular (marginal) lymph sinus, dense cortical lymphoid follicles with pale germinal centers, and fibrous trabeculae. (Note: original plate includes tiny numbered pin indices 1–5 with no text words.)',
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/9/92/Lymphknoten_%28Schwein%29.jpg',
    fullResolutionUrl: 'https://upload.wikimedia.org/wikipedia/commons/9/92/Lymphknoten_%28Schwein%29.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Lymphknoten_(Schwein).jpg',
    width: 2229,
    height: 1516,
    creator: 'Gleiberg',
    license: 'CC BY-SA 2.0 de',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/2.0/de/deed.en',
    attribution: 'Gleiberg · Wikimedia Commons (CC BY-SA 2.0 de)',
    verificationStatus: 'source_verified',
    tissueIdentificationGuide:
      'A lymph node is an encapsulated bean-shaped secondary lymphoid organ organized from outside-in into: (1) dense Fibrous Capsule with an underlying pale Subcapsular Sinus, (2) Outer Cortex packed with dark B-cell Lymphoid Follicles showing pale active Germinal Centers, (3) T-cell Paracortex with high endothelial venules (HEVs), and (4) central Medullary Cords and Sinuses.',
    keyMicroscopicStructures: [
      'Dense collagenous Capsule sending inward Fibrous Trabeculae',
      'Subcapsular (Marginal) Lymph Sinus directly beneath the capsule',
      'Cortical Lymphoid Follicles (dark mantle zone + pale Germinal Center)',
      'Paracortex (T-cell zone) & Medullary Cords/Sinuses'
    ],
    histologicalCharacteristics: [
      'ONLY lymphatic organ equipped with BOTH afferent and efferent lymphatics plus a true subcapsular sinus.',
      'B-cells localize in outer cortical follicles; T-cells occupy the deep paracortex; plasma cells line medullary cords.'
    ],
    practicalExamPoints: [
      'Spot Lymph Node by: Fibrous capsule + clear Subcapsular Sinus + peripheral round Germinal Centers (NO red pulp/central arterioles unlike spleen, NO Hassall corpuscles unlike thymus, NO surface epithelium unlike tonsil).',
      'Secondary follicles show pale central germinal centers (proliferating centroblasts) ringed by dark small B-cell mantle zones.'
    ],
    differentialFeatures: [
      {
        compareWith: 'Spleen',
        distinguishingPoint:
          'Lymph node has a clear subcapsular sinus and cortex/medulla compartmentalization without splenic red pulp; spleen lacks a subcapsular sinus and cortex/medulla and features central arterioles inside white pulp.'
      },
      {
        compareWith: 'Tonsil',
        distinguishingPoint:
          'Lymph node is completely encapsulated with a subcapsular sinus; tonsil is unencapsulated on its luminal face, covered by stratified squamous/respiratory epithelium dipping into crypts.'
      }
    ],
    acceptedSpotAnswers: ['lymph node', 'lymph gland', 'nodus lymphaticus', 'lymphatic node'],
    spottingCluePrompt:
      'Identify this encapsulated secondary lymphoid organ featuring a subcapsular lymph sinus directly beneath the capsule, dark cortical B-cell follicles with pale germinal centers, and fibrous trabeculae.',
    structures: [
      {
        id: 'ln_capsule_sinus',
        shortCode: '1',
        label: 'Fibrous Capsule & Subcapsular Lymph Sinus',
        tissueLayer: 'Capsular Boundary',
        layerGroup: 'stroma_connective',
        xPercent: 54,
        yPercent: 18,
        regionBox: { x: 24, y: 8, width: 58, height: 18 },
        definition: 'Dense collagen capsule separated from the underlying lymphoid cortex by a pale macrophage-lined lymph channel.',
        location: 'Upper pink fibrous rim and pale cleft beneath it',
        diagnosticAppearance: 'Eosinophilic outer capsule bordering a narrow pale reticular sinus channel.',
        functionRole: 'Receives afferent lymph carrying antigens and dendritic cells for cortical immune surveillance.'
      },
      {
        id: 'ln_follicle',
        shortCode: '2',
        label: 'Cortical Lymphoid Follicle & Germinal Center',
        tissueLayer: 'Outer Cortex (B-Cell Zone)',
        layerGroup: 'epithelium_parenchyma',
        xPercent: 40,
        yPercent: 44,
        regionBox: { x: 24, y: 28, width: 32, height: 32 },
        definition: 'Round secondary lymphoid nodule featuring a pale proliferating B-cell germinal center and dark mantle zone.',
        location: 'Large oval nodules with pale centers below the capsule',
        diagnosticAppearance: 'Bullseye-like round lymphoid aggregate with a paler central zone.',
        functionRole: 'Site of B-lymphocyte somatic hypermutation, affinity maturation, and class switching.',
        pharmaceuticalRelevance: 'Targeted by B-cell depleting biologics (rituximab anti-CD20) in lymphoma and autoimmune disease.'
      },
      {
        id: 'ln_trabecula',
        shortCode: '3',
        label: 'Trabecula & Paracortical / Medullary Zone',
        tissueLayer: 'Deep Lymphoid Stroma',
        layerGroup: 'specialized',
        xPercent: 68,
        yPercent: 66,
        regionBox: { x: 52, y: 52, width: 32, height: 30 },
        definition: 'Collagenous trabecular septa and deep paracortical T-cell / medullary cord zones.',
        location: 'Lower-right deep lymphoid zone and pink stromal bands',
        diagnosticAppearance: 'Dense lymphocyte sheets traversed by pink collagen septa and high endothelial venules.',
        functionRole: 'Paracortex recruits circulating T & B cells from blood via HEVs; medullary plasma cells secrete antibodies into efferent lymph.'
      }
    ],
    spottingQuestions: [
      {
        id: 'ln_q1',
        difficulty: 'easy',
        questionKind: 'organ_spot',
        question: 'Which anatomical feature immediately distinguishes a lymph node from the spleen and palatine tonsil?',
        options: ['Presence of lymphocytes', 'Fibrous capsule paired with an underlying subcapsular lymph sinus and cortical follicles', 'Presence of blood vessels', 'Presence of germinal centers'],
        correctIndex: 1,
        explanation: 'Only lymph nodes possess a true subcapsular lymph sinus beneath a fibrous capsule with afferent/efferent lymphatic vessels.'
      },
      {
        id: 'ln_q2',
        difficulty: 'moderate',
        questionKind: 'structure_id',
        question: 'T-lymphocytes reside predominantly in which compartment of a lymph node?',
        options: ['Germinal centers', 'Paracortex (deep cortex)', 'Subcapsular sinus lumen', 'Capsular fibroblasts'],
        correctIndex: 1,
        explanation: 'The lymph node paracortex is the thymus-dependent T-cell zone containing specialized High Endothelial Venules (HEVs).'
      },
      {
        id: 'ln_q3',
        difficulty: 'difficult',
        questionKind: 'theory',
        question: 'Through which specialized vessels in the lymph node paracortex do circulating naive lymphocytes exit the bloodstream into lymphoid tissue?',
        options: ['Fenestrated sinusoids', 'High Endothelial Venules (HEVs) with plump cuboidal endothelium', 'Muscular arterioles', 'Thoracic duct valves'],
        correctIndex: 1,
        explanation: 'Plump cuboidal HEVs express selectins and addressins enabling lymphocyte diapedesis into the paracortex.'
      }
    ]
  },

  // =========================================================================
  // 34. SPLEEN
  // =========================================================================
  {
    id: 'hist_spleen',
    orderIndex: 34,
    visualId: 'builtin_hist_spleen',
    subjectId: 'subj_hist_spleen',
    anatomyCatalogId: 'anat_32_spleen',
    systemId: 'lymphatic',
    systemLabel: 'Lymphatic & Immune System',
    difficulty: 'moderate',
    opticalMagnificationLabel: 'Low & Intermediate Power Splenic Pulp',
    studyTopicId: 'topic_lymphatic_system',
    studySubjectCode: 'BP104T',
    organName: 'Spleen',
    scientificName: 'Splen (Lien)',
    regionGroup: 'lymphatic',
    tissueName: 'Spleen — White Pulp (Periarteriolar Lymphoid Sheath / Follicles), Red Pulp & Fibromuscular Capsule',
    stain: 'H&E',
    magnificationNote: 'Intermediate field showing white-pulp lymphoid aggregate + RBC-packed red pulp + trabecular stroma (plus low-mag capsular overview)',
    specimenScopeNote:
      'Authentic CC BY-SA 3.0 plates by Nephron: primary plate highlights splenic white pulp lymphoid aggregates and erythrocyte-packed red pulp cords/sinusoids (archived in a splenic hamartoma surgical specimen showcasing normal red/white pulp interfaces); secondary plate demonstrates the thick fibrous capsule and normal red/white pulp architecture.',
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/3/33/Splenic_hamartoma_-_intermed_mag.jpg',
    fullResolutionUrl: 'https://upload.wikimedia.org/wikipedia/commons/3/33/Splenic_hamartoma_-_intermed_mag.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Splenic_hamartoma_-_intermed_mag.jpg',
    width: 4272,
    height: 2848,
    creator: 'Nephron',
    license: 'CC BY-SA 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0',
    attribution: 'Nephron · Wikimedia Commons (CC BY-SA 3.0)',
    verificationStatus: 'source_verified',
    tissueIdentificationGuide:
      'The spleen filters BLOOD rather than lymph—hence it has NO cortex/medulla and NO subcapsular sinus. Instead, a thick fibroelastic capsule sends trabeculae into two intermingled compartments: dark basophilic islands of White Pulp (B-cell follicles + T-cell PALS surrounding a diagnostic eccentric Central Arteriole) embedded in a vast vascular sea of Red Pulp (splenic cords of Billroth & RBC-filled venous sinusoids).',
    keyMicroscopicStructures: [
      'White Pulp (Malpighian corpuscles: PALS T-cell sheath + B-cell follicles with eccentric central arteriole)',
      'Red Pulp (Splenic cords of Billroth packed with macrophages & open-ended venous sinusoids)',
      'Fibroelastic Splenic Capsule & Trabeculae carrying trabecular vessels',
      'Marginal Zone separating white and red pulp'
    ],
    histologicalCharacteristics: [
      'Presence of an eccentric muscular Central Arteriole inside a lymphoid follicle is pathognomonic for Splenic White Pulp.',
      'Sinusoidal stave endothelial cells filter aged or rigid erythrocytes (culled after 120-day lifespan).'
    ],
    practicalExamPoints: [
      'Spleen Spotting Rule: Sea of red blood cells (Red Pulp) dotted by purple lymphoid islands containing an off-center Central Arteriole (White Pulp), NO subcapsular sinus.',
      'Red pulp macrophages recycle hemoglobin iron onto transferrin and degrade heme → bilirubin.'
    ],
    differentialFeatures: [
      {
        compareWith: 'Lymph Node',
        distinguishingPoint:
          'Spleen has vast RBC-packed Red Pulp and central arterioles inside White Pulp, with NO cortex/medulla or subcapsular sinus; lymph node has cortex/medulla and clear subcapsular sinus.'
      }
    ],
    acceptedSpotAnswers: ['spleen', 'splenic tissue', 'lien', 'white pulp', 'red pulp'],
    spottingCluePrompt:
      'Identify this encapsulated blood-filtering lymphoid organ lacking cortex/medulla and subcapsular sinuses, composed of dark lymphoid White Pulp islands surrounded by an erythrocyte-rich sea of Red Pulp.',
    structures: [
      {
        id: 'spl_white_pulp',
        shortCode: '1',
        label: 'White Pulp (Lymphoid Follicle & PALS)',
        tissueLayer: 'Immune Filtration Zone',
        layerGroup: 'epithelium_parenchyma',
        xPercent: 45,
        yPercent: 44,
        regionBox: { x: 28, y: 26, width: 32, height: 34 },
        definition: 'Dense basophilic aggregate of T-cells (PALS around central arteriole) and B-cell lymphoid follicles.',
        location: 'Dense dark-purple rounded lymphoid island',
        diagnosticAppearance: 'Tightly packed blue lymphocyte cluster surrounding an embedded arteriole.',
        functionRole: 'Mounts humoral and cellular immune responses against blood-borne encapsulated bacteria.',
        pharmaceuticalRelevance: 'Asplenic patients require vaccination against encapsulated organisms (Pneumococcus, Meningococcus, Haemophilus).'
      },
      {
        id: 'spl_red_pulp',
        shortCode: '2',
        label: 'Red Pulp (Billroth Cords & Sinusoids)',
        tissueLayer: 'Erythrocyte Filtration Zone',
        layerGroup: 'vascular_muscular',
        xPercent: 74,
        yPercent: 56,
        regionBox: { x: 60, y: 36, width: 28, height: 40 },
        definition: 'Erythrocyte-packed meshwork of macrophage cords and wide stave-cell venous sinusoids.',
        location: 'Surrounding red/pink blood-rich spongy parenchyma',
        diagnosticAppearance: 'Dense red pool of erythrocytes interspersed with cordal macrophages and sinus lumens.',
        functionRole: 'Phagocytoses senescent RBCs (120 days), stores ~1/3 of circulating platelets, and recycles heme iron.'
      },
      {
        id: 'spl_trabecula',
        shortCode: '3',
        label: 'Fibromuscular Trabecula / Stromal Septum',
        tissueLayer: 'Support Stroma',
        layerGroup: 'stroma_connective',
        xPercent: 25,
        yPercent: 74,
        regionBox: { x: 14, y: 62, width: 24, height: 22 },
        definition: 'Collagen-smooth-muscle septa radiating inward from the splenic capsule carrying trabecular arteries and veins.',
        location: 'Pink fibrous bands traversing the parenchyma',
        diagnosticAppearance: 'Dense eosinophilic collagen/myofibroblast strands lacking cortical sinuses.',
        functionRole: 'Provides structural support and conduits for splenic blood vessels.'
      }
    ],
    secondaryViews: [
      {
        id: 'spl_capsule_low',
        label: 'Capsular & Red/White Pulp Overview',
        stain: 'H&E',
        magnificationNote: 'Low-power overview displaying outer fibrous capsule, red pulp, and white pulp',
        imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/5/50/Spleen_hyaloserositis_-_low_mag.jpg',
        fullResolutionUrl: 'https://upload.wikimedia.org/wikipedia/commons/5/50/Spleen_hyaloserositis_-_low_mag.jpg',
        sourceUrl: 'https://commons.wikimedia.org/wiki/File:Spleen_hyaloserositis_-_low_mag.jpg',
        width: 3916,
        height: 2700,
        creator: 'Nephron',
        license: 'CC BY-SA 3.0',
        licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0',
        caption: 'Low-power overview showing splenic capsule directly overlying red and white pulp without a subcapsular sinus.',
        structures: []
      }
    ],
    spottingQuestions: [
      {
        id: 'spl_q1',
        difficulty: 'easy',
        questionKind: 'organ_spot',
        question: 'Which blood vessel runs eccentrically through splenic White Pulp (PALS) and helps confirm the slide is Spleen rather than Lymph Node?',
        options: ['High endothelial venule', 'Central arteriole', 'Central hepatic vein', 'Afferent lymphatic'],
        correctIndex: 1,
        explanation: 'Central arterioles encased by the T-cell Periarteriolar Lymphoid Sheath (PALS) are diagnostic of splenic White Pulp.'
      },
      {
        id: 'spl_q2',
        difficulty: 'moderate',
        questionKind: 'structure_id',
        question: 'Senescent erythrocytes (>120 days) unable to squeeze between stave endothelial slits are phagocytosed inside which splenic compartment?',
        options: ['Germinal centers', 'Red pulp (Splenic cords of Billroth)', 'Subcapsular sinus', 'Hassall’s corpuscles'],
        correctIndex: 1,
        explanation: 'Rigid old RBCs become trapped in splenic cords of Billroth inside Red Pulp and are engulfed by cordal macrophages.'
      },
      {
        id: 'spl_q3',
        difficulty: 'difficult',
        questionKind: 'comparison',
        question: 'Why does the spleen lack afferent lymphatic vessels and a subcapsular sinus?',
        options: ['It filters systemic BLOOD rather than interstitial lymph', 'It is an avascular organ', 'It is lined by squamous epithelium', 'It drains directly into bile canaliculi'],
        correctIndex: 0,
        explanation: 'The spleen is interposed directly into the systemic arterial-venous circulation to surveil blood-borne antigens and aged blood cells.'
      }
    ]
  },

  // =========================================================================
  // 35. THYMUS
  // =========================================================================
  {
    id: 'hist_thymus',
    orderIndex: 35,
    visualId: 'builtin_hist_thymus',
    subjectId: 'subj_hist_thymus',
    anatomyCatalogId: 'anat_40_thymus',
    systemId: 'lymphatic',
    systemLabel: 'Lymphatic & Immune System',
    difficulty: 'easy',
    opticalMagnificationLabel: 'High-Power Thymic Medulla & Hassall Corpuscle',
    studyTopicId: 'topic_lymphatic_system',
    studySubjectCode: 'BP104T',
    organName: 'Thymus',
    scientificName: 'Thymus (Corpusculum thymicum)',
    regionGroup: 'lymphatic',
    tissueName: 'Thymus — Medullary Hassall’s Corpuscles, Epithelial Reticular Cells & Thymocytes',
    stain: 'H&E',
    magnificationNote: 'High-power plate showcasing laminated eosinophilic Hassall’s thymic corpuscle surrounded by medullary T-lymphocytes',
    specimenScopeNote:
      'Authentic CC BY-SA 3.0 micrograph by Nephron focusing on the diagnostic thymic medulla: concentric onion-skin whorls of keratinized epithelioreticular cells forming Hassall’s corpuscles surrounded by maturing T-lymphocytes.',
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/9/94/Thymic_corpuscle.jpg',
    fullResolutionUrl: 'https://upload.wikimedia.org/wikipedia/commons/9/94/Thymic_corpuscle.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Thymic_corpuscle.jpg',
    width: 2510,
    height: 3715,
    creator: 'Nephron',
    license: 'CC BY-SA 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0',
    attribution: 'Nephron · Wikimedia Commons (CC BY-SA 3.0)',
    verificationStatus: 'source_verified',
    tissueIdentificationGuide:
      'The thymus is a bilobed primary lymphoid organ (T-cell maturation) partitioned into lobules—each having a dark lymphocyte-packed Cortex and a paler central Medulla. Unlike lymph nodes, the thymus contains ZERO lymphoid follicles/germinal centers; its pathognomonic spotting feature in the medulla is concentric eosinophilic onion-skin whorls called Hassall’s (Thymic) Corpuscles.',
    keyMicroscopicStructures: [
      'Hassall’s (Thymic) Corpuscles (concentric pink keratinized epithelial whorls in medulla)',
      'Epithelioreticular cells (Type I–VI nursing/barrier stroma, instead of reticular fibers)',
      'Developing T-lymphocytes (Thymocytes: dense in cortex, looser in medulla)',
      'Blood–Thymus Barrier in cortex shielding immature T-cells from self/foreign antigens'
    ],
    histologicalCharacteristics: [
      'Contains NO B-cell germinal centers, NO red pulp, and NO afferent lymphatics.',
      'Undergoes progressive adipose involution after puberty while retaining functional medullary Hassall’s corpuscles.'
    ],
    practicalExamPoints: [
      'Hassall’s Corpuscle = Pathognomonic (100% diagnostic) marker of the THYMUS.',
      'Remember: Thymus has NO germinal centers—only T-cell lobules with onion-like pink whorls in the paler medulla.'
    ],
    differentialFeatures: [
      {
        compareWith: 'Lymph Node',
        distinguishingPoint:
          'Thymus has medullary onion-skin Hassall’s corpuscles and lacks germinal centers/subcapsular sinus; lymph node has B-cell germinal centers and subcapsular sinus with zero Hassall’s corpuscles.'
      }
    ],
    acceptedSpotAnswers: ['thymus', 'thymic corpuscle', 'hassall corpuscle', 'thymic gland'],
    spottingCluePrompt:
      'Identify this primary lymphoid organ lacking B-cell germinal centers whose medulla is pathognomonically marked by concentric pink onion-skin Hassall’s corpuscles.',
    structures: [
      {
        id: 'thy_hassall',
        shortCode: '1',
        label: 'Hassall’s (Thymic) Corpuscle',
        tissueLayer: 'Thymic Medulla',
        layerGroup: 'specialized',
        xPercent: 52,
        yPercent: 48,
        regionBox: { x: 34, y: 34, width: 34, height: 28 },
        definition: 'Concentric whorled aggregate of keratinized Type VI epithelioreticular cells unique to the thymic medulla.',
        location: 'Large bright pink laminated onion-skin oval at center',
        diagnosticAppearance: 'Swirling concentric pink squamous-like rings with hyalinized central debris.',
        functionRole: 'Produces TSLP cytokine directing dendritic cells to positively select CD4⁺CD25⁺ regulatory T-cells (Tregs).',
        pharmaceuticalRelevance: 'Immunosuppressants (cyclosporine, tacrolimus) target calcineurin-NFAT T-cell signaling downstream of thymic selection.'
      },
      {
        id: 'thy_thymocytes',
        shortCode: '2',
        label: 'Maturing Medullary Thymocytes (T-Cells)',
        tissueLayer: 'Medullary Parenchyma',
        layerGroup: 'epithelium_parenchyma',
        xPercent: 30,
        yPercent: 25,
        regionBox: { x: 14, y: 12, width: 32, height: 24 },
        definition: 'Single-positive (CD4⁺ or CD8⁺) T-lymphocytes undergoing negative selection against self-antigens.',
        location: 'Numerous small dark round lymphocyte nuclei surrounding the corpuscle',
        diagnosticAppearance: 'Dense stippling of tiny spherical dark-blue nuclei with scant cytoplasm.',
        functionRole: 'Exports immunocompetent self-tolerant naive T-lymphocytes into peripheral circulation.'
      },
      {
        id: 'thy_erc',
        shortCode: '3',
        label: 'Epithelioreticular Stroma & Capillaries',
        tissueLayer: 'Medullary Stroma',
        layerGroup: 'stroma_connective',
        xPercent: 72,
        yPercent: 76,
        regionBox: { x: 56, y: 64, width: 28, height: 22 },
        definition: 'Endoderm-derived star-shaped epithelial nursing cells presenting MHC-I/II + AIRE self-peptides.',
        location: 'Paler eosinophilic stellate background cells between thymocytes',
        diagnosticAppearance: 'Larger paler oval nuclei interspersed among smaller dark thymocytes.',
        functionRole: 'Forms structural framework, secretes thymosin/thymopoietin, and mediates positive/negative T-cell selection.'
      }
    ],
    spottingQuestions: [
      {
        id: 'thym_q1',
        difficulty: 'easy',
        questionKind: 'organ_spot',
        question: 'Concentric eosinophilic onion-skin Hassall’s corpuscles are pathognomonic for which organ?',
        options: ['Spleen', 'Thymus', 'Palatine tonsil', 'Lymph node'],
        correctIndex: 1,
        explanation: 'Hassall’s (thymic) corpuscles occur exclusively in the thymic medulla and immediately distinguish thymus from all other lymphoid organs.'
      },
      {
        id: 'thym_q2',
        difficulty: 'moderate',
        questionKind: 'comparison',
        question: 'Unlike lymph nodes and tonsils, the normal thymus does NOT contain:',
        options: ['T-lymphocytes', 'B-cell germinal centers or subcapsular lymph sinuses', 'A connective tissue capsule', 'Medullary blood vessels'],
        correctIndex: 1,
        explanation: 'The thymus is a primary T-cell organ; normal thymic lobules lack B-cell germinal centers and afferent subcapsular sinuses.'
      },
      {
        id: 'thym_q3',
        difficulty: 'difficult',
        questionKind: 'theory',
        question: 'Autoimmune regulator (AIRE) transcription factor expressed in thymic medullary epithelial cells prevents autoimmunity by:',
        options: ['Stimulating IgE secretion', 'Displaying tissue-restricted peripheral self-antigens to delete autoreactive thymocytes (negative selection)', 'Forming the blood-brain barrier', 'Activating complement C3'],
        correctIndex: 1,
        explanation: 'Medullary epithelioreticular cells express AIRE to present organ-specific self-peptides, inducing apoptosis of self-reactive T-cells.'
      }
    ]
  },

  // =========================================================================
  // 36. TONSIL
  // =========================================================================
  {
    id: 'hist_tonsil',
    orderIndex: 36,
    visualId: 'builtin_hist_tonsil',
    subjectId: 'subj_hist_tonsil',
    anatomyCatalogId: 'anat_41_tonsils',
    systemId: 'lymphatic',
    systemLabel: 'Lymphatic & Immune System',
    difficulty: 'moderate',
    opticalMagnificationLabel: 'Low–Medium Power Tonsillar Follicle',
    studyTopicId: 'topic_lymphatic_system',
    studySubjectCode: 'BP104T',
    organName: 'Tonsil',
    scientificName: 'Tonsilla palatina',
    regionGroup: 'lymphatic',
    tissueName: 'Palatine Tonsil — Unencapsulated MALT Germinal Centers, Mantle Zone & Subepithelial Stroma',
    stain: 'CD10 Immunohistochemistry + Hematoxylin Counterstain',
    magnificationNote: 'Authentic tonsil micrograph highlighting CD10+ germinal center, dark B-cell mantle zone, and unencapsulated lymphoid border',
    specimenScopeNote:
      'CC0 micrograph by Dr. Mikael Häggström showing a normal palatine tonsil lymphoid follicle: crisp brown CD10-positive germinal center ringed by a dark blue B-cell mantle zone and interfollicular T-cell/stromal zones.',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/d/d9/Immunohistochemistry_of_CD10_in_normal_tonsil.jpg',
    fullResolutionUrl:
      'https://upload.wikimedia.org/wikipedia/commons/d/d9/Immunohistochemistry_of_CD10_in_normal_tonsil.jpg',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Immunohistochemistry_of_CD10_in_normal_tonsil.jpg',
    width: 3297,
    height: 2884,
    creator: 'Mikael Häggström, M.D.',
    license: 'CC0',
    licenseUrl: 'http://creativecommons.org/publicdomain/zero/1.0/deed.en',
    attribution: 'Mikael Häggström, M.D. · Wikimedia Commons (CC0)',
    verificationStatus: 'source_verified',
    tissueIdentificationGuide:
      'Tonsils (Waldeyer’s ring MALT) are partially encapsulated lymphoid aggregates positioned directly beneath oral/pharyngeal epithelium (stratified squamous non-keratinized in palatine/lingual tonsils; pseudostratified ciliated in pharyngeal/adenoid). They feature prominent reactive Germinal Centers with dark Mantle Zones without a subcapsular lymph sinus.',
    keyMicroscopicStructures: [
      'Reactive Secondary Lymphoid Follicle with polarized Germinal Center (CD10+ centroblasts/centrocytes)',
      'Dark peripheral Mantle Zone (naive IgM⁺IgD⁺ B-cells)',
      'Interfollicular T-cell zone & tonsillar crypt stroma (lacking subcapsular sinus)',
      'Hemicapsule base separating tonsil from pharyngeal skeletal muscle'
    ],
    histologicalCharacteristics: [
      'Completely lacks afferent lymphatics and a subcapsular sinus—antigens enter directly across crypt epithelium.',
      'CD10 (CALLA) marks normal germinal center B-cells (and follicular lymphoma diagnostics).'
    ],
    practicalExamPoints: [
      'Tonsil = MALT lymphoid follicles + germinal centers directly under surface epithelium/crypts + NO subcapsular sinus.',
      'Compare Waldeyer’s ring epithelia: Palatine tonsil has deep branching crypts lined by non-keratinized stratified squamous epithelium.'
    ],
    differentialFeatures: [
      {
        compareWith: 'Lymph Node',
        distinguishingPoint:
          'Tonsil lacks a complete outer capsule and subcapsular sinus and sits beneath surface mucosa/crypts; lymph node has a complete capsule, subcapsular sinus, and cortex/medulla.'
      }
    ],
    acceptedSpotAnswers: ['tonsil', 'palatine tonsil', 'tonsils', 'malt'],
    spottingCluePrompt:
      'Identify this mucosal lymphoid tissue (Waldeyer’s ring) featuring prominent reactive germinal centers ringed by dark mantle zones without a subcapsular lymph sinus.',
    structures: [
      {
        id: 'ton_gc',
        shortCode: '1',
        label: 'Germinal Center (CD10+ B-Cell Proliferation)',
        tissueLayer: 'Secondary Lymphoid Follicle',
        layerGroup: 'specialized',
        xPercent: 52,
        yPercent: 48,
        regionBox: { x: 34, y: 28, width: 34, height: 38 },
        definition: 'Reactive follicle core housing proliferating centroblasts, centrocytes, tingible-body macrophages, and follicular dendritic cells.',
        location: 'Large brown-stained oval core at center',
        diagnosticAppearance: 'Strongly CD10+ brown central sphere surrounded by unstained blue lymphocytes.',
        functionRole: 'Generates affinity-matured memory B-cells and IgA/IgG plasma cells guarding the aerodigestive entry.',
        pharmaceuticalRelevance: 'Secretory IgA produced by mucosal plasma cells defends against respiratory & oral pathogens.'
      },
      {
        id: 'ton_mantle',
        shortCode: '2',
        label: 'Mantle Zone (Naive B-Cell Cuff)',
        tissueLayer: 'Follicular Margin',
        layerGroup: 'epithelium_parenchyma',
        xPercent: 32,
        yPercent: 54,
        regionBox: { x: 24, y: 34, width: 16, height: 34 },
        definition: 'Dense crescentic rim of small resting naive B-lymphocytes surrounding the germinal center.',
        location: 'Dark blue cellular collar hugging the brown germinal center',
        diagnosticAppearance: 'Tightly packed small basophilic nuclei forming a sharp dark halo.',
        functionRole: 'Supplies naive B-cells recruited into antigen-driven germinal center reactions.'
      },
      {
        id: 'ton_interfollicular',
        shortCode: '3',
        label: 'Interfollicular Zone & Stroma',
        tissueLayer: 'Extrafollicular Compartment',
        layerGroup: 'stroma_connective',
        xPercent: 80,
        yPercent: 72,
        regionBox: { x: 68, y: 58, width: 24, height: 28 },
        definition: 'Supporting lymphoid stroma containing T-cells, venules, and fibrous collagen without cortical sinuses.',
        location: 'Lower-right paler stromal zone',
        diagnosticAppearance: 'Looser cellularity and connective septa outside the dense lymphoid cuff.',
        functionRole: 'Routes antigen-presenting cells and efferent venous/lymphatic drainage.'
      }
    ],
    spottingQuestions: [
      {
        id: 'ton_q1',
        difficulty: 'easy',
        questionKind: 'organ_spot',
        question: 'Which epithelium lines the surface and deep crypts of the human palatine tonsil?',
        options: ['Simple columnar epithelium', 'Non-keratinized stratified squamous epithelium', 'Transitional urothelium', 'Simple cuboidal epithelium'],
        correctIndex: 1,
        explanation: 'Palatine and lingual tonsils face the oral/oropharyngeal cavity and are lined by non-keratinized stratified squamous epithelium invaginating into deep crypts.'
      },
      {
        id: 'ton_q2',
        difficulty: 'moderate',
        questionKind: 'comparison',
        question: 'Unlike lymph nodes, how do antigens enter palatine tonsillar lymphoid follicles?',
        options: ['Via afferent subcapsular lymphatics', 'Directly across the overlying crypt epithelium (no afferent lymphatics)', 'Through central splenic arterioles', 'Across Hassall’s corpuscles'],
        correctIndex: 1,
        explanation: 'Tonsils lack afferent lymphatics and subcapsular sinuses; antigens penetrate directly across crypt epithelium into underlying follicles.'
      },
      {
        id: 'ton_q3',
        difficulty: 'difficult',
        questionKind: 'structure_id',
        question: 'In lymphoid immunohistochemistry, CD10 positivity within a tonsillar follicle selectively localizes to which compartment?',
        options: ['Mantle zone', 'Germinal center B-cells', 'Fibrous hemicapsule', 'Stratified squamous surface'],
        correctIndex: 1,
        explanation: 'Normal germinal center B-cells (centroblasts and centrocytes) strongly express CD10, demarcating germinal centers from the CD10-negative mantle zone.'
      }
    ]
  },

  // =========================================================================
  // 37. COMPACT BONE (MULTI-MAG REAL OPTICAL SERIES)
  // =========================================================================
  {
    id: 'hist_compact_bone',
    orderIndex: 37,
    visualId: 'builtin_hist_compact_bone',
    subjectId: 'subj_hist_compact_bone',
    anatomyCatalogId: 'anat_49_bone_tissue',
    systemId: 'musculoskeletal',
    systemLabel: 'Musculoskeletal System',
    difficulty: 'easy',
    opticalMagnificationLabel: '200× Ground Bone Section (Real 100×/200× Series)',
    studyTopicId: 'topic_musculoskeletal_system',
    studySubjectCode: 'BP104T',
    organName: 'Compact Bone',
    scientificName: 'Textus osseus compactus (Osteon / Haversian System)',
    regionGroup: 'musculoskeletal',
    tissueName: 'Compact (Cortical) Bone — Haversian Canals, Concentric Lamellae & Osteocyte Lacunae',
    stain: 'Unstained Ground Bone Preparation (200× Primary & 100× Survey)',
    magnificationNote: 'Real 200× and 100× ground-bone captures showing dark Haversian canals, concentric lamellae, and spider-like canaliculi',
    specimenScopeNote:
      'Authentic CC0 200× & 100× ground-bone micrographs from Berkshire Community College clearly resolving concentric Haversian systems (osteons), central vascular Haversian canals, dark almond-shaped osteocyte lacunae, and radiating canaliculi.',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/1/1f/Connective_Tissue_Compact_Bone_%2841068142774%29.jpg',
    fullResolutionUrl:
      'https://upload.wikimedia.org/wikipedia/commons/1/1f/Connective_Tissue_Compact_Bone_%2841068142774%29.jpg',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Connective_Tissue_Compact_Bone_(41068142774).jpg',
    width: 3264,
    height: 1840,
    creator: 'Berkshire Community College Bioscience Image Library',
    license: 'CC0',
    licenseUrl: 'http://creativecommons.org/publicdomain/zero/1.0/deed.en',
    attribution: 'Berkshire Community College Bioscience Image Library · Wikimedia Commons (CC0)',
    verificationStatus: 'source_verified',
    tissueIdentificationGuide:
      'Compact (cortical) bone looks unmistakably like tree-ring cross-sections: cylindrical Osteons (Haversian Systems) built from concentric calcified Lamellae around a dark central Haversian Canal (carrying blood vessels & nerves), ringed by spider-like Osteocyte Lacunae connected via hair-fine Canaliculi.',
    keyMicroscopicStructures: [
      'Central Haversian Canal (houses arterioles, venules, & nerves)',
      'Concentric Bone Lamellae (mineralized Type I collagen + hydroxyapatite rings)',
      'Osteocyte Lacunae (dark almond-shaped cavities trapping mature osteocytes)',
      'Radiating Canaliculi (microchannels linking osteocytes via gap junctions)',
      'Interstitial Lamellae & Volkmann’s transverse perforating canals'
    ],
    histologicalCharacteristics: [
      'Bone matrix cannot diffuse ions across solid calcium hydroxyapatite, so osteocytes depend completely on canaliculi for nutrient exchange.',
      'Compare ground bone (air/ink-filled dark canals & canaliculi) vs decalcified H&E bone (shows pink matrix & living marrow).'
    ],
    practicalExamPoints: [
      'Compact Bone Spotting Rule: Bullseye "tree-ring" Osteons with central Haversian canals + radiating spider-like lacunae/canaliculi.',
      'Spongy (cancellous) bone lacks Haversian osteons and instead forms irregular pink trabeculae bordering marrow cavities.'
    ],
    differentialFeatures: [
      {
        compareWith: 'Spongy Bone',
        distinguishingPoint:
          'Compact bone is organized into dense cylindrical Osteons (Haversian systems) with concentric lamellae; spongy bone consists of anastomosing bony trabeculae enclosing large marrow spaces without osteons.'
      }
    ],
    acceptedSpotAnswers: ['compact bone', 'cortical bone', 'osteon', 'haversian system', 'bone'],
    spottingCluePrompt:
      'Identify this dense mineralized connective tissue displaying bullseye-like concentric Haversian systems (osteons) with dark central canals, ringed lamellae, and spider-like lacunae.',
    structures: [
      {
        id: 'cb_haversian',
        shortCode: '1',
        label: 'Central Haversian (Osteonic) Canal',
        tissueLayer: 'Osteon Axis',
        layerGroup: 'vascular_muscular',
        xPercent: 48,
        yPercent: 46,
        regionBox: { x: 40, y: 38, width: 16, height: 16 },
        definition: 'Longitudinal vascular channel lined by endosteum carrying blood vessels and unmyelinated nerves through each osteon.',
        location: 'Dark circular central eye of the main osteon',
        diagnosticAppearance: 'Sharp dark circular aperture at the center of concentric rings.',
        functionRole: 'Supplies nutrients and Ca²⁺/PO₄³⁻ exchange to surrounding concentric osteocytes.'
      },
      {
        id: 'cb_lamellae',
        shortCode: '2',
        label: 'Concentric Mineralized Lamellae',
        tissueLayer: 'Osteon Matrix',
        layerGroup: 'stroma_connective',
        xPercent: 34,
        yPercent: 52,
        regionBox: { x: 24, y: 26, width: 48, height: 44 },
        definition: 'Alternating helical sheets of Type I collagen mineralized with calcium hydroxyapatite crystals.',
        location: 'Concentric tree-ring bands encircling the Haversian canal',
        diagnosticAppearance: 'Onion-like concentric rings bounded externally by a cement line.',
        functionRole: 'Resists torsion and compressive load along weight-bearing diaphyses.',
        pharmaceuticalRelevance: 'Bisphosphonates (alendronate, zoledronate) bind hydroxyapatite crystals and induce osteoclast apoptosis to treat osteoporosis.'
      },
      {
        id: 'cb_lacunae',
        shortCode: '3',
        label: 'Osteocyte Lacunae & Canaliculi',
        tissueLayer: 'Cellular Network',
        layerGroup: 'specialized',
        xPercent: 60,
        yPercent: 36,
        regionBox: { x: 52, y: 28, width: 16, height: 16 },
        definition: 'Almond-shaped matrix spaces housing mechanosensing osteocytes connected radially by canaliculi.',
        location: 'Tiny dark fusiform dashes aligned along lamellar rings',
        diagnosticAppearance: 'Spider-like dark ovals sprouting fine radial hairlines toward the central canal.',
        functionRole: 'Senses mechanical strain and regulates bone remodeling via sclerostin/RANKL signaling.'
      }
    ],
    secondaryViews: [
      {
        id: 'cb_100x',
        label: '100× Objective Survey',
        opticalMagnificationLabel: '100× Objective',
        stain: 'Ground Bone Section',
        magnificationNote: '100× survey showing multiple adjacent osteons and interstitial lamellae',
        imageUrl:
          'https://upload.wikimedia.org/wikipedia/commons/6/6e/Connective_Tissue_Compact_Bone_%2841068141944%29.jpg',
        fullResolutionUrl:
          'https://upload.wikimedia.org/wikipedia/commons/6/6e/Connective_Tissue_Compact_Bone_%2841068141944%29.jpg',
        sourceUrl:
          'https://commons.wikimedia.org/wiki/File:Connective_Tissue_Compact_Bone_(41068141944).jpg',
        width: 3264,
        height: 1840,
        creator: 'Berkshire Community College Bioscience Image Library',
        license: 'CC0',
        licenseUrl: 'http://creativecommons.org/publicdomain/zero/1.0/deed.en',
        caption: '100× ground-bone survey displaying packed osteons and interstitial remnants.',
        structures: []
      }
    ],
    spottingQuestions: [
      {
        id: 'cb_q1',
        difficulty: 'easy',
        questionKind: 'organ_spot',
        question: 'What is the structural and functional cylindrical unit of adult compact bone shown as concentric rings around a central canal?',
        options: ['Sarcomere', 'Osteon (Haversian system)', 'Nephron', 'Isogenous group'],
        correctIndex: 1,
        explanation: 'Each osteon consists of concentric lamellae surrounding a central neurovascular Haversian canal.'
      },
      {
        id: 'cb_q2',
        difficulty: 'moderate',
        questionKind: 'structure_id',
        question: 'Transverse channels connecting adjacent Haversian canals to periosteal and endosteal vessels are called:',
        options: ['Volkmann’s (perforating) canals', 'Bile canaliculi', 'Foramina of Kohn', 'Haversian loops'],
        correctIndex: 0,
        explanation: 'Volkmann’s perforating canals run perpendicular/oblique to osteons, linking periosteum, Haversian canals, and marrow cavity.'
      },
      {
        id: 'cb_q3',
        difficulty: 'difficult',
        questionKind: 'theory',
        question: 'Nitrogen-containing bisphosphonates (alendronate) prevent osteoporotic fractures by binding bone mineral and inhibiting:',
        options: ['Osteoblast collagen secretion', 'Farnesyl pyrophosphate synthase in resorbing osteoclasts', 'Chondrocyte proliferation', 'Parathyroid chief-cell CaSR'],
        correctIndex: 1,
        explanation: 'Ingested by resorbing osteoclasts, alendronate inhibits farnesyl pyrophosphate synthase in the mevalonate pathway, triggering osteoclast apoptosis.'
      }
    ]
  },

  // =========================================================================
  // 38. SPONGY BONE
  // =========================================================================
  {
    id: 'hist_spongy_bone',
    orderIndex: 38,
    visualId: 'builtin_hist_spongy_bone',
    subjectId: 'subj_hist_spongy_bone',
    anatomyCatalogId: 'anat_49_bone_tissue',
    systemId: 'musculoskeletal',
    systemLabel: 'Musculoskeletal System',
    difficulty: 'easy',
    opticalMagnificationLabel: 'Low-Power Decalcified Trabeculae',
    studyTopicId: 'topic_musculoskeletal_system',
    studySubjectCode: 'BP104T',
    organName: 'Spongy Bone',
    scientificName: 'Textus osseus spongiosus (Trabecular Bone)',
    regionGroup: 'musculoskeletal',
    tissueName: 'Spongy (Cancellous) Bone — Anastomosing Bony Trabeculae, Osteocytes & Bone Marrow Spaces',
    stain: 'Decalcified H&E',
    magnificationNote: 'Decalcified H&E view of pink bony trabeculae enclosing fatty/hematopoietic marrow cavities',
    specimenScopeNote:
      'Authentic CC BY-SA 3.0 decalcified H&E micrograph illustrating branching eosinophilic bone trabeculae (housing osteocytes in lacunae, lined by flat endosteal osteoblasts) enclosing expansive marrow cavities.',
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/b/bc/Spongy_bone_-_trabecules.jpg',
    fullResolutionUrl: 'https://upload.wikimedia.org/wikipedia/commons/b/bc/Spongy_bone_-_trabecules.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Spongy_bone_-_trabecules.jpg',
    width: 727,
    height: 545,
    creator: 'Wikimedia Commons Contributor',
    license: 'CC BY-SA 3.0',
    licenseUrl: 'http://creativecommons.org/licenses/by-sa/3.0/',
    attribution: 'Wikimedia Commons · CC BY-SA 3.0',
    verificationStatus: 'source_verified',
    tissueIdentificationGuide:
      'Spongy (cancellous/trabecular) bone is unmistakably spotted by thick, irregularly branching pink islands/struts of Bone Trabeculae (containing embedded osteocytes in tiny lacunae) forming a 3D lattice around spacious Bone Marrow Cavities filled with adipocytes and hematopoietic cells—with NO cylindrical Haversian osteons.',
    keyMicroscopicStructures: [
      'Anastomosing eosinophilic Bone Trabeculae (parallel lamellar struts without Haversian canals)',
      'Osteocytes trapped inside matrix lacunae along trabeculae',
      'Endosteal Osteoblasts (rimming bone surface) & multinucleated Osteoclasts (Howship lacunae)',
      'Intertrabecular Bone Marrow (adipocytes + hematopoietic islands)'
    ],
    histologicalCharacteristics: [
      'Thin trabeculae receive nutrients directly by diffusion from adjacent marrow sinusoids—so Haversian canals are unnecessary.',
      'High surface-area-to-volume ratio gives spongy bone ~8× faster metabolic remodeling turnover than cortical bone.'
    ],
    practicalExamPoints: [
      'Spongy Bone Spotting Hallmark: Solid pink branching trabeculae + embedded osteocytes + surrounding marrow adipocytes/cells, NO Haversian systems.',
      'Osteoporotic vertebral/hip fractures occur earliest in spongy bone due to high surface remodeling.'
    ],
    differentialFeatures: [
      {
        compareWith: 'Compact Bone',
        distinguishingPoint:
          'Spongy bone has irregular pink trabeculae separated by open marrow spaces without central Haversian osteons; compact bone has tightly packed concentric Haversian osteons.'
      },
      {
        compareWith: 'Hyaline Cartilage',
        distinguishingPoint:
          'Spongy bone trabeculae are bright eosinophilic/acidophilic and surrounded by bone marrow/endosteum, whereas hyaline cartilage has smooth basophilic matrix with isogenous cell nests and perichondrium.'
      }
    ],
    acceptedSpotAnswers: ['spongy bone', 'cancellous bone', 'trabecular bone', 'trabeculae'],
    spottingCluePrompt:
      'Identify this decalcified bone specimen displaying irregular branching pink bone trabeculae containing osteocytes, lacking Haversian osteons, and enclosing wide bone marrow cavities.',
    structures: [
      {
        id: 'sb_trabecula',
        shortCode: '1',
        label: 'Anastomosing Bone Trabecula',
        tissueLayer: 'Mineralized Scaffold',
        layerGroup: 'epithelium_parenchyma',
        xPercent: 48,
        yPercent: 45,
        regionBox: { x: 26, y: 28, width: 42, height: 34 },
        definition: 'Irregularly branching strut of lamellar bone matrix aligned along mechanical stress trajectories (Wolff’s law).',
        location: 'Thick continuous bright pink branching ribbon',
        diagnosticAppearance: 'Smooth homogeneous pink osteoid/bone bands lacking Haversian canals.',
        functionRole: 'Provides lightweight structural strength in epiphyses, vertebrae, and iliac crests.',
        pharmaceuticalRelevance: 'Denosumab (anti-RANKL mAb) and teriparatide preserve trabecular connectivity in postmenopausal osteoporosis.'
      },
      {
        id: 'sb_osteocyte',
        shortCode: '2',
        label: 'Trabecular Osteocytes in Lacunae',
        tissueLayer: 'Bone Matrix Cells',
        layerGroup: 'specialized',
        xPercent: 38,
        yPercent: 42,
        regionBox: { x: 30, y: 34, width: 16, height: 16 },
        definition: 'Mature bone cells entrapped inside flattened matrix lacunae after secreting osteoid.',
        location: 'Small dark purple dots embedded inside the pink trabeculae',
        diagnosticAppearance: 'Isolated flattened dark nuclei inside tiny clear lacunar clefts.',
        functionRole: 'Regulates local bone mineral homeostasis and mechanotransduction.'
      },
      {
        id: 'sb_marrow',
        shortCode: '3',
        label: 'Bone Marrow Cavity (Adipocytes & Hematopoietic Tissue)',
        tissueLayer: 'Intertrabecular Marrow',
        layerGroup: 'stroma_connective',
        xPercent: 70,
        yPercent: 72,
        regionBox: { x: 54, y: 56, width: 32, height: 30 },
        definition: 'Spacious cavity between trabeculae filled with marrow fat droplets and blood-cell precursors.',
        location: 'Large open spaces between pink trabecular struts',
        diagnosticAppearance: 'Clear round white fat globules mixed with purple hematopoietic cell clusters.',
        functionRole: 'Generates RBCs, granulocytes, and platelets and nourishes adjacent endosteal osteoblasts.'
      }
    ],
    spottingQuestions: [
      {
        id: 'sb_q1',
        difficulty: 'easy',
        questionKind: 'organ_spot',
        question: 'Why do thin trabeculae of spongy bone lack the concentric Haversian canals seen in compact bone?',
        options: ['Spongy bone is avascular and receives zero nutrients', 'Osteocytes inside thin trabeculae are nourished directly by diffusion from surrounding bone marrow sinusoids', 'Spongy bone contains hyaline chondrocytes', 'Only veins run inside trabeculae'],
        correctIndex: 1,
        explanation: 'Every osteocyte in a thin trabecula lies close to endosteal marrow blood sinusoids, eliminating the need for Haversian canal systems.'
      },
      {
        id: 'sb_q2',
        difficulty: 'moderate',
        questionKind: 'structure_id',
        question: 'Which multinucleated macrophage-lineage cell sits inside shallow scalloped Howship’s lacunae along trabeculae to resorb bone?',
        options: ['Osteoblast', 'Osteoclast', 'Chondroblast', 'Fibroblast'],
        correctIndex: 1,
        explanation: 'Giant multinucleated osteoclasts secrete H⁺ and cathepsin K into Howship’s resorption lacunae to dissolve mineral and collagen.'
      },
      {
        id: 'sb_q3',
        difficulty: 'difficult',
        questionKind: 'theory',
        question: 'Osteoporotic compression fractures strike vertebral bodies early because:',
        options: ['Vertebrae consist predominantly of high-turnover trabecular (spongy) bone', 'Vertebrae contain zero calcium', 'Vertebrae are made of hyaline cartilage', 'Haversian canals burst'],
        correctIndex: 0,
        explanation: 'Trabecular bone has an ~8-fold higher remodeling surface area than cortical bone, losing connectivity rapidly under estrogen deficiency or chronic glucocorticoids.'
      }
    ]
  },

  // =========================================================================
  // 39. SKELETAL MUSCLE
  // =========================================================================
  {
    id: 'hist_skeletal_muscle',
    orderIndex: 39,
    visualId: 'builtin_hist_skeletal_muscle',
    subjectId: 'subj_hist_skeletal_muscle',
    anatomyCatalogId: 'anat_45_skeletal_muscle',
    systemId: 'musculoskeletal',
    systemLabel: 'Musculoskeletal System',
    difficulty: 'easy',
    opticalMagnificationLabel: 'High-Power Longitudinal + 200× Cross-Section',
    studyTopicId: 'topic_musculoskeletal_system',
    studySubjectCode: 'BP104T',
    organName: 'Skeletal Muscle',
    scientificName: 'Textus muscularis striatus sceletalis',
    regionGroup: 'musculoskeletal',
    tissueName: 'Skeletal Striated Muscle — Unbranched Myofibers, Peripheral Multiple Nuclei & A/I Striations',
    stain: 'H&E',
    magnificationNote: 'Longitudinal high-power view showing A/I cross-striations & peripheral nuclei (Primary) + 200× cross-section (Secondary)',
    specimenScopeNote:
      'Primary CC BY-SA 3.0 plate by Nephron cleanly reveals long parallel unbranched striated skeletal myofibers with crisp A/I cross-striations, flattened peripheral subsarcolemmal nuclei, and an endomysial arteriole. Secondary CC0 200× plate displays polygonal cross-sectioned muscle fascicles.',
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/3/38/Skeletal_striated_muscle.jpg',
    fullResolutionUrl: 'https://upload.wikimedia.org/wikipedia/commons/3/38/Skeletal_striated_muscle.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Skeletal_striated_muscle.jpg',
    width: 4272,
    height: 2848,
    creator: 'Nephron',
    license: 'CC BY-SA 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0',
    attribution: 'Nephron · Wikimedia Commons (CC BY-SA 3.0)',
    verificationStatus: 'source_verified',
    tissueIdentificationGuide:
      'Skeletal muscle consists of huge, cylindrical, UNBRANCHED multinucleated fibers (syncytia) running strictly parallel. Its two definitive hallmarks are crisp transverse A/I-band Striations and numerous elongated Nuclei pushed flat against the outer edge (subsarcolemmal periphery) beneath the plasma membrane.',
    keyMicroscopicStructures: [
      'Unbranched cylindrical Myofibers packed with parallel sarcomeres',
      'Transverse A-band (dark anisotropic) & I-band (light isotropic) cross-striations',
      'Multiple flattened Peripheral Subsarcolemmal Nuclei (unlike central cardiac/smooth nuclei)',
      'Epimysium, Perimysium (fascicle septa), and delicate Endomysium with capillaries'
    ],
    histologicalCharacteristics: [
      'Formed by embryonic fusion of hundreds of myoblasts—producing multinucleated post-mitotic myofibers.',
      'Triads (1 T-tubule flanked by 2 terminal cisternae of sarcoplasmic reticulum at the A–I junction) couple excitation to contraction.'
    ],
    practicalExamPoints: [
      'Skeletal Muscle Spotting Rule: Parallel unbranched fibers + prominent cross-striations + PERIPHERAL flattened multiple nuclei (zero intercalated discs).',
      'In cross-section, skeletal muscle shows polygonal pink sarcoplasmic mosaics with purple nuclei perched exclusively on the rim.'
    ],
    differentialFeatures: [
      {
        compareWith: 'Cardiac Muscle',
        distinguishingPoint:
          'Skeletal muscle has UNBRANCHED fibers, MULTIPLE PERIPHERAL nuclei, and NO intercalated discs; cardiac muscle branches, has 1–2 CENTRAL nuclei, and has intercalated discs.'
      },
      {
        compareWith: 'Smooth Muscle',
        distinguishingPoint:
          'Skeletal muscle shows prominent cross-striations and peripheral nuclei; smooth muscle lacks striations and has single central cigar-shaped nuclei.'
      }
    ],
    acceptedSpotAnswers: ['skeletal muscle', 'striated muscle', 'voluntary muscle', 'skeletal striated muscle'],
    spottingCluePrompt:
      'Identify this voluntary striated muscle tissue featuring long parallel unbranched cylindrical fibers, crisp transverse A/I striations, and multiple flattened nuclei pushed to the cell periphery.',
    structures: [
      {
        id: 'skm_striations',
        shortCode: '1',
        label: 'Sarcomeric Cross-Striations (A & I Bands)',
        tissueLayer: 'Myofibrillar Core',
        layerGroup: 'specialized',
        xPercent: 48,
        yPercent: 42,
        regionBox: { x: 26, y: 26, width: 42, height: 28 },
        definition: 'Regular alternating dark A-bands (myosin + overlapping actin) and pale I-bands (actin bisected by Z-disc).',
        location: 'Fine vertical stripes running perpendicular to horizontal pink fibers',
        diagnosticAppearance: 'Crisp parallel ladder-like cross-banding across unbranched wide cylinders.',
        functionRole: 'Generates rapid voluntary sliding-filament force along the fiber axis.',
        pharmaceuticalRelevance: 'Dantrolene blocks RyR1 Ca²⁺ release in malignant hyperthermia; succinylcholine/rocuronium target Nm nicotinic ACh receptors.'
      },
      {
        id: 'skm_nuclei',
        shortCode: '2',
        label: 'Peripheral Subsarcolemmal Nuclei',
        tissueLayer: 'Sarcolemmal Margin',
        layerGroup: 'epithelium_parenchyma',
        xPercent: 34,
        yPercent: 56,
        regionBox: { x: 24, y: 50, width: 22, height: 12 },
        definition: 'Multiple flattened oval nuclei pushed tightly against the outer sarcolemma by packed myofibrils.',
        location: 'Elongated purple nuclei hugging the top/bottom edges of each pink fiber',
        diagnosticAppearance: 'Multiple dark cigar-like nuclei aligned strictly along the fiber boundary.',
        functionRole: 'Supports gene expression along giant multinucleated fibers (satellite cells sit outside to repair injury).'
      },
      {
        id: 'skm_endo',
        shortCode: '3',
        label: 'Endomysium & Nutrient Capillary / Arteriole',
        tissueLayer: 'Connective Sheath',
        layerGroup: 'vascular_muscular',
        xPercent: 72,
        yPercent: 64,
        regionBox: { x: 60, y: 52, width: 24, height: 24 },
        definition: 'Delicate reticular connective sheath surrounding each myofiber and conveying rich capillary blood supply.',
        location: 'Thin pale cleft and blood vessel wedged between muscle fibers',
        diagnosticAppearance: 'Narrow white space containing erythrocytes and endothelial/fibroblast nuclei.',
        functionRole: 'Delivers O₂/glucose during aerobic exercise and transmits contractile force to tendons.'
      }
    ],
    secondaryViews: [
      {
        id: 'skm_cross_section',
        label: 'Transverse Cross-Section (200×)',
        opticalMagnificationLabel: '200× Objective',
        stain: 'H&E',
        magnificationNote: '200× transverse section demonstrating polygonal myofibers and peripheral nuclei',
        imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/8/89/Skeletal_Muscle_Tissue.jpg',
        fullResolutionUrl: 'https://upload.wikimedia.org/wikipedia/commons/8/89/Skeletal_Muscle_Tissue.jpg',
        sourceUrl: 'https://commons.wikimedia.org/wiki/File:Skeletal_Muscle_Tissue.jpg',
        width: 3072,
        height: 1732,
        creator: 'Community College Bioscience',
        license: 'CC0',
        licenseUrl: 'http://creativecommons.org/publicdomain/zero/1.0/deed.en',
        caption: 'Transverse cross-section showing polygonal eosinophilic muscle fibers with nuclei pressed against the sarcolemma.',
        structures: []
      }
    ],
    spottingQuestions: [
      {
        id: 'skm_q1',
        difficulty: 'easy',
        questionKind: 'organ_spot',
        question: 'Where are nuclei positioned inside a mature skeletal muscle fiber?',
        options: ['Single nucleus centered in the sarcoplasm', 'Multiple nuclei flattened peripherally right beneath the sarcolemma', 'Absent (anucleate)', 'Clustered around intercalated discs'],
        correctIndex: 1,
        explanation: 'Densely packed myofibrils push the multiple nuclei of a skeletal muscle syncytium flat against the peripheral sarcolemma.'
      },
      {
        id: 'skm_q2',
        difficulty: 'moderate',
        questionKind: 'comparison',
        question: 'How does the sarcoplasmic-reticulum/T-tubule coupling complex differ between skeletal and cardiac muscle?',
        options: ['Skeletal muscle forms Triads at the A–I junction; cardiac muscle forms Dyads at the Z-disc', 'Skeletal has dyads; cardiac has triads', 'Neither has T-tubules', 'Smooth muscle has triads'],
        correctIndex: 0,
        explanation: 'Skeletal muscle has two terminal cisternae per T-tubule (Triad) positioned at A–I junctions; cardiac muscle has wider Z-disc T-tubules paired with one cisterna (Dyad).'
      },
      {
        id: 'skm_q3',
        difficulty: 'difficult',
        questionKind: 'theory',
        question: 'Non-depolarizing neuromuscular blockers (vecuronium, atracurium) prevent skeletal muscle contraction by competitively antagonizing:',
        options: ['Muscarinic M₃ receptors', 'Nicotinic Nm acetylcholine receptors on the motor end plate', 'Ryanodine RyR1 channels', 'Cardiac β₁ receptors'],
        correctIndex: 1,
        explanation: 'Competitive Nm antagonism blocks motor-end-plate depolarization, producing flaccid skeletal paralysis without affecting cardiac or smooth muscle.'
      }
    ]
  },

  // =========================================================================
  // 40. SMOOTH MUSCLE
  // =========================================================================
  {
    id: 'hist_smooth_muscle',
    orderIndex: 40,
    visualId: 'builtin_hist_smooth_muscle',
    subjectId: 'subj_hist_smooth_muscle',
    anatomyCatalogId: 'anat_46_smooth_muscle',
    systemId: 'musculoskeletal',
    systemLabel: 'Musculoskeletal System',
    difficulty: 'easy',
    opticalMagnificationLabel: '400× Objective Capture',
    studyTopicId: 'topic_musculoskeletal_system',
    studySubjectCode: 'BP104T',
    organName: 'Smooth Muscle',
    scientificName: 'Textus muscularis nonstriatus',
    regionGroup: 'musculoskeletal',
    tissueName: 'Smooth (Visceral) Muscle — Fusiform Spindle Cells, Central Cigar Nuclei & Zero Striations',
    stain: 'H&E',
    magnificationNote: '400× high-power objective capture illustrating longitudinal and oblique sheets of spindle-shaped smooth myocytes',
    specimenScopeNote:
      'Authentic 400× CC0 micrograph from Berkshire Community College Bioscience Image Library highlighting tightly interdigitated fusiform smooth muscle cells containing single centrally located cigar-shaped nuclei and completely smooth (non-striated) eosinophilic cytoplasm.',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/1/1a/Muscle_Tissue_Smooth_%2840087100000%29.jpg',
    fullResolutionUrl:
      'https://upload.wikimedia.org/wikipedia/commons/1/1a/Muscle_Tissue_Smooth_%2840087100000%29.jpg',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Muscle_Tissue_Smooth_(40087100000).jpg',
    width: 3264,
    height: 1840,
    creator: 'Berkshire Community College Bioscience Image Library',
    license: 'CC0',
    licenseUrl: 'http://creativecommons.org/publicdomain/zero/1.0/deed.en',
    attribution: 'Berkshire Community College Bioscience Image Library · Wikimedia Commons (CC0)',
    verificationStatus: 'source_verified',
    tissueIdentificationGuide:
      'Smooth muscle is found in visceral hollow organ walls (GI tract, bladder, uterus, bronchi, vessels). It is made of tapering, spindle-shaped (fusiform) unbranched cells lacking any cross-striations, each bearing ONE central elongated "cigar-shaped" nucleus (which twists like a corkscrew when contracted).',
    keyMicroscopicStructures: [
      'Spindle-shaped (fusiform) unstriated smooth myocytes packed in staggered sheets',
      'Single centrally located cigar-shaped nucleus (corkscrew-shaped when contracted)',
      'Uniform smooth eosinophilic cytoplasm anchored to dense bodies',
      'Absence of sarcomeres, T-tubules, and cross-striations'
    ],
    histologicalCharacteristics: [
      'Cross-sections cut through staggered spindles show varying cell diameters—only profiles sliced mid-cell reveal the central round nucleus.',
      'Contraction is regulated by Ca²⁺-calmodulin activation of Myosin Light Chain Kinase (MLCK) rather than troponin.'
    ],
    practicalExamPoints: [
      'Smooth Muscle Spotting Rule: Flowing sheets of eosinophilic fibers with ZERO cross-striations and single central elongated "cigar" nuclei.',
      'Unlike dense regular collagen/tendon (which has dark squashed fibrocytes squeezed BETWEEN wavy bright pink collagen bundles), smooth muscle nuclei sit INSIDE the pale pink cellular sarcoplasm.'
    ],
    differentialFeatures: [
      {
        compareWith: 'Skeletal Muscle / Cardiac Muscle',
        distinguishingPoint:
          'Smooth muscle has NO striations and consists of small tapered spindle cells with single central cigar nuclei; skeletal and cardiac muscle have clear A/I cross-striations.'
      }
    ],
    acceptedSpotAnswers: ['smooth muscle', 'visceral muscle', 'nonstriated muscle', 'involuntary smooth muscle'],
    spottingCluePrompt:
      'Identify this involuntary non-striated muscle tissue composed of tightly packed spindle-shaped cells each containing a single central elongated cigar-shaped nucleus.',
    structures: [
      {
        id: 'sm_nucleus',
        shortCode: '1',
        label: 'Central Cigar-Shaped Smooth Muscle Nucleus',
        tissueLayer: 'Myocyte Core',
        layerGroup: 'epithelium_parenchyma',
        xPercent: 48,
        yPercent: 46,
        regionBox: { x: 36, y: 36, width: 22, height: 20 },
        definition: 'Single elongated, blunt-ended ovoid nucleus located centrally within the widest part of each fusiform cell.',
        location: 'Blunt-ended elongated purple nuclei aligned parallel to fiber sheets',
        diagnosticAppearance: 'Smooth oval/cigar-shaped euchromatic nuclei sitting directly inside pink sarcoplasm.',
        functionRole: 'Directs synthesis of actin, myosin, caveolae, and extracellular elastin/collagen.'
      },
      {
        id: 'sm_sarcoplasm',
        shortCode: '2',
        label: 'Non-Striated Eosinophilic Sarcoplasm',
        tissueLayer: 'Contractile Sheet',
        layerGroup: 'vascular_muscular',
        xPercent: 68,
        yPercent: 54,
        regionBox: { x: 56, y: 38, width: 24, height: 30 },
        definition: 'Homogeneous pink cytoplasm filled with oblique thin/thick filaments anchored to α-actinin dense bodies.',
        location: 'Smooth flowing pink fiber bundles lacking transverse stripes',
        diagnosticAppearance: 'Uniform pink spindle ribbons with zero vertical A/I banding.',
        functionRole: 'Sustains slow, energy-efficient tonic contraction (latch state) across gut, vessels, and airways.',
        pharmaceuticalRelevance: 'Calcium channel blockers, NO donors, β₂-agonists, and antimuscarinics relax smooth muscle via MLCK/MLCP signaling.'
      },
      {
        id: 'sm_gap',
        shortCode: '3',
        label: 'Transverse / Oblique Fascicle & Endomysium',
        tissueLayer: 'Sheet Interface',
        layerGroup: 'stroma_connective',
        xPercent: 25,
        yPercent: 68,
        regionBox: { x: 14, y: 54, width: 24, height: 24 },
        definition: 'Adjacent orthogonal fascicle cut obliquely with delicate basal lamina & gap junctions (nexus).',
        location: 'Lower-left rounded/oblique profiles',
        diagnosticAppearance: 'Smaller rounded eosinophilic rings—some anucleate where sectioned near tapered tips.',
        functionRole: 'Synchronizes unitary peristaltic waves across GI and uterine walls.'
      }
    ],
    spottingQuestions: [
      {
        id: 'sm_q1',
        difficulty: 'easy',
        questionKind: 'organ_spot',
        question: 'Which protein complex replaces skeletal/cardiac Troponin as the Ca²⁺-binding trigger for smooth muscle contraction?',
        options: ['Calmodulin activating Myosin Light Chain Kinase (MLCK)', 'Dystrophin', 'Calsequestrin', 'Connexin-43'],
        correctIndex: 0,
        explanation: 'Smooth muscle lacks troponin; Ca²⁺ binds calmodulin, activating MLCK to phosphorylate myosin light chains and initiate cross-bridge cycling.'
      },
      {
        id: 'sm_q2',
        difficulty: 'moderate',
        questionKind: 'comparison',
        question: 'Why do many cross-sectioned profiles in a smooth muscle bundle appear to have NO nucleus?',
        options: ['Smooth muscle cells are anucleate', 'Tapered ends of adjacent staggered spindle cells miss the single central nucleus when sliced in cross-section', 'Nuclei dissolve during H&E staining', 'Nuclei sit outside the cell'],
        correctIndex: 1,
        explanation: 'Because fusiform cells overlap in staggered sheets and have one central nucleus, cross-sections through narrow tapered cell ends contain only pink sarcoplasm.'
      },
      {
        id: 'sm_q3',
        difficulty: 'difficult',
        questionKind: 'theory',
        question: 'Organic nitrates (nitroglycerin) and sildenafil relax vascular/visceral smooth muscle by elevating intracellular:',
        options: ['cGMP, which activates PKG and Myosin Light Chain Phosphatase (MLCP)', 'Inositol trisphosphate (IP₃)', 'L-type Ca²⁺ influx', 'Rho-kinase activity'],
        correctIndex: 0,
        explanation: 'NO elevates cGMP (preserved by PDE5 inhibitor sildenafil), activating PKG → MLCP to dephosphorylate myosin light chains and induce relaxation.'
      }
    ]
  },

  // =========================================================================
  // 41. CARTILAGE
  // =========================================================================
  {
    id: 'hist_cartilage',
    orderIndex: 41,
    visualId: 'builtin_hist_cartilage',
    subjectId: 'subj_hist_cartilage',
    anatomyCatalogId: 'anat_48_cartilage',
    systemId: 'musculoskeletal',
    systemLabel: 'Musculoskeletal System',
    difficulty: 'easy',
    opticalMagnificationLabel: 'High-Power Hyaline + 40× Elastic Cartilage',
    studyTopicId: 'topic_musculoskeletal_system',
    studySubjectCode: 'BP104T',
    organName: 'Cartilage',
    scientificName: 'Textus cartilagineus (Cartilago hyalina et elastica)',
    regionGroup: 'musculoskeletal',
    tissueName: 'Hyaline Cartilage (Isogenous Chondrocytes & Territorial Matrix) + Elastic Cartilage',
    stain: 'H&E (Primary Hyaline) & Verhoeff/Elastic Matrix Stain (Secondary Elastic Cartilage 40×)',
    magnificationNote: 'High-power hyaline cartilage showing chondrocytes in lacunae + secondary 40× elastic cartilage view',
    specimenScopeNote:
      'Primary CC BY-SA 4.0 plate highlights classic avascular hyaline cartilage with smooth glassy proteoglycan matrix, dark territorial matrix halos, and paired/quadruplet isogenous chondrocyte clusters in lacunae. Secondary 40× CC0 plate contrasts elastic cartilage rich in branching dark elastin fibers.',
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/d/d8/Cartilage_hyaline2.jpg',
    fullResolutionUrl: 'https://upload.wikimedia.org/wikipedia/commons/d/d8/Cartilage_hyaline2.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Cartilage_hyaline2.jpg',
    width: 2048,
    height: 1536,
    creator: 'Echinaceapallida',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
    attribution: 'Echinaceapallida · Wikimedia Commons (CC BY-SA 4.0)',
    verificationStatus: 'source_verified',
    tissueIdentificationGuide:
      'Cartilage is a firm, completely AVASCULAR specialized connective tissue. Hyaline cartilage (articular surfaces, costal cartilage, trachea, nose) exhibits a glassy smooth basophilic/lavender matrix dotted with paired/grouped Chondrocytes sitting inside clear cavities (Lacunae) ringed by darker sulfated proteoglycan Territorial Matrix.',
    keyMicroscopicStructures: [
      'Isogenous groups (2–4 clonal chondrocytes sharing adjacent lacunae)',
      'Glassy avascular Territorial & Interterritorial Matrix (Type II collagen + aggrecan)',
      'Perichondrium (vascular fibrous outer layer nourishing cartilage by diffusion; absent on articular cartilage)',
      'Elastic fiber network (in secondary Elastic Cartilage of epiglottis & pinna)'
    ],
    histologicalCharacteristics: [
      'Avascularity explains why torn articular/meniscal cartilage heals extremely slowly compared with vascular bone.',
      'Three types: Hyaline (glassy, Type II collagen), Elastic (Type II + dense black elastin fibers), Fibrocartilage (chondrocyte rows between thick Type I collagen bundles in IV discs/menisci).'
    ],
    practicalExamPoints: [
      'Hyaline Cartilage Spotting Cue: Smooth glassy lavender matrix + paired chondrocytes in clear lacunae ("owl-eye nests") + NO blood vessels inside matrix.',
      'Elastic cartilage adds dark branching elastic fibers; Fibrocartilage adds dense eosinophilic collagen streaks and lacks a perichondrium.'
    ],
    differentialFeatures: [
      {
        compareWith: 'Compact Bone / Spongy Bone',
        distinguishingPoint:
          'Cartilage is avascular, has smooth basophilic matrix with rounded isogenous chondrocyte groups, and NO Haversian osteons or bone marrow.'
      }
    ],
    acceptedSpotAnswers: ['cartilage', 'hyaline cartilage', 'elastic cartilage', 'chondrocytes'],
    spottingCluePrompt:
      'Identify this avascular specialized connective tissue featuring a smooth glassy basophilic matrix embedded with paired isogenous chondrocyte clusters sitting inside clear lacunae.',
    structures: [
      {
        id: 'cart_isogenous',
        shortCode: '1',
        label: 'Isogenous Chondrocyte Cluster in Lacunae',
        tissueLayer: 'Chondrogenic Core',
        layerGroup: 'epithelium_parenchyma',
        xPercent: 48,
        yPercent: 48,
        regionBox: { x: 38, y: 38, width: 20, height: 20 },
        definition: 'Clonal nest of 2–4 daughter chondrocytes generated by interstitial mitosis inside shared/adjacent matrix lacunae.',
        location: 'Paired dark-nucleated cells inside bright white oval spaces',
        diagnosticAppearance: 'Rounded cells sitting in crisp clear "egg-in-cup" lacunar halos.',
        functionRole: 'Secretes Type II collagen and hydrophilic aggrecan proteoglycans for shock absorption.',
        pharmaceuticalRelevance: 'Glucosamine/chondroitin and intra-articular hyaluronic acid target proteoglycan hydration in osteoarthritis.'
      },
      {
        id: 'cart_territorial',
        shortCode: '2',
        label: 'Territorial Matrix Halo (Sulfated GAGs)',
        tissueLayer: 'Pericellular Matrix',
        layerGroup: 'specialized',
        xPercent: 60,
        yPercent: 34,
        regionBox: { x: 52, y: 26, width: 16, height: 16 },
        definition: 'Intensely basophilic rim directly hugging each lacuna, enriched in chondroitin sulfate & aggrecan.',
        location: 'Darker violet/blue ring immediately surrounding lacunar nests',
        diagnosticAppearance: 'More deeply purple-stained halo contrasting against paler interterritorial matrix.',
        functionRole: 'Retains fixed negative charges attracting water to resist compressive joint loads.'
      },
      {
        id: 'cart_matrix',
        shortCode: '3',
        label: 'Glassy Interterritorial Matrix (Avascular)',
        tissueLayer: 'Extracellular Matrix',
        layerGroup: 'stroma_connective',
        xPercent: 25,
        yPercent: 72,
        regionBox: { x: 14, y: 60, width: 26, height: 24 },
        definition: 'Smooth, optically homogeneous Type II collagen + proteoglycan gel lacking blood vessels or nerves.',
        location: 'Broad uniform lavender background between cell groups',
        diagnosticAppearance: 'Featureless smooth matrix (Type II fibrils match matrix refractive index).',
        functionRole: 'Provides low-friction resilient articular glide and flexible airway patency.'
      }
    ],
    secondaryViews: [
      {
        id: 'cart_elastic_40x',
        label: 'Elastic Cartilage (40× Objective)',
        opticalMagnificationLabel: '40× Objective',
        stain: 'Elastic Stain',
        magnificationNote: '40× overview highlighting dark branching elastin fibers throughout cartilage matrix',
        imageUrl:
          'https://upload.wikimedia.org/wikipedia/commons/4/4c/Connective_Tissue_Elastic_Cartilage_%2841855667361%29.jpg',
        fullResolutionUrl:
          'https://upload.wikimedia.org/wikipedia/commons/4/4c/Connective_Tissue_Elastic_Cartilage_%2841855667361%29.jpg',
        sourceUrl:
          'https://commons.wikimedia.org/wiki/File:Connective_Tissue_Elastic_Cartilage_(41855667361).jpg',
        width: 3264,
        height: 1840,
        creator: 'Berkshire Community College Bioscience Image Library',
        license: 'CC0',
        licenseUrl: 'http://creativecommons.org/publicdomain/zero/1.0/deed.en',
        caption: 'Elastic cartilage (epiglottis/auricle type) showing dense dark branching elastic fibers between chondrocytes.',
        structures: []
      }
    ],
    spottingQuestions: [
      {
        id: 'cart_q1',
        difficulty: 'easy',
        questionKind: 'organ_spot',
        question: 'What are the clonal groups of 2–4 chondrocytes occupying adjacent lacunae within hyaline cartilage called?',
        options: ['Haversian systems', 'Isogenous groups', 'Hassall’s corpuscles', 'Intercalated discs'],
        correctIndex: 1,
        explanation: 'Interstitial division of a single chondroblast inside a rigid matrix produces a clonal cluster of 2–4 cells termed an isogenous group.'
      },
      {
        id: 'cart_q2',
        difficulty: 'moderate',
        questionKind: 'theory',
        question: 'Why does damaged articular hyaline cartilage have such poor regenerative capacity compared with fractured bone?',
        options: ['Cartilage is completely avascular and relies solely on slow nutrient diffusion (and articular cartilage lacks perichondrium)', 'Chondrocytes are dead cells', 'Cartilage contains osteoclasts that digest collagen', 'Joint synovial fluid destroys chondrocytes'],
        correctIndex: 0,
        explanation: 'Absence of blood vessels and absence of a chondrogenic perichondrium over joint surfaces severely restrict nutrient delivery and stem-cell recruitment.'
      },
      {
        id: 'cart_q3',
        difficulty: 'difficult',
        questionKind: 'comparison',
        question: 'Which collagen type predominates inside hyaline & elastic cartilage versus fibrocartilage (intervertebral discs / menisci)?',
        options: ['Type I in hyaline; Type II in fibrocartilage', 'Type II in hyaline & elastic cartilage; abundant thick Type I bundles added in fibrocartilage', 'Type IV in both', 'Type III exclusively'],
        correctIndex: 1,
        explanation: 'Hyaline and elastic cartilage contain fine Type II collagen; fibrocartilage adds thick tensile Type I collagen bundles between chondrocyte rows.'
      }
    ]
  }
];
