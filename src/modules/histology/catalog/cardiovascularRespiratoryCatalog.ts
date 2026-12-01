import { DigestiveHistologySpecimen } from '../types';

export const CARDIOVASCULAR_RESPIRATORY_SPECIMENS: DigestiveHistologySpecimen[] = [
  // =========================================================================
  // 10. ARTERY (ELASTIC & MUSCULAR)
  // =========================================================================
  {
    id: 'hist_artery',
    orderIndex: 10,
    visualId: 'builtin_hist_artery',
    subjectId: 'subj_hist_artery',
    anatomyCatalogId: 'anat_03_heart',
    systemId: 'cardiovascular',
    systemLabel: 'Cardiovascular System',
    difficulty: 'easy',
    opticalMagnificationLabel: 'Low–Medium Power Wall Section',
    studyTopicId: 'topic_cardiovascular_system',
    studySubjectCode: 'BP104T',
    organName: 'Artery (Elastic & Muscular)',
    scientificName: 'Arteria elastica (Aorta) et Arteria muscularis',
    regionGroup: 'cardiovascular',
    tissueName: 'Elastic Artery (Aorta) & Muscular Artery (Verhoeff-van Gieson Elastic Stain)',
    stain: 'H&E (Primary Aorta) & Elastic Stain (Secondary Muscular Pulmonary Artery)',
    magnificationNote: 'Wall cross-section showing tunica intima, thick elastic media, and adventitia',
    specimenScopeNote:
      'Primary micrograph shows the human aorta (elastic artery) with concentric wavy elastic lamellae across a thick tunica media. Secondary plate uses elastic stain on a muscular artery to accentuate the corrugated internal and external elastic laminae.',
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/3/33/Aorta_histo.jpg',
    fullResolutionUrl: 'https://upload.wikimedia.org/wikipedia/commons/3/33/Aorta_histo.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Aorta_histo.jpg',
    width: 725,
    height: 544,
    creator: 'Wikimedia Commons Contributor',
    license: 'CC BY-SA 3.0',
    licenseUrl: 'http://creativecommons.org/licenses/by-sa/3.0/',
    attribution: 'Wikimedia Commons · CC BY-SA 3.0',
    verificationStatus: 'source_verified',
    tissueIdentificationGuide:
      'Arteries exhibit thick, rigid, round-to-oval walls dominated by the tunica media relative to lumen diameter. Elastic arteries (aorta, carotid) show 40–70 concentric wavy elastic lamellae in the media; muscular arteries show thick circular smooth muscle bordered by a prominent corrugated internal elastic lamina (IEL).',
    keyMicroscopicStructures: [
      'Tunica intima lined by continuous vascular endothelium on subendothelial connective tissue',
      'Tunica media packed with concentric fenestrated elastic lamellae (elastic artery) or smooth muscle',
      'Internal elastic lamina (sharply folded in muscular arteries on elastic stain)',
      'Tunica adventitia containing vasa vasorum and nervi vasorum'
    ],
    histologicalCharacteristics: [
      'Tunica media is significantly thicker than tunica adventitia, maintaining high-pressure arterial patency.',
      'Elastic arteries recoil during diastole (Windkessel effect) to maintain diastolic pressure and coronary perfusion.',
      'Muscular distributing arteries regulate regional blood flow via α₁-adrenergic smooth muscle tone.'
    ],
    practicalExamPoints: [
      'Thick tunica media > tunica adventitia with patent lumen differentiates arteries from collapsed large veins.',
      'Aorta/elastic arteries feature abundant wavy eosinophilic/black elastic lamellae across the media rather than pure smooth muscle.',
      'Muscular arteries show a distinct scalloped internal elastic lamina and compact circular smooth muscle.'
    ],
    differentialFeatures: [
      {
        compareWith: 'Vein',
        distinguishingPoint:
          'Arteries have a thicker tunica media, distinct internal elastic lamina, and round non-collapsed lumen; large veins have a thin media and thick muscular adventitia.'
      }
    ],
    acceptedSpotAnswers: ['artery', 'elastic artery', 'aorta', 'muscular artery', 'arterial wall'],
    spottingCluePrompt:
      'Identify this high-pressure blood vessel exhibiting a thick tunica media filled with concentric wavy elastic lamellae beneath a thin tunica intima.',
    structures: [
      {
        id: 'art_intima',
        shortCode: '1',
        label: 'Tunica Intima & Endothelium',
        tissueLayer: 'Tunica Intima',
        layerGroup: 'epithelium_parenchyma',
        xPercent: 18,
        yPercent: 25,
        regionBox: { x: 8, y: 12, width: 22, height: 24 },
        definition: 'Innermost simple squamous endothelial lining releasing nitric oxide (NO) and prostacyclin (PGI₂).',
        location: 'Upper-left luminal border',
        diagnosticAppearance: 'Flattened basophilic endothelial nuclei facing the clear vascular lumen.',
        functionRole: 'Provides an antithrombotic surface and regulates vascular smooth muscle relaxation.',
        pharmaceuticalRelevance: 'Primary site of atherosclerotic plaque initiation; endothelial eNOS generates NO targeted by organic nitrates.'
      },
      {
        id: 'art_media',
        shortCode: '2',
        label: 'Tunica Media (Concentric Elastic Lamellae)',
        tissueLayer: 'Tunica Media',
        layerGroup: 'vascular_muscular',
        xPercent: 48,
        yPercent: 52,
        regionBox: { x: 28, y: 24, width: 42, height: 56 },
        definition: 'Thick middle wall composed of alternating fenestrated elastic sheets and vascular smooth muscle cells.',
        location: 'Central diagonal band spanning the bulk of the wall thickness',
        diagnosticAppearance: 'Wavy parallel refractile elastic fibers interleaved with spindle smooth muscle nuclei.',
        functionRole: 'Absorbs systolic surge and recoils during diastole to sustain continuous arterial flow.',
        pharmaceuticalRelevance: 'Vascular smooth muscle L-type Ca²⁺ channels and AT₁ receptors are targeted by amlodipine and losartan.'
      },
      {
        id: 'art_adventitia',
        shortCode: '3',
        label: 'Tunica Adventitia & Vasa Vasorum',
        tissueLayer: 'Tunica Adventitia',
        layerGroup: 'stroma_connective',
        xPercent: 82,
        yPercent: 72,
        regionBox: { x: 70, y: 45, width: 24, height: 42 },
        definition: 'Outer collagenous fibroelastic coat housing nutrient vasa vasorum and sympathetic vasomotor nerves.',
        location: 'Lower-right outer rim',
        diagnosticAppearance: 'Paler loosely woven collagen bundles with small nutrient microvessels.',
        functionRole: 'Anchors the artery to surrounding tissue and nourishes outer medial layers.',
        pharmaceuticalRelevance: 'Tearing of vasa vasorum or medial degeneration predisposes to aortic dissection in severe hypertension.'
      }
    ],
    secondaryViews: [
      {
        id: 'art_muscular_elastic',
        label: 'Muscular Artery (Elastic Stain)',
        stain: 'Verhoeff-van Gieson Elastic Stain',
        magnificationNote: 'Medium-power muscular pulmonary artery highlighting black elastic laminae',
        imageUrl:
          'https://upload.wikimedia.org/wikipedia/commons/e/e1/Normal_lung%3B_Artery_-_Elastic_Stain_%283626657933%29.jpg',
        fullResolutionUrl:
          'https://upload.wikimedia.org/wikipedia/commons/e/e1/Normal_lung%3B_Artery_-_Elastic_Stain_%283626657933%29.jpg',
        sourceUrl:
          'https://commons.wikimedia.org/wiki/File:Normal_lung;_Artery_-_Elastic_Stain_(3626657933).jpg',
        width: 1280,
        height: 960,
        creator: 'Yale Rosen from USA',
        license: 'CC BY-SA 2.0',
        licenseUrl: 'https://creativecommons.org/licenses/by-sa/2.0',
        caption: 'Muscular artery stained for elastin showing crisp black internal and external elastic laminae.',
        structures: [
          {
            id: 'art_iel',
            shortCode: '1',
            label: 'Internal Elastic Lamina (IEL)',
            tissueLayer: 'Intima–Media Junction',
            layerGroup: 'specialized',
            xPercent: 52,
            yPercent: 39,
            definition: 'Wavy dark black band separating tunica intima from the muscular media.',
            location: 'Inner corrugated border of the vessel ring',
            diagnosticAppearance: 'Intensely stained black scalloped elastin ribbon.',
            functionRole: 'Distributes circumferential wall tension and permits nutrient diffusion via fenestrations.'
          },
          {
            id: 'art_musc_media',
            shortCode: '2',
            label: 'Circular Smooth Muscle Tunica Media',
            tissueLayer: 'Tunica Media',
            layerGroup: 'vascular_muscular',
            xPercent: 55,
            yPercent: 60,
            definition: 'Concentric layers of contractile smooth muscle cells regulating luminal caliber.',
            location: 'Wall band between internal and external elastic laminae',
            diagnosticAppearance: 'Uniform circular smooth muscle ring bounded by two dark elastin lines.',
            functionRole: 'Modulates peripheral vascular resistance and blood pressure.'
          }
        ]
      }
    ],
    spottingQuestions: [
      {
        id: 'art_q1',
        difficulty: 'easy',
        questionKind: 'organ_spot',
        question: 'Which layer forms the thickest component of an elastic or muscular artery wall?',
        options: ['Tunica intima', 'Tunica media', 'Tunica adventitia', 'Subendothelial mesothelium'],
        correctIndex: 1,
        explanation: 'In arteries, the tunica media is the dominant layer (packed with elastic lamellae in elastic arteries and smooth muscle in muscular arteries).'
      },
      {
        id: 'art_q2',
        difficulty: 'moderate',
        questionKind: 'comparison',
        question: 'Which special stain best highlights the corrugated internal elastic lamina in a muscular artery?',
        options: ['PAS stain', 'Verhoeff / elastic stain', 'Nissl cresyl violet', 'Masson aniline blue only'],
        correctIndex: 1,
        explanation: 'Elastic stains (Verhoeff-van Gieson or Weigert) stain elastin fibers black/dark purple, sharply outlining internal and external elastic laminae.'
      },
      {
        id: 'art_q3',
        difficulty: 'difficult',
        questionKind: 'theory',
        question: 'Dihydropyridine calcium channel blockers (e.g., amlodipine) lower systemic blood pressure mainly by relaxing smooth muscle in which vascular layer?',
        options: ['Tunica adventitia', 'Tunica intima', 'Tunica media of muscular/resistance arteries', 'Vasa vasorum venules'],
        correctIndex: 2,
        explanation: 'Blocking L-type Ca²⁺ influx in tunica media smooth muscle of muscular arteries and arterioles decreases total peripheral resistance.'
      }
    ]
  },

  // =========================================================================
  // 11. VEIN
  // =========================================================================
  {
    id: 'hist_vein',
    orderIndex: 11,
    visualId: 'builtin_hist_vein',
    subjectId: 'subj_hist_vein',
    anatomyCatalogId: 'anat_03_heart',
    systemId: 'cardiovascular',
    systemLabel: 'Cardiovascular System',
    difficulty: 'easy',
    opticalMagnificationLabel: 'Low-Power Wall Cross-Section',
    studyTopicId: 'topic_cardiovascular_system',
    studySubjectCode: 'BP104T',
    organName: 'Vein',
    scientificName: 'Vena (Vena cava inferior)',
    regionGroup: 'cardiovascular',
    tissueName: 'Large Vein Wall — Inferior Vena Cava (Longitudinal Adventitial Muscle)',
    stain: 'H&E',
    magnificationNote: 'Transverse wall section showing thin tunica media and thick muscular adventitia',
    specimenScopeNote:
      'Authentic H&E section of the inferior vena cava demonstrating the characteristic venous predominance of a thick tunica adventitia containing longitudinal bundles of smooth muscle.',
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/5/5d/Large_vein-Inferior_vena_cava.jpg',
    fullResolutionUrl: 'https://upload.wikimedia.org/wikipedia/commons/5/5d/Large_vein-Inferior_vena_cava.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Large_vein-Inferior_vena_cava.jpg',
    width: 1024,
    height: 768,
    creator: 'Netha Hussain',
    license: 'CC BY-SA 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0',
    attribution: 'Netha Hussain · Wikimedia Commons (CC BY-SA 3.0)',
    verificationStatus: 'source_verified',
    tissueIdentificationGuide:
      'Veins are low-pressure capacitance vessels with wide or irregular/collapsed lumens and walls thinner than companion arteries. In large veins (IVC, portal vein), the tunica adventitia is far thicker than the thin circular tunica media and uniquely houses longitudinal smooth muscle bundles.',
    keyMicroscopicStructures: [
      'Thin tunica intima resting directly on scant subendothelial connective tissue (no sharp IEL)',
      'Relatively thin circular smooth muscle tunica media',
      'Very thick tunica adventitia containing longitudinal smooth muscle fascicles & collagen',
      'Abundant adventitial vasa vasorum (venous blood is oxygen-poor)'
    ],
    histologicalCharacteristics: [
      'Tunica adventitia is the thickest wall layer (reverse of arteries where media dominates).',
      'Medium veins possess paired semilunar intimal valves preventing retrograde venous pooling.',
      'Longitudinal smooth muscle bundles in large vein adventitia assist venous return against gravity.'
    ],
    practicalExamPoints: [
      'Spot large veins immediately by: thin circular media + very thick tunica adventitia with cross-cut longitudinal smooth muscle bundles.',
      'Unlike arteries, veins lack a prominent corrugated internal elastic lamina.'
    ],
    differentialFeatures: [
      {
        compareWith: 'Artery (Elastic & Muscular)',
        distinguishingPoint:
          'Vein wall is dominated by tunica adventitia (often with longitudinal muscle) and has a thin media; artery wall is dominated by thick circular/elastic tunica media.'
      }
    ],
    acceptedSpotAnswers: ['vein', 'large vein', 'inferior vena cava', 'vena cava', 'venous wall'],
    spottingCluePrompt:
      'Identify this low-pressure blood vessel characterized by a thin circular tunica media and an unusually thick tunica adventitia containing longitudinal smooth muscle bundles.',
    structures: [
      {
        id: 'vein_intima',
        shortCode: '1',
        label: 'Tunica Intima (Luminal Border)',
        tissueLayer: 'Tunica Intima',
        layerGroup: 'epithelium_parenchyma',
        xPercent: 19,
        yPercent: 30,
        regionBox: { x: 10, y: 15, width: 16, height: 35 },
        definition: 'Thin endothelial monolayer on delicate subendothelial stroma lacking a well-formed IEL.',
        location: 'Left luminal surface',
        diagnosticAppearance: 'Smooth, flat endothelial boundary without prominent elastic scalloping.',
        functionRole: 'Maintains non-thrombogenic venous conduit and houses one-way venous valves in limb veins.',
        pharmaceuticalRelevance: 'Venous stasis + endothelial damage triggers DVT (managed with heparin, enoxaparin, DOACs).'
      },
      {
        id: 'vein_media',
        shortCode: '2',
        label: 'Thin Tunica Media',
        tissueLayer: 'Tunica Media',
        layerGroup: 'vascular_muscular',
        xPercent: 33,
        yPercent: 48,
        regionBox: { x: 26, y: 20, width: 14, height: 60 },
        definition: 'Narrow band of circular smooth muscle and collagen fibers beneath the intima.',
        location: 'Narrow middle zone next to the intima',
        diagnosticAppearance: 'Only a few smooth muscle layers thick, far narrower than the outer adventitia.',
        functionRole: 'Mediates α₁-adrenergic venoconstriction to mobilize capacitance blood volume.',
        pharmaceuticalRelevance: 'Organic nitrates (nitroglycerin) preferentially venodilate veins, lowering cardiac preload.'
      },
      {
        id: 'vein_adv_muscle',
        shortCode: '3',
        label: 'Tunica Adventitia with Longitudinal Smooth Muscle',
        tissueLayer: 'Tunica Adventitia',
        layerGroup: 'stroma_connective',
        xPercent: 64,
        yPercent: 52,
        regionBox: { x: 42, y: 16, width: 46, height: 70 },
        definition: 'Broadest layer containing dense collagen interspersed with islands of longitudinally oriented smooth muscle.',
        location: 'Right and central bulk of the venous wall',
        diagnosticAppearance: 'Pink rounded muscle fascicles cut in cross-section separated by paler connective tissue.',
        functionRole: 'Prevents over-distension and actively assists axial propulsion toward the right atrium.'
      }
    ],
    spottingQuestions: [
      {
        id: 'vein_q1',
        difficulty: 'easy',
        questionKind: 'organ_spot',
        question: 'Which tunic constitutes the thickest layer of a large vein such as the inferior vena cava?',
        options: ['Tunica intima', 'Tunica media', 'Tunica adventitia', 'Internal elastic lamina'],
        correctIndex: 2,
        explanation: 'In large veins, the tunica adventitia is much thicker than the tunica media and characteristically contains longitudinal smooth muscle bundles.'
      },
      {
        id: 'vein_q2',
        difficulty: 'moderate',
        questionKind: 'comparison',
        question: 'Which feature is absent or poorly developed in veins compared with muscular arteries?',
        options: ['Endothelium', 'Prominent scalloped internal elastic lamina', 'Vasa vasorum', 'Collagen fibers'],
        correctIndex: 1,
        explanation: 'Muscular arteries display a crisp, wavy internal elastic lamina; veins lack a distinct, continuous internal elastic lamina.'
      },
      {
        id: 'vein_q3',
        difficulty: 'difficult',
        questionKind: 'theory',
        question: 'Low-dose nitroglycerin relieves angina primarily through venodilation, which reduces:',
        options: ['Ventricular preload and myocardial wall tension', 'Renal renin clearance', 'Coronary endothelial nitric oxide', 'Alveolar surfactant tension'],
        correctIndex: 0,
        explanation: 'Dilating systemic venous capacitance vessels decreases venous return (preload), reducing left ventricular end-diastolic volume and O₂ demand.'
      }
    ]
  },

  // =========================================================================
  // 12. CAPILLARIES
  // =========================================================================
  {
    id: 'hist_capillaries',
    orderIndex: 12,
    visualId: 'builtin_hist_capillaries',
    subjectId: 'subj_hist_capillaries',
    anatomyCatalogId: 'anat_52_blood',
    systemId: 'cardiovascular',
    systemLabel: 'Cardiovascular System',
    difficulty: 'moderate',
    opticalMagnificationLabel: 'Electron Micrograph (1 µm Calibration Bar)',
    hasPrintedScaleBar: { label: '1 µm (Printed Plate Bar)', micrometers: 1 },
    studyTopicId: 'topic_cardiovascular_system',
    studySubjectCode: 'BP104T',
    organName: 'Capillaries',
    scientificName: 'Vas capillare',
    regionGroup: 'cardiovascular',
    tissueName: 'Capillary Ultrastructure (TEM with RBC & Pericyte) + Light Micrograph Arteriole/Capillary Field',
    stain: 'Transmission Electron Microscopy (Primary) & H&E Light Micrograph (Secondary)',
    magnificationNote: 'TEM showing single endothelial wall, lumen with erythrocyte, basal lamina, and pericyte (1 µm bar)',
    specimenScopeNote:
      'Primary public-domain TEM plate cleanly reveals a single capillary housing an electron-dense erythrocyte, thin endothelial cytoplasm, basal lamina, and investing pericyte with an authentic 1 µm scale bar. Secondary H&E plate provides light-microscopy perspective.',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/2/2f/A_red_blood_cell_in_a_capillary%2C_pancreatic_tissue_-_TEM.jpg',
    fullResolutionUrl:
      'https://upload.wikimedia.org/wikipedia/commons/2/2f/A_red_blood_cell_in_a_capillary%2C_pancreatic_tissue_-_TEM.jpg',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:A_red_blood_cell_in_a_capillary,_pancreatic_tissue_-_TEM.jpg',
    width: 1560,
    height: 1254,
    creator: 'Louisa Howard',
    license: 'Public domain',
    licenseUrl: '',
    attribution: 'Louisa Howard · Dartmouth Electron Microscope Facility (Public Domain)',
    verificationStatus: 'source_verified',
    tissueIdentificationGuide:
      'Capillaries are the smallest exchange vessels (5–10 µm diameter, matching a single RBC). Their wall lacks smooth muscle entirely—consisting solely of a single endothelial cell layer, basement membrane, and occasional contractile pericytes.',
    keyMicroscopicStructures: [
      'Capillary lumen accommodating a single deformable erythrocyte (~7.5 µm)',
      'Attenuated endothelial cell cytoplasm & tight/gap junctional clefts',
      'Shared basement membrane (basal lamina) surrounding endothelium and pericytes',
      'Pericyte process regulating microvascular tone and endothelial repair'
    ],
    histologicalCharacteristics: [
      'Classified structurally into Continuous (brain BBB, muscle), Fenestrated (renal glomerulus, endocrine glands, gut), and Discontinuous/Sinusoidal (liver, spleen, bone marrow).',
      'Absence of tunica media smooth muscle maximizes passive O₂, glucose, and drug diffusion (Fick law).'
    ],
    practicalExamPoints: [
      'Capillary lumen diameter (~7–8 µm) permits erythrocytes to pass single-file.',
      'Only wall components: Endothelium + Basal lamina + Pericyte (no tunica media or adventitia).'
    ],
    differentialFeatures: [
      {
        compareWith: 'Arteriole / Venule',
        distinguishingPoint:
          'Arterioles retain 1–2 layers of circular smooth muscle; true capillaries consist solely of endothelium + basal lamina + scattered pericytes.'
      }
    ],
    acceptedSpotAnswers: ['capillary', 'capillaries', 'microvessel', 'endothelial capillary'],
    spottingCluePrompt:
      'Identify this microvascular exchange channel (~7–8 µm wide) whose wall consists only of a single endothelial layer, basal lamina, and investing pericyte around a single erythrocyte.',
    structures: [
      {
        id: 'cap_rbc',
        shortCode: '1',
        label: 'Erythrocyte (Red Blood Cell) in Capillary Lumen',
        tissueLayer: 'Capillary Lumen',
        layerGroup: 'specialized',
        xPercent: 48,
        yPercent: 52,
        regionBox: { x: 32, y: 36, width: 32, height: 32 },
        definition: 'Anucleate biconcave erythrocyte deformed inside a narrow ~7 µm capillary lumen.',
        location: 'Dark homogeneous oval inside central lumen',
        diagnosticAppearance: 'Uniformly electron-dense disc filling nearly the entire vessel diameter.',
        functionRole: 'Minimizes diffusion distance for O₂ unloading and CO₂ uptake.',
        pharmaceuticalRelevance: 'Capillary Starling forces (hydrostatic vs plasma albumin oncotic pressure) govern extravascular drug distribution.'
      },
      {
        id: 'cap_endothelium',
        shortCode: '2',
        label: 'Capillary Endothelial Wall & Nucleus',
        tissueLayer: 'Endothelium',
        layerGroup: 'epithelium_parenchyma',
        xPercent: 30,
        yPercent: 40,
        regionBox: { x: 18, y: 24, width: 22, height: 30 },
        definition: 'Single simple squamous endothelial cell forming the thin exchange barrier.',
        location: 'Inner rim surrounding the lumen & RBC',
        diagnosticAppearance: 'Attenuated cytoplasmic rim with pinocytotic vesicles and elongated nucleus.',
        functionRole: 'Controls paracellular and transcellular permeability of nutrients, peptides, and drugs.',
        pharmaceuticalRelevance: 'Brain capillary continuous tight junctions + P-gp efflux create the Blood-Brain Barrier.'
      },
      {
        id: 'cap_pericyte',
        shortCode: '3',
        label: 'Pericyte & Basal Lamina',
        tissueLayer: 'Perivascular Support',
        layerGroup: 'stroma_connective',
        xPercent: 66,
        yPercent: 35,
        regionBox: { x: 52, y: 22, width: 24, height: 26 },
        definition: 'Mesenchymal-like contractile cell embedded within the capillary basement membrane.',
        location: 'Outer abluminal surface adjacent to pancreatic acinar cells',
        diagnosticAppearance: 'Elongated cell process hugging the outer endothelial basal lamina.',
        functionRole: 'Stabilizes nascent capillaries, modulates local flow, and maintains BBB integrity.'
      }
    ],
    secondaryViews: [
      {
        id: 'cap_light_micro',
        label: 'Light Microscopy Field (H&E)',
        stain: 'H&E (100× Field)',
        magnificationNote: 'Small arteriole & capillary bed in loose connective tissue',
        imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/6/6e/Rabbitarteriole100x1.jpg',
        fullResolutionUrl: 'https://upload.wikimedia.org/wikipedia/commons/6/6e/Rabbitarteriole100x1.jpg',
        sourceUrl: 'https://commons.wikimedia.org/wiki/File:Rabbitarteriole100x1.jpg',
        width: 995,
        height: 747,
        creator: 'John Alan Elson',
        license: 'CC BY-SA 4.0',
        licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
        caption: 'Light micrograph contrasting small microvessels packed with erythrocytes against surrounding tissue.',
        structures: [
          {
            id: 'cap_lm_vessel',
            shortCode: '1',
            label: 'Microvascular Lumen Packed with RBCs',
            tissueLayer: 'Microvasculature',
            layerGroup: 'vascular_muscular',
            xPercent: 50,
            yPercent: 50,
            definition: 'Thin-walled microvessel lined by flattened endothelial nuclei.',
            location: 'Center of field',
            diagnosticAppearance: 'Eosinophilic discs inside delicate endothelial border.',
            functionRole: 'Routes blood into capillary exchange networks.'
          }
        ]
      }
    ],
    spottingQuestions: [
      {
        id: 'cap_q1',
        difficulty: 'easy',
        questionKind: 'organ_spot',
        question: 'Which vascular layer is completely absent in true capillaries?',
        options: ['Endothelium', 'Basal lamina', 'Smooth muscle tunica media', 'Pericytes'],
        correctIndex: 2,
        explanation: 'True capillaries have no smooth muscle tunica media—only a single layer of endothelium, basal lamina, and sparse pericytes.'
      },
      {
        id: 'cap_q2',
        difficulty: 'moderate',
        questionKind: 'theory',
        question: 'Which capillary type forms the renal glomerular filtration barrier and endocrine glands to allow rapid fluid/hormone passage?',
        options: ['Continuous non-fenestrated capillaries', 'Fenestrated capillaries', 'Muscular arterioles', 'Sinusoidal venules only'],
        correctIndex: 1,
        explanation: 'Fenestrated capillaries contain 60–80 nm transcellular pores suited for high-volume glomerular filtration and endocrine secretion.'
      },
      {
        id: 'cap_q3',
        difficulty: 'difficult',
        questionKind: 'theory',
        question: 'In central nervous system capillaries, which endothelial feature prevents hydrophilic ionized drugs from entering brain parenchyma?',
        options: ['Large sinusoidal gaps', 'Continuous tight junctions (zonulae occludentes) lacking fenestrations', 'Elastic internal lamina', 'Thick muscular adventitia'],
        correctIndex: 1,
        explanation: 'Brain capillary endothelial cells are sealed by continuous tight junctions and lack fenestrations, forming the physical Blood-Brain Barrier.'
      }
    ]
  },

  // =========================================================================
  // 13. CARDIAC MUSCLE (MULTI-MAG REAL OPTICAL SERIES)
  // =========================================================================
  {
    id: 'hist_cardiac_muscle',
    orderIndex: 13,
    visualId: 'builtin_hist_cardiac_muscle',
    subjectId: 'subj_hist_cardiac_muscle',
    anatomyCatalogId: 'anat_47_cardiac_muscle',
    systemId: 'cardiovascular',
    systemLabel: 'Cardiovascular System',
    difficulty: 'easy',
    opticalMagnificationLabel: '400× Objective Capture',
    studyTopicId: 'topic_cardiovascular_system',
    studySubjectCode: 'BP104T',
    organName: 'Cardiac Muscle',
    scientificName: 'Textus muscularis cardiacus (Myocardium)',
    regionGroup: 'cardiovascular',
    tissueName: 'Myocardium — Branched Cardiomyocytes, Central Nuclei & Intercalated Discs',
    stain: 'H&E (Primary 400× + Real 40×/100×/200× Series & Azan/Iron Hematoxylin Discs)',
    magnificationNote: 'Real multi-objective capture series (40×, 100×, 200×, 400×) from Berkshire CC Bioscience Library',
    specimenScopeNote:
      'Authentic multi-magnification optical series (40×, 100×, 200×, 400×) demonstrating branching striated cardiomyocytes, central oval nuclei with perinuclear clear halos, and step-like intercalated discs.',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/2/29/Muscle_Tissue_Intercalated_Discs_in_Cardiac_Muscle_%2841931906821%29.jpg',
    fullResolutionUrl:
      'https://upload.wikimedia.org/wikipedia/commons/2/29/Muscle_Tissue_Intercalated_Discs_in_Cardiac_Muscle_%2841931906821%29.jpg',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Muscle_Tissue_Intercalated_Discs_in_Cardiac_Muscle_(41931906821).jpg',
    width: 3264,
    height: 1840,
    creator: 'Berkshire Community College Bioscience Image Library',
    license: 'CC0',
    licenseUrl: 'http://creativecommons.org/publicdomain/zero/1.0/deed.en',
    attribution: 'Berkshire Community College Bioscience Image Library · Wikimedia Commons (CC0)',
    verificationStatus: 'source_verified',
    tissueIdentificationGuide:
      'Cardiac muscle combines cross-striations with two unmistakable spotting hallmarks: Y-shaped branching anastomosing fibers and dark transverse intercalated discs. Each cardiomyocyte typically contains 1 (occasionally 2) centrally placed oval nuclei surrounded by a pale perinuclear glycogen halo.',
    keyMicroscopicStructures: [
      'Branching anastomosing striated muscle fibers (functional syncytium)',
      'Dark step-like Intercalated Discs joining adjacent cardiomyocytes',
      'Single centrally located oval nuclei (unlike peripheral skeletal muscle nuclei)',
      'Rich endomysial capillary network between fibers'
    ],
    histologicalCharacteristics: [
      'Intercalated discs house fascia adherens + desmosomes (mechanical coupling) and gap junctions (rapid electrical AP spread).',
      'Abundant mitochondria (~30–35% of cell volume) sustain continuous aerobic contraction.',
      'Dyads (1 T-tubule + 1 terminal cisterna at Z-disc) trigger Ca²⁺-induced Ca²⁺ release.'
    ],
    practicalExamPoints: [
      'Triad of Cardiac Muscle Spotting: (1) Cross-striations, (2) Branching fibers, (3) Intercalated discs + Central nucleus.',
      'Never confuse with skeletal muscle (unbranched, peripheral multiple nuclei) or smooth muscle (spindle-shaped, no striations).'
    ],
    differentialFeatures: [
      {
        compareWith: 'Skeletal Muscle',
        distinguishingPoint:
          'Cardiac muscle fibers branch, have 1–2 CENTRAL nuclei, and display intercalated discs; skeletal muscle fibers are long unbranched cylinders with many PERIPHERAL nuclei.'
      },
      {
        compareWith: 'Smooth Muscle',
        distinguishingPoint:
          'Cardiac muscle shows cross-striations and intercalated discs; smooth muscle lacks striations and consists of tightly packed fusiform cells.'
      }
    ],
    acceptedSpotAnswers: ['cardiac muscle', 'myocardium', 'heart muscle', 'cardiomyocytes'],
    spottingCluePrompt:
      'Identify this striated involuntary muscle tissue showing Y-shaped branching fibers, single central oval nuclei, and transverse dark intercalated discs.',
    structures: [
      {
        id: 'cm_intercalated',
        shortCode: '1',
        label: 'Intercalated Discs',
        tissueLayer: 'Cell–Cell Junctional Complex',
        layerGroup: 'specialized',
        xPercent: 48,
        yPercent: 46,
        regionBox: { x: 40, y: 38, width: 16, height: 16 },
        definition: 'Specialized step-like transverse junctional bands containing desmosomes and gap junctions (connexin-43).',
        location: 'Dark vertical/stepped bands crossing pink myofibers',
        diagnosticAppearance: 'Distinct dark eosinophilic transverse lines perpendicular to myofibrils.',
        functionRole: 'Synchronizes mechanical contraction and electrical depolarization across the myocardium.',
        pharmaceuticalRelevance: 'Antiarrhythmics (Class I Na⁺ blockers, Class III K⁺ blockers) modulate AP propagation across coupled cardiomyocytes.'
      },
      {
        id: 'cm_nucleus',
        shortCode: '2',
        label: 'Central Oval Cardiomyocyte Nucleus',
        tissueLayer: 'Cardiomyocyte Core',
        layerGroup: 'epithelium_parenchyma',
        xPercent: 34,
        yPercent: 60,
        regionBox: { x: 28, y: 53, width: 12, height: 14 },
        definition: 'Single (or binucleated) plump oval euchromatic nucleus centered within the myofibrillar core.',
        location: 'Central axis of longitudinal fiber',
        diagnosticAppearance: 'Dark purple oval nucleus embedded inside pink sarcoplasm, not pressed to the sarcolemma.',
        functionRole: 'Maintains continuous transcription of contractile proteins and mitochondrial enzymes.'
      },
      {
        id: 'cm_branch',
        shortCode: '3',
        label: 'Branching Striated Myofiber & Endomysium',
        tissueLayer: 'Myocardial Syncytium',
        layerGroup: 'vascular_muscular',
        xPercent: 66,
        yPercent: 35,
        regionBox: { x: 56, y: 24, width: 22, height: 22 },
        definition: 'Bifurcating striated muscle fiber surrounded by delicate endomysial connective tissue and capillaries.',
        location: 'Upper-right branching Y-junction',
        diagnosticAppearance: 'Fine A/I cross-striations along splitting eosinophilic cylinders separated by pale clefts.',
        functionRole: 'Forms a 3D contractile meshwork around cardiac chambers.',
        pharmaceuticalRelevance: 'Digoxin increases systolic Ca²⁺ availability via Na⁺/K⁺-ATPase inhibition; β₁-blockers reduce cAMP-driven Ca²⁺ entry.'
      }
    ],
    secondaryViews: [
      {
        id: 'cm_200x',
        label: '200× Objective Capture',
        opticalMagnificationLabel: '200× Objective',
        stain: 'H&E',
        magnificationNote: '200× optical capture showing branching architecture and central nuclei',
        imageUrl:
          'https://upload.wikimedia.org/wikipedia/commons/6/61/Muscle_Tissue_Intercalated_Discs_in_Cardiac_Muscle_%2827061947267%29.jpg',
        fullResolutionUrl:
          'https://upload.wikimedia.org/wikipedia/commons/6/61/Muscle_Tissue_Intercalated_Discs_in_Cardiac_Muscle_%2827061947267%29.jpg',
        sourceUrl:
          'https://commons.wikimedia.org/wiki/File:Muscle_Tissue_Intercalated_Discs_in_Cardiac_Muscle_(27061947267).jpg',
        width: 3264,
        height: 1840,
        creator: 'Berkshire Community College Bioscience Image Library',
        license: 'CC0',
        licenseUrl: 'http://creativecommons.org/publicdomain/zero/1.0/deed.en',
        caption: 'Authentic 200× objective capture of branching cardiac muscle fibers.',
        structures: [
          {
            id: 'cm_200_sync',
            shortCode: '1',
            label: 'Anastomosing Myocardial Network',
            tissueLayer: 'Myocardium',
            layerGroup: 'vascular_muscular',
            xPercent: 50,
            yPercent: 50,
            definition: 'Woven branching network of cardiomyocytes with rich capillary spaces.',
            location: 'Central field',
            diagnosticAppearance: 'Split pink fibers with central nuclei.',
            functionRole: 'Generates coordinated ventricular ejection pressure.'
          }
        ]
      },
      {
        id: 'cm_100x',
        label: '100× Objective Capture',
        opticalMagnificationLabel: '100× Objective',
        stain: 'H&E',
        magnificationNote: '100× low-power objective capture showing fascicular orientation',
        imageUrl:
          'https://upload.wikimedia.org/wikipedia/commons/c/c0/Muscle_Tissue_Intercalated_Discs_in_Cardiac_Muscle_%2827061945057%29.jpg',
        fullResolutionUrl:
          'https://upload.wikimedia.org/wikipedia/commons/c/c0/Muscle_Tissue_Intercalated_Discs_in_Cardiac_Muscle_%2827061945057%29.jpg',
        sourceUrl:
          'https://commons.wikimedia.org/wiki/File:Muscle_Tissue_Intercalated_Discs_in_Cardiac_Muscle_(27061945057).jpg',
        width: 3264,
        height: 1840,
        creator: 'Berkshire Community College Bioscience Image Library',
        license: 'CC0',
        licenseUrl: 'http://creativecommons.org/publicdomain/zero/1.0/deed.en',
        caption: 'Authentic 100× objective view of myocardial bundle organization.',
        structures: []
      },
      {
        id: 'cm_40x',
        label: '40× Objective Survey',
        opticalMagnificationLabel: '40× Objective',
        stain: 'H&E',
        magnificationNote: '40× scanning objective overview of ventricular myocardium',
        imageUrl:
          'https://upload.wikimedia.org/wikipedia/commons/f/fe/Muscle_Tissue_Intercalated_Discs_in_Cardiac_Muscle_%2827061943807%29.jpg',
        fullResolutionUrl:
          'https://upload.wikimedia.org/wikipedia/commons/f/fe/Muscle_Tissue_Intercalated_Discs_in_Cardiac_Muscle_%2827061943807%29.jpg',
        sourceUrl:
          'https://commons.wikimedia.org/wiki/File:Muscle_Tissue_Intercalated_Discs_in_Cardiac_Muscle_(27061943807).jpg',
        width: 3264,
        height: 1840,
        creator: 'Berkshire Community College Bioscience Image Library',
        license: 'CC0',
        licenseUrl: 'http://creativecommons.org/publicdomain/zero/1.0/deed.en',
        caption: 'Authentic 40× scanning view of myocardial architecture.',
        structures: []
      },
      {
        id: 'cm_discs_detail',
        label: 'High-Contrast Intercalated Discs',
        opticalMagnificationLabel: 'High-Power Disc View',
        stain: 'Heidenhain / Special Contrast',
        magnificationNote: 'High-contrast plate emphasizing transverse intercalated discs (Glanzstreifen)',
        imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/6/6e/Glanzstreifen.jpg',
        fullResolutionUrl: 'https://upload.wikimedia.org/wikipedia/commons/6/6e/Glanzstreifen.jpg',
        sourceUrl: 'https://commons.wikimedia.org/wiki/File:Glanzstreifen.jpg',
        width: 1280,
        height: 1024,
        creator: 'Dr. S. Girod, Anton Becker',
        license: 'CC BY 2.5',
        licenseUrl: 'https://creativecommons.org/licenses/by/2.5',
        caption: 'High-contrast view highlighting transverse intercalated discs across striated cardiomyocytes.',
        structures: []
      }
    ],
    spottingQuestions: [
      {
        id: 'cm_q1',
        difficulty: 'easy',
        questionKind: 'organ_spot',
        question: 'Which structural hallmark uniquely identifies cardiac muscle under light microscopy?',
        options: ['Intercalated discs joining branching striated fibers', 'Peripheral flattened nuclei under unbranched cylinders', 'Ciliated apical border', 'Concentric Haversian osteons'],
        correctIndex: 0,
        explanation: 'Intercalated discs connecting Y-branching striated fibers with central nuclei are diagnostic of cardiac muscle.'
      },
      {
        id: 'cm_q2',
        difficulty: 'moderate',
        questionKind: 'structure_id',
        question: 'Gap junctions within the longitudinal portion of an intercalated disc perform which critical role?',
        options: ['Secrete pericardial fluid', 'Permit low-resistance ionic spread of action potentials between cardiomyocytes', 'Synthesize collagen type I', 'Anchor actin to the Z-disc only'],
        correctIndex: 1,
        explanation: 'Connexin-43 gap junctions rapidly transmit depolarization waves from cell to cell, making the myocardium a functional electrical syncytium.'
      },
      {
        id: 'cm_q3',
        difficulty: 'difficult',
        questionKind: 'comparison',
        question: 'How does nuclear position distinguish longitudinal cardiac muscle from skeletal muscle?',
        options: ['Cardiac nuclei are peripheral; skeletal are central', 'Cardiac nuclei are single/central; skeletal muscle nuclei are multiple and pushed to the periphery', 'Cardiac cells are anucleate', 'Both always have central nuclei'],
        correctIndex: 1,
        explanation: 'Cardiomyocytes feature 1–2 central oval nuclei, whereas skeletal myofibers are multinucleated syncytia with subsarcolemmal peripheral nuclei.'
      }
    ]
  },

  // =========================================================================
  // 14. TRACHEA
  // =========================================================================
  {
    id: 'hist_trachea',
    orderIndex: 14,
    visualId: 'builtin_hist_trachea',
    subjectId: 'subj_hist_trachea',
    anatomyCatalogId: 'anat_17_trachea',
    systemId: 'respiratory',
    systemLabel: 'Respiratory System',
    difficulty: 'easy',
    opticalMagnificationLabel: 'Low-Power Wall Section',
    studyTopicId: 'topic_respiratory_system',
    studySubjectCode: 'BP104T',
    organName: 'Trachea',
    scientificName: 'Trachea',
    regionGroup: 'respiratory',
    tissueName: 'Tracheal Wall — Respiratory Epithelium, Seromucous Glands & C-Shaped Hyaline Cartilage',
    stain: "Masson's Trichrome",
    magnificationNote: 'Wall cross-section highlighting blue-stained hyaline cartilage and respiratory mucosa',
    specimenScopeNote:
      "Unlabelled Masson's trichrome tracheal wall preparation demonstrating pseudostratified ciliated columnar respiratory epithelium, submucosal seromucous glands, perichondrium, and a continuous plate of hyaline cartilage.",
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/f/fe/Masson%27s_trichrome_staining_on_rat%27s_trachea.jpg',
    fullResolutionUrl:
      'https://upload.wikimedia.org/wikipedia/commons/f/fe/Masson%27s_trichrome_staining_on_rat%27s_trachea.jpg',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Masson%27s_trichrome_staining_on_rat%27s_trachea.jpg',
    width: 1005,
    height: 1046,
    creator: '22Kartika',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
    attribution: "22Kartika · Wikimedia Commons (CC BY-SA 4.0)",
    verificationStatus: 'source_verified',
    tissueIdentificationGuide:
      'Identify the trachea by pseudostratified ciliated columnar epithelium with goblet cells (respiratory epithelium) resting on a thick basement membrane, submucosal mixed seromucous glands, and a broad continuous C-shaped hyaline cartilage ring encased in perichondrium (completed posteriorly by the trachealis smooth muscle).',
    keyMicroscopicStructures: [
      'Pseudostratified ciliated columnar epithelium with goblet cells',
      'Lamina propria & submucosa housing mixed seromucous tracheal glands',
      'Dense collagenous perichondrium enveloping the cartilage bar',
      'Continuous C-shaped hyaline cartilage bar with isogenous chondrocyte lacunae'
    ],
    histologicalCharacteristics: [
      'No smooth muscle ring encircles the mucosa—unlike bronchi which exhibit a spiral smooth muscle band between mucosa and cartilage plates.',
      'Goblet cells and submucosal glands produce the mucociliary escalator blanket propelled cephalad by cilia.'
    ],
    practicalExamPoints: [
      'Trachea = Respiratory epithelium + Continuous C-shaped hyaline cartilage bar (not broken plates) + Submucosal seromucous glands.',
      'Distinguish from bronchus: trachea has a single broad C-ring cartilage; intrapulmonary bronchus has discontinuous hyaline cartilage islands surrounded by lung alveoli.'
    ],
    differentialFeatures: [
      {
        compareWith: 'Bronchus',
        distinguishingPoint:
          'Trachea shows a broad continuous hyaline cartilage C-ring without surrounding alveoli; intrapulmonary bronchus shows discontinuous cartilage plates, a distinct smooth muscle layer, and adjacent alveoli.'
      },
      {
        compareWith: 'Bronchioles',
        distinguishingPoint:
          'Trachea has thick hyaline cartilage and seromucous glands; bronchioles completely lack cartilage and glands.'
      }
    ],
    acceptedSpotAnswers: ['trachea', 'windpipe', 'tracheal wall', 'tracheal cartilage'],
    spottingCluePrompt:
      'Identify this conducting airway showing pseudostratified ciliated epithelium, submucosal seromucous glands, and a broad continuous hyaline cartilage bar without surrounding alveoli.',
    structures: [
      {
        id: 'trac_epith',
        shortCode: '1',
        label: 'Pseudostratified Ciliated Columnar Epithelium',
        tissueLayer: 'Mucosa',
        layerGroup: 'epithelium_parenchyma',
        xPercent: 22,
        yPercent: 24,
        regionBox: { x: 10, y: 12, width: 26, height: 22 },
        definition: 'Classic respiratory epithelium composed of ciliated cells, mucus-producing goblet cells, and basal stem cells.',
        location: 'Upper-left luminal border',
        diagnosticAppearance: 'Staggered nuclear tiers with apical cilia facing the airway lumen.',
        functionRole: 'Warms, humidifies, and sweeps inhaled particulates via the mucociliary escalator.',
        pharmaceuticalRelevance: 'Acetylcysteine breaks mucin disulfide bonds; chronic tobacco smoke triggers squamous metaplasia.'
      },
      {
        id: 'trac_submuc',
        shortCode: '2',
        label: 'Submucosa & Blood Vessels',
        tissueLayer: 'Submucosa',
        layerGroup: 'stroma_connective',
        xPercent: 48,
        yPercent: 32,
        regionBox: { x: 34, y: 20, width: 28, height: 24 },
        definition: 'Loose collagenous layer housing seromucous tracheal glands and rich submucosal capillary plexuses.',
        location: 'Between luminal epithelium and cartilage perichondrium',
        diagnosticAppearance: 'Blue trichrome collagen matrix with pink glands and red blood vessels.',
        functionRole: 'Secretes watery-mucous airway lining fluid and warms inspired air.'
      },
      {
        id: 'trac_cartilage',
        shortCode: '3',
        label: 'Hyaline Cartilage Ring & Chondrocytes',
        tissueLayer: 'Cartilage Support Layer',
        layerGroup: 'specialized',
        xPercent: 56,
        yPercent: 64,
        regionBox: { x: 30, y: 45, width: 52, height: 38 },
        definition: 'Smooth glassy Type II collagen + proteoglycan hyaline matrix containing chondrocytes inside lacunae.',
        location: 'Broad lower-central blue/violet curved plate',
        diagnosticAppearance: 'Avascular homogeneous matrix bounded by fibrous perichondrium.',
        functionRole: 'Prevents tracheal collapse during negative-pressure inspiration.',
        pharmaceuticalRelevance: 'Keeps the central conducting airway open regardless of bronchodilator/bronchoconstrictor tone.'
      }
    ],
    spottingQuestions: [
      {
        id: 'trac_q1',
        difficulty: 'easy',
        questionKind: 'organ_spot',
        question: 'Which epithelial type lines the luminal surface of the trachea?',
        options: ['Stratified squamous keratinized', 'Pseudostratified ciliated columnar with goblet cells', 'Simple squamous', 'Transitional urothelium'],
        correctIndex: 1,
        explanation: 'Conducting airways from nasal cavity to primary bronchi are lined by pseudostratified ciliated columnar epithelium with goblet cells.'
      },
      {
        id: 'trac_q2',
        difficulty: 'moderate',
        questionKind: 'comparison',
        question: 'Which feature separates the trachea from an intrapulmonary bronchus?',
        options: ['Presence of hyaline cartilage', 'Broad continuous C-shaped cartilage ring without surrounding alveoli vs discontinuous plates embedded in alveoli', 'Presence of goblet cells', 'Presence of cilia'],
        correctIndex: 1,
        explanation: 'The trachea has continuous C-shaped cartilage rings (posterior trachealis gap) outside lung parenchyma, whereas intrapulmonary bronchi show cartilage plates surrounded by alveoli.'
      },
      {
        id: 'trac_q3',
        difficulty: 'difficult',
        questionKind: 'theory',
        question: 'Which gap on the posterior aspect of tracheal C-rings allows esophageal expansion during swallowing?',
        options: ['Trachealis smooth muscle band', 'Ligamentum arteriosum', 'Plicae circulares', 'Pleural reflection'],
        correctIndex: 0,
        explanation: 'The posterior open gap of each tracheal C-ring is bridged by the involuntary trachealis smooth muscle, permitting the adjacent esophagus to bulge anteriorly during bolus passage.'
      }
    ]
  },

  // =========================================================================
  // 15. BRONCHUS
  // =========================================================================
  {
    id: 'hist_bronchus',
    orderIndex: 15,
    visualId: 'builtin_hist_bronchus',
    subjectId: 'subj_hist_bronchus',
    anatomyCatalogId: 'anat_18_bronchi',
    systemId: 'respiratory',
    systemLabel: 'Respiratory System',
    difficulty: 'easy',
    opticalMagnificationLabel: 'Low-Power Lung Airway Section',
    studyTopicId: 'topic_respiratory_system',
    studySubjectCode: 'BP104T',
    organName: 'Bronchus',
    scientificName: 'Bronchus intrapulmonalis',
    regionGroup: 'respiratory',
    tissueName: 'Intrapulmonary Bronchus — Folded Respiratory Mucosa, Smooth Muscle & Hyaline Cartilage Plates',
    stain: 'H&E',
    magnificationNote: 'Cross-section of intrapulmonary bronchus embedded in alveolar lung parenchyma',
    specimenScopeNote:
      'Authentic H&E section showing a large intrapulmonary bronchus with folded ciliated columnar epithelium, circumferential smooth muscle, submucosal seromucous glands, discontinuous hyaline cartilage plates, and surrounding alveoli.',
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/2/29/Normal_bronchus_%287471756698%29.jpg',
    fullResolutionUrl: 'https://upload.wikimedia.org/wikipedia/commons/2/29/Normal_bronchus_%287471756698%29.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Normal_bronchus_(7471756698).jpg',
    width: 1402,
    height: 2062,
    creator: 'Yale Rosen from USA',
    license: 'CC BY-SA 2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/2.0',
    attribution: 'Yale Rosen · Wikimedia Commons (CC BY-SA 2.0)',
    verificationStatus: 'source_verified',
    tissueIdentificationGuide:
      'An intrapulmonary bronchus is spotted instantly by three hallmarks sitting inside alveolar lung tissue: (1) folded pseudostratified ciliated columnar epithelium with goblet cells, (2) a continuous circumferential band of bronchial smooth muscle, and (3) discrete islands/plates of hyaline cartilage + submucosal glands.',
    keyMicroscopicStructures: [
      'Folded pseudostratified ciliated columnar mucosa with goblet cells',
      'Complete spiral ring of bronchial smooth muscle (muscularis)',
      'Submucosal mixed seromucous glands',
      'Discontinuous plates of hyaline cartilage surrounded by alveoli'
    ],
    histologicalCharacteristics: [
      'Cartilage transitions from C-rings in trachea to irregular discontinuous plates in intrapulmonary bronchi.',
      'Circumferential smooth muscle lies between lamina propria and cartilage plates—a major site of asthmatic bronchospasm.'
    ],
    practicalExamPoints: [
      'Intrapulmonary Bronchus = Cartilage plates + Seromucous glands + Folded respiratory epithelium + Adjacent alveoli.',
      'If cartilage AND glands are absent from an intrapulmonary airway, identify it as a Bronchiole.'
    ],
    differentialFeatures: [
      {
        compareWith: 'Bronchioles',
        distinguishingPoint:
          'Bronchus contains hyaline cartilage plates and submucosal glands; bronchioles completely lack cartilage and glands and have more prominent smooth muscle relative to wall thickness.'
      },
      {
        compareWith: 'Trachea',
        distinguishingPoint:
          'Intrapulmonary bronchus has broken cartilage plates and sits embedded directly within spongy alveoli.'
      }
    ],
    acceptedSpotAnswers: ['bronchus', 'intrapulmonary bronchus', 'bronchial wall', 'bronchi'],
    spottingCluePrompt:
      'Identify this intrapulmonary airway surrounded by alveoli that retains discontinuous hyaline cartilage plates, submucosal glands, and a folded ciliated mucosa.',
    structures: [
      {
        id: 'bron_epith',
        shortCode: '1',
        label: 'Folded Respiratory Mucosa',
        tissueLayer: 'Mucosa',
        layerGroup: 'epithelium_parenchyma',
        xPercent: 42,
        yPercent: 32,
        regionBox: { x: 25, y: 18, width: 34, height: 26 },
        definition: 'Pseudostratified ciliated columnar epithelium thrown into folds by contraction of underlying bronchial smooth muscle.',
        location: 'Upper-central pink/purple scalloped epithelial border',
        diagnosticAppearance: 'Tall ciliated columnar ribbon with pale goblet cell vacuoles.',
        functionRole: 'Propels mucus upward and traps inhaled particles.'
      },
      {
        id: 'bron_muscle_gland',
        shortCode: '2',
        label: 'Bronchial Smooth Muscle & Submucosal Glands',
        tissueLayer: 'Muscularis & Submucosa',
        layerGroup: 'vascular_muscular',
        xPercent: 45,
        yPercent: 52,
        regionBox: { x: 28, y: 44, width: 34, height: 18 },
        definition: 'Circumferential smooth muscle layer and clustered pale seromucous acini beneath the mucosa.',
        location: 'Middle band between epithelium and cartilage',
        diagnosticAppearance: 'Eosinophilic smooth muscle fascicles next to lobulated pale glands.',
        functionRole: 'Modulates airway resistance via parasympathetic M₃ constriction and β₂-adrenergic dilation.',
        pharmaceuticalRelevance: 'β₂-agonists (salbutamol) and M₃-antagonists (ipratropium/tiotropium) relax bronchial smooth muscle.'
      },
      {
        id: 'bron_cartilage',
        shortCode: '3',
        label: 'Hyaline Cartilage Plate',
        tissueLayer: 'Cartilage Support Layer',
        layerGroup: 'specialized',
        xPercent: 52,
        yPercent: 73,
        regionBox: { x: 30, y: 62, width: 42, height: 22 },
        definition: 'Discontinuous island of glassy basophilic hyaline cartilage supporting the bronchial wall.',
        location: 'Lower-central smooth rounded plate with chondrocytes',
        diagnosticAppearance: 'Pale violet/bluish homogenous plate containing paired chondrocytes in lacunae.',
        functionRole: 'Prevents airway collapse during forced expiration.'
      }
    ],
    spottingQuestions: [
      {
        id: 'bron_q1',
        difficulty: 'easy',
        questionKind: 'organ_spot',
        question: 'Which two structures present in a bronchus disappear when the airway narrows into a bronchiole?',
        options: ['Cilia and basal lamina', 'Hyaline cartilage plates and submucosal seromucous glands', 'Smooth muscle and blood capillaries', 'Nuclei and cytoplasm'],
        correctIndex: 1,
        explanation: 'By definition, bronchioles have lost all hyaline cartilage plates and submucosal glands while retaining smooth muscle.'
      },
      {
        id: 'bron_q2',
        difficulty: 'moderate',
        questionKind: 'theory',
        question: 'During an acute asthma exacerbation, hypersecretion and luminal narrowing occur mainly in bronchial smooth muscle and glands via which receptors?',
        options: ['β₂-receptors causing constriction', 'Muscarinic M₃ & CysLT₁ leukotriene receptors mediating bronchoconstriction and mucus', 'Nicotinic Nm receptors', 'Renal AT₁ receptors'],
        correctIndex: 1,
        explanation: 'Parasympathetic ACh (M₃) and cysteinyl leukotrienes (CysLT₁) trigger bronchial smooth muscle contraction and mucosal gland hypersecretion.'
      },
      {
        id: 'bron_q3',
        difficulty: 'difficult',
        questionKind: 'comparison',
        question: 'Why does the bronchial epithelium appear scalloped/folded on H&E histology slides?',
        options: ['Post-mortem contraction of the circumferential bronchial smooth muscle band', 'Presence of villi', 'Absence of a basement membrane', 'Bone trabeculae pushing inward'],
        correctIndex: 0,
        explanation: 'Contraction of the spiral bronchial smooth muscle ring throws the overlying lamina propria and respiratory epithelium into characteristic longitudinal folds.'
      }
    ]
  },

  // =========================================================================
  // 16. BRONCHIOLES
  // =========================================================================
  {
    id: 'hist_bronchioles',
    orderIndex: 16,
    visualId: 'builtin_hist_bronchioles',
    subjectId: 'subj_hist_bronchioles',
    anatomyCatalogId: 'anat_18_bronchi',
    systemId: 'respiratory',
    systemLabel: 'Respiratory System',
    difficulty: 'moderate',
    opticalMagnificationLabel: 'Medium-Power Lung Section',
    studyTopicId: 'topic_respiratory_system',
    studySubjectCode: 'BP104T',
    organName: 'Bronchioles',
    scientificName: 'Bronchiolus terminalis',
    regionGroup: 'respiratory',
    tissueName: 'Terminal Bronchiole — Undulating Columnar/Cuboidal Epithelium & Smooth Muscle Collar (No Cartilage)',
    stain: 'H&E',
    magnificationNote: 'Cross-section of bronchiole surrounded by spongy pulmonary alveoli',
    specimenScopeNote:
      'Authentic H&E micrograph of a normal bronchiole showing star-shaped folded ciliated columnar/cuboidal epithelium, prominent circumferential smooth muscle coat, complete absence of cartilage/glands, and surrounding alveolar spaces.',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/d/d4/Normal_lung%3B_bronchiole_%283627471928%29.jpg',
    fullResolutionUrl:
      'https://upload.wikimedia.org/wikipedia/commons/d/d4/Normal_lung%3B_bronchiole_%283627471928%29.jpg',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Normal_lung;_bronchiole_(3627471928).jpg',
    width: 1280,
    height: 960,
    creator: 'Yale Rosen from USA',
    license: 'CC BY-SA 2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/2.0',
    attribution: 'Yale Rosen · Wikimedia Commons (CC BY-SA 2.0)',
    verificationStatus: 'source_verified',
    tissueIdentificationGuide:
      'A bronchiole is a small (<1 mm) airway surrounded by lacy alveoli featuring a wavy/stellate simple columnar-to-cuboidal lining with dome-shaped Club (Clara) cells and a thick collar of smooth muscle—with ZERO cartilage plates and ZERO submucosal glands.',
    keyMicroscopicStructures: [
      'Wavy simple ciliated columnar-to-cuboidal epithelium with Club (Clara) cells',
      'Prominent smooth muscle ring (highest proportion of wall thickness)',
      'Complete absence of hyaline cartilage and submucosal glands',
      'Adjacent thin-walled alveolar parenchyma & companion pulmonary arteriole'
    ],
    histologicalCharacteristics: [
      'Goblet cells progressively disappear and are replaced by non-ciliated Club (Clara) cells secreting antiproteases and surfactant-like lipoproteins.',
      'Lacking cartilage support, bronchioles rely on elastic tethering from surrounding alveoli and smooth muscle tone.'
    ],
    practicalExamPoints: [
      'Bronchiole Spotting Rule: Star-folded simple columnar/cuboidal lumen + Smooth muscle ring + NO cartilage + NO glands.',
      'Respiratory bronchioles show direct openings into alveoli along their walls.'
    ],
    differentialFeatures: [
      {
        compareWith: 'Bronchus',
        distinguishingPoint:
          'Bronchiole lacks cartilage plates and submucosal glands and transitions from pseudostratified to simple ciliated/Club cuboidal epithelium.'
      },
      {
        compareWith: 'Alveoli',
        distinguishingPoint:
          'Bronchiole has a distinct smooth muscle wall and cuboidal/columnar epithelium; alveoli are paper-thin squamous sacs.'
      }
    ],
    acceptedSpotAnswers: ['bronchiole', 'bronchioles', 'terminal bronchiole', 'respiratory bronchiole'],
    spottingCluePrompt:
      'Identify this intrapulmonary airway (<1 mm) displaying a folded simple ciliated epithelium and prominent smooth muscle collar while completely lacking cartilage plates and glands.',
    structures: [
      {
        id: 'brol_epith',
        shortCode: '1',
        label: 'Undulating Bronchiolar Epithelium (Ciliated & Club Cells)',
        tissueLayer: 'Mucosa',
        layerGroup: 'epithelium_parenchyma',
        xPercent: 50,
        yPercent: 48,
        regionBox: { x: 34, y: 32, width: 32, height: 32 },
        definition: 'Folded simple ciliated columnar-to-cuboidal epithelium containing secretory Club (Clara) cells.',
        location: 'Central undulating lumen',
        diagnosticAppearance: 'Wavy ribbon of densely packed cuboidal/low-columnar cells without goblet cell dominance.',
        functionRole: 'Club cells detoxify inhaled xenobiotics via CYP450 and secrete protective glycosaminoglycans.'
      },
      {
        id: 'brol_muscle',
        shortCode: '2',
        label: 'Circumferential Bronchiolar Smooth Muscle',
        tissueLayer: 'Muscularis (Reisseisen Muscle)',
        layerGroup: 'vascular_muscular',
        xPercent: 41,
        yPercent: 60,
        regionBox: { x: 29, y: 26, width: 42, height: 48 },
        definition: 'Proportionally thick smooth muscle collar regulating small-airway diameter.',
        location: 'Pink band immediately encircling the folded epithelium',
        diagnosticAppearance: 'Concentric eosinophilic spindle fibers with zero cartilage plates outside.',
        functionRole: 'Primary regulator of small-airway resistance and ventilation-perfusion matching.',
        pharmaceuticalRelevance: 'Inhaled β₂-agonists (formoterol, salbutamol) and corticosteroids target severe small-airway constriction in asthma and COPD.'
      },
      {
        id: 'brol_alveoli',
        shortCode: '3',
        label: 'Surrounding Alveolar Septa',
        tissueLayer: 'Pulmonary Parenchyma',
        layerGroup: 'stroma_connective',
        xPercent: 78,
        yPercent: 30,
        regionBox: { x: 68, y: 12, width: 24, height: 36 },
        definition: 'Thin lacy air sacs tethering the outer bronchiolar adventitia open via radial traction.',
        location: 'Periphery surrounding the bronchiole',
        diagnosticAppearance: 'Open polygonal spaces separated by hairline capillary septa.',
        functionRole: 'Provides radial elastic pull keeping cartilage-free bronchioles patent.'
      }
    ],
    spottingQuestions: [
      {
        id: 'brol_q1',
        difficulty: 'easy',
        questionKind: 'organ_spot',
        question: 'Which cell type replaces goblet cells in terminal bronchioles to detoxify xenobiotics and secrete antiprotease fluid?',
        options: ['Paneth cells', 'Club (Clara) cells', 'Parietal cells', 'Podocytes'],
        correctIndex: 1,
        explanation: 'Dome-shaped non-ciliated Club (Clara) cells predominate in terminal bronchioles, expressing CYP450 enzymes and protective secretions.'
      },
      {
        id: 'brol_q2',
        difficulty: 'moderate',
        questionKind: 'comparison',
        question: 'Why are bronchioles prone to severe collapse in emphysema or acute bronchospasm?',
        options: ['Their cartilage plates become calcified', 'They lack rigid hyaline cartilage and depend on radial alveolar elastic tethering + smooth muscle tone', 'They are lined by bone', 'They lack blood capillaries'],
        correctIndex: 1,
        explanation: 'Because bronchioles have no cartilage plates, loss of surrounding alveolar elastin (emphysema) or excessive smooth muscle tone causes premature airway closure.'
      },
      {
        id: 'brol_q3',
        difficulty: 'difficult',
        questionKind: 'theory',
        question: 'Smooth muscle constitutes the largest fraction of total wall thickness in which respiratory segment?',
        options: ['Trachea', 'Primary bronchus', 'Bronchiole', 'Alveolar sac'],
        correctIndex: 2,
        explanation: 'Smooth muscle forms the thickest relative proportion of the wall in bronchioles, making them highly responsive to autonomic bronchodilators.'
      }
    ]
  },

  // =========================================================================
  // 17. ALVEOLI
  // =========================================================================
  {
    id: 'hist_alveoli',
    orderIndex: 17,
    visualId: 'builtin_hist_alveoli',
    subjectId: 'subj_hist_alveoli',
    anatomyCatalogId: 'anat_04_lungs',
    systemId: 'respiratory',
    systemLabel: 'Respiratory System',
    difficulty: 'easy',
    opticalMagnificationLabel: 'Medium–High Power Alveolar Parenchyma',
    studyTopicId: 'topic_respiratory_system',
    studySubjectCode: 'BP104T',
    organName: 'Alveoli',
    scientificName: 'Alveoli pulmonis',
    regionGroup: 'respiratory',
    tissueName: 'Pulmonary Alveoli — Interalveolar Septa, Type I/II Pneumocytes & Capillary Network',
    stain: 'H&E',
    magnificationNote: 'High-clarity view of thin interalveolar septa, alveolar sacs, and septal capillaries',
    specimenScopeNote:
      'Authentic H&E micrograph of normal human alveoli highlighting polygonal air spaces partitioned by paper-thin capillary-rich interalveolar septa lined by squamous Type I and cuboidal Type II pneumocytes.',
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/3/38/Normal_lung_%285414785258%29.jpg',
    fullResolutionUrl: 'https://upload.wikimedia.org/wikipedia/commons/3/38/Normal_lung_%285414785258%29.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Normal_lung_(5414785258).jpg',
    width: 2146,
    height: 1460,
    creator: 'Yale Rosen from USA',
    license: 'CC BY-SA 2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/2.0',
    attribution: 'Yale Rosen · Wikimedia Commons (CC BY-SA 2.0)',
    verificationStatus: 'source_verified',
    tissueIdentificationGuide:
      'Alveoli appear as an airy honeycomb or lacework of clear polygonal spaces bounded by ultra-thin (<5 µm) interalveolar septa containing red blood cells inside continuous capillaries, flattened Type I pneumocytes, plump corner Type II pneumocytes, and occasional free alveolar macrophages (dust cells).',
    keyMicroscopicStructures: [
      'Polygonal alveolar air spaces & alveolar ducts',
      'Type I pneumocytes (ultra-thin squamous gas-exchange lining)',
      'Type II pneumocytes (cuboidal septal cells secreting DPPC surfactant)',
      'Interalveolar septal capillary plexus packed with erythrocytes'
    ],
    histologicalCharacteristics: [
      'Blood–air barrier (~0.5 µm thick) = Type I pneumocyte cytoplasm + fused basal laminae + capillary endothelium.',
      'Alveolar pores of Kohn equalize pressure and permit collateral ventilation between adjacent alveoli.'
    ],
    practicalExamPoints: [
      'Look for lace-like empty polygonal spaces separated by delicate single-capillary walls—unmistakably alveoli.',
      'Type I cells cover ~95% of alveolar surface area; Type II cells secrete dipalmitoylphosphatidylcholine (DPPC) surfactant and act as stem cells.'
    ],
    differentialFeatures: [
      {
        compareWith: 'Thyroid Gland',
        distinguishingPoint:
          'Thyroid follicles are filled with uniform pink homogeneous colloid and lined by cuboidal epithelium; alveoli are empty air spaces lined by paper-thin squamous walls with capillary RBCs.'
      }
    ],
    acceptedSpotAnswers: ['alveoli', 'alveolus', 'pulmonary alveoli', 'lung alveoli', 'alveolar sacs'],
    spottingCluePrompt:
      'Identify this spongy gas-exchange parenchyma composed of clear polygonal air sacs separated by delicate capillary-filled septa lined by squamous pneumocytes.',
    structures: [
      {
        id: 'alv_space',
        shortCode: '1',
        label: 'Alveolar Lumen (Air Space)',
        tissueLayer: 'Gas-Exchange Space',
        layerGroup: 'epithelium_parenchyma',
        xPercent: 48,
        yPercent: 45,
        regionBox: { x: 34, y: 30, width: 26, height: 28 },
        definition: 'Polyhedral air cavity (~200 µm) lined by Type I & II pneumocytes and surfactant film.',
        location: 'Clear polygonal central air spaces',
        diagnosticAppearance: 'Empty white polygonal spaces lacking colloid or secretions in normal lungs.',
        functionRole: 'Provides ~70–100 m² pulmonary surface area for O₂/CO₂ passive diffusion.'
      },
      {
        id: 'alv_septum',
        shortCode: '2',
        label: 'Interalveolar Septum & Septal Capillaries',
        tissueLayer: 'Blood–Air Barrier',
        layerGroup: 'vascular_muscular',
        xPercent: 64,
        yPercent: 55,
        regionBox: { x: 54, y: 46, width: 20, height: 18 },
        definition: 'Paper-thin partition containing continuous capillaries, elastic/reticular fibers, and Type I squamous lining.',
        location: 'Delicate pink/red capillary wall separating adjacent air spaces',
        diagnosticAppearance: 'Hairline wall beaded with orange-red erythrocytes and flattened endothelial/Type I nuclei.',
        functionRole: 'Forms the ~0.5 µm respiratory membrane for rapid alveolar-capillary gas diffusion.',
        pharmaceuticalRelevance: 'Pulmonary capillary endothelium expresses abundant ACE, targeted by ACE inhibitors (enalapril, ramipril).'
      },
      {
        id: 'alv_type2',
        shortCode: '3',
        label: 'Type II Pneumocyte / Septal Corner Cell',
        tissueLayer: 'Alveolar Epithelium',
        layerGroup: 'specialized',
        xPercent: 32,
        yPercent: 60,
        regionBox: { x: 26, y: 53, width: 14, height: 14 },
        definition: 'Plump cuboidal alveolar cell residing typically at septal junctions, packed with lamellar bodies.',
        location: 'Rounding septal junction on lower-left',
        diagnosticAppearance: 'Rounded cuboidal cell bulging slightly into the alveolar corner with foamy cytoplasm.',
        functionRole: 'Synthesizes pulmonary surfactant to lower surface tension and prevent atelectasis.',
        pharmaceuticalRelevance: 'Antenatal betamethasone accelerates fetal Type II surfactant synthesis; exogenous poractant alfa treats neonatal RDS.'
      }
    ],
    spottingQuestions: [
      {
        id: 'alv_q1',
        difficulty: 'easy',
        questionKind: 'organ_spot',
        question: 'Which alveolar cell secretes dipalmitoylphosphatidylcholine (DPPC) surfactant to prevent alveolar collapse?',
        options: ['Type I pneumocyte', 'Type II pneumocyte', 'Goblet cell', 'Fibroblast'],
        correctIndex: 1,
        explanation: 'Cuboidal Type II pneumocytes contain lamellar bodies that secrete surfactant, reducing alveolar surface tension (Laplace law).'
      },
      {
        id: 'alv_q2',
        difficulty: 'moderate',
        questionKind: 'structure_id',
        question: 'Which three layers compose the thinnest region of the blood–air barrier?',
        options: ['Type I pneumocyte, fused basal laminae, capillary endothelium', 'Stratified squamous epithelium, submucosa, smooth muscle', 'Type II cell, hyaline cartilage, serosa', 'Ciliated cell, goblet cell, perichondrium'],
        correctIndex: 0,
        explanation: 'Gas exchange crosses Type I pneumocyte cytoplasm, the fused epithelial-endothelial basal laminae, and capillary endothelium (~0.5 µm total).'
      },
      {
        id: 'alv_q3',
        difficulty: 'difficult',
        questionKind: 'comparison',
        question: 'How are normal alveoli distinguished from thyroid follicles under low-power microscopy?',
        options: ['Alveoli have clear polygonal lumens and hairline squamous septa; thyroid follicles hold uniform pink colloid lined by cuboidal cells', 'Alveoli are filled with pink colloid', 'Thyroid follicles have hyaline cartilage', 'Alveoli have thick muscular walls'],
        correctIndex: 0,
        explanation: 'Thyroid follicles are round/oval colloid-filled sacs lined by simple cuboidal cells, whereas alveoli are empty polygonal air spaces with razor-thin squamous septa.'
      }
    ]
  },

  // =========================================================================
  // 18. LUNG TISSUE
  // =========================================================================
  {
    id: 'hist_lung_tissue',
    orderIndex: 18,
    visualId: 'builtin_hist_lung_tissue',
    subjectId: 'subj_hist_lung_tissue',
    anatomyCatalogId: 'anat_04_lungs',
    systemId: 'respiratory',
    systemLabel: 'Respiratory System',
    difficulty: 'moderate',
    opticalMagnificationLabel: 'Low-Power Pulmonary Panorama',
    studyTopicId: 'topic_respiratory_system',
    studySubjectCode: 'BP104T',
    organName: 'Lung Tissue',
    scientificName: 'Pulmo (Parenchyma pulmonis)',
    regionGroup: 'respiratory',
    tissueName: 'Pulmonary Parenchyma — Bronchovascular Bundle, Elastin Network & Surrounding Alveolar Lobules',
    stain: 'Elastic Stain (Verhoeff-type) + Counterstain',
    magnificationNote: 'Panoramic lung field uniting conducting airway, companion pulmonary artery, and alveolar elastin network',
    specimenScopeNote:
      'Verified elastic-stained lung parenchyma slide illustrating the architectural triad of lung histology: paired bronchiole and elastic pulmonary artery forming a bronchovascular bundle embedded within elastin-rich alveolar ducts and sacs.',
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/9/96/Normal_lung_-_Elastic_stain_%285568239985%29.jpg',
    fullResolutionUrl: 'https://upload.wikimedia.org/wikipedia/commons/9/96/Normal_lung_-_Elastic_stain_%285568239985%29.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Normal_lung_-_Elastic_stain_(5568239985).jpg',
    width: 2272,
    height: 1704,
    creator: 'Yale Rosen from USA',
    license: 'CC BY-SA 2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/2.0',
    attribution: 'Yale Rosen · Wikimedia Commons (CC BY-SA 2.0)',
    verificationStatus: 'source_verified',
    tissueIdentificationGuide:
      'Normal lung tissue displays a panoramic spongy architecture: small bronchioles travel alongside muscular branches of the pulmonary artery (bronchovascular bundle), surrounded by vast honeycomb fields of elastic alveolar ducts and alveoli.',
    keyMicroscopicStructures: [
      'Bronchovascular bundle (small airway paired with companion pulmonary artery)',
      'Black-stained elastic fiber network across alveolar walls and vessels',
      'Alveolar ducts leading into clusters of alveoli',
      'Interlobular connective tissue & lymphatic channels'
    ],
    histologicalCharacteristics: [
      'Elastic fibers inside alveolar walls enable passive elastic recoil during quiet expiration.',
      'Destruction of alveolar elastin by neutrophil elastase produces emphysematous air-space enlargement.'
    ],
    practicalExamPoints: [
      'In panoramic lung tissue slides, expect paired airway + companion artery surrounded by thin alveoli.',
      'Elastic stains highlight the black elastic laminae of pulmonary arteries alongside elastic networks of alveolar septa.'
    ],
    differentialFeatures: [
      {
        compareWith: 'Alveoli (High-Power)',
        distinguishingPoint:
          'Panoramic lung tissue combines bronchioles/arteries with alveoli; high-power alveolar slides focus specifically on interalveolar capillary septa.'
      }
    ],
    acceptedSpotAnswers: ['lung', 'lung tissue', 'pulmonary tissue', 'pulmonary parenchyma', 'lungs'],
    spottingCluePrompt:
      'Identify this whole-organ panoramic section demonstrating paired airway and elastic-walled pulmonary vessel embedded inside spongy alveolar parenchyma.',
    structures: [
      {
        id: 'lung_vessel',
        shortCode: '1',
        label: 'Pulmonary Artery Branch (Elastic Laminae)',
        tissueLayer: 'Bronchovascular Bundle',
        layerGroup: 'vascular_muscular',
        xPercent: 46,
        yPercent: 46,
        regionBox: { x: 32, y: 32, width: 26, height: 26 },
        definition: 'Muscular pulmonary arterial branch traveling adjacent to a conducting airway, outlined by dark elastic laminae.',
        location: 'Central vessel with dark black wavy elastic rings',
        diagnosticAppearance: 'Round thick-walled vessel with sharp black internal/external elastic lines.',
        functionRole: 'Delivers deoxygenated mixed venous blood to the alveolar capillary bed.'
      },
      {
        id: 'lung_airway',
        shortCode: '2',
        label: 'Companion Small Bronchiole / Duct',
        tissueLayer: 'Conducting Airway',
        layerGroup: 'epithelium_parenchyma',
        xPercent: 68,
        yPercent: 34,
        regionBox: { x: 56, y: 20, width: 24, height: 26 },
        definition: 'Intrapulmonary airway accompanying the pulmonary arterial branch.',
        location: 'Upper-right airway adjacent to the artery',
        diagnosticAppearance: 'Epithelium-lined airway lumen paired closely beside the artery.',
        functionRole: 'Routes inspired air into respiratory bronchioles and alveolar ducts.'
      },
      {
        id: 'lung_elastin_alv',
        shortCode: '3',
        label: 'Elastic Alveolar Ducts & Parenchyma',
        tissueLayer: 'Respiratory Zone',
        layerGroup: 'stroma_connective',
        xPercent: 25,
        yPercent: 70,
        regionBox: { x: 10, y: 54, width: 32, height: 32 },
        definition: 'Alveolar septa reinforced by dark elastic fibers allowing passive expiratory recoil.',
        location: 'Surrounding spongy honeycomb matrix',
        diagnosticAppearance: 'Delicate branching walls dotted with dark elastin threads around clear air cavities.',
        functionRole: 'Generates elastic recoil to expel tidal air during passive exhalation.',
        pharmaceuticalRelevance: 'α₁-antitrypsin deficiency leaves alveolar elastin vulnerable to neutrophil elastase, causing panacinar emphysema.'
      }
    ],
    spottingQuestions: [
      {
        id: 'lung_q1',
        difficulty: 'easy',
        questionKind: 'organ_spot',
        question: 'Which vessel consistently travels directly alongside bronchioles in the bronchovascular bundle?',
        options: ['Portal vein branch', 'Pulmonary artery branch', 'Inferior vena cava', 'Coronary sinus'],
        correctIndex: 1,
        explanation: 'Pulmonary artery branches accompany the bronchial tree centrally, whereas pulmonary veins run independently within interlobular septa.'
      },
      {
        id: 'lung_q2',
        difficulty: 'moderate',
        questionKind: 'theory',
        question: 'Quiet expiration at rest depends primarily on which histological component highlighted by elastic stains in lung tissue?',
        options: ['Hyaline cartilage rings', 'Alveolar septal elastic fiber network recoil', 'Parietal pleural bone', 'Goblet cell mucin'],
        correctIndex: 1,
        explanation: 'Stretched elastic fibers within alveolar walls and ducts passively recoil once inspiratory muscles relax.'
      },
      {
        id: 'lung_q3',
        difficulty: 'difficult',
        questionKind: 'theory',
        question: 'Unopposed neutrophil elastase destroying alveolar elastin fibers directly causes which chronic pulmonary pathology?',
        options: ['Pulmonary emphysema', 'Membranous nephropathy', 'Hepatic cirrhosis', 'Hashimoto thyroiditis'],
        correctIndex: 0,
        explanation: 'Proteolytic degradation of alveolar septal elastin destroys radial traction and enlarges air spaces, producing emphysema.'
      }
    ]
  }
];
