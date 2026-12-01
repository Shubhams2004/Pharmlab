import { AcademicSubjectResource } from '../visual-library/academicTypes';
import { VisualMediaItem } from '../visual-library/types';
import { CARDIOVASCULAR_RESPIRATORY_SPECIMENS } from './catalog/cardiovascularRespiratoryCatalog';
import { ENDOCRINE_LYMPHATIC_MSK_SPECIMENS } from './catalog/endocrineLymphaticMskCatalog';
import { URINARY_NERVOUS_SPECIMENS } from './catalog/urinaryNervousCatalog';
import { DIGESTIVE_HISTOLOGY_SPECIMENS } from './digestiveHistologyCatalog';
import {
  DigestiveHistologySpecimen,
  HistologySystemId,
  HistologySystemMeta,
  TissueComparisonPreset
} from './types';

export const HISTOLOGY_SYSTEM_META: HistologySystemMeta[] = [
  {
    id: 'digestive',
    label: 'Digestive System',
    shortLabel: 'Digestive',
    description: 'Alimentary canal wall layers, gastric pits, hepatic lobules, pancreas, and intestinal villi/crypts.',
    studyTopicId: 'topic_digestive_system',
    studySubjectCode: 'BP104T'
  },
  {
    id: 'cardiovascular',
    label: 'Cardiovascular System',
    shortLabel: 'Cardiovascular',
    description: 'Elastic & muscular arteries, venous wall, capillary ultrastructure, and branching myocardium.',
    studyTopicId: 'topic_cardiovascular_system',
    studySubjectCode: 'BP104T'
  },
  {
    id: 'respiratory',
    label: 'Respiratory System',
    shortLabel: 'Respiratory',
    description: 'Conducting airways from trachea and intrapulmonary bronchi down to bronchioles and alveoli.',
    studyTopicId: 'topic_respiratory_system',
    studySubjectCode: 'BP104T'
  },
  {
    id: 'urinary',
    label: 'Urinary System',
    shortLabel: 'Urinary',
    description: 'Renal cortex glomeruli, medullary collecting ducts, tubular cuboidal rings, and bladder urothelium.',
    studyTopicId: 'topic_urinary_system',
    studySubjectCode: 'BP104T'
  },
  {
    id: 'nervous',
    label: 'Nervous System',
    shortLabel: 'Nervous',
    description: 'Multipolar neurons, spinal cord horns, cerebellar Purkinje folia, neocortex, and peripheral nerves.',
    studyTopicId: 'topic_nervous_system',
    studySubjectCode: 'BP104T'
  },
  {
    id: 'endocrine',
    label: 'Endocrine System',
    shortLabel: 'Endocrine',
    description: 'Thyroid colloid follicles, parathyroid chief/oxyphil cords, adrenal cortex-medulla, and anterior pituitary.',
    studyTopicId: 'topic_endocrine_system',
    studySubjectCode: 'BP104T'
  },
  {
    id: 'lymphatic',
    label: 'Lymphatic & Immune System',
    shortLabel: 'Lymphatic',
    description: 'Lymph node sinuses/follicles, splenic red & white pulp, thymic Hassall corpuscles, and tonsils.',
    studyTopicId: 'topic_lymphatic_system',
    studySubjectCode: 'BP104T'
  },
  {
    id: 'musculoskeletal',
    label: 'Musculoskeletal System',
    shortLabel: 'Musculoskeletal',
    description: 'Haversian compact bone, trabecular spongy bone, skeletal/smooth muscle, and hyaline/elastic cartilage.',
    studyTopicId: 'topic_musculoskeletal_system',
    studySubjectCode: 'BP104T'
  }
];

export const HISTOLOGY_SYSTEM_BY_ID: Record<HistologySystemId, HistologySystemMeta> =
  Object.fromEntries(HISTOLOGY_SYSTEM_META.map((m) => [m.id, m])) as Record<
    HistologySystemId,
    HistologySystemMeta
  >;

const NORMALIZED_DIGESTIVE_SPECIMENS: DigestiveHistologySpecimen[] =
  DIGESTIVE_HISTOLOGY_SPECIMENS.map((spec) => ({
    ...spec,
    systemId: spec.systemId || 'digestive',
    systemLabel: spec.systemLabel || 'Digestive System',
    difficulty: spec.difficulty || 'easy',
    studyTopicId: spec.studyTopicId || 'topic_digestive_system',
    studySubjectCode: spec.studySubjectCode || 'BP104T'
  }));

export const EXPANDED_NEW_SPECIMENS: DigestiveHistologySpecimen[] = [
  ...CARDIOVASCULAR_RESPIRATORY_SPECIMENS,
  ...URINARY_NERVOUS_SPECIMENS,
  ...ENDOCRINE_LYMPHATIC_MSK_SPECIMENS
];

export const ALL_HISTOLOGY_SPECIMENS: DigestiveHistologySpecimen[] = [
  ...NORMALIZED_DIGESTIVE_SPECIMENS,
  ...EXPANDED_NEW_SPECIMENS
];

export const ALL_HISTOLOGY_BY_ID: Record<string, DigestiveHistologySpecimen> = Object.fromEntries(
  ALL_HISTOLOGY_SPECIMENS.map((s) => [s.id, s])
);

export const TISSUE_COMPARISON_PRESETS: TissueComparisonPreset[] = [
  {
    id: 'cmp_artery_vs_vein',
    title: 'Artery vs Vein',
    subtitle: 'High-pressure arterial recoil & resistance vs low-pressure venous capacitance wall',
    leftSpecimenId: 'hist_artery',
    rightSpecimenId: 'hist_vein',
    rows: [
      {
        criterion: 'Tissue Architecture',
        leftValue: 'Round, thick rigid wall retaining a circular lumen; Tunica Media dominates total wall thickness.',
        rightValue: 'Wider, compressible wall with thinner circular media; Tunica Adventitia is the thickest tunic.'
      },
      {
        criterion: 'Cell Arrangement',
        leftValue: 'Concentric alternating elastic lamellae and helical/circular vascular smooth muscle layers.',
        rightValue: 'Sparse circular smooth muscle media; large veins feature longitudinal smooth muscle bundles in adventitia.'
      },
      {
        criterion: 'Identifying Microscopic Features',
        leftValue: 'Prominent scalloped Internal Elastic Lamina (highlighted black on elastic stain) and thick elastic media.',
        rightValue: 'Absent or indistinct internal elastic lamina; broad collagenous adventitia with longitudinal muscle islands and vasa vasorum.'
      },
      {
        criterion: 'Function',
        leftValue: 'Conducts high-pressure oxygenated blood (~120/80 mmHg), dampens pulse surge (aorta), and regulates resistance.',
        rightValue: 'Returns low-pressure venous blood (~5–15 mmHg) to the heart and stores ~65% of circulating blood volume.'
      },
      {
        criterion: 'Practical Exam Clues',
        leftValue: 'Media thicker than adventitia + crisp wavy elastic fibers/IEL = Artery.',
        rightValue: 'Adventitia thicker than media + longitudinal muscle bundles in outer wall = Large Vein.'
      }
    ],
    examTakeaway:
      'Compare Tunica Media vs Tunica Adventitia thickness: Media > Adventitia identifies an artery, whereas Adventitia > Media (with longitudinal smooth muscle in IVC) identifies a large vein.',
    comparisonQuestions: [
      {
        id: 'cmp_av_q1',
        difficulty: 'easy',
        questionKind: 'comparison',
        question: 'In side-by-side vascular histology, which tunic ratio immediately distinguishes a large vein from an elastic artery?',
        options: [
          'Tunica intima is thicker than media in arteries',
          'Tunica adventitia is thicker than tunica media in large veins, whereas tunica media dominates in arteries',
          'Veins contain hyaline cartilage in the media',
          'Arteries lack endothelial cells'
        ],
        correctIndex: 1,
        explanation:
          'Arteries rely on a dominant elastic/muscular tunica media to withstand systolic pressure, whereas large veins possess a thin media and thick muscular adventitia.'
      },
      {
        id: 'cmp_av_q2',
        difficulty: 'moderate',
        questionKind: 'comparison',
        question: 'Which pharmacological agent class selectively venodilates systemic veins over resistance arteries at low clinical doses to decrease cardiac preload?',
        options: ['Organic nitrates (e.g., nitroglycerin)', 'Vasopressin', 'Norepinephrine', 'Ergotamine'],
        correctIndex: 0,
        explanation:
          'Low-dose nitroglycerin preferentially relaxes venous smooth muscle, increasing venous capacitance and reducing ventricular preload.'
      }
    ]
  },
  {
    id: 'cmp_skeletal_vs_smooth_vs_cardiac',
    title: 'Skeletal vs Smooth vs Cardiac Muscle',
    subtitle: 'Three human muscle types compared by striations, branching, and nuclear placement',
    leftSpecimenId: 'hist_skeletal_muscle',
    rightSpecimenId: 'hist_cardiac_muscle',
    additionalSpecimenIds: ['hist_smooth_muscle'],
    rows: [
      {
        criterion: 'Tissue Architecture',
        leftValue: 'Long, parallel, unbranched cylindrical syncytial fibers bundled into perimysial fascicles.',
        rightValue: 'Branching anastomosing myocardial fibers forming a 3D electrical syncytium (compare Smooth Muscle: tight overlapping spindle sheets).'
      },
      {
        criterion: 'Cell Arrangement',
        leftValue: 'Multinucleated fibers with nuclei flattened strictly along the subsarcolemmal periphery.',
        rightValue: 'Single (or binucleated) central oval nuclei surrounded by pale perinuclear halos (Smooth: single central cigar nucleus in tapered spindle cells).'
      },
      {
        criterion: 'Identifying Microscopic Features',
        leftValue: 'Crisp transverse A/I sarcomeric striations + multiple peripheral nuclei + zero intercalated discs.',
        rightValue: 'Cross-striations + Y-shaped fiber branching + dark step-like Intercalated Discs (Smooth: zero striations, uniform pink spindles).'
      },
      {
        criterion: 'Function',
        leftValue: 'Rapid voluntary posture & locomotion via somatic motor neurons (Nm nicotinic receptors).',
        rightValue: 'Continuous involuntary rhythmic cardiac pumping driven by SA node autorhythmicity (Smooth: slow tonic visceral/vascular peristalsis).'
      },
      {
        criterion: 'Practical Exam Clues',
        leftValue: 'Striated + Unbranched + Peripheral nuclei = Skeletal Muscle.',
        rightValue: 'Striated + Branched + Central nucleus + Intercalated discs = Cardiac (Swap right slide to Smooth Muscle to view zero striations).'
      }
    ],
    examTakeaway:
      'Use the 3-step muscle decision tree: Striations present? If NO → Smooth Muscle. If YES, branching + intercalated discs + central nuclei → Cardiac; unbranched + peripheral multiple nuclei → Skeletal.',
    comparisonQuestions: [
      {
        id: 'cmp_musc_q1',
        difficulty: 'easy',
        questionKind: 'comparison',
        question: 'Which combination uniquely identifies cardiac muscle over both skeletal and smooth muscle?',
        options: [
          'Unbranched striated fibers with peripheral nuclei',
          'Branching striated fibers with central nuclei and intercalated discs',
          'Non-striated spindle fibers with peripheral nuclei',
          'Multinucleated cylinders lacking T-tubules'
        ],
        correctIndex: 1,
        explanation:
          'Only cardiac muscle combines sarcomeric striations with branching fibers, central nuclei, and step-like intercalated discs.'
      },
      {
        id: 'cmp_musc_q2',
        difficulty: 'moderate',
        questionKind: 'comparison',
        question: 'Which Ca²⁺-binding regulatory protein initiates cross-bridge cycling in smooth muscle versus skeletal/cardiac muscle?',
        options: [
          'Calmodulin in smooth muscle vs Troponin C in skeletal & cardiac muscle',
          'Troponin C in smooth muscle vs Calmodulin in skeletal muscle',
          'Actinin in cardiac muscle only',
          'Titin in all three'
        ],
        correctIndex: 0,
        explanation:
          'Smooth muscle lacks troponin and relies on Ca²⁺-calmodulin activating MLCK; striated skeletal and cardiac muscle use troponin–tropomyosin.'
      }
    ]
  },
  {
    id: 'cmp_skeletal_vs_smooth',
    title: 'Skeletal vs Smooth Muscle',
    subtitle: 'Voluntary striated cylinders vs involuntary non-striated visceral spindle sheets',
    leftSpecimenId: 'hist_skeletal_muscle',
    rightSpecimenId: 'hist_smooth_muscle',
    rows: [
      {
        criterion: 'Tissue Architecture',
        leftValue: 'Thick parallel unbranched cylindrical fibers organized by epimysium, perimysium, and endomysium.',
        rightValue: 'Compact interlocking sheets/layers of tapered fusiform (spindle-shaped) cells.'
      },
      {
        criterion: 'Cell Arrangement',
        leftValue: 'Large syncytia containing dozens of peripheral nuclei per fiber segment.',
        rightValue: 'Mononucleated discrete cells with staggered overlap and gap junctions (visceral unitary smooth muscle).'
      },
      {
        criterion: 'Identifying Microscopic Features',
        leftValue: 'Prominent A & I sarcomeric cross-striations + peripheral flattened nuclei.',
        rightValue: 'Complete absence of cross-striations + single central blunt-ended cigar nucleus per cell.'
      },
      {
        criterion: 'Function',
        leftValue: 'Fast twitch or postural voluntary contraction via Troponin–Tropomyosin + SR triads.',
        rightValue: 'Sustained energy-saving tonic contraction via Ca²⁺-Calmodulin–MLCK across gut, bronchi, bladder, and arteries.'
      },
      {
        criterion: 'Practical Exam Clues',
        leftValue: 'Look for transverse zebra stripes and edge-hugging nuclei.',
        rightValue: 'Look for smooth uniform pink flowing sheets with centered oval cigar nuclei.'
      }
    ],
    examTakeaway:
      'Skeletal muscle displays crisp cross-striations and peripheral nuclei; smooth muscle lacks striations completely and houses a single central cigar-shaped nucleus.',
    comparisonQuestions: [
      {
        id: 'cmp_sksm_q1',
        difficulty: 'easy',
        questionKind: 'comparison',
        question: 'How does nuclear morphology differ between longitudinal skeletal muscle and smooth muscle?',
        options: [
          'Skeletal muscle has multiple peripheral nuclei; smooth muscle has one central cigar-shaped nucleus per cell',
          'Smooth muscle is multinucleated; skeletal has one central nucleus',
          'Both are anucleate',
          'Both have intercalated discs'
        ],
        correctIndex: 0,
        explanation:
          'Skeletal muscle syncytia have peripheral subsarcolemmal nuclei; smooth muscle cells each have a single central elongated nucleus.'
      }
    ]
  },
  {
    id: 'cmp_compact_vs_spongy_bone',
    title: 'Compact vs Spongy Bone',
    subtitle: 'Cortical Haversian osteons vs cancellous trabecular scaffold & marrow spaces',
    leftSpecimenId: 'hist_compact_bone',
    rightSpecimenId: 'hist_spongy_bone',
    rows: [
      {
        criterion: 'Tissue Architecture',
        leftValue: 'Solid, dense outer cortical shell built from tightly packed cylindrical Osteons (Haversian systems).',
        rightValue: 'Open 3D latticework of branching bony Trabeculae enclosing interconnected Bone Marrow cavities.'
      },
      {
        criterion: 'Cell Arrangement',
        leftValue: 'Osteocytes arranged in concentric circular rings around central vascular Haversian canals.',
        rightValue: 'Osteocytes scattered along parallel lamellar trabeculae; osteoblasts/osteoclasts line trabecular surfaces facing marrow.'
      },
      {
        criterion: 'Identifying Microscopic Features',
        leftValue: 'Bullseye concentric lamellae, dark central Haversian canals, Volkmann perforating canals, and radiating canaliculi.',
        rightValue: 'Irregular eosinophilic trabecular struts lacking central Haversian canals, surrounded by adipose & hematopoietic marrow.'
      },
      {
        criterion: 'Function',
        leftValue: 'Maximizes bending, torsional, and axial compressive strength in long-bone shafts (diaphyses).',
        rightValue: 'Absorbs multidirectional shock in epiphyses/vertebrae while housing hematopoiesis and rapid Ca²⁺ turnover.'
      },
      {
        criterion: 'Practical Exam Clues',
        leftValue: 'Target-like concentric tree rings = Compact (Cortical) Bone.',
        rightValue: 'Pink branching coral-like beams inside red/fatty marrow = Spongy (Trabecular) Bone.'
      }
    ],
    examTakeaway:
      'Compact bone relies on central Haversian canals + canaliculi because osteocytes lie deep in dense mineral; spongy trabeculae sit bathed next to marrow sinusoids and have no Haversian systems.',
    comparisonQuestions: [
      {
        id: 'cmp_bone_q1',
        difficulty: 'moderate',
        questionKind: 'comparison',
        question: 'Why does spongy bone lack concentric Haversian systems (osteons)?',
        options: [
          'Spongy bone contains chondrocytes instead of osteocytes',
          'Thin trabeculae lie directly adjacent to vascular bone marrow, allowing diffusion through canaliculi without Haversian canals',
          'Spongy bone is completely unmineralized',
          'Only compact bone contains Type I collagen'
        ],
        correctIndex: 1,
        explanation:
          'Trabecular osteocytes lie within ~100–200 µm of marrow blood vessels and receive nutrients via canaliculi without requiring central Haversian canals.'
      }
    ]
  },
  {
    id: 'cmp_thyroid_vs_adrenal',
    title: 'Thyroid vs Adrenal Gland',
    subtitle: 'Colloid-filled follicular spheres vs layered steroidogenic cortex & catecholamine medulla',
    leftSpecimenId: 'hist_thyroid_gland',
    rightSpecimenId: 'hist_adrenal_gland',
    rows: [
      {
        criterion: 'Tissue Architecture',
        leftValue: 'Uniform lobules composed entirely of spherical hollow Follicles without cortex/medulla zoning.',
        rightValue: 'Encapsulated bi-compartmental organ: outer layered Steroid Cortex (3 zones) + inner vascular Medulla.'
      },
      {
        criterion: 'Cell Arrangement',
        leftValue: 'Simple cuboidal thyrocytes arranged as spherical rings around colloid; parafollicular C-cells sit basally.',
        rightValue: 'Zona glomerulosa (arches), Zona fasciculata (long pale radial cords), Zona reticularis (nets), Medulla (chromaffin clusters).'
      },
      {
        criterion: 'Identifying Microscopic Features',
        leftValue: 'Bright pink homogeneous extracellular Thyroglobulin Colloid filling spherical lumens.',
        rightValue: 'Foamy lipid-laden spongiocytes in radial fasciculata cords transitioning into dark basophilic medullary chromaffin nests.'
      },
      {
        criterion: 'Function',
        leftValue: 'Extracellular storage and TSH-stimulated release of T₃/T₄ (metabolic rate) plus calcitonin (C-cells).',
        rightValue: 'Cortex synthesizes aldosterone, cortisol, and adrenal androgens on demand; medulla secretes epinephrine/norepinephrine.'
      },
      {
        criterion: 'Practical Exam Clues',
        leftValue: 'Pink colloid-filled spheres = Thyroid Gland.',
        rightValue: 'Foamy radial cortical cords + central basophilic medulla with large veins = Adrenal Gland.'
      }
    ],
    examTakeaway:
      'Thyroid is the ONLY human endocrine gland storing hormone extracellularly inside spherical colloid follicles; adrenal stores lipid cholesterol precursors inside foamy cortical cells around a chromaffin medulla.',
    comparisonQuestions: [
      {
        id: 'cmp_endo_q1',
        difficulty: 'easy',
        questionKind: 'comparison',
        question: 'Which endocrine organ uniquely stores several months of hormone extracellularly inside follicular lumens?',
        options: ['Adrenal cortex', 'Thyroid gland', 'Anterior pituitary', 'Parathyroid gland'],
        correctIndex: 1,
        explanation:
          'Only the thyroid gland organizes secretory cells into follicles storing extracellular iodinated thyroglobulin colloid.'
      }
    ]
  },
  {
    id: 'cmp_cerebrum_vs_cerebellum',
    title: 'Cerebral Cortex vs Cerebellum',
    subtitle: '6-layer pyramidal neocortical gyri vs 3-layer Purkinje cerebellar folia',
    leftSpecimenId: 'hist_cerebral_cortex',
    rightSpecimenId: 'hist_cerebellum',
    rows: [
      {
        criterion: 'Tissue Architecture',
        leftValue: 'Broad folded gyri with a thick outer 6-layered gray cortex over inner white matter.',
        rightValue: 'Tight leaf-like folia with a sharp 3-layered cortex surrounding a central white matter core (arbor vitae).'
      },
      {
        criterion: 'Cell Arrangement',
        leftValue: 'Six overlapping layers (I–VI) dominated by triangular Pyramidal projection neurons and stellate interneurons.',
        rightValue: 'Three crisp layers: outer sparse Molecular layer, single monolayer of giant Purkinje flasks, inner densely stippled Granular layer.'
      },
      {
        criterion: 'Identifying Microscopic Features',
        leftValue: 'Gradual cortical transition lacking Purkinje rows or hyperdense blue granular carpets; Betz pyramidal cells in Layer V.',
        rightValue: 'Unmistakable single row of pear-shaped Purkinje neurons with sweeping dendritic fans above a dense dark granular band.'
      },
      {
        criterion: 'Function',
        leftValue: 'Conscious sensory integration, cognition, memory, language, and voluntary motor initiation.',
        rightValue: 'Subconscious coordination of balance, posture, muscle tone, and smooth motor error correction.'
      },
      {
        criterion: 'Practical Exam Clues',
        leftValue: 'Smooth 6-layer gray ribbon + LFB+ white core without Purkinje row = Cerebral Cortex.',
        rightValue: '3 crisp alternating layers + single-file giant Purkinje cells = Cerebellum.'
      }
    ],
    examTakeaway:
      'Check the cortical-layer count immediately: a dramatic single-file Purkinje cell row sandwiched between pale molecular and hyperdense granular layers identifies the Cerebellum.',
    comparisonQuestions: [
      {
        id: 'cmp_brain_q1',
        difficulty: 'moderate',
        questionKind: 'comparison',
        question: 'Which neuron population forms the middle single-cell monolayer diagnostic of cerebellar folia?',
        options: ['Betz pyramidal cells', 'Purkinje cells', 'Bipolar retinal cells', 'Schwann cells'],
        correctIndex: 1,
        explanation:
          'Large flask-shaped GABAergic Purkinje neurons sit in a single row between the cerebellar molecular and granule cell layers.'
      }
    ]
  },
  {
    id: 'cmp_kidney_cortex_vs_medulla',
    title: 'Kidney Cortex vs Kidney Medulla',
    subtitle: 'Glomerular filtration corpuscles & convoluted tubules vs collecting ducts & countercurrent loops',
    leftSpecimenId: 'hist_kidney_cortex',
    rightSpecimenId: 'hist_kidney_medulla',
    rows: [
      {
        criterion: 'Tissue Architecture',
        leftValue: 'Outer granular cortical labyrinth packed with round glomeruli and tortuous coiled tubules.',
        rightValue: 'Inner striated renal pyramid composed exclusively of parallel straight ducts, Loops of Henle, and vasa recta.'
      },
      {
        criterion: 'Cell Arrangement',
        leftValue: 'Podocyte/endothelial capillary tufts inside Bowman’s capsule; eosinophilic brush-bordered PCTs outnumber paler DCTs.',
        rightValue: 'Wide pale Collecting Ducts with distinct lateral cell borders mixed with tiny squamous thin Loops of Henle and RBC-filled vasa recta.'
      },
      {
        criterion: 'Identifying Microscopic Features',
        leftValue: 'Spherical Renal Corpuscles (glomeruli + white Bowman urinary crescent space) — present ONLY in cortex.',
        rightValue: 'Complete ABSENCE of glomeruli; crisp lateral cell boundaries on wide pale collecting ducts + countercurrent capillaries.'
      },
      {
        criterion: 'Function',
        leftValue: 'Glomerular ultrafiltration (~125 mL/min GFR), ~65% bulk iso-osmotic PCT reabsorption, organic drug secretion, and thiazide Na⁺ uptake.',
        rightValue: 'Countercurrent medullary hypertonicity (NKCC2 loop diuretic target) and ADH/aquaporin-2 final urine concentration.'
      },
      {
        criterion: 'Practical Exam Clues',
        leftValue: 'If glomeruli are visible → Kidney Cortex.',
        rightValue: 'Zero glomeruli + wide pale collecting ducts + tiny thin loops/vasa recta → Kidney Medulla.'
      }
    ],
    examTakeaway:
      'Glomeruli are the instant dividing line: Renal Corpuscles appear strictly in the Kidney Cortex, whereas the Kidney Medulla shows straight parallel collecting ducts, Loops of Henle, and vasa recta.',
    comparisonQuestions: [
      {
        id: 'cmp_kid_q1',
        difficulty: 'easy',
        questionKind: 'comparison',
        question: 'A renal biopsy shows wide pale collecting ducts with distinct cell borders, squamous thin loops, and vasa recta, but ZERO glomeruli. Which zone was sampled?',
        options: ['Renal cortex', 'Renal medulla', 'Urinary bladder urothelium', 'Renal capsule'],
        correctIndex: 1,
        explanation:
          'Glomeruli reside strictly in the cortex; absence of glomeruli alongside collecting ducts and thin Loops of Henle confirms Renal Medulla.'
      }
    ]
  },
  {
    id: 'cmp_trachea_vs_bronchus',
    title: 'Trachea vs Bronchus vs Bronchiole',
    subtitle: 'Conducting airway wall progression from C-ring cartilage to smooth-muscle bronchioles',
    leftSpecimenId: 'hist_trachea',
    rightSpecimenId: 'hist_bronchus',
    additionalSpecimenIds: ['hist_bronchioles'],
    rows: [
      {
        criterion: 'Tissue Architecture',
        leftValue: 'Extrathoracic/central tube supported by broad C-shaped hyaline cartilage rings; NO surrounding lung alveoli.',
        rightValue: 'Intrapulmonary airway embedded inside alveolar parenchyma with irregular broken cartilage plates (swap right to Bronchiole: zero cartilage).'
      },
      {
        criterion: 'Cell Arrangement',
        leftValue: 'Pseudostratified ciliated columnar epithelium + goblet cells + dense submucosal seromucous glands.',
        rightValue: 'Folded respiratory epithelium encircled by a complete smooth muscle ring + seromucous glands (Bronchiole: simple ciliated/Club cuboidal cells).'
      },
      {
        criterion: 'Identifying Microscopic Features',
        leftValue: 'Continuous curved hyaline cartilage bar + perichondrium + posterior trachealis gap.',
        rightValue: 'Discontinuous hyaline cartilage islands + spiral smooth muscle inside spongy alveoli (Bronchiole: wavy star lumen + thick smooth muscle, NO cartilage/glands).'
      },
      {
        criterion: 'Function',
        leftValue: 'Main high-velocity air conduit with mucociliary particulate clearance.',
        rightValue: 'Distributes air to pulmonary lobes/segments; smooth muscle regulates airway caliber in asthma/COPD.'
      },
      {
        criterion: 'Practical Exam Clues',
        leftValue: 'Broad single C-ring cartilage without alveoli = Trachea.',
        rightValue: 'Cartilage plates inside alveoli = Bronchus; NO cartilage + NO glands inside alveoli = Bronchiole.'
      }
    ],
    examTakeaway:
      'Follow the airway cartilage rule down the respiratory tree: continuous C-ring (Trachea) → broken cartilage plates inside alveoli (Bronchus) → zero cartilage & zero glands with thick smooth muscle (Bronchiole).',
    comparisonQuestions: [
      {
        id: 'cmp_air_q1',
        difficulty: 'moderate',
        questionKind: 'comparison',
        question: 'Which airway transition marks the histological boundary from an intrapulmonary bronchus to a bronchiole?',
        options: [
          'Appearance of stratified squamous epithelium',
          'Complete disappearance of hyaline cartilage plates and submucosal glands',
          'Appearance of C-shaped cartilage rings',
          'Replacement of smooth muscle by bone'
        ],
        correctIndex: 1,
        explanation:
          'When intrapulmonary airways lose all hyaline cartilage plates and submucosal seromucous glands, they transition from bronchi into bronchioles.'
      }
    ]
  }
];

export const TISSUE_COMPARISON_BY_ID: Record<string, TissueComparisonPreset> = Object.fromEntries(
  TISSUE_COMPARISON_PRESETS.map((p) => [p.id, p])
);

export function toExpandedVisualMediaItems(): VisualMediaItem[] {
  return EXPANDED_NEW_SPECIMENS.map((spec) => ({
    id: spec.visualId,
    title: `${spec.organName} Histology — ${spec.tissueName.split('—')[1]?.trim() || spec.tissueName}`,
    caption: `${spec.stain} · ${spec.magnificationNote}`,
    description: spec.tissueIdentificationGuide,
    category: 'microscopy',
    academicDomain: 'histology_microscopy',
    subjectId: spec.subjectId,
    departments: ['anatomy'],
    topics: [
      spec.organName.toLowerCase(),
      spec.scientificName.toLowerCase(),
      spec.systemLabel?.toLowerCase() || 'histology',
      'histology',
      'microscopy',
      ...spec.structures.map((st) => st.label.toLowerCase())
    ],
    experiments: ['Exp 1', 'Exp 2', 'Exp 3'],
    equipment: ['Compound Microscope', 'Histological Slide'],
    tags: [
      'histology',
      spec.systemId || 'anatomy',
      spec.organName.toLowerCase(),
      spec.stain.toLowerCase(),
      'BP104T',
      'BP109P'
    ],
    sourceType: 'built-in',
    sourceName: 'Wikimedia Commons (Verified Histology)',
    sourceUrl: spec.sourceUrl,
    creator: spec.creator,
    license: spec.license,
    attribution: spec.attribution,
    mimeType: 'image/jpeg',
    width: spec.width,
    height: spec.height,
    fileSize: 0,
    assetUrl: spec.imageUrl,
    remoteUrl: spec.fullResolutionUrl,
    hasLocalBlob: false,
    createdAt: 1731000000000 + spec.orderIndex,
    updatedAt: 1731000000000 + spec.orderIndex
  }));
}

export function toExpandedAcademicSubjects(): Record<string, AcademicSubjectResource> {
  const map: Record<string, AcademicSubjectResource> = {};
  for (const spec of EXPANDED_NEW_SPECIMENS) {
    map[spec.subjectId] = {
      id: spec.subjectId,
      domain: 'histology_microscopy',
      defaultCategory: 'microscopy',
      departments: ['anatomy'],
      identification: {
        primaryName: `${spec.organName} Histological Section`,
        scientificOrChemicalName: spec.scientificName,
        commonNames: [spec.organName, spec.tissueName],
        classification: `${spec.systemLabel || 'Human'} Histology (${spec.stain})`,
        taxonomyOrCode: 'BP104T / BP109P Histology Atlas'
      },
      definition: spec.tissueIdentificationGuide,
      introduction: spec.specimenScopeNote,
      histologyProfile: {
        tissueOrSpecimen: spec.tissueName,
        structuralCharacteristics: spec.histologicalCharacteristics,
        importantRegions: spec.keyMicroscopicStructures
      },
      pharmaceuticalSignificance: spec.structures
        .map((s) => s.pharmaceuticalRelevance)
        .filter((v): v is string => Boolean(v)),
      examKeyPoints: spec.practicalExamPoints,
      mcqs: spec.spottingQuestions.map((q) => ({
        id: q.id,
        question: q.question,
        options: q.options,
        correctIndex: q.correctIndex,
        explanation: q.explanation
      })),
      relatedTopics: [spec.systemLabel || 'Histology', 'Primary Tissues & Microscopy'],
      relatedSubjectIds: ['subj_compound_microscope'],
      pharmaLabLinks: [
        {
          id: `link_${spec.id}_lab`,
          moduleId: 'histology',
          tab: spec.id,
          label: `Open ${spec.organName} in Virtual Microscope`,
          kind: 'simulator',
          description: 'Inspect verified micrograph with optical captures, layer pins, and spotting practice.'
        },
        {
          id: `link_${spec.id}_anat`,
          moduleId: 'anatomy',
          tab: 'explorer',
          label: `${spec.organName} in Anatomy Explorer`,
          kind: 'topic',
          description: 'Review gross anatomy, physiology, and pharmacology alongside tissue sections.'
        }
      ],
      equipmentNames: ['Compound Microscope'],
      drugNames: [],
      diseaseNames: [],
      textbookKeywords: [
        spec.organName.toLowerCase(),
        spec.scientificName.toLowerCase(),
        'histology',
        spec.systemId || 'anatomy'
      ],
      searchKeywords: [
        spec.organName.toLowerCase(),
        ...spec.acceptedSpotAnswers,
        ...spec.structures.map((s) => s.label.toLowerCase())
      ],
      annotations: spec.structures,
      references: [
        {
          title: `${spec.organName} Micrograph — ${spec.creator}`,
          sourceType: 'open-access',
          citation: `${spec.attribution}. Original Wikimedia Commons record (${spec.stain}).`,
          url: spec.sourceUrl,
          reliabilityNote: `Verified permissive open license (${spec.license}).`
        },
        {
          title: 'Ross & Wilson Anatomy and Physiology / Tortora Principles of Anatomy & Physiology',
          sourceType: 'textbook',
          citation: 'BP104T Official Reference Textbooks — Organ-System Microscopic Histology'
        }
      ],
      contentStatus: 'verified-curriculum',
      accuracyNotes: `${spec.specimenScopeNote} Coordinates mapped directly against inspected micrograph (${spec.width}×${spec.height}).`
    };
  }
  return map;
}
