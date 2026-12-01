import { DigestiveHistologySpecimen } from '../types';

export const URINARY_NERVOUS_SPECIMENS: DigestiveHistologySpecimen[] = [
  // =========================================================================
  // 19. KIDNEY CORTEX
  // =========================================================================
  {
    id: 'hist_kidney_cortex',
    orderIndex: 19,
    visualId: 'builtin_hist_kidney_cortex',
    subjectId: 'subj_hist_kidney_cortex',
    anatomyCatalogId: 'anat_11_right_kidney',
    systemId: 'urinary',
    systemLabel: 'Urinary System',
    difficulty: 'easy',
    opticalMagnificationLabel: 'Low-Power Renal Cortex Survey',
    studyTopicId: 'topic_urinary_system',
    studySubjectCode: 'BP104T',
    organName: 'Kidney Cortex',
    scientificName: 'Cortex renalis',
    regionGroup: 'urinary',
    tissueName: 'Renal Cortex — Renal Corpuscles (Glomeruli), PCT, DCT & Fibrous Capsule',
    stain: 'H&E',
    magnificationNote: 'Unlabelled overview of outer renal cortex showing dense glomeruli and convoluted tubules',
    specimenScopeNote:
      'Public-domain H&E micrograph of the renal cortex showing rounded renal corpuscles (glomerular tufts surrounded by clear Bowman capsular spaces) packed amidst pink proximal convoluted tubules and paler distal convoluted tubules.',
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/4/4b/Kidney-Cortex.JPG',
    fullResolutionUrl: 'https://upload.wikimedia.org/wikipedia/commons/4/4b/Kidney-Cortex.JPG',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Kidney-Cortex.JPG',
    width: 2816,
    height: 2112,
    creator: 'Jpogi at English Wikipedia',
    license: 'Public domain',
    licenseUrl: '',
    attribution: 'Jpogi · Wikimedia Commons (Public Domain)',
    verificationStatus: 'source_verified',
    tissueIdentificationGuide:
      'The renal cortex is immediately identified by spherical Renal Corpuscles (vascular glomerular capillary tufts ringed by a thin white Bowman urinary space) scattered exclusively in the cortex—never in the renal medulla—surrounded predominantly by deeply eosinophilic, brush-bordered Proximal Convoluted Tubules (PCT).',
    keyMicroscopicStructures: [
      'Renal corpuscles (vascular glomerulus + Bowman’s capsule & urinary space)',
      'Proximal convoluted tubules (PCT: eosinophilic cytoplasm, fuzzy brush border, star-like lumen)',
      'Distal convoluted tubules (DCT: paler cuboidal cells, wide open lumen, no brush border)',
      'Cortical medullary rays & interlobular vessels'
    ],
    histologicalCharacteristics: [
      'Renal corpuscles occur ONLY in the renal cortex and renal columns of Bertin—never in renal pyramids.',
      'PCT profiles outnumber DCT profiles (~5:1) because PCTs are much longer and more coiled.'
    ],
    practicalExamPoints: [
      'Spot Kidney Cortex instantly by: Multiple spherical glomeruli inside clear Bowman’s spaces surrounded by coiled tubules.',
      'Contrast with Kidney Medulla: Medulla contains straight parallel collecting ducts, Loops of Henle, and vasa recta with ZERO glomeruli.'
    ],
    differentialFeatures: [
      {
        compareWith: 'Kidney Medulla',
        distinguishingPoint:
          'Kidney cortex contains spherical renal corpuscles (glomeruli) and tightly coiled PCT/DCT profiles; medulla lacks glomeruli entirely and shows parallel straight tubules and collecting ducts.'
      }
    ],
    acceptedSpotAnswers: ['kidney cortex', 'renal cortex', 'cortex of kidney', 'kidney'],
    spottingCluePrompt:
      'Identify this renal region characterized by spherical vascular glomeruli surrounded by crescentic Bowman capsular spaces and abundant coiled eosinophilic convoluted tubules.',
    structures: [
      {
        id: 'kctx_corpuscle',
        shortCode: '1',
        label: 'Renal Corpuscle (Glomerulus & Bowman Space)',
        tissueLayer: 'Filtration Unit (Cortex)',
        layerGroup: 'specialized',
        xPercent: 48,
        yPercent: 44,
        regionBox: { x: 38, y: 34, width: 20, height: 20 },
        definition: 'Spherical tuft of fenestrated capillaries enclosed within Bowman’s glomerular capsule.',
        location: 'Center spherical capillary ball ringed by a crisp white halo',
        diagnosticAppearance: 'Lobulated hypercellular capillary ball separated from parietal epithelium by a clear urinary cleft.',
        functionRole: 'Generates ~180 L/day plasma ultrafiltrate (normal GFR ~125 mL/min).',
        pharmaceuticalRelevance: 'NSAIDs constrict afferent arterioles; ACE inhibitors dilate efferent arterioles to lower intraglomerular pressure.'
      },
      {
        id: 'kctx_pct',
        shortCode: '2',
        label: 'Proximal Convoluted Tubules (PCT)',
        tissueLayer: 'Cortical Labyrinth',
        layerGroup: 'epithelium_parenchyma',
        xPercent: 28,
        yPercent: 60,
        regionBox: { x: 18, y: 48, width: 22, height: 24 },
        definition: 'Coiled tubules lined by tall cuboidal eosinophilic cells bearing dense microvillous brush borders.',
        location: 'Deep pink profiles occupying most of the field',
        diagnosticAppearance: 'Darker pink cytoplasm, obscured/fuzzy star-like lumens, fewer nuclei per cross-section.',
        functionRole: 'Reabsorbs ~65% of filtered Na⁺/water and 100% of glucose/amino acids; actively secretes organic acid/base drugs.',
        pharmaceuticalRelevance: 'Site of action of SGLT2 inhibitors (empagliflozin), carbonic anhydrase inhibitors (acetazolamide), and OAT1/3 secretion of penicillins/furosemide.'
      },
      {
        id: 'kctx_dct',
        shortCode: '3',
        label: 'Distal Convoluted Tubules (DCT)',
        tissueLayer: 'Cortical Labyrinth',
        layerGroup: 'epithelium_parenchyma',
        xPercent: 72,
        yPercent: 32,
        regionBox: { x: 62, y: 22, width: 20, height: 20 },
        definition: 'Shorter cortical tubules lined by lower, paler cuboidal cells lacking microvillous brush borders.',
        location: 'Upper-right wide-lumen pale tubules',
        diagnosticAppearance: 'Cleaner wider circular lumen, paler cytoplasm, and tightly spaced nuclei.',
        functionRole: 'Reabsorbs ~5% of filtered NaCl via the Na⁺/Cl⁻ cotransporter (NCC) and forms the macula densa.',
        pharmaceuticalRelevance: 'Target site of thiazide diuretics (hydrochlorothiazide, chlorthalidone).'
      }
    ],
    spottingQuestions: [
      {
        id: 'kctx_q1',
        difficulty: 'easy',
        questionKind: 'organ_spot',
        question: 'Which microscopic structure definitively proves a kidney slide was taken from the renal cortex rather than the medulla?',
        options: ['Collecting ducts', 'Renal corpuscles (glomeruli)', 'Vasa recta', 'Simple squamous Loops of Henle'],
        correctIndex: 1,
        explanation: 'Renal corpuscles (glomeruli + Bowman’s capsule) reside exclusively in the renal cortex (and cortical columns) and are absent from the medulla.'
      },
      {
        id: 'kctx_q2',
        difficulty: 'moderate',
        questionKind: 'comparison',
        question: 'Why do Proximal Convoluted Tubules stain more intensely pink with narrower, fuzzier lumens than Distal Convoluted Tubules?',
        options: ['PCT cells contain abundant mitochondria and a tall apical microvillous brush border', 'PCT cells are lined by keratin', 'DCT cells contain red blood cells', 'PCT lacks basement membranes'],
        correctIndex: 0,
        explanation: 'Dense mitochondria (driving Na⁺/K⁺-ATPase) confer strong eosinophilia, while tall microvilli create a fuzzy brush border narrowing the PCT lumen.'
      },
      {
        id: 'kctx_q3',
        difficulty: 'difficult',
        questionKind: 'theory',
        question: 'SGLT2 inhibitors (dapagliflozin) and acetazolamide act primarily in which cortical nephron segment?',
        options: ['Glomerular podocytes', 'Proximal convoluted tubule (PCT)', 'Distal convoluted tubule', 'Papillary collecting duct'],
        correctIndex: 1,
        explanation: 'Nearly all filtered glucose (via SGLT2) and ~85% of filtered bicarbonate (via luminal carbonic anhydrase) are reclaimed in the PCT.'
      }
    ]
  },

  // =========================================================================
  // 20. KIDNEY MEDULLA
  // =========================================================================
  {
    id: 'hist_kidney_medulla',
    orderIndex: 20,
    visualId: 'builtin_hist_kidney_medulla',
    subjectId: 'subj_hist_kidney_medulla',
    anatomyCatalogId: 'anat_11_right_kidney',
    systemId: 'urinary',
    systemLabel: 'Urinary System',
    difficulty: 'moderate',
    opticalMagnificationLabel: 'Medium-Power Medullary Pyramid',
    studyTopicId: 'topic_urinary_system',
    studySubjectCode: 'BP104T',
    organName: 'Kidney Medulla',
    scientificName: 'Medulla renalis',
    regionGroup: 'urinary',
    tissueName: 'Renal Medulla — Collecting Ducts, Loops of Henle & Vasa Recta (Zero Glomeruli)',
    stain: 'H&E',
    magnificationNote: 'Cross/oblique section of renal medulla displaying collecting ducts, thin/thick loops of Henle, and vasa recta',
    specimenScopeNote:
      'High-clarity CC BY 4.0 micrograph of normal renal medulla clearly differentiating wide pale collecting ducts (distinct cell borders), thick ascending limbs, ultra-thin descending/ascending limbs of Henle, and RBC-filled vasa recta capillaries.',
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/f/f7/Renal_medulla.jpg',
    fullResolutionUrl: 'https://upload.wikimedia.org/wikipedia/commons/f/f7/Renal_medulla.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Renal_medulla.jpg',
    width: 2464,
    height: 2056,
    creator: 'Pathologist without beard',
    license: 'CC BY 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0',
    attribution: 'Pathologist without beard · Wikimedia Commons (CC BY 4.0)',
    verificationStatus: 'source_verified',
    tissueIdentificationGuide:
      'Identify the renal medulla by the complete absence of glomeruli and the neat array of three tubular diameters embedded in medullary interstitium: wide pale Collecting Ducts with distinct lateral cell membranes, medium pink Thick Ascending Limbs, and delicate squamous Thin Limbs of Henle paired with blood-filled Vasa Recta.',
    keyMicroscopicStructures: [
      'Collecting ducts (paler cuboidal/columnar cells with sharp lateral cell borders)',
      'Thin limbs of Loop of Henle (simple squamous epithelium lacking RBCs)',
      'Thick ascending limbs of Loop of Henle (cuboidal eosinophilic NKCC2 segment)',
      'Vasa recta capillaries (thin endothelial profiles containing erythrocytes)'
    ],
    histologicalCharacteristics: [
      'Zero renal corpuscles exist within the medullary pyramids.',
      'Collecting ducts possess principal cells (ADH/aquaporin-2 & ENaC aldosterone targets) and intercalated cells (H⁺/HCO₃⁻ balance).'
    ],
    practicalExamPoints: [
      'Spot Kidney Medulla by: Parallel/arrayed tubules of mixed caliber (wide collecting ducts + tiny thin loops + RBC-packed vasa recta) with NO glomeruli.',
      'Tell thin Loop of Henle apart from vasa recta: both have flat squamous walls, but vasa recta lumens contain RBCs.'
    ],
    differentialFeatures: [
      {
        compareWith: 'Kidney Cortex',
        distinguishingPoint:
          'Medulla has zero glomeruli and features prominent collecting ducts with crisp cell borders + thin loops of Henle + vasa recta.'
      }
    ],
    acceptedSpotAnswers: ['kidney medulla', 'renal medulla', 'medulla of kidney', 'renal pyramid'],
    spottingCluePrompt:
      'Identify this renal region completely devoid of glomeruli, containing wide pale collecting ducts with sharp cell borders alongside thin squamous Loops of Henle and RBC-filled vasa recta.',
    structures: [
      {
        id: 'kmed_cd',
        shortCode: '1',
        label: 'Collecting Ducts (Crisp Lateral Borders)',
        tissueLayer: 'Medullary Collecting System',
        layerGroup: 'epithelium_parenchyma',
        xPercent: 48,
        yPercent: 42,
        regionBox: { x: 34, y: 28, width: 28, height: 28 },
        definition: 'Wide straight ducts lined by pale cuboidal-to-columnar principal and intercalated cells with distinct cell membranes.',
        location: 'Large pale round/oval tubules across central field',
        diagnosticAppearance: 'Clean open lumens bordered by pale cells whose side boundaries look distinctly drawn.',
        functionRole: 'Final ADH-regulated water reabsorption (aquaporin-2) and aldosterone-regulated Na⁺/K⁺ exchange.',
        pharmaceuticalRelevance: 'Spironolactone, amiloride, and vasopressin V₂ antagonists (tolvaptan) act in collecting ducts.'
      },
      {
        id: 'kmed_henle',
        shortCode: '2',
        label: 'Thin Limb of Loop of Henle',
        tissueLayer: 'Countercurrent Loop',
        layerGroup: 'specialized',
        xPercent: 28,
        yPercent: 64,
        regionBox: { x: 18, y: 54, width: 20, height: 20 },
        definition: 'Narrow tubule lined by simple squamous epithelium carrying clear tubular filtrate (no RBCs).',
        location: 'Small clear circular profiles between collecting ducts',
        diagnosticAppearance: 'Small-bore squamous rings empty of red blood cells.',
        functionRole: 'Generates the medullary osmotic gradient via passive water/urea/NaCl permeability.',
        pharmaceuticalRelevance: 'Thick ascending limb NKCC2 cotransporter is blocked by loop diuretics (furosemide, torsemide).'
      },
      {
        id: 'kmed_vasa',
        shortCode: '3',
        label: 'Vasa Recta (Medullary Capillaries)',
        tissueLayer: 'Countercurrent Microvasculature',
        layerGroup: 'vascular_muscular',
        xPercent: 72,
        yPercent: 56,
        regionBox: { x: 60, y: 46, width: 22, height: 22 },
        definition: 'Hairpin capillary vessels running parallel to Loops of Henle, preserving the hypertonic medullary gradient.',
        location: 'Thin endothelial vessels packed with bright red RBCs',
        diagnosticAppearance: 'Squamous-walled microvessels visibly filled with erythrocytes.',
        functionRole: 'Supplies oxygen to the inner medulla without washing out accumulated interstitial NaCl/urea.'
      }
    ],
    spottingQuestions: [
      {
        id: 'kmed_q1',
        difficulty: 'easy',
        questionKind: 'organ_spot',
        question: 'Which diagnostic visual difference separates thin limbs of the Loop of Henle from adjacent vasa recta capillaries?',
        options: ['Thin loops are filled with RBCs', 'Vasa recta contain erythrocytes whereas thin Loops of Henle carry clear filtrate', 'Thin loops have stratified epithelium', 'Vasa recta are lined by cuboidal cells'],
        correctIndex: 1,
        explanation: 'Both thin limbs and vasa recta are lined by simple squamous cells, so RBCs inside the lumen identify vasa recta capillaries.'
      },
      {
        id: 'kmed_q2',
        difficulty: 'moderate',
        questionKind: 'theory',
        question: 'Loop diuretics (furosemide, bumetanide) produce potent diuresis by inhibiting the NKCC2 cotransporter in which medullary structure?',
        options: ['Thin descending limb', 'Thick ascending limb of the Loop of Henle', 'Bowman’s capsule', 'Papillary urothelium'],
        correctIndex: 1,
        explanation: 'Furosemide inhibits Na⁺-K⁺-2Cl⁻ cotransport in the thick ascending limb, abolishing the medullary countercurrent osmotic gradient.'
      },
      {
        id: 'kmed_q3',
        difficulty: 'difficult',
        questionKind: 'theory',
        question: 'Antidiuretic hormone (ADH/vasopressin) inserts aquaporin-2 water channels into the apical membrane of principal cells located in the:',
        options: ['Proximal convoluted tubule', 'Medullary & cortical collecting ducts', 'Glomerular mesangium', 'Afferent arteriole'],
        correctIndex: 1,
        explanation: 'V₂ receptor activation in collecting duct principal cells triggers aquaporin-2 translocation, allowing water reabsorption into the hypertonic medulla.'
      }
    ]
  },

  // =========================================================================
  // 21. GLOMERULUS
  // =========================================================================
  {
    id: 'hist_glomerulus',
    orderIndex: 21,
    visualId: 'builtin_hist_glomerulus',
    subjectId: 'subj_hist_glomerulus',
    anatomyCatalogId: 'anat_11_right_kidney',
    systemId: 'urinary',
    systemLabel: 'Urinary System',
    difficulty: 'moderate',
    opticalMagnificationLabel: 'High-Power PAS Renal Corpuscle',
    studyTopicId: 'topic_urinary_system',
    studySubjectCode: 'BP104T',
    organName: 'Glomerulus',
    scientificName: 'Glomerulus renalis (Corpusculum renale)',
    regionGroup: 'urinary',
    tissueName: 'Renal Corpuscle — Glomerular Capillary Tuft, PAS+ Basement Membranes & Bowman’s Capsule',
    stain: 'Periodic Acid–Schiff (PAS)',
    magnificationNote: 'High-power PAS stain sharply highlighting glomerular basement membrane (GBM), mesangium, and PCT brush border',
    specimenScopeNote:
      'Authentic high-power PAS plate by Ed Uthman showing crisp magenta glomerular basement membranes, patent capillary loops, Bowman’s capsule parietal epithelium, urinary space, and magenta-positive PCT apical brush borders.',
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/5/54/Renal_corpuscle.jpg',
    fullResolutionUrl: 'https://upload.wikimedia.org/wikipedia/commons/5/54/Renal_corpuscle.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Renal_corpuscle.jpg',
    width: 1546,
    height: 1201,
    creator: 'Ed Uthman (Pathologist)',
    license: 'CC BY-SA 2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/2.0',
    attribution: 'Ed Uthman · Wikimedia Commons (CC BY-SA 2.0)',
    verificationStatus: 'source_verified',
    tissueIdentificationGuide:
      'At high power with PAS staining, the renal corpuscle shows a lobulated tuft of capillary loops supported by dark-magenta mesangial stalks and delicate magenta Glomerular Basement Membranes (GBM), encased by a crisp magenta Bowman’s parietal capsule and open urinary space.',
    keyMicroscopicStructures: [
      'Fenestrated glomerular capillary loops lined by thin endothelium',
      'Glomerular Basement Membrane (GBM, crisp magenta linear ring on PAS)',
      'Podocytes (visceral epithelial cells) with filtration-slit foot processes',
      'Parietal layer of Bowman’s capsule & clear urinary (Bowman’s) space',
      'Vascular pole (afferent/efferent arterioles & juxtaglomerular apparatus)'
    ],
    histologicalCharacteristics: [
      'Filtration barrier comprises 3 selective layers: fenestrated endothelium, negatively charged GBM (heparan sulfate + type IV collagen), and podocyte slit diaphragms.',
      'PAS stain is the clinical nephropathology standard for evaluating GBM thickening (diabetic/membranous nephropathy) and PCT brush border loss.'
    ],
    practicalExamPoints: [
      'PAS highlights glycoproteins: bright magenta GBM, Bowman’s capsule, mesangium, and PCT luminal brush border.',
      'Loss of negative charge on the GBM permits plasma albumin leakage (nephrotic syndrome).'
    ],
    differentialFeatures: [
      {
        compareWith: 'Renal Tubules',
        distinguishingPoint:
          'Glomerulus is a spherical branching vascular tuft inside Bowman’s capsule, whereas renal tubules are cylindrical epithelial conduits outside the corpuscle.'
      }
    ],
    acceptedSpotAnswers: ['glomerulus', 'renal corpuscle', 'malpighian corpuscle', 'bowman capsule'],
    spottingCluePrompt:
      'Identify this high-power PAS-stained spherical filtration structure featuring magenta basement membranes around patent capillary loops inside Bowman’s urinary space.',
    structures: [
      {
        id: 'glom_tuft',
        shortCode: '1',
        label: 'Glomerular Capillary Loops & GBM (PAS+)',
        tissueLayer: 'Vascular Tuft',
        layerGroup: 'vascular_muscular',
        xPercent: 49,
        yPercent: 50,
        regionBox: { x: 32, y: 30, width: 34, height: 38 },
        definition: 'High-pressure fenestrated capillary network draped in a trilaminar magenta Glomerular Basement Membrane.',
        location: 'Central lobulated vascular ball',
        diagnosticAppearance: 'Open capillary loops outlined by razor-sharp magenta PAS+ membranes and mesangial cores.',
        functionRole: 'Filters water, electrolytes, glucose, and unbound small-molecule drugs while retaining albumin (>69 kDa).',
        pharmaceuticalRelevance: 'Only unbound (free) plasma drug crosses the glomerulus; high plasma protein binding slows glomerular filtration.'
      },
      {
        id: 'glom_bowman',
        shortCode: '2',
        label: 'Bowman’s Capsule & Urinary Space',
        tissueLayer: 'Parietal Capsule',
        layerGroup: 'stroma_connective',
        xPercent: 29,
        yPercent: 47,
        regionBox: { x: 24, y: 26, width: 48, height: 48 },
        definition: 'Simple squamous parietal epithelium resting on a thick magenta capsule enclosing the clear ultrafiltrate space.',
        location: 'White crescent gap and crisp outer magenta rim',
        diagnosticAppearance: 'Clear space separating the glomerular tuft from flattened parietal nuclei.',
        functionRole: 'Collects primary glomerular ultrafiltrate and channels it into the urinary pole → PCT.'
      },
      {
        id: 'glom_pct_pas',
        shortCode: '3',
        label: 'Surrounding PCT (PAS+ Brush Border)',
        tissueLayer: 'Adjacent Cortical Tubule',
        layerGroup: 'epithelium_parenchyma',
        xPercent: 78,
        yPercent: 28,
        regionBox: { x: 66, y: 14, width: 24, height: 26 },
        definition: 'Proximal convoluted tubules distinguished on PAS by intense magenta staining of apical microvilli.',
        location: 'Upper-right tubular profiles outside Bowman’s capsule',
        diagnosticAppearance: 'Thick magenta luminal brush-border rim.',
        functionRole: 'Initiates bulk iso-osmotic filtrate reabsorption immediately leaving the glomerulus.'
      }
    ],
    spottingQuestions: [
      {
        id: 'glom_q1',
        difficulty: 'easy',
        questionKind: 'organ_spot',
        question: 'Which specialized visceral epithelial cells wrap glomerular capillaries with interdigitating foot processes (pedicels)?',
        options: ['Podocytes', 'Kupffer cells', 'Paneth cells', 'Oligodendrocytes'],
        correctIndex: 0,
        explanation: 'Podocytes form the visceral layer of Bowman’s capsule, with slit diaphragms (nephrin) between pedicels providing size-selective filtration.'
      },
      {
        id: 'glom_q2',
        difficulty: 'moderate',
        questionKind: 'structure_id',
        question: 'Why does PAS stain highlight both the Glomerular Basement Membrane and surrounding Proximal Convoluted Tubules?',
        options: ['Both are rich in glycogen and glycoproteins (Type IV collagen, mucopolysaccharides)', 'Both contain bone hydroxyapatite', 'PAS selectively stains nuclei blue', 'Both contain lipid droplets'],
        correctIndex: 0,
        explanation: 'Periodic Acid–Schiff reacts with 1,2-glycol groups in neutral glycoproteins and proteoglycans abundant in basement membranes and PCT microvilli.'
      },
      {
        id: 'glom_q3',
        difficulty: 'difficult',
        questionKind: 'theory',
        question: 'ACE inhibitors (enalapril) slow diabetic glomerulosclerosis by reducing intraglomerular hydrostatic pressure via:',
        options: ['Selective dilation of the efferent arteriole', 'Constriction of the afferent arteriole', 'Destruction of podocytes', 'Thickening of Bowman’s capsule'],
        correctIndex: 0,
        explanation: 'Angiotensin II preferentially constricts the efferent arteriole; ACE inhibition dilates it, lowering intraglomerular capillary pressure and proteinuria.'
      }
    ]
  },

  // =========================================================================
  // 22. RENAL TUBULES
  // =========================================================================
  {
    id: 'hist_renal_tubules',
    orderIndex: 22,
    visualId: 'builtin_hist_renal_tubules',
    subjectId: 'subj_hist_renal_tubules',
    anatomyCatalogId: 'anat_11_right_kidney',
    systemId: 'urinary',
    systemLabel: 'Urinary System',
    difficulty: 'easy',
    opticalMagnificationLabel: '200× Objective Capture',
    studyTopicId: 'topic_urinary_system',
    studySubjectCode: 'BP104T',
    organName: 'Renal Tubules',
    scientificName: 'Tubuli renales (Epithelium cuboideum simplex)',
    regionGroup: 'urinary',
    tissueName: 'Renal Tubules — Simple Cuboidal Epithelium (Cortical/Medullary Tubular Profiles)',
    stain: 'H&E',
    magnificationNote: '200× objective capture series illustrating simple cuboidal tubular epithelium',
    specimenScopeNote:
      'Authentic 200× CC0 micrographs from Berkshire Community College Bioscience Library demonstrating round-to-oval renal tubules lined by classic simple cuboidal epithelium with central spherical nuclei.',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/f/f1/Epithelial_Tissues_Simple_Cuboidal_Epithelium_%2839914418360%29.jpg',
    fullResolutionUrl:
      'https://upload.wikimedia.org/wikipedia/commons/f/f1/Epithelial_Tissues_Simple_Cuboidal_Epithelium_%2839914418360%29.jpg',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Epithelial_Tissues_Simple_Cuboidal_Epithelium_(39914418360).jpg',
    width: 3264,
    height: 1840,
    creator: 'Berkshire Community College Bioscience Image Library',
    license: 'CC0',
    licenseUrl: 'http://creativecommons.org/publicdomain/zero/1.0/deed.en',
    attribution: 'Berkshire Community College Bioscience Image Library · Wikimedia Commons (CC0)',
    verificationStatus: 'source_verified',
    tissueIdentificationGuide:
      'Renal tubules are the textbook demonstration of Simple Cuboidal Epithelium in BP104T/BP109P: cross-sections form circular rings of box-shaped cells (equal height and width) housing central, perfectly round basophilic nuclei surrounding a central luminal opening.',
    keyMicroscopicStructures: [
      'Simple cuboidal tubular epithelium (box-like cells with central round nuclei)',
      'Clear tubular basement membrane supporting each nephron ring',
      'Apical luminal surface (smooth in DCT/CD vs fuzzy brush border in PCT)',
      'Peritubular capillary network nestled in sparse interstitial stroma'
    ],
    histologicalCharacteristics: [
      'Nuclei form a neat beaded necklace around each circular tubular lumen.',
      'Basolateral infoldings packed with mitochondria power active Na⁺/K⁺-ATPase secondary active transport.'
    ],
    practicalExamPoints: [
      'In BP109P Exp 2 (Primary Epithelial Tissues), kidney tubules are the classic reference slide for Simple Cuboidal Epithelium.',
      'Compare with thyroid follicles: both have simple cuboidal rings, but renal tubules have CLEAR/empty lumens whereas thyroid follicles are filled with uniform pink colloid.'
    ],
    differentialFeatures: [
      {
        compareWith: 'Thyroid Gland',
        distinguishingPoint:
          'Renal tubules are small compact simple cuboidal rings with empty or brush-bordered lumens; thyroid follicles are much larger sacs packed with dense homogeneous pink colloid.'
      }
    ],
    acceptedSpotAnswers: ['renal tubules', 'kidney tubules', 'simple cuboidal epithelium', 'collecting tubules'],
    spottingCluePrompt:
      'Identify this urinary specimen (classic Simple Cuboidal Epithelium teaching slide) composed of uniform rings of square epithelial cells with central round nuclei enclosing clear tubular lumens.',
    structures: [
      {
        id: 'rtub_cuboidal',
        shortCode: '1',
        label: 'Simple Cuboidal Epithelial Ring',
        tissueLayer: 'Tubular Epithelium',
        layerGroup: 'epithelium_parenchyma',
        xPercent: 48,
        yPercent: 48,
        regionBox: { x: 35, y: 34, width: 26, height: 28 },
        definition: 'Single layer of cube-shaped cells with spherical central nuclei encircling a small filtrate lumen.',
        location: 'Central tubular cross-section',
        diagnosticAppearance: 'Beaded ring of round purple nuclei centered inside uniform pink-violet cells.',
        functionRole: 'Executes selective solute reabsorption and active secretion across apical/basolateral transporters.',
        pharmaceuticalRelevance: 'OAT1/OAT3 and OCT2 transporters in renal tubular cells mediate active renal drug clearance and drug interactions (e.g., probenecid blocking penicillin secretion).'
      },
      {
        id: 'rtub_lumen',
        shortCode: '2',
        label: 'Tubular Filtrate Lumen',
        tissueLayer: 'Luminal Channel',
        layerGroup: 'specialized',
        xPercent: 50,
        yPercent: 50,
        definition: 'Central conduit carrying forming urine (without colloid or RBCs).',
        location: 'Clear core within each epithelial ring',
        diagnosticAppearance: 'Empty circular/oval opening free of erythrocytes or protein colloid.',
        functionRole: 'Transports modifying tubular fluid toward collecting ducts.'
      },
      {
        id: 'rtub_stroma',
        shortCode: '3',
        label: 'Peritubular Basement Membrane & Interstitium',
        tissueLayer: 'Interstitial Stroma',
        layerGroup: 'stroma_connective',
        xPercent: 66,
        yPercent: 66,
        regionBox: { x: 58, y: 58, width: 18, height: 18 },
        definition: 'Delicate basement membrane and sparse interstitium housing peritubular capillaries.',
        location: 'Narrow cleft between adjacent tubular rings',
        diagnosticAppearance: 'Thin pink stromal septa separating tightly packed tubules.',
        functionRole: 'Reclaims reabsorbed water and solutes back into systemic venous return.'
      }
    ],
    secondaryViews: [
      {
        id: 'rtub_field_b',
        label: 'Alternate Tubular Field (200×)',
        opticalMagnificationLabel: '200× Objective',
        stain: 'H&E',
        magnificationNote: '200× field highlighting longitudinal and oblique renal tubule profiles',
        imageUrl:
          'https://upload.wikimedia.org/wikipedia/commons/9/91/Epithelial_Tissues_Simple_Cuboidal_Epithelium_%2841681552432%29.jpg',
        fullResolutionUrl:
          'https://upload.wikimedia.org/wikipedia/commons/9/91/Epithelial_Tissues_Simple_Cuboidal_Epithelium_%2841681552432%29.jpg',
        sourceUrl:
          'https://commons.wikimedia.org/wiki/File:Epithelial_Tissues_Simple_Cuboidal_Epithelium_(41681552432).jpg',
        width: 3264,
        height: 1840,
        creator: 'Berkshire Community College Bioscience Image Library',
        license: 'CC0',
        licenseUrl: 'http://creativecommons.org/publicdomain/zero/1.0/deed.en',
        caption: '200× view contrasting longitudinal and transverse simple cuboidal renal tubules.',
        structures: []
      }
    ],
    spottingQuestions: [
      {
        id: 'rtub_q1',
        difficulty: 'easy',
        questionKind: 'organ_spot',
        question: 'Renal tubules serve as the classic B.Pharm laboratory example for which primary epithelial tissue type?',
        options: ['Simple squamous epithelium', 'Simple cuboidal epithelium', 'Stratified squamous epithelium', 'Pseudostratified ciliated epithelium'],
        correctIndex: 1,
        explanation: 'Renal collecting and convoluted tubules exhibit textbook simple cuboidal epithelium with central spherical nuclei.'
      },
      {
        id: 'rtub_q2',
        difficulty: 'moderate',
        questionKind: 'theory',
        question: 'Probenecid prolongs the plasma half-life of penicillin G by competitively inhibiting which tubular transport mechanism?',
        options: ['Glomerular filtration slits', 'Active organic anion secretion (OAT1/OAT3) in renal proximal tubules', 'Loop of Henle water osmosis', 'Collecting duct aquaporins'],
        correctIndex: 1,
        explanation: 'Probenecid competes for OAT1/OAT3 organic acid transporters in proximal renal tubular cells, blocking active tubular secretion of penicillins.'
      },
      {
        id: 'rtub_q3',
        difficulty: 'difficult',
        questionKind: 'comparison',
        question: 'How do simple cuboidal renal tubules differ morphologically from simple cuboidal thyroid follicles?',
        options: ['Renal tubules are smaller rings with clear/empty lumens; thyroid follicles are large sacs filled with homogeneous pink colloid', 'Renal tubules contain colloid', 'Thyroid follicles have cilia', 'Renal tubules are multinucleated'],
        correctIndex: 0,
        explanation: 'Both display simple cuboidal cells, but thyroid follicles hold abundant eosinophilic thyroglobulin colloid while renal tubules contain clear filtrate.'
      }
    ]
  },

  // =========================================================================
  // 23. URINARY BLADDER
  // =========================================================================
  {
    id: 'hist_urinary_bladder',
    orderIndex: 23,
    visualId: 'builtin_hist_urinary_bladder',
    subjectId: 'subj_hist_urinary_bladder',
    anatomyCatalogId: 'anat_15_urinary_bladder',
    systemId: 'urinary',
    systemLabel: 'Urinary System',
    difficulty: 'easy',
    opticalMagnificationLabel: 'High-Power Urothelium + Muscularis Wall',
    studyTopicId: 'topic_urinary_system',
    studySubjectCode: 'BP104T',
    organName: 'Urinary Bladder',
    scientificName: 'Vesica urinaria (Urothelium)',
    regionGroup: 'urinary',
    tissueName: 'Urinary Bladder — Transitional Epithelium (Urothelium with Umbrella Cells) & Detrusor Muscle',
    stain: 'H&E',
    magnificationNote: 'High-power urothelial dome cells (Primary) & deep detrusor muscularis wall (Secondary)',
    specimenScopeNote:
      'Primary CC BY 2.5 micrograph clearly depicts multilayered transitional epithelium (urothelium) topped by bulbous binucleate dome/umbrella cells. Secondary very-high-mag plate shows underlying lamina propria and thick interwoven smooth muscle.',
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/9/91/Harnblase_Urothel.png',
    fullResolutionUrl: 'https://upload.wikimedia.org/wikipedia/commons/9/91/Harnblase_Urothel.png',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Harnblase_Urothel.png',
    width: 737,
    height: 699,
    creator: 'User:Polarlys',
    license: 'CC BY 2.5',
    licenseUrl: 'https://creativecommons.org/licenses/by/2.5',
    attribution: 'Polarlys · Wikimedia Commons (CC BY 2.5)',
    verificationStatus: 'source_verified',
    tissueIdentificationGuide:
      'The urinary bladder is uniquely lined by Transitional Epithelium (Urothelium): 5–7 layers thick when empty, capped by huge rounded pillow-like surface "umbrella (dome) cells" (often binucleated) that flatten without tearing as urine distends the bladder. Beneath lies fibroelastic lamina propria and three interwoven smooth muscle coats (detrusor).',
    keyMicroscopicStructures: [
      'Superficial Dome / Umbrella cells (large, pillow-shaped, frequently binucleated, uroplakin plaques)',
      'Intermediate pear-shaped & basal cuboidal urothelial cell layers',
      'Loose fibroelastic lamina propria',
      'Interlacing smooth muscle bundles of the detrusor muscle'
    ],
    histologicalCharacteristics: [
      'Apical uroplakin protein plaques create a watertight barrier protecting stroma from hypertonic cytotoxic urine.',
      'As the bladder fills, urothelium transitions from ~6–7 layers to ~2–3 stretched layers.'
    ],
    practicalExamPoints: [
      'Urothelium spotting hallmark: Bulging rounded surface "umbrella cells" (NOT flattened squames!) sitting atop a multilayered epithelium.',
      'In contrast, Esophagus stratified squamous epithelium flattens progressively at the luminal surface.'
    ],
    differentialFeatures: [
      {
        compareWith: 'Esophagus',
        distinguishingPoint:
          'Esophagus has stratified squamous epithelium whose top cells are paper-flat squames; urinary bladder has transitional epithelium capped by plump dome-shaped umbrella cells.'
      }
    ],
    acceptedSpotAnswers: ['urinary bladder', 'bladder', 'urothelium', 'transitional epithelium'],
    spottingCluePrompt:
      'Identify this urinary organ uniquely lined by multilayered transitional epithelium capped by bulging dome-shaped (sometimes binucleated) luminal umbrella cells.',
    structures: [
      {
        id: 'blad_umbrella',
        shortCode: '1',
        label: 'Surface Umbrella (Dome) Cells',
        tissueLayer: 'Superficial Urothelium',
        layerGroup: 'specialized',
        xPercent: 52,
        yPercent: 28,
        regionBox: { x: 30, y: 16, width: 44, height: 22 },
        definition: 'Large scalloped dome-shaped surface cells coated by rigid waterproof uroplakin plaques, often binucleate.',
        location: 'Upper luminal border facing the white lumen',
        diagnosticAppearance: 'Plump rounded eosinophilic caps bulging toward the lumen rather than flattening.',
        functionRole: 'Seals hypertonic urine away from subepithelial tissues and unfolds stored membrane vesicles during distension.',
        pharmaceuticalRelevance: 'Cyclophosphamide metabolite acrolein damages urothelium causing hemorrhagic cystitis (prevented by mesna).'
      },
      {
        id: 'blad_urothelium',
        shortCode: '2',
        label: 'Intermediate & Basal Urothelial Layers',
        tissueLayer: 'Mucosa (Urothelium)',
        layerGroup: 'epithelium_parenchyma',
        xPercent: 48,
        yPercent: 52,
        regionBox: { x: 24, y: 38, width: 52, height: 26 },
        definition: 'Pear-shaped intermediate and basal progenitor layers resting on an undulating basement membrane.',
        location: 'Dense violet cellular band beneath umbrella cells',
        diagnosticAppearance: 'Multiple rows of oval nuclei with clear perinuclear halos.',
        functionRole: 'Slides laterally over one another to accommodate bladder filling up to ~500 mL.'
      },
      {
        id: 'blad_lamina',
        shortCode: '3',
        label: 'Lamina Propria & Capillary Bed',
        tissueLayer: 'Subepithelial Stroma',
        layerGroup: 'stroma_connective',
        xPercent: 50,
        yPercent: 80,
        regionBox: { x: 20, y: 68, width: 60, height: 24 },
        definition: 'Vascularized fibroelastic connective tissue separating urothelium from the thick detrusor smooth muscle.',
        location: 'Pink wavy fibrous stroma along the lower third',
        diagnosticAppearance: 'Collagenous pink stroma with scattered fibroblasts and small vessels.',
        functionRole: 'Supports mucosal folding and transmits pain/stretch afferents.',
        pharmaceuticalRelevance: 'Detrusor M₃ muscarinic receptors are blocked by oxybutynin/solifenacin and β₃-receptors activated by mirabegron for overactive bladder.'
      }
    ],
    secondaryViews: [
      {
        id: 'blad_wall_muscle',
        label: 'Detrusor / Muscularis Wall (High Mag)',
        stain: 'H&E',
        magnificationNote: 'Very high magnification view of bladder lamina propria and smooth muscle bundles',
        imageUrl:
          'https://upload.wikimedia.org/wikipedia/commons/2/28/Urinary_bladder_muscularis_mucosae_--_very_high_mag.jpg',
        fullResolutionUrl:
          'https://upload.wikimedia.org/wikipedia/commons/2/28/Urinary_bladder_muscularis_mucosae_--_very_high_mag.jpg',
        sourceUrl:
          'https://commons.wikimedia.org/wiki/File:Urinary_bladder_muscularis_mucosae_--_very_high_mag.jpg',
        width: 4272,
        height: 2848,
        creator: 'Nephron',
        license: 'CC BY-SA 3.0',
        licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0',
        caption: 'High-magnification view showing muscularis smooth muscle fascicles inside the urinary bladder wall.',
        structures: []
      }
    ],
    spottingQuestions: [
      {
        id: 'blad_q1',
        difficulty: 'easy',
        questionKind: 'organ_spot',
        question: 'Which epithelial type is virtually diagnostic of the urinary tract (renal pelvis, ureters, and urinary bladder)?',
        options: ['Transitional epithelium (urothelium)', 'Pseudostratified ciliated columnar', 'Keratinized stratified squamous', 'Simple columnar with goblet cells'],
        correctIndex: 0,
        explanation: 'Transitional epithelium (urothelium) with dome-shaped umbrella cells lines only the urinary conducting passages and bladder.'
      },
      {
        id: 'blad_q2',
        difficulty: 'moderate',
        questionKind: 'structure_id',
        question: 'What is the diagnostic appearance of the outermost luminal cells in relaxed urinary bladder urothelium?',
        options: ['Flattened anucleate squames', 'Large pillow-like dome/umbrella cells (often binucleated) with uroplakin plaques', 'Tall ciliated brush border cells', 'Mucus goblet cells'],
        correctIndex: 1,
        explanation: 'Plump binucleated umbrella cells bulge into the lumen in a relaxed bladder and flatten out during bladder filling.'
      },
      {
        id: 'blad_q3',
        difficulty: 'difficult',
        questionKind: 'theory',
        question: 'Which receptor classes are targeted pharmacologically on the bladder detrusor smooth muscle to treat overactive bladder?',
        options: ['M₃ muscarinic antagonists (solifenacin) and β₃-adrenergic agonists (mirabegron)', 'H₂ histamine blockers', 'NKCC2 cotransporter blockers', '5-HT₃ antagonists'],
        correctIndex: 0,
        explanation: 'Antimuscarinics block M₃-mediated detrusor contraction, while β₃ agonists promote cAMP-mediated detrusor relaxation during storage.'
      }
    ]
  },

  // =========================================================================
  // 24. NEURON
  // =========================================================================
  {
    id: 'hist_neuron',
    orderIndex: 24,
    visualId: 'builtin_hist_neuron',
    subjectId: 'subj_hist_neuron',
    anatomyCatalogId: 'anat_54_nervous_tissue',
    systemId: 'nervous',
    systemLabel: 'Nervous System',
    difficulty: 'easy',
    opticalMagnificationLabel: '200× Objective Smear + Scale-Bar Nissl Section',
    studyTopicId: 'topic_nervous_system',
    studySubjectCode: 'BP104T',
    organName: 'Neuron',
    scientificName: 'Neuron multipolare (Perikaryon)',
    regionGroup: 'nervous',
    tissueName: 'Multipolar Motor Neuron — Soma (Perikaryon), Owl-Eye Nucleus, Dendrites, Axon & Nissl Bodies',
    stain: 'Smear Stain (Primary 200×) & Toluidine Blue / Cresyl Violet Nissl Stain (Secondary)',
    magnificationNote: '200× spinal cord smear highlighting classic star-shaped motor neuron with radiating processes',
    specimenScopeNote:
      'Primary CC0 200× smear demonstrates an intact multipolar spinal motor neuron with polygonal soma, central vesicular nucleus + prominent nucleolus ("owl eye"), and branching processes surrounded by glial nuclei. Secondary plate highlights basophilic Nissl bodies with a verified printed scale bar.',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/9/98/Nervous_Tissue_Spinal_Cord_Motor_Neuron_%2841850850452%29.jpg',
    fullResolutionUrl:
      'https://upload.wikimedia.org/wikipedia/commons/9/98/Nervous_Tissue_Spinal_Cord_Motor_Neuron_%2841850850452%29.jpg',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Nervous_Tissue_Spinal_Cord_Motor_Neuron_(41850850452).jpg',
    width: 3264,
    height: 1840,
    creator: 'Berkshire Community College Bioscience Image Library',
    license: 'CC0',
    licenseUrl: 'http://creativecommons.org/publicdomain/zero/1.0/deed.en',
    attribution: 'Berkshire Community College Bioscience Image Library · Wikimedia Commons (CC0)',
    verificationStatus: 'source_verified',
    tissueIdentificationGuide:
      'A multipolar motor neuron is spotted immediately by its large angular/stellate cell body (soma), broad central pale euchromatic nucleus bearing a single dark bullseye nucleolus ("owl’s-eye" nucleus), basophilic Nissl bodies (rough ER), and multiple tapering dendrites plus a single slender axon emerging from a Nissl-free axon hillock.',
    keyMicroscopicStructures: [
      'Large angular/stellate Perikaryon (cell body) with cytoplasmic Nissl bodies',
      'Large pale euchromatic nucleus with prominent single central nucleolus ("owl eye")',
      'Multiple tapering receptive Dendrites radiating from soma',
      'Single uniform-caliber Axon originating at the pale axon hillock',
      'Surrounding small dark Neuroglial nuclei (astrocytes, oligodendrocytes, microglia)'
    ],
    histologicalCharacteristics: [
      'Nissl bodies = clumps of rough endoplasmic reticulum + free polyribosomes synthesizing neurotransmitter enzymes and cytoskeletal neurofilaments.',
      'Nissl bodies extend into proximal dendrites but are completely absent from the axon hillock and axon.'
    ],
    practicalExamPoints: [
      'Spot Motor Neuron instantly: Star-shaped giant cell with huge "owl-eye" nucleus/nucleolus surrounded by tiny dot-like glial nuclei.',
      'Chromatolysis (dispersion of Nissl bodies + peripheral nucleus shift) signals axonal injury.'
    ],
    differentialFeatures: [
      {
        compareWith: 'Neuroglia / Glial Cells',
        distinguishingPoint:
          'Neurons have giant somata with pale vesicular nuclei and prominent nucleoli; glial cells appear only as tiny condensed dark nuclei in the neuropil.'
      }
    ],
    acceptedSpotAnswers: ['neuron', 'motor neuron', 'multipolar neuron', 'nerve cell', 'nervous tissue'],
    spottingCluePrompt:
      'Identify this giant star-shaped excitable cell displaying radiating dendrites, a large pale nucleus with a prominent central nucleolus, and surrounding tiny glial support nuclei.',
    structures: [
      {
        id: 'neur_nucleus',
        shortCode: '1',
        label: 'Vesicular Nucleus & Prominent Nucleolus ("Owl Eye")',
        tissueLayer: 'Neuron Soma Center',
        layerGroup: 'epithelium_parenchyma',
        xPercent: 48,
        yPercent: 48,
        regionBox: { x: 42, y: 42, width: 12, height: 12 },
        definition: 'Large spherical euchromatic nucleus housing a single intensely staining central nucleolus.',
        location: 'Center of the dark stellate perikaryon',
        diagnosticAppearance: 'Target-like central dark nucleolus inside a large rounded nuclear zone.',
        functionRole: 'Sustains exceptionally high rRNA and mRNA synthesis for lifelong neuronal protein turnover.'
      },
      {
        id: 'neur_processes',
        shortCode: '2',
        label: 'Radiating Dendrites & Axon Processes',
        tissueLayer: 'Neuronal Arbor',
        layerGroup: 'specialized',
        xPercent: 34,
        yPercent: 60,
        regionBox: { x: 24, y: 50, width: 20, height: 22 },
        definition: 'Tapering dendritic branches receiving synaptic inputs and single axon conducting action potentials.',
        location: 'Tapering extensions projecting outward from soma corners',
        diagnosticAppearance: 'Sharp angular cytoplasmic arms branching out across the neuropil.',
        functionRole: 'Integrates excitatory/inhibitory postsynaptic potentials at soma/dendrites and fires all-or-none APs along the axon.',
        pharmaceuticalRelevance: 'Voltage-gated Na⁺ channels along the axon initial segment and nodes of Ranvier are blocked by phenytoin, carbamazepine, and lidocaine.'
      },
      {
        id: 'neur_glia',
        shortCode: '3',
        label: 'Supporting Neuroglial Nuclei',
        tissueLayer: 'Neuropil Support',
        layerGroup: 'stroma_connective',
        xPercent: 68,
        yPercent: 36,
        regionBox: { x: 60, y: 26, width: 18, height: 18 },
        definition: 'Small dark basophilic nuclei of astrocytes, oligodendrocytes, and microglia interspersed in the neuropil.',
        location: 'Scattered tiny dark dots outside the giant neuron soma',
        diagnosticAppearance: 'Tiny oval/round dark dots (1/10th the diameter of the neuronal soma).',
        functionRole: 'Maintains extracellular K⁺/glutamate homeostasis, BBB astrocyte end-feet, and CNS myelination.'
      }
    ],
    secondaryViews: [
      {
        id: 'neur_nissl',
        label: 'Spinal Neurons — Nissl Bodies (Scale Bar Plate)',
        stain: 'Nissl / Basophilic Stain',
        magnificationNote: '1200×900 micrograph showing clumped cytoplasmic Nissl bodies with printed micron scale bar',
        hasPrintedScaleBar: { label: 'Scale Bar Shown in Plate' },
        imageUrl:
          'https://upload.wikimedia.org/wikipedia/commons/5/51/Nissl_bodies_in_neurons_of_the_spinal_cord.jpg',
        fullResolutionUrl:
          'https://upload.wikimedia.org/wikipedia/commons/5/51/Nissl_bodies_in_neurons_of_the_spinal_cord.jpg',
        sourceUrl:
          'https://commons.wikimedia.org/wiki/File:Nissl_bodies_in_neurons_of_the_spinal_cord.jpg',
        width: 1200,
        height: 900,
        creator: 'Tulemo',
        license: 'CC BY-SA 4.0',
        licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
        caption: 'Spinal cord motor neurons stained to accentuate dark basophilic Nissl bodies (rough ER) within the cytoplasm.',
        structures: []
      }
    ],
    spottingQuestions: [
      {
        id: 'neur_q1',
        difficulty: 'easy',
        questionKind: 'organ_spot',
        question: 'Basophilic Nissl bodies visible inside a motor neuron perikaryon correspond ultrastructurally to:',
        options: ['Clusters of rough endoplasmic reticulum and polyribosomes', 'Myelin lipid sheaths', 'Mitochondrial cristae', 'Melanin pigment granules'],
        correctIndex: 0,
        explanation: 'Nissl substance represents abundant rough ER + free ribosomes driving heavy neuronal protein synthesis.'
      },
      {
        id: 'neur_q2',
        difficulty: 'moderate',
        questionKind: 'structure_id',
        question: 'From which Nissl-free cone-shaped region of the neuronal soma does the axon arise and initiate action potentials?',
        options: ['Dendritic spine', 'Axon hillock / initial segment', 'Node of Ranvier', 'Synaptic bouton'],
        correctIndex: 1,
        explanation: 'The axon hillock lacks Nissl bodies and leads directly into the axon initial segment, packed with voltage-gated Na⁺ channels.'
      },
      {
        id: 'neur_q3',
        difficulty: 'difficult',
        questionKind: 'theory',
        question: 'Antiepileptic drugs such as phenytoin and carbamazepine stabilize hyperexcitable neurons primarily by:',
        options: ['Degrading Nissl bodies', 'Prolonging the inactivated state of voltage-gated Na⁺ channels', 'Blocking neuromuscular nicotinic receptors', 'Destroying astrocytes'],
        correctIndex: 1,
        explanation: 'Use-dependent binding to inactivated voltage-gated Na⁺ channels limits sustained high-frequency repetitive firing along axons.'
      }
    ]
  },

  // =========================================================================
  // 25. SPINAL CORD
  // =========================================================================
  {
    id: 'hist_spinal_cord',
    orderIndex: 25,
    visualId: 'builtin_hist_spinal_cord',
    subjectId: 'subj_hist_spinal_cord',
    anatomyCatalogId: 'anat_02_spinal_cord',
    systemId: 'nervous',
    systemLabel: 'Nervous System',
    difficulty: 'easy',
    opticalMagnificationLabel: 'Panoramic Cross-Section',
    studyTopicId: 'topic_nervous_system',
    studySubjectCode: 'BP104T',
    organName: 'Spinal Cord',
    scientificName: 'Medulla spinalis',
    regionGroup: 'nervous',
    tissueName: 'Spinal Cord Cross-Section — Central H-Shaped Gray Matter & Peripheral White Matter',
    stain: 'Histological Transverse Section (Primary) & Cajal Silver Stain (Secondary)',
    magnificationNote: 'Complete transverse section highlighting butterfly gray horns, central canal, and white matter funiculi',
    specimenScopeNote:
      'Authentic unlabelled cross-section of the spinal cord demonstrating the classic reversed CNS architecture: inner H/butterfly-shaped gray matter with broad ventral motor horns and slender dorsal sensory horns surrounded by outer white matter tracts. Secondary Cajal silver plate illustrates ventral horn motor neuron somata.',
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/6/64/Cross-section_through_the_spinal_cord.jpg',
    fullResolutionUrl: 'https://upload.wikimedia.org/wikipedia/commons/6/64/Cross-section_through_the_spinal_cord.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Cross-section_through_the_spinal_cord.jpg',
    width: 4205,
    height: 2977,
    creator: 'Didkov',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
    attribution: 'Didkov · Wikimedia Commons (CC BY-SA 4.0)',
    verificationStatus: 'source_verified',
    tissueIdentificationGuide:
      'The spinal cord cross-section is one of histology’s easiest landmarks: unlike the brain (where gray matter cortex sits on the OUTSIDE), the spinal cord has a central butterfly/H-shaped core of Gray Matter (dorsal sensory horns, ventral motor horns, central ependymal canal) surrounded by an outer ring of myelinated White Matter funiculi.',
    keyMicroscopicStructures: [
      'Central ependymal-lined Central Canal containing CSF',
      'Broad Ventral (Anterior) Gray Horns containing large multipolar α-motor neurons',
      'Slender Dorsal (Posterior) Gray Horns receiving somatic & pain sensory afferents',
      'Peripheral White Matter Funiculi (ascending sensory & descending motor tracts)',
      'Anterior median fissure & posterior median sulcus'
    ],
    histologicalCharacteristics: [
      'Reversed gray-white topology compared with cerebral and cerebellar cortices.',
      'Thoracic/upper lumbar cord (T1–L2) additionally shows lateral gray horns housing sympathetic preganglionic cell bodies.'
    ],
    practicalExamPoints: [
      'Spinal Cord Spotting Hallmark: Central butterfly/H-shaped gray matter + tiny central canal + outer white matter.',
      'Broad horns = Ventral (motor); Narrow horns reaching toward periphery = Dorsal (sensory).'
    ],
    differentialFeatures: [
      {
        compareWith: 'Cerebral Cortex',
        distinguishingPoint:
          'Spinal cord places gray matter INSIDE (butterfly core) and white matter OUTSIDE; cerebral cortex places gray matter OUTSIDE (6-layered cortical ribbon) and white matter INSIDE.'
      }
    ],
    acceptedSpotAnswers: ['spinal cord', 'medulla spinalis', 'spinal cord cross section'],
    spottingCluePrompt:
      'Identify this CNS transverse section featuring an inner butterfly/H-shaped core of gray matter pierced by a central canal and surrounded peripherally by myelinated white matter tracts.',
    structures: [
      {
        id: 'sc_ventral_horn',
        shortCode: '1',
        label: 'Ventral (Anterior) Gray Horn',
        tissueLayer: 'Inner Gray Matter',
        layerGroup: 'epithelium_parenchyma',
        xPercent: 40,
        yPercent: 60,
        regionBox: { x: 30, y: 50, width: 18, height: 22 },
        definition: 'Broad rounded anterior gray wing housing cell bodies of large somatic α- and γ-motor neurons.',
        location: 'Broad lower butterfly wing on left/right',
        diagnosticAppearance: 'Widely expanded inner lobe dotted with large multipolar motor somata.',
        functionRole: 'Origin of lower motor neurons exiting via ventral roots to innervate skeletal muscle.',
        pharmaceuticalRelevance: 'Baclofen (GABA-B agonist) acts at spinal cord motor/interneuron synapses to relieve spasticity.'
      },
      {
        id: 'sc_dorsal_horn',
        shortCode: '2',
        label: 'Dorsal (Posterior) Gray Horn',
        tissueLayer: 'Inner Gray Matter',
        layerGroup: 'specialized',
        xPercent: 39,
        yPercent: 34,
        regionBox: { x: 32, y: 24, width: 16, height: 20 },
        definition: 'Slender posterior gray horn containing sensory interneurons and substantia gelatinosa.',
        location: 'Narrower upper butterfly wing',
        diagnosticAppearance: 'Tapered gray horn extending toward the posterolateral surface.',
        functionRole: 'Receives primary sensory afferents (pain, temperature, touch) from dorsal root ganglia.',
        pharmaceuticalRelevance: 'Intrathecal morphine acts on dorsal horn μ-opioid receptors to inhibit Substance P pain transmission.'
      },
      {
        id: 'sc_white',
        shortCode: '3',
        label: 'Peripheral White Matter Funiculi',
        tissueLayer: 'Outer White Matter',
        layerGroup: 'stroma_connective',
        xPercent: 72,
        yPercent: 50,
        regionBox: { x: 60, y: 26, width: 22, height: 48 },
        definition: 'Outer belt of ascending (dorsal column, spinothalamic) and descending (corticospinal) myelinated axon tracts.',
        location: 'Outer peripheral ring surrounding the H-shaped gray core',
        diagnosticAppearance: 'Uniform fibrillar tract matrix lacking neuronal cell bodies.',
        functionRole: 'Conducts high-speed bidirectional signals between brain and peripheral nerves.'
      }
    ],
    secondaryViews: [
      {
        id: 'sc_cajal',
        label: 'Spinal Gray Horn (Cajal Silver Stain)',
        stain: 'Cajal Silver Impregnation',
        magnificationNote: 'High-power view of stained spinal cord neuron somata and arborizations',
        imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/a/ac/Neurons-spinal-cord-rat.jpg',
        fullResolutionUrl: 'https://upload.wikimedia.org/wikipedia/commons/a/ac/Neurons-spinal-cord-rat.jpg',
        sourceUrl: 'https://commons.wikimedia.org/wiki/File:Neurons-spinal-cord-rat.jpg',
        width: 4288,
        height: 2848,
        creator: 'Zuzanna K. Filutowska',
        license: 'CC BY-SA 3.0',
        licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0',
        caption: 'Silver-impregnated spinal cord gray matter showing dark neuronal cell bodies and branching dendritic processes.',
        structures: []
      }
    ],
    spottingQuestions: [
      {
        id: 'sc_q1',
        difficulty: 'easy',
        questionKind: 'organ_spot',
        question: 'In a transverse section of the spinal cord, how are gray matter and white matter arranged?',
        options: ['Gray matter forms an outer folded cortex around inner white matter', 'Gray matter forms a central H/butterfly core surrounded by outer white matter funiculi', 'Both are randomly mixed without tracts', 'Only white matter is present'],
        correctIndex: 1,
        explanation: 'Unlike the cerebrum and cerebellum, the spinal cord places neuronal cell bodies centrally (H-shaped gray matter) and myelinated tracts peripherally.'
      },
      {
        id: 'sc_q2',
        difficulty: 'moderate',
        questionKind: 'structure_id',
        question: 'Which epithelium lines the central canal at the gray commissure of the spinal cord?',
        options: ['Simple squamous endothelium', 'Ependymal cells (ciliated cuboidal/columnar neuroglia)', 'Transitional urothelium', 'Goblet epithelium'],
        correctIndex: 1,
        explanation: 'Ciliated cuboidal/columnar ependymal cells line the central canal and ventricular system to circulate CSF.'
      },
      {
        id: 'sc_q3',
        difficulty: 'difficult',
        questionKind: 'theory',
        question: 'Sympathetic preganglionic neuron cell bodies originate specifically in which spinal cord gray region between T1 and L2?',
        options: ['Dorsal horn', 'Intermediolateral (lateral) gray horn', 'Dorsal column white matter', 'Central canal ependyma'],
        correctIndex: 1,
        explanation: 'The lateral gray horn is present exclusively at T1–L2 (thoracolumbar sympathetic outflow) and houses sympathetic preganglionic somata.'
      }
    ]
  },

  // =========================================================================
  // 26. CEREBELLUM
  // =========================================================================
  {
    id: 'hist_cerebellum',
    orderIndex: 26,
    visualId: 'builtin_hist_cerebellum',
    subjectId: 'subj_hist_cerebellum',
    anatomyCatalogId: 'anat_01_brain',
    systemId: 'nervous',
    systemLabel: 'Nervous System',
    difficulty: 'easy',
    opticalMagnificationLabel: 'Silver Stain + Purkinje IHC',
    studyTopicId: 'topic_nervous_system',
    studySubjectCode: 'BP104T',
    organName: 'Cerebellum',
    scientificName: 'Cerebellum (Cortex cerebelli)',
    regionGroup: 'nervous',
    tissueName: 'Cerebellar Cortex — Molecular, Purkinje Cell & Granule Cell Layers (Folia)',
    stain: 'Silver Impregnation (Primary) & PCP4 Immunohistochemistry (Secondary)',
    magnificationNote: 'Silver stain showcasing fan-shaped Purkinje dendritic trees across the 3-layer cerebellar cortex',
    specimenScopeNote:
      'High-resolution silver stain micrograph revealing the classic trilaminar cerebellar cortex: outer pale molecular layer containing branching Purkinje dendrites, single-file flask-shaped Purkinje cell bodies, inner packed granule cell layer, and deep white matter arbor vitae. Secondary PCP4 IHC precisely marks Purkinje cell bodies and dendrites.',
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/8/82/Cerebellum_silver_stain.jpg',
    fullResolutionUrl: 'https://upload.wikimedia.org/wikipedia/commons/8/82/Cerebellum_silver_stain.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Cerebellum_silver_stain.jpg',
    width: 6143,
    height: 4095,
    creator: 'Lazar.zenit',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
    attribution: 'Lazar.zenit · Wikimedia Commons (CC BY-SA 4.0)',
    verificationStatus: 'source_verified',
    tissueIdentificationGuide:
      'Spot the cerebellum instantly by its leaf-like folded folia possessing a strict 3-layer gray cortex around an inner white matter core: (1) outer sparsely cellular Molecular Layer, (2) a striking single-cell row of huge flask-shaped Purkinje Neurons whose fan dendrites sweep outward, and (3) a hypercellular basophilic Granule Cell Layer.',
    keyMicroscopicStructures: [
      'Outer Molecular Layer (parallel fibers, stellate/basket cells, Purkinje dendritic fans)',
      'Middle Purkinje Cell Layer (single row of large flask-shaped GABAergic output neurons)',
      'Inner Granular Layer (densely packed tiny excitatory granule neurons)',
      'Central White Matter core (arbor vitae)'
    ],
    histologicalCharacteristics: [
      'Purkinje cells are the SOLE output neurons of the cerebellar cortex (inhibitory GABAergic projections to deep cerebellar nuclei).',
      'Granule cells are the most numerous neurons in the entire human brain and the only excitatory (glutamatergic) cortical cerebellar neurons.'
    ],
    practicalExamPoints: [
      'Cerebellum Spotting Rule: Leafy folia + 3 layers (Molecular → Single-row Purkinje flasks → Densely stippled Granular layer) + White core.',
      'Unlike the 6-layered cerebral cortex, cerebellum has strictly 3 cortical layers.'
    ],
    differentialFeatures: [
      {
        compareWith: 'Cerebral Cortex',
        distinguishingPoint:
          'Cerebellum has leaf-like folia with 3 crisp layers (including a single monolayer of giant Purkinje cells and densely packed granular layer); cerebral cortex has 6 poorly demarcated layers with pyramidal neurons.'
      }
    ],
    acceptedSpotAnswers: ['cerebellum', 'cerebellar cortex', 'cerebellar folia', 'purkinje'],
    spottingCluePrompt:
      'Identify this CNS brain region organized into folded folia with a 3-layer cortex featuring a single row of large flask-shaped Purkinje neurons between an outer molecular layer and a dense granular layer.',
    structures: [
      {
        id: 'cbl_purkinje',
        shortCode: '1',
        label: 'Purkinje Cell Layer (Flask Somata & Arbor)',
        tissueLayer: 'Middle Cortical Layer',
        layerGroup: 'specialized',
        xPercent: 50,
        yPercent: 56,
        regionBox: { x: 25, y: 46, width: 50, height: 18 },
        definition: 'Monolayer of large pear/flask-shaped GABAergic neurons sending planar branching dendrites into the molecular layer.',
        location: 'Boundary row between molecular and granular zones',
        diagnosticAppearance: 'Single aligned row of large cell bodies with sweeping fan-like dendritic trees.',
        functionRole: 'Provides the sole inhibitory (GABA) output coordinating balance, posture, and smooth motor timing.',
        pharmaceuticalRelevance: 'Ethanol, phenytoin toxicity, and benzodiazepines impair cerebellar Purkinje signaling, producing ataxia and nystagmus.'
      },
      {
        id: 'cbl_molecular',
        shortCode: '2',
        label: 'Molecular Layer (Dendritic Synaptic Zone)',
        tissueLayer: 'Outer Gray Layer',
        layerGroup: 'epithelium_parenchyma',
        xPercent: 52,
        yPercent: 30,
        regionBox: { x: 20, y: 14, width: 62, height: 28 },
        definition: 'Outer fibrillar neuropil housing Purkinje dendrites, parallel granule-cell axons, and inhibitory basket/stellate cells.',
        location: 'Outer lightly cellular synaptic zone',
        diagnosticAppearance: 'Pale fibrous zone traversed by vertical branching dendrites and sparse interneurons.',
        functionRole: 'Site of hundreds of thousands of parallel-fiber and climbing-fiber synapses per Purkinje cell.'
      },
      {
        id: 'cbl_granular',
        shortCode: '3',
        label: 'Granule Cell Layer',
        tissueLayer: 'Inner Gray Layer',
        layerGroup: 'stroma_connective',
        xPercent: 48,
        yPercent: 80,
        regionBox: { x: 18, y: 68, width: 64, height: 24 },
        definition: 'Densely cellular inner zone packed with millions of tiny excitatory granule neurons and cerebellar glomeruli.',
        location: 'Lower hypercellular band adjacent to white matter',
        diagnosticAppearance: 'Dense stippled carpet of tiny round dark nuclei.',
        functionRole: 'Relays mossy-fiber sensory/motor inputs upward as parallel fibers to Purkinje dendrites.'
      }
    ],
    secondaryViews: [
      {
        id: 'cbl_pcp4_ihc',
        label: 'Purkinje Cells (PCP4 Immunohistochemistry)',
        stain: 'PCP4 IHC + Hematoxylin',
        magnificationNote: 'Immunohistochemical highlight of Purkinje cell somata, dendrites, and 3 cerebellar layers',
        imageUrl:
          'https://upload.wikimedia.org/wikipedia/commons/8/8b/PCP4_immunohistochemistry_in_human_cerebellum.jpg',
        fullResolutionUrl:
          'https://upload.wikimedia.org/wikipedia/commons/8/8b/PCP4_immunohistochemistry_in_human_cerebellum.jpg',
        sourceUrl:
          'https://commons.wikimedia.org/wiki/File:PCP4_immunohistochemistry_in_human_cerebellum.jpg',
        width: 1772,
        height: 4252,
        creator: 'Herizora',
        license: 'CC BY-SA 3.0',
        licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0',
        caption: 'Human cerebellum immunostained (brown) to clearly delineate Purkinje neurons between molecular and granular layers.',
        structures: []
      }
    ],
    spottingQuestions: [
      {
        id: 'cbl_q1',
        difficulty: 'easy',
        questionKind: 'organ_spot',
        question: 'Which large flask-shaped neurons arranged in a single monolayer form the sole cortical output of the cerebellum?',
        options: ['Pyramidal Betz cells', 'Purkinje cells', 'Alpha motor neurons', 'Oligodendrocytes'],
        correctIndex: 1,
        explanation: 'Purkinje neurons sit in a single row between molecular and granular layers and send inhibitory GABAergic axons to deep cerebellar nuclei.'
      },
      {
        id: 'cbl_q2',
        difficulty: 'moderate',
        questionKind: 'comparison',
        question: 'How many histological gray-matter layers compose the cerebellar cortex versus the cerebral neocortex?',
        options: ['Cerebellum has 3 layers; cerebral neocortex has 6 layers', 'Cerebellum has 6 layers; cerebrum has 3 layers', 'Both have 2 layers', 'Both have 4 layers'],
        correctIndex: 0,
        explanation: 'Cerebellar cortex has 3 sharply distinct layers (molecular, Purkinje, granular), whereas cerebral neocortex has 6 overlapping layers.'
      },
      {
        id: 'cbl_q3',
        difficulty: 'difficult',
        questionKind: 'theory',
        question: 'What neurotransmitter do cerebellar Purkinje neurons release onto deep cerebellar nuclei, and what clinical sign follows cerebellar toxicity (e.g., chronic phenytoin/ethanol)?',
        options: ['Acetylcholine; myasthenia', 'GABA; ipsilateral ataxia and intention tremor', 'Dopamine; rigidity', 'Serotonin; hypertension'],
        correctIndex: 1,
        explanation: 'Purkinje neurons are inhibitory (GABAergic); loss or pharmacological depression causes motor incoordination (ataxia) and dysmetria.'
      }
    ]
  },

  // =========================================================================
  // 27. CEREBRAL CORTEX
  // =========================================================================
  {
    id: 'hist_cerebral_cortex',
    orderIndex: 27,
    visualId: 'builtin_hist_cerebral_cortex',
    subjectId: 'subj_hist_cerebral_cortex',
    anatomyCatalogId: 'anat_01_brain',
    systemId: 'nervous',
    systemLabel: 'Nervous System',
    difficulty: 'moderate',
    opticalMagnificationLabel: 'Low-Power LFB/H&E Cortical Ribbon',
    studyTopicId: 'topic_nervous_system',
    studySubjectCode: 'BP104T',
    organName: 'Cerebral Cortex',
    scientificName: 'Cortex cerebri (Neocortex)',
    regionGroup: 'nervous',
    tissueName: 'Cerebral Cortex — Meninges, 6-Layer Neocortical Gray Ribbon & Subcortical White Matter',
    stain: 'Luxol Fast Blue + H&E (LFB/H&E)',
    magnificationNote: 'Low-power cortical fold illustrating outer pia/arachnoid, pink 6-layered gray cortex, and blue-stained subcortical white matter',
    specimenScopeNote:
      'Authentic LFB/H&E plate by Nephron of human cerebral visual cortex showing pia-arachnoid blood vessels at the surface, the broad pink 6-layered gray matter ribbon lacking Purkinje monolayers, and deep Luxol-Fast-Blue myelinated subcortical white matter.',
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/4/47/Visual_cortex_-_low_mag.jpg',
    fullResolutionUrl: 'https://upload.wikimedia.org/wikipedia/commons/4/47/Visual_cortex_-_low_mag.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Visual_cortex_-_low_mag.jpg',
    width: 2848,
    height: 4272,
    creator: 'Nephron',
    license: 'CC BY-SA 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0',
    attribution: 'Nephron · Wikimedia Commons (CC BY-SA 3.0)',
    verificationStatus: 'source_verified',
    tissueIdentificationGuide:
      'The cerebral cortex forms an outer gyral gray matter ribbon beneath thin pia mater and subarachnoid vessels, transitioning inward to myelinated white matter (stained sky-blue with Luxol Fast Blue). Unlike the cerebellum, the cerebral cortex has 6 gradually blending layers dominated by triangular Pyramidal neurons and lacks Purkinje rows or dense dark granular bands.',
    keyMicroscopicStructures: [
      'Pia mater & subarachnoid blood vessels along the cortical gyral surface',
      'Outer Molecular Layer (Layer I) beneath the pia',
      'Pyramidal & Granular Neocortical Layers (Layers II–VI)',
      'Luxol Fast Blue–positive Subcortical White Matter tracts'
    ],
    histologicalCharacteristics: [
      'Six neocortical layers (from outside in): I Molecular, II External Granular, III External Pyramidal, IV Internal Granular, V Internal Pyramidal (giant Betz cells in motor cortex), VI Multiform.',
      'Layer IV is thickest in primary sensory cortices (e.g., striate visual cortex); Layer V is thickest in primary motor cortex.'
    ],
    practicalExamPoints: [
      'Cerebral Cortex vs Cerebellum: Smooth broad gyri with 6 gradual layers & pyramidal neurons vs leafy folia with 3 sharp layers & Purkinje row.',
      'Luxol Fast Blue (LFB) specifically stains CNS myelin phospholipids turquoise/blue, sharply delineating subcortical white matter.'
    ],
    differentialFeatures: [
      {
        compareWith: 'Cerebellum',
        distinguishingPoint:
          'Cerebral cortex has a wide 6-layer gray ribbon with pyramidal cells and NO Purkinje monolayer or hyperdense blue granule band; cerebellum has thin 3-layer folia.'
      },
      {
        compareWith: 'Spinal Cord',
        distinguishingPoint:
          'Cerebral cortex puts gray matter OUTSIDE and white matter INSIDE; spinal cord puts gray matter INSIDE (H-shape).'
      }
    ],
    acceptedSpotAnswers: ['cerebral cortex', 'cerebrum', 'neocortex', 'brain cortex', 'visual cortex'],
    spottingCluePrompt:
      'Identify this outer folded CNS cortex stained with LFB/H&E showing pia-arachnoid surface vessels, a thick 6-layered pink gray-matter ribbon without Purkinje rows, and blue-stained subcortical myelinated white matter.',
    structures: [
      {
        id: 'ctx_pia',
        shortCode: '1',
        label: 'Pia Mater & Subarachnoid Vessels',
        tissueLayer: 'Meningeal Boundary',
        layerGroup: 'vascular_muscular',
        xPercent: 28,
        yPercent: 18,
        regionBox: { x: 16, y: 10, width: 26, height: 18 },
        definition: 'Delicate vascularized leptomeningeal envelope hugging cortical gyri and sulci.',
        location: 'Outer curved gyral border',
        diagnosticAppearance: 'Thin collagenous membrane carrying penetrating cortical arterioles.',
        functionRole: 'Supplies oxygenated blood into the cortex via perivascular Virchow-Robin spaces.'
      },
      {
        id: 'ctx_gray',
        shortCode: '2',
        label: '6-Layered Neocortical Gray Ribbon',
        tissueLayer: 'Gray Matter Cortex (Layers I–VI)',
        layerGroup: 'epithelium_parenchyma',
        xPercent: 45,
        yPercent: 48,
        regionBox: { x: 24, y: 30, width: 42, height: 34 },
        definition: 'Thick 2–4 mm cortical zone of pyramidal neurons, stellate interneurons, astrocytes, and synaptic neuropil.',
        location: 'Broad pink outer cortical band',
        diagnosticAppearance: 'Uniform eosinophilic neuropil speckled with layered neuronal & glial nuclei without sharp 3-layer cerebellar contrast.',
        functionRole: 'Mediates sensory perception, conscious motor planning, language, and memory.',
        pharmaceuticalRelevance: 'Primary target of GABA-A modulators (diazepam), antipsychotics, antidepressants, and general anesthetics.'
      },
      {
        id: 'ctx_white',
        shortCode: '3',
        label: 'Subcortical White Matter (LFB+ Myelin)',
        tissueLayer: 'Subcortical White Matter',
        layerGroup: 'stroma_connective',
        xPercent: 60,
        yPercent: 80,
        regionBox: { x: 32, y: 66, width: 52, height: 24 },
        definition: 'Dense myelinated projection, commissural, and association axon tracts stained blue by Luxol Fast Blue.',
        location: 'Deep sky-blue/teal core beneath Layer VI',
        diagnosticAppearance: 'Cyan-blue myelinated fiber tracts dotted with oligodendrocyte rows.',
        functionRole: 'Connects cortical areas with contralateral hemisphere, thalamus, brainstem, and spinal cord.'
      }
    ],
    spottingQuestions: [
      {
        id: 'ctx_q1',
        difficulty: 'easy',
        questionKind: 'organ_spot',
        question: 'In a Luxol Fast Blue (LFB) + H&E slide of the cerebrum, which structure stains distinctly bright blue?',
        options: ['Subarachnoid blood cells', 'Myelin sheaths of subcortical white matter tracts', 'Pyramidal neuron nucleoli', 'Capillary endothelium'],
        correctIndex: 1,
        explanation: 'Luxol Fast Blue selectively binds phospholipids in myelin sheaths, staining myelinated white matter tracts blue while leaving neuronal gray matter pink.'
      },
      {
        id: 'ctx_q2',
        difficulty: 'moderate',
        questionKind: 'structure_id',
        question: 'Giant pyramidal motor neurons (Betz cells) giving rise to corticospinal axons reside in which layer of the cerebral neocortex?',
        options: ['Layer I (Molecular)', 'Layer V (Internal Pyramidal)', 'Subcortical white matter', 'Pia mater'],
        correctIndex: 1,
        explanation: 'Layer V (Internal Pyramidal layer) houses large pyramidal neurons—including giant Betz cells in the primary motor cortex.'
      },
      {
        id: 'ctx_q3',
        difficulty: 'difficult',
        questionKind: 'comparison',
        question: 'Which microscopic clue immediately distinguishes cerebral cortex from cerebellar cortex?',
        options: ['Absence of the single Purkinje cell row and dense granular layer; gradual 6-layer transition', 'Presence of goblet cells', 'Presence of bone osteons', 'Complete absence of gray matter'],
        correctIndex: 0,
        explanation: 'Cerebellum shows abrupt 3-layer folia with a dramatic monolayer of Purkinje cells and a dense dark granular band; cerebrum shows 6 gradually blending layers.'
      }
    ]
  },

  // =========================================================================
  // 28. PERIPHERAL NERVE
  // =========================================================================
  {
    id: 'hist_peripheral_nerve',
    orderIndex: 28,
    visualId: 'builtin_hist_peripheral_nerve',
    subjectId: 'subj_hist_peripheral_nerve',
    anatomyCatalogId: 'anat_54_nervous_tissue',
    systemId: 'nervous',
    systemLabel: 'Nervous System',
    difficulty: 'easy',
    opticalMagnificationLabel: 'Medium-Power Fascicle Section',
    studyTopicId: 'topic_nervous_system',
    studySubjectCode: 'BP104T',
    organName: 'Peripheral Nerve',
    scientificName: 'Nervus periphericus',
    regionGroup: 'nervous',
    tissueName: 'Peripheral Nerve — Epineurium, Perineurium, Schwann Myelinated Axons & Endoneurium',
    stain: 'H&E',
    magnificationNote: 'Section capturing both transverse and longitudinal peripheral nerve fascicles',
    specimenScopeNote:
      'Verified H&E micrograph illustrating peripheral nerve fascicles wrapped in concentric perineurium and loose epineurium—showing characteristic wavy longitudinal axons alongside cross-cut "bulls-eye" myelinated fibers.',
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/9/9e/Peripheral_nerve%2C_cross_section.jpg',
    fullResolutionUrl: 'https://upload.wikimedia.org/wikipedia/commons/9/9e/Peripheral_nerve%2C_cross_section.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Peripheral_nerve,_cross_section.jpg',
    width: 709,
    height: 532,
    creator: 'Wikimedia Commons Contributor',
    license: 'CC BY-SA 3.0',
    licenseUrl: 'http://creativecommons.org/licenses/by-sa/3.0/',
    attribution: 'Wikimedia Commons · CC BY-SA 3.0',
    verificationStatus: 'source_verified',
    tissueIdentificationGuide:
      'Peripheral nerves are organized into discrete fascicles encased by three connective tissue sheaths: outer fibrous Epineurium, cellular Perineurium wrapping each fascicle, and delicate Endoneurium around individual axons. In cross-section, each myelinated fiber looks like a tiny bullseye (pink central axon dot inside a clear washed-out myelin ring); in longitudinal view, fibers form wavy sinusoidal ribbons.',
    keyMicroscopicStructures: [
      'Epineurium (outer dense irregular connective tissue & adipose + vasa nervorum)',
      'Perineurium (concentric epithelioid myofibroblast sleeve forming the blood–nerve barrier)',
      'Endoneurium & Individual Myelinated Axons ("pin-dot" axon inside clear myelin halo)',
      'Schwann cell nuclei (crescentic nuclei hugging individual axons; myelinates 1 axon internode)'
    ],
    histologicalCharacteristics: [
      'Routine H&E dissolves myelin lipids during alcohol processing, leaving empty white "halo" rings around central pink axons.',
      'Unlike CNS axons (myelinated by oligodendrocytes without connective sheaths), PNS axons are myelinated by Schwann cells and supported by collagenous endoneurium/perineurium.'
    ],
    practicalExamPoints: [
      'Peripheral Nerve Spotting Clue: Discrete fascicles wrapped by perineurium containing clear lipid-extracted myelin rings around central dot axons (or wavy longitudinal ribbons).',
      'Each Schwann cell myelinates ONLY ONE internode of a single peripheral axon (unlike CNS oligodendrocytes, which myelinate multiple axons).'
    ],
    differentialFeatures: [
      {
        compareWith: 'Smooth Muscle / Dense Tendon',
        distinguishingPoint:
          'Smooth muscle & tendon show solid eosinophilic fibers/bundles without white myelin halos; peripheral nerve fascicles show foamy vacuolated clear myelin rings around central dots and wavy zig-zag shrinkage.'
      }
    ],
    acceptedSpotAnswers: ['peripheral nerve', 'nerve', 'nerve trunk', 'nerve fascicle', 'myelinated nerve'],
    spottingCluePrompt:
      'Identify this bundle of nerve fascicles wrapped in concentric perineurium where lipid extraction leaves clear white myelin rings surrounding pin-dot central axons and wavy longitudinal fibers.',
    structures: [
      {
        id: 'pn_perineurium',
        shortCode: '1',
        label: 'Perineurium (Fascicular Sleeve)',
        tissueLayer: 'Blood–Nerve Barrier',
        layerGroup: 'stroma_connective',
        xPercent: 45,
        yPercent: 30,
        regionBox: { x: 26, y: 18, width: 38, height: 24 },
        definition: 'Concentric tight-junctioned fibroblast layers enclosing an individual nerve fascicle.',
        location: 'Thin dark pink ring sharply outlining each round fascicle',
        diagnosticAppearance: 'Crisp layered capsule separating internal axons from outer loose epineurium.',
        functionRole: 'Establishes a selective blood–nerve diffusion barrier around peripheral axons.',
        pharmaceuticalRelevance: 'Local anesthetics (lidocaine, bupivacaine) must diffuse across the perineurial sheath in unionized lipophilic base form before blocking axonal Na⁺ channels.'
      },
      {
        id: 'pn_myelin_axon',
        shortCode: '2',
        label: 'Cross-Cut Myelinated Axons & Schwann Nuclei',
        tissueLayer: 'Endoneurial Fascicle Core',
        layerGroup: 'specialized',
        xPercent: 48,
        yPercent: 54,
        regionBox: { x: 30, y: 38, width: 34, height: 28 },
        definition: 'Individual axons encircled by Schwann cell myelin sheaths (visible as clear lipid-extracted halos around central pink dots).',
        location: 'Foamy honeycomb interior of the round central fascicle',
        diagnosticAppearance: 'Numerous tiny pink dots centered inside empty white circular rings.',
        functionRole: 'Enables rapid saltatory action-potential conduction across nodes of Ranvier.'
      },
      {
        id: 'pn_epineurium',
        shortCode: '3',
        label: 'Outer Epineurium & Longitudinal Fascicle',
        tissueLayer: 'Outer Nerve Sheath',
        layerGroup: 'stroma_connective',
        xPercent: 72,
        yPercent: 68,
        regionBox: { x: 58, y: 54, width: 28, height: 28 },
        definition: 'Loose collagenous sheath binding multiple fascicles together alongside nutrient vasa nervorum.',
        location: 'Lower-right connective tissue and oblique nerve bundle',
        diagnosticAppearance: 'Pink collagen bands and wavy oblique axons.',
        functionRole: 'Cushions peripheral nerves against mechanical stretch and compression.'
      }
    ],
    spottingQuestions: [
      {
        id: 'pn_q1',
        difficulty: 'easy',
        questionKind: 'organ_spot',
        question: 'Which glial cell forms myelin around peripheral nerve axons (one cell per internode)?',
        options: ['Oligodendrocyte', 'Schwann cell', 'Astrocyte', 'Microglia'],
        correctIndex: 1,
        explanation: 'Schwann cells myelinate individual internodes of peripheral axons and support axonal regeneration, whereas oligodendrocytes myelinate CNS tracts.'
      },
      {
        id: 'pn_q2',
        difficulty: 'moderate',
        questionKind: 'structure_id',
        question: 'Why do myelinated axons in cross-sectioned H&E peripheral nerve slides show empty white halos around central pink dots?',
        options: ['Histological alcohol/xylene processing dissolves lipid-rich myelin, leaving an artifact space around the protein axon', 'Axons are filled with air', 'Perineurium shrinks into white vacuoles', 'Capillaries surround each axon'],
        correctIndex: 0,
        explanation: 'Solvent dehydration during paraffin H&E preparation extracts myelin lipids, leaving clear unstained rings encircling central eosinophilic axons.'
      },
      {
        id: 'pn_q3',
        difficulty: 'difficult',
        questionKind: 'theory',
        question: 'Why do local anesthetics injected into inflamed acidic tissue show delayed onset across a peripheral nerve trunk?',
        options: ['Acidic pH ionizes the weak-base anesthetic into its charged form, hindering diffusion across the perineurium and axonal membrane', 'Acids destroy Schwann cell nuclei immediately', 'Anesthetics precipitate inside myelin', 'Perineurium blocks uncharged molecules'],
        correctIndex: 0,
        explanation: 'Only the unionized lipophilic base penetrates the perineurial sheath and neuronal axolemma to reach the intracellular Na⁺ channel pore.'
      }
    ]
  }
];
