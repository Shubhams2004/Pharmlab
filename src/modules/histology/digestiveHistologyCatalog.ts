import { AcademicSubjectResource } from '../visual-library/academicTypes';
import { VisualMediaItem } from '../visual-library/types';
import { DigestiveHistologySpecimen } from './types';

export const DIGESTIVE_HISTOLOGY_SPECIMENS: DigestiveHistologySpecimen[] = [
  // =========================================================================
  // 1. ESOPHAGUS
  // =========================================================================
  {
    id: 'hist_esophagus',
    orderIndex: 1,
    visualId: 'builtin_hist_esophagus',
    subjectId: 'subj_hist_esophagus',
    anatomyCatalogId: 'anat_25_esophagus',
    organName: 'Esophagus',
    scientificName: 'Oesophagus',
    regionGroup: 'upper_gi',
    tissueName: 'Esophageal Wall — Mucosa, Submucosal Glands & Muscularis Externa (Transverse Section)',
    stain: 'H&E-type Histological Section (Eosin-dominant full-wall preparation)',
    magnificationNote: 'Low-power full-wall transverse section (panoramic overview)',
    specimenScopeNote:
      'Complete transverse wall preparation demonstrating the folded lumen, stratified squamous epithelium, submucosal mucous glands, thick muscularis externa, and outer adventitia. Secondary high-power H&E slide highlights epithelial papillae and lamina propria.',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/c/c0/Esophagus_SEC_%D0%9F%D0%B8%D1%89%D0%B5%D0%B2%D0%BE%D0%B4.jpg',
    fullResolutionUrl:
      'https://upload.wikimedia.org/wikipedia/commons/c/c0/Esophagus_SEC_%D0%9F%D0%B8%D1%89%D0%B5%D0%B2%D0%BE%D0%B4.jpg',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Esophagus_SEC_%D0%9F%D0%B8%D1%89%D0%B5%D0%B2%D0%BE%D0%B4.jpg',
    width: 1280,
    height: 1024,
    creator: 'Molecularu',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
    attribution: 'Molecularu · Wikimedia Commons (CC BY-SA 4.0)',
    verificationStatus: 'source_verified',
    tissueIdentificationGuide:
      'Recognize the esophagus immediately by a scalloped/stellate collapsed lumen lined by thick non-keratinized stratified squamous epithelium, pale mucous-secreting esophageal glands proper inside the submucosa, a thick two-layered muscularis externa, and an outer fibrous adventitia (rather than serosa over most of its length).',
    keyMicroscopicStructures: [
      'Non-keratinized stratified squamous epithelium lining a folded/stellate lumen',
      'Lamina propria with connective tissue papillae and thick longitudinal muscularis mucosae',
      'Submucosa containing pale-staining tubuloacinar esophageal mucous glands proper',
      'Muscularis externa (inner circular & outer longitudinal; skeletal → mixed → smooth transition)',
      'Outer fibrous adventitia (thoracic esophagus lacks serosa)'
    ],
    histologicalCharacteristics: [
      'Surface epithelium is multi-layered protective stratified squamous (non-keratinized in humans), contrasting sharply with the abrupt transition to simple columnar epithelium at the gastroesophageal junction (Z-line).',
      'Submucosa contains compound tubuloalveolar mucous glands (esophageal glands proper) whose ducts pierce the muscularis mucosae to lubricate bolus passage.',
      'Muscularis externa composition varies by anatomical third: upper third striated skeletal muscle, middle third mixed skeletal and smooth muscle, lower third smooth muscle.',
      'Covered externally by loose fibrovascular adventitia blending into mediastinal tissue (unlike intraperitoneal GI organs covered by mesothelial serosa).'
    ],
    practicalExamPoints: [
      'Key spotting feature: Thick stratified squamous epithelium + submucosal mucous glands + star-shaped collapsed lumen.',
      'Only two GI organs routinely display submucosal glands: Esophagus (esophageal glands proper) and Duodenum (Brunner’s glands)—distinguished instantly by epithelium (stratified squamous vs simple columnar villi).',
      'Clinical link: Acid reflux (GERD) replaces normal stratified squamous epithelium with intestinal-type columnar epithelium containing goblet cells (Barrett’s esophagus).'
    ],
    differentialFeatures: [
      {
        compareWith: 'Stomach',
        distinguishingPoint:
          'Esophagus has stratified squamous epithelium and submucosal mucous glands; Stomach has simple columnar foveolar epithelium, gastric pits, and mucosal oxyntic glands.'
      },
      {
        compareWith: 'Duodenum',
        distinguishingPoint:
          'Both have submucosal mucous glands, but Duodenum has finger/leaf-like intestinal villi with goblet cells whereas Esophagus has flat/folded stratified squamous epithelium.'
      }
    ],
    acceptedSpotAnswers: ['esophagus', 'oesophagus', 'gullet', 'esophageal wall'],
    spottingCluePrompt:
      'Identify the GI organ exhibiting a star-shaped collapsed lumen, thick stratified squamous surface lining, pale submucosal mucous acini, and an outer fibrous adventitia.',
    structures: [
      {
        id: 'esoph_lumen',
        shortCode: '1',
        label: 'Stellate Collapsed Lumen',
        tissueLayer: 'Luminal Space',
        xPercent: 36,
        yPercent: 52,
        regionBox: { x: 26, y: 38, width: 20, height: 28 },
        definition:
          'Narrow, star-shaped central lumen formed by longitudinal mucosal folds when the esophagus is empty.',
        location: 'Center-left white luminal space bordered by dark epithelial folds',
        diagnosticAppearance:
          'Irregular, branching Y/star-shaped opening that dilates symmetrically as a swallowed bolus or tablet passes.',
        functionRole:
          'Expands during peristalsis to accommodate solid boluses and snaps closed under resting lower esophageal sphincter tone.',
        pharmaceuticalRelevance:
          'Tablets or capsules swallowed with insufficient water can lodge against mucosal folds, causing corrosive pill-induced esophagitis (e.g., doxycycline, alendronate, NSAIDs).'
      },
      {
        id: 'esoph_epithelium',
        shortCode: '2',
        label: 'Non-Keratinized Stratified Squamous Epithelium',
        tissueLayer: 'Tunics: Mucosa (Epithelium)',
        xPercent: 48,
        yPercent: 34,
        regionBox: { x: 40, y: 28, width: 16, height: 12 },
        definition:
          'Protective multi-layered epithelial barrier of cuboidal basal cells, polygonal prickle cells, and flattened superficial nucleated squamous cells.',
        location: 'Darkly stained compact band directly facing the lumen',
        diagnosticAppearance:
          'Dense purple-brown ribbon of 15–25 cell layers with smooth flat superficial squames and an undulating basement membrane.',
        functionRole:
          'Resists mechanical abrasion and frictional shear from swallowed food without requiring keratinization.',
        pharmaceuticalRelevance:
          'Minimal drug absorption occurs across this thick multi-layered squamous barrier compared with the single-cell columnar small intestine.'
      },
      {
        id: 'esoph_lamina_propria',
        shortCode: '3',
        label: 'Lamina Propria & Muscularis Mucosae',
        tissueLayer: 'Tunica Mucosa (Deep Band)',
        xPercent: 35,
        yPercent: 35,
        regionBox: { x: 28, y: 28, width: 12, height: 14 },
        definition:
          'Areolar connective tissue supporting the epithelium underlain by a relatively thick band of longitudinal smooth muscle fibers (muscularis mucosae).',
        location: 'Directly subjacent to the stratified squamous ribbon',
        diagnosticAppearance:
          'Cellular connective tissue strip separated from the submucosa by dense pink smooth muscle bundles.',
        functionRole:
          'Provides vascular nourishment, immune defense (scattered lymphocytes), and mucosal folding motility.'
      },
      {
        id: 'esoph_submucosal_glands',
        shortCode: '4',
        label: 'Submucosal Mucous Glands (Esophageal Glands Proper)',
        tissueLayer: 'Tunica Submucosa',
        xPercent: 42,
        yPercent: 19,
        regionBox: { x: 32, y: 12, width: 22, height: 14 },
        definition:
          'Lobules of compound tubuloacinar mucous glands situated inside the fibroelastic submucosa.',
        location: 'Broad band beneath muscularis mucosae packed with pale foamy acini',
        diagnosticAppearance:
          'Clusters of pale, rounded, foamy-cytoplasm mucous acini with peripherally flattened basal nuclei.',
        functionRole:
          'Secrete neutral lubricating mucins onto the esophageal surface to ease bolus transit and buffer trace refluxed acid.'
      },
      {
        id: 'esoph_muscularis',
        shortCode: '5',
        label: 'Muscularis Externa (Circular & Longitudinal)',
        tissueLayer: 'Tunica Muscularis Externa',
        xPercent: 74,
        yPercent: 47,
        regionBox: { x: 64, y: 34, width: 18, height: 28 },
        definition:
          'Thick bilayered muscular coat comprising an inner circular layer and an outer longitudinal layer.',
        location: 'Broad outer eosinophilic muscular arc along the right and inferior wall',
        diagnosticAppearance:
          'Thick striated/smooth muscle fascicles cut in two perpendicular planes (compact inner circular vs bundled outer longitudinal).',
        functionRole:
          'Generates coordinated primary and secondary peristaltic propulsion from the pharynx to the stomach.',
        pharmaceuticalRelevance:
          'Calcium channel blockers, nitrates, and anticholinergics relax smooth muscle tone in the lower esophagus and LES, worsening GERD.'
      },
      {
        id: 'esoph_adventitia',
        shortCode: '6',
        label: 'Fibrous Adventitia',
        tissueLayer: 'Outer Tunic',
        xPercent: 16,
        yPercent: 91,
        regionBox: { x: 8, y: 85, width: 18, height: 10 },
        definition:
          'Loose outer connective tissue sheath anchoring the thoracic esophagus to adjacent mediastinal fascia without a serosal mesothelium.',
        location: 'Lower-left frayed fibrofatty perimeter',
        diagnosticAppearance:
          'Loose, irregular fibrous and adipose strands lacking a smooth mesothelial border.',
        functionRole:
          'Suspends the esophagus in the posterior mediastinum while allowing longitudinal expansion during swallowing.'
      }
    ],
    spottingQuestions: [
      {
        id: 'esoph_q1',
        difficulty: 'easy',
        question: 'Which surface epithelium lines the normal human esophagus?',
        options: [
          'Simple columnar epithelium with goblet cells',
          'Non-keratinized stratified squamous epithelium',
          'Pseudostratified ciliated columnar epithelium',
          'Keratinized stratified squamous epithelium'
        ],
        correctIndex: 1,
        explanation:
          'The human esophagus is lined by thick non-keratinized stratified squamous epithelium that protects against mechanical abrasion from food boluses.'
      },
      {
        id: 'esoph_q2',
        difficulty: 'moderate',
        question: 'Which diagnostic combination distinguishes the esophagus from the duodenum in practical histology spotting?',
        options: [
          'Presence of submucosal glands alone',
          'Stratified squamous epithelium paired with submucosal mucous glands',
          'Presence of muscularis externa and submucosa',
          'Absence of goblet cells in the serosa'
        ],
        correctIndex: 1,
        explanation:
          'Both esophagus and duodenum contain submucosal mucous glands, but the esophagus has stratified squamous epithelium whereas the duodenum has simple columnar epithelium arranged into villi.'
      },
      {
        id: 'esoph_q3',
        difficulty: 'difficult',
        question: 'Why does the thoracic esophagus lack an outer tunica serosa, possessing an adventitia instead?',
        options: [
          'Because it is retroperitoneal beneath the transverse colon',
          'Because it courses through the posterior mediastinum outside the peritoneal cavity',
          'Because esophageal glands replace the mesothelium',
          'Because its muscularis externa is purely skeletal muscle'
        ],
        correctIndex: 1,
        explanation:
          'Only the short abdominal segment below the diaphragm has a visceral peritoneal serosa; the thoracic esophagus lies in the mediastinum anchored by loose connective tissue adventitia.'
      }
    ],
    secondaryViews: [
      {
        id: 'hist_esophagus_mucosa_hp',
        label: 'High-Power Epithelium & Papillae (H&E)',
        stain: 'H&E Stain',
        magnificationNote: 'High-power mucosal view (800×704 micrograph)',
        imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/c/c2/Oesophagus.jpg',
        fullResolutionUrl: 'https://upload.wikimedia.org/wikipedia/commons/c/c2/Oesophagus.jpg',
        sourceUrl: 'https://commons.wikimedia.org/wiki/File:Oesophagus.jpg',
        width: 800,
        height: 704,
        creator: 'Димитър Митев',
        license: 'CC BY-SA 3.0',
        licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0',
        caption: 'Esophageal mucosa focused on stratified squamous lamina epithelialis and interlocking connective tissue papillae of the lamina propria.',
        structures: [
          {
            id: 'esoph2_ep',
            shortCode: '1',
            label: 'Stratified Squamous Epithelium (Lamina Epithelialis)',
            tissueLayer: 'Mucosa',
            xPercent: 52,
            yPercent: 62,
            definition: 'Multi-layered squamous epithelial sheet flattening progressively toward the lumen at bottom-right.',
            location: 'Broad pinkish-violet layered band across middle-lower field',
            diagnosticAppearance: 'Basal cuboidal layer (deep purple nuclei) transitioning into large pale polygonal/flattened superficial squames.',
            functionRole: 'Mechanical protection against bolus shear stress.'
          },
          {
            id: 'esoph2_lp',
            shortCode: '2',
            label: 'Lamina Propria Connective Tissue Papillae',
            tissueLayer: 'Mucosa',
            xPercent: 30,
            yPercent: 28,
            definition: 'Vascularized loose connective tissue projecting finger-like papillae upward into the epithelium.',
            location: 'Upper-left loose fibrous zone interlocking with dark basal epithelial ridges',
            diagnosticAppearance: 'Pale collagenous tissue with scattered capillary loops and fibroblasts.',
            functionRole: 'Supplies nutrients by diffusion to avascular stratified squamous cells.'
          }
        ]
      }
    ]
  },

  // =========================================================================
  // 2. STOMACH
  // =========================================================================
  {
    id: 'hist_stomach',
    orderIndex: 2,
    visualId: 'builtin_hist_stomach',
    subjectId: 'subj_hist_stomach',
    anatomyCatalogId: 'anat_06_stomach',
    organName: 'Stomach',
    scientificName: 'Gaster (Gastric Corpus / Body Mucosa)',
    regionGroup: 'upper_gi',
    tissueName: 'Normal Gastric Body Mucosa & Submucosa (H&E)',
    stain: 'H&E (Hematoxylin & Eosin)',
    magnificationNote: 'Low-magnification panoramic mucosal & submucosal view (paired intermediate-mag view for Parietal/Chief cells)',
    specimenScopeNote:
      'Endoscopic full-thickness mucosal biopsy extending through the muscularis mucosae into upper submucosa. In a full surgical gastric wall resection, three smooth muscle layers (oblique, circular, longitudinal) of the muscularis externa and outer serosa lie beneath this submucosa.',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6e/Normal_gastric_mucosa_low_mag.jpg/1920px-Normal_gastric_mucosa_low_mag.jpg',
    fullResolutionUrl:
      'https://upload.wikimedia.org/wikipedia/commons/6/6e/Normal_gastric_mucosa_low_mag.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Normal_gastric_mucosa_low_mag.jpg',
    width: 4272,
    height: 2848,
    creator: 'Nephron',
    license: 'CC BY-SA 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0',
    attribution: 'Nephron · Wikimedia Commons (CC BY-SA 3.0)',
    verificationStatus: 'source_verified',
    tissueIdentificationGuide:
      'Look for shallow funnel-shaped invaginations (gastric pits / foveolae) lined by uniform tall pale mucous cells (NO goblet cells!) opening into densely packed straight tubular gastric glands occupying ~75% of mucosal thickness, with bright pink acidophilic Parietal cells in the upper-mid gland and deep purple Chief cells at the gland base above the muscularis mucosae.',
    keyMicroscopicStructures: [
      'Gastric pits (foveolae gastricae) lined by simple columnar surface mucous (foveolar) cells',
      'Gastric (oxyntic) glands packed tightly in the lamina propria',
      'Parietal (oxyntic) cells — large, rounded, brightly eosinophilic (pink) cells in upper-mid gland',
      'Chief (zymogenic) cells — deeply basophilic (purple-blue) pyramidal cells clustered at gland bases',
      'Muscularis mucosae separating glandular bases from vascular loose submucosa',
      'Submucosa (loose connective tissue with submucosal arterioles & venules)'
    ],
    histologicalCharacteristics: [
      'Absence of villi and absence of intestinal goblet cells; surface mucous cells contain pale apical mucinogen granules protecting against HCl.',
      'In the gastric body/fundus, gastric pits are relatively shallow (~20–25% of mucosal depth) while long straight oxyntic glands occupy the remaining ~75–80%.',
      'Parietal cells stain intensely eosinophilic pink due to abundant mitochondria powering the H⁺/K⁺-ATPase proton pump and intracellular canaliculi.',
      'Chief cells stain basophilic purple because abundant rough endoplasmic reticulum synthesizes pepsinogen.',
      'Deep to the submucosa in full-wall sections lies the unique 3-layered muscularis externa (inner oblique, middle circular, outer longitudinal) and visceral peritoneum (serosa).'
    ],
    practicalExamPoints: [
      'Parietal (Oxyntic) cells = HCl + Intrinsic Factor (eosinophilic pink, abundant in upper/mid gland).',
      'Chief (Zymogenic) cells = Pepsinogen + Gastric Lipase (basophilic purple, concentrated at gland base).',
      'Stomach vs Colon: Both lack villi, but Stomach has pale uniform foveolar surface mucous cells + two-toned pink/purple oxyntic glands, whereas Colon has dense round clear goblet cells throughout straight crypts.'
    ],
    differentialFeatures: [
      {
        compareWith: 'Colon (Large Intestine)',
        distinguishingPoint:
          'Stomach has surface foveolar mucous cells (NO goblet cells) and deep pink/purple acid-peptic glands; Colon is packed with distinct clear balloon-like goblet cells throughout uniform crypts.'
      },
      {
        compareWith: 'Small Intestine (Duodenum/Jejunum/Ileum)',
        distinguishingPoint:
          'Small intestine projects finger/leaf-like villi outward into the lumen; Stomach has inward invaginating gastric pits.'
      }
    ],
    acceptedSpotAnswers: ['stomach', 'gaster', 'gastric mucosa', 'fundus', 'gastric body'],
    spottingCluePrompt:
      'Identify the digestive organ showing shallow inward gastric pits without goblet cells, eosinophilic pink parietal cells in the upper gland neck, and basophilic purple chief cells above the muscularis mucosae.',
    structures: [
      {
        id: 'stom_pits',
        shortCode: '1',
        label: 'Gastric Pits (Foveolae) & Surface Mucous Cells',
        tissueLayer: 'Mucosa (Superficial)',
        xPercent: 42,
        yPercent: 16,
        regionBox: { x: 24, y: 10, width: 36, height: 14 },
        definition:
          'Invaginations of the simple columnar surface epithelium forming narrow funnels that receive secretions from underlying gastric glands.',
        location: 'Top scalloped epithelial border across the mucosal surface',
        diagnosticAppearance:
          'Uniform pale-apical columnar epithelial cells (neutral mucin cup) dipping down ~1/4 of the mucosal thickness; no goblet cells.',
        functionRole:
          'Secretes viscous bicarbonate-rich protective mucus gel shielding mucosa from pH ~1.5 HCl and pepsin auto-digestion.',
        pharmaceuticalRelevance:
          'NSAIDs inhibit COX-1 prostaglandin synthesis required for foveolar mucus and HCO₃⁻ secretion, predisposing to gastric mucosal erosion.'
      },
      {
        id: 'stom_parietal_zone',
        shortCode: '2',
        label: 'Gastric Glands — Parietal (Oxyntic) Cell Zone',
        tissueLayer: 'Mucosa (Mid-Glandular Lamina Propria)',
        xPercent: 40,
        yPercent: 42,
        regionBox: { x: 20, y: 31, width: 42, height: 19 },
        definition:
          'Large, polygonal, intensely pink-staining cells concentrated in the upper and middle thirds of oxyntic glands.',
        location: 'Bright pink eosinophilic mid-mucosal band beneath gastric pits',
        diagnosticAppearance:
          'Fried-egg appearance with bright eosinophilic pink cytoplasm and centered round nucleus.',
        functionRole:
          'Actively secretes hydrochloric acid (via H⁺/K⁺-ATPase) and Intrinsic Factor essential for ileal Vitamin B₁₂ absorption.',
        pharmaceuticalRelevance:
          'Direct target of Proton Pump Inhibitors (omeprazole, pantoprazole) and downstream target of H₂-receptor antagonists (famotidine).'
      },
      {
        id: 'stom_chief_zone',
        shortCode: '3',
        label: 'Gastric Glands — Chief (Zymogenic) Cell Base',
        tissueLayer: 'Mucosa (Basal Glandular Zone)',
        xPercent: 38,
        yPercent: 64,
        regionBox: { x: 18, y: 53, width: 42, height: 18 },
        definition:
          'Basophilic enzyme-secreting glandular cells clustering densely at the deep blind ends of gastric glands.',
        location: 'Deep purple-blue staining lower band of the mucosa',
        diagnosticAppearance:
          'Deeply purple/basophilic basal cytoplasm caused by abundant rough endoplasmic reticulum and apical zymogen granules.',
        functionRole:
          'Synthesizes and releases inactive pepsinogen (cleaved by gastric HCl to active pepsin) and gastric lipase.'
      },
      {
        id: 'stom_muscularis_mucosae',
        shortCode: '4',
        label: 'Muscularis Mucosae',
        tissueLayer: 'Mucosa–Submucosa Boundary',
        xPercent: 41,
        yPercent: 76,
        regionBox: { x: 24, y: 72, width: 34, height: 8 },
        definition:
          'Thin compact ribbon of smooth muscle immediately underlying the bases of the gastric glands.',
        location: 'Horizontal pink fibrillar band separating purple gland bases from loose white submucosa',
        diagnosticAppearance:
          'Eosinophilic smooth muscle bundle dividing mucosa above from loose vascular submucosa below.',
        functionRole:
          'Contracts locally to compress gastric glands and assist gland emptying into gastric pits.'
      },
      {
        id: 'stom_submucosa',
        shortCode: '5',
        label: 'Submucosa & Submucosal Blood Vessels',
        tissueLayer: 'Tunica Submucosa',
        xPercent: 46,
        yPercent: 89,
        regionBox: { x: 28, y: 81, width: 36, height: 14 },
        definition:
          'Loose, vascularized collagenous connective tissue housing arterioles, venules, lymphatics, and Meissner’s submucosal plexus.',
        location: 'Pale lower zone beneath muscularis mucosae containing thin-walled blood vessels',
        diagnosticAppearance:
          'Sparse fibrous stroma with open vascular lumens containing erythrocytes (note: muscularis externa & serosa lie deeper in full-wall resections).',
        functionRole:
          'Supports mucosal rugae folding and delivers rich blood flow needed for active H⁺ acid secretion.'
      }
    ],
    spottingQuestions: [
      {
        id: 'stom_q1',
        difficulty: 'easy',
        question: 'Which bright pink (eosinophilic) cells in the upper-middle gastric glands secrete HCl and Intrinsic Factor?',
        options: ['Chief (zymogenic) cells', 'Parietal (oxyntic) cells', 'Goblet cells', 'Paneth cells'],
        correctIndex: 1,
        explanation:
          'Parietal (oxyntic) cells stain bright pink with eosin because they are packed with mitochondria to power H⁺/K⁺-ATPase proton pumps and secrete Intrinsic Factor.'
      },
      {
        id: 'stom_q2',
        difficulty: 'moderate',
        question: 'Why do Chief cells at the base of gastric body glands stain deeply purple-blue (basophilic) in H&E sections?',
        options: [
          'They store acidic mucin droplets similar to colonic goblet cells',
          'They contain dense rough endoplasmic reticulum for pepsinogen protein synthesis',
          'They accumulate hydrochloric acid prior to secretion',
          'They contain dense elastic fibers'
        ],
        correctIndex: 1,
        explanation:
          'Chief (zymogenic) cells synthesize large amounts of proenzyme protein (pepsinogen), requiring abundant basophilic rough endoplasmic reticulum.'
      },
      {
        id: 'stom_q3',
        difficulty: 'moderate',
        question: 'How does normal gastric mucosa differ superficially from normal colonic mucosa?',
        options: [
          'Stomach exhibits tall villi whereas colon has gastric pits',
          'Stomach surface epithelium consists of uniform mucous cells without goblet cells, whereas colon crypts are rich in goblet cells',
          'Colon contains parietal cells while stomach contains Brunner’s glands',
          'Stomach lacks a muscularis mucosae'
        ],
        correctIndex: 1,
        explanation:
          'Normal stomach lacks both villi and goblet cells—uniform pale foveolar mucous cells line the surface and pits—whereas colon mucosa is dominated by abundant mucin-filled goblet cells.'
      }
    ],
    secondaryViews: [
      {
        id: 'hist_stomach_intermed',
        label: 'Intermediate Power — Parietal vs Chief Cells (H&E)',
        stain: 'H&E Stain',
        magnificationNote: 'Intermediate magnification highlighting cellular differentiation in gastric glands',
        imageUrl:
          'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1c/Normal_gastric_mucosa_intermed_mag.jpg/1920px-Normal_gastric_mucosa_intermed_mag.jpg',
        fullResolutionUrl:
          'https://upload.wikimedia.org/wikipedia/commons/1/1c/Normal_gastric_mucosa_intermed_mag.jpg',
        sourceUrl: 'https://commons.wikimedia.org/wiki/File:Normal_gastric_mucosa_intermed_mag.jpg',
        width: 2848,
        height: 4272,
        creator: 'Nephron',
        license: 'CC BY-SA 3.0',
        licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0',
        caption: 'Higher-detail gastric mucosa contrast: tall foveolar mucous epithelium top, eosinophilic parietal cells middle, basophilic chief cells bottom.',
        structures: [
          {
            id: 'stom2_foveolar',
            shortCode: '1',
            label: 'Foveolar Mucous Cells & Gastric Pits',
            tissueLayer: 'Surface Mucosa',
            xPercent: 36,
            yPercent: 18,
            definition: 'Tall columnar mucous cells with clear apical mucin cups and basal nuclei lining gastric pits.',
            location: 'Top third of slide',
            diagnosticAppearance: 'Pale honeycomb-like apical mucus caps overlying basal purple nuclei.',
            functionRole: 'Secretes protective neutral mucus barrier.'
          },
          {
            id: 'stom2_parietal',
            shortCode: '2',
            label: 'Parietal (Oxyntic) Cells',
            tissueLayer: 'Gland Neck / Body',
            xPercent: 45,
            yPercent: 49,
            definition: 'Large round eosinophilic cells secreting HCl and Intrinsic Factor.',
            location: 'Mid-section pink band',
            diagnosticAppearance: 'Intense bright pink cytoplasm with central round nucleus.',
            functionRole: 'Acid secretion & Vitamin B₁₂ Intrinsic Factor.'
          },
          {
            id: 'stom2_chief',
            shortCode: '3',
            label: 'Chief (Zymogenic) Cells',
            tissueLayer: 'Gland Base',
            xPercent: 46,
            yPercent: 80,
            definition: 'Basophilic zymogen-producing cells lining the deep bases of gastric glands.',
            location: 'Lower third purple acinar zone',
            diagnosticAppearance: 'Deep blue-purple cytoplasm lining tubular gland bases.',
            functionRole: 'Pepsinogen secretion.'
          },
          {
            id: 'stom2_mm',
            shortCode: '4',
            label: 'Muscularis Mucosae',
            tissueLayer: 'Mucosal Base',
            xPercent: 45,
            yPercent: 95,
            definition: 'Smooth muscle strands beneath deep gastric glands.',
            location: 'Bottom margin',
            diagnosticAppearance: 'Pink elongated spindle bundles.',
            functionRole: 'Supports local glandular emptying.'
          }
        ]
      }
    ]
  },

  // =========================================================================
  // 3. GALLBLADDER
  // =========================================================================
  {
    id: 'hist_gallbladder',
    orderIndex: 3,
    visualId: 'builtin_hist_gallbladder',
    subjectId: 'subj_hist_gallbladder',
    anatomyCatalogId: 'anat_33_gallbladder',
    organName: 'Gallbladder',
    scientificName: 'Vesica biliaris',
    regionGroup: 'accessory_glands',
    tissueName: 'Gallbladder Wall — Folded Columnar Mucosa & Fibromuscular Coat (H&E)',
    stain: 'H&E (Hematoxylin & Eosin)',
    magnificationNote: 'Intermediate magnification full-wall histological section',
    specimenScopeNote:
      'Normal full-thickness gallbladder wall clearly demonstrating its defining structural absences: NO muscularis mucosae and NO submucosa.',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/b/bd/Gallbladder_-_intermed_mag.jpg/1920px-Gallbladder_-_intermed_mag.jpg',
    fullResolutionUrl:
      'https://upload.wikimedia.org/wikipedia/commons/b/bd/Gallbladder_-_intermed_mag.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Gallbladder_-_intermed_mag.jpg',
    width: 2848,
    height: 4272,
    creator: 'Nephron',
    license: 'CC BY-SA 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0',
    attribution: 'Nephron · Wikimedia Commons (CC BY-SA 3.0)',
    verificationStatus: 'source_verified',
    tissueIdentificationGuide:
      'Distinguish gallbladder from small intestine immediately: it displays wavy mucosal folds lined by uniform tall simple columnar epithelium WITHOUT goblet cells and WITHOUT crypts, resting directly on a loose cellular lamina propria that abuts an irregular smooth muscle layer—there is NO muscularis mucosae and NO submucosa!',
    keyMicroscopicStructures: [
      'Undulating mucosal folds lined by simple tall columnar concentrating epithelium (no goblet cells)',
      'Loose highly vascular lamina propria',
      'Absence of muscularis mucosae and absence of submucosa (classic exam differentiator!)',
      'Interlacing fibromuscular smooth muscle layer',
      'Wide perimuscular subserosal connective tissue with large blood vessels & serosa/adventitia'
    ],
    histologicalCharacteristics: [
      'Tall simple columnar absorptive cells display basal oval nuclei and short apical microvilli specialized for pumping Na⁺/Cl⁻ out of bile so water follows osmotically.',
      'Unlike the GI tract proper (esophagus through colon), gallbladder completely lacks muscularis mucosae and submucosa—lamina propria transitions directly onto the smooth muscle coat.',
      'Deep epithelial invaginations extending into the muscular layer are termed Rokitansky–Aschoff sinuses (common in chronic cholecystitis, sparse/absent in healthy young wall).',
      'Perimuscular connective tissue contains prominent veins, arteries, lymphatics, and peripheral nerves.'
    ],
    practicalExamPoints: [
      'Classic viva question: Which two wall layers of the standard GI tract are ABSENT in the gallbladder? → Muscularis mucosae and Submucosa.',
      'How to differentiate Gallbladder vs Small Intestine folds: Gallbladder lacks goblet cells, Paneth cells, and intestinal crypts; its epithelium is uniform simple tall columnar.',
      'Physiological control: Cholecystokinin (CCK) triggers smooth muscle contraction to eject concentrated bile through the cystic duct.'
    ],
    differentialFeatures: [
      {
        compareWith: 'Small Intestine (Jejunum/Ileum)',
        distinguishingPoint:
          'Small intestine has abundant pale goblet cells, tubular crypts of Lieberkühn, muscularis mucosae, and submucosa; Gallbladder lacks goblet cells, lacks muscularis mucosae, and lacks submucosa.'
      },
      {
        compareWith: 'Stomach',
        distinguishingPoint:
          'Stomach has packed tubular oxyntic glands filling a thick mucosa above muscularis mucosae; Gallbladder has open mucosal folds and thin muscular bundles directly under lamina propria.'
      }
    ],
    acceptedSpotAnswers: ['gallbladder', 'gall bladder', 'vesica biliaris', 'biliary sac'],
    spottingCluePrompt:
      'Identify the hollow digestive accessory organ lined by uniform simple columnar epithelium without goblet cells, notably lacking both a muscularis mucosae and a submucosa.',
    structures: [
      {
        id: 'gb_folds',
        shortCode: '1',
        label: 'Mucosal Folds & Simple Columnar Epithelium',
        tissueLayer: 'Mucosa (Epithelium)',
        xPercent: 31,
        yPercent: 10,
        regionBox: { x: 14, y: 6, width: 34, height: 10 },
        definition:
          'Single layer of tall simple columnar cells with basal purple nuclei and eosinophilic cytoplasm thrown into broad undulating mucosal folds.',
        location: 'Upper undulating purple epithelial ribbon bordering white lumen',
        diagnosticAppearance:
          'Uniform picket-fence simple columnar epithelium with aligned oval basal nuclei; goblet cells absent.',
        functionRole:
          'Actively absorbs Na⁺, Cl⁻, and water from hepatic bile, concentrating bile salts and bilirubin 5–10 fold.',
        pharmaceuticalRelevance:
          'Cholesterol hypersaturation overwhelms bile salt micelles, causing gallstones; ursodiol reduces biliary cholesterol secretion.'
      },
      {
        id: 'gb_lamina_propria',
        shortCode: '2',
        label: 'Loose Vascular Lamina Propria',
        tissueLayer: 'Mucosa (Supporting Stroma)',
        xPercent: 30,
        yPercent: 18,
        regionBox: { x: 12, y: 14, width: 36, height: 8 },
        definition:
          'Delicate areolar connective tissue with capillaries and scattered lymphocytes immediately beneath the epithelium, resting directly on smooth muscle without a muscularis mucosae.',
        location: 'Pale speckled space directly under the purple columnar ribbon',
        diagnosticAppearance:
          'Loose, pale stroma with scattered dark nuclei and small red blood-filled capillaries.',
        functionRole:
          'Drains osmotically reabsorbed water and electrolytes from concentrating epithelium into systemic venules.'
      },
      {
        id: 'gb_muscularis',
        shortCode: '3',
        label: 'Fibromuscular Smooth Muscle Layer',
        tissueLayer: 'Tunica Muscularis',
        xPercent: 48,
        yPercent: 28,
        regionBox: { x: 24, y: 23, width: 48, height: 9 },
        definition:
          'Irregularly arranged bundles of smooth muscle fibers interspersed with collagen and elastic fibers.',
        location: 'Pink diagonal muscular band immediately deep to the lamina propria',
        diagnosticAppearance:
          'Obliquely and longitudinally oriented pink smooth muscle fascicles separated by pale connective clefts.',
        functionRole:
          'Contracts forcefully under duodenal Cholecystokinin (CCK) stimulation to expel bile into the common bile duct.',
        pharmaceuticalRelevance:
          'Morphine and opioid analgesics contract the Sphincter of Oddi while increasing biliary pressure; nitroglycerin or hyoscine butylbromide relieves biliary smooth muscle spasm.'
      },
      {
        id: 'gb_perimuscular_vessels',
        shortCode: '4',
        label: 'Perimuscular Subserosal Connective Tissue & Vessels',
        tissueLayer: 'Perimuscular / Subserosal Layer',
        xPercent: 15,
        yPercent: 53,
        regionBox: { x: 4, y: 42, width: 24, height: 22 },
        definition:
          'Broad fibrovascular zone outside the muscular coat carrying large thick-walled arteries, thin-walled veins, lymphatics, and nerves.',
        location: 'Middle-lower loose fibrous layer with large oval vascular lumens (left and right)',
        diagnosticAppearance:
          'Prominent dilated blood vessels filled with pink plasma/erythrocytes surrounded by loose collagen (remember: NO submucosa!).',
        functionRole:
          'Supplies rich vascularity and autonomic innervation to the muscularis and mucosa.'
      },
      {
        id: 'gb_serosa',
        shortCode: '5',
        label: 'Subserosa / Outer Serosal Boundary',
        tissueLayer: 'Outer Coat',
        xPercent: 42,
        yPercent: 80,
        regionBox: { x: 20, y: 70, width: 44, height: 18 },
        definition:
          'Outer vascular/hemorrhagic periserosal margin; free inferior surface carries serosal mesothelium while hepatic bed attaches via fibrous adventitia.',
        location: 'Lower deep eosinophilic fibrous/vascular rim',
        diagnosticAppearance:
          'Dense vascular connective layer defining the external wall limit.',
        functionRole:
          'Anchors gallbladder to the visceral liver fossa or provides smooth peritoneal surface.'
      }
    ],
    spottingQuestions: [
      {
        id: 'gb_q1',
        difficulty: 'easy',
        question: 'Which two gastrointestinal wall layers are characteristically ABSENT in the gallbladder?',
        options: [
          'Mucosa and serosa',
          'Muscularis mucosae and submucosa',
          'Epithelium and lamina propria',
          'Smooth muscle and blood vessels'
        ],
        correctIndex: 1,
        explanation:
          'The gallbladder wall consists solely of mucosa (epithelium + lamina propria), smooth muscle coat, perimuscular connective tissue, and serosa/adventitia—lacking muscularis mucosae and submucosa.'
      },
      {
        id: 'gb_q2',
        difficulty: 'moderate',
        question: 'How does normal gallbladder mucosal epithelium differ from small intestinal mucosa under brightfield microscopy?',
        options: [
          'Gallbladder contains tall simple columnar cells lacking goblet cells and crypts',
          'Gallbladder is lined by stratified squamous epithelium',
          'Gallbladder displays prominent submucosal Brunner’s glands',
          'Gallbladder contains Paneth cells at fold bases'
        ],
        correctIndex: 0,
        explanation:
          'Normal gallbladder folds are lined uniformly by tall simple columnar absorptive cells without goblet cells, Paneth cells, or intestinal crypts.'
      },
      {
        id: 'gb_q3',
        difficulty: 'moderate',
        question: 'Which enteroendocrine hormone directly stimulates contraction of the gallbladder fibromuscular layer after a lipid-rich meal?',
        options: ['Gastrin', 'Secretin', 'Cholecystokinin (CCK)', 'Somatostatin'],
        correctIndex: 2,
        explanation:
          'CCK released by duodenal I-cells stimulates contraction of gallbladder smooth muscle and simultaneously relaxes the Sphincter of Oddi.'
      }
    ]
  },

  // =========================================================================
  // 4. LIVER
  // =========================================================================
  {
    id: 'hist_liver',
    orderIndex: 4,
    visualId: 'builtin_hist_liver',
    subjectId: 'subj_hist_liver',
    anatomyCatalogId: 'anat_05_liver',
    organName: 'Liver',
    scientificName: 'Hepar (Hepatic Parenchyma & Lobular Architecture)',
    regionGroup: 'accessory_glands',
    tissueName: 'Hepatic Parenchyma — Hepatocyte Plates, Sinusoids & Fibrous Septum (H&E + Reticulin Pair)',
    stain: 'H&E (Primary View) + Reticulin Silver Stain (Paired Lobular View)',
    magnificationNote: 'Intermediate-high magnification H&E parenchyma; switch to Reticulin tab for Portal Triad vs Central Vein topology',
    specimenScopeNote:
      'Primary H&E micrograph shows polygonal hepatocyte cords, blood sinusoids, and adjacent fibrous portal/capsular stroma. Paired Reticulin stain demonstrates classic hepatic lobule geometry with a clear central hepatic venule and portal tract.',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/d/db/Histology_of_liver_tissue_from_a_gallbladder_resection.jpg/1920px-Histology_of_liver_tissue_from_a_gallbladder_resection.jpg',
    fullResolutionUrl:
      'https://upload.wikimedia.org/wikipedia/commons/d/db/Histology_of_liver_tissue_from_a_gallbladder_resection.jpg',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Histology_of_liver_tissue_from_a_gallbladder_resection.jpg',
    width: 2048,
    height: 1532,
    creator: 'Mikael Häggström, M.D.',
    license: 'CC0',
    licenseUrl: 'http://creativecommons.org/publicdomain/zero/1.0/deed.en',
    attribution: 'Mikael Häggström, M.D. · Wikimedia Commons (CC0 Public Domain)',
    verificationStatus: 'source_verified',
    tissueIdentificationGuide:
      'Look for radiating anastomosing cords/plates (1–2 cells thick) of large polygonal eosinophilic hepatocytes with prominent round central nuclei (frequently binucleated!) separated by pale slit-like blood sinusoids, radiating around central hepatic venules toward corner portal triads (bile ductule + hepatic arteriole + portal venule).',
    keyMicroscopicStructures: [
      'Hepatic lobules (hexagonal functional structural units)',
      'Central vein (terminal hepatic venule lacking portal triad accompanying ducts)',
      'Polygonal hepatocytes arranged in 1–2 cell thick plates/cords',
      'Hepatic sinusoids lined by fenestrated endothelium & Kupffer macrophages',
      'Portal triad (portal vein branch, hepatic artery branch, simple cuboidal bile ductule) — highlighted clearly in paired Reticulin slide'
    ],
    histologicalCharacteristics: [
      'Hepatocytes are large polyhedral epithelial cells with abundant pink-granular cytoplasm (mitochondria, smooth ER for CYP450, glycogen) and round central euchromatic nuclei with distinct nucleoli.',
      'Normal human hepatocyte plates are strictly 1–2 cells thick; thickening to ≥3 cells suggests regeneration or hepatocellular carcinoma.',
      'Hepatic sinusoids carry mixed (~75% portal venous + ~25% hepatic arterial) blood centripetally from portal triads to the central vein; resident Kupffer cells phagocytose pathogens and aged RBC debris.',
      'Bile travels centrifugally in the opposite direction through minute bile canaliculi between adjacent hepatocytes toward portal triad bile ductules.'
    ],
    practicalExamPoints: [
      'Remember blood vs bile counter-flow: Blood flows Portal Triad → Sinusoids → Central Vein; Bile flows Hepatocyte Canaliculi → Portal Triad Bile Ductules.',
      'Central vein has a thin wall surrounded directly by radiating hepatocyte cords; Portal triad is embedded in collagenous stroma containing 3 distinct tubular structures (bile ductule, portal venule, hepatic arteriole).',
      'Pharmacokinetic cornerstone: Smooth ER inside hepatocytes houses Phase I Cytochrome P450 (CYP3A4, CYP2D6) and Phase II UGT enzymes responsible for first-pass hepatic extraction.'
    ],
    differentialFeatures: [
      {
        compareWith: 'Pancreas',
        distinguishingPoint:
          'Pancreas forms dark purple-blue serous acinar grape-clusters divided by septa with pale Islets of Langerhans; Liver forms continuous eosinophilic cords of large polyhedral cells separated by narrow blood sinusoids.'
      }
    ],
    acceptedSpotAnswers: ['liver', 'hepar', 'hepatic lobule', 'hepatic tissue', 'hepatocytes'],
    spottingCluePrompt:
      'Identify this solid metabolic gland composed of 1–2 cell thick plates of large polyhedral eosinophilic cells with round central nuclei separated by slit-like blood sinusoids.',
    structures: [
      {
        id: 'liv_hepatocytes',
        shortCode: '1',
        label: 'Hepatocyte Cords / Plates',
        tissueLayer: 'Hepatic Parenchyma',
        xPercent: 36,
        yPercent: 68,
        regionBox: { x: 14, y: 50, width: 44, height: 34 },
        definition:
          'Sheets of polygonal parenchymal liver cells (1–2 cells thick) rich in smooth/rough ER, mitochondria, and glycogen.',
        location: 'Lower-left and central mass of purple-pink polygonal cells',
        diagnosticAppearance:
          'Large polygonal cells with abundant granular violet-pink cytoplasm, crisp cell borders, and central round nuclei (occasional binucleated cells).',
        functionRole:
          'Performs carbohydrate/lipid homeostasis, albumin & clotting factor synthesis, urea detoxification, bile secretion, and xenobiotic biotransformation.',
        pharmaceuticalRelevance:
          'Site of Phase I CYP450 oxidation/reduction/hydrolysis and Phase II glucuronidation/sulfation; governs oral first-pass extraction (e.g., propranolol, lidocaine).'
      },
      {
        id: 'liv_sinusoids',
        shortCode: '2',
        label: 'Hepatic Sinusoids (with Endothelium & Kupffer Cells)',
        tissueLayer: 'Microvascular Channels',
        xPercent: 58,
        yPercent: 82,
        regionBox: { x: 44, y: 72, width: 28, height: 18 },
        definition:
          'Wide, fenestrated, low-pressure vascular channels coursing between hepatocyte cords and bordered across the Space of Disse.',
        location: 'Narrow pale clefts weaving between hepatocyte plates',
        diagnosticAppearance:
          'Pale slit-like spaces containing scattered RBCs and flattened elongated dark nuclei of sinusoidal endothelial / stellate Kupffer cells.',
        functionRole:
          'Allows free plasma contact with hepatocyte microvilli in the Space of Disse while Kupffer macrophages clear gut-derived microbes.',
        pharmaceuticalRelevance:
          'Fenestrated sinusoids lack a continuous basement membrane, permitting rapid equilibration of even protein-bound drugs with hepatocyte uptake transporters (OATP1B1/1B3).'
      },
      {
        id: 'liv_portal_fibrous',
        shortCode: '3',
        label: 'Perivascular Portal / Capsular Fibrous Stroma & Venule',
        tissueLayer: 'Portal / Fibrous Stroma',
        xPercent: 62,
        yPercent: 24,
        regionBox: { x: 40, y: 10, width: 44, height: 26 },
        definition:
          'Dense pink collagenous stroma housing vascular branches at the lobule boundary adjacent to the gallbladder bed.',
        location: 'Upper-right swirling eosinophilic collagenous band',
        diagnosticAppearance:
          'Thick pink wavy collagen bundles with spindle fibroblasts and open vascular channels at top edge.',
        functionRole:
          'Forms the structural Glisson fibrous scaffold conveying hepatic vessels and bile tributaries.'
      }
    ],
    spottingQuestions: [
      {
        id: 'liv_q1',
        difficulty: 'easy',
        question: 'Which three tubular components form the classical Portal Triad at the corners of a hepatic lobule?',
        options: [
          'Central vein, lymph node, pancreatic duct',
          'Hepatic portal vein branch, hepatic artery branch, and bile ductule',
          'Sinusoid, lacteal, and Brunner’s gland duct',
          'Inferior vena cava, cystic duct, and Peyer’s patch'
        ],
        correctIndex: 1,
        explanation:
          'Each portal triad contains a branch of the hepatic portal vein (~75% blood), a branch of the hepatic artery (~25% blood), and a bile ductule lined by simple cuboidal epithelium.'
      },
      {
        id: 'liv_q2',
        difficulty: 'moderate',
        question: 'In which direction do blood and bile flow across a hepatic lobule?',
        options: [
          'Both blood and bile flow inward toward the central vein',
          'Blood flows centripetally (Portal Triad → Sinusoids → Central Vein); bile flows centrifugally (Canalicular network → Portal Triad Bile Duct)',
          'Blood flows outward from central vein; bile enters the central vein directly',
          'Neither crosses the Space of Disse'
        ],
        correctIndex: 1,
        explanation:
          'Mixed arterial/portal blood percolates inward through sinusoids to drain into the central vein, whereas hepatocyte-secreted bile flows outward through bile canaliculi to portal triad bile ductules.'
      },
      {
        id: 'liv_q3',
        difficulty: 'moderate',
        question: 'Which resident phagocytic macrophage population lines the hepatic sinusoids?',
        options: ['Paneth cells', 'Kupffer cells', 'Chief cells', 'Sertoli cells'],
        correctIndex: 1,
        explanation:
          'Kupffer cells are specialized stellate macrophages attached to sinusoidal endothelium that clear particulate matter, senescent erythrocytes, and enteric bacteria.'
      }
    ],
    secondaryViews: [
      {
        id: 'hist_liver_reticulin',
        label: 'Portal Triad & Central Vein Architecture (Reticulin Stain)',
        stain: 'Reticulin Silver Stain',
        magnificationNote: 'Intermediate magnification demonstrating lobular vascular geometry & hepatocyte plates',
        imageUrl:
          'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0d/Liver_reticulin.jpg/1920px-Liver_reticulin.jpg',
        fullResolutionUrl: 'https://upload.wikimedia.org/wikipedia/commons/0/0d/Liver_reticulin.jpg',
        sourceUrl: 'https://commons.wikimedia.org/wiki/File:Liver_reticulin.jpg',
        width: 4272,
        height: 2848,
        creator: 'Nephron',
        license: 'CC BY-SA 3.0',
        licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0',
        caption: 'Reticulin stain outlining Type III collagen reticular fibers supporting 1–2 cell thick hepatocyte plates between a dark fibrous portal tract (top-left) and thin-walled central hepatic venule (bottom-right).',
        structures: [
          {
            id: 'liv2_central_vein',
            shortCode: '1',
            label: 'Central Vein (Terminal Hepatic Venule)',
            tissueLayer: 'Lobule Center',
            xPercent: 75,
            yPercent: 71,
            regionBox: { x: 66, y: 60, width: 18, height: 22 },
            definition: 'Thin-walled efferent venule collecting blood from radiating hepatic sinusoids.',
            location: 'Large clean oval white lumen at lower-right',
            diagnosticAppearance: 'Thin wall lined by endothelium directly abutting hepatocyte plates with minimal surrounding collagen and NO bile duct.',
            functionRole: 'Drains lobular blood into sublobular and hepatic veins toward the IVC.'
          },
          {
            id: 'liv2_portal_triad',
            shortCode: '2',
            label: 'Portal Triad / Tract',
            tissueLayer: 'Lobule Corner',
            xPercent: 28,
            yPercent: 28,
            regionBox: { x: 18, y: 18, width: 20, height: 20 },
            definition: 'Dark reticulin-rich connective tissue sheath enclosing portal vein branch, hepatic arteriole, and bile ductule.',
            location: 'Upper-left dark fibrous triangle enclosing open vascular/duct lumens',
            diagnosticAppearance: 'Dense black-silver reticular connective tissue frame distinguishing portal tract from bare central vein.',
            functionRole: 'Delivers dual blood supply and collects centrifugally drained bile.'
          },
          {
            id: 'liv2_plates',
            shortCode: '3',
            label: '1–2 Cell Thick Hepatocyte Plates & Sinusoids',
            tissueLayer: 'Lobular Parenchyma',
            xPercent: 50,
            yPercent: 50,
            regionBox: { x: 38, y: 40, width: 24, height: 20 },
            definition: 'Cords of hepatocytes outlined by delicate black Type III collagen reticulin fibers bordering sinusoids.',
            location: 'Throughout central field bridging portal tract to central vein',
            diagnosticAppearance: 'Crisp black polygonal network enclosing 1–2 cell wide turquoise hepatocyte ribbons.',
            functionRole: 'Maximizes surface-area contact between hepatocytes and sinusoidal blood.'
          }
        ]
      }
    ]
  },

  // =========================================================================
  // 5. PANCREAS
  // =========================================================================
  {
    id: 'hist_pancreas',
    orderIndex: 5,
    visualId: 'builtin_hist_pancreas',
    subjectId: 'subj_hist_pancreas',
    anatomyCatalogId: 'anat_31_pancreas',
    organName: 'Pancreas',
    scientificName: 'Pancreas (Exocrine Acini & Islets of Langerhans)',
    regionGroup: 'accessory_glands',
    tissueName: 'Human Pancreas — Exocrine Serous Acini & Endocrine Islet of Langerhans (200× H&E)',
    stain: 'H&E (Hematoxylin & Eosin)',
    magnificationNote: '200× original micrograph magnification (paired 40× low-power lobular & interlobular duct view included)',
    specimenScopeNote:
      'Authentic human pancreas cross-section at 200× showing a distinct pale Islet of Langerhans surrounded by intensely stained serous exocrine acini; paired 40× overview reveals lobules separated by connective tissue septa and excretory ducts.',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/b/ba/Endocrine_and_Exocrine_Pancreas_%2847673153352%29.jpg/1920px-Endocrine_and_Exocrine_Pancreas_%2847673153352%29.jpg',
    fullResolutionUrl:
      'https://upload.wikimedia.org/wikipedia/commons/b/ba/Endocrine_and_Exocrine_Pancreas_%2847673153352%29.jpg',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Endocrine_and_Exocrine_Pancreas_(47673153352).jpg',
    width: 3264,
    height: 1840,
    creator: 'Berkshire Community College Bioscience Image Library',
    license: 'CC0',
    licenseUrl: 'http://creativecommons.org/publicdomain/zero/1.0/deed.en',
    attribution: 'Berkshire Community College Bioscience Image Library · Wikimedia Commons (CC0 Public Domain)',
    verificationStatus: 'source_verified',
    tissueIdentificationGuide:
      'The pancreas is unmistakable as a lobulated purely serous gland (~98% deeply basophilic purple-pink berry-like acini) punctuated by scattered rounded, distinctly PALE islands of endocrine cells (Islets of Langerhans) lacking excretory ducts. Absence of mucous acini and presence of Islets distinguish pancreas immediately from the parotid salivary gland!',
    keyMicroscopicStructures: [
      'Islets of Langerhans (~1–2% pale vascular endocrine cell clusters: α, β, δ, PP cells)',
      'Exocrine serous pancreatic acini (~98% dark zymogen-rich pyramidal cells around tiny lumens)',
      'Centroacinar cells & intercalated/intralobular/interlobular ducts (visible across 200× & 40× views)',
      'Interlobular connective tissue septa dividing pancreas into discrete lobules'
    ],
    histologicalCharacteristics: [
      'Islets of Langerhans appear markedly paler than surrounding dark exocrine acini because endocrine hormone granules stain lightly and lack basophilic rough ER stacks seen in zymogen-producing acini.',
      'Exocrine acinar cells show two-tone polarity: deeply basophilic purple basal cytoplasm (RER) and eosinophilic/granular apical cytoplasm containing digestive zymogen granules.',
      'Unique to pancreas: intercalated ducts invaginate directly into acinar centers forming pale "centroacinar cells"—helping distinguish pancreas from parotid gland even when islets are scarce.',
      'Purely serous gland (contains NO mucous acini and NO striated ducts, unlike submandibular/parotid salivary glands).'
    ],
    practicalExamPoints: [
      'Two key spotting differences separating Pancreas from Parotid Gland: (1) Presence of pale Islets of Langerhans and (2) Presence of centroacinar cells + absence of striated ducts.',
      'Islet cell hormones: α-cells (~20%) = Glucagon; β-cells (~65–75%) = Insulin; δ-cells (~5–10%) = Somatostatin.',
      'Pharmacological ties: β-cells are targets of sulfonylureas (glimepiride closing K_ATP channels) & GLP-1 agonists; exocrine insufficiency is treated with enteric-coated pancrelipase.'
    ],
    differentialFeatures: [
      {
        compareWith: 'Parotid Salivary Gland',
        distinguishingPoint:
          'Both are purely serous lobulated glands, but Pancreas contains pale Islets of Langerhans and lacks prominent pink striated ducts; Parotid lacks islets and contains prominent striated ducts and adipose infiltration.'
      },
      {
        compareWith: 'Liver',
        distinguishingPoint:
          'Liver consists of uniform radiating polyhedral cords with sinusoids; Pancreas forms clustered grape-like dark serous acini interrupted by pale endocrine islets and septated lobules.'
      }
    ],
    acceptedSpotAnswers: ['pancreas', 'pancreatic tissue', 'islets of langerhans', 'islet of langerhans'],
    spottingCluePrompt:
      'Identify this purely serous lobulated gland composed ~98% of dark zymogen-rich acinar clusters containing pale rounded islands of endocrine cells.',
    structures: [
      {
        id: 'pan_islet',
        shortCode: '1',
        label: 'Islet of Langerhans (Endocrine Pancreas)',
        tissueLayer: 'Endocrine Parenchyma (~1–2%)',
        xPercent: 41,
        yPercent: 29,
        regionBox: { x: 29, y: 12, width: 24, height: 34 },
        definition:
          'Well-demarcated spherical cluster of pale endocrine cords (α, β, δ, and PP cells) interwoven with fenestrated capillaries.',
        location: 'Distinct pale oval island in upper-center',
        diagnosticAppearance:
          'Markedly paler cluster of polygonal endocrine cells with round uniform nuclei, starkly contrasting against surrounding dark purple acini.',
        functionRole:
          'Secretes insulin (β-cells), glucagon (α-cells), somatostatin (δ-cells), and pancreatic polypeptide directly into the bloodstream.',
        pharmaceuticalRelevance:
          'Autoimmune loss of β-cells causes Type 1 Diabetes requiring exogenous insulin; sulfonylureas (glipizide/glimepiride) and meglitinides stimulate β-cell insulin exocytosis in Type 2 Diabetes.'
      },
      {
        id: 'pan_acini',
        shortCode: '2',
        label: 'Exocrine Serous Pancreatic Acini',
        tissueLayer: 'Exocrine Parenchyma (~98%)',
        xPercent: 54,
        yPercent: 70,
        regionBox: { x: 34, y: 54, width: 40, height: 30 },
        definition:
          'Grape-like clusters of pyramid-shaped serous cells arranged around tiny central acinar lumens.',
        location: 'Dark purple-stained lobular parenchyma surrounding the pale islet',
        diagnosticAppearance:
          'Dense purple basal zones packed with nuclei and apical zymogen granules.',
        functionRole:
          'Synthesizes and secretes inactive zymogens (trypsinogen, chymotrypsinogen), pancreatic α-amylase, and pancreatic lipase into ducts.',
        pharmaceuticalRelevance:
          'Trypsinogen stays inactive until duodenal brush-border enterokinase cleaves it; premature intra-acinar activation triggers acute pancreatitis.'
      },
      {
        id: 'pan_septum',
        shortCode: '3',
        label: 'Interlobular Connective Tissue Septum',
        tissueLayer: 'Stromal Partition',
        xPercent: 14,
        yPercent: 35,
        regionBox: { x: 6, y: 18, width: 16, height: 34 },
        definition:
          'Delicate collagenous septum dividing pancreatic acini into lobules and conveying interlobular ducts and blood vessels.',
        location: 'Pale vertical connective-tissue cleft along the left margin',
        diagnosticAppearance:
          'Pale fibrous gap separating dark acinar lobules.',
        functionRole:
          'Provides structural scaffolding and houses excretory ducts & autonomic fibers.'
      }
    ],
    spottingQuestions: [
      {
        id: 'pan_q1',
        difficulty: 'easy',
        question: 'In an H&E slide of the pancreas, why do Islets of Langerhans stand out clearly from the surrounding exocrine tissue?',
        options: [
          'They stain much darker purple than acinar cells',
          'They appear as distinct pale-staining clusters of endocrine cells contrasting against dark basophilic serous acini',
          'They contain stratified squamous epithelium',
          'They are filled with clear goblet cells'
        ],
        correctIndex: 1,
        explanation:
          'Endocrine islet cells lack the massive basophilic rough ER and zymogen granules of exocrine acini, appearing noticeably paler in H&E staining.'
      },
      {
        id: 'pan_q2',
        difficulty: 'moderate',
        question: 'Which microscopic feature distinguishes the pancreas from the parotid salivary gland?',
        options: [
          'Presence of serous acini',
          'Presence of Islets of Langerhans and centroacinar cells (with absence of striated ducts)',
          'Presence of interlobular connective tissue septa',
          'Production of α-amylase'
        ],
        correctIndex: 1,
        explanation:
          'Both are purely serous lobulated glands that secrete amylase, but only the pancreas contains pale Islets of Langerhans and centroacinar cells while lacking striated ducts.'
      },
      {
        id: 'pan_q3',
        difficulty: 'difficult',
        question: 'Which pancreatic endocrine cell population comprises ~65–75% of an Islet of Langerhans and closes K_ATP channels in response to glucose?',
        options: ['Alpha (α) cells', 'Beta (β) cells', 'Delta (δ) cells', 'Acinar cells'],
        correctIndex: 1,
        explanation:
          'Pancreatic β-cells sense rising blood glucose via GLUT2/glucokinase, generating ATP that closes ATP-sensitive K⁺ channels, depolarizes the membrane, and triggers Ca²⁺-mediated insulin exocytosis.'
      }
    ],
    secondaryViews: [
      {
        id: 'hist_pancreas_40x',
        label: '40× Low-Power Lobules & Interlobular Duct (H&E)',
        stain: 'H&E Stain',
        magnificationNote: '40× original micrograph magnification',
        imageUrl:
          'https://upload.wikimedia.org/wikipedia/commons/thumb/6/67/The_Endocrine_and_Exocrine_Pancreas_%2832757253247%29.jpg/1920px-The_Endocrine_and_Exocrine_Pancreas_%2832757253247%29.jpg',
        fullResolutionUrl:
          'https://upload.wikimedia.org/wikipedia/commons/6/67/The_Endocrine_and_Exocrine_Pancreas_%2832757253247%29.jpg',
        sourceUrl:
          'https://commons.wikimedia.org/wiki/File:The_Endocrine_and_Exocrine_Pancreas_(32757253247).jpg',
        width: 3264,
        height: 1840,
        creator: 'Berkshire Community College Bioscience Image Library',
        license: 'CC0',
        licenseUrl: 'http://creativecommons.org/publicdomain/zero/1.0/deed.en',
        caption: '40× panoramic overview showing lobulated exocrine architecture, broad fibrous interlobular septa, and large interlobular pancreatic excretory duct.',
        structures: [
          {
            id: 'pan2_lobules',
            shortCode: '1',
            label: 'Exocrine Acinar Lobules',
            tissueLayer: 'Exocrine Parenchyma',
            xPercent: 33,
            yPercent: 49,
            definition: 'Triangular/polygonal lobules densely packed with serous acini.',
            location: 'Deep purple-blue islands separated by pale septa',
            diagnosticAppearance: 'Compact dark violet lobular clusters.',
            functionRole: 'Digestive zymogen & enzyme synthesis.'
          },
          {
            id: 'pan2_duct',
            shortCode: '2',
            label: 'Interlobular Excretory Duct & Fibrous Septum',
            tissueLayer: 'Ductal System',
            xPercent: 47,
            yPercent: 59,
            definition: 'Large duct lined by simple columnar epithelium embedded within a collagenous interlobular septum.',
            location: 'Center pale rounded/oval duct profiles inside white-pink septum',
            diagnosticAppearance: 'Distinct open lumen ringed by regular cuboidal-to-columnar epithelial nuclei surrounded by dense fibrous cuff.',
            functionRole: 'Conducts bicarbonate-rich pancreatic juice toward the main pancreatic duct (of Wirsung).'
          },
          {
            id: 'pan2_islet_low',
            shortCode: '3',
            label: 'Scattered Islet Tissue',
            tissueLayer: 'Endocrine Component',
            xPercent: 50,
            yPercent: 63,
            definition: 'Pale cellular islet aggregate embedded adjacent to septal ductal branches.',
            location: 'Pale cluster immediately right of the large interlobular duct',
            diagnosticAppearance: 'Lightly stained compact cellular cluster contrasting against dark surrounding acini.',
            functionRole: 'Systemic insulin & glucagon secretion.'
          }
        ]
      }
    ]
  },

  // =========================================================================
  // 6. DUODENUM
  // =========================================================================
  {
    id: 'hist_duodenum',
    orderIndex: 6,
    visualId: 'builtin_hist_duodenum',
    subjectId: 'subj_hist_duodenum',
    anatomyCatalogId: 'anat_07_small_intestine',
    organName: 'Duodenum',
    scientificName: 'Duodenum (Proximal Small Intestine)',
    regionGroup: 'small_intestine',
    tissueName: 'Normal Duodenal Mucosa & Submucosal Brunner’s Glands (H&E)',
    stain: 'H&E (Hematoxylin & Eosin)',
    magnificationNote: 'Low-magnification full biopsy displaying villi, crypts, muscularis mucosae & submucosal Brunner’s glands',
    specimenScopeNote:
      'Endoscopic duodenal biopsy cleanly capturing mucosa, muscularis mucosae, and deep submucosal Brunner’s glands (muscularis externa lies deep to biopsy plane).',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/6/60/Duodenal_biopsy%2C_low_mag.jpg/1920px-Duodenal_biopsy%2C_low_mag.jpg',
    fullResolutionUrl:
      'https://upload.wikimedia.org/wikipedia/commons/6/60/Duodenal_biopsy%2C_low_mag.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Duodenal_biopsy,_low_mag.jpg',
    width: 4272,
    height: 2848,
    creator: 'CoRus13',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
    attribution: 'CoRus13 · Wikimedia Commons (CC BY-SA 4.0)',
    verificationStatus: 'source_verified',
    tissueIdentificationGuide:
      'Any small-intestinal slide with finger/leaf-like villi PLUS prominent lobules of pale foamy mucous glands tucked INSIDE THE SUBMUCOSA beneath the muscularis mucosae is unequivocally DUODENUM (Brunner’s glands)!',
    keyMicroscopicStructures: [
      'Broad, leaf-like intestinal villi lined by simple columnar enterocytes & goblet cells',
      'Crypts of Lieberkühn (intestinal glands) at villus bases',
      'Muscularis mucosae dividing mucosal crypts from submucosa',
      'Brunner’s (duodenal) glands — pale foamy compound tubuloacinar mucous glands in the submucosa'
    ],
    histologicalCharacteristics: [
      'Villi are broad, leaf-like, or spatulate (shorter than slender jejunal villi) covered by absorptive enterocytes with microvillous brush border and interspersed goblet cells.',
      'Brunner’s glands reside deep to the muscularis mucosae in the submucosa and empty via ducts into the bases of Crypts of Lieberkühn.',
      'Brunner’s glands secrete alkaline (pH ~8.2–9.3) bicarbonate-rich mucus and urogastrone (EGF) to neutralize acidic gastric chyme arriving through the pylorus.'
    ],
    practicalExamPoints: [
      'Absolute pathognomonic spotting feature of Duodenum: Submucosal Brunner’s glands + Intestinal Villi.',
      'Small intestinal segment order: Duodenum (Brunner’s glands) → Jejunum (tallest villi/plicae circulares, neither Brunner’s nor Peyer’s) → Ileum (Peyer’s patches + abundant goblet cells).',
      'Pharmaceutical relevance: Secretin/CCK stimulation and alkaline bile/pancreatic bicarbonate raise duodenal pH (~5.5–6.5), triggering dissolution of enteric-coated tablets (e.g., omeprazole, aspirin EC).'
    ],
    differentialFeatures: [
      {
        compareWith: 'Jejunum',
        distinguishingPoint:
          'Duodenum contains characteristic pale mucous Brunner’s glands in the submucosa; Jejunum has an empty connective-tissue submucosa lacking Brunner’s glands and lacking Peyer’s patches.'
      },
      {
        compareWith: 'Ileum',
        distinguishingPoint:
          'Duodenum has submucosal mucous Brunner’s glands; Ileum exhibits dense purple mucosal/submucosal lymphoid aggregates (Peyer’s patches).'
      },
      {
        compareWith: 'Esophagus',
        distinguishingPoint:
          'Esophagus also has submucosal mucous glands, but its surface is stratified squamous epithelium without villi—never simple columnar villi.'
      }
    ],
    acceptedSpotAnswers: ['duodenum', 'small intestine duodenum', 'duodenal mucosa'],
    spottingCluePrompt:
      'Identify the intestinal segment exhibiting broad villi, tubular crypts of Lieberkühn, and prominent clusters of pale mucous glands located deep in the submucosa.',
    structures: [
      {
        id: 'duo_villi',
        shortCode: '1',
        label: 'Intestinal Villi (Simple Columnar & Goblet Cells)',
        tissueLayer: 'Mucosa (Luminal Projections)',
        xPercent: 47,
        yPercent: 19,
        regionBox: { x: 32, y: 6, width: 30, height: 24 },
        definition:
          'Broad finger/leaf-shaped projections of lamina propria covered by brush-border enterocytes and scattered clear goblet cells.',
        location: 'Outer radiating fronds along the top and left surface',
        diagnosticAppearance:
          'Long vascularized mucosal projections bordered by striated absorptive border and pale round mucin droplets.',
        functionRole:
          'Amplifies absorptive surface area for iron, calcium, folate, monosaccharides, and orally administered drugs.',
        pharmaceuticalRelevance:
          'Primary site of enteric-coated dosage form disintegration once pH rises above ~5.5; rich in CYP3A4 & P-gp efflux pumps.'
      },
      {
        id: 'duo_crypts',
        shortCode: '2',
        label: 'Crypts of Lieberkühn (Intestinal Glands)',
        tissueLayer: 'Mucosa (Basal)',
        xPercent: 33,
        yPercent: 41,
        regionBox: { x: 24, y: 33, width: 18, height: 16 },
        definition:
          'Simple tubular mucosal glands opening between the bases of adjacent villi, containing stem cells, goblet cells, enteroendocrine cells, and basal Paneth cells.',
        location: 'Clustered purple ring/tubular cross-sections just above the pink muscularis mucosae',
        diagnosticAppearance:
          'Tightly packed purple tubular cross-sections embedded within cellular lamina propria.',
        functionRole:
          'Regenerates mucosal epithelium every 3–5 days and secretes antimicrobial defensins/lysozyme (Paneth cells).'
      },
      {
        id: 'duo_mm',
        shortCode: '3',
        label: 'Muscularis Mucosae',
        tissueLayer: 'Mucosa–Submucosa Border',
        xPercent: 36,
        yPercent: 58,
        regionBox: { x: 30, y: 46, width: 12, height: 22 },
        definition:
          'Curved ribbon of smooth muscle forming the boundary between the mucosal crypts outside and submucosal connective tissue inside.',
        location: 'Bright pink crescent-shaped smooth muscle band',
        diagnosticAppearance:
          'Continuous eosinophilic smooth muscle arc pierced locally by Brunner’s gland ducts.',
        functionRole:
          'Produces gentle localized mucosal undulating movements assisting villus lymph/blood exchange.'
      },
      {
        id: 'duo_brunner',
        shortCode: '4',
        label: 'Submucosal Brunner’s Glands (Pathognomonic!)',
        tissueLayer: 'Tunica Submucosa',
        xPercent: 57,
        yPercent: 62,
        regionBox: { x: 46, y: 48, width: 22, height: 26 },
        definition:
          'Diagnostic lobules of pale-staining branched tubuloacinar mucous glands confined almost exclusively to the duodenal submucosa.',
        location: 'Right-center cluster of pale foamy lobules inside the curved submucosa',
        diagnosticAppearance:
          'Tightly coiled pale mucin-filled acini with flat basal nuclei tucked beneath the pink muscularis mucosae.',
        functionRole:
          'Secretes alkaline mucoid bicarbonate fluid that protects duodenal enterocytes by neutralizing acidic gastric chyme and creating optimal pH (~6–7) for pancreatic enzymes.'
      }
    ],
    spottingQuestions: [
      {
        id: 'duo_q1',
        difficulty: 'easy',
        question: 'Which histological structure found within the submucosa is diagnostic of the duodenum?',
        options: ['Peyer’s patches', 'Brunner’s glands', 'Islets of Langerhans', 'Teniae coli'],
        correctIndex: 1,
        explanation:
          'Submucosal Brunner’s glands (compound tubuloacinar mucous glands) are the classic histological hallmark distinguishing the duodenum from the jejunum and ileum.'
      },
      {
        id: 'duo_q2',
        difficulty: 'moderate',
        question: 'What is the primary physiological role of duodenal Brunner’s gland secretions?',
        options: [
          'Secreting intrinsic factor for Vitamin B₁₂ absorption',
          'Producing alkaline mucus to neutralize acidic chyme entering from the stomach',
          'Synthesizing bile salts for lipid emulsification',
          'Housing B-lymphocyte germinal centers'
        ],
        correctIndex: 1,
        explanation:
          'Brunner’s glands secrete viscous alkaline mucus (pH ~8–9) that buffers gastric HCl and protects the proximal duodenal mucosa from peptic ulceration.'
      },
      {
        id: 'duo_q3',
        difficulty: 'moderate',
        question: 'Why do enteric-coated tablets typically dissolve in the duodenum/proximal small intestine rather than the stomach?',
        options: [
          'Enteric polymers ionize and dissolve once alkaline biliary, pancreatic, and Brunner’s gland secretions raise pH above ~5.5',
          'Brunner’s glands secrete pepsin that digests enteric polymers',
          'Stratified squamous peristalsis crushes enteric shells',
          'Submucosal blood vessels directly dissolve the polymer'
        ],
        correctIndex: 0,
        explanation:
          'Enteric coatings (e.g., cellulose acetate phthalate, methacrylic acid copolymers) resist gastric pH (~1.5–2) and dissolve rapidly at small-intestinal pH (≥5.5–6.8).'
      }
    ]
  },

  // =========================================================================
  // 7. JEJUNUM
  // =========================================================================
  {
    id: 'hist_jejunum',
    orderIndex: 7,
    visualId: 'builtin_hist_jejunum',
    subjectId: 'subj_hist_jejunum',
    anatomyCatalogId: 'anat_07_small_intestine',
    organName: 'Jejunum',
    scientificName: 'Jejunum (Middle Small Intestine)',
    regionGroup: 'small_intestine',
    tissueName: 'Jejunal Villi, Goblet Cells, Crypts & Submucosa (Masson’s Trichrome + Paired H&E)',
    stain: 'Masson’s Trichrome (Primary high-clarity mucosal wall; Collagen blue-green) + Paired H&E',
    magnificationNote: 'Low-intermediate full mucosal & submucosal overview (comparative mammalian jejunum in Masson’s + human/mammal H&E pair)',
    specimenScopeNote:
      'Primary slide uses Masson’s trichrome (Merlin-UK, CC BY-SA 3.0, comparative feline jejunum) to give razor-sharp visualization of tall slender villi, pale-blue goblet cells, crypts, and collagenous submucosa; switch to the Secondary View tab for standard pink-purple H&E jejunum.',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f6/SFEC-2012-EXP-CAT-JEJUNUM-MASSON003.JPG/1920px-SFEC-2012-EXP-CAT-JEJUNUM-MASSON003.JPG',
    fullResolutionUrl:
      'https://upload.wikimedia.org/wikipedia/commons/f/f6/SFEC-2012-EXP-CAT-JEJUNUM-MASSON003.JPG',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:SFEC-2012-EXP-CAT-JEJUNUM-MASSON003.JPG',
    width: 3649,
    height: 2825,
    creator: 'Merlin-UK',
    license: 'CC BY-SA 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0',
    attribution: 'Merlin-UK · Wikimedia Commons (CC BY-SA 3.0)',
    verificationStatus: 'source_verified',
    tissueIdentificationGuide:
      'Jejunum is the "absorptive workhorse" of the small intestine—identified histologically by EXCLUSION paired with tallest architecture: very tall, slender, closely packed finger-like villi and prominent plicae circulares, moderate goblet cells, and a clean fibrovascular submucosa containing NEITHER Brunner’s glands (Duodenum) NOR aggregated Peyer’s patches (Ileum)!',
    keyMicroscopicStructures: [
      'Very tall, slender, finger-like intestinal villi maximizing absorptive surface area',
      'Simple columnar enterocytes with striated microvillous border & interspersed pale goblet cells',
      'Lamina propria core with central lymphatic lacteal & smooth muscle fibers',
      'Crypts of Lieberkühn lined above a thin muscularis mucosae',
      'Clean collagenous submucosa (NO Brunner’s glands and NO Peyer’s patches)'
    ],
    histologicalCharacteristics: [
      'Displays the tallest, thickest plicae circulares (valves of Kerckring) and longest, narrowest finger-like villi of the entire GI tract.',
      'Goblet cells increase progressively from duodenum → jejunum → ileum (moderate in jejunum compared to crowded goblet cells in ileum/colon).',
      'Masson’s trichrome stains collagen fibers of lamina propria and submucosa distinctly turquoise/green-blue while epithelial cytoplasm & smooth muscle stain magenta-pink.',
      'Each villus core houses an axial lymphatic capillary (lacteal) responsible for absorbing chylomicrons and highly lipophilic drugs into the thoracic duct.'
    ],
    practicalExamPoints: [
      'Exam rule of thumb: Small intestine villi WITHOUT Brunner’s glands in submucosa AND WITHOUT large Peyer’s patches = JEJUNUM.',
      'Biopharmaceutics highlight: Jejunum accounts for the largest fraction of oral drug absorption (~60–75% of small intestinal uptake) owing to its massive surface area (~200 m²), long villi, high splanchnic blood flow, and favorable pH (~6.0–6.8).',
      'Central lacteals inside jejunal villi enable lymphatic absorption of lipophilic drugs (e.g., halofantrine, testosterone undecanoate, fat-soluble vitamins ADEK), bypassing hepatic first-pass metabolism!'
    ],
    differentialFeatures: [
      {
        compareWith: 'Duodenum',
        distinguishingPoint:
          'Jejunum has taller, narrower finger-like villi and an empty fibrous submucosa without Brunner’s mucous glands.'
      },
      {
        compareWith: 'Ileum',
        distinguishingPoint:
          'Jejunum lacks aggregated Peyer’s patch lymphoid follicles and has longer villi with fewer goblet cells than the terminal ileum.'
      },
      {
        compareWith: 'Colon',
        distinguishingPoint:
          'Jejunum has tall projecting villi; Colon has a completely flat mucosal surface devoid of villi.'
      }
    ],
    acceptedSpotAnswers: ['jejunum', 'small intestine jejunum', 'jejunal mucosa'],
    spottingCluePrompt:
      'Identify the middle small-intestinal segment characterized by very tall, slender, closely packed villi, moderate goblet cells, and a clean collagenous submucosa lacking both Brunner’s glands and Peyer’s patches.',
    structures: [
      {
        id: 'jej_villi',
        shortCode: '1',
        label: 'Tall Slender Finger-Like Villi',
        tissueLayer: 'Mucosa (Luminal Projections)',
        xPercent: 51,
        yPercent: 24,
        regionBox: { x: 32, y: 6, width: 38, height: 36 },
        definition:
          'Elongated, slender mucosal evaginations lined by simple columnar absorptive enterocytes with an apical brush border.',
        location: 'Long parallel vertical finger-like projections spanning the upper 60% of the field',
        diagnosticAppearance:
          'Tall narrow magenta ribbons separated by thin white luminal clefts.',
        functionRole:
          'Maximizes surface area for active and passive absorption of amino acids, glucose, water-soluble vitamins, and orally administered drugs.',
        pharmaceuticalRelevance:
          'Principal absorption window for BCS Class I/II oral drugs and PEPT1 substrates (cephalexin, amoxicillin, enalapril).'
      },
      {
        id: 'jej_goblet',
        shortCode: '2',
        label: 'Goblet Cells (Unicellular Mucous Glands)',
        tissueLayer: 'Villous Epithelium',
        xPercent: 34,
        yPercent: 28,
        regionBox: { x: 26, y: 18, width: 16, height: 20 },
        definition:
          'Specialized secretory epithelial cells distended apically by mucigen droplets that stain pale blue-white in Masson’s trichrome.',
        location: 'Distinct pale oval/circular beads dotted along every villus margin',
        diagnosticAppearance:
          'Regular pale turquoise droplets nestled between purple-magenta enterocyte cytoplasm.',
        functionRole:
          'Secretes protective mucin forming the unstirred mucus layer over brush-border microvilli.'
      },
      {
        id: 'jej_lacteal',
        shortCode: '3',
        label: 'Lamina Propria Core & Central Lacteal',
        tissueLayer: 'Villus Core (Lamina Propria)',
        xPercent: 76,
        yPercent: 21,
        regionBox: { x: 68, y: 12, width: 16, height: 18 },
        definition:
          'Central connective tissue axis inside each villus carrying fenestrated blood capillaries, smooth muscle wisps, and a blind-ended lymphatic lacteal.',
        location: 'Pale vertical core space inside upper-right villi',
        diagnosticAppearance:
          'Open central vascular/lymphatic channel framed by delicate blue-stained collagen fibrils.',
        functionRole:
          'Transports chylomicrons and absorbed lipophilic vitamins/drugs into mesenteric lymphatics, bypassing portal first-pass metabolism.'
      },
      {
        id: 'jej_crypts',
        shortCode: '4',
        label: 'Crypts of Lieberkühn',
        tissueLayer: 'Basal Mucosa',
        xPercent: 50,
        yPercent: 72,
        regionBox: { x: 30, y: 60, width: 40, height: 22 },
        definition:
          'Deep tubular intestinal glands nestled between villus bases and the muscularis mucosae.',
        location: 'Packed deep tubular glands along lower-middle band',
        diagnosticAppearance:
          'Parallel magenta-purple tubules studded with pale goblet droplets.',
        functionRole:
          'Generates dividing stem cells that migrate upward to replenish villous enterocytes and goblet cells.'
      },
      {
        id: 'jej_submucosa',
        shortCode: '5',
        label: 'Clean Collagenous Submucosa (No Brunner’s / No Peyer’s)',
        tissueLayer: 'Tunica Submucosa',
        xPercent: 49,
        yPercent: 92,
        regionBox: { x: 22, y: 85, width: 54, height: 13 },
        definition:
          'Dense irregular fibroelastic connective tissue underlying the muscularis mucosae, notably devoid of glands or lymphoid aggregates.',
        location: 'Bright turquoise-green bottom collagen band',
        diagnosticAppearance:
          'Uniform blue-green Masson collagen stroma with scattered blood vessels and NO pale mucous acini or dense lymphoid nodules.',
        functionRole:
          'Provides mechanical support for plicae circulares folds and houses Meissner’s submucosal nerve plexus.'
      }
    ],
    spottingQuestions: [
      {
        id: 'jej_q1',
        difficulty: 'easy',
        question: 'Which combination of small-intestinal mucosal and submucosal findings identifies a slide as JEJUNUM?',
        options: [
          'Tall slender villi + empty submucosa (no Brunner’s glands, no Peyer’s patches)',
          'Broad villi + submucosal Brunner’s glands',
          'Short villi + prominent Peyer’s patches',
          'Flat luminal surface without villi + dense goblet cells'
        ],
        correctIndex: 0,
        explanation:
          'Jejunum is recognized by very tall slender villi and well-developed plicae circulares, combined with the absence of both Brunner’s glands (duodenum) and Peyer’s patches (ileum).'
      },
      {
        id: 'jej_q2',
        difficulty: 'moderate',
        question: 'In Masson’s trichrome staining of the jejunum, which tissue component stains bright turquoise/blue-green at the base of the slide?',
        options: [
          'Goblet cell mucin only',
          'Collagen fibers in the submucosa and lamina propria',
          'Smooth muscle of muscularis externa',
          'Enterocyte brush border enzymes'
        ],
        correctIndex: 1,
        explanation:
          'Masson’s trichrome uses aniline blue or light green to stain collagen fibers distinctly blue-green while staining smooth muscle and epithelial cytoplasm red/magenta.'
      },
      {
        id: 'jej_q3',
        difficulty: 'difficult',
        question: 'Highly lipophilic drugs (log P > 5) formulated in lipid-based systems can partially bypass hepatic first-pass metabolism by entering which structure inside jejunal villi?',
        options: [
          'Paneth cell granules',
          'Central lymphatic lacteal',
          'Brunner’s gland ducts',
          'Gastric chief cells'
        ],
        correctIndex: 1,
        explanation:
          'Central lacteals inside intestinal villi absorb chylomicron-associated lipophilic drugs directly into mesenteric lymphatics and the thoracic duct, bypassing portal venous delivery to the liver.'
      }
    ],
    secondaryViews: [
      {
        id: 'hist_jejunum_he',
        label: 'H&E Low-Power Villi & Muscularis Wall',
        stain: 'H&E Stain',
        magnificationNote: 'Low-power full-wall H&E reference (Netha Hussain)',
        imageUrl:
          'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7e/Jejunum_of_small_intestine.jpg/1920px-Jejunum_of_small_intestine.jpg',
        fullResolutionUrl:
          'https://upload.wikimedia.org/wikipedia/commons/7/7e/Jejunum_of_small_intestine.jpg',
        sourceUrl: 'https://commons.wikimedia.org/wiki/File:Jejunum_of_small_intestine.jpg',
        width: 2048,
        height: 1536,
        creator: 'Netha Hussain',
        license: 'CC BY-SA 3.0',
        licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0',
        caption: 'Low-power H&E histological section of jejunum displaying tall projecting villi and intact smooth muscle muscularis coat.',
        structures: [
          {
            id: 'jej2_villi',
            shortCode: '1',
            label: 'Jejunal Villi (H&E)',
            tissueLayer: 'Mucosa',
            xPercent: 57,
            yPercent: 48,
            definition: 'Long projecting intestinal villi radiating into the lumen.',
            location: 'Center field pink-purple fronds',
            diagnosticAppearance: 'Tall, narrow finger-like mucosal projections.',
            functionRole: 'Primary site of enzymatic final digestion and oral drug uptake.'
          },
          {
            id: 'jej2_muscularis',
            shortCode: '2',
            label: 'Muscularis Externa',
            tissueLayer: 'Muscular Wall',
            xPercent: 58,
            yPercent: 71,
            definition: 'Bilayered pink smooth muscle wall driving peristalsis and segmentation.',
            location: 'Curved lower pink muscular band',
            diagnosticAppearance: 'Dense pink smooth muscle coat beneath thin submucosa.',
            functionRole: 'Mixes chyme with villi (segmentation) and propels contents distally.'
          }
        ]
      }
    ]
  },

  // =========================================================================
  // 8. ILEUM
  // =========================================================================
  {
    id: 'hist_ileum',
    orderIndex: 8,
    visualId: 'builtin_hist_ileum',
    subjectId: 'subj_hist_ileum',
    anatomyCatalogId: 'anat_07_small_intestine',
    organName: 'Ileum',
    scientificName: 'Ileum (Distal Small Intestine)',
    regionGroup: 'small_intestine',
    tissueName: 'Terminal Ileum — Peyer’s Patches, Crypts & Goblet-Rich Villi (H&E)',
    stain: 'H&E (Hematoxylin & Eosin)',
    magnificationNote: 'Low magnification highlighting Peyer’s patch follicles (paired high-res transverse villi & goblet cell slide included)',
    specimenScopeNote:
      'Primary mucosal biopsy of normal human terminal ileum showcasing prominent Peyer’s patch secondary lymphoid follicles, crypts, and villi. Secondary CC0 view reveals cellular cross-sections of ileal villi with goblet cells & central lamina propria cores.',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4f/Ileum_biopsy_with_lymphoid_tissue%2C_low_mag.jpg/1920px-Ileum_biopsy_with_lymphoid_tissue%2C_low_mag.jpg',
    fullResolutionUrl:
      'https://upload.wikimedia.org/wikipedia/commons/4/4f/Ileum_biopsy_with_lymphoid_tissue%2C_low_mag.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Ileum_biopsy_with_lymphoid_tissue,_low_mag.jpg',
    width: 4272,
    height: 2848,
    creator: 'CoRus13',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
    attribution: 'CoRus13 · Wikimedia Commons (CC BY-SA 4.0)',
    verificationStatus: 'source_verified',
    tissueIdentificationGuide:
      'Look for the unmistakable combination of SMALL INTESTINAL VILLI plus massive dark-purple aggregated lymphoid follicles (Peyer’s patches / GALT) expanding the lamina propria and submucosa, covered by specialized follicle-associated M-cell dome epithelium and surrounded by shorter villi rich in goblet cells.',
    keyMicroscopicStructures: [
      'Peyer’s patches — aggregated MALT secondary lymphoid follicles with germinal centers',
      'Crypts of Lieberkühn displaced around lymphoid nodules',
      'Shorter ileal villi containing abundant goblet cells',
      'Follicle-associated epithelium (M-cells sampling luminal antigens)'
    ],
    histologicalCharacteristics: [
      'Peyer’s patches are non-encapsulated aggregates of B-cell lymphoid follicles (often showing paler central germinal centers and dark lymphocyte mantle zones) concentrated along the anti-mesenteric border of the ileum.',
      'Villi are noticeably shorter, sparser, and have a higher proportion of pale goblet cells than the duodenum or jejunum.',
      'Overlying follicle-associated epithelium lacks goblet cells and contains microfold (M) cells that transcytose luminal bacteria/vaccines directly to underlying dendritic cells & lymphocytes.'
    ],
    practicalExamPoints: [
      'Diagnostic hallmark: Small intestinal villi + massive aggregated lymphoid nodules (Peyer’s patches) = ILEUM.',
      'Unique absorption roles of Terminal Ileum: Intrinsic Factor–Vitamin B₁₂ complex uptake (cubilin receptor) AND active enterohepatic bile salt reabsorption (ASBT transporter).',
      'Clinical link: Crohn’s disease frequently inflames the terminal ileum; typhoid fever (Salmonella Typhi) ulcerates Peyer’s patches longitudinally.'
    ],
    differentialFeatures: [
      {
        compareWith: 'Duodenum',
        distinguishingPoint:
          'Ileum shows dense purple lymphoid follicles (Peyer’s patches) and abundant goblet cells; Duodenum shows pale foamy mucous Brunner’s glands in submucosa.'
      },
      {
        compareWith: 'Appendix / Colon',
        distinguishingPoint:
          'Appendix also has dense lymphoid follicles, but Appendix & Colon completely LACK intestinal villi; Ileum clearly retains true mucosal villi surrounding the Peyer’s patch.'
      }
    ],
    acceptedSpotAnswers: ['ileum', 'terminal ileum', 'small intestine ileum', "peyer's patch"],
    spottingCluePrompt:
      'Identify the distal small-intestinal segment displaying intact mucosal villi alongside massive dark-purple aggregated lymphoid follicles (GALT) in the lamina propria and submucosa.',
    structures: [
      {
        id: 'ile_peyer',
        shortCode: '1',
        label: 'Peyer’s Patch (Aggregated GALT Lymphoid Follicles)',
        tissueLayer: 'Mucosa & Submucosa (GALT)',
        xPercent: 42,
        yPercent: 35,
        regionBox: { x: 22, y: 20, width: 40, height: 28 },
        definition:
          'Large unencapsulated aggregate of secondary B-cell lymphoid follicles (GALT) characteristic of the terminal ileum.',
        location: 'Dense dark-purple oval lymphoid mass dominating upper-left biopsy',
        diagnosticAppearance:
          'Tightly packed sea of small dark-blue lymphocyte nuclei forming secondary lymphoid follicles with lighter germinal centers.',
        functionRole:
          'Performs mucosal immune surveillance, antigen sampling via M-cells, and IgA plasma cell priming against enteric pathogens.',
        pharmaceuticalRelevance:
          'Target tissue for oral mucosal vaccines (e.g., oral polio, rotavirus, typhoid vaccines) transcytosed by follicle-associated M-cells.'
      },
      {
        id: 'ile_crypts',
        shortCode: '2',
        label: 'Crypts of Lieberkühn Adjacent to Lymphoid Aggregate',
        tissueLayer: 'Basal Mucosa',
        xPercent: 49,
        yPercent: 56,
        regionBox: { x: 36, y: 48, width: 28, height: 16 },
        definition:
          'Cross-sectioned intestinal crypt glands wedged immediately adjacent to the lymphoid aggregate.',
        location: 'Cluster of rounded glandular rings just below the dense purple Peyer’s patch',
        diagnosticAppearance:
          'Circular purple-rimmed tubules perforated by pale goblet cell mucin droplets.',
        functionRole:
          'Maintains epithelial cell renewal and Paneth cell innate antimicrobial peptide secretion.'
      },
      {
        id: 'ile_villi',
        shortCode: '3',
        label: 'Shorter Ileal Villi & Surface Enterocytes',
        tissueLayer: 'Mucosa (Luminal)',
        xPercent: 77,
        yPercent: 57,
        regionBox: { x: 66, y: 44, width: 20, height: 26 },
        definition:
          'Broader, shorter finger-like villi protruding around the lymphoid dome perimeter.',
        location: 'Distinct elongated finger-shaped fronds along right and lower-left margins',
        diagnosticAppearance:
          'Pink brush-border columnar fronds studded prominently with pale white-blue goblet vacuoles.',
        functionRole:
          'Absorbs Vitamin B₁₂–Intrinsic Factor complexes and actively reclaims ~95% of bile salts for enterohepatic recycling.',
        pharmaceuticalRelevance:
          'Ileal bile acid sequestrants (cholestyramine, colesevelam) bind bile acids in the lumen to lower LDL cholesterol; terminal ileal disease causes B₁₂ deficiency.'
      },
      {
        id: 'ile_goblet_villi',
        shortCode: '4',
        label: 'Cross-Sectioned Goblet-Rich Villi',
        tissueLayer: 'Mucosa',
        xPercent: 54,
        yPercent: 75,
        regionBox: { x: 40, y: 66, width: 28, height: 16 },
        definition:
          'Transversely cut intestinal villi illustrating peripheral enterocytes/goblet cells encircling cellular lamina propria cores.',
        location: 'Cluster of free-floating oval villus rings along bottom perimeter',
        diagnosticAppearance:
          'Oval rings bordered by prominent pale goblet cells surrounding a central capillary/lacteal core.',
        functionRole:
          'Provides heavy mucus lubrication near the ileocecal junction as chyme thickens.'
      }
    ],
    spottingQuestions: [
      {
        id: 'ile_q1',
        difficulty: 'easy',
        question: 'Which lymphoid structure protruding into the mucosa and submucosa identifies this slide as the ILEUM?',
        options: ['Palatine tonsil', 'Peyer’s patch', 'Brunner’s gland', 'Splenic white pulp'],
        correctIndex: 1,
        explanation:
          'Peyer’s patches are aggregated lymphoid follicles of gut-associated lymphoid tissue (GALT) uniquely concentrated in the ileum.'
      },
      {
        id: 'ile_q2',
        difficulty: 'moderate',
        question: 'Which two essential physiological substances are selectively absorbed almost exclusively in the terminal ileum?',
        options: [
          'Iron and folate',
          'Vitamin B₁₂–Intrinsic Factor complex and conjugated bile salts',
          'Ethanol and aspirin',
          'Calcium and hydrochloric acid'
        ],
        correctIndex: 1,
        explanation:
          'Terminal ileal enterocytes express cubilin receptors for IF–Vitamin B₁₂ uptake and ASBT transporters for ~95% enterohepatic bile salt recycling.'
      },
      {
        id: 'ile_q3',
        difficulty: 'difficult',
        question: 'Why are BOTH the Appendix and the Colon easily ruled out when inspecting an Ileum slide with lymphoid follicles?',
        options: [
          'Appendix lacks lymphoid tissue completely',
          'Ileum displays true intestinal villi surrounding the lymphoid nodules, whereas Appendix and Colon lack villi',
          'Ileum lacks goblet cells entirely',
          'Appendix has Brunner’s glands'
        ],
        correctIndex: 1,
        explanation:
          'Although the vermiform appendix also contains abundant lymphoid follicles, neither the appendix nor the colon possesses true intestinal villi.'
      }
    ],
    secondaryViews: [
      {
        id: 'hist_ileum_villi_cs',
        label: 'Cross-Section of Ileal Villi & Goblet Cells (H&E)',
        stain: 'H&E Stain',
        magnificationNote: 'High-clarity transverse section across terminal ileal villi',
        imageUrl:
          'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4c/Cross-section_histology_of_small_intestinal_villi_of_the_terminal_ileum.jpg/1920px-Cross-section_histology_of_small_intestinal_villi_of_the_terminal_ileum.jpg',
        fullResolutionUrl:
          'https://upload.wikimedia.org/wikipedia/commons/4/4c/Cross-section_histology_of_small_intestinal_villi_of_the_terminal_ileum.jpg',
        sourceUrl:
          'https://commons.wikimedia.org/wiki/File:Cross-section_histology_of_small_intestinal_villi_of_the_terminal_ileum.jpg',
        width: 2048,
        height: 1532,
        creator: 'Mikael Häggström, M.D.',
        license: 'CC0',
        licenseUrl: 'http://creativecommons.org/publicdomain/zero/1.0/deed.en',
        caption: 'Transverse cross-section of terminal ileal villi revealing hexagonal villus geometry, brush-border enterocytes, numerous clear goblet cells, and lamina propria central cores.',
        structures: [
          {
            id: 'ile2_enterocytes',
            shortCode: '1',
            label: 'Absorptive Enterocytes & Brush Border',
            tissueLayer: 'Villous Epithelium',
            xPercent: 45,
            yPercent: 25,
            definition: 'Simple columnar absorptive cells radially arranged around each villus perimeter with basal nuclei and microvillous rim.',
            location: 'Pink outer epithelial ring of polygonal villus cross-sections',
            diagnosticAppearance: 'Aligned dark elongated basal nuclei beneath crisp pink apical cytoplasm.',
            functionRole: 'Nutrient, B₁₂, and bile acid absorption.'
          },
          {
            id: 'ile2_goblet',
            shortCode: '2',
            label: 'Goblet Cell Mucin Vacuoles',
            tissueLayer: 'Villous Epithelium',
            xPercent: 59,
            yPercent: 42,
            definition: 'Numerous clear/pale oval mucin-filled goblet cells wedged between pink enterocytes.',
            location: 'Prominent pale oval droplets dotting every villus ring',
            diagnosticAppearance: 'Pale clear rounded droplets contrasting against pink enterocytes.',
            functionRole: 'Secretes lubricating protective mucin.'
          },
          {
            id: 'ile2_core',
            shortCode: '3',
            label: 'Lamina Propria Core & Lacteal',
            tissueLayer: 'Villus Core',
            xPercent: 50,
            yPercent: 53,
            definition: 'Cellular connective tissue core containing lymphocytes, capillaries, and central lacteal.',
            location: 'Central cellular hub inside each polygonal villus profile',
            diagnosticAppearance: 'Loosely cellular center with pink capillary RBCs and scattered immune cells.',
            functionRole: 'Supports villus immune defense and systemic absorption.'
          }
        ]
      }
    ]
  },

  // =========================================================================
  // 9. LARGE INTESTINE (COLON)
  // =========================================================================
  {
    id: 'hist_colon',
    orderIndex: 9,
    visualId: 'builtin_hist_colon',
    subjectId: 'subj_hist_colon',
    anatomyCatalogId: 'anat_08_large_intestine',
    organName: 'Large intestine (Colon)',
    scientificName: 'Colon / Intestinum crassum',
    regionGroup: 'large_intestine',
    tissueName: 'Normal Colonic Mucosa — Straight Crypts & Abundant Goblet Cells (H&E)',
    stain: 'H&E (Hematoxylin & Eosin)',
    magnificationNote: 'Intermediate magnification normal human colonic mucosa biopsy',
    specimenScopeNote:
      'Normal human colonic mucosal biopsy displaying flat luminal surface, parallel straight Crypts of Lieberkühn packed with goblet cells, lamina propria, and muscularis mucosae. In full surgical wall sections, outer longitudinal muscle is uniquely condensed into three bands (teniae coli).',
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/b/be/Normal_colonic_mucosa.jpg',
    fullResolutionUrl: 'https://upload.wikimedia.org/wikipedia/commons/b/be/Normal_colonic_mucosa.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Normal_colonic_mucosa.jpg',
    width: 1503,
    height: 654,
    creator: 'Ed Uthman, MD',
    license: 'CC BY-SA 2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/2.0',
    attribution: 'Ed Uthman, MD · Wikimedia Commons (CC BY-SA 2.0)',
    verificationStatus: 'source_verified',
    tissueIdentificationGuide:
      'Recognize the colon instantaneously by a completely FLAT luminal surface (ZERO villi!) opening straight down into uniform, parallel, test-tube-like Crypts of Lieberkühn packed wall-to-wall with pale mucin-filled GOBLET CELLS sitting directly over a crisp pink muscularis mucosae.',
    keyMicroscopicStructures: [
      'Flat absorptive luminal surface epithelium — complete absence of villi',
      'Straight, parallel, unbranched Crypts of Lieberkühn (colonic intestinal glands)',
      'Abundant mucin-distended goblet cells packing the crypts',
      'Cellular lamina propria with scattered immune cells between crypts',
      'Continuous muscularis mucosae at crypt bases (plus teniae coli in outer muscularis externa)'
    ],
    histologicalCharacteristics: [
      'Total absence of villi and absence of plicae circulares; surface epithelium is flat and predominantly absorptive (colonocytes reclaiming water and Na⁺/Cl⁻).',
      'Crypts of Lieberkühn are deep, straight, closely packed tubular test-tubes extending perpendicularly down to the muscularis mucosae.',
      'Goblet cells reach their highest density in the entire GI tract—packed side-by-side inside colonic crypts to lubricate dehydrating fecal contents (note: Paneth cells are typically absent beyond the cecum/ascending colon).',
      'Outer longitudinal muscularis externa (visible in full-wall sections) gathers into three thick bands called teniae coli whose tonic contraction creates haustral pouches.'
    ],
    practicalExamPoints: [
      'Spotter mantra for Colon: "No villi, flat top, straight test-tube crypts jammed full of goblet cells!"',
      'Colon vs Small Intestine: Small intestine ALWAYS has projecting villi; Colon is FLAT across the top with inward crypts only.',
      'Pharmaceutical relevance: Colonic bacteria cleave prodrugs like sulfasalazine (releasing active 5-ASA / mesalazine for ulcerative colitis) and metabolize lactulose into acidic osmotic short-chain fatty acids.'
    ],
    differentialFeatures: [
      {
        compareWith: 'Small Intestine (Duodenum / Jejunum / Ileum)',
        distinguishingPoint:
          'Colon lacks intestinal villi completely, showing a flat surface epithelium and massively higher goblet-cell density within straight parallel crypts.'
      },
      {
        compareWith: 'Stomach',
        distinguishingPoint:
          'Stomach also lacks villi, but Stomach has pale uniform foveolar mucous cells without goblet cells and deep two-toned pink/purple acid glands; Colon crypts are packed with distinct round pale goblet droplets.'
      }
    ],
    acceptedSpotAnswers: [
      'large intestine',
      'colon',
      'large intestine (colon)',
      'intestinum crassum',
      'colonic mucosa'
    ],
    spottingCluePrompt:
      'Identify the distal digestive organ showing a completely flat luminal surface devoid of villi, underlain by straight parallel tubular crypts densely packed with goblet cells.',
    structures: [
      {
        id: 'col_surface',
        shortCode: '1',
        label: 'Flat Surface Epithelium (Absence of Villi)',
        tissueLayer: 'Mucosa (Luminal Border)',
        xPercent: 45,
        yPercent: 25,
        regionBox: { x: 22, y: 20, width: 46, height: 10 },
        definition:
          'Smooth, non-villous simple columnar border of absorptive colonocytes and surface goblet cells facing the colonic lumen.',
        location: 'Horizontal purple epithelial rim running uninterrupted across upper tissue edge',
        diagnosticAppearance:
          'Flat surface without upward finger-like projections; openings of crypts dip directly downward.',
        functionRole:
          'Reclaims remaining water (~1.4 L/day) and Na⁺/Cl⁻ electrolytes while secreting K⁺ and HCO₃⁻ under aldosterone regulation.',
        pharmaceuticalRelevance:
          'Site of action for osmotic laxatives (PEG, lactulose), stimulant laxatives (bisacodyl, sennosides), and topical 5-ASA anti-inflammatories.'
      },
      {
        id: 'col_crypts',
        shortCode: '2',
        label: 'Straight Tubular Crypts of Lieberkühn',
        tissueLayer: 'Mucosa (Glandular Zone)',
        xPercent: 39,
        yPercent: 59,
        regionBox: { x: 28, y: 36, width: 22, height: 42 },
        definition:
          'Deep, parallel, unbranched "test-tube" invaginations extending uniformly down to the muscularis mucosae.',
        location: 'Vertically oriented parallel elongated tubular glands spanning mid-mucosa',
        diagnosticAppearance:
          'Uniform vertical test-tube arrangement ("test tubes in a rack") showing clear central lumens.',
        functionRole:
          'Replenishes surface colonocytes every ~4–6 days and produces continuous alkaline mucus.'
      },
      {
        id: 'col_goblet',
        shortCode: '3',
        label: 'Abundant Mucin-Rich Goblet Cells',
        tissueLayer: 'Crypt Epithelium',
        xPercent: 56,
        yPercent: 64,
        regionBox: { x: 48, y: 44, width: 16, height: 34 },
        definition:
          'Unicellular mucin-secreting glands packed tightly along crypt walls, distended by pale lavender-white mucin droplets.',
        location: 'Tightly crowded pale bubbly droplets lining every straight crypt',
        diagnosticAppearance:
          'Foamy bubbly clusters of clear/pale-violet oval vacuoles crowding out absorptive cells inside crypts.',
        functionRole:
          'Lubricates increasingly solid fecal bolus and protects mucosa from resident commensal microbiota.',
        pharmaceuticalRelevance:
          'Commensal colonic microbiota synthesizes Vitamin K₂ and cleaves azo-prodrugs (sulfasalazine, balsalazide, olsalazine) via bacterial azoreductase.'
      },
      {
        id: 'col_lp',
        shortCode: '4',
        label: 'Cellular Lamina Propria',
        tissueLayer: 'Mucosa (Intercryptal Stroma)',
        xPercent: 62,
        yPercent: 42,
        regionBox: { x: 56, y: 32, width: 12, height: 22 },
        definition:
          'Immunologically active loose connective tissue wedged between adjacent colonic crypts containing lymphocytes, plasma cells, and macrophages.',
        location: 'Pale speckled spaces dotted with dark round lymphoid nuclei between vertical crypts',
        diagnosticAppearance:
          'Loose stroma peppered with scattered dark mononuclear immune nuclei and fine capillaries.',
        functionRole:
          'Produces secretory IgA antibodies defending the mucosa against luminal colonic bacteria.'
      },
      {
        id: 'col_mm',
        shortCode: '5',
        label: 'Muscularis Mucosae',
        tissueLayer: 'Mucosal Base',
        xPercent: 58,
        yPercent: 89,
        regionBox: { x: 32, y: 83, width: 50, height: 11 },
        definition:
          'Thin pink smooth muscle sheet running cleanly beneath the uniform bases of all colonic crypts.',
        location: 'Continuous horizontal eosinophilic pink band along bottom edge of crypts',
        diagnosticAppearance:
          'Dense pink smooth muscle strand marking the deep mucosal boundary (crypt bases sit directly atop it without architectural distortion).',
        functionRole:
          'Provides subtle mucosal support and assists crypt mucus expulsion.'
      }
    ],
    spottingQuestions: [
      {
        id: 'col_q1',
        difficulty: 'easy',
        question: 'Which hallmark feature immediately distinguishes the Large Intestine (Colon) from all three segments of the Small Intestine?',
        options: [
          'Presence of Brunner’s glands in the submucosa',
          'Complete absence of intestinal villi with a flat luminal surface and abundant goblet cells in straight crypts',
          'Presence of stratified squamous surface epithelium',
          'Presence of parietal and chief cells'
        ],
        correctIndex: 1,
        explanation:
          'Unlike the duodenum, jejunum, and ileum, the colon has NO intestinal villi—only a flat absorptive surface dipping into straight crypts packed with goblet cells.'
      },
      {
        id: 'col_q2',
        difficulty: 'moderate',
        question: 'Why are colonic crypts packed with such a dense proportion of goblet cells compared with proximal GI segments?',
        options: [
          'To secrete hydrochloric acid for bacterial killing',
          'To secrete copious lubricating mucus as water is reclaimed and fecal matter solidifies',
          'To secrete pancreatic lipase',
          'To absorb Vitamin B₁₂ directly'
        ],
        correctIndex: 1,
        explanation:
          'As the colon reabsorbs ~1.4 L/day of residual water, heavy mucin lubrication from goblet cells protects the mucosa from mechanical abrasion by firming feces.'
      },
      {
        id: 'col_q3',
        difficulty: 'difficult',
        question: 'In inflammatory bowel disease pharmacology, how is colonic microbiota leveraged by the prodrug sulfasalazine?',
        options: [
          'Goblet cells oxidize sulfasalazine into active mesalazine',
          'Colonic bacterial azoreductases cleave its azo bond to release active 5-aminosalicylic acid (5-ASA) locally in the colon',
          'Muscularis mucosae pumps sulfasalazine into hepatic sinusoids',
          'Acidic colonic secretions hydrolyze its ester group'
        ],
        correctIndex: 1,
        explanation:
          'Colonic commensal flora produce azoreductase enzymes that cleave sulfasalazine at the colon target site into sulfapyridine and active anti-inflammatory 5-ASA.'
      }
    ]
  }
];

export const DIGESTIVE_HISTOLOGY_BY_ID: Record<string, DigestiveHistologySpecimen> =
  Object.fromEntries(DIGESTIVE_HISTOLOGY_SPECIMENS.map((s) => [s.id, s]));

/**
 * Generates Visual Library `VisualMediaItem` records backed by the verified Wikimedia Commons
 * microscopy images so Visual Library, Study Mode, Anatomy Explorer, Practical Visual Intelligence,
 * and Command Palette share a single authentic catalog without duplicate assets.
 */
export function toDigestiveVisualMediaItems(): VisualMediaItem[] {
  return DIGESTIVE_HISTOLOGY_SPECIMENS.map((spec) => ({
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
      'histology',
      'digestive system',
      'microscopy',
      ...spec.structures.map((st) => st.label.toLowerCase())
    ],
    experiments: ['Exp 1', 'Exp 2', 'Exp 3'],
    equipment: ['Compound Microscope', 'H&E Stained Histological Slide'],
    tags: [
      'histology',
      'digestive',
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

/**
 * Generates synced `AcademicSubjectResource` entries for `ACADEMIC_SUBJECTS`
 * so inspecting any digestive histology plate inside Visual Library or Study Mode
 * displays complete academic sections, verified annotations, and exam self-checks.
 */
export function toDigestiveAcademicSubjects(): Record<string, AcademicSubjectResource> {
  const map: Record<string, AcademicSubjectResource> = {};
  for (const spec of DIGESTIVE_HISTOLOGY_SPECIMENS) {
    map[spec.subjectId] = {
      id: spec.subjectId,
      domain: 'histology_microscopy',
      defaultCategory: 'microscopy',
      departments: ['anatomy'],
      identification: {
        primaryName: `${spec.organName} Histological Section`,
        scientificOrChemicalName: spec.scientificName,
        commonNames: [spec.organName, spec.tissueName],
        classification: `Digestive System Histology (${spec.stain})`,
        taxonomyOrCode: 'BP104T / BP109P Exp 1–3'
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
      relatedTopics: ['Digestive System', 'Primary Tissues & Microscopy'],
      relatedSubjectIds: ['subj_compound_microscope'],
      pharmaLabLinks: [
        {
          id: `link_${spec.id}_lab`,
          moduleId: 'histology',
          tab: spec.id,
          label: `Open ${spec.organName} in Virtual Microscope`,
          kind: 'simulator',
          description: 'Inspect at 4×–100× optical zoom, toggle labels, or test yourself in Spotting Mode.'
        },
        {
          id: `link_${spec.id}_anat`,
          moduleId: 'anatomy',
          tab: 'explorer',
          label: `${spec.organName} in Anatomy Explorer`,
          kind: 'topic',
          description: 'Review gross anatomy, physiology, and pharmacology alongside histological layers.'
        }
      ],
      equipmentNames: ['Compound Microscope'],
      drugNames: [],
      diseaseNames: [],
      textbookKeywords: [
        spec.organName.toLowerCase(),
        spec.scientificName.toLowerCase(),
        'histology',
        'digestive'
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
          title: 'Ross & Wilson Anatomy and Physiology in Health and Illness / Tortora Principles of Anatomy',
          sourceType: 'textbook',
          citation: 'BP104T Official Reference Textbooks — Digestive System Microscopic & Wall Layers'
        }
      ],
      contentStatus: 'verified-curriculum',
      accuracyNotes: `${spec.specimenScopeNote} Coordinates verified directly against source micrograph (${spec.width}×${spec.height}).`
    };
  }
  return map;
}
