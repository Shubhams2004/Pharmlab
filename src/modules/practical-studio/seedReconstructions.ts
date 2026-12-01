import {
  EquationSpec,
  ObservationColumn,
  ObservationRow,
  PracticalMcqItem,
  TroubleshootingItem,
  VivaQuestionItem
} from './types';

export interface CuratedPracticalSeed {
  catalogEntryId: string;
  aim: string;
  learningObjectives: string[];
  scientificPrinciple: string;
  detailedTheory: string;
  relevantConcepts: string[];
  pharmaceuticalSignificance: string;
  applications: string[];
  apparatusAndInstruments: string[];
  chemicalsAndReagents: string[];
  materialsOrSpecimens: string[];
  equipmentSpecifications: string[];
  apparatusArrangement: string;
  setupExplanation: string;
  instrumentIdentification: string[];
  preparationSteps: string[];
  executionSteps: string[];
  checkpoints: string[];
  expectedProcess: string;
  criticalPrecautions: string[];
  observationColumns: ObservationColumn[];
  illustrativeSampleRows: ObservationRow[];
  observationNotes: string;
  calculatorMode?:
    | 'none'
    | 'percentage_assay'
    | 'alligation_dilution'
    | 'stomatal_index'
    | 'percentage_yield'
    | 'swelling_ash_qc'
    | 'arrhenius_t90'
    | 'hemocytometry_rbc_wbc'
    | 'limit_test_ppm';
  equations: EquationSpec[];
  calculationSteps: string[];
  workedExample: string;
  calculationInterpretation: string;
  resultFormatTemplate: string;
  interpretationGuidance: string;
  scientificSignificance: string;
  expectedReferenceRange: string;
  chemicalHandling: string[];
  biologicalSafety: string[];
  instrumentPrecautions: string[];
  wasteDisposal: string[];
  riskWarnings: string[];
  troubleshooting: TroubleshootingItem[];
  vivaQuestions: VivaQuestionItem[];
  mcqs: PracticalMcqItem[];
  assessmentCriteria: string[];
  textbooks: string[];
  labManuals: string[];
  pharmacopoeialRefs: string[];
}

interface SpecRule {
  match: (id: string) => boolean;
  build: (id: string, title: string) => CuratedPracticalSeed;
}

const BP107P_SPECIFICS: Record<
  string,
  {
    principle: string;
    reagents: string[];
    apparatus: string[];
    steps: string[];
    calc: string;
    worked: string;
    refRange: string;
    label: string;
    mode: CuratedPracticalSeed['calculatorMode'];
  }
> = {
  bp107p_exp1_calculations: {
    principle:
      'Alligation alternate determines the proportion by weight or volume in which two preparations of known strengths must be mixed to yield a desired intermediate strength; C1V1 = C2V2 governs simple aqueous or alcoholic dilution.',
    reagents: ['High-strength stock liquid (e.g., 95% v/v Alcohol or 20% w/v solution)', 'Low-strength diluent or Purified Water IP'],
    apparatus: ['Class-A Measuring Cylinders (100 mL, 500 mL)', 'Pipettes', 'Glass Mixing Beaker & Stirring Rod'],
    steps: [
      'Place desired target strength in the center of the alligation grid; place stronger % at top-left and weaker % at bottom-left.',
      'Subtract diagonally across the center to obtain positive part ratios.',
      'Convert parts to volumes/weights scaled to total required batch size and confirm volume contraction corrections for hydroalcoholic mixtures.'
    ],
    calc: 'Parts Strong = |Target − Low|; Parts Weak = |High − Target|; Volume Strong = (Parts Strong / Total Parts) × V_total',
    worked: 'Illustrative Example: Mix 90% and 20% alcohol to make 700 mL of 50% alcohol → Parts 90% = 50−20 = 30; Parts 20% = 90−50 = 40; Volume 90% = 300 mL, Volume 20% = 400 mL.',
    refRange: 'Calculated target concentration within ±1.0% of ordered strength.',
    label: 'Verify volumetric temperature (20°C/25°C) before reading alcoholometer meniscus.',
    mode: 'alligation_dilution'
  },
  bp107p_sol_ammonium: {
    principle:
      'Glacial acetic acid is neutralized quantitatively by strong ammonia solution to form soluble ammonium acetate (CH₃COOH + NH₃·H₂O → CH₃COONH₄ + H₂O) buffered near pH 7.0–7.5 using bromothymol blue indicator.',
    reagents: ['Glacial Acetic Acid (45.3 g)', 'Strong Ammonia Solution (~65 mL)', 'Purified Water IP', 'Bromothymol Blue indicator solution'],
    apparatus: ['250 mL Beaker', '50 mL Burette/Measuring Cylinder', 'Glass Stirring Rod', 'Spot Porcelain Plate'],
    steps: [
      'Dilute weighed glacial acetic acid with 35 mL purified water in a cooled beaker inside fume hood.',
      'Add strong ammonia solution gradually while stirring and testing external drops on spot plate with bromothymol blue until neutral green-blue.',
      'Adjust volume to 100 mL with purified water, filter if hazy, transfer to well-closed bottle, and affix auxiliary dilution label.'
    ],
    calc: 'Scaling Formula: Qty_batch = Qty_master × (V_required / 100 mL)',
    worked: 'Illustrative Example: For 50 mL batch (Factor 0.5): Glacial Acetic Acid = 22.65 g; adjust ammonia to neutrality and q.s. 50 mL.',
    refRange: 'Clear, colorless liquid with faint acetous/ammoniacal odor; pH 7.0–7.5; wt/mL ~1.09 g/mL (IP).',
    label: 'Dilute well with water before administration.',
    mode: 'alligation_dilution'
  },
  bp107p_sol_cresol: {
    principle:
      'Linseed/vegetable oil undergoes alkaline saponification with KOH on a water bath to form a water-soluble potassium soap micellar matrix that solubilizes 50% v/v poorly water-soluble cresol into a clear disinfectant solution (Lysol).',
    reagents: ['Cresol IP (50.0 mL)', 'Linseed Oil (18.0 g)', 'Potassium Hydroxide (4.2 g)', 'Purified Water q.s. to 100 mL'],
    apparatus: ['Tared Beaker', 'Water Bath', 'Measuring Cylinder', 'Amber Glass Dispensing Bottle'],
    steps: [
      'Dissolve KOH in 25 mL purified water and heat gently on a water bath.',
      'Add vegetable oil with brisk stirring until saponification passes clear water dilution test (no oily globules).',
      'Cool slightly, blend in measured cresol carefully inside fume hood, make up to 100 mL, and dispense in amber bottle.'
    ],
    calc: 'Working Volume = Master Qty × (Batch Vol / 100 mL)',
    worked: 'Illustrative Example: 50 mL cresol in 100 mL final product = 50% v/v cresol strength.',
    refRange: 'Clear amber-brown viscous solution forming clear opalescent/soap solution on dilution in distilled water.',
    label: 'FOR EXTERNAL USE ONLY · POISON / DISINFECTANT — DILUTE BEFORE USE.',
    mode: 'alligation_dilution'
  },
  bp107p_sol_lugol: {
    principle:
      'Elemental iodine has low aqueous solubility (~0.03% w/v); excess potassium iodide reacts reversibly (I₂ + KI ⇌ KI₃) to generate freely water-soluble triiodide ions.',
    reagents: ['Iodine IP (5.0 g)', 'Potassium Iodide IP (10.0 g)', 'Purified Water q.s. to 100 mL'],
    apparatus: ['Glass Mortar & Pestle (non-staining)', 'Amber Graduated Cylinder', 'Amber Glass Screw-Cap Bottle'],
    steps: [
      'Dissolve KI completely in minimal (~10 mL) purified water inside a glass mortar (never unglazed porcelain).',
      'Add iodine crystals and triturate gently until completely dissolved into deep reddish-brown triiodide solution.',
      'Transfer quantitatively and adjust volume to 100 mL in amber container.'
    ],
    calc: 'KI:I₂ Weight Ratio = 2:1 (10 g KI per 5 g I₂ per 100 mL).',
    worked: 'Illustrative Example: For 25 mL batch (Factor 0.25): I₂ = 1.25 g, KI = 2.50 g, Purified Water q.s. 25 mL.',
    refRange: 'Deep brown clear aqueous solution (5% w/v elemental I₂ equivalent).',
    label: 'Store in tightly closed light-resistant amber bottle; dilute with milk or water if internal.',
    mode: 'alligation_dilution'
  },
  bp107p_syp_simple: {
    principle:
      'Simple Syrup IP is a near-saturated 66.7% w/w (85% w/v) sucrose solution whose high osmotic pressure inhibits microbial proliferation without chemical preservatives.',
    reagents: ['Sucrose IP (66.7 g)', 'Purified Water IP q.s. to 100.0 g (weight/weight)'],
    apparatus: ['Tared Borosilicate Beaker', 'Water Bath', 'Thermometer', 'Muslin / Cotton Filter Cloth'],
    steps: [
      'Weigh 66.7 g refined sucrose into a tared beaker with ~33 mL freshly boiled purified water.',
      'Warm on water bath below 80°C with stirring until dissolved (avoid prolonged boiling to prevent caramelization and sucrose inversion).',
      'Strain hot through moistened cotton/muslin and adjust final net weight to 100.0 g with warm purified water.'
    ],
    calc: '% w/w Sucrose = (Weight of Sucrose / Total Weight of Syrup) × 100 = 66.7% w/w (Sp. Gr. ~1.313 g/mL).',
    worked: 'Illustrative Example: Weight of 100 mL Simple Syrup ≈ 131.3 g containing 85 g sucrose.',
    refRange: 'Clear, colorless/pale straw sweet syrupy liquid; specific gravity ~1.31 at 25°C.',
    label: 'Store in completely filled, tightly stoppered container in cool place (prevent cap crystallization).',
    mode: 'alligation_dilution'
  }
};

const COMPENDIUM_RULES: SpecRule[] = [
  {
    match: (id) => id.startsWith('bp107p_'),
    build: (id, title) => {
      const spec = BP107P_SPECIFICS[id];
      const fallbackPrinciple =
        'Extemporaneous pharmaceutical compounding relies on precise Master Formula scaling, geometric dilution or levigation for content uniformity, selection of compatible containers, and pharmacopoeial auxiliary labeling.';
      const fallbackSteps = [
        'Calculate exact Working Batch Formula quantities from the Master Formula using Batch Factor = Requested Size / Master Size.',
        'Weigh solid actives on calibrated balance; pass coarse/potent solids through Sieve #60/#120 to prevent grittiness.',
        'Compound sequentially using geometric dilution, solution complexation, fusion (≤35°C for cocoa butter), or ointment-slab levigation as appropriate.',
        'Adjust final weight/volume quantitatively, inspect physical homogeneity, package cleanly, and affix primary + auxiliary dispensing labels.'
      ];
      return {
        catalogEntryId: id,
        aim: `To prepare, evaluate, package, and label: ${title}.`,
        learningObjectives: [
          'Convert a Master Formula accurately into a Working Formula using Batch Scaling.',
          'Select appropriate compounding apparatus (glass vs porcelain mortar, sieve mesh, mould or ointment slab) based on physicochemical properties.',
          'Evaluate finished dosage form uniformity, pH/weight/clarity, container compatibility, and auxiliary labels per IP/BPC/WHO.'
        ],
        scientificPrinciple: spec?.principle || fallbackPrinciple,
        detailedTheory: `${spec?.principle || fallbackPrinciple} Proper dosage-form design prevents physical incompatibilities (grittiness in ointments/dusting powders, polymorphic instability above 36°C in cocoa butter suppositories, or precipitation in cationic mouthwashes).`,
        relevantConcepts: ['Master vs Working Batch Formula', 'Geometric Dilution & Levigation', 'Dispensing Auxiliary Labels', 'Container & Storage Standards'],
        pharmaceuticalSignificance: 'Ensures accurate patient dosing, physical stability, acceptable palatability/spreadability, and safe home administration.',
        applications: ['Hospital & Community Extemporaneous Dispensing', 'Pediatric Dose Tailoring', 'Dermatological & Antiseptic Compounding'],
        apparatusAndInstruments: spec?.apparatus || ['Analytical / Dispensing Balance', 'Porcelain or Glass Mortar & Pestle', 'Graduated Cylinders & Sieves (#60/#120)', 'Ointment Slab & Stainless Spatula'],
        chemicalsAndReagents: spec?.reagents || ['Official IP / BPC Active Pharmaceutical Ingredients', 'Pharmacopoeial Excipients & Vehicles', 'Purified Water IP'],
        materialsOrSpecimens: ['Amber/Clear Dispensing Container', 'Primary White Label & Red Auxiliary Warning Label', 'Butter/Waxed Wrapping Paper (if solid dose)'],
        equipmentSpecifications: ['Analytical balance readability ±1 mg; Sieve apertures IP #60 (250 µm) / #120 (125 µm)'],
        apparatusArrangement: 'Clean, dry dispensing bench organized sequentially from weighing station to compounding mortar/slab and packaging zone.',
        setupExplanation: 'Use glass mortars for staining dyes/iodine to avoid permanent porcelain adsorption; keep volumetric cylinders at eye level.',
        instrumentIdentification: ['Mortar & Pestle', 'Suppository Mould (when applicable)', 'Ointment Slab & Spatula', 'Graduated Measuring Vessels'],
        preparationSteps: [
          'Verify monograph formula, calculate Batch Factor, and clean/dry all glassware and balances.',
          'Inspect raw ingredient expiry, appearance, and sieve solids cleanly before weighing.'
        ],
        executionSteps: spec?.steps || fallbackSteps,
        checkpoints: ['Verify Batch Factor arithmetic before weighing', 'Check absence of gritty particles or air entrainment', 'Confirm exact net fill weight/volume'],
        expectedProcess: 'Smooth, uniform, non-gritty pharmaceutical preparation free from phase separation or undissolved aggregates.',
        criticalPrecautions: [
          'Never exceed 35–36°C when melting theobroma oil (prevents low-melting unstable α/γ polymorphs).',
          'Never use porcelain mortar for elemental iodine.',
          'Label external/poison/rectal products explicitly with high-contrast red auxiliary warnings.'
        ],
        observationColumns: [
          { key: 'attribute', label: 'Evaluation Parameter', unit: '' },
          { key: 'specification', label: 'Official Expected Characteristic', unit: '' },
          { key: 'observed', label: 'Observed Batch Property', unit: '' },
          { key: 'dispensingNote', label: 'Container & Label Status', unit: '' }
        ],
        illustrativeSampleRows: [
          {
            id: 'sample_1',
            trialLabel: 'Illustrative Sample',
            values: {
              attribute: 'Physical Appearance & Uniformity',
              specification: spec?.refRange || 'Clear / Homogeneous texture free of grit',
              observed: 'Uniform preparation matching target weight/volume',
              dispensingNote: spec?.label || 'Well-closed container + Auxiliary Label'
            }
          }
        ],
        observationNotes: 'Record actual weighed ingredient masses, final batch volume/weight, appearance, odor, and packaging details.',
        calculatorMode: spec?.mode || 'alligation_dilution',
        equations: [
          {
            id: 'eq_batch',
            label: 'Batch Scaling & Suppository Displacement',
            formula: spec?.calc || 'Working Qty = Master Qty × (Requested Size / Master Size); Base Needed = (N × Mould Wt) − (Drug Wt / DV)',
            variableDefinitions: 'DV = Displacement Value (weight of drug displacing 1 g of cocoa butter); N = total suppositories cast including overage (+2).',
            units: 'g or mL'
          }
        ],
        calculationSteps: [
          'Compute Batch Factor = Desired Batch / Official Master Size.',
          'Multiply every ingredient quantity by Batch Factor (round to balance readability).',
          'For medicated suppositories, calculate displaced base = Total Drug Weight / DV and subtract from total mould capacity (N+2 excess).'
        ],
        workedExample: spec?.worked || 'Illustrative Example: Casting 8 Cocoa Butter suppositories (for 6 dispensed, 1 g mould) with 100 mg ZnO (DV = 4.0): Drug = 0.8 g; Base displaced = 0.8 / 4.0 = 0.2 g; Base required = 8.0 − 0.2 = 7.8 g.',
        calculationInterpretation: 'Accounting for overage (+2 units for powders/suppositories) prevents under-filling the final dispensed dose.',
        resultFormatTemplate: `Prepared [Batch Size] of ${title}; physical uniformity verified and labeled with appropriate storage and auxiliary instructions.`,
        interpretationGuidance: 'Verify that physical clarity/homogeneity, final yield, and auxiliary label match IP/BPC/WHO expectations.',
        scientificSignificance: 'Demonstrates translational pharmaceutics linking physicochemical compatibility with safe extemporaneous dispensing.',
        expectedReferenceRange: spec?.refRange || 'Consistent homogeneous dosage form within ±5% target net mass/volume.',
        chemicalHandling: ['Handle volatile/corrosive liquids (glacial acetic acid, strong ammonia, cresol, iodine, methyl salicylate) under ventilation with gloves and goggles.'],
        biologicalSafety: ['Maintain clean bench hygiene; avoid cross-contamination between oral/internal and external disinfectants.'],
        instrumentPrecautions: ['Tare containers accurately; avoid direct flame near alcohol or volatile oils.'],
        wasteDisposal: ['Neutralize dilute acid/alkali washings before sink disposal where permitted; segregate phenolic/iodine waste per institutional SOP.'],
        riskWarnings: ['Poison / External-only formulations require unambiguous red warning labels to prevent accidental ingestion.'],
        troubleshooting: [
          {
            id: 'ts_grit',
            error: 'Gritty solid particles or uneven dispersion in ointment/suppository/powder',
            possibleCause: 'Skipped #120 sieving or omitted levigation / geometric dilution',
            correctiveMeasure: 'Sieve fine solids (#120) and levigate on warm tile/slab before geometric incorporation',
            accuracyImpact: 'Causes poor dose uniformity and local tissue irritation'
          },
          {
            id: 'ts_polymorph',
            error: 'Suppositories fail to solidify at room temperature',
            possibleCause: 'Cocoa butter overheated >36°C destroying stable β-crystal nuclei',
            correctiveMeasure: 'Melt strictly at ≤35°C on water bath; cool to creamy consistency before pouring',
            accuracyImpact: 'Yields α/γ polymorphs melting below 25°C'
          }
        ],
        vivaQuestions: [
          {
            id: 'vq_c',
            category: 'conceptual',
            question: 'Why must Master Formula quantities for powders and suppositories be scaled for N+1 or N+2 extra units?',
            answer: 'To compensate for unavoidable mechanical transfer losses adhering to the mortar walls, slab, or suppository mould cavity.'
          },
          {
            id: 'vq_p',
            category: 'procedure',
            question: 'What temperature ceiling is critical when melting cocoa butter (theobroma oil) and why?',
            answer: 'Below 35–36°C, because overheating converts stable β-polymorphs (m.p. 34–35°C) into unstable α/γ forms that solidify poorly.'
          },
          {
            id: 'vq_i',
            category: 'identification',
            question: 'Which auxiliary warning label is mandatory on external antiseptics, gargles, and suppositories?',
            answer: 'High-contrast red labels: "FOR EXTERNAL USE ONLY" / "NOT TO BE SWALLOWED" / "FOR RECTAL USE ONLY".'
          },
          {
            id: 'vq_m',
            category: 'calculation',
            question: 'How does Displacement Value (DV) modify the required cocoa butter base weight?',
            answer: 'Base Required = Total Mould Capacity − (Total Weight of Medicament / DV of Medicament).'
          }
        ],
        mcqs: [
          {
            id: 'mcq_1',
            question: 'Which mortar material should be used when compounding elemental iodine solutions to prevent staining and loss?',
            options: ['Unglazed porcelain mortar', 'Glass mortar', 'Brass mortar', 'Wooden mortar'],
            correctIndex: 1,
            explanation: 'Non-porous glass mortars prevent iodine adsorption and permanent staining.'
          },
          {
            id: 'mcq_2',
            question: 'Why does Simple Syrup IP (66.7% w/w sucrose) resist microbial spoilage without added preservatives?',
            options: ['Extreme alkaline pH', 'High osmotic pressure (low water activity) dehydrating microbes', 'Presence of ethanol', 'High iodine concentration'],
            correctIndex: 1,
            explanation: 'A near-saturated 66.7% w/w sucrose solution exerts high osmotic pressure, limiting free water needed for microbial growth.'
          }
        ],
        assessmentCriteria: [
          'Accurate Master-to-Working Batch scaling calculation (25%)',
          'Correct compounding sequence & absence of physical defects (35%)',
          'Container integrity & accurate auxiliary labeling (20%)',
          'Viva Voce & calculation defense (20%)'
        ],
        textbooks: ['Carter, S.J., Cooper and Gunn’s Dispensing for Pharmaceutical Students. 12th ed. CBS Publishers.'],
        labManuals: ['BP107P Pharmaceutics Laboratory Manual (Official Sem I Scheme)'],
        pharmacopoeialRefs: ['Indian Pharmacopoeia (IP)', 'British Pharmacopoeia Codex (BPC)', 'WHO ORS Guidelines']
      };
    }
  },
  {
    match: (id) => id.startsWith('bp108p_'),
    build: (id, title) => ({
      catalogEntryId: id,
      aim: `To practice, observe, and critically reflect upon: ${title}.`,
      learningObjectives: [
        'Apply empathetic patient-centered communication frameworks (SPIKES, SBAR, reflective paraphrasing) to clinical scenarios.',
        'Identify communication barriers, emotional cues, and potential medication safety risks caused by miscommunication.',
        'Document structured self-reflection logs tracking competency growth.'
      ],
      scientificPrinciple:
        'Therapeutic communication integrates active listening, structured cognitive empathy, health literacy adaptation, and closed-loop team handovers (SBAR) to reduce medication errors and improve patient adherence.',
      detailedTheory:
        'Effective pharmacy communication shifts consultations from unidirectional instruction to shared decision-making. Frameworks like SPIKES structure bad-news/chronic diagnosis counseling while SBAR (Situation, Background, Assessment, Recommendation) prevents interprofessional errors.',
      relevantConcepts: ['Active & Reflective Listening', 'SPIKES Empathy Protocol', 'SBAR Clinical Handover', 'Health Belief & Adherence Framing'],
      pharmaceuticalSignificance: 'Reduces prescription non-adherence, prevents dispensing/handover errors, and builds patient trust in public health outreach.',
      applications: ['Outpatient Medication Counseling', 'Interprofessional Ward Handover', 'Community Health IEC Campaigns'],
      apparatusAndInstruments: ['Simulated Consultation Room / Role-Play Scripts', 'Audio/Checklist Evaluation Sheet'],
      chemicalsAndReagents: [],
      materialsOrSpecimens: ['Clinical Case Vignettes', 'SBAR Handover Sheet', 'Reflective Practice Journal / IEC Rubric'],
      equipmentSpecifications: ['Quiet clinical role-play station with peer observer checklist'],
      apparatusArrangement: 'Open, non-barrier seating (~1 m personal space at 45° angle) supporting eye contact and non-verbal reassurance.',
      setupExplanation: 'Assign roles (Pharmacist, Patient/Caregiver, Peer Observer) with pre-briefing privacy rules before initiating simulation.',
      instrumentIdentification: ['SPIKES 6-Step Rubric', 'SBAR Structured Handover Card'],
      preparationSteps: ['Review clinical vignette context and define specific counseling objectives.', 'Establish confidential peer-feedback ground rules.'],
      executionSteps: [
        'Initiate interaction with warm greeting, identity verification, and open-ended questioning.',
        'Practice reflective paraphrasing, validate emotional cues without medical jargon, and check patient teach-back comprehension.',
        'Complete structured peer rubric scoring and log personal emotional/communication reflections.'
      ],
      checkpoints: ['Used open-ended questions before closed probes', 'Verified patient understanding via Teach-Back', 'Recorded post-session reflection'],
      expectedProcess: 'Empathetic, jargon-free consultation achieving clear patient understanding and mutual treatment plan agreement.',
      criticalPrecautions: [
        'Maintain strict patient confidentiality in clinical case discussions.',
        'Avoid dismissive reassurance ("don’t worry"), medical jargon, or rushing distressed patients.'
      ],
      observationColumns: [
        { key: 'domain', label: 'Communication Competency', unit: '' },
        { key: 'verbalCue', label: 'Verbal / Non-Verbal Technique Used', unit: '' },
        { key: 'patientResponse', label: 'Simulated Patient Response', unit: '' },
        { key: 'rubricScore', label: 'Observer Rating', unit: '/ 5' }
      ],
      illustrativeSampleRows: [
        {
          id: 'sample_comm',
          trialLabel: 'Illustrative Sample',
          values: {
            domain: 'Empathy & Teach-Back Verification',
            verbalCue: 'Paraphrased concern + asked patient to summarize dosing schedule',
            patientResponse: 'Visible relaxation; recalled twice-daily dosing accurately',
            rubricScore: '4 / 5'
          }
        }
      ],
      observationNotes: 'Log specific phrasing that succeeded or triggered confusion during role-play or peer debrief.',
      calculatorMode: 'none',
      equations: [],
      calculationSteps: [],
      workedExample: '',
      calculationInterpretation: 'Quantitative calculations are not applicable to this communication practical.',
      resultFormatTemplate: `Completed ${title} practical simulation; peer rubric & reflection log recorded.`,
      interpretationGuidance: 'Evaluate growth in active listening, clarity, empathy, and error identification across sessions.',
      scientificSignificance: 'Demonstrates behavioral psychology and interpersonal communication competencies in clinical pharmacy.',
      expectedReferenceRange: '≥4/5 competency rubric achievement across empathy, clarity, and teach-back verification.',
      chemicalHandling: [],
      biologicalSafety: ['Preserve psychological safety and supportive peer critique during sensitive crisis/bad-news simulations.'],
      instrumentPrecautions: [],
      wasteDisposal: [],
      riskWarnings: ['Never offer clinical diagnoses beyond pharmacist scope of practice; escalate acute self-harm/crisis cues appropriately.'],
      troubleshooting: [
        {
          id: 'ts_jargon',
          error: 'Simulated patient fails Teach-Back comprehension check',
          possibleCause: 'Overuse of clinical terminology ("hyperlipidemia", "bid") or information overload',
          correctiveMeasure: 'Chunk guidance into 3 plain-language points and invite questions warmly',
          accuracyImpact: 'Leads to medication misuse or non-adherence'
        }
      ],
      vivaQuestions: [
        {
          id: 'vq_comm1',
          category: 'conceptual',
          question: 'What do the letters in SPIKES and SBAR stand for in clinical communication?',
          answer: 'SPIKES: Setting, Perception, Invitation, Knowledge, Emotions/Empathy, Strategy/Summary. SBAR: Situation, Background, Assessment, Recommendation.'
        },
        {
          id: 'vq_comm2',
          category: 'procedure',
          question: 'Why is the Teach-Back method superior to asking "Do you have any questions?"',
          answer: 'Patients frequently say "no" out of politeness or embarrassment; Teach-Back directly verifies actionable understanding in the patient’s own words.'
        }
      ],
      mcqs: [
        {
          id: 'mcq_comm1',
          question: 'In the SBAR clinical handover framework, stating the patient’s allergy status and admission diagnosis belongs to which component?',
          options: ['Situation', 'Background', 'Assessment', 'Recommendation'],
          correctIndex: 1,
          explanation: 'Relevant clinical context, medical history, and allergies belong under Background (B).'
        }
      ],
      assessmentCriteria: ['Empathy & Active Listening (35%)', 'Jargon-Free Clarity & Teach-Back (35%)', 'Peer Feedback & Reflective Log Depth (30%)'],
      textbooks: ['Hargie, O., Skilled Interpersonal Communication. Routledge.', 'Taylor, S.E., Health Psychology. McGraw-Hill.'],
      labManuals: ['BP108P Healthcare Psychology & Communication Practical Manual'],
      pharmacopoeialRefs: []
    })
  },
  {
    match: (id) => id.startsWith('bp109p_'),
    build: (id, title) => {
      const isHemaCalc = /exp(6|7|8|9|11)/.test(id);
      const isCardio = /exp(14|15|16)/.test(id);
      return {
        catalogEntryId: id,
        aim: `To perform and interpret: ${title}`,
        learningObjectives: [
          'Correlate macroscopic/microscopic anatomical structure with normal physiological homeostasis.',
          isHemaCalc
            ? 'Calculate absolute hematological cell counts or hemoglobin concentration accurately with dilution corrections.'
            : 'Identify anatomical landmarks, tissue characteristics, or physiological waveforms accurately.'
        ],
        scientificPrinciple: isHemaCalc
          ? 'Neubauer hemocytometry enumerates diluted blood cells within precisely etched volumetric chambers (depth 0.1 mm), enabling absolute counts/mm³ for diagnosing anemia, leukocytosis, or polycythemia.'
          : isCardio
          ? 'Arterial blood pressure (Korotkoff sounds) and surface ECG deflections (P, QRS, T) quantify mechanical ventricular ejection and electrical depolarization across the cardiac cycle.'
          : 'Compound light microscopy, osteological landmarks, and histological staining differentiate primary tissues and axial/appendicular skeletal structures.',
        detailedTheory:
          'Accurate anatomical and physiological measurement underpins clinical diagnosis and pharmacotherapy monitoring. Histological preservation, calibrated volumetric chamber depth, and standardized electrode/cuff placement minimize measurement artifacts.',
        relevantConcepts: isHemaCalc
          ? ['Neubauer Chamber Geometry', 'Hayem’s vs Turk’s Diluting Fluid', 'Normal Reference Intervals']
          : isCardio
          ? ['Frank-Starling & Windkessel Mechanics', 'Korotkoff Phases I–V', 'P-QRS-T Intervals']
          : ['Optical Magnification (Ocular × Objective)', 'Axial (80) vs Appendicular (126) Bones', 'Primary Tissue Morphology'],
        pharmaceuticalSignificance: 'Enables clinical monitoring of drug-induced hematotoxicity, antihypertensive efficacy, and cardiotoxicity.',
        applications: ['Clinical Hematology Diagnostics', 'Cardiovascular Drug Monitoring', 'Histopathology & Osteology'],
        apparatusAndInstruments: isHemaCalc
          ? ['Improved Neubauer Counting Chamber', 'RBC/WBC Thoma Pipettes', 'Compound Microscope', 'Sahli Hemoglobinometer / Westergren Pipette']
          : isCardio
          ? ['Sphygmomanometer & Stethoscope', '12-Lead ECG / Digital Pulse Sensor']
          : ['Binocular Compound Microscope (10×, 40×, 100× oil)', 'Articulated Human Skeleton & Bone Set', 'Prepared H&E Tissue Slides'],
        chemicalsAndReagents: isHemaCalc
          ? ['Hayem’s RBC Fluid / Turk’s WBC Fluid', 'N/10 HCl (Sahli)', 'Anti-A, Anti-B, Anti-D Antisera', '70% Isopropyl Alcohol']
          : ['Cedarwood Immersion Oil (when 100× used)', 'Electrode Conductive Gel (for ECG)'],
        materialsOrSpecimens: ['Sterile Single-Use Lancet & Cotton Swabs', 'Human Osteology & Tissue Atlas Specimens'],
        equipmentSpecifications: ['Neubauer ruled depth = 0.1 mm; RBC square area = 1/25 mm² × 5 squares; WBC 4 corner 1×1 mm² squares'],
        apparatusArrangement: 'Clean physiological bench with biohazard sharps container within arm’s reach and calibrated optical illumination.',
        setupExplanation: 'Adjust Abbe condenser & iris diaphragm properly for brightfield microscopy or ensure patient rests 5 min seated before cuff inflation.',
        instrumentIdentification: ['Compound Microscope', 'Neubauer Chamber', 'Sphygmomanometer', 'Skeleton Landmarks'],
        preparationSteps: ['Inspect glassware cleanliness/dryness or verify patient resting baseline.', 'Prepare sterile lancet & sharps container (if hematology).'],
        executionSteps: [
          'Mount specimen slide/chamber carefully, bring into focus under 10× low power first before advancing to 40× high power.',
          isHemaCalc
            ? 'Charge Neubauer chamber cleanly via capillary action without air bubbles; allow cells to settle 2 minutes and count across defined squares.'
            : 'Measure physiological parameter in triplicate or systematically identify key diagnostic landmarks.',
          'Record observed findings alongside physiological reference intervals and clinical interpretations.'
        ],
        checkpoints: ['Zero air bubbles in charged Neubauer chamber', 'Arm supported at heart level during BP measurement', 'Correct total magnification documented'],
        expectedProcess: 'Clear microscopic focus / reproducible cell distribution / clean ECG & BP tracing free of motion artifact.',
        criticalPrecautions: [
          'Use sterile single-use lancet ONLY once; dispose immediately in puncture-proof sharps container.',
          'Never focus 40× or 100× objective downward while looking solely through eyepieces (prevents slide shattering).'
        ],
        observationColumns: [
          { key: 'parameter', label: 'Physiological / Anatomical Parameter', unit: '' },
          { key: 'observedValue', label: 'Observed Reading / Landmark', unit: '' },
          { key: 'referenceRange', label: 'Normal Reference Range', unit: '' },
          { key: 'clinicalNote', label: 'Pathophysiological Inference', unit: '' }
        ],
        illustrativeSampleRows: [
          {
            id: 'sample_hap',
            trialLabel: 'Illustrative Sample',
            values: {
              parameter: isHemaCalc ? 'Total WBC Count (4 corner squares)' : isCardio ? 'Resting BP & HR' : 'Microscopic / Osteological Feature',
              observedValue: isHemaCalc ? 'N = 148 cells (1:20 dilution)' : isCardio ? '118/76 mmHg · 72 bpm' : 'Intact diagnostic architecture',
              referenceRange: isHemaCalc ? '4,000 – 11,000 cells/mm³' : isCardio ? '<120/80 mmHg · 60–100 bpm' : 'Normal morphology',
              clinicalNote: 'Within normal physiological adult range'
            }
          }
        ],
        observationNotes: 'Enter actual bench readings, cell counts per square, or anatomical identifications.',
        calculatorMode: isHemaCalc ? 'hemocytometry_rbc_wbc' : 'none',
        equations: isHemaCalc
          ? [
              {
                id: 'eq_wbc',
                label: 'Total WBC & RBC Count (Neubauer Chamber)',
                formula: 'WBC/mm³ = (N_4sq × Dilution) / (4 × 0.1) = N_4sq × 50;  RBC/mm³ = N_5sq × 10,000',
                variableDefinitions: 'N_4sq = cells in four 1×1 mm WBC squares (dilution 1:20); N_5sq = cells in five 0.2×0.2 mm RBC squares (dilution 1:200); chamber depth = 0.1 mm.',
                units: 'cells / mm³'
              }
            ]
          : [],
        calculationSteps: isHemaCalc
          ? ['Sum cells counted across target Neubauer squares following top-left inclusion boundary rule.', 'Multiply by chamber depth reciprocal (10) and dilution factor divided by area counted.']
          : [],
        workedExample: isHemaCalc ? 'Illustrative Example: 148 WBCs in 4 corner squares at 1:20 dilution → 148 × 50 = 7,400 WBC/mm³.' : '',
        calculationInterpretation: isHemaCalc ? 'Compare calculated count against normal adult ranges to flag leukopenia/leukocytosis or anemia.' : 'Qualitative identification & clinical range comparison.',
        resultFormatTemplate: `Completed ${title}; observed values compared against physiological reference norms.`,
        interpretationGuidance: 'Distinguish physiological variation (exercise, altitude, age) from pathological abnormality.',
        scientificSignificance: 'Connects foundational human anatomy & physiology to clinical diagnostics.',
        expectedReferenceRange: isHemaCalc ? 'WBC 4,000–11,000/mm³; RBC 4.5–5.5M/mm³; Hb 12–17 g/dL' : isCardio ? 'BP 90/60–120/80 mmHg; PR interval 0.12–0.20 s' : 'Matches verified atlas morphology',
        chemicalHandling: ['Handle N/10 HCl and blood-diluting fluids carefully without mouth pipetting.'],
        biologicalSafety: ['Treat all capillary blood specimens as potentially infectious (universal precautions); wear nitrile gloves.'],
        instrumentPrecautions: ['Clean oil-immersion objective immediately after use with lens paper and xylene/lens cleaner.'],
        wasteDisposal: ['Discard blood-contaminated swabs in yellow biohazard bag and lancets in rigid sharps box.'],
        riskWarnings: ['Never reuse lancets or mix blood typing antisera droppers.'],
        troubleshooting: [
          {
            id: 'ts_neubauer',
            error: 'Uneven cell distribution or air bubbles under Neubauer coverslip',
            possibleCause: 'Over-charged chamber moat or dirty coverslip',
            correctiveMeasure: 'Clean chamber with alcohol, dry completely, and recharge smoothly from pipette edge',
            accuracyImpact: 'Falsely inflates or depresses cell count by >20%'
          }
        ],
        vivaQuestions: [
          {
            id: 'vq_hap1',
            category: 'conceptual',
            question: 'Why does Turk’s fluid hemolyze RBCs while staining WBC nuclei?',
            answer: 'Glacial acetic acid lyses non-nucleated erythrocytes cleanly, and gentian violet stains leukocyte nuclei purple for unambiguous counting.'
          },
          {
            id: 'vq_hap2',
            category: 'procedure',
            question: 'What is the L-rule (boundary counting convention) in hemocytometry?',
            answer: 'Count cells touching the upper and left boundary lines of each square and exclude cells touching the lower and right lines to avoid double-counting.'
          }
        ],
        mcqs: [
          {
            id: 'mcq_hap1',
            question: 'What is the standardized depth between the Improved Neubauer counting surface and the cover glass?',
            options: ['0.01 mm', '0.1 mm', '0.5 mm', '1.0 mm'],
            correctIndex: 1,
            explanation: 'Standard Neubauer chamber depth is strictly 0.1 mm, making total volume over 1 mm² equal to 0.1 mm³.'
          }
        ],
        assessmentCriteria: ['Microscopy/Measurement Technique (35%)', 'Accuracy & Calculation/Identification (35%)', 'Biosafety & Viva Defense (30%)'],
        textbooks: ['Tortora, G.J. & Grabowski, S.R., Principles of Anatomy and Physiology.', 'Guyton, A.C. & Hall, J.E., Textbook of Medical Physiology.'],
        labManuals: ['BP109P Human Anatomy & Physiology Practical Manual'],
        pharmacopoeialRefs: []
      };
    }
  },
  {
    match: (id) => id.startsWith('bp110p_'),
    build: (id, title) => {
      const isQuantLeaf = /exp(8|9|12|13)/.test(id);
      const isPhysChem = /exp(6|7|10|11)/.test(id);
      return {
        catalogEntryId: id,
        aim: `To perform pharmacognostic evaluation and record diagnostic features for: ${title}`,
        learningObjectives: [
          'Evaluate macroscopic organoleptic properties and microscopic diagnostic tissues/cell contents of crude drugs.',
          isQuantLeaf
            ? 'Calibrate ocular/stage micrometers and calculate quantitative leaf constants or Lycopodium % purity.'
            : 'Apply pharmacopoeial physicochemical tests (LOD, swelling, ash, extractives) to assess crude drug quality and adulteration.'
        ],
        scientificPrinciple: isQuantLeaf
          ? 'Diagnostic leaf epidermal constants (Stomatal Index, Vein-Islet Number), micrometric crystal dimensions, and Lycopodium spore counting (94,000 spores/mg) remain statistically independent of plant growth size, providing robust botanical identity and adulteration metrics.'
          : isPhysChem
          ? 'Physicochemical constants quantify moisture susceptibility (LOD), hydrophilic mucilage hydration (swelling factor), inorganic earthy adulteration (total/acid-insoluble ash), and soluble active phytoconstituents (extractive values).'
          : 'Diagnostic histological elements—trichomes, stone cells, calcium oxalate crystals, xylem vessels, and oil glands—react selectively with microchemical stains to authenticate official Unit V botanical powders (Tulsi, Ashwagandha, Amla, Arjuna, Turmeric, Psyllium, Brahmi, Fenugreek).',
        detailedTheory:
          'Standardization of herbal drugs per WHO and IP begins with botanical authentication before phytochemical extraction. Chloral hydrate clears opaque chlorophyll pigments while phloroglucinol + concentrated HCl stains lignified xylem/sclerenchyma magenta-red.',
        relevantConcepts: ['Chloral Hydrate Clearing', 'Microchemical Staining (Lignin/Starch/Lipids)', 'Quantitative Botanical Constants', 'Ash & Foreign Matter Adulteration'],
        pharmaceuticalSignificance: 'Prevents toxic botanical substitution/adulteration and ensures batch-to-batch standardization of Ayurvedic and herbal formulations.',
        applications: ['Herbal Raw Material Quality Control', 'Adulteration Screening', 'Herbarium Voucher Authentication'],
        apparatusAndInstruments: isPhysChem
          ? ['Silica Crucible & Muffle Furnace', 'Desiccator', '100 mL Stoppered Measuring Cylinder', 'Analytical Balance & Water Bath']
          : ['Compound Microscope (10×, 40×)', 'Ocular & Stage Micrometers', 'Glass Slides, Coverslips & Watch Glasses'],
        chemicalsAndReagents: isPhysChem
          ? ['Dilute Hydrochloric Acid IP (for acid-insoluble ash)', '90% Ethanol / Chloroform-Water (for extractives)', 'Distilled Water']
          : ['Chloral Hydrate clearing solution', 'Phloroglucinol + Conc. HCl (lignin stain)', 'N/50 Iodine solution (starch)', 'Sudan III (volatile/fixed oils)', 'Dil. Glycerin'],
        materialsOrSpecimens: ['Authenticated Crude Drug Powder / Fresh Leaf Specimen', 'Lycopodium Spores (if Exp 13)'],
        equipmentSpecifications: ['Stage micrometer: 1 mm divided into 100 divisions (1 stage div = 10 µm)'],
        apparatusArrangement: 'Optical microscopy station with cleared slide mount on mechanical stage, or desiccated weighing station for gravimetric ash/LOD.',
        setupExplanation: 'Warm sample gently in 1–2 drops chloral hydrate over low flame just until air bubbles escape; never boil slide dry before applying glycerin mount.',
        instrumentIdentification: ['Compound Microscope', 'Ocular & Stage Micrometer', 'Silica Ash Crucible'],
        preparationSteps: ['Authenticate specimen voucher label and prepare clean, grease-free glass slides or constant-weight tarred crucible.'],
        executionSteps: isQuantLeaf
          ? [
              'Align stage micrometer (10 µm/div) with ocular scale to determine Calibration Factor (µm per ocular division).',
              'Mount cleared leaf lamina or stained powder slide; count stomata/epidermal cells across 10 fields or measure 25 crystal/fiber dimensions.',
              'Compute quantitative mean constant and compare against IP/WHO monograph specification.'
            ]
          : isPhysChem
          ? [
              'Weigh accurate sample weight (e.g., 2.0 g for ash, 5.0 g for extractives, 1.0 g for swelling).',
              'Conduct thermal drying (105°C LOD), ignition (450–600°C muffle furnace for ash), or 24-h hydration/maceration.',
              'Cool crucible inside desiccator to constant weight and compute percentage QC constants.'
            ]
          : [
              'Note organoleptic profile (color, odor, taste, texture/fracture).',
              'Clear powder in chloral hydrate; prepare parallel mounts stained with Phloroglucinol+HCl (lignin), Iodine (starch), and Sudan III (oils).',
              'Sketch and catalog diagnostic cellular structures under 10× and 40×.'
            ],
        checkpoints: ['Avoid charring drug while clearing with chloral hydrate', 'Cool ash crucibles inside desiccator before weighing'],
        expectedProcess: 'Transparent, bubble-free mount showing crisp stained diagnostic cell walls and inclusions.',
        criticalPrecautions: [
          'Avoid inhaling fine herbal dust; handle concentrated HCl and chloral hydrate carefully.',
          'Always weigh crucibles only after cooling to room temperature inside a desiccator.'
        ],
        observationColumns: [
          { key: 'specimen', label: 'Drug Specimen / Test Field', unit: '' },
          { key: 'reagent', label: 'Stain / Solvent / Condition', unit: '' },
          { key: 'measurement', label: 'Observed Count / Mass / Size', unit: 'µm, g or mL' },
          { key: 'diagnosticFeature', label: 'Diagnostic Character / % QC', unit: '' }
        ],
        illustrativeSampleRows: [
          {
            id: 'sample_cog',
            trialLabel: 'Illustrative Sample',
            values: {
              specimen: isQuantLeaf ? 'Cleared Leaf Epidermis (1 mm²)' : isPhysChem ? 'Total Ash (2.0 g Crude Drug)' : 'Tulsi & Ashwagandha Powder',
              reagent: isQuantLeaf ? 'Chloral Hydrate' : isPhysChem ? 'Ignition at 500°C' : 'Phloroglucinol + HCl / Iodine',
              measurement: isQuantLeaf ? 'S = 24, E = 120' : isPhysChem ? 'Ash residue = 0.14 g' : 'Lignified vessels + unicellular trichomes',
              diagnosticFeature: isQuantLeaf ? 'SI = 16.7%' : isPhysChem ? 'Total Ash = 7.0% w/w' : 'Authentic diagnostic profile'
            }
          }
        ],
        observationNotes: 'Record field-by-field counts or replicate crucible masses directly from your bench evaluation.',
        calculatorMode: isQuantLeaf ? 'stomatal_index' : isPhysChem ? 'swelling_ash_qc' : 'none',
        equations: [
          {
            id: 'eq_cog',
            label: isQuantLeaf
              ? 'Stomatal Index, Micrometry & Lycopodium Purity'
              : isPhysChem
              ? 'Loss on Drying, Total Ash & Extractive Value'
              : 'Organoleptic & Microscopic Diagnostic Key',
            formula: isQuantLeaf
              ? 'SI = [S / (E + S)] × 100;  Calibration Factor = (Stage Divs × 10 µm) / Ocular Divs;  % Purity = (N × W × 94000) / (S × M × P) × 100'
              : isPhysChem
              ? '% Total Ash = (Weight of Ash / Initial Drug Weight) × 100;  Swelling Index = Final Mucilage Vol (mL/g)'
              : 'Qualitative diagnostic identification (no stoichiometric conversion)',
            variableDefinitions: isQuantLeaf
              ? 'S = stomata per unit area; E = epidermal cells; 94,000 = standard Lycopodium spores per mg.'
              : 'Weights in grams dried to constant mass at 105°C or ignited in muffle furnace.',
            units: isQuantLeaf ? '% or µm' : '% w/w or mL/g'
          }
        ],
        calculationSteps: isQuantLeaf || isPhysChem
          ? ['Record constant baseline mass or calibration factor.', 'Substitute mean values into IP pharmacognostic formula and express to 2 decimal places.']
          : [],
        workedExample: isQuantLeaf
          ? 'Illustrative Example: S = 24 stomata, E = 120 epidermal cells → SI = [24 / (120 + 24)] × 100 = 16.67%.'
          : isPhysChem
          ? 'Illustrative Example: 2.00 g crude drug yields 0.14 g white ash → Total Ash = (0.14 / 2.00) × 100 = 7.00% w/w.'
          : '',
        calculationInterpretation: 'Values exceeding IP acid-insoluble ash or foreign matter limits signal sand/earthy contamination.',
        resultFormatTemplate: `Completed ${title}; diagnostic botanical features and QC indices documented.`,
        interpretationGuidance: 'Compare observed constants against IP / Ayurvedic Pharmacopoeia reference limits.',
        scientificSignificance: 'Guarantees botanical authenticity and purity of crude drugs prior to formulation.',
        expectedReferenceRange: 'Within official IP/API monograph limits for target species.',
        chemicalHandling: ['Handle phloroglucinol+HCl and chloral hydrate cautiously with eye protection.'],
        biologicalSafety: ['Wash hands after handling raw botanical powders (avoid allergenic/irritant dust).'],
        instrumentPrecautions: ['Clean microscope stage immediately if acid stain spills; use tongs for hot crucibles.'],
        wasteDisposal: ['Neutralize spent acid-ash digestions and dispose solid plant residues cleanly.'],
        riskWarnings: ['Never apply direct Bunsen flame to alcoholic/solvent extractive flasks during maceration.'],
        troubleshooting: [
          {
            id: 'ts_darkslide',
            error: 'Microscopic mount appears overly dark or obscured by starch/chlorophyll',
            possibleCause: 'Insufficient clearing in chloral hydrate or thick powder clump',
            correctiveMeasure: 'Disperse tiny powder pinch thoroughly and warm gently in fresh chloral hydrate until clear',
            accuracyImpact: 'Masks stomata and diagnostic calcium oxalate crystals'
          }
        ],
        vivaQuestions: [
          {
            id: 'vq_cog1',
            category: 'conceptual',
            question: 'Why is Stomatal Index preferred over Stomatal Number for botanical authentication?',
            answer: 'Stomatal Number varies with leaf age and sunlight/humidity conditions, whereas Stomatal Index (ratio of stomata to total epidermal cells) stays remarkably constant for a species.'
          },
          {
            id: 'vq_cog2',
            category: 'identification',
            question: 'What color do lignified xylem vessels and stone cells turn when stained with Phloroglucinol + Conc. HCl?',
            answer: 'Characteristic bright magenta / pink-red.'
          }
        ],
        mcqs: [
          {
            id: 'mcq_cog1',
            question: 'Which standardized figure represents the average number of Lycopodium clavatum spores per milligram used in Exp 13?',
            options: ['9,400 spores/mg', '94,000 spores/mg', '940,000 spores/mg', '49,000 spores/mg'],
            correctIndex: 1,
            explanation: 'Wallis established 94,000 spores/mg as the conserved constant for Lycopodium quantitative microscopy.'
          }
        ],
        assessmentCriteria: ['Slide Clearing & Staining Quality (30%)', 'Diagnostic Identification & Constants (40%)', 'QC Calculations & Viva (30%)'],
        textbooks: ['Evans, W.C., Trease and Evans Pharmacognosy. 16th ed.', 'Wallis, T.E., Textbook of Pharmacognosy.'],
        labManuals: ['BP110P Introduction to Pharmacognosy Practical Manual'],
        pharmacopoeialRefs: ['Indian Pharmacopoeia Herbal Monographs', 'Ayurvedic Pharmacopoeia of India']
      };
    }
  },
  {
    match: (id) => id.startsWith('bp111p_4') || id === 'bp111p_3c' || id === 'bp111p_3b',
    build: (id, title) => ({
      catalogEntryId: id,
      aim: `To standardize the titrant and determine the percentage assay/purity of: ${title}.`,
      learningObjectives: [
        'Standardize secondary titrant against an IP primary standard to obtain exact actual normality/molarity.',
        'Perform triplicate volumetric titrations to concordant endpoint readings (±0.05 mL) and compute % w/w purity.'
      ],
      scientificPrinciple:
        'Volumetric assay measures stoichiometric reaction equivalence between analyte and standardized titrant, signaled by a sharp pH, redox, complexometric (EDTA/EBT), or precipitation (Modified Volhard ferric alum) indicator transition.',
      detailedTheory:
        'Because secondary titrants (NaOH, KMnO₄, Na₂S₂O₃, NH₄SCN, HClO₄) change titer via CO₂ absorption or decomposition, IP monographs require primary standardization (KHP, oxalic acid, KIO₃, K₂Cr₂O₇, potassium hydrogen phthalate) prior to computing exact analyte mass per mL (Equivalent Factor).',
      relevantConcepts: ['Primary vs Secondary Standards', 'Equivalent Weight & Factor', 'Concordant Readings', 'Blank Correction'],
      pharmaceuticalSignificance: 'Primary pharmacopoeial quality control assay verifying labeled API potency and raw-material purity.',
      applications: ['Raw Material Assay Release', 'Electrolyte & Antacid Potency Testing', 'Pharmacopoeial Monograph Verification'],
      apparatusAndInstruments: ['50 mL Class-A Burette & Retort Stand', '25 mL Volumetric Pipette', '250 mL Conical Flasks', 'White Porcelain Contrast Tile', 'Analytical Balance'],
      chemicalsAndReagents: ['Standardized Titrant (NaOH / Ce(SO₄)₂ / Na₂S₂O₃ / 0.05M EDTA / KMnO₄ / HClO₄ / NH₄SCN)', 'Primary Standard & Appropriate Indicator (Phenolphthalein / Ferroin / Starch / Murexide / Crystal Violet / Ferric Alum)', 'Sample Substance IP'],
      materialsOrSpecimens: ['Analytical Sample Powder', 'CO₂-Free Distilled Water / Glacial Acetic Acid (non-aqueous)'],
      equipmentSpecifications: ['Class-A burette tolerance ±0.05 mL; analytical balance ±0.1 mg'],
      apparatusArrangement: 'Vertical burette clamped above white porcelain tile with conical flask swirled continuously using right hand while controlling stopcock with left.',
      setupExplanation: 'Rinse burette twice with small portions of titrant before filling; expel air bubbles from stopcock tip and remove funnel prior to reading zero meniscus.',
      instrumentIdentification: ['50 mL Class-A Burette', '250 mL Erlenmeyer Flask', 'White Contrast Tile'],
      preparationSteps: ['Standardize titrant in duplicate/triplicate against primary standard.', 'Weigh sample accurately by difference and dissolve quantitatively.'],
      executionSteps: [
        'Fill calibrated burette with standardized titrant; record initial meniscus at eye level.',
        'Add specified buffer/acid/indicator (and nitrobenzene/dibutyl phthalate in Modified Volhard NaCl assay to coat AgCl).',
        'Titrate dropwise near endpoint while washing flask walls with distilled water until persistent indicator transition is achieved; repeat to 3 concordant readings.'
      ],
      checkpoints: ['Zero air bubble in burette jet tip', 'Funnel removed before zeroing', 'Concordant titer difference ≤0.05 mL'],
      expectedProcess: 'Sharp stoichiometric color change sustained for 30 seconds on swirling.',
      criticalPrecautions: [
        'Never mouth-pipette mineral acids, ammonia, or perchloric acid.',
        'Keep non-aqueous titration glassware scrupulously dry (even 1% water blunts crystal violet endpoint).'
      ],
      observationColumns: [
        { key: 'trial', label: 'Titration Trial', unit: '' },
        { key: 'initialMl', label: 'Initial Reading', unit: 'mL' },
        { key: 'finalMl', label: 'Final Reading', unit: 'mL' },
        { key: 'titerMl', label: 'Volume Used (V)', unit: 'mL' }
      ],
      illustrativeSampleRows: [
        { id: 't_1', trialLabel: 'Illustrative Concordant 1', values: { trial: 'Trial 1', initialMl: '0.00', finalMl: '24.60', titerMl: '24.60' } },
        { id: 't_2', trialLabel: 'Illustrative Concordant 2', values: { trial: 'Trial 2', initialMl: '0.00', finalMl: '24.65', titerMl: '24.65' } }
      ],
      observationNotes: 'Enter your three bench titration trials cleanly; compute concordant mean volume.',
      calculatorMode: 'percentage_assay',
      equations: [
        {
          id: 'eq_assay',
          label: 'IP Volumetric % Assay Equation',
          formula: '% Assay = (V_concordant × Actual Normality × Equivalent Factor × 100) / (Sample Weight (g) × Nominal Normality)',
          variableDefinitions: 'Equivalent Factor = mg/g of analyte equivalent to 1 mL of exact nominal titrant per IP monograph.',
          units: '% w/w'
        }
      ],
      calculationSteps: [
        'Compute Actual Normality = (Wt Primary Standard × 1000) / (Eq Wt × Titer Vol).',
        'Multiply concordant sample titer (minus blank if back-titration) by Equivalent Factor and Actual/Nominal normality ratio.',
        'Divide by exact sample weight in grams × 100 to obtain % w/w purity.'
      ],
      workedExample: 'Illustrative Example: 0.500 g sample requires 24.60 mL of 0.1005 N titrant (1 mL 0.1N ≡ 0.0200 g) → % Assay = (24.60 × 0.1005 × 0.0200 × 100) / (0.500 × 0.1) = 98.89%.',
      calculationInterpretation: 'Verify % purity falls within pharmacopoeial acceptance limits (typically 98.0%–102.0% w/w for APIs).',
      resultFormatTemplate: `Actual titrant strength = [N_actual]; Assay purity of ${title} = [% w/w].`,
      interpretationGuidance: 'Investigate out-of-specification assays for primary standard moisture, indicator blank, or burette parallax.',
      scientificSignificance: 'Demonstrates primary IP compendial quantitative chemical analysis.',
      expectedReferenceRange: 'Official IP monograph range (commonly 98.5% – 101.0% w/w on dried basis).',
      chemicalHandling: ['Handle glacial acetic/perchloric acid, AgNO₃ (darkens skin), and concentrated H₂SO₄ in fume hood with goggles.'],
      biologicalSafety: ['No direct biological biohazard; maintain chemical hygiene and wash hands cleanly.'],
      instrumentPrecautions: ['Rinse NaOH burettes immediately after lab to prevent frozen glass stopcocks.'],
      wasteDisposal: ['Collect silver-halide precipitates in heavy-metal waste carboy; neutralize acid-base effluents before sink flushing.'],
      riskWarnings: ['Do not heat perchloric acid non-aqueous mixtures (oxidizer hazard).'],
      troubleshooting: [
        {
          id: 'ts_volhard',
          error: 'Fading endpoint during Modified Volhard Chloride titration',
          possibleCause: 'AgCl reacts slowly with excess thiocyanate releasing trapped chloride unless coated',
          correctiveMeasure: 'Add 2–3 mL nitrobenzene (or dibutyl phthalate) and shake vigorously before back-titrating excess Ag⁺',
          accuracyImpact: 'Prevents premature fading endpoint and under-estimation of Cl⁻'
        }
      ],
      vivaQuestions: [
        {
          id: 'vq_tit1',
          category: 'conceptual',
          question: 'Why must a secondary titrant like NaOH or KMnO₄ be standardized prior to sample assay?',
          answer: 'NaOH absorbs atmospheric CO₂ and moisture while KMnO₄ gradually decomposes into MnO₂, so weighed concentrations are never exact primary standards.'
        },
        {
          id: 'vq_tit2',
          category: 'calculation',
          question: 'What does an IP Equivalent Statement ("Each mL of 0.1 M EDTA is equivalent to 0.04484 g of Ca-gluconate") mean?',
          answer: 'It states the exact stoichiometric mass of analyte reacted by 1 mL of titrant at exact nominal concentration.'
        }
      ],
      mcqs: [
        {
          id: 'mcq_tit1',
          question: 'In the assay of Sodium Benzoate by non-aqueous titration, which solvent suppresses water interference and enhances basicity?',
          options: ['Pure Ethanol', 'Glacial Acetic Acid', 'Distilled Water', 'Chloroform alone'],
          correctIndex: 1,
          explanation: 'Glacial acetic acid acts as an amphiprotic/acidic leveling solvent enhancing weak-base protonation by acetous HClO₄.'
        }
      ],
      assessmentCriteria: ['Burette Concordancy & Precision (35%)', 'Standardization & % Assay Calculation (35%)', 'End-point Theory & Viva Defense (30%)'],
      textbooks: ['Vogel’s Textbook of Quantitative Chemical Analysis.', 'Beckett, A.H. & Stenlake, J.B., Practical Pharmaceutical Chemistry.'],
      labManuals: ['BP111P Pharmaceutical Inorganic & Analytical Chemistry Manual'],
      pharmacopoeialRefs: ['Indian Pharmacopoeia Volumetric Assay Monographs']
    })
  },
  {
    match: (id) => id.startsWith('bp111p_'),
    build: (id, title) => {
      const isLimit = id.startsWith('bp111p_1');
      return {
        catalogEntryId: id,
        aim: `To perform and interpret: ${title}.`,
        learningObjectives: [
          isLimit
            ? 'Compare opalescence, turbidity, or stain intensity side-by-side against official IP Limit Test standards in Nessler/Gutzeit glassware.'
            : 'Synthesize and purify inorganic pharmaceutical compounds or evaluate IP Bentonite swelling factor.'
        ],
        scientificPrinciple: isLimit
          ? 'IP Limit Tests semi-quantitatively control trace toxic/inorganic impurities (Cl⁻ as AgCl, SO₄²⁻ as BaSO₄, Fe²⁺/Fe³⁺ with thioglycolic acid, Pb²⁺ with sulphide/dithizone, As³⁺ as AsH₃ staining HgCl₂ paper at 10 ppm) by verifying Test intensity ≤ Standard reference.'
          : 'Aqueous precipitation/crystallization yields pharmacopoeial inorganic salts (Al(OH)₃, Alum, FeSO₄, MgSO₄) or characterizes colloidal hydration capacity of Bentonite IP.',
        detailedTheory:
          'Equal optical path length in matched Nessler cylinders and strict acid masking (citric acid preventing Fe(OH)₃ precipitation, lead acetate cotton wool scrubbing H₂S in Gutzeit arsenic test) eliminate matrix interferences.',
        relevantConcepts: isLimit
          ? ['Opalescence vs Turbidity Comparison', 'Lead Acetate H₂S Scrubber', 'Matched Optical Path Length']
          : ['Double Decomposition Crystallization', 'Stoichiometric Limiting Reagent', 'Colloidal Swelling Hydration'],
        pharmaceuticalSignificance: 'Protects patients against toxic arsenic/lead accumulation and ensures excipient/API grade purity.',
        applications: ['Compendial Raw Material Release', 'Antacid & Haematinic Manufacture', 'Trace Impurity Screening'],
        apparatusAndInstruments: isLimit
          ? ['Matched 50 mL Nessler Cylinders (or 120 mL Gutzeit Bottle + 200 mm × 6.5 mm Tube)', 'Glass Stirring Rods (Test & Standard)']
          : ['Reaction Beakers & Water Bath', 'Buchner/Gravity Filtration Funnel', '100 mL Stoppered Cylinder (if Bentonite)'],
        chemicalsAndReagents: isLimit
          ? ['Dilute HNO₃ / HCl / NH₃', 'AgNO₃ / BaCl₂ / Thioglycolic Acid + Citric Acid / Na₂S / Stannated HCl + KI + AsT-Grade Zinc + HgCl₂ Paper', 'IP Standard Solution (NaCl / K₂SO₄ / Fe / Pb / As₂O₃)']
          : ['Stoichiometric Salt Precursors & Mineral Acids/Alkalis', 'Ethanol (anti-solvent wash where specified)'],
        materialsOrSpecimens: ['Pharmacopoeial Test Sample', 'Black & White Optical Viewing Tiles'],
        equipmentSpecifications: ['Matched Nessler cylinders calibrated cleanly at 50 mL mark; Gutzeit tube internal diameter strictly 6.5 mm'],
        apparatusArrangement: 'Place Test cylinder left and Standard cylinder right over black (AgCl/BaSO₄) or white (Fe/As stain) optical surface.',
        setupExplanation: 'For Arsenic Limit Test, pack lead acetate cotton wool loosely inside the lower vertical tube and clamp dry HgCl₂ paper tightly between flat flanges.',
        instrumentIdentification: ['Matched Nessler Cylinders', 'Gutzeit Apparatus'],
        preparationSteps: ['Label Test and Standard vessels cleanly; keep stirring rods strictly separated.'],
        executionSteps: isLimit
          ? [
              'Prepare Test solution (using prescribed IP sample weight) and Standard reference in matched cylinders/bottles.',
              'Add masking reagents, acid/alkali, and precipitating reagent in identical sequence; dilute both to 50 mL mark.',
              'Allow standing 5 min (or 40 min gas evolution in Gutzeit at ~40°C) and inspect vertically against black/white background.'
            ]
          : [
              'Dissolve limiting reactants cleanly in purified water and react under controlled pH/heating.',
              'Filter crystals cleanly, wash to remove soluble bystander ions, dry gently, weigh actual yield, and compute % Yield.'
            ],
        checkpoints: ['Both Nessler cylinders aligned exactly at 50 mL meniscus', 'Full 5-minute standing duration observed prior to comparison'],
        expectedProcess: isLimit ? 'Test opalescence/stain ≤ Standard passes IP monograph limit.' : 'Pure crystalline precipitate/gel matching expected yield and assay identity.',
        criticalPrecautions: [
          'Perform Arsenic Gutzeit test strictly inside fume hood (arsine gas AsH₃ and HgCl₂ are highly toxic).',
          'Use arsenic-free AsT-grade reagents exclusively.'
        ],
        observationColumns: [
          { key: 'sample', label: 'Test vs Standard Vessel', unit: '' },
          { key: 'reagentCondition', label: 'Reagent / Optical Surface', unit: '' },
          { key: 'observation', label: 'Observed Turbidity / Stain / Yield', unit: 'g or ppm' },
          { key: 'inference', label: 'IP Pass / Yield Result', unit: '' }
        ],
        illustrativeSampleRows: [
          {
            id: 'sample_lim',
            trialLabel: 'Illustrative Sample',
            values: {
              sample: isLimit ? 'Test vs 25 ppm Standard' : 'Prepared Crystallized Salt',
              reagentCondition: isLimit ? 'Viewed top-down over black/white tile' : 'Recrystallized & Dried',
              observation: isLimit ? 'Test opalescence visibly less than Standard' : '8.2 g recovered (Theoretical 10.0 g)',
              inference: isLimit ? 'PASSES IP Limit Test' : '% Yield = 82.0%'
            }
          }
        ],
        observationNotes: 'Record exact test comparison (Test < Standard vs Test > Standard) or actual dried product mass.',
        calculatorMode: isLimit ? 'limit_test_ppm' : 'percentage_yield',
        equations: [
          {
            id: 'eq_inorg',
            label: isLimit ? 'Impurity Limit in ppm' : 'Percentage Practical Yield',
            formula: isLimit ? 'Limit (ppm) = (Standard Impurity Weight (µg)) / Sample Weight (g)' : '% Yield = (Actual Weight Obtained / Theoretical Yield) × 100',
            variableDefinitions: '1 ppm = 1 µg impurity per gram sample.',
            units: isLimit ? 'ppm' : '%'
          }
        ],
        calculationSteps: [isLimit ? 'Divide standard impurity µg by exact test sample mass in grams.' : 'Determine limiting reactant moles, compute theoretical product mass, and divide actual yield × 100.'],
        workedExample: isLimit
          ? 'Illustrative Example: 0.25 mg (= 250 µg) Cl⁻ standard compared against 1.0 g sample → Limit = 250 ppm Cl⁻.'
          : 'Illustrative Example: Actual Alum = 8.20 g / Theoretical 10.00 g → % Yield = 82.0%.',
        calculationInterpretation: 'Test exceeding Standard turbidity/stain fails IP monograph purity.',
        resultFormatTemplate: `Completed ${title}: [PASS / FAIL or % Yield] against IP specifications.`,
        interpretationGuidance: 'Explain chemical cause if sample fails (e.g., H₂S contamination if lead acetate plug omitted).',
        scientificSignificance: 'Assures absence of hazardous elemental impurities and verifies inorganic synthesis stoichiometry.',
        expectedReferenceRange: isLimit ? 'Test < Standard (e.g., As ≤ 2–10 ppm, Cl⁻ ≤ 250 ppm)' : 'Expected crystalline yield 75%–90%',
        chemicalHandling: ['Handle HNO₃, HCl, BaCl₂, lead/arsenic standards with gloves, goggles, and fume extraction.'],
        biologicalSafety: ['Standard chemical laboratory PPE; no microbiological specimens.'],
        instrumentPrecautions: ['Ensure dry HgCl₂ paper disc in Gutzeit (moisture blurs stain intensity).'],
        wasteDisposal: ['Segregate heavy-metal (Pb/As/Hg/Ba) liquid/solid wastes in labeled hazardous waste containers—never sink flush.'],
        riskWarnings: ['Toxic arsine gas (AsH₃) and mercury salts require mandatory fume hood containment.'],
        troubleshooting: [
          {
            id: 'ts_h2s',
            error: 'Dark brown/black false-positive stain on HgCl₂ paper during Arsenic test',
            possibleCause: 'Interfering H₂S gas escaped due to omitted or loosely packed lead acetate cotton wool',
            correctiveMeasure: 'Replace fresh lead acetate cotton wool plug packed evenly inside lower 200 mm tube',
            accuracyImpact: 'Causes false IP batch rejection for trace arsenic'
          }
        ],
        vivaQuestions: [
          {
            id: 'vq_lim1',
            category: 'conceptual',
            question: 'What is the function of citric acid and ammonia in the IP Limit Test for Iron?',
            answer: 'Citric acid forms a soluble complex with iron ions preventing precipitation of Fe(OH)₃ upon alkalization with ammonia, allowing purple ferrous-thioglycolate color development.'
          },
          {
            id: 'vq_lim2',
            category: 'procedure',
            question: 'Why are Nessler cylinders matched and viewed vertically from above?',
            answer: 'Identical bore and flat optical bottom equalize optical path length, ensuring fair visual turbidity comparison.'
          }
        ],
        mcqs: [
          {
            id: 'mcq_lim1',
            question: 'Which gas reacts with mercuric chloride (HgCl₂) paper in the Gutzeit apparatus to form a yellow-to-brown stain?',
            options: ['Hydrogen sulphide (H₂S)', 'Arsine (AsH₃)', 'Ammonia (NH₃)', 'Chlorine (Cl₂)'],
            correctIndex: 1,
            explanation: 'Nascent hydrogen reduces As³⁺ to volatile arsine gas (AsH₃), staining dry HgCl₂ paper yellow/brown.'
          }
        ],
        assessmentCriteria: ['Apparatus/Masking Technique (35%)', 'Accuracy of Comparison/Yield (35%)', 'Safety & Viva Defense (30%)'],
        textbooks: ['Bentley & Driver Textbook of Pharmaceutical Chemistry.', 'Beckett, A.H. & Stenlake, J.B., Practical Pharmaceutical Chemistry.'],
        labManuals: ['BP111P Pharmaceutical Inorganic & Analytical Chemistry Manual'],
        pharmacopoeialRefs: ['Indian Pharmacopoeia (IP) Appendix Limit Tests']
      };
    }
  },
  {
    match: (id) => id.startsWith('bp101t_'),
    build: (id, title) => ({
      catalogEntryId: id,
      aim: `To implement, simulate, and interpret pharmaceutical data science computations for: ${title}.`,
      learningObjectives: [
        'Write vectorized Python/NumPy/Pandas routines to analyze drug stability (Arrhenius shelf-life) or pharmacokinetic plasma cohorts.',
        'Interpret numerical regression outputs, t90 expiration times, and outliers accurately.'
      ],
      scientificPrinciple:
        'Arrhenius kinetics relates rate constants logarithmically to inverse absolute temperature (ln k = ln A − Ea/RT), while Pandas DataFrame pipelines compute summary cohort biomarkers and AUC/Cmax profiles reproducibly.',
      detailedTheory:
        'Automated computational verification eliminates manual semi-log plotting bias in accelerated stability testing (Q10 / 40°C → 25°C shelf-life prediction) and pharmacovigilance ADR incidence audits.',
      relevantConcepts: ['Arrhenius Linearization (ln k vs 1/T)', 'First-Order Shelf-Life (t90 = 0.105/k)', 'Pandas DataFrame Filtering & GroupBy'],
      pharmaceuticalSignificance: 'Accelerates ICH stability expiration assignment and large-scale clinical trial safety signal detection.',
      applications: ['ICH Accelerated Stability Prediction', 'PK Bioequivalence Data Cleaning', 'ADR Cohort Profiling'],
      apparatusAndInstruments: ['Browser Python Studio IDE (Pyodide + NumPy + Pandas + Matplotlib)'],
      chemicalsAndReagents: [],
      materialsOrSpecimens: ['Accelerated Stability Rate Dataset / Simulated PK-ADR CSV Cohort'],
      equipmentSpecifications: ['Client-side WASM Python 3 runtime (Pyodide)'],
      apparatusArrangement: 'Code editor paired side-by-side with live STDOUT console and Matplotlib plot canvas.',
      setupExplanation: 'Initialize NumPy/Pandas libraries cleanly before running regression or dataset aggregation scripts.',
      instrumentIdentification: ['Python Studio Console', 'Matplotlib Kinetic Plotter'],
      preparationSteps: ['Verify Kelvin temperature conversions (T_K = °C + 273.15) and units of gas constant R (8.314 J/mol·K).'],
      executionSteps: [
        'Load temperature-rate constants or clinical cohort DataFrame into Python runtime.',
        'Fit linear regression on ln(k) vs 1/T (or aggregate Pandas PK/ADR variables) and plot residuals.',
        'Extrapolate k_25°C and calculate predicted t90 shelf-life in months.'
      ],
      checkpoints: ['Converted Celsius to Kelvin before dividing Ea/(RT)', 'Validated zero NaN propagation in Pandas cohort'],
      expectedProcess: 'Clean convergence returning activation energy (Ea), k_25°C, t90, and clear Matplotlib semi-log plot.',
      criticalPrecautions: ['Always check units consistency (J vs kJ for Ea vs R = 8.314 J/mol·K).'],
      observationColumns: [
        { key: 'condition', label: 'Temp (°C) / Cohort Metric', unit: '°C / K' },
        { key: 'response', label: 'Rate Constant k / Output', unit: 'day⁻¹ or mg/L' },
        { key: 'derivedMetric', label: 'Extrapolated t90 / Cohort Mean', unit: 'months' },
        { key: 'mechanismNote', label: 'Statistical Fit (R²)', unit: '' }
      ],
      illustrativeSampleRows: [
        {
          id: 'sample_py',
          trialLabel: 'Illustrative Sample',
          values: {
            condition: '25°C (298.15 K) Extrapolated',
            response: 'k25 = 0.000145 day⁻¹',
            derivedMetric: 't90 = 724 days (~24.1 months)',
            mechanismNote: 'Arrhenius R² = 0.998'
          }
        }
      ],
      observationNotes: 'Record executed Python outputs and regression slope/intercept.',
      calculatorMode: 'arrhenius_t90',
      equations: [
        {
          id: 'eq_arrhenius',
          label: 'Arrhenius Equation & First-Order t90 Shelf-Life',
          formula: 'ln(k) = ln(A) − (Ea / R) × (1 / T);   t_90 = 0.105 / k_25°C',
          variableDefinitions: 'Ea = Activation energy (J/mol); R = 8.314 J/(mol·K); T = Temperature (K); t_90 = time for 10% drug degradation.',
          units: 'day⁻¹ and days/months'
        }
      ],
      calculationSteps: ['Convert °C + 273.15 → K.', 'Compute slope = −Ea/R; extrapolate ln(k_25°C); exponentiate and solve t_90 = 0.105/k.'],
      workedExample: 'Illustrative Example: If k_25°C = 0.00015 day⁻¹, t_90 = 0.105 / 0.00015 = 700 days (~23.3 months).',
      calculationInterpretation: 'Verify extrapolated t90 meets desired commercial shelf-life target (commonly ≥24 months).',
      resultFormatTemplate: `Python simulation executed: Ea = [kJ/mol], Predicted t90 at 25°C = [months].`,
      interpretationGuidance: 'Non-linear Arrhenius plots indicate mechanism change or phase transition (e.g., melting) at elevated temperature.',
      scientificSignificance: 'Unites numerical programming with quantitative pharmaceutical stability & biostatistics.',
      expectedReferenceRange: 'Arrhenius R² ≥ 0.99; activation energy typically 40–120 kJ/mol for hydrolytic APIs.',
      chemicalHandling: [],
      biologicalSafety: [],
      instrumentPrecautions: ['Ensure browser memory headroom when loading large Pandas CSV files.'],
      wasteDisposal: [],
      riskWarnings: ['Never extrapolate stability across melting/glass-transition temperatures without experimental validation.'],
      troubleshooting: [
        {
          id: 'ts_kelvin',
          error: 'Unrealistic activation energy or negative shelf-life',
          possibleCause: 'Used Celsius instead of Kelvin (T + 273.15) or mismatched J vs kJ units for R',
          correctiveMeasure: 'Verify T_K = T_C + 273.15 and multiply Ea(kJ) by 1000',
          accuracyImpact: 'Invalidates ICH shelf-life prediction completely'
        }
      ],
      vivaQuestions: [
        {
          id: 'vq_py1',
          category: 'conceptual',
          question: 'Why does USP/ICH define pharmaceutical shelf-life using t90 rather than half-life t50?',
          answer: 'Most monographs require formulations to retain ≥90% of labeled potency until expiry; t90 marks the exact time for 10% potency loss.'
        }
      ],
      mcqs: [
        {
          id: 'mcq_py1',
          question: 'In a first-order Arrhenius degradation model, what is the numerator constant in t90 = constant / k?',
          options: ['0.693', '0.301', '0.105', '2.303'],
          correctIndex: 2,
          explanation: '−ln(0.90) ≈ 0.10536, so first-order t90 = 0.105 / k.'
        }
      ],
      assessmentCriteria: ['Bug-free Python Script Execution (40%)', 'Units & Plot Visualization Accuracy (30%)', 'Kinetic/PK Interpretation & Viva (30%)'],
      textbooks: ['Martin’s Physical Pharmacy and Pharmaceutical Sciences (Chemical Kinetics).'],
      labManuals: ['BP101T Computational Thinking & Python Lab Exercises'],
      pharmacopoeialRefs: ['ICH Q1A(R2) Stability Testing Guidelines']
    })
  }
];

export function findCuratedSeedForEntry(catalogEntryId: string, syllabusTitle: string): CuratedPracticalSeed | null {
  for (const rule of COMPENDIUM_RULES) {
    if (rule.match(catalogEntryId)) {
      return rule.build(catalogEntryId, syllabusTitle);
    }
  }
  return null;
}
