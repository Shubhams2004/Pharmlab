import { PracticalSimulationSpec } from './practicalSimulationTypes';

export const PRACTICAL_SIMULATION_CATALOG: PracticalSimulationSpec[] = [
  // =========================================================================
  // 1. PHARMACEUTICAL ANALYSIS — P3 Bridged Acid-Base Titration (BP111P 4a)
  // =========================================================================
  {
    id: 'sim_bp111p_acid_base_nh4cl',
    catalogEntryId: 'bp111p_4a',
    p3ExperimentId: 'exp_acid_base_titration',
    semesterId: 'sem_1',
    semesterLabel: 'Semester I',
    subjectCode: 'BP111P',
    subjectTitle: 'Pharmaceutical Inorganic and Analytical Chemistry (Practical)',
    title: 'Volumetric Acid–Base Titration & Standardization Simulation',
    shortTitle: 'Acid–Base Titration Curve',
    domain: 'pharmaceutical_analysis',
    simulationTypeLabel: 'Titration & Equivalence Point Solver',
    difficulty: 'introductory',
    estimatedMinutes: 15,
    syllabusVerified: true,
    learningObjectives: [
      'Select calibrated volumetric glassware and appropriate pH indicator for analyte pKa.',
      'Execute exact charge-balance titration across pre-equivalence, equivalence, and excess regimes.',
      'Calculate analyte molarity / % assay purity from concordant equivalence volume Ve.'
    ],
    supportedModes: ['guided', 'practice', 'assessment'],
    interactionCapabilities: [
      'Apparatus & Indicator Validation',
      'Exact Charge-Balance pH Curve',
      'Endpoint Color Visualizer',
      'Assay Concentration Verification'
    ],
    scientificModel: {
      fidelityLevel: 'scientifically_based_calculation',
      fidelityLabel: 'Exact Charge-Balance Equilibrium Solver',
      principleSummary:
        'Solves exact electroneutrality [H+] + [Na+] = [OH-] + [A-] + [Cl-] (including water auto-ionization Kw = 1e-14) at every 0.5 mL titrant increment.',
      variables: [
        { symbol: 'Ca', name: 'Analyte Molarity', unit: 'mol/L', role: 'Unknown/controlled concentration' },
        { symbol: 'Va', name: 'Analyte Pipetted Volume', unit: 'mL', role: 'Fixed flask aliquot' },
        { symbol: 'Cb', name: 'Titrant Molarity', unit: 'mol/L', role: 'Standardized burette reagent' },
        { symbol: 'Ve', name: 'Equivalence Volume', unit: 'mL', role: 'Stoichiometric endpoint volume' }
      ],
      constants: [
        { symbol: 'Kw', name: 'Water Ionic Product (25 °C)', value: '1.0 × 10⁻¹⁴', unit: 'mol²/L²' }
      ],
      governingEquations: [
        {
          name: 'Equivalence Stoichiometry',
          formula: 'Ca · Va = Cb · Ve',
          conditions: '1:1 monoprotic acid–base reaction at stoichiometric endpoint'
        },
        {
          name: 'Henderson–Hasselbalch Buffer Region',
          formula: 'pH = pKa + log10([A⁻]/[HA])',
          conditions: 'Weak acid titrated with strong base before equivalence (0 < V < Ve)'
        }
      ],
      assumptions: [
        'Activity coefficients assumed equal to 1.0 (ideal dilute aqueous solution at 25 °C).',
        'Atmospheric CO2 absorption into strong alkali titrant is neglected.'
      ],
      constraints: [
        'Burette capacity capped at 50.0 mL; analyte volume 10–50 mL.',
        'Indicator transition must fall within the steep equivalence inflection jump.'
      ],
      expectedBehavior:
        'Strong acid–strong base transitions sharply around pH 7.0; weak acid–strong base shows a buffer plateau near pH = pKa and equivalence at pH > 7.',
      limitations: [
        'Does not model polyprotic ampholytes or back-titration formaldehyde hydrolysis steps explicitly as separate sub-reactions.'
      ]
    },
    apparatusPool: [
      { id: 'burette_50ml', label: '50 mL Class-A Graduated Burette', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Required to deliver standardized titrant accurately to 0.05 mL.' },
      { id: 'pipette_25ml', label: '25 mL Volumetric Pipette', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Required to transfer exact analyte aliquot into conical flask.' },
      { id: 'conical_flask', label: '250 mL Erlenmeyer Conical Flask', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Conical walls prevent splashing during swirling near the endpoint.' },
      { id: 'sep_funnel', label: 'Separating Funnel', category: 'apparatus', isRequired: false, reasonIfWrongOrMissing: 'Used for liquid–liquid extraction, not volumetric titration.' }
    ],
    reagentPool: [
      { id: 'std_titrant', label: 'Standardized 0.1 M NaOH / HCl Titrant', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'Primary/secondary standardized titrant is essential for quantitative equivalence.' },
      { id: 'indicator_ph', label: 'Phenolphthalein / Methyl Red Indicator', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'Indicator visual transition signals endpoint pH shift.' },
      { id: 'hgcl2_paper', label: 'Mercuric Chloride Test Paper', category: 'reagent', isRequired: false, reasonIfWrongOrMissing: 'Used for Gutzeit arsenic limit test, irrelevant to acid–base titration.' }
    ],
    parameters: [
      {
        id: 'systemType',
        label: 'Titration System',
        unit: '',
        kind: 'select',
        defaultValue: 'weak_acid_strong_base',
        assessmentDefaultValue: 'weak_acid_strong_base',
        options: [
          { value: 'strong_acid_strong_base', label: 'Strong Acid (HCl) vs Strong Base (NaOH)' },
          { value: 'weak_acid_strong_base', label: 'Weak Acid (CH3COOH / NH4Cl-Formol) vs NaOH' },
          { value: 'weak_base_strong_acid', label: 'Weak Base (NH4OH) vs Strong Acid (HCl)' }
        ],
        description: 'Defines analyte/titrant strength and equivalence pH jump.'
      },
      { id: 'analyteConcM', label: 'Analyte Concentration (Ca)', unit: 'M', kind: 'number', min: 0.02, max: 0.3, step: 0.01, defaultValue: 0.1, assessmentDefaultValue: 0.12, description: 'Initial analyte molarity.' },
      { id: 'analyteVolMl', label: 'Analyte Volume (Va)', unit: 'mL', kind: 'number', min: 10, max: 40, step: 5, defaultValue: 25, assessmentDefaultValue: 25, description: 'Pipetted flask aliquot.' },
      { id: 'titrantConcM', label: 'Titrant Concentration (Cb)', unit: 'M', kind: 'number', min: 0.05, max: 0.3, step: 0.01, defaultValue: 0.1, assessmentDefaultValue: 0.1, description: 'Standardized burette molarity.' },
      { id: 'pKa', label: 'Analyte pKa / pKb', unit: '', kind: 'number', min: 2.0, max: 9.5, step: 0.1, defaultValue: 4.76, assessmentDefaultValue: 4.76, description: 'Ionization constant for weak species.' }
    ],
    steps: [
      {
        id: 'rinse_burette',
        title: 'Rinse & Fill Burette',
        instruction: 'Condition burette with titrant and remove air bubble from nozzle.',
        checkpointPrompt: 'Which rinse solution prevents diluting the standardized titrant inside the burette?',
        choices: [
          { id: 'rinse_titrant', label: 'Final rinse with a few mL of the standardized titrant itself', isCorrect: true, feedback: 'Correct! Rinsing with titrant eliminates residual water dilution errors.' },
          { id: 'rinse_water_only', label: 'Leave wet with distilled water and fill directly', isCorrect: false, feedback: 'Error: Residual distilled water dilutes titrant concentration Cb, inflating titer volume.' }
        ],
        prerequisiteStepIds: [],
        progressiveHints: ['Think about how water droplets alter molarity Cb inside the burette.', 'Always finish conditioning a volumetric delivery vessel with the solution it will deliver.'],
        errorFeedbackIfSkipped: 'Condition and zero the burette before adding indicator or titrating.'
      },
      {
        id: 'select_indicator',
        title: 'Indicator Matching',
        instruction: 'Select indicator whose pKa range aligns with the equivalence pH.',
        checkpointPrompt: 'For a weak acid (pKa 4.76) titrated with strong base NaOH, which indicator avoids premature endpoint?',
        choices: [
          { id: 'phenolphthalein', label: 'Phenolphthalein (pH 8.2–10.0)', isCorrect: true, feedback: 'Correct! Weak acid–strong base equivalence sits near pH 8.7, matching phenolphthalein.' },
          { id: 'methyl_orange', label: 'Methyl Orange (pH 3.1–4.4)', isCorrect: false, feedback: 'Wrong indicator! Methyl orange changes color inside the buffer zone long before Ve.' }
        ],
        prerequisiteStepIds: ['rinse_burette'],
        progressiveHints: ['Check equivalence pH on the titration curve (alkaline > 7 for weak acid + strong base).', 'Phenolphthalein transitions between pH 8.2 and 10.0.'],
        errorFeedbackIfSkipped: 'Must condition burette before selecting and adding indicator.'
      }
    ],
    calculationSpec: {
      kind: 'p3_titration_assay',
      prompt: 'Using your observed Equivalence Volume (Ve) and Titrant Molarity (Cb), verify the calculated Analyte Molarity (Ca = Cb·Ve / Va).',
      formulaDisplay: 'Ca = (Cb × Ve) / Va',
      variableDefinitions: 'Cb = titrant molarity (M), Ve = equivalence volume (mL), Va = pipetted analyte volume (mL)',
      targetLabel: 'Calculated Analyte Molarity',
      targetUnit: 'M',
      tolerancePct: 2.0,
      hints: ['Multiply Cb by Ve (mL), then divide by Va (mL).', 'Check that units match (M × mL / mL = M).']
    },
    interpretationPrompts: [
      {
        id: 'interp_titration_1',
        question: 'At half-equivalence (V = 0.5 × Ve) for a weak acid titrated with NaOH, what does flask pH numerically equal?',
        options: ['7.00 always', 'pKa of the weak acid', '14.00 − pKa', 'pH at endpoint'],
        correctIndex: 1,
        explanation: 'At V = 0.5 Ve, [HA] = [A-], so log10([A-]/[HA]) = 0 and pH = pKa.',
        progressiveHint: 'Inspect the Henderson–Hasselbalch equation when half the acid is neutralized.'
      }
    ],
    referenceBenchmarks: [
      { label: '0.1 M HCl vs 0.1 M NaOH (25 mL)', value: '25.00', unit: 'mL Ve (pHeq 7.00)', source: 'Vogel Quantitative Chemical Analysis' },
      { label: '0.1 M Acetic Acid vs 0.1 M NaOH', value: '25.00', unit: 'mL Ve (pHeq 8.72)', source: 'IP / Beckett & Stenlake' }
    ],
    illustrativeExampleRow: { system: 'Weak Acid vs NaOH', Va_mL: 25, Cb_M: 0.1, Ve_mL: 25.0, pH_eq: 8.72 },
    visualIds: ['builtin_chemistry_apparatus'],
    asset3dIds: ['asset_3d_burette_titration'],
    suitabilityNote: 'Core quantitative volumetric analysis directly powered by exact charge-balance ODE/root solver.'
  },

  // =========================================================================
  // 2. PHARMACEUTICAL ANALYSIS — EDTA Complexometric Assay (BP111P 4d)
  // =========================================================================
  {
    id: 'sim_edta_calcium_gluconate',
    catalogEntryId: 'bp111p_4d',
    semesterId: 'sem_1',
    semesterLabel: 'Semester I',
    subjectCode: 'BP111P',
    subjectTitle: 'Pharmaceutical Inorganic and Analytical Chemistry (Practical)',
    title: 'Calcium Gluconate Complexometric Titration (Disodium EDTA Assay IP)',
    shortTitle: 'EDTA Calcium Assay',
    domain: 'pharmaceutical_analysis',
    simulationTypeLabel: 'Complexometric Back/Replacement Titration',
    difficulty: 'intermediate',
    estimatedMinutes: 16,
    syllabusVerified: true,
    learningObjectives: [
      'Understand why Mg-EDTA complexate or Patton-Reeder indicator is essential in Ca2+ EDTA titrations.',
      'Maintain alkaline ammonia buffer (pH 10.0) so EDTA4- fully chelates Ca2+ in 1:1 stoichiometry.',
      'Calculate % w/w purity of Calcium Gluconate and verify IP monograph bounds (98.5–102.0%).'
    ],
    supportedModes: ['guided', 'practice', 'assessment'],
    interactionCapabilities: ['pH Buffer Validation', 'Metallochromic Endpoint Curve', '% Purity Calculation'],
    scientificModel: {
      fidelityLevel: 'scientifically_based_calculation',
      fidelityLabel: '1:1 Chelation Stoichiometry & Conditional Stability Model',
      principleSummary:
        'Disodium EDTA forms a 1:1 hexadentate chelate with Ca2+ at pH 10; adding Mg-EDTA liberates Mg2+ for crisp wine-red to pure blue Eriochrome Black T transition.',
      variables: [
        { symbol: 'm', name: 'Sample Weight', unit: 'g', role: 'Calcium gluconate monohydrate mass' },
        { symbol: 'M', name: 'EDTA Molarity', unit: 'mol/L', role: 'Standardized complexometric titrant' },
        { symbol: 'V', name: 'EDTA Titer Volume', unit: 'mL', role: 'Volume at wine-red → blue endpoint' },
        { symbol: 'pH', name: 'Buffer pH', unit: 'pH', role: 'Controls α4 fraction of Y4-' }
      ],
      constants: [
        { symbol: 'Eq', name: 'IP Equivalent Factor (0.05M EDTA)', value: '0.02242', unit: 'g / mL' },
        { symbol: 'MW', name: 'Calcium Gluconate Monohydrate', value: '448.39', unit: 'g/mol' }
      ],
      governingEquations: [
        {
          name: 'Complexometric % Assay',
          formula: '% Purity = (V × M_actual / 0.05 × 0.02242 × 100) / m',
          conditions: 'Buffered at pH 10.0 with NH3–NH4Cl and sufficient Mg-EDTA'
        }
      ],
      assumptions: [
        'Negligible interfering heavy-metal cations (Fe3+, Cu2+) in pharmacopoeial sample.',
        'Buffer capacity maintains pH 10 ± 0.2 throughout titration.'
      ],
      constraints: ['pH < 8.5 causes sluggish or premature indicator transition due to protonated HIn2- species.'],
      expectedBehavior:
        'As EDTA binds free Ca2+/Mg2+, pCa/pMg rises sharply near Ve, switching indicator from wine-red M-In complex to free blue HIn2-.',
      limitations: ['Does not simulate masking agents such as triethanolamine for trace Fe/Al contamination.']
    },
    apparatusPool: [
      { id: 'burette_edta', label: '50 mL Burette', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Measures disodium EDTA delivery precisely.' },
      { id: 'conical_edta', label: '250 mL Conical Flask', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Reaction vessel for buffered calcium sample.' },
      { id: 'muffle_furnace', label: 'Muffle Furnace (450 °C)', category: 'apparatus', isRequired: false, reasonIfWrongOrMissing: 'Used for ash value gravimetry, not wet complexometry.' }
    ],
    reagentPool: [
      { id: 'nh3_buffer', label: 'Ammonia–Ammonium Chloride Buffer (pH 10)', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'Essential to deprotonate EDTA and keep indicator in HIn2- blue form.' },
      { id: 'ebt_mg_edta', label: 'Eriochrome Black T + Mg-EDTA Solution', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'Ca-EBT alone gives indistinct endpoint; Mg-EDTA sharpens color shift.' },
      { id: 'dil_h2so4', label: '2 M Sulphuric Acid', category: 'reagent', isRequired: false, reasonIfWrongOrMissing: 'Acidifying destroys the alkaline pH 10 complexation condition.' }
    ],
    parameters: [
      { id: 'sampleMassG', label: 'Calcium Gluconate Weight (m)', unit: 'g', kind: 'number', min: 0.3, max: 0.8, step: 0.05, defaultValue: 0.5, assessmentDefaultValue: 0.48, description: 'Accurately weighed sample mass.' },
      { id: 'edtaMolarity', label: 'Actual EDTA Molarity', unit: 'M', kind: 'number', min: 0.04, max: 0.06, step: 0.001, defaultValue: 0.05, assessmentDefaultValue: 0.051, description: 'Standardized against Zn/CaCO3.' },
      { id: 'samplePurityTruePct', label: 'Sample Batch Purity (Hidden Test Grade)', unit: '%', kind: 'number', min: 85, max: 102, step: 0.5, defaultValue: 99.2, assessmentDefaultValue: 96.4, description: 'Simulated batch purity.' },
      { id: 'bufferPh', label: 'Flask Buffer pH', unit: 'pH', kind: 'number', min: 7.5, max: 11.0, step: 0.5, defaultValue: 10.0, assessmentDefaultValue: 10.0, description: 'Target IP buffer pH is 10.0.' }
    ],
    steps: [
      {
        id: 'dissolve_buffer',
        title: 'Dissolve Sample & Buffer to pH 10',
        instruction: 'Dissolve weighed calcium gluconate in warm water, cool, and add 10 mL strong ammonia-ammonium chloride buffer.',
        checkpointPrompt: 'Why must pH be maintained near 10.0 during EDTA titration?',
        choices: [
          { id: 'deprotonate_edta', label: 'To ensure high EDTA⁴⁻ fraction and stable Ca–EDTA chelate', isCorrect: true, feedback: 'Correct! Below pH 8, conditional stability constant drops sharply.' },
          { id: 'precipitate_ca', label: 'To precipitate calcium hydroxide out of solution', isCorrect: false, feedback: 'Incorrect: Precipitating Ca2+ prevents chelation; ammonia buffer keeps Ca2+ soluble.' }
        ],
        prerequisiteStepIds: [],
        progressiveHints: ['EDTA is a tetraprotic acid H4Y.', 'Only fully deprotonated Y4- binds divalent cations strongly.'],
        errorFeedbackIfSkipped: 'Establish alkaline buffer before adding metallochromic indicator.'
      },
      {
        id: 'add_mg_edta',
        title: 'Add Mg-EDTA & EBT Indicator',
        instruction: 'Add 2 mL 0.05 M MgSO4-EDTA solution and Eriochrome Black T before titrating.',
        checkpointPrompt: 'What happens if Eriochrome Black T is added WITHOUT Mg-EDTA to pure Ca2+?',
        choices: [
          { id: 'poor_endpoint', label: 'Ca–EBT complex is too weak, giving a sluggish, indistinct endpoint', isCorrect: true, feedback: 'Correct! Ca2+ displaces Mg2+ from Mg-EDTA, giving a crisp Mg–EBT wine-red to blue endpoint.' },
          { id: 'no_reaction', label: 'EDTA reacts twice as fast with Ca2+', isCorrect: false, feedback: 'Incorrect: Stoichiometry remains 1:1; only indicator sharpness improves via Mg2+.' }
        ],
        prerequisiteStepIds: ['dissolve_buffer'],
        progressiveHints: ['Compare formation constants Kf of Ca-EBT vs Mg-EBT.', 'Because Mg-EDTA is added stoichiometrically pre-chelated, it consumes zero extra titrant!'],
        errorFeedbackIfSkipped: 'Dissolve and buffer sample first.'
      }
    ],
    calculationSpec: {
      kind: 'edta_calcium_assay',
      prompt: 'Compute % w/w purity of Calcium Gluconate Monohydrate from your simulated EDTA titer volume (V), actual molarity (M), and sample mass (m).',
      formulaDisplay: '% Assay = (V × (M / 0.05) × 0.02242 × 100) / m',
      variableDefinitions: 'V = EDTA titer (mL), M = EDTA molarity (mol/L), 0.02242 g/mL = IP equivalence at 0.05M, m = sample mass (g)',
      targetLabel: 'Calcium Gluconate % Purity',
      targetUnit: '% w/w',
      tolerancePct: 1.5,
      hints: ['Check IP equivalence factor: 1 mL of 0.05 M EDTA ≡ 0.02242 g C12H22CaO14·H2O.', 'Scale titer V by (M / 0.05) before multiplying by 0.02242 × 100 / m.']
    },
    interpretationPrompts: [
      {
        id: 'interp_edta_ip',
        question: 'IP specifies Calcium Gluconate purity must be 98.5%–102.0% on the dried basis. If your batch assays at 96.4%, what is the QC verdict?',
        options: ['Pass — within ±5% error', 'Fail — Out of Specification (subpotent)', 'Repeat without buffer', 'Pass if multiplied by 2'],
        correctIndex: 1,
        explanation: '96.4% falls below the IP lower monograph limit of 98.5%, failing QC release criteria.',
        progressiveHint: 'Compare 96.4% against the lower IP specification bound (98.5%).'
      }
    ],
    chartTemplate: {
      xAxisLabel: '0.05 M EDTA Added',
      xAxisUnit: 'mL',
      yAxisLabel: 'Free Metal Indicator Signal (-log[M2+])',
      yAxisUnit: 'pM',
      xMax: 35,
      yDomain: [1, 10],
      series: [{ id: 'pMetal', label: 'pCa / pMg', unit: 'pM', colorHex: '#2563eb' }]
    },
    referenceBenchmarks: [
      { label: 'IP Acceptance Limit', value: '98.5 – 102.0', unit: '% w/w', source: 'Indian Pharmacopoeia (Calcium Gluconate)' }
    ],
    illustrativeExampleRow: { sample_g: 0.5, titer_mL: 22.12, M_edta: 0.05, purity_pct: 99.19 },
    visualIds: ['builtin_chemistry_apparatus'],
    asset3dIds: ['asset_3d_burette_titration'],
    suitabilityNote: 'Complexometric EDTA endpoint physics & IP monograph % assay verification.'
  },

  // =========================================================================
  // 3. PHARMACEUTICAL ANALYSIS — Modified Volhard NaCl Assay (BP111P 4g)
  // =========================================================================
  {
    id: 'sim_volhard_nacl',
    catalogEntryId: 'bp111p_4g',
    semesterId: 'sem_1',
    semesterLabel: 'Semester I',
    subjectCode: 'BP111P',
    subjectTitle: 'Pharmaceutical Inorganic and Analytical Chemistry (Practical)',
    title: 'Sodium Chloride Precipitation Assay (Modified Volhard’s Back-Titration)',
    shortTitle: 'Volhard NaCl Back-Titration',
    domain: 'pharmaceutical_analysis',
    simulationTypeLabel: 'Argentometric Back-Titration & Coagulation Control',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    syllabusVerified: true,
    learningObjectives: [
      'Execute excess AgNO3 addition followed by NH4SCN back-titration in HNO3 medium.',
      'Explain why nitrobenzene (or dibutyl phthalate) is mandatory to coat AgCl precipitate.',
      'Calculate NaCl % purity from net consumed AgNO3 (V_AgNO3 − V_NH4SCN).'
    ],
    supportedModes: ['guided', 'practice', 'assessment'],
    interactionCapabilities: ['Back-Titration Stoichiometry', 'Nitrobenzene Coating Error Model', 'Ferric Alum Endpoint'],
    scientificModel: {
      fidelityLevel: 'scientifically_based_calculation',
      fidelityLabel: 'Ksp Competitive Equilibrium & Back-Titration Mass Balance',
      principleSummary:
        'Because Ksp(AgCl) = 1.8×10⁻¹⁰ > Ksp(AgSCN) = 1.0×10⁻¹², uncoated AgCl dissolves in thiocyanate causing false over-consumption of NH4SCN unless coated with nitrobenzene.',
      variables: [
        { symbol: 'V_Ag', name: 'Excess 0.1 M AgNO3 Added', unit: 'mL', role: 'Fixed excess precipitant' },
        { symbol: 'V_SCN', name: '0.1 M NH4SCN Back-Titer', unit: 'mL', role: 'Titrates unreacted Ag+' },
        { symbol: 'm', name: 'NaCl Sample Mass', unit: 'g', role: 'Analyte weighed' }
      ],
      constants: [
        { symbol: 'Eq', name: 'NaCl Factor (0.1 M AgNO3)', value: '0.005844', unit: 'g / mL' },
        { symbol: 'Ksp(AgCl)', name: 'AgCl Solubility Product', value: '1.8 × 10⁻¹⁰', unit: '' },
        { symbol: 'Ksp(AgSCN)', name: 'AgSCN Solubility Product', value: '1.0 × 10⁻¹²', unit: '' }
      ],
      governingEquations: [
        {
          name: 'Volhard Net Reacted Volume & % Assay',
          formula: '% NaCl = [(V_Ag·M_Ag − V_SCN·M_SCN) / 0.1 × 0.005844 × 100] / m',
          conditions: 'AgCl coated with nitrobenzene prior to NH4SCN addition'
        }
      ],
      assumptions: ['HNO3 maintains ferric alum in non-hydrolyzed Fe3+ state without oxidizing Cl-.'],
      constraints: ['Without nitrobenzene coating, thiocyanate reacts with AgCl precipitate producing ~4–8% positive back-titer bias (underestimating NaCl).'],
      expectedBehavior: 'Red-brown [Fe(SCN)]2+ persists at endpoint once all excess Ag+ has formed white AgSCN.',
      limitations: ['Does not model photoreduction of AgCl under bright UV light.']
    },
    apparatusPool: [
      { id: 'stoppered_flask', label: '250 mL Glass-Stoppered Conical Flask', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Allows vigorous shaking with nitrobenzene to coagulate AgCl safely.' },
      { id: 'burette_scn', label: '50 mL Burette (Amber/Clear)', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Delivers standardized NH4SCN titrant.' },
      { id: 'nes_cyl', label: '50 mL Nessler Cylinder', category: 'apparatus', isRequired: false, reasonIfWrongOrMissing: 'Used for turbidity limit comparison, not volumetric back-titration.' }
    ],
    reagentPool: [
      { id: 'agno3_std', label: '0.1 M Silver Nitrate (Measured Excess)', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'Precipitates Cl- as AgCl; excess is back-titrated.' },
      { id: 'nitrobenzene', label: 'Nitrobenzene / Dibutyl Phthalate', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'Coats AgCl crystals so SCN- cannot displace Cl-!' },
      { id: 'ferric_alum', label: 'Ferric Ammonium Sulphate Indicator + HNO3', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'Forms red-brown [Fe(SCN)]2+ complex at endpoint.' }
    ],
    parameters: [
      { id: 'naclMassG', label: 'NaCl Sample Mass (m)', unit: 'g', kind: 'number', min: 0.08, max: 0.2, step: 0.01, defaultValue: 0.15, assessmentDefaultValue: 0.14, description: 'Mass of dried NaCl dissolved in water.' },
      { id: 'agVolMl', label: '0.1 M AgNO3 Volume Added', unit: 'mL', kind: 'number', min: 30, max: 50, step: 5, defaultValue: 40, assessmentDefaultValue: 40, description: 'Must exceed stoichiometric Cl-.' },
      { id: 'truePurityPct', label: 'Sample Purity', unit: '%', kind: 'number', min: 90, max: 101, step: 0.5, defaultValue: 99.4, assessmentDefaultValue: 98.6, description: 'True NaCl assay.' },
      {
        id: 'coatAgCl',
        label: 'Nitrobenzene AgCl Coating',
        unit: '',
        kind: 'select',
        defaultValue: 'coated',
        assessmentDefaultValue: 'coated',
        options: [
          { value: 'coated', label: 'Coated with Nitrobenzene (Correct IP Method)' },
          { value: 'omitted', label: 'Omitted Coating (AgCl Exposed to SCN⁻)' }
        ],
        description: 'Demonstrates precipitate displacement artifact when omitted.'
      }
    ],
    steps: [
      {
        id: 'precipitate_agcl',
        title: 'Precipitate AgCl in Acidic Medium',
        instruction: 'Add HNO3 and measured excess 0.1 M AgNO3 to sample solution.',
        checkpointPrompt: 'Why is nitric acid added in Volhard’s assay?',
        choices: [
          { id: 'prevent_fe_hydrolysis', label: 'Prevents hydrolysis of Fe³⁺ indicator and interference from carbonate/phosphate', isCorrect: true, feedback: 'Correct! Acidic pH keeps Fe3+ reactive and dissolves interfering weak-acid silver salts.' },
          { id: 'dissolve_agcl', label: 'To dissolve AgCl completely', isCorrect: false, feedback: 'Incorrect: AgCl stays insoluble in dilute HNO3.' }
        ],
        prerequisiteStepIds: [],
        progressiveHints: ['Consider what happens to Fe3+ ions in neutral/alkaline water (brown Fe(OH)3).'],
        errorFeedbackIfSkipped: 'Acidify and add measured AgNO3 excess first.'
      },
      {
        id: 'coat_nitrobenzene',
        title: 'Coagulate & Coat AgCl',
        instruction: 'Add nitrobenzene and shake vigorously to form an oily barrier over AgCl.',
        checkpointPrompt: 'What error occurs if you skip adding nitrobenzene before titrating with NH4SCN?',
        choices: [
          { id: 'over_titer', label: 'AgCl converts to less-soluble AgSCN, inflating NH4SCN titer and falsely lowering % NaCl', isCorrect: true, feedback: 'Correct! Ksp(AgSCN) < Ksp(AgCl) drives AgCl + SCN- -> AgSCN + Cl-.' },
          { id: 'under_titer', label: 'Endpoint turns blue prematurely', isCorrect: false, feedback: 'Incorrect: The reaction consumes extra thiocyanate, delaying the red ferric complex.' }
        ],
        prerequisiteStepIds: ['precipitate_agcl'],
        progressiveHints: ['Compare Ksp(AgCl) = 1.8e-10 vs Ksp(AgSCN) = 1.0e-12.'],
        errorFeedbackIfSkipped: 'Precipitate AgCl before coating.'
      }
    ],
    calculationSpec: {
      kind: 'volhard_chloride_assay',
      prompt: 'Calculate % w/w NaCl using Net 0.1 M AgNO3 Consumed = (V_Ag − V_SCN) and IP equivalent factor 0.005844 g/mL.',
      formulaDisplay: '% NaCl = [(V_Ag − V_SCN) × 0.005844 × 100] / m',
      variableDefinitions: 'V_Ag = 0.1 M AgNO3 added (mL), V_SCN = 0.1 M NH4SCN back-titer (mL), m = NaCl mass (g)',
      targetLabel: 'Sodium Chloride % Purity',
      targetUnit: '% w/w',
      tolerancePct: 1.5,
      hints: ['Subtract back-titer V_SCN from total AgNO3 V_Ag first!', '1 mL of 0.1 M AgNO3 ≡ 0.005844 g NaCl.']
    },
    interpretationPrompts: [
      {
        id: 'interp_volhard',
        question: 'In Modified Volhard titration, why must AgNO3 be added in measured excess rather than approximate excess?',
        options: [
          'Because net reacted Ag+ equals Total Added Ag+ minus Back-Titrated Ag+',
          'Because AgNO3 acts as the indicator',
          'To neutralize nitrobenzene',
          'To avoid weighing NaCl'
        ],
        correctIndex: 0,
        explanation: 'Every back-titration relies on knowing exact initial moles of excess reagent added.',
        progressiveHint: 'Look at the subtraction term (V_Ag − V_SCN) in the assay formula.'
      }
    ],
    referenceBenchmarks: [
      { label: 'IP Sodium Chloride Assay Range', value: '99.0 – 100.5', unit: '% w/w (dried)', source: 'Indian Pharmacopoeia' }
    ],
    illustrativeExampleRow: { V_Ag_mL: 40, V_SCN_mL: 14.5, Net_mL: 25.5, NaCl_pct: 99.35 },
    visualIds: ['builtin_chemistry_apparatus'],
    asset3dIds: ['asset_3d_burette_titration'],
    suitabilityNote: 'Demonstrates precipitation back-titration stoichiometry and Ksp displacement safeguard.'
  },

  // =========================================================================
  // 4. PHARMACEUTICAL ANALYSIS / INSTRUMENTAL — UV-Vis Beer-Lambert (Sem VII)
  // =========================================================================
  {
    id: 'sim_uv_beer_lambert',
    catalogEntryId: 'sem7_inst_analysis_slot',
    semesterId: 'sem_7',
    semesterLabel: 'Semester VII',
    subjectCode: 'SEM7_INSTANALP',
    subjectTitle: 'Instrumental Methods of Analysis (Practical)',
    title: 'UV–Visible Spectrophotometry: Beer–Lambert Calibration & Unknown Assay',
    shortTitle: 'UV-Vis Beer–Lambert Assay',
    domain: 'pharmaceutical_analysis',
    simulationTypeLabel: 'Instrumental Calibration Curve & Stray-Light/Cuvette QC',
    difficulty: 'intermediate',
    estimatedMinutes: 16,
    syllabusVerified: false,
    learningObjectives: [
      'Choose UV-transparent quartz cuvettes below 320 nm instead of borosilicate glass.',
      'Construct a linear calibration curve (A = ε·b·c) and detect Beer-Lambert positive/negative deviations at high absorbance.',
      'Quantify unknown API concentration and dilution-corrected tablet % label claim.'
    ],
    supportedModes: ['guided', 'practice', 'assessment'],
    interactionCapabilities: ['Cuvette Material Guard', 'Standard Calibration Plot', 'Dilution-Corrected Assay'],
    scientificModel: {
      fidelityLevel: 'scientifically_based_calculation',
      fidelityLabel: 'Beer–Lambert Linear Absorption + Cuvette Cutoff Model',
      principleSummary:
        'Monochromatic absorbance A = ε·b·c scales linearly with concentration c and path length b within A = 0.2–0.8; borosilicate glass absorbs strongly below 320 nm.',
      variables: [
        { symbol: 'A', name: 'Absorbance', unit: 'AU', role: 'Measured log10(I0/I)' },
        { symbol: 'c', name: 'Concentration', unit: 'µg/mL', role: 'Working solution concentration' },
        { symbol: 'DF', name: 'Dilution Factor', unit: '×', role: 'Tablet stock dilution factor' }
      ],
      constants: [
        { symbol: 'b', name: 'Cuvette Path Length', value: '1.0', unit: 'cm' },
        { symbol: 'A1%1cm', name: 'Paracetamol Specific Absorbance (257 nm, 0.1M NaOH)', value: '715', unit: 'dL/(g·cm)' }
      ],
      governingEquations: [
        { name: 'Beer–Lambert Law', formula: 'A = ε · b · c = A(1%, 1cm) · b · c_g/100mL', conditions: 'Matched quartz cuvettes, monochromatic λmax, A ≤ 1.0' }
      ],
      assumptions: ['Solvent baseline zeroed against matched reference blank cuvette.'],
      constraints: ['Above A ≈ 1.4, stray light and instrumental non-linearity flatten calibration slope; glass cuvettes saturate below 320 nm.'],
      expectedBehavior: 'Linear calibration yields R² > 0.999 across 2–14 µg/mL with quartz cuvettes at 257 nm.',
      limitations: ['Uses analytical specific-absorbance reference for Paracetamol at 257 nm; Sem VII syllabus slot awaits official university PDF import.']
    },
    apparatusPool: [
      { id: 'quartz_cuvette', label: 'Matched 1 cm Quartz Cuvette Pair', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Essential for UV transmission (190–350 nm); glass blocks UV below 320 nm.' },
      { id: 'vol_flask_100', label: '100 mL Class-A Volumetric Flasks', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Required for accurate serial dilutions.' },
      { id: 'glass_cuvette', label: 'Borosilicate Glass Cuvette', category: 'apparatus', isRequired: false, reasonIfWrongOrMissing: 'Glass absorbs strongly below 320 nm, corrupting 257 nm UV readings!' }
    ],
    reagentPool: [
      { id: 'naoh_solvent', label: '0.1 M NaOH Solvent & Blank', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'Ionizes phenolic paracetamol consistently at λmax = 257 nm.' },
      { id: 'std_stock', label: 'USP/IP Reference Standard Stock (100 µg/mL)', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'Required to establish multi-point Beer-Lambert curve.' }
    ],
    parameters: [
      {
        id: 'cuvetteType',
        label: 'Cuvette Material',
        unit: '',
        kind: 'select',
        defaultValue: 'quartz',
        assessmentDefaultValue: 'quartz',
        options: [
          { value: 'quartz', label: 'Quartz (UV-Transparent 190–900 nm)' },
          { value: 'glass', label: 'Borosilicate Glass (Cuts Off < 320 nm)' }
        ],
        description: 'Demonstrates UV cutoff error if glass cuvette is chosen.'
      },
      { id: 'wavelengthNm', label: 'Analytical Wavelength (λ)', unit: 'nm', kind: 'number', min: 220, max: 350, step: 1, defaultValue: 257, assessmentDefaultValue: 257, description: 'λmax = 257 nm for Paracetamol in 0.1 M NaOH.' },
      { id: 'unknownAbs', label: 'Measured Sample Absorbance', unit: 'AU', kind: 'number', min: 0.15, max: 0.95, step: 0.01, defaultValue: 0.572, assessmentDefaultValue: 0.536, description: 'Absorbance of diluted tablet aliquot.' },
      { id: 'dilutionFactor', label: 'Total Dilution Factor', unit: '×', kind: 'number', min: 1000, max: 100000, step: 1000, defaultValue: 50000, assessmentDefaultValue: 50000, description: 'Total dilution volume factor applied to 1 tablet (500 mg label claim).' }
    ],
    steps: [
      {
        id: 'autozero_blank',
        title: 'Autozero Solvent Blank',
        instruction: 'Place 0.1 M NaOH blank in matched quartz cuvettes and run baseline zero at 257 nm.',
        checkpointPrompt: 'Why must the reference and sample cuvettes be matched quartz at 257 nm?',
        choices: [
          { id: 'uv_trans', label: 'Quartz transmits UV down to 190 nm while glass absorbs strongly below 320 nm', isCorrect: true, feedback: 'Correct! Matched path length and UV transparency prevent cell absorbance bias.' },
          { id: 'thermal', label: 'Quartz prevents water evaporation', isCorrect: false, feedback: 'Incorrect: Transparency in the UV region is the optical reason.' }
        ],
        prerequisiteStepIds: [],
        progressiveHints: ['Recall UV optical cutoff wavelengths for glass (~320 nm) vs fused silica/quartz (~190 nm).'],
        errorFeedbackIfSkipped: 'Select UV-compatible cuvette and blank the spectrophotometer before reading standards.'
      }
    ],
    calculationSpec: {
      kind: 'beer_lambert_uv',
      prompt: 'Using Paracetamol A(1%, 1 cm) = 715 at 257 nm (slope m = 0.0715 AU per µg/mL), compute the working unknown concentration (µg/mL) from measured Absorbance A.',
      formulaDisplay: 'c (µg/mL) = A / 0.0715',
      variableDefinitions: 'A = measured absorbance at 257 nm, 0.0715 = A(1%, 1cm) / 10 converted to (µg/mL)⁻¹cm⁻¹',
      targetLabel: 'Working Sample Concentration',
      targetUnit: 'µg/mL',
      tolerancePct: 2.0,
      hints: ['A(1%, 1cm) = 715 means 1 g/100 mL (10,000 µg/mL) has A = 715, so 1 µg/mL has A = 0.0715.', 'Divide your sample absorbance A by 0.0715.']
    },
    interpretationPrompts: [
      {
        id: 'interp_uv',
        question: 'If your diluted tablet solution yields 8.0 µg/mL after a 50,000× total dilution (50,000 mL effective volume), what is the Paracetamol content per tablet?',
        options: ['400 mg (80% label claim — Subpotent)', '500 mg (100% label claim)', '250 mg (50% label claim)', '800 mg (160% label claim)'],
        correctIndex: 0,
        explanation: '8.0 µg/mL × 50,000 mL = 400,000 µg = 400 mg (80% of 500 mg label claim).',
        progressiveHint: 'Multiply µg/mL by total effective dilution volume (50,000 mL), then divide by 1000 to get mg.'
      }
    ],
    chartTemplate: {
      xAxisLabel: 'Standard Concentration',
      xAxisUnit: 'µg/mL',
      yAxisLabel: 'Absorbance (257 nm)',
      yAxisUnit: 'AU',
      xMax: 16,
      yDomain: [0, 1.3],
      series: [{ id: 'absCurve', label: 'Calibration Curve', unit: 'AU', colorHex: '#059669' }]
    },
    referenceBenchmarks: [
      { label: 'Paracetamol λmax in 0.1M NaOH', value: '257', unit: 'nm (A1%1cm = 715)', source: 'IP / Clarke Analysis of Drugs' }
    ],
    illustrativeExampleRow: { A_257nm: 0.572, conc_ug_mL: 8.0, tablet_mg: 400 },
    visualIds: ['builtin_chemistry_apparatus'],
    asset3dIds: [],
    suitabilityNote: 'Instrumental calibration, optical error checks, and Beer-Lambert quantitative calculation.'
  },

  // =========================================================================
  // 5. PHARMACEUTICAL CHEMISTRY — Arsenic Limit Test Gutzeit (BP111P 1e)
  // =========================================================================
  {
    id: 'sim_arsenic_gutzeit_ip',
    catalogEntryId: 'bp111p_1e',
    semesterId: 'sem_1',
    semesterLabel: 'Semester I',
    subjectCode: 'BP111P',
    subjectTitle: 'Pharmaceutical Inorganic and Analytical Chemistry (Practical)',
    title: 'Limit Test for Arsenic (Gutzeit Apparatus IP Method)',
    shortTitle: 'Arsenic Gutzeit Limit Test',
    domain: 'pharmaceutical_chemistry',
    simulationTypeLabel: 'Gutzeit Gas Evolution & Stain Comparison',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    syllabusVerified: true,
    learningObjectives: [
      'Assemble the IP Gutzeit bottle, glass tube, rubber bung, and HgCl2 paper clip accurately.',
      'Understand the chemical roles of KI, SnCl2, granulated Zn, HCl, and lead acetate cotton wool.',
      'Compare sample yellow-brown arsine stain intensity against 10 µg As standard to determine Pass/Fail.'
    ],
    supportedModes: ['guided', 'practice', 'assessment'],
    interactionCapabilities: ['Reagent Role Validation', 'H2S Interference Guard', 'Stain Intensity & ppm Judge'],
    scientificModel: {
      fidelityLevel: 'simplified_educational_simulation',
      fidelityLabel: 'Pharmacopoeial Reduction–Volatilization & Stain Intensity Model',
      principleSummary:
        'Pentavalent As(V) is reduced to trivalent As(III) by KI + SnCl2, then reduced to volatile arsine gas (AsH3) by nascent hydrogen (Zn + HCl). Lead acetate cotton scrubs trace H2S before AsH3 stains HgCl2 paper yellow-brown.',
      variables: [
        { symbol: 'm', name: 'Sample Weight', unit: 'g', role: 'Sample dissolved in Gutzeit bottle' },
        { symbol: 'As_ppm', name: 'Actual Sample Arsenic', unit: 'ppm', role: 'Simulated impurity level' },
        { symbol: 'Std_ug', name: 'IP Standard Arsenic', unit: 'µg', role: '1.0 mL of 10 ppm As2O3 = 10 µg As' }
      ],
      constants: [
        { symbol: 'IP_std', name: 'Standard As Solution Mass', value: '10.0', unit: 'µg As' }
      ],
      governingEquations: [
        { name: 'Pharmacopoeial Impurity Limit (ppm)', formula: 'Limit (ppm) = Std_As (µg) / Sample_Mass (g)', conditions: 'Visual yellow-brown HgCl2 stain of test ≤ standard after 40 min' }
      ],
      assumptions: ['Uniform 40-minute gas evolution at ~25–30 °C under identical bung tightness.'],
      constraints: ['Omitting lead acetate cotton wool causes blackening from trace H2S interference; omitting SnCl2 leaves As(V) unreduced.'],
      expectedBehavior: 'Sample stain intensity stays lighter than standard whenever (m × As_ppm) ≤ 10 µg.',
      limitations: ['Stain RGB hue is an educational visual comparator mapped monotonically to µg AsH3 evolved.']
    },
    apparatusPool: [
      { id: 'gutzeit_bottle', label: '120 mL Wide-Mouthed Gutzeit Bottle + 6.5 mm Glass Tube', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'IP specifies exact 6.5 mm internal diameter tube for reproducible stain area.' },
      { id: 'rubber_clips', label: 'Spring Clip & Perforated Rubber Bungs', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Forces all evolved AsH3 gas strictly through the HgCl2 paper disc.' },
      { id: 'nessler_pair', label: '50 mL Nessler Cylinder Pair', category: 'apparatus', isRequired: false, reasonIfWrongOrMissing: 'Used for Chloride/Sulphate turbidity comparison, not Gutzeit gas evolution.' }
    ],
    reagentPool: [
      { id: 'zn_as_free', label: 'Arsenic-Free Granulated Zinc + Stannated HCl', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'Generates nascent hydrogen and reduces As(V) -> As(III) -> AsH3.' },
      { id: 'ki_reagent', label: 'Potassium Iodide (1 M KI)', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'Assists SnCl2 in reducing pentavalent arsenic to trivalent state.' },
      { id: 'pb_acetate_wool', label: 'Lead Acetate Cotton Wool Plug', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'Traps hydrogen sulphide gas so only arsine stains the HgCl2 paper!' },
      { id: 'hgcl2_paper', label: 'Mercuric Chloride Paper Disc', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'Reacts with AsH3 to form yellow-brown stain.' }
    ],
    parameters: [
      { id: 'sampleMassG', label: 'Sample Mass Taken (m)', unit: 'g', kind: 'number', min: 1.0, max: 10.0, step: 0.5, defaultValue: 5.0, assessmentDefaultValue: 2.0, description: 'Mass of pharmaceutical sample weighed.' },
      { id: 'sampleArsenicPpm', label: 'Sample Arsenic Content', unit: 'ppm', kind: 'number', min: 0.2, max: 8.0, step: 0.2, defaultValue: 1.4, assessmentDefaultValue: 6.5, description: 'Actual sample impurity concentration (µg/g).' },
      {
        id: 'scrubberStatus',
        label: 'Lead Acetate Cotton Wool Plug',
        unit: '',
        kind: 'select',
        defaultValue: 'present',
        assessmentDefaultValue: 'present',
        options: [
          { value: 'present', label: 'Properly Packed (Scrubs H2S)' },
          { value: 'omitted', label: 'Omitted (H2S Interferes)' }
        ],
        description: 'Tests importance of H2S scrubbing inside the Gutzeit tube.'
      }
    ],
    steps: [
      {
        id: 'pack_wool',
        title: 'Pack Lead Acetate Cotton Plug',
        instruction: 'Insert lightly packed cotton wool moistened with lead acetate solution inside the lower glass tube.',
        checkpointPrompt: 'Why is lead acetate cotton wool placed in the Gutzeit delivery tube?',
        choices: [
          { id: 'absorb_h2s', label: 'Absorbs trace H2S gas to prevent false dark sulfide staining on HgCl2 paper', isCorrect: true, feedback: 'Correct! Pb(CH3COO)2 + H2S -> PbS (black), keeping the upper HgCl2 disc selective for AsH3.' },
          { id: 'dry_gas', label: 'To remove oxygen from the bottle', isCorrect: false, feedback: 'Incorrect: Its chemical purpose is trapping hydrogen sulphide interference.' }
        ],
        prerequisiteStepIds: [],
        progressiveHints: ['Trace sulphides react with zinc/HCl to emit a foul gas that blackens mercuric salts.'],
        errorFeedbackIfSkipped: 'Pack lead acetate wool before adding zinc and sealing the apparatus.'
      },
      {
        id: 'reduce_arsenic',
        title: 'Add KI, SnCl2-HCl & Granulated Zinc',
        instruction: 'Add stannated HCl and KI, allow brief reduction, then drop in 10 g arsenic-free zinc and seal immediately.',
        checkpointPrompt: 'Why are BOTH KI and SnCl2 added before nascent hydrogen generation?',
        choices: [
          { id: 'reduce_as5', label: 'To reduce As(V) to As(III) rapidly so Zn/HCl converts all arsenic to AsH3', isCorrect: true, feedback: 'Correct! As(V) reduces slowly with nascent H alone unless pre-reduced to As(III).' },
          { id: 'color_stain', label: 'To turn the liquid bright yellow', isCorrect: false, feedback: 'Incorrect: Reduction of valence state (+5 -> +3) is the mechanistic role.' }
        ],
        prerequisiteStepIds: ['pack_wool'],
        progressiveHints: ['Think about oxidation state of arsenic in arsenates (+5) vs arsenites (+3).'],
        errorFeedbackIfSkipped: 'Pack the delivery tube first.'
      }
    ],
    calculationSpec: {
      kind: 'arsenic_gutzeit_limit',
      prompt: 'Given 1.0 mL of IP Standard Arsenic solution = 10 µg As, calculate the pharmacopoeial Arsenic Limit (ppm) tested when weighing Sample Mass m (g).',
      formulaDisplay: 'Pass Limit (ppm) = 10 µg / m (g)',
      variableDefinitions: '10 µg = mass of As in 1.0 mL IP standard (10 ppm As2O3), m = weighed sample mass (g)',
      targetLabel: 'Specified Arsenic Limit',
      targetUnit: 'ppm',
      tolerancePct: 1.5,
      hints: ['1 ppm = 1 µg/g.', 'Divide 10 µg by your sample mass m in grams.']
    },
    interpretationPrompts: [
      {
        id: 'interp_gutzeit',
        question: 'If a 2.0 g sample produces a darker yellow-brown HgCl2 stain than the 10 µg As standard, what is the conclusion?',
        options: [
          'Sample exceeds 5 ppm As limit — FAILS IP limit test',
          'Sample contains < 5 ppm As — PASSES IP limit test',
          'Standard failed to react',
          'Repeat with less zinc'
        ],
        correctIndex: 0,
        explanation: '10 µg / 2.0 g = 5 ppm limit. A darker stain means sample As > 5 ppm, so it fails.',
        progressiveHint: 'Divide 10 µg by 2.0 g to find the threshold ppm.'
      }
    ],
    referenceBenchmarks: [
      { label: 'IP Standard Arsenic Aliquot', value: '1.0 mL (10 µg As)', unit: 'at 40 min reaction', source: 'Indian Pharmacopoeia Limit Test for Arsenic' }
    ],
    illustrativeExampleRow: { sample_g: 5.0, pass_limit_ppm: 2.0, stain_pct_of_std: 70, outcome: 'PASS' },
    visualIds: ['builtin_gutzeit_apparatus'],
    asset3dIds: ['asset_3d_gutzeit_apparatus'],
    suitabilityNote: 'Flagship IP inorganic limit test with Gutzeit apparatus check, H2S error check, and ppm math.'
  },

  // =========================================================================
  // 6. PHARMACEUTICAL CHEMISTRY — Chloride Limit Test (BP111P 1a)
  // =========================================================================
  {
    id: 'sim_chloride_limit_ip',
    catalogEntryId: 'bp111p_1a',
    semesterId: 'sem_1',
    semesterLabel: 'Semester I',
    subjectCode: 'BP111P',
    subjectTitle: 'Pharmaceutical Inorganic and Analytical Chemistry (Practical)',
    title: 'Limit Test for Chloride (Nessler Cylinder Opalescence IP)',
    shortTitle: 'Chloride Limit Test (IP)',
    domain: 'pharmaceutical_chemistry',
    simulationTypeLabel: 'Opalescence Comparison & ppm Impurity Limit',
    difficulty: 'introductory',
    estimatedMinutes: 12,
    syllabusVerified: true,
    learningObjectives: [
      'Compare sample opalescence against IP standard (10 mL of 0.05845% w/v NaCl ≡ 250 µg Cl⁻) in matched Nessler cylinders.',
      'Explain why dilute HNO3 is added prior to AgNO3 precipitation.',
      'Calculate chloride impurity limit in ppm and determine Pass/Fail compliance.'
    ],
    supportedModes: ['guided', 'practice', 'assessment'],
    interactionCapabilities: ['Nessler Cylinder Comparator', 'Acidification Check', 'ppm Calculation'],
    scientificModel: {
      fidelityLevel: 'simplified_educational_simulation',
      fidelityLabel: 'Nephelometric AgCl Opalescence Ratio Model',
      principleSummary:
        'Chloride ions react with AgNO3 in dilute HNO3 medium to form colloidal AgCl opalescence; sample turbidity compared visually after 5 min standing against 250 µg Cl- standard.',
      variables: [
        { symbol: 'm', name: 'Sample Weight', unit: 'g', role: 'Sample taken in Test cylinder' },
        { symbol: 'Cl_ppm', name: 'Actual Sample Chloride', unit: 'ppm', role: 'Impurity concentration' }
      ],
      constants: [
        { symbol: 'Std_Cl', name: 'Standard Chloride Mass (10 mL IP Std)', value: '250', unit: 'µg Cl⁻' }
      ],
      governingEquations: [
        { name: 'Chloride Limit (ppm)', formula: 'Limit (ppm) = 250 µg / m (g)', conditions: 'Test opalescence ≤ Standard opalescence after 5 min protected from light' }
      ],
      assumptions: ['Equal cylinder internal diameter, uniform mixing, and dark standing for 5 min.'],
      constraints: ['Omitting HNO3 causes false turbidity from carbonates, phosphates, or oxalates precipitating Ag+.'],
      expectedBehavior: 'Test opalescence stays below 100% of Standard whenever sample Cl- ≤ (250 / m) ppm.',
      limitations: ['Uses linear turbidimetric ratio for sub-milligram colloidal AgCl suspensions.']
    },
    apparatusPool: [
      { id: 'nessler_pair', label: 'Two Matched 50 mL Nessler Cylinders (Test & Standard)', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Matched optical path length ensures fair top-down turbidity comparison.' },
      { id: 'glass_rod', label: 'Clean Glass Stirring Rods', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Ensures uniform dispersion of AgCl opalescence.' }
    ],
    reagentPool: [
      { id: 'dil_hno3', label: 'Dilute Nitric Acid (10 mL)', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'Dissolves interfering carbonate/phosphate silver salts and aids AgCl dispersion.' },
      { id: 'agno3_sol', label: '0.1 M Silver Nitrate (1 mL)', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'Precipitates Cl- as colloidal AgCl opalescence.' },
      { id: 'std_nacl', label: 'IP Standard NaCl (0.05845% w/v, 10 mL = 250 µg Cl⁻)', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'Provides the pharmacopoeial reference turbidity.' }
    ],
    parameters: [
      { id: 'sampleMassG', label: 'Sample Weight (m)', unit: 'g', kind: 'number', min: 0.5, max: 5.0, step: 0.5, defaultValue: 1.0, assessmentDefaultValue: 1.0, description: 'Mass of drug sample dissolved in Test cylinder.' },
      { id: 'sampleClPpm', label: 'Sample Chloride Content', unit: 'ppm', kind: 'number', min: 50, max: 500, step: 10, defaultValue: 180, assessmentDefaultValue: 310, description: 'Actual sample chloride content.' }
    ],
    steps: [
      {
        id: 'add_hno3',
        title: 'Acidify Both Cylinders with Dilute HNO3',
        instruction: 'Add 10 mL dilute nitric acid to both Test and Standard Nessler cylinders before adding AgNO3.',
        checkpointPrompt: 'Why is dilute HNO3 essential before adding AgNO3?',
        choices: [
          { id: 'prevent_other_salts', label: 'Prevents precipitation of interfering silver salts (e.g. Ag2CO3, Ag3PO4)', isCorrect: true, feedback: 'Correct! Only AgCl remains insoluble in dilute nitric acid.' },
          { id: 'speed_evap', label: 'To evaporate excess water', isCorrect: false, feedback: 'Incorrect: Both cylinders are diluted to the 50 mL mark.' }
        ],
        prerequisiteStepIds: [],
        progressiveHints: ['Consider what happens if carbonate or phosphate anions meet Ag+ in neutral water.'],
        errorFeedbackIfSkipped: 'Acidify before adding AgNO3.'
      }
    ],
    calculationSpec: {
      kind: 'chloride_limit_ppm',
      prompt: 'Given IP Standard (10 mL of 0.05845% w/v NaCl) supplies 250 µg Cl⁻, compute the Chloride Limit (ppm) when testing sample mass m (g).',
      formulaDisplay: 'Chloride Limit (ppm) = 250 µg / m (g)',
      variableDefinitions: '250 µg = Cl- mass in 10 mL IP standard, m = weighed sample mass (g)',
      targetLabel: 'Specified Chloride Limit',
      targetUnit: 'ppm',
      tolerancePct: 1.0,
      hints: ['Divide 250 µg by m (g).']
    },
    interpretationPrompts: [
      {
        id: 'interp_cl',
        question: 'If Test cylinder opalescence is LESS intense than Standard cylinder (250 µg Cl⁻ for 1.0 g sample), what does it mean?',
        options: ['Sample contains < 250 ppm Cl⁻ and PASSES IP limit test', 'Sample FAILS limit test', 'Sample contains 2500 ppm Cl⁻', 'Test is invalid'],
        correctIndex: 0,
        explanation: 'Lower turbidity than the reference standard means chloride impurity is below the permitted 250 ppm ceiling.',
        progressiveHint: 'Limit tests pass when Test turbidity ≤ Standard turbidity.'
      }
    ],
    referenceBenchmarks: [
      { label: 'IP Chloride Standard', value: '250 µg Cl⁻', unit: 'in 50 mL cylinder', source: 'Indian Pharmacopoeia' }
    ],
    illustrativeExampleRow: { sample_g: 1.0, limit_ppm: 250, test_turbidity_ratio: 0.72, verdict: 'PASS' },
    visualIds: ['builtin_chemistry_apparatus'],
    asset3dIds: [],
    suitabilityNote: 'Core Sem I limit test teaching opalescence comparison and ppm conversion.'
  },

  // =========================================================================
  // 7. PHARMACEUTICAL CHEMISTRY — Potash Alum Synthesis Yield (BP111P 2b)
  // =========================================================================
  {
    id: 'sim_potash_alum_prep',
    catalogEntryId: 'bp111p_2b',
    semesterId: 'sem_1',
    semesterLabel: 'Semester I',
    subjectCode: 'BP111P',
    subjectTitle: 'Pharmaceutical Inorganic and Analytical Chemistry (Practical)',
    title: 'Inorganic Preparation of Potash Alum (Stoichiometry & % Yield)',
    shortTitle: 'Potash Alum Synthesis',
    domain: 'pharmaceutical_chemistry',
    simulationTypeLabel: 'Limiting Reagent & Crystallization Yield',
    difficulty: 'introductory',
    estimatedMinutes: 14,
    syllabusVerified: true,
    learningObjectives: [
      'Identify the limiting reactant between K2SO4 (MW 174.26) and Al2(SO4)3·16H2O (MW 630.39).',
      'Control cooling crystallization temperature to maximize dodecahydrate KAl(SO4)2·12H2O recovery.',
      'Calculate theoretical yield and practical % yield.'
    ],
    supportedModes: ['guided', 'practice', 'assessment'],
    interactionCapabilities: ['Limiting Reagent Detection', 'Crystallization Yield Model', 'Stoichiometry Verifier'],
    scientificModel: {
      fidelityLevel: 'scientifically_based_calculation',
      fidelityLabel: 'Molar Stoichiometry & Solubility-Limited Crystallization',
      principleSummary:
        '1 mol K2SO4 + 1 mol Al2(SO4)3·16H2O yields 2 mol Potash Alum KAl(SO4)2·12H2O (MW 474.39 g/mol). Practical recovery depends on remaining dissolved mass in mother liquor at final chilling temperature.',
      variables: [
        { symbol: 'm_K', name: 'K2SO4 Mass', unit: 'g', role: 'Reactant 1' },
        { symbol: 'm_Al', name: 'Al2(SO4)3·16H2O Mass', unit: 'g', role: 'Reactant 2' },
        { symbol: 'T_chill', name: 'Crystallization Temp', unit: '°C', role: 'Sets mother-liquor solubility loss' }
      ],
      constants: [
        { symbol: 'MW_K', name: 'K2SO4 Molar Mass', value: '174.26', unit: 'g/mol' },
        { symbol: 'MW_Al', name: 'Al2(SO4)3·16H2O Molar Mass', value: '630.39', unit: 'g/mol' },
        { symbol: 'MW_Alum', name: 'KAl(SO4)2·12H2O Molar Mass', value: '474.39', unit: 'g/mol' }
      ],
      governingEquations: [
        { name: 'Theoretical Yield (g)', formula: 'Theoretical (g) = 2 × min(m_K/174.26, m_Al/630.39) × 474.39', conditions: '1:1:2 molar stoichiometry' }
      ],
      assumptions: ['Dilute H2SO4 suppresses aluminium salt hydrolysis during hot dissolution.'],
      constraints: ['Higher chilling temperatures (> 25 °C) retain more alum dissolved in aqueous mother liquor, lowering practical % yield.'],
      expectedBehavior: 'Ice-bath chilling (5–10 °C) yields ~78–86% pure octahedral crystals without premature drying dehydration.',
      limitations: ['Does not model multi-crop mother liquor evaporation recovery.']
    },
    apparatusPool: [
      { id: 'porcelain_dish', label: 'Porcelain Evaporating Dish & Glass Rod', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Ideal for concentrating hot equimolar sulphate solution prior to cooling.' },
      { id: 'buchner_funnel', label: 'Buchner Funnel & Suction Flask', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Filters and washes octahedral crystals cleanly with ice-cold 50% alcohol.' }
    ],
    reagentPool: [
      { id: 'k2so4_salt', label: 'Potassium Sulphate (K2SO4)', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'Provides K+ and half the sulphate stoichiometry.' },
      { id: 'al2so4_salt', label: 'Aluminium Sulphate Hydrate', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'Provides Al3+ for double-salt lattice formation.' },
      { id: 'dil_h2so4_alum', label: 'Dilute Sulphuric Acid (1–2 mL)', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'Prevents hydrolysis of Al2(SO4)3 into basic aluminium precipitate.' }
    ],
    parameters: [
      { id: 'massK2SO4G', label: 'K2SO4 Mass', unit: 'g', kind: 'number', min: 2.0, max: 10.0, step: 0.5, defaultValue: 5.0, assessmentDefaultValue: 4.5, description: 'Weighed potassium sulphate.' },
      { id: 'massAl2SO4G', label: 'Al2(SO4)3·16H2O Mass', unit: 'g', kind: 'number', min: 8.0, max: 35.0, step: 1.0, defaultValue: 20.0, assessmentDefaultValue: 18.0, description: 'Weighed hydrated aluminium sulphate.' },
      { id: 'chillTempC', label: 'Crystallization Bath Temp', unit: '°C', kind: 'number', min: 4, max: 35, step: 1, defaultValue: 10, assessmentDefaultValue: 8, description: 'Final cooling temperature before filtration.' }
    ],
    steps: [
      {
        id: 'prevent_hydrolysis',
        title: 'Dissolve Al2(SO4)3 in Acidified Water',
        instruction: 'Add 1 mL dilute H2SO4 while dissolving Al2(SO4)3 before mixing with K2SO4.',
        checkpointPrompt: 'Why is dilute H2SO4 added to aluminium sulphate solution?',
        choices: [
          { id: 'suppress_hydrolysis', label: 'Suppresses hydrolysis of Al3+ to insoluble Al(OH)3', isCorrect: true, feedback: 'Correct! Keeps solution clear for clean double-salt crystallization.' },
          { id: 'dehydrate_crystals', label: 'Removes all 12 waters of crystallization', isCorrect: false, feedback: 'Incorrect: Potash alum requires 12H2O in its octahedral crystal lattice.' }
        ],
        prerequisiteStepIds: [],
        progressiveHints: ['Al3+ acts as a weak Lewis acid in water and hydrolyzes easily upon heating.'],
        errorFeedbackIfSkipped: 'Acidify aluminium sulphate dissolution first.'
      }
    ],
    calculationSpec: {
      kind: 'potash_alum_yield',
      prompt: 'Calculate the Percentage Practical Yield (%) = (Actual Dry Yield / Theoretical Yield) × 100 from your simulated run.',
      formulaDisplay: '% Yield = (Actual Yield / Theoretical Yield) × 100',
      variableDefinitions: 'Theoretical = 2 × min(n_K2SO4, n_Al2SO4) × 474.39 g/mol',
      targetLabel: 'Percentage Practical Yield',
      targetUnit: '%',
      tolerancePct: 2.0,
      hints: ['Find moles of K2SO4 (m / 174.26) and moles of Al2(SO4)3·16H2O (m / 630.39).', 'Use the smaller molar quantity (limiting reagent) × 2 × 474.39 g/mol for Theoretical Yield.']
    },
    interpretationPrompts: [
      {
        id: 'interp_alum',
        question: 'Why are Potash Alum crystals dried between filter paper folds at room temperature rather than in a 120 °C hot-air oven?',
        options: [
          'High heat melts alum in its water of crystallization (92 °C) and causes efflorescence/dehydration',
          'Filter paper adds potassium',
          'Room air oxidizes sulphate',
          'Oven converts alum into soda ash'
        ],
        correctIndex: 0,
        explanation: 'KAl(SO4)2·12H2O melts around 92.5 °C and loses hydration water, lowering purity and distorting crystal mass.',
        progressiveHint: 'Remember potash alum contains 12 molecules of hydration water.'
      }
    ],
    referenceBenchmarks: [
      { label: 'Potash Alum Melting Point', value: '92.5', unit: '°C (loses 12 H2O)', source: 'Beckett & Stenlake / Merck Index' }
    ],
    illustrativeExampleRow: { K2SO4_g: 5.0, Al2SO4_g: 20.0, theoretical_g: 27.22, actual_g: 22.8, yield_pct: 83.8 },
    visualIds: ['builtin_chemistry_apparatus'],
    asset3dIds: ['asset_3d_beaker'],
    suitabilityNote: 'Combines limiting-reagent stoichiometry with temperature-dependent crystallization recovery.'
  },

  // =========================================================================
  // 8. PHARMACEUTICAL CHEMISTRY — Organic Qualitative Group Analysis (Sem II)
  // =========================================================================
  {
    id: 'sim_organic_qualitative',
    catalogEntryId: 'sem2_poc1_slot',
    semesterId: 'sem_2',
    semesterLabel: 'Semester II',
    subjectCode: 'SEM2_POC1P',
    subjectTitle: 'Pharmaceutical Organic Chemistry I (Practical)',
    title: 'Qualitative Organic Functional Group Identification Workflow',
    shortTitle: 'Organic Functional Groups',
    domain: 'pharmaceutical_chemistry',
    simulationTypeLabel: 'Sequential Chemical Test & Diagnostic Logic',
    difficulty: 'intermediate',
    estimatedMinutes: 14,
    syllabusVerified: false,
    learningObjectives: [
      'Execute systematic Lassaigne sodium-fusion element screening (N, S, halogens) and solubility classification.',
      'Differentiate carboxylic acids, phenols, aldehydes, and primary aromatic amines using confirmatory tests.',
      'Diagnose unknown organic compounds logically without skipping prerequisite element checks.'
    ],
    supportedModes: ['guided', 'practice', 'assessment'],
    interactionCapabilities: ['Test Tube Diagnostic Matrix', 'Sequential Step Order Enforcement', 'Unknown Sample Decoder'],
    scientificModel: {
      fidelityLevel: 'procedural_guided_simulation',
      fidelityLabel: 'Deterministic Organic Reagent Reaction Rules',
      principleSummary:
        'Organic qualitative identification pairs Lassaigne element detection (CN⁻, S²⁻, X⁻) with acid-base solubility and functional-group-specific colorimetric/effervescence tests.',
      variables: [
        { symbol: 'Sample', name: 'Unknown Organic Compound', unit: '', role: 'Selected analyte profile' },
        { symbol: 'Test', name: 'Selected Reagent Panel', unit: '', role: 'Diagnostic chemical reaction' }
      ],
      constants: [],
      governingEquations: [
        { name: 'Carboxylic Acid vs Phenol Screen', formula: 'R-COOH + NaHCO3 → R-COONa + H2O + CO2↑ (effervescence)', conditions: 'Phenols (pKa ~10) do not liberate CO2 from weak NaHCO3 (pKa1 6.35)' }
      ],
      assumptions: ['Pure single-component organic solid/liquid sample; absence of interfering mixtures.'],
      constraints: ['Azo-dye diazotization requires cold 0–5 °C conditions; room-temp diazonium salts hydrolyze immediately.'],
      expectedBehavior: 'Benzoic acid effervesces with NaHCO3; Phenol gives violet FeCl3; Benzaldehyde gives silver mirror; Aniline gives scarlet azo dye.',
      limitations: ['Framework simulation mapped to unimported Semester II POC I slot.']
    },
    apparatusPool: [
      { id: 'ignition_tube', label: 'Sodium Fusion Ignition Tube + Mortar', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Required to prepare Lassaigne filtrate for N/S/X testing.' },
      { id: 'test_tubes_rack', label: 'Borosilicate Test Tubes & Ice Bath', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Needed for 0–5 °C diazotization and spot tests.' }
    ],
    reagentPool: [
      { id: 'nahco3_sol', label: 'Saturated NaHCO3 + Neutral FeCl3', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'Separates strong carboxylic acids from weakly acidic phenols.' },
      { id: 'nano2_hcl', label: 'NaNO2 / dil. HCl + β-Naphthol in NaOH', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'Confirmatory azo-dye test for primary aromatic amines.' },
      { id: 'tollens_reagent', label: 'Tollens Reagent (Ammoniacal AgNO3)', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'Distinguishes aldehydes from ketones.' }
    ],
    parameters: [
      {
        id: 'unknownSample',
        label: 'Unknown Organic Sample Code',
        unit: '',
        kind: 'select',
        defaultValue: 'sample_benzoic_acid',
        assessmentDefaultValue: 'sample_aniline',
        options: [
          { value: 'sample_benzoic_acid', label: 'Unknown A (C,H,O · White Crystalline)' },
          { value: 'sample_phenol', label: 'Unknown B (C,H,O · Characteristic Odor)' },
          { value: 'sample_benzaldehyde', label: 'Unknown C (C,H,O · Almond Liquid)' },
          { value: 'sample_aniline', label: 'Unknown D (C,H,N · Oily Liquid)' }
        ],
        description: 'Select unknown analyte to test.'
      },
      {
        id: 'diazotizeTempC',
        label: 'Azo-Dye Test Temperature',
        unit: '°C',
        kind: 'number',
        min: 0,
        max: 35,
        step: 5,
        defaultValue: 5,
        assessmentDefaultValue: 5,
        description: 'Diazonium ion stability requires 0–5 °C.'
      }
    ],
    steps: [
      {
        id: 'lassaigne_check',
        title: 'Lassaigne Element Detection',
        instruction: 'Fuse sample with clean sodium metal, plunge into distilled water, boil, filter, and test for N, S, Halogens.',
        checkpointPrompt: 'If Prussian blue precipitate forms with FeSO4/FeCl3/HCl, which extra element is confirmed?',
        choices: [
          { id: 'nitrogen', label: 'Nitrogen (via ferrocyanide complex)', isCorrect: true, feedback: 'Correct! Na + C + N -> NaCN -> Fe4[Fe(CN)6]3 (Prussian blue).' },
          { id: 'chlorine', label: 'Chlorine', isCorrect: false, feedback: 'Incorrect: Chlorine gives white AgCl with AgNO3 after boiling off HCN/H2S.' }
        ],
        prerequisiteStepIds: [],
        progressiveHints: ['Ferri-ferrocyanide complex requires cyanide CN- formed from Carbon + Nitrogen.'],
        errorFeedbackIfSkipped: 'Identify extra elements (N/S/X) before functional group differentiation.'
      }
    ],
    calculationSpec: {
      kind: 'organic_functional_test',
      prompt: 'Enter the numeric pKa class code matching your identified functional group: 1 = Carboxylic Acid (~4.2), 2 = Phenol (~10.0), 3 = Aldehyde (Neutral), 4 = Aromatic Amine (Weak Base).',
      formulaDisplay: 'Diagnostic Code = Classification Index (1–4)',
      variableDefinitions: '1: COOH (NaHCO3 +), 2: Ar-OH (FeCl3 violet), 3: R-CHO (Tollens +), 4: Ar-NH2 (Prussian Blue + Azo Dye)',
      targetLabel: 'Functional Group Class Code',
      targetUnit: 'code',
      tolerancePct: 0.1,
      hints: ['Inspect positive test reactions in the Perform/Observe matrix.', 'Benzoic acid = 1, Phenol = 2, Benzaldehyde = 3, Aniline = 4.']
    },
    interpretationPrompts: [
      {
        id: 'interp_poc',
        question: 'Why does phenol dissolve in 10% NaOH yet fail to effervesce in saturated NaHCO3?',
        options: [
          'Phenol (pKa ~10) is weaker than carbonic acid (pKa1 6.35) so it cannot displace CO2 from bicarbonate',
          'Phenol is completely insoluble in water',
          'NaHCO3 oxidizes phenol immediately',
          'NaOH forms an ester with phenol'
        ],
        correctIndex: 0,
        explanation: 'Only acids stronger than H2CO3 (like R-COOH, pKa ~4–5) protonate HCO3- to liberate CO2 gas.',
        progressiveHint: 'Compare pKa of phenol (~10) vs carbonic acid (~6.35).'
      }
    ],
    referenceBenchmarks: [
      { label: 'Azo-Dye Coupling Window', value: '0 – 5', unit: '°C (Ice Bath)', source: 'Vogel Practical Organic Chemistry' }
    ],
    illustrativeExampleRow: { sample: 'Unknown A', Prussian_Blue: 'Negative', NaHCO3: 'Effervescence (+)', group: 'Carboxylic Acid (1)' },
    visualIds: ['builtin_chemistry_apparatus'],
    asset3dIds: [],
    suitabilityNote: 'Systematic organic unknown diagnostic tree enforcing element-before-group logic.'
  },

  // =========================================================================
  // 9. PHARMACEUTICS — Alligation & Alcohol Dilution (BP107P Exp 1)
  // =========================================================================
  {
    id: 'sim_alligation_dilution',
    catalogEntryId: 'bp107p_exp1_calculations',
    semesterId: 'sem_1',
    semesterLabel: 'Semester I',
    subjectCode: 'BP107P',
    subjectTitle: 'General Pharmacy (Practical)',
    title: 'Alligation Alternate & Spirit Dilution Compounding Lab',
    shortTitle: 'Alligation & Spirit Dilution',
    domain: 'pharmaceutics',
    simulationTypeLabel: 'Compounding Proportion & Volume Calculator',
    difficulty: 'introductory',
    estimatedMinutes: 12,
    syllabusVerified: true,
    learningObjectives: [
      'Apply Alligation Alternate proportions to mix two stock strengths into a target intermediate strength.',
      'Detect impossible mixing bounds when Target % lies outside [Low %, High %].',
      'Calculate exact High-strength and Low-strength volumes for a prescribed compounding batch.'
    ],
    supportedModes: ['guided', 'practice', 'assessment'],
    interactionCapabilities: ['Alligation Matrix Solver', 'Out-of-Bounds Safeguard', 'Volume Proportion Verifier'],
    scientificModel: {
      fidelityLevel: 'scientifically_based_calculation',
      fidelityLabel: 'Exact Linear Conservation of Solute Mass/Volume',
      principleSummary:
        'Parts High = |Target − Low| and Parts Low = |High − Target|, ensuring C_high·V_high + C_low·V_low = C_target·V_total.',
      variables: [
        { symbol: 'H', name: 'High Stock Strength', unit: '%', role: 'Stronger stock' },
        { symbol: 'L', name: 'Low Stock / Diluent Strength', unit: '%', role: 'Weaker stock' },
        { symbol: 'T', name: 'Target Strength', unit: '%', role: 'Desired product strength' },
        { symbol: 'V_tot', name: 'Batch Volume', unit: 'mL', role: 'Final compounded volume' }
      ],
      constants: [],
      governingEquations: [
        { name: 'Alligation Alternate', formula: 'V_high = [(T − L) / (H − L)] × V_tot', conditions: 'L < T < H' }
      ],
      assumptions: ['Volumes assumed additive (ignores ~2–3% ethanol–water partial molar volume contraction; adjust q.s. after cooling in practice).'],
      constraints: ['Target concentration T must lie strictly between L and H.'],
      expectedBehavior: 'Raising Target % smoothly increases High-stock volume fraction linearly.',
      limitations: ['Does not compute non-ideal ethanol–water density contraction automatically; students should q.s. after thermal equilibration.']
    },
    apparatusPool: [
      { id: 'grad_cylinder', label: '100 mL & 500 mL Graduated Measuring Cylinders', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Measures High and Low spirit aliquots prior to mixing.' },
      { id: 'mixing_beaker', label: 'Borosilicate Beaker & Stirring Rod', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Allows thermal dissipation during exothermic alcohol–water mixing.' }
    ],
    reagentPool: [
      { id: 'alcohol_95', label: 'Strong Alcohol IP (95% v/v)', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'High-strength alcohol stock.' },
      { id: 'purified_water', label: 'Purified Water IP / Weak Spirit (0–20%)', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'Low-strength diluent.' }
    ],
    parameters: [
      { id: 'highPct', label: 'High Stock Strength (H)', unit: '%', kind: 'number', min: 40, max: 96, step: 1, defaultValue: 95, assessmentDefaultValue: 90, description: 'Stronger stock concentration.' },
      { id: 'lowPct', label: 'Low Stock Strength (L)', unit: '%', kind: 'number', min: 0, max: 35, step: 5, defaultValue: 0, assessmentDefaultValue: 10, description: 'Weaker stock or 0% water.' },
      { id: 'targetPct', label: 'Target Strength (T)', unit: '%', kind: 'number', min: 10, max: 85, step: 5, defaultValue: 70, assessmentDefaultValue: 60, description: 'Desired final strength.' },
      { id: 'totalVolMl', label: 'Total Batch Volume', unit: 'mL', kind: 'number', min: 50, max: 1000, step: 50, defaultValue: 500, assessmentDefaultValue: 400, description: 'Required final batch.' }
    ],
    steps: [
      {
        id: 'verify_bounds',
        title: 'Verify Concentration Bounds',
        instruction: 'Confirm Target % lies strictly between Low % and High %.',
        checkpointPrompt: 'When preparing 70% v/v alcohol from 95% alcohol and water, why should volumes be cooled before final q.s. adjustment?',
        choices: [
          { id: 'contraction', label: 'Alcohol–water mixing is exothermic and causes slight volume contraction', isCorrect: true, feedback: 'Correct! Hydrogen bonding contracts total volume by ~2–3%.' },
          { id: 'density_zero', label: 'Water evaporates instantly at 20 °C', isCorrect: false, feedback: 'Incorrect: Volume contraction via H-bonding is the classic dispensing pitfall.' }
        ],
        prerequisiteStepIds: [],
        progressiveHints: ['Recall physical chemistry of ethanol–water hydrogen bonding.'],
        errorFeedbackIfSkipped: 'Check bounds before calculating volumes.'
      }
    ],
    calculationSpec: {
      kind: 'alligation_dilution',
      prompt: 'Calculate the exact volume of HIGH-strength stock (V_high in mL) needed to compound the Total Batch Volume.',
      formulaDisplay: 'V_high = [(T − L) / (H − L)] × V_total',
      variableDefinitions: 'T = target %, L = low %, H = high %, V_total = final batch volume (mL)',
      targetLabel: 'Required High-Stock Volume (V_high)',
      targetUnit: 'mL',
      tolerancePct: 1.5,
      hints: ['Parts High = |T − L|.', 'Total Parts = |H − L|.', 'Multiply (Parts High / Total Parts) by Total Batch Volume.']
    },
    interpretationPrompts: [
      {
        id: 'interp_allig',
        question: 'Mixing 90% alcohol and 10% alcohol to prepare 400 mL of 60% alcohol yields Parts High : Parts Low equal to:',
        options: ['50 : 30 (5 : 3)', '30 : 50 (3 : 5)', '60 : 40', '90 : 10'],
        correctIndex: 0,
        explanation: 'Parts High = 60 − 10 = 50; Parts Low = 90 − 60 = 30. So 5/8 × 400 = 250 mL High + 150 mL Low.',
        progressiveHint: 'Subtract crosswise: |Target − Low| goes to High.'
      }
    ],
    referenceBenchmarks: [
      { label: '70% v/v Alcohol from 95% + Water (500 mL)', value: '368.4', unit: 'mL 95% Alcohol', source: 'Cooper & Gunn Dispensing Pharmacy' }
    ],
    illustrativeExampleRow: { H_pct: 95, L_pct: 0, T_pct: 70, Total_mL: 500, V_high_mL: 368.42, V_low_mL: 131.58 },
    visualIds: ['builtin_chemistry_apparatus'],
    asset3dIds: [],
    suitabilityNote: 'Core Sem I pharmaceutical compounding math verified via conservation equations.'
  },

  // =========================================================================
  // 10. PHARMACEUTICS — Simple Syrup IP 66.7% w/w (BP107P 3a)
  // =========================================================================
  {
    id: 'sim_simple_syrup_ip',
    catalogEntryId: 'bp107p_syp_simple',
    semesterId: 'sem_1',
    semesterLabel: 'Semester I',
    subjectCode: 'BP107P',
    subjectTitle: 'General Pharmacy (Practical)',
    title: 'Simple Syrup IP (66.7% w/w) Formulation & Specific Gravity QC',
    shortTitle: 'Simple Syrup IP QC',
    domain: 'pharmaceutics',
    simulationTypeLabel: 'Formulation Thermal Control & Brix/Density Verification',
    difficulty: 'introductory',
    estimatedMinutes: 12,
    syllabusVerified: true,
    learningObjectives: [
      'Formulate 66.7% w/w sucrose in purified water without exceeding 80 °C caramelization/inversion limits.',
      'Observe how sucrose % w/w governs specific gravity (~1.313 at 20 °C) and self-preservative osmotic stability.',
      'Distinguish microbial spoilage risk (< 60% w/w) from crystallization risk (> 68% w/w on cooling).'
    ],
    supportedModes: ['guided', 'practice', 'assessment'],
    interactionCapabilities: ['Sucrose Saturation Curve', 'Caramelization Temperature Alert', 'Specific Gravity Estimator'],
    scientificModel: {
      fidelityLevel: 'scientifically_based_calculation',
      fidelityLabel: 'Sucrose Aqueous Density Polynomial & Osmotic Stability Model',
      principleSummary:
        'IP Simple Syrup (66.7% w/w, 667 g sucrose made up to 1000 g with water) sits just below room-temp saturation (67% w/w), tying up free water so microbes cannot proliferate.',
      variables: [
        { symbol: 'm_suc', name: 'Sucrose Mass', unit: 'g', role: 'Active sweetener/vehicle' },
        { symbol: 'm_tot', name: 'Final Syrup Weight', unit: 'g', role: 'Total w/w batch mass' },
        { symbol: 'T_heat', name: 'Heating Temperature', unit: '°C', role: 'Dissolution vs inversion risk' }
      ],
      constants: [
        { symbol: 'SG_IP', name: 'IP Standard Specific Gravity (20 °C)', value: '1.313', unit: 'g/mL' }
      ],
      governingEquations: [
        { name: 'Weight/Weight % Concentration', formula: '% w/w = (m_sucrose / m_total) × 100', conditions: 'IP official specification: 66.7% w/w' }
      ],
      assumptions: ['No evaporation loss unaccounted for; make up final weight with boiled cooled water.'],
      constraints: ['Heating > 85 °C accelerates sucrose inversion to glucose + fructose and amber caramelization.'],
      expectedBehavior: 'Concentrations < 60% w/w allow fungal growth; 66.7% w/w achieves ~1.313 g/mL specific gravity safely.',
      limitations: ['Density curve calibrated across 0–75% w/w sucrose at 20 °C.']
    },
    apparatusPool: [
      { id: 'water_bath', label: 'Thermostatted Water Bath (≤ 75 °C)', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Gentle indirect heating dissolves sucrose without burning/caramelizing.' },
      { id: 'hydrometer', label: 'Specific Gravity Bottle / Hydrometer', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Verifies final syrup density (~1.313 g/mL) for IP compliance.' }
    ],
    reagentPool: [
      { id: 'sucrose_ip', label: 'Refined Sucrose IP', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'Primary vehicle solute.' },
      { id: 'purified_water_hot', label: 'Purified Water IP (Freshly Boiled & Cooled)', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'Eliminates dissolved microbial spores.' }
    ],
    parameters: [
      { id: 'sucroseG', label: 'Sucrose Weighed (m_suc)', unit: 'g', kind: 'number', min: 40, max: 75, step: 0.5, defaultValue: 66.7, assessmentDefaultValue: 60.0, description: 'Grams sucrose per batch.' },
      { id: 'finalMassG', label: 'Final Syrup Weight (m_tot)', unit: 'g', kind: 'number', min: 80, max: 120, step: 5, defaultValue: 100, assessmentDefaultValue: 100, description: 'Make up weight with purified water.' },
      { id: 'heatingTempC', label: 'Water Bath Temp', unit: '°C', kind: 'number', min: 40, max: 100, step: 5, defaultValue: 70, assessmentDefaultValue: 70, description: 'Dissolution heating temperature.' }
    ],
    steps: [
      {
        id: 'gentle_heating',
        title: 'Control Dissolution Temperature',
        instruction: 'Warm sucrose and water gently on water bath until dissolved, avoiding direct open-flame boiling.',
        checkpointPrompt: 'What happens if Simple Syrup is heated excessively above 90 °C on an open flame?',
        choices: [
          { id: 'inversion_caramel', label: 'Sucrose hydrolyzes (inverts) and caramelizes into brown levulinic products', isCorrect: true, feedback: 'Correct! Inverted syrup also ferments more readily and discolors preparations.' },
          { id: 'freezes', label: 'Sucrose turns insoluble permanently', isCorrect: false, feedback: 'Incorrect: High heat actually increases solubility temporarily while chemically degrading sucrose.' }
        ],
        prerequisiteStepIds: [],
        progressiveHints: ['Sucrose decomposes into invert sugar and brown caramel above ~85–90 °C.'],
        errorFeedbackIfSkipped: 'Check water bath temperature control first.'
      }
    ],
    calculationSpec: {
      kind: 'simple_syrup_qc',
      prompt: 'Calculate the exact % w/w Sucrose Concentration of your compounded syrup batch.',
      formulaDisplay: '% w/w = (m_sucrose / m_total) × 100',
      variableDefinitions: 'm_sucrose = grams sucrose added, m_total = final compounded batch weight (g)',
      targetLabel: 'Sucrose % w/w Concentration',
      targetUnit: '% w/w',
      tolerancePct: 1.0,
      hints: ['Divide grams of sucrose by total syrup mass (g) and multiply by 100.']
    },
    interpretationPrompts: [
      {
        id: 'interp_syrup',
        question: 'Why does Simple Syrup IP (66.7% w/w) NOT require added chemical preservatives unlike a 40% w/w syrup?',
        options: [
          'Nearly all free water is hydrogen-bonded to sucrose, exerting osmotic dehydration against microbes',
          'Sucrose lowers pH to 1.0',
          'Specific gravity > 1.3 kills spores mechanically',
          'Sucrose evaporates water rapidly'
        ],
        correctIndex: 0,
        explanation: 'At 66.7% w/w, water activity aw drops low enough to prevent bacterial/mold growth unless diluted by condensation.',
        progressiveHint: 'Think about water activity and osmotic pressure.'
      }
    ],
    referenceBenchmarks: [
      { label: 'Simple Syrup IP Standard', value: '66.7 % w/w', unit: 'SG = 1.313 g/mL', source: 'Indian Pharmacopoeia / Cooper & Gunn' }
    ],
    illustrativeExampleRow: { sucrose_g: 66.7, batch_g: 100, conc_ww: 66.7, specific_gravity: 1.313, status: 'Self-Preserving IP' },
    visualIds: ['builtin_chemistry_apparatus'],
    asset3dIds: ['asset_3d_beaker'],
    suitabilityNote: 'Teaches w/w compounding, specific gravity QC, and thermal inversion hazards.'
  },

  // =========================================================================
  // 11. PHARMACEUTICS — Suppository Displacement Value (BP107P 5b)
  // =========================================================================
  {
    id: 'sim_suppository_dv',
    catalogEntryId: 'bp107p_supp_cocoa_butter',
    semesterId: 'sem_1',
    semesterLabel: 'Semester I',
    subjectCode: 'BP107P',
    subjectTitle: 'General Pharmacy (Practical)',
    title: 'Cocoa Butter Suppository Mould Calibration & Displacement Value Lab',
    shortTitle: 'Suppository Displacement Value',
    domain: 'pharmaceutics',
    simulationTypeLabel: 'Mould Calibration & Base Mass Calculator',
    difficulty: 'intermediate',
    estimatedMinutes: 14,
    syllabusVerified: true,
    learningObjectives: [
      'Determine why medicament density differs from cocoa butter (Theobroma oil) and requires Displacement Value (DV) correction.',
      'Calculate exact total medicament and base weights including an overage factor for mould pouring loss.',
      'Prevent polymorphic α/γ instability of cocoa butter by keeping melt temperature ≤ 35 °C.'
    ],
    supportedModes: ['guided', 'practice', 'assessment'],
    interactionCapabilities: ['Displacement Value Formula Engine', 'Polymorphic Overheating Guard', 'Batch Base Mass Verifier'],
    scientificModel: {
      fidelityLevel: 'scientifically_based_calculation',
      fidelityLabel: 'Volume-Replacement Mass Conservation Model',
      principleSummary:
        'Displacement Value (DV) is the mass of drug (g) displacing 1 g of cocoa butter base. Total base required = (N × M_mould) − (Total_Drug / DV), multiplied by pouring excess factor.',
      variables: [
        { symbol: 'N', name: 'Number of Suppositories (incl. overage)', unit: 'units', role: 'Batch count' },
        { symbol: 'M', name: 'Calibrated Blank Mould Weight', unit: 'g', role: 'Pure base per cavity' },
        { symbol: 'd', name: 'Drug Dose per Suppository', unit: 'g', role: 'API per unit' },
        { symbol: 'DV', name: 'Displacement Value', unit: 'g_drug/g_base', role: 'Density ratio factor' }
      ],
      constants: [{ symbol: 'T_melt', name: 'Cocoa Butter Stable β-Form Melt', value: '34–35', unit: '°C' }],
      governingEquations: [
        { name: 'Base Weight Formula', formula: 'W_base = (N × M) − [(N × d) / DV]', conditions: 'Overfill allowance applied identically to N (e.g. calculate for 8 to pour 6)' }
      ],
      assumptions: ['Uniform suspension dispersion of drug in molten base at pour temperature.'],
      constraints: ['Heating cocoa butter > 36–38 °C destroys β crystal nuclei, causing slow solidification at ~15 °C (unstable α/γ polymorphs).'],
      expectedBehavior: 'Higher DV (denser drug like ZnO, DV=4.7) displaces less base per gram than bulky drugs.',
      limitations: ['Assumes single calibrated cavity weight M across lubricated metal mould.']
    },
    apparatusPool: [
      { id: 'supp_mould_6', label: '6-Cavity Brass Suppository Mould', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Must be calibrated with blank base before calculating drug batches.' },
      { id: 'china_dish', label: 'Porcelain Evaporating Dish on Low Water Bath', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Melts cocoa butter slowly to ~34 °C without overheating.' }
    ],
    reagentPool: [
      { id: 'cocoa_butter', label: 'Theobroma Oil (Cocoa Butter IP)', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'Oleaginous base.' },
      { id: 'soap_lubricant', label: 'Soft Soap–Glycerin–Alcohol Lubricant', category: 'reagent', isRequired: false, reasonIfWrongOrMissing: 'Optional/minimal for cocoa butter; mandatory for glycerogelatin.' }
    ],
    parameters: [
      { id: 'mouldCapacityG', label: 'Calibrated Mould Weight (M)', unit: 'g', kind: 'number', min: 1.0, max: 2.5, step: 0.5, defaultValue: 1.0, assessmentDefaultValue: 2.0, description: 'Blank base weight per cavity.' },
      { id: 'calcUnitsN', label: 'Units Calculated (incl. Excess, N)', unit: 'units', kind: 'number', min: 6, max: 14, step: 2, defaultValue: 8, assessmentDefaultValue: 8, description: 'e.g. Calculate for 8 to dispense 6.' },
      { id: 'drugPerUnitG', label: 'Drug Dose per Unit (d)', unit: 'g', kind: 'number', min: 0.1, max: 0.6, step: 0.05, defaultValue: 0.3, assessmentDefaultValue: 0.4, description: 'Active drug mass per suppository.' },
      { id: 'displacementVal', label: 'Displacement Value (DV)', unit: '', kind: 'number', min: 0.8, max: 5.0, step: 0.1, defaultValue: 1.5, assessmentDefaultValue: 2.0, description: 'Grams drug displacing 1 g cocoa butter.' },
      { id: 'meltTempC', label: 'Melting Dish Temperature', unit: '°C', kind: 'number', min: 32, max: 55, step: 1, defaultValue: 35, assessmentDefaultValue: 35, description: 'Keep ≤ 36 °C to preserve stable β-polymorph.' }
    ],
    steps: [
      {
        id: 'preserve_polymorph',
        title: 'Two-Thirds Melting Control',
        instruction: 'Melt two-thirds of grated cocoa butter at ≤ 35 °C, remove from heat, and stir in remaining one-third.',
        checkpointPrompt: 'Why is cocoa butter NEVER melted completely at 50 °C?',
        choices: [
          { id: 'beta_nuclei', label: 'Overheating destroys stable β crystal nuclei, delaying setting and lowering melting point', isCorrect: true, feedback: 'Correct! Keeping unmelted β seed crystals prevents soft α/γ polymorphs.' },
          { id: 'burns_zn', label: 'Cocoa butter boils at 50 °C', isCorrect: false, feedback: 'Incorrect: Polymorphic transition of triglycerides is the true pharmaceutics issue.' }
        ],
        prerequisiteStepIds: [],
        progressiveHints: ['Think about triglyceride polymorphism (α, γ, β′, β forms).'],
        errorFeedbackIfSkipped: 'Establish controlled melting protocol before pouring.'
      }
    ],
    calculationSpec: {
      kind: 'suppository_displacement',
      prompt: 'Calculate the required Cocoa Butter Base Mass (W_base in g) for N units using Displacement Value correction.',
      formulaDisplay: 'W_base = (N × M) − [(N × d) / DV]',
      variableDefinitions: 'N = units calculated (with overage), M = calibrated mould capacity (g), d = drug/unit (g), DV = displacement value',
      targetLabel: 'Required Cocoa Butter Base Weight',
      targetUnit: 'g',
      tolerancePct: 1.5,
      hints: ['Total theoretical base for N blank units = N × M.', 'Total drug = N × d; divide total drug by DV to get displaced base mass, then subtract!']
    },
    interpretationPrompts: [
      {
        id: 'interp_supp',
        question: 'For 8 units in a 2.0 g mould containing 0.4 g drug per unit (DV = 2.0), how much cocoa butter base is required?',
        options: ['14.4 g', '16.0 g', '12.8 g', '9.6 g'],
        correctIndex: 0,
        explanation: 'Total capacity = 8 × 2.0 = 16.0 g. Total drug = 8 × 0.4 = 3.2 g. Displaced base = 3.2 / 2.0 = 1.6 g. Base = 16.0 − 1.6 = 14.4 g.',
        progressiveHint: 'Compute (8 × 2.0) − (8 × 0.4 / 2.0).'
      }
    ],
    referenceBenchmarks: [
      { label: 'Zinc Oxide DV in Cocoa Butter', value: '4.7', unit: 'g drug / g base', source: 'Cooper & Gunn Dispensing Pharmacy' },
      { label: 'Stable β-Polymorph Melt Point', value: '34 – 35', unit: '°C', source: 'Aulton Pharmaceutics' }
    ],
    illustrativeExampleRow: { N: 8, M_g: 1.0, d_g: 0.3, DV: 1.5, Base_g: 6.4 },
    visualIds: ['builtin_chemistry_apparatus'],
    asset3dIds: [],
    suitabilityNote: 'Eliminates common displacement-value calculation errors and polymorphic melt mistakes.'
  },

  // =========================================================================
  // 12. PHARMACEUTICS — P3 Bridged Fick Diffusion (Sem III)
  // =========================================================================
  {
    id: 'sim_fick_diffusion_franz',
    catalogEntryId: 'sem3_fick_diffusion_sim',
    p3ExperimentId: 'exp_fick_diffusion_membrane',
    semesterId: 'sem_3',
    semesterLabel: 'Semester III',
    subjectCode: 'SEM3_PHYPHARM1P',
    subjectTitle: 'Physical Pharmaceutics I (Practical)',
    title: 'Franz Diffusion Cell & Fickian Membrane Permeation Simulator',
    shortTitle: 'Fickian Membrane Diffusion',
    domain: 'pharmaceutics',
    simulationTypeLabel: 'Crank–Fick Fourier Series Permeation Solver',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    syllabusVerified: false,
    learningObjectives: [
      'Quantify steady-state flux Jss = (D·Kp/h)·Cd across a planar membrane barrier.',
      'Observe how membrane thickness h scales lag time quadratically (t_lag = h²/6D).',
      'Extrapolate cumulative Q(t) steady-state asymptote to verify lag time.'
    ],
    supportedModes: ['guided', 'practice', 'assessment'],
    interactionCapabilities: ['Crank Series ODE/Analytical', 'Franz Cell Visualizer', 'Lag-Time Verifier'],
    scientificModel: {
      fidelityLevel: 'scientifically_based_calculation',
      fidelityLabel: 'Crank 8-Term Fourier Series Solution',
      principleSummary:
        'Solves Fick Second Law ∂C/∂t = D·∂²C/∂x² across thickness h with constant donor Cd and sink receptor.',
      variables: [
        { symbol: 'h', name: 'Membrane Thickness', unit: 'µm', role: 'Diffusion path length' },
        { symbol: 'D', name: 'Diffusivity', unit: '10⁻⁶ cm²/s', role: 'Molecular mobility' },
        { symbol: 'Kp', name: 'Partition Coefficient', unit: '', role: 'Membrane/donor affinity' }
      ],
      constants: [],
      governingEquations: [
        { name: 'Daynes–Barrer Time Lag', formula: 't_lag = h² / (6 · D)', conditions: 'Zero initial drug inside membrane' },
        { name: 'Steady-State Flux', formula: 'J_ss = (D · K_p / h) · C_donor', conditions: 'Sink receptor Cr ≪ Cd' }
      ],
      assumptions: ['Constant infinite donor concentration and sink receptor compartment.'],
      constraints: ['Thick membranes (> 350 µm) delay steady state beyond 45 min.'],
      expectedBehavior: 'Doubling membrane thickness quadruples lag time while halving steady-state flux.',
      limitations: ['Sem III official syllabus pending import; model uses synthetic homogeneous barrier assumption.']
    },
    apparatusPool: [
      { id: 'franz_cell', label: 'Vertical Franz Diffusion Cell (2.0 cm²)', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Holds membrane securely between donor and stirred receptor chambers.' },
      { id: 'mag_stirrer', label: 'PTFE Stir Bar & 32 °C Water Jacket', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Prevents stagnant receptor boundary layers.' }
    ],
    reagentPool: [
      { id: 'pbs_74', label: 'Degassed pH 7.4 Phosphate Buffer Receptor', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'Degassing avoids air bubbles trapping underneath membrane.' },
      { id: 'donor_gel', label: 'Drug Donor Solution / Gel', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'Provides constant chemical potential gradient.' }
    ],
    parameters: [
      { id: 'thicknessUm', label: 'Membrane Thickness (h)', unit: 'µm', kind: 'number', min: 50, max: 400, step: 25, defaultValue: 150, assessmentDefaultValue: 200, description: 'Barrier thickness.' },
      { id: 'diffusivityE6Cm2S', label: 'Diffusivity (D × 10⁻⁶)', unit: '×10⁻⁶ cm²/s', kind: 'number', min: 0.5, max: 6.0, step: 0.5, defaultValue: 2.0, assessmentDefaultValue: 2.0, description: 'Diffusion coefficient.' },
      { id: 'partitionKp', label: 'Partition Coefficient (Kp)', unit: '', kind: 'number', min: 0.2, max: 5.0, step: 0.2, defaultValue: 1.5, assessmentDefaultValue: 1.5, description: 'Membrane/vehicle Kp.' },
      { id: 'donorConcMgMl', label: 'Donor Concentration (Cd)', unit: 'mg/mL', kind: 'number', min: 2, max: 25, step: 1, defaultValue: 10, assessmentDefaultValue: 10, description: 'Applied donor strength.' }
    ],
    steps: [
      {
        id: 'degas_receptor',
        title: 'Degas Buffer & Purge Sub-Membrane Bubbles',
        instruction: 'Fill receptor with degassed pH 7.4 buffer and tilt cell to remove bubbles before clamping membrane.',
        checkpointPrompt: 'How does an air bubble trapped beneath the membrane affect measured flux Jss?',
        choices: [
          { id: 'reduces_area', label: 'Reduces effective diffusion area A, causing artificially low flux', isCorrect: true, feedback: 'Correct! Air blocks liquid–membrane contact.' },
          { id: 'increases_kp', label: 'Doubles partition coefficient Kp', isCorrect: false, feedback: 'Incorrect: Air acts as an impermeable barrier.' }
        ],
        prerequisiteStepIds: [],
        progressiveHints: ['Check how effective area A enters cumulative permeation Q(t).'],
        errorFeedbackIfSkipped: 'Verify bubble-free receptor mounting first.'
      }
    ],
    calculationSpec: {
      kind: 'p3_fick_flux_lag',
      prompt: 'Calculate the theoretical Time-Lag (t_lag in minutes) from membrane thickness h (µm → convert to cm: h × 10⁻⁴) and Diffusivity D (cm²/s).',
      formulaDisplay: 't_lag (min) = [h(cm)² / (6 × D(cm²/s))] / 60',
      variableDefinitions: 'h(cm) = thicknessUm × 1e-4, D(cm²/s) = diffusivityE6 × 1e-6',
      targetLabel: 'Diffusion Lag Time (t_lag)',
      targetUnit: 'min',
      tolerancePct: 2.5,
      hints: ['Convert µm to cm by multiplying by 0.0001 (1e-4).', 'Square h(cm), divide by 6×D, then divide seconds by 60 for minutes.']
    },
    interpretationPrompts: [
      {
        id: 'interp_fick',
        question: 'If membrane thickness h is doubled from 100 µm to 200 µm while keeping D, Kp, Cd unchanged, what happens to t_lag?',
        options: ['Increases 4-fold (quadratic h² scaling)', 'Doubles (2-fold)', 'Halves', 'Unchanged'],
        correctIndex: 0,
        explanation: 'Since t_lag = h²/(6D), doubling h multiplies t_lag by 2² = 4.',
        progressiveHint: 'Look at the exponent of h in t_lag = h² / (6D).'
      }
    ],
    referenceBenchmarks: [
      { label: 'Reference h=150 µm, D=2×10⁻⁶ cm²/s', value: '0.31', unit: 'min t_lag (synthetic polymer)', source: 'Martin Physical Pharmacy' }
    ],
    illustrativeExampleRow: { h_um: 150, D_e6: 2.0, flux_ug_cm2_hr: 720, t_lag_min: 0.31 },
    visualIds: ['builtin_aspirin_molecule'],
    asset3dIds: [],
    suitabilityNote: 'Direct bridge to P3 Crank-Fick series permeation model with lag-time verification.'
  },

  // =========================================================================
  // 13. PHARMACEUTICS — P3 Bridged USP II Dissolution (Sem IV)
  // =========================================================================
  {
    id: 'sim_usp2_dissolution',
    catalogEntryId: 'sem4_dissolution_sim',
    p3ExperimentId: 'exp_dissolution_noyes_whitney',
    semesterId: 'sem_4',
    semesterLabel: 'Semester IV',
    subjectCode: 'SEM4_PHYPHARM2P',
    subjectTitle: 'Physical Pharmaceutics II (Practical)',
    title: 'USP Type II Paddle Tablet Dissolution Kinetics (Noyes–Whitney RK4)',
    shortTitle: 'USP II Dissolution Kinetics',
    domain: 'pharmaceutics',
    simulationTypeLabel: 'RK4 Noyes–Whitney + Sink Compliance Solver',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    syllabusVerified: false,
    learningObjectives: [
      'Simulate Noyes–Whitney mass transfer coupled with Hixson–Crowell tablet surface decay.',
      'Differentiate true USP Sink Conditions (Cs·V ≥ 3·Dose) from saturation-limited non-sink profiles.',
      'Verify % drug dissolved at 45 min against USP Q = 80% immediate-release criteria.'
    ],
    supportedModes: ['guided', 'practice', 'assessment'],
    interactionCapabilities: ['RK4 Differential Integration', 'USP II Vessel Visualizer', 'Sink Ratio & Q45 Evaluator'],
    scientificModel: {
      fidelityLevel: 'scientifically_based_calculation',
      fidelityLabel: '4th-Order Runge–Kutta Noyes–Whitney Solver',
      principleSummary:
        'Dissolution rate dM/dt = (D·S(t)/h(RPM))·(Cs − C(t)) combines Levich boundary-layer thinning with shrinking-sphere Hixson-Crowell surface reduction.',
      variables: [
        { symbol: 'Cs', name: 'Saturation Solubility', unit: 'mg/mL', role: 'Upper concentration driving limit' },
        { symbol: 'RPM', name: 'Paddle Speed', unit: 'rpm', role: 'Controls hydrodynamic layer h' },
        { symbol: 'V', name: 'Medium Volume', unit: 'mL', role: 'Standard USP vessel 900 mL' }
      ],
      constants: [{ symbol: 'T_std', name: 'USP Physiological Bath', value: '37.0 ± 0.5', unit: '°C' }],
      governingEquations: [
        { name: 'Modified Noyes–Whitney', formula: 'dM/dt = (D·S(t)/h) · (Cs − M(t)/V)', conditions: 'After disintegration lag time' }
      ],
      assumptions: ['Uniform wetting after tablet disintegration lag; zero floating cone formation.'],
      constraints: ['When Dose / (Cs·V) > 0.333, dissolution slows markedly due to non-sink saturation.'],
      expectedBehavior: 'Higher RPM or higher Cs compresses t50 and increases Q45 above 80%.',
      limitations: ['Course code reconciled in P5.1 from BP102T toward Sem IV Physical Pharmaceutics II pending official syllabus import.']
    },
    apparatusPool: [
      { id: 'usp2_paddle', label: 'USP Type II Paddle Assembly (25 ± 2 mm clearance)', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Standard apparatus for immediate-release tablets.' },
      { id: 'syringe_filter', label: 'Sampling Cannula & 0.45 µm Membrane Filter', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Removes undissolved drug granules immediately at sampling timepoint.' }
    ],
    reagentPool: [
      { id: 'degassed_medium', label: 'Degassed 900 mL Dissolution Medium (37 °C)', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'Dissolved gases form bubbles on tablet surfaces, retarding release.' }
    ],
    parameters: [
      { id: 'doseMg', label: 'Tablet Dose (M0)', unit: 'mg', kind: 'number', min: 100, max: 1000, step: 50, defaultValue: 500, assessmentDefaultValue: 500, description: 'Tablet drug load.' },
      { id: 'solubilityMgMl', label: 'Saturation Solubility (Cs)', unit: 'mg/mL', kind: 'number', min: 0.2, max: 5.0, step: 0.2, defaultValue: 1.2, assessmentDefaultValue: 0.8, description: 'Medium solubility.' },
      { id: 'volumeMl', label: 'Medium Volume (V)', unit: 'mL', kind: 'number', min: 300, max: 1000, step: 100, defaultValue: 900, assessmentDefaultValue: 900, description: 'Vessel fill volume.' },
      { id: 'rpm', label: 'Paddle Speed', unit: 'RPM', kind: 'number', min: 25, max: 100, step: 5, defaultValue: 50, assessmentDefaultValue: 50, description: 'Agitation speed.' }
    ],
    steps: [
      {
        id: 'check_sink',
        title: 'Verify USP Sink Criteria',
        instruction: 'Check whether saturation capacity Cs × V is at least 3 × Tablet Dose.',
        checkpointPrompt: 'For a 500 mg tablet in 900 mL medium, what minimum solubility Cs satisfies USP Sink Condition (Cs·V ≥ 3·Dose)?',
        choices: [
          { id: 'sink_167', label: '≥ 1.67 mg/mL (1500 mg / 900 mL)', isCorrect: true, feedback: 'Correct! 3 × 500 mg = 1500 mg; 1500 / 900 mL = 1.67 mg/mL.' },
          { id: 'sink_055', label: '≥ 0.55 mg/mL', isCorrect: false, feedback: 'Incorrect: 0.55 mg/mL barely dissolves 500 mg (1× saturation, zero sink margin).' }
        ],
        prerequisiteStepIds: [],
        progressiveHints: ['Multiply Dose by 3, then divide by Medium Volume (mL).'],
        errorFeedbackIfSkipped: 'Evaluate sink capacity first.'
      }
    ],
    calculationSpec: {
      kind: 'p3_dissolution_q_time',
      prompt: 'Calculate the Maximum Theoretical Saturation Ratio C_max / Cs (%) if 100% of Dose dissolved in Volume V (C_max = Dose / V, Ratio = (C_max / Cs) × 100).',
      formulaDisplay: 'Max Saturation (%) = [(Dose / V) / Cs] × 100',
      variableDefinitions: 'Dose (mg), V = volume (mL), Cs = solubility (mg/mL). Sink requires ≤ 33.3%.',
      targetLabel: 'Theoretical Max Saturation Ratio',
      targetUnit: '%',
      tolerancePct: 2.0,
      hints: ['Divide Dose (mg) by Volume (mL) to get C_max in mg/mL.', 'Divide C_max by Cs and multiply by 100.']
    },
    interpretationPrompts: [
      {
        id: 'interp_diss',
        question: 'If Q45 drops to 68% under non-sink conditions (C/Cs > 50%), which practical modification best restores sink dissolution?',
        options: [
          'Increase medium volume or add surfactant (e.g. SLS) per USP <711> to boost Cs',
          'Lower water bath to 20 °C',
          'Turn off paddle agitation',
          'Remove sample filter'
        ],
        correctIndex: 0,
        explanation: 'Poorly water-soluble BCS II drugs require surfactants or larger volume to maintain Cs·V ≥ 3·Dose.',
        progressiveHint: 'Look at how Cs and V govern the sink criterion.'
      }
    ],
    referenceBenchmarks: [
      { label: 'USP Sink Condition Criterion', value: 'Cs × V ≥ 3 × Dose', unit: '(C/Cs ≤ 33.3%)', source: 'USP <711> Dissolution' }
    ],
    illustrativeExampleRow: { dose_mg: 500, Cs_mg_mL: 1.2, V_mL: 900, pct_45min: 88.4, sink_pct: 46.3 },
    visualIds: ['builtin_chemistry_apparatus'],
    asset3dIds: [],
    suitabilityNote: 'Direct bridge to P3 RK4 Noyes–Whitney dissolution engine.'
  },

  // =========================================================================
  // 14. PHARMACOGNOSY — Stomatal Number & Stomatal Index (BP110P Exp 8)
  // =========================================================================
  {
    id: 'sim_stomatal_index',
    catalogEntryId: 'bp110p_exp8',
    semesterId: 'sem_1',
    semesterLabel: 'Semester I',
    subjectCode: 'BP110P',
    subjectTitle: 'Introduction to Pharmacognosy (Practical)',
    title: 'Quantitative Leaf Microscopy: Stomatal Number & Stomatal Index Lab',
    shortTitle: 'Stomatal Index Microscopy',
    domain: 'pharmacognosy',
    simulationTypeLabel: '1 mm² Quadrat Calibration & Botanical Diagnostic Constant',
    difficulty: 'introductory',
    estimatedMinutes: 14,
    syllabusVerified: true,
    learningObjectives: [
      'Differentiate variable Stomatal Number (density per mm²) from diagnostic species-constant Stomatal Index (I).',
      'Count epidermal cells (E) and stomatal complexes (S) across calibrated 1 mm² leaf epidermis fields.',
      'Identify authentic Senna vs Datura vs Digitalis specimens using Stomatal Index ranges.'
    ],
    supportedModes: ['guided', 'practice', 'assessment'],
    interactionCapabilities: ['Microscopy Epidermal Grid Visualizer', 'Environmental Humidity Comparison', 'SI % Verifier'],
    scientificModel: {
      fidelityLevel: 'scientifically_based_calculation',
      fidelityLabel: 'Salisbury Quantitative Leaf Constant Model',
      principleSummary:
        'While Stomatal Number varies greatly with sunlight, leaf age, and humidity, Stomatal Index I = [S / (E + S)] × 100 remains remarkably constant for a botanical species.',
      variables: [
        { symbol: 'S', name: 'Stomata per 1 mm² Field', unit: 'count', role: 'Stomatal density' },
        { symbol: 'E', name: 'Epidermal Cells per 1 mm² Field', unit: 'count', role: 'Surrounding epidermal cells' }
      ],
      constants: [{ symbol: 'Area', name: 'Stage-Micrometer Calibrated Field', value: '1.00', unit: 'mm²' }],
      governingEquations: [
        { name: 'Stomatal Index (Salisbury)', formula: 'I = [S / (E + S)] × 100', conditions: 'Lower/upper epidermis cleared in chloral hydrate' }
      ],
      assumptions: ['Stage micrometer and camera lucida calibrated accurately to 1 mm × 1 mm square.'],
      constraints: ['Guard cells forming one stoma count as ONE stomatal unit S, never two separate cells.'],
      expectedBehavior: 'Sunny/dry habitat shrinks epidermal cells raising BOTH S and E proportionally so I stays constant.',
      limitations: ['Uses authentic literature Stomatal Index ranges for Senna, Datura, and Digitalis.']
    },
    apparatusPool: [
      { id: 'microscope_10x45x', label: 'Compound Microscope + Stage Micrometer + Camera Lucida', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Camera lucida projects calibrated 1 mm² field onto drawing sheet for accurate cell counting.' },
      { id: 'glass_slide_cov', label: 'Microscope Slide, Coverslip & Forceps', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Holds cleared epidermal peel flat.' }
    ],
    reagentPool: [
      { id: 'chloral_hydrate', label: 'Chloral Hydrate Solution (Clearing Agent)', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'Clears chlorophyll and mesophyll so epidermal walls & stomata stand out sharply.' },
      { id: 'safranin_stain', label: 'Dilute Glycerin / Phloroglucinol Mountant', category: 'reagent', isRequired: false, reasonIfWrongOrMissing: 'Glycerin prevents specimen drying during tracing.' }
    ],
    parameters: [
      {
        id: 'leafSpecies',
        label: 'Crude Leaf Specimen',
        unit: '',
        kind: 'select',
        defaultValue: 'cassia_senna',
        assessmentDefaultValue: 'datura_stramonium',
        options: [
          { value: 'cassia_senna', label: 'Cassia angustifolia (Indian Senna — Paracytic, SI ~17–20)' },
          { value: 'datura_stramonium', label: 'Datura stramonium (Thorn Apple — Anisocytic, SI ~20–25)' },
          { value: 'digitalis_purpurea', label: 'Digitalis purpurea (Foxglove — Anomocytic, SI ~1.8–4.0)' }
        ],
        description: 'Official pharmacognosy leaf monographs.'
      },
      {
        id: 'habitatCondition',
        label: 'Growth Environment',
        unit: '',
        kind: 'select',
        defaultValue: 'moderate',
        assessmentDefaultValue: 'sunny_dry',
        options: [
          { value: 'shade_moist', label: 'Moist Shade (Larger Epidermal Cells, Lower S & E)' },
          { value: 'moderate', label: 'Standard Field Cultivation' },
          { value: 'sunny_dry', label: 'Sunny Arid Exposure (Compact Cells, Higher S & E)' }
        ],
        description: 'Shows Stomatal Number changes while Stomatal Index stays invariant!'
      }
    ],
    steps: [
      {
        id: 'clear_epidermis',
        title: 'Clear Leaf Strip in Chloral Hydrate',
        instruction: 'Boil mid-lamina leaf strip gently in chloral hydrate on slide until translucent, mount in glycerin.',
        checkpointPrompt: 'Why is chloral hydrate used instead of plain water for quantitative leaf microscopy?',
        choices: [
          { id: 'clears_pigment', label: 'Dissolves chlorophyll/starch and clears underlying mesophyll for crisp epidermal outlines', isCorrect: true, feedback: 'Correct! Without clearing, overlapping spongy parenchyma obscures stomata.' },
          { id: 'multiplies_stomata', label: 'Increases stomatal count artificially', isCorrect: false, feedback: 'Incorrect: Optical clearing reveals existing structures clearly.' }
        ],
        prerequisiteStepIds: [],
        progressiveHints: ['Chloral hydrate is the standard pharmacognostic clearing reagent.'],
        errorFeedbackIfSkipped: 'Clear specimen optically before calibrating 1 mm² field.'
      }
    ],
    calculationSpec: {
      kind: 'stomatal_index',
      prompt: 'From your simulated 1 mm² epidermal field counts S (stomata) and E (epidermal cells), calculate Stomatal Index I (%).',
      formulaDisplay: 'I = [S / (E + S)] × 100',
      variableDefinitions: 'S = stomata per 1 mm², E = epidermal cells per 1 mm²',
      targetLabel: 'Stomatal Index (I)',
      targetUnit: '%',
      tolerancePct: 1.5,
      hints: ['Add S + E in the denominator!', 'Do NOT divide S by E alone — divide S by (E + S) then multiply by 100.']
    },
    interpretationPrompts: [
      {
        id: 'interp_si',
        question: 'Why is Stomatal Index preferred over Stomatal Number for detecting adulteration in Cassia senna?',
        options: [
          'Stomatal Index stays constant across sun/shade environments because epidermal and stomatal counts scale together',
          'Stomatal Number is always zero in dried leaves',
          'Stomatal Index ignores stomata',
          'Sunlight doubles Stomatal Index'
        ],
        correctIndex: 0,
        explanation: 'Salisbury proved S/(E+S)×100 is unaffected by leaf expansion/habitat, making it species-diagnostic.',
        progressiveHint: 'Compare how sunny vs shaded leaves affect Stomatal Number vs Stomatal Index.'
      }
    ],
    referenceBenchmarks: [
      { label: 'Cassia angustifolia (Indian Senna) Lower Surface', value: '17.0 – 20.0', unit: '% SI', source: 'Trease & Evans Pharmacognosy' },
      { label: 'Datura stramonium Lower Surface', value: '20.2 – 25.0', unit: '% SI', source: 'Trease & Evans Pharmacognosy' }
    ],
    illustrativeExampleRow: { species: 'Indian Senna', S_per_mm2: 38, E_per_mm2: 165, Stomatal_Index_pct: 18.72 },
    visualIds: ['builtin_compound_microscope'],
    asset3dIds: ['asset_3d_compound_microscope'],
    suitabilityNote: 'Demonstrates environmental invariance of Stomatal Index vs Stomatal Number across official species.'
  },

  // =========================================================================
  // 15. PHARMACOGNOSY — Crude Drug Ash Value QC (BP110P Exp 10)
  // =========================================================================
  {
    id: 'sim_ash_extractive_qc',
    catalogEntryId: 'bp110p_exp10',
    semesterId: 'sem_1',
    semesterLabel: 'Semester I',
    subjectCode: 'BP110P',
    subjectTitle: 'Introduction to Pharmacognosy (Practical)',
    title: 'Crude Drug Total Ash & Acid-Insoluble Ash QC Lab',
    shortTitle: 'Ash Value Pharmacognosy QC',
    domain: 'pharmacognosy',
    simulationTypeLabel: 'Gravimetric Ignition & Siliceous Adulteration Detector',
    difficulty: 'introductory',
    estimatedMinutes: 13,
    syllabusVerified: true,
    learningObjectives: [
      'Determine Total Ash (% w/w) by igniting crude drug to constant weight at ≤ 450 °C.',
      'Quantify Acid-Insoluble Ash (boiling ash in 2 M HCl) to detect earthy sand/silica adulteration.',
      'Avoid carbonate decomposition artifacts caused by over-ignition > 600 °C.'
    ],
    supportedModes: ['guided', 'practice', 'assessment'],
    interactionCapabilities: ['Crucible Gravimetry Simulator', 'Muffle Temp Guard', 'IP Monograph Pass/Fail'],
    scientificModel: {
      fidelityLevel: 'scientifically_based_calculation',
      fidelityLabel: 'Gravimetric Residue Mass Balance',
      principleSummary:
        'Total Ash removes organic matter leaving physiological salts (phosphates/carbonates/oxalates) + extraneous grit; dil. HCl dissolves physiological salts, leaving Acid-Insoluble Ash (silica/sand).',
      variables: [
        { symbol: 'W_drug', name: 'Air-Dried Drug Weight', unit: 'g', role: 'Initial powdered sample' },
        { symbol: 'W_ash', name: 'Total Ash Residue', unit: 'g', role: 'After 450 °C ignition' },
        { symbol: 'W_aia', name: 'Acid-Insoluble Ash', unit: 'g', role: 'Siliceous residue after HCl wash' }
      ],
      constants: [{ symbol: 'T_max', name: 'IP Maximum Ignition Temp', value: '450', unit: '°C' }],
      governingEquations: [
        { name: 'Total Ash % w/w', formula: 'Total Ash (%) = [(W_crucible+ash − W_empty) / W_drug] × 100', conditions: 'Ignited to constant weight ≤ 450 °C' }
      ],
      assumptions: ['Silica crucible ignited, cooled in desiccator, and tared to constant weight before test.'],
      constraints: ['Exceeding 550–600 °C volatilizes alkali chlorides and decomposes CaCO3 -> CaO + CO2↑, underestimating ash.'],
      expectedBehavior: 'Unwashed/sand-adulterated roots spike Acid-Insoluble Ash sharply above IP monograph limit.',
      limitations: ['Uses representative Zingiber / Senna / Rauwolfia IP ash thresholds.']
    },
    apparatusPool: [
      { id: 'silica_crucible', label: 'Tared Silica Crucible + Desiccator', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Withstands 450 °C muffle ignition and cools moisture-free in desiccator.' },
      { id: 'ashless_filter', label: 'Whatman No. 41/42 Ashless Filter Paper', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Collects acid-insoluble silica without adding cellulose filter ash.' }
    ],
    reagentPool: [
      { id: 'hcl_2m', label: 'Dilute Hydrochloric Acid (2 M HCl, 25 mL)', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'Dissolves soluble physiological salts so only sand/silica remains.' }
    ],
    parameters: [
      { id: 'drugSampleG', label: 'Powdered Drug Weight', unit: 'g', kind: 'number', min: 1.0, max: 5.0, step: 0.5, defaultValue: 2.0, assessmentDefaultValue: 2.5, description: 'Air-dried coarse drug mass.' },
      { id: 'sandContamPct', label: 'Earthy Sand/Silica Adulteration', unit: '%', kind: 'number', min: 0, max: 6.0, step: 0.5, defaultValue: 0.5, assessmentDefaultValue: 3.0, description: 'Simulated extraneous grit.' },
      { id: 'ignitionTempC', label: 'Muffle Furnace Temperature', unit: '°C', kind: 'number', min: 350, max: 700, step: 50, defaultValue: 450, assessmentDefaultValue: 450, description: 'IP limits ignition to ≤ 450 °C.' }
    ],
    steps: [
      {
        id: 'desiccator_cool',
        title: 'Cool Crucible in Desiccator',
        instruction: 'Transfer glowing silica crucible from muffle furnace into desiccator containing silica gel before weighing.',
        checkpointPrompt: 'Why must the ignited crucible be cooled inside a desiccator rather than on the open bench?',
        choices: [
          { id: 'prevent_moisture', label: 'Prevents hygroscopic ash from absorbing atmospheric moisture and prevents warm buoyancy errors', isCorrect: true, feedback: 'Correct! Dry cooling yields true constant ash mass.' },
          { id: 'oxidize_silica', label: 'Silica gel adds weight to ash', isCorrect: false, feedback: 'Incorrect: Desiccant keeps ambient air dry.' }
        ],
        prerequisiteStepIds: [],
        progressiveHints: ['Hygroscopic metal oxides/carbonates pull water vapor from room air as they cool.'],
        errorFeedbackIfSkipped: 'Follow proper ignition & cooling protocol.'
      }
    ],
    calculationSpec: {
      kind: 'ash_extractive_qc',
      prompt: 'Calculate Total Ash (% w/w) = (Net Ash Residue / Powdered Drug Weight) × 100.',
      formulaDisplay: 'Total Ash (% w/w) = (W_ash / W_drug) × 100',
      variableDefinitions: 'W_ash = post-ignition crucible mass − empty crucible tare (g)',
      targetLabel: 'Total Ash Value',
      targetUnit: '% w/w',
      tolerancePct: 1.5,
      hints: ['Subtract empty crucible tare from post-ignition mass first.', 'Divide net ash mass by drug weight and multiply by 100.']
    },
    interpretationPrompts: [
      {
        id: 'interp_ash',
        question: 'A ginger sample shows normal physiological Total Ash but Acid-Insoluble Ash = 4.2% (IP limit ≤ 1.7%). What does this indicate?',
        options: [
          'Adulteration with earthy matter, sand, or soil due to poor washing',
          'Unusually pure volatile oil content',
          'Excessive moisture',
          'Over-ignition loss'
        ],
        correctIndex: 0,
        explanation: 'Acid-insoluble ash specifically isolates siliceous sand/soil resistant to boiling 2 M HCl.',
        progressiveHint: 'Remember what dissolves in 2 M HCl vs what remains insoluble.'
      }
    ],
    referenceBenchmarks: [
      { label: 'Ginger Rhizome IP Ash Limits', value: 'Total ≤ 6.0% · AIA ≤ 1.7%', unit: '% w/w', source: 'Indian Pharmacopoeia' }
    ],
    illustrativeExampleRow: { drug_g: 2.0, tare_g: 18.42, post_g: 18.53, total_ash_pct: 5.5, aia_pct: 0.9 },
    visualIds: ['builtin_chemistry_apparatus'],
    asset3dIds: [],
    suitabilityNote: 'Teaches gravimetric pharmacognostic QC and sand/silica vs physiological ash discrimination.'
  },

  // =========================================================================
  // 16. PHARMACOLOGY — P3 Bridged One-Compartment PK (Sem VI)
  // =========================================================================
  {
    id: 'sim_one_compartment_pk',
    catalogEntryId: 'sem6_one_comp_pk_sim',
    p3ExperimentId: 'exp_one_compartment_pk',
    semesterId: 'sem_6',
    semesterLabel: 'Semester VI',
    subjectCode: 'SEM6_BIOPHARMPK',
    subjectTitle: 'Biopharmaceutics and Pharmacokinetics (Lab / Modeling)',
    title: 'One-Compartment IV Bolus & Oral Bateman Pharmacokinetics Lab',
    shortTitle: '1-Compartment PK Simulator',
    domain: 'pharmacology',
    simulationTypeLabel: 'Compartmental Plasma C(t) & Therapeutic Window Model',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    syllabusVerified: false,
    learningObjectives: [
      'Quantify elimination rate ke = CL / Vd, half-life t1/2 = 0.693 / ke, and AUC0-inf.',
      'Compare IV bolus vs oral first-order Bateman absorption and repeated dosing accumulation.',
      'Maintain steady-state plasma levels between MEC and MTC.'
    ],
    supportedModes: ['guided', 'practice', 'assessment'],
    interactionCapabilities: ['Bateman & Superposition PK', 'Compartmental Visualizer', 't1/2 & AUC Verifier'],
    scientificModel: {
      fidelityLevel: 'scientifically_based_calculation',
      fidelityLabel: 'Exact Analytical Bateman & Superposition Solution',
      principleSummary:
        'Applies linear one-compartment open kinetics C(t) = [F·D·ka / (Vd·(ka−ke))]·(e^(−ke·t) − e^(−ka·t)) with linear superposition for repeated qτ dosing.',
      variables: [
        { symbol: 'Dose', name: 'Administered Dose', unit: 'mg', role: 'Input mass' },
        { symbol: 'CL', name: 'Total Clearance', unit: 'L/h', role: 'Determines AUC and ke' },
        { symbol: 'Vd', name: 'Volume of Distribution', unit: 'L', role: 'Determines C0 and ke' }
      ],
      constants: [{ symbol: 'ln2', name: 'Natural Log of 2', value: '0.6931', unit: '' }],
      governingEquations: [
        { name: 'Elimination Half-Life', formula: 't₁/₂ = 0.693 / (CL / Vd)', conditions: 'First-order linear elimination' },
        { name: 'Total Exposure', formula: 'AUC₀→∞ = (F · Dose) / CL', conditions: 'Single dose' }
      ],
      assumptions: ['Instantaneous distribution equilibrium inside central compartment Vd; constant first-order CL.'],
      constraints: ['Repeated oral dosing with τ < t1/2 produces marked steady-state accumulation.'],
      expectedBehavior: 'Doubling CL halves both t1/2 and AUC0-inf proportionally.',
      limitations: ['Does not model Michaelis–Menten saturable elimination (e.g., phenytoin).']
    },
    apparatusPool: [
      { id: 'hplc_assay', label: 'Validated HPLC / LC-MS Bioanalytical Assay', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Quantifies serial plasma drug concentrations.' },
      { id: 'heparin_tubes', label: 'Heparinized Vacutainers & Centrifuge', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Separates plasma cleanly without clotting.' }
    ],
    reagentPool: [
      { id: 'plasma_std', label: 'Blank Human Plasma Calibration Standards', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'Normalizes bioanalytical matrix effect.' }
    ],
    parameters: [
      {
        id: 'route',
        label: 'Dosing Route',
        unit: '',
        kind: 'select',
        defaultValue: 'oral_single',
        assessmentDefaultValue: 'oral_single',
        options: [
          { value: 'iv_bolus', label: 'IV Bolus Single Dose' },
          { value: 'oral_single', label: 'Oral Single Dose' },
          { value: 'oral_repeated', label: 'Oral Repeated qτ Regimen' }
        ],
        description: 'Select route/regimen.'
      },
      { id: 'doseMg', label: 'Dose', unit: 'mg', kind: 'number', min: 100, max: 1000, step: 50, defaultValue: 500, assessmentDefaultValue: 600, description: 'Administered dose.' },
      { id: 'clLitersPerHr', label: 'Clearance (CL)', unit: 'L/h', kind: 'number', min: 1, max: 20, step: 0.5, defaultValue: 5.0, assessmentDefaultValue: 6.0, description: 'Systemic clearance.' },
      { id: 'vdLiters', label: 'Volume of Distribution (Vd)', unit: 'L', kind: 'number', min: 10, max: 100, step: 5, defaultValue: 35, assessmentDefaultValue: 40, description: 'Apparent Vd.' },
      { id: 'bioavailability', label: 'Bioavailability (F)', unit: '', kind: 'number', min: 0.2, max: 1.0, step: 0.05, defaultValue: 0.85, assessmentDefaultValue: 0.8, description: 'Oral fraction absorbed.' }
    ],
    steps: [
      {
        id: 'check_window',
        title: 'Assess MEC–MTC Therapeutic Window',
        instruction: 'Evaluate Cmax peak and trough concentrations against MEC (4 mg/L) and MTC (18 mg/L).',
        checkpointPrompt: 'Which two parameters uniquely determine single-dose systemic exposure AUC0→∞?',
        choices: [
          { id: 'f_dose_cl', label: 'Bioavailable Dose (F·Dose) and Total Clearance (CL)', isCorrect: true, feedback: 'Correct! AUC = F·Dose / CL; Vd alters peak and t1/2 without changing total AUC.' },
          { id: 'ka_vd', label: 'Absorption rate ka and Vd only', isCorrect: false, feedback: 'Incorrect: ka and Vd alter curve shape (Cmax, Tmax) but not total AUC.' }
        ],
        prerequisiteStepIds: [],
        progressiveHints: ['Inspect the equation AUC0->inf = (F × Dose) / CL.'],
        errorFeedbackIfSkipped: 'Review PK equations first.'
      }
    ],
    calculationSpec: {
      kind: 'p3_pk_auc_t12',
      prompt: 'Calculate the Elimination Half-Life (t1/2 in hours) from your Clearance (CL) and Volume of Distribution (Vd).',
      formulaDisplay: 't₁/₂ (h) = 0.6931 × Vd / CL',
      variableDefinitions: 'ke = CL / Vd (h⁻¹), t1/2 = ln(2) / ke',
      targetLabel: 'Elimination Half-Life (t1/2)',
      targetUnit: 'h',
      tolerancePct: 1.5,
      hints: ['First find ke = CL / Vd.', 'Divide 0.6931 by ke (or compute 0.6931 × Vd / CL).']
    },
    interpretationPrompts: [
      {
        id: 'interp_pk',
        question: 'In renal impairment, drug Clearance (CL) falls by 50% while Vd remains unchanged. How does t1/2 change?',
        options: ['Doubles (2× longer half-life)', 'Halves', 'Unchanged', 'Drops to zero'],
        correctIndex: 0,
        explanation: 'Since t1/2 = 0.693·Vd / CL, halving CL doubles elimination half-life, requiring dose or interval τ adjustment.',
        progressiveHint: 'Clearance is in the denominator of t1/2.'
      }
    ],
    referenceBenchmarks: [
      { label: 'CL=5 L/h, Vd=35 L', value: '4.85', unit: 'h t1/2', source: 'Rowland & Tozer Clinical PK' }
    ],
    illustrativeExampleRow: { Dose_mg: 500, F: 0.85, CL_L_h: 5.0, Vd_L: 35, t_half_h: 4.85, AUC: 85.0 },
    visualIds: [],
    asset3dIds: [],
    suitabilityNote: 'Direct bridge to P3 One-Compartment Bateman & superposition PK solver.'
  },

  // =========================================================================
  // 17. PHARMACOLOGY — Agonist–Antagonist Schild Log Dose-Response (BP101T PK/ADR Slot)
  // =========================================================================
  {
    id: 'sim_schild_pkpd_bioassay',
    catalogEntryId: 'bp101t_pandas_pk_adr',
    semesterId: 'sem_1',
    semesterLabel: 'Semester I',
    subjectCode: 'BP101T',
    subjectTitle: 'Computational Thinking and Fundamentals of Python (Embedded Lab)',
    title: 'Pharmacodynamics: Log Dose–Response & Competitive vs Non-Competitive Antagonism',
    shortTitle: 'Dose–Response & Antagonism',
    domain: 'pharmacology',
    simulationTypeLabel: 'Hill–Gaddum–Schild Receptor Pharmacology Model',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    syllabusVerified: true,
    learningObjectives: [
      'Generate sigmoidal log-concentration–response curves using the Hill–Langmuir receptor occupancy equation.',
      'Distinguish parallel rightward shift (surmountable competitive antagonism, unchanged Emax) from Emax depression (non-competitive).',
      'Calculate Dose Ratio (DR) and apparent antagonist affinity pA2 / KB.'
    ],
    supportedModes: ['guided', 'practice', 'assessment'],
    interactionCapabilities: ['Log-Concentration Sigmoid Plot', 'Competitive vs Non-Competitive Toggle', 'Schild Dose-Ratio Verifier'],
    scientificModel: {
      fidelityLevel: 'scientifically_based_calculation',
      fidelityLabel: 'Gaddum–Schild Competitive & Non-Competitive Receptor Occupancy',
      principleSummary:
        'Competitive antagonist [B] raises apparent EC50 by Dose Ratio DR = 1 + [B]/KB without altering Emax; non-competitive antagonist depresses Emax by 1 / (1 + [B]/KB).',
      variables: [
        { symbol: 'EC50', name: 'Agonist Baseline Potency', unit: 'µM', role: 'Half-maximal concentration without blocker' },
        { symbol: '[B]', name: 'Antagonist Concentration', unit: 'µM', role: 'Receptor blocker dose' },
        { symbol: 'KB', name: 'Antagonist Dissociation Constant', unit: 'µM', role: 'Affinity parameter' }
      ],
      constants: [{ symbol: 'Emax', name: 'Full Tissue Maximal Response', value: '100', unit: '%' }],
      governingEquations: [
        { name: 'Competitive Shift (Gaddum)', formula: 'EC50_app = EC50 · (1 + [B] / KB) = EC50 · DR', conditions: 'Surmountable reversible orthosteric competition' },
        { name: 'Non-Competitive Emax Depression', formula: 'E_max,app = E_max / (1 + [B] / KB)', conditions: 'Irreversible or allosteric block without spare receptors' }
      ],
      assumptions: ['Mass-action equilibrium binding without spare-receptor amplification reserve.'],
      constraints: ['High antagonist ratios ([B]/KB > 20) push competitive EC50 rightwards by > 21×.'],
      expectedBehavior: 'Competitive blockers preserve 100% Emax if agonist concentration is escalated; non-competitive blockers cap ceiling response.',
      limitations: ['Connected to BP101T PK/ADR Quantitative Data Lab slot until upper-sem Pharmacology II syllabus is imported.']
    },
    apparatusPool: [
      { id: 'organ_bath', label: 'Thermostatted Isolated Tissue Organ Bath (37 °C)', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Maintains isolated ileum/trachea responsiveness during cumulative agonist dosing.' },
      { id: 'transducer', label: 'Isometric Force Transducer & Data Logger', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Records tension % contraction cleanly.' }
    ],
    reagentPool: [
      { id: 'tyrode_sol', label: 'Aerated Tyrode Physiological Salt Solution', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'Supplies Ca2+/Mg2+/glucose for muscle contraction.' },
      { id: 'agonist_stock', label: 'Serial Agonist & Antagonist Stock Solutions', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'Generates cumulative log-dose increments.' }
    ],
    parameters: [
      {
        id: 'antagonismType',
        label: 'Antagonist Mechanism',
        unit: '',
        kind: 'select',
        defaultValue: 'competitive',
        assessmentDefaultValue: 'competitive',
        options: [
          { value: 'competitive', label: 'Reversible Competitive (Parallel Right Shift)' },
          { value: 'non_competitive', label: 'Non-Competitive (Depressed Emax)' }
        ],
        description: 'Compare receptor blockade mechanisms.'
      },
      { id: 'ec50BaselineUm', label: 'Baseline Agonist EC50', unit: 'µM', kind: 'number', min: 0.1, max: 10, step: 0.1, defaultValue: 1.0, assessmentDefaultValue: 1.0, description: 'EC50 without antagonist.' },
      { id: 'antagonistConcUm', label: 'Antagonist [B]', unit: 'µM', kind: 'number', min: 0, max: 20, step: 0.5, defaultValue: 3.0, assessmentDefaultValue: 4.0, description: 'Bath antagonist concentration.' },
      { id: 'kbUm', label: 'Antagonist KB', unit: 'µM', kind: 'number', min: 0.2, max: 5.0, step: 0.2, defaultValue: 1.0, assessmentDefaultValue: 1.0, description: 'Equilibrium dissociation constant.' }
    ],
    steps: [
      {
        id: 'equilibrate_tissue',
        title: 'Equilibrate Tissue & Baseline Curve',
        instruction: 'Record cumulative agonist control curve in Tyrode solution before equilibrating with antagonist [B].',
        checkpointPrompt: 'How do you recognize a PURE competitive antagonist on a log dose–response plot?',
        choices: [
          { id: 'parallel_emax', label: 'Parallel rightward shift (higher EC50) with unchanged Emax (100%)', isCorrect: true, feedback: 'Correct! Excess agonist outcompetes the reversible blocker.' },
          { id: 'lower_emax', label: 'Unchanged EC50 with depressed Emax', isCorrect: false, feedback: 'Incorrect: Depressed Emax with unchanged EC50 characterizes non-competitive antagonism (no spare receptors).' }
        ],
        prerequisiteStepIds: [],
        progressiveHints: ['Can higher agonist concentrations restore 100% response?'],
        errorFeedbackIfSkipped: 'Establish baseline EC50 before adding blocker.'
      }
    ],
    calculationSpec: {
      kind: 'schild_pk_bioassay',
      prompt: 'For Competitive Antagonism, calculate the Schild Dose Ratio DR = 1 + ([B] / KB) (the fold-increase in apparent EC50).',
      formulaDisplay: 'DR = 1 + ([B] / KB)',
      variableDefinitions: '[B] = antagonist concentration (µM), KB = dissociation constant (µM)',
      targetLabel: 'Competitive Dose Ratio (DR)',
      targetUnit: 'fold',
      tolerancePct: 1.5,
      hints: ['Divide [B] by KB, then add 1.']
    },
    interpretationPrompts: [
      {
        id: 'interp_schild',
        question: 'If [B] = 4 µM and KB = 1 µM for a competitive blocker (baseline EC50 = 1 µM), what agonist concentration now gives 50% maximal response?',
        options: ['5.0 µM (DR = 5)', '4.0 µM', '1.0 µM', '0.25 µM'],
        correctIndex: 0,
        explanation: 'DR = 1 + 4/1 = 5; Apparent EC50 = 1.0 × 5 = 5.0 µM.',
        progressiveHint: 'Remember to add 1 to [B]/KB.'
      }
    ],
    chartTemplate: {
      xAxisLabel: 'log10 [Agonist (µM)]',
      xAxisUnit: 'log10 µM',
      yAxisLabel: 'Pharmacological Response',
      yAxisUnit: '% Emax',
      xMax: 3,
      yDomain: [0, 105],
      series: [
        { id: 'control', label: 'Control Agonist', unit: '%', colorHex: '#059669' },
        { id: 'blocked', label: '+ Antagonist', unit: '%', colorHex: '#dc2626' }
      ]
    },
    referenceBenchmarks: [
      { label: 'Atropine vs Acetylcholine pA2', value: '~9.0 (KB ~1 nM)', unit: 'Guinea pig ileum', source: 'Katzung / Rang & Dale Pharmacology' }
    ],
    illustrativeExampleRow: { EC50_ctrl: 1.0, B_uM: 3.0, KB_uM: 1.0, DR: 4.0, EC50_app: 4.0 },
    visualIds: [],
    asset3dIds: [],
    suitabilityNote: 'Core receptor pharmacology bioassay demonstrating Schild shift vs Emax depression.'
  },

  // =========================================================================
  // 18. PHARMACEUTICS / COMPUTING — Arrhenius Shelf-Life t90 (BP101T Lab 5)
  // =========================================================================
  {
    id: 'sim_arrhenius_stability',
    catalogEntryId: 'bp101t_python_arrhenius',
    semesterId: 'sem_1',
    semesterLabel: 'Semester I',
    subjectCode: 'BP101T',
    subjectTitle: 'Computational Thinking and Fundamentals of Python (Embedded Lab)',
    title: 'Accelerated Stability & Arrhenius Shelf-Life (t90) Extrapolation Lab',
    shortTitle: 'Arrhenius Stability & t90',
    domain: 'quality_assurance',
    simulationTypeLabel: 'Chemical Degradation Kinetics & ICH Storage Prediction',
    difficulty: 'intermediate',
    estimatedMinutes: 14,
    syllabusVerified: true,
    learningObjectives: [
      'Extrapolate first-order degradation rate constant k from accelerated temperatures (40–70 °C) down to 25 °C.',
      'Calculate shelf-life t90 = 0.1054 / k(25 °C) at which 90% API potency remains.',
      'Plot log10(k) vs 1/T (K⁻¹) to interpret Activation Energy Ea.'
    ],
    supportedModes: ['guided', 'practice', 'assessment'],
    interactionCapabilities: ['Arrhenius Linear Regression Plot', 'Real-Time Potency Decay Curve', 't90 Shelf-Life Verifier'],
    scientificModel: {
      fidelityLevel: 'scientifically_based_calculation',
      fidelityLabel: 'Exact Arrhenius & First-Order Chemical Kinetics',
      principleSummary:
        'ln(k2/k1) = −(Ea/R)·(1/T2 − 1/T1); for first-order hydrolysis/oxidation, t90 = ln(1/0.9)/k = 0.10536/k.',
      variables: [
        { symbol: 'k1', name: 'Accelerated Rate Constant', unit: 'day⁻¹', role: 'Measured at T1 (°C)' },
        { symbol: 'Ea', name: 'Activation Energy', unit: 'kJ/mol', role: 'Thermal sensitivity slope' },
        { symbol: 'T2', name: 'Label Storage Temp', unit: '°C', role: 'Target shelf-life temp (25 °C)' }
      ],
      constants: [{ symbol: 'R', name: 'Universal Gas Constant', value: '8.314', unit: 'J/(mol·K)' }],
      governingEquations: [
        { name: 'Arrhenius Two-Point', formula: 'k(T2) = k1 · exp[(Ea·1000 / R) · (1/T1 − 1/T2)]', conditions: 'Temperatures converted to Kelvin (T = °C + 273.15); constant mechanism across T1–T2' },
        { name: 'First-Order Shelf Life', formula: 't90 = 0.10536 / k(T2)', conditions: '10% potency loss threshold' }
      ],
      assumptions: ['Single dominant degradation pathway (unchanged Ea between 25 °C and 60 °C).'],
      constraints: ['High temperatures causing phase melt or humidity change invalidate simple linear Arrhenius extrapolation.'],
      expectedBehavior: 'Higher Ea makes ambient stability drastically longer relative to 60 °C stress data.',
      limitations: ['Assumes first-order solution/suspension degradation without solid-state polymorphism shift.']
    },
    apparatusPool: [
      { id: 'stability_chamber', label: 'ICH Stability Chamber (40–60 °C ± 2 °C)', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Maintains isothermal accelerated stress temperature.' },
      { id: 'stability_hplc', label: 'Stability-Indicating HPLC System', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Separates intact API from degradants cleanly.' }
    ],
    reagentPool: [
      { id: 'api_solution', label: 'Buffered Drug Stability Vials', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'Controlled pH prevents secondary pH drift.' }
    ],
    parameters: [
      { id: 'k1PerDay', label: 'Stress Rate k₁ at T₁', unit: 'day⁻¹', kind: 'number', min: 0.001, max: 0.05, step: 0.001, defaultValue: 0.006, assessmentDefaultValue: 0.008, description: 'First-order rate measured at T₁.' },
      { id: 't1C', label: 'Accelerated Temp (T₁)', unit: '°C', kind: 'number', min: 40, max: 75, step: 5, defaultValue: 60, assessmentDefaultValue: 60, description: 'Stress chamber temperature.' },
      { id: 't2C', label: 'Storage Temp (T₂)', unit: '°C', kind: 'number', min: 5, max: 35, step: 5, defaultValue: 25, assessmentDefaultValue: 25, description: 'Target storage temperature.' },
      { id: 'eaKjMol', label: 'Activation Energy (Ea)', unit: 'kJ/mol', kind: 'number', min: 40, max: 110, step: 5, defaultValue: 70, assessmentDefaultValue: 65, description: 'Typical hydrolysis Ea ~50–90 kJ/mol.' }
    ],
    steps: [
      {
        id: 'kelvin_conversion',
        title: 'Convert Temperatures to Absolute Kelvin',
        instruction: 'Always convert Celsius to Kelvin (T_K = °C + 273.15) before evaluating 1/T terms.',
        checkpointPrompt: 'What mistake invalidates Arrhenius shelf-life extrapolation?',
        choices: [
          { id: 'use_celsius', label: 'Plugging °C directly into 1/T without adding 273.15', isCorrect: true, feedback: 'Correct! Thermodynamic energy ratios require absolute Kelvin temperatures.' },
          { id: 'use_days', label: 'Using days instead of seconds for k1', isCorrect: false, feedback: 'Incorrect: Units of k cancel in k2/k1, yielding k2 in the same time⁻¹ unit (day⁻¹).' }
        ],
        prerequisiteStepIds: [],
        progressiveHints: ['Check the units of R = 8.314 J/(mol·K).'],
        errorFeedbackIfSkipped: 'Verify Kelvin conversion first.'
      }
    ],
    calculationSpec: {
      kind: 'arrhenius_t90',
      prompt: 'Calculate the predicted Shelf-Life t90 (days) at Storage Temperature T₂ (°C) using first-order t90 = 0.10536 / k(T₂).',
      formulaDisplay: 't90 (days) = 0.10536 / k(T₂)',
      variableDefinitions: 'k(T₂) = k₁·exp[(Ea·1000/8.314)·(1/(T₁+273.15) − 1/(T₂+273.15))]',
      targetLabel: 'Predicted Shelf-Life (t90)',
      targetUnit: 'days',
      tolerancePct: 2.5,
      hints: ['Compute T₁(K) and T₂(K) first.', 'Multiply Ea by 1000 to convert kJ to J so units match R = 8.314 J/(mol·K).']
    },
    interpretationPrompts: [
      {
        id: 'interp_arrh',
        question: 'If predicted t90 at 25 °C is 320 days (< 1 year), which ICH stability strategy could extend shelf-life above 2 years?',
        options: [
          'Cold storage label (2–8 °C refrigerator), desiccant barrier, or pH stability optimization',
          'Store at 40 °C',
          'Halve sample weight',
          'Skip packaging seal'
        ],
        correctIndex: 0,
        explanation: 'Lowering storage T₂ from 25 °C to 5 °C slows Arrhenius degradation substantially.',
        progressiveHint: 'Observe how lowering T₂ affects exponential k(T₂).'
      }
    ],
    chartTemplate: {
      xAxisLabel: 'Storage Time',
      xAxisUnit: 'days',
      yAxisLabel: 'Remaining Drug Potency',
      yAxisUnit: '%',
      xMax: 730,
      yDomain: [60, 102],
      series: [{ id: 'potency', label: 'Potency at Storage T₂', unit: '%', colorHex: '#059669' }]
    },
    referenceBenchmarks: [
      { label: 'Typical Hydrolysis Ea Range', value: '50 – 90', unit: 'kJ/mol', source: 'Martin Physical Pharmacy' }
    ],
    illustrativeExampleRow: { k1: 0.006, T1_C: 60, T2_C: 25, Ea_kJ: 70, t90_days: 344.2 },
    visualIds: [],
    asset3dIds: [],
    suitabilityNote: 'Quantitative stability engineering aligned with BP101T Lab 5 & ICH Q1A.'
  },

  // =========================================================================
  // 19. HUMAN ANATOMY & PHYSIOLOGY — P3 Bridged Cardiac Hemodynamics (BP109P 14/15)
  // =========================================================================
  {
    id: 'sim_cardiac_hemodynamics',
    catalogEntryId: 'bp109p_exp14',
    p3ExperimentId: 'exp_cardiac_hemodynamics',
    semesterId: 'sem_1',
    semesterLabel: 'Semester I',
    subjectCode: 'BP109P',
    subjectTitle: 'Human Anatomy, Physiology and Pathophysiology I (Practical)',
    title: 'Cardiac Hemodynamics, Blood Pressure & Frank–Starling Windkessel Lab',
    shortTitle: 'Cardiac Output & Blood Pressure',
    domain: 'human_anatomy_physiology',
    simulationTypeLabel: 'Frank–Starling & Two-Element Windkessel Physiology',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    syllabusVerified: true,
    learningObjectives: [
      'Predict Cardiac Output (CO = HR × SV) and Mean Arterial Pressure (MAP ≈ DBP + PP/3).',
      'Observe how preload, contractility, and Total Peripheral Resistance (TPR) alter SBP/DBP waveforms.',
      'Differentiate physiological normotension, hypertension, and vasodilatory/hemorrhagic shock profiles.'
    ],
    supportedModes: ['guided', 'practice', 'assessment'],
    interactionCapabilities: ['Windkessel Arterial Waveform', 'Heart-Arteriolar Visualizer', 'CO & MAP Calculator'],
    scientificModel: {
      fidelityLevel: 'scientifically_based_calculation',
      fidelityLabel: 'Frank–Starling Stroke Volume + Windkessel Arterial Compliance',
      principleSummary:
        'Couples ventricular preload/inotropic contractility to Stroke Volume (SV), then integrates Windkessel compliance C and arteriolar resistance TPR to yield SBP, DBP, and MAP.',
      variables: [
        { symbol: 'HR', name: 'Heart Rate', unit: 'bpm', role: 'Chronotropic rate' },
        { symbol: 'SV', name: 'Stroke Volume', unit: 'mL/beat', role: 'Ejected per beat' },
        { symbol: 'TPR', name: 'Peripheral Resistance', unit: 'mmHg·min/L', role: 'Arteriolar tone' }
      ],
      constants: [],
      governingEquations: [
        { name: 'Cardiac Output', formula: 'CO (L/min) = (HR × SV) / 1000', conditions: 'Steady cycle' },
        { name: 'Mean Arterial Pressure', formula: 'MAP ≈ DBP + (SBP − DBP) / 3', conditions: 'Normal resting heart rate' }
      ],
      assumptions: ['Two-element lumped arterial compliance without baroreceptor autonomic reflex loop.'],
      constraints: ['MAP < 65 mmHg compromises vital organ perfusion; SBP ≥ 140 / DBP ≥ 90 indicates hypertension.'],
      expectedBehavior: 'Raising TPR disproportionately elevates diastolic pressure and MAP.',
      limitations: ['Does not simulate valvular regurgitation or beat-by-beat autonomic baroreflex compensation.']
    },
    apparatusPool: [
      { id: 'sphygmomanometer', label: 'Sphygmomanometer & Stethoscope', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Auscultates Korotkoff I (SBP) and V (DBP) sounds.' },
      { id: 'ecg_leads', label: '3-Lead / 12-Lead ECG Recorder', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Measures electrical R-R interval and heart rate.' }
    ],
    reagentPool: [
      { id: 'ecg_gel', label: 'Conductive Electrode Gel', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'Minimizes skin impedance during cardiac waveform recording.' }
    ],
    parameters: [
      { id: 'heartRateBpm', label: 'Heart Rate (HR)', unit: 'bpm', kind: 'number', min: 45, max: 160, step: 2, defaultValue: 72, assessmentDefaultValue: 84, description: 'SA node firing rate.' },
      { id: 'edvMl', label: 'End-Diastolic Preload (EDV)', unit: 'mL', kind: 'number', min: 80, max: 160, step: 5, defaultValue: 120, assessmentDefaultValue: 125, description: 'Venous filling volume.' },
      { id: 'contractility', label: 'Inotropic Contractility', unit: '', kind: 'number', min: 0.5, max: 1.8, step: 0.1, defaultValue: 1.0, assessmentDefaultValue: 1.0, description: 'Myocardial contractility index.' },
      { id: 'tprMmHgMinL', label: 'Peripheral Resistance (TPR)', unit: 'PRU', kind: 'number', min: 8, max: 30, step: 1, defaultValue: 17.5, assessmentDefaultValue: 22, description: 'Arteriolar tone.' }
    ],
    steps: [
      {
        id: 'rest_baseline',
        title: 'Establish Resting Cuff Calibration',
        instruction: 'Seat subject quietly for 5 minutes with cuff positioned at right-atrium heart level.',
        checkpointPrompt: 'Why must the sphygmomanometer cuff be aligned at heart level?',
        choices: [
          { id: 'hydrostatic', label: 'Avoids hydrostatic gravity pressure offset (~0.77 mmHg per cm height error)', isCorrect: true, feedback: 'Correct! A cuff held too low falsely elevates SBP/DBP.' },
          { id: 'ecg_sync', label: 'Required to depolarize AV node', isCorrect: false, feedback: 'Incorrect: It is purely a hydrostatic fluid-column physics requirement.' }
        ],
        prerequisiteStepIds: [],
        progressiveHints: ['Think of hydrostatic pressure ρ·g·h in a blood column.'],
        errorFeedbackIfSkipped: 'Verify baseline measurement posture first.'
      }
    ],
    calculationSpec: {
      kind: 'p3_cardiac_map_co',
      prompt: 'From your simulated Systolic (SBP) and Diastolic (DBP) Blood Pressure, compute Mean Arterial Pressure (MAP).',
      formulaDisplay: 'MAP = DBP + (SBP − DBP) / 3',
      variableDefinitions: 'SBP = systolic pressure (mmHg), DBP = diastolic pressure (mmHg), Pulse Pressure PP = SBP − DBP',
      targetLabel: 'Mean Arterial Pressure (MAP)',
      targetUnit: 'mmHg',
      tolerancePct: 2.0,
      hints: ['Subtract DBP from SBP to find Pulse Pressure (PP).', 'Divide PP by 3 and add back to DBP.']
    },
    interpretationPrompts: [
      {
        id: 'interp_cardio',
        question: 'Why does MAP lie closer to Diastolic BP than Systolic BP (DBP + 1/3 PP)?',
        options: [
          'At normal resting heart rate (~72 bpm), the heart spends ~2/3 of the cardiac cycle in diastole',
          'Systole lasts twice as long as diastole',
          'Diastolic pressure is always higher',
          'Veins generate systolic pressure'
        ],
        correctIndex: 0,
        explanation: 'Diastole occupies roughly 2/3 of each resting beat, weighting the time-averaged arterial pressure toward DBP.',
        progressiveHint: 'Compare duration of ventricular systole (~0.3 s) vs diastole (~0.53 s).'
      }
    ],
    referenceBenchmarks: [
      { label: 'Normal Resting Adult BP & CO', value: '120/80 mmHg · 5.0 L/min', unit: 'MAP ~93 mmHg', source: 'Guyton & Hall Medical Physiology' }
    ],
    illustrativeExampleRow: { HR_bpm: 72, CO_L_min: 5.04, SBP: 120, DBP: 80, MAP: 93.3 },
    visualIds: ['builtin_heart_conduction'],
    asset3dIds: ['asset_3d_heart_anatomy'],
    suitabilityNote: 'Direct bridge to P3 Frank–Starling & Windkessel clinical physiology engine.'
  },

  // =========================================================================
  // 20. HUMAN ANATOMY & PHYSIOLOGY — Hemocytometry Total RBC (BP109P Exp 9)
  // =========================================================================
  {
    id: 'sim_hemocytometry_rbc',
    catalogEntryId: 'bp109p_exp9',
    semesterId: 'sem_1',
    semesterLabel: 'Semester I',
    subjectCode: 'BP109P',
    subjectTitle: 'Human Anatomy, Physiology and Pathophysiology I (Practical)',
    title: 'Neubauer Hemocytometer Total RBC Enumeration Lab',
    shortTitle: 'Neubauer RBC Count',
    domain: 'human_anatomy_physiology',
    simulationTypeLabel: 'Counting Chamber Geometry & Dilution Correction',
    difficulty: 'intermediate',
    estimatedMinutes: 14,
    syllabusVerified: true,
    learningObjectives: [
      'Select the red-bead RBC pipette (1:200) and Hayem’s isotonic diluting fluid instead of WBC reagents.',
      'Calculate total RBC count/mm³ across 5 small squares (4 corners + 1 center = 0.2 mm² × 0.1 mm depth).',
      'Distinguish normal adult counts from anemia and polycythemia.'
    ],
    supportedModes: ['guided', 'practice', 'assessment'],
    interactionCapabilities: ['Neubauer 5-Square Grid Visualizer', 'Diluting Fluid Trap Check', 'RBC/mm³ Verifier'],
    scientificModel: {
      fidelityLevel: 'scientifically_based_calculation',
      fidelityLabel: 'Exact Neubauer Chamber Volume Factor (×10,000)',
      principleSummary:
        'Each of 5 counted RBC sub-squares is 0.2×0.2 mm = 0.04 mm² (total area = 0.2 mm²; depth = 0.1 mm → counted volume = 0.02 mm³). With 1:200 dilution, Total RBC/mm³ = N × 200 / 0.02 = N × 10,000.',
      variables: [
        { symbol: 'N', name: 'Total RBCs Counted in 5 Squares', unit: 'cells', role: 'Microscopic sum' },
        { symbol: 'DF', name: 'Pipette Dilution Factor', unit: '×', role: '0.5 to 101 mark = 200×' }
      ],
      constants: [
        { symbol: 'Area', name: '5 Central Sub-Squares Area', value: '0.20', unit: 'mm²' },
        { symbol: 'Depth', name: 'Coverslip Chamber Depth', value: '0.10', unit: 'mm' }
      ],
      governingEquations: [
        { name: 'Neubauer RBC Formula', formula: 'RBC / mm³ = (N × Dilution) / (Area × Depth) = N × 10,000', conditions: '5 central sub-squares counted with 1:200 Hayem dilution' }
      ],
      assumptions: ['Uniform cell distribution; L-rule boundary counting avoids double-counting edges.'],
      constraints: ['Using hypotonic Turk WBC fluid lyses all RBCs (count collapses to 0)!'],
      expectedBehavior: 'Normal count (~450–550 cells in 5 squares) yields 4.5–5.5 million RBCs/mm³.',
      limitations: ['Uses standardized chamber geometry rather than automated impedance aperture pulse counting.']
    },
    apparatusPool: [
      { id: 'neubauer_chamber', label: 'Improved Neubauer Counting Chamber & Coverslip', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Provides exact 0.1 mm chamber depth and ruled 0.04 mm² RBC grid.' },
      { id: 'rbc_pipette', label: 'RBC Thoma Pipette (Red Bead, 0.5–101 Marks)', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Gives 1:200 dilution factor required because blood contains ~5 million RBCs/µL.' },
      { id: 'wbc_pipette', label: 'WBC Thoma Pipette (White Bead, 0.5–11 Marks)', category: 'apparatus', isRequired: false, reasonIfWrongOrMissing: '1:20 dilution is 10× too concentrated to count crowded RBCs accurately!' }
    ],
    reagentPool: [
      { id: 'hayem_fluid', label: 'Hayem’s Isotonic RBC Diluting Fluid', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'Preserves RBC biconcave morphology without hemolysis and precipitates rouleaux.' },
      { id: 'turk_fluid', label: 'Turk’s Diluting Fluid (Glacial Acetic Acid)', category: 'reagent', isRequired: false, reasonIfWrongOrMissing: 'Acetic acid in Turk fluid LYSEs all red blood cells — only valid for WBC counting!' }
    ],
    parameters: [
      { id: 'cellsCounted5Sq', label: 'RBCs Counted in 5 Squares (N)', unit: 'cells', kind: 'number', min: 150, max: 800, step: 10, defaultValue: 480, assessmentDefaultValue: 340, description: 'Sum of 5 small central squares (L-rule).' },
      {
        id: 'diluentChoice',
        label: 'Diluting Fluid Selected',
        unit: '',
        kind: 'select',
        defaultValue: 'hayem',
        assessmentDefaultValue: 'hayem',
        options: [
          { value: 'hayem', label: 'Hayem’s Fluid (Isotonic — Preserves RBCs)' },
          { value: 'turk', label: 'Turk’s Fluid (Acetic Acid — Lyses RBCs!)' }
        ],
        description: 'Demonstrates consequence of wrong hematology reagent.'
      },
      { id: 'dilutionFactor', label: 'Pipette Dilution Factor', unit: '×', kind: 'number', min: 100, max: 200, step: 100, defaultValue: 200, assessmentDefaultValue: 200, description: 'Standard RBC = 200 (0.5 mark to 101).' }
    ],
    steps: [
      {
        id: 'discard_stem',
        title: 'Discard Bulb-Free Capillary Stem Drops',
        instruction: 'Mix pipette 3 minutes horizontally and discard the first 2–3 drops before charging the chamber.',
        checkpointPrompt: 'Why must the first 2–3 drops from the RBC pipette stem be discarded?',
        choices: [
          { id: 'pure_diluent_stem', label: 'The stem (0–1 mark) holds unmixed diluting fluid containing zero blood cells', isCorrect: true, feedback: 'Correct! Only the bulb (1–101 = 100 units) holds the true 1:200 blood suspension.' },
          { id: 'remove_wbc', label: 'To remove leukocytes', isCorrect: false, feedback: 'Incorrect: It eliminates unmixed diluent from the capillary bore.' }
        ],
        prerequisiteStepIds: [],
        progressiveHints: ['Where did mixing take place — inside the narrow stem or inside the red-bead bulb?'],
        errorFeedbackIfSkipped: 'Verify pipette mixing and charging protocol first.'
      }
    ],
    calculationSpec: {
      kind: 'hemocytometry_rbc_wbc',
      prompt: 'Calculate Total RBC Count (million cells / mm³) from cells N counted across 0.02 mm³ (Area 0.2 mm² × Depth 0.1 mm).',
      formulaDisplay: 'RBC (millions/mm³) = [(N × Dilution) / (0.2 × 0.1)] / 1,000,000',
      variableDefinitions: 'N = cells counted in 5 squares, Dilution = 200, Volume = 0.02 mm³',
      targetLabel: 'Total RBC Count',
      targetUnit: 'million/mm³',
      tolerancePct: 1.5,
      hints: ['For 1:200 dilution and 0.02 mm³ volume, multiplying N × 10,000 gives cells/mm³.', 'Divide cells/mm³ by 1,000,000 to express in millions/mm³ (e.g. 4.80).']
    },
    interpretationPrompts: [
      {
        id: 'interp_rbc',
        question: 'An adult male sample yields 3.40 million RBCs/mm³ (N = 340 at 1:200). How is this interpreted clinically?',
        options: [
          'Below normal adult male range (4.5–5.9 million/mm³) — consistent with Anemia',
          'Normal physiological count',
          'Polycythemia vera',
          'Leukocytosis'
        ],
        correctIndex: 0,
        explanation: '3.40 million/mm³ is markedly below normal adult reference intervals (Male 4.5–5.9, Female 4.1–5.1 million/mm³).',
        progressiveHint: 'Compare 3.40 million/mm³ against normal adult ~4.5–5.5 million/mm³.'
      }
    ],
    referenceBenchmarks: [
      { label: 'Adult Male RBC Count', value: '4.5 – 5.9', unit: 'million/mm³', source: 'Tortora / Guyton Physiology' },
      { label: 'Adult Female RBC Count', value: '4.1 – 5.1', unit: 'million/mm³', source: 'Tortora / Guyton Physiology' }
    ],
    illustrativeExampleRow: { N_5squares: 480, dilution: 200, volume_mm3: 0.02, rbc_million_mm3: 4.8 },
    visualIds: ['builtin_compound_microscope'],
    asset3dIds: ['asset_3d_hemocytometer', 'asset_3d_compound_microscope'],
    suitabilityNote: 'Eliminates RBC/WBC pipette confusion and teaches Neubauer chamber volume factor.'
  },

  // =========================================================================
  // 21. HUMAN ANATOMY & PHYSIOLOGY — ABO & Rh Blood Grouping (BP109P Exp 12)
  // =========================================================================
  {
    id: 'sim_abo_blood_group',
    catalogEntryId: 'bp109p_exp12',
    semesterId: 'sem_1',
    semesterLabel: 'Semester I',
    subjectCode: 'BP109P',
    subjectTitle: 'Human Anatomy, Physiology and Pathophysiology I (Practical)',
    title: 'ABO & Rh Slide Agglutination Blood Grouping Lab',
    shortTitle: 'ABO & Rh Blood Grouping',
    domain: 'human_anatomy_physiology',
    simulationTypeLabel: 'Antigen–Antibody Hemagglutination Matrix',
    difficulty: 'introductory',
    estimatedMinutes: 10,
    syllabusVerified: true,
    learningObjectives: [
      'Interpret clumping patterns across Anti-A, Anti-B, Anti-D (Rh), and Normal Saline control wells.',
      'Prevent false rouleaux misinterpretation by including an isotonic saline negative control.',
      'Determine donor/recipient transfusion compatibility.'
    ],
    supportedModes: ['guided', 'practice', 'assessment'],
    interactionCapabilities: ['4-Well Agglutination Tile Visualizer', 'Rouleaux Control Guard', 'Phenotype Decoder'],
    scientificModel: {
      fidelityLevel: 'procedural_guided_simulation',
      fidelityLabel: 'Landsteiner Antigen–Antibody Agglutination Rules',
      principleSummary:
        'RBC surface A, B, and D antigens crosslink specifically with monoclonal IgM/IgG Anti-A, Anti-B, and Anti-D antisera producing visible macroscopic clumping.',
      variables: [
        { symbol: 'A', name: 'Anti-A Well Clumping', unit: '+/-', role: 'Detects A antigen' },
        { symbol: 'B', name: 'Anti-B Well Clumping', unit: '+/-', role: 'Detects B antigen' },
        { symbol: 'D', name: 'Anti-D Well Clumping', unit: '+/-', role: 'Detects Rh factor' }
      ],
      constants: [],
      governingEquations: [
        { name: 'Slide Agglutination Validity Rule', formula: 'Valid Result ⇔ Saline Control = Negative (No Clumping)', conditions: 'Read within 2 minutes before drying' }
      ],
      assumptions: ['Potent, non-expired commercial antisera; separate clean mixing sticks per well.'],
      constraints: ['Cross-contaminating wells with the same toothpick creates false AB+ readings!'],
      expectedBehavior: 'Each ABO/Rh phenotype triggers an exact boolean signature across wells A, B, D.',
      limitations: ['Does not model weak Du (weak Rh) indirect antiglobulin tube confirmation.']
    },
    apparatusPool: [
      { id: 'porcelain_tile', label: 'White Porcelain Agglutination Tile (4 Wells)', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'High-contrast white background reveals fine red cell agglutinates clearly.' },
      { id: 'toothpicks_4', label: '4 Separate Disposable Mixing Applicators', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Prevents carrying Anti-A serum into Anti-B well.' }
    ],
    reagentPool: [
      { id: 'antisera_abd', label: 'Monoclonal Anti-A, Anti-B & Anti-D Antisera', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'Specific antibodies targeting RBC surface antigens.' },
      { id: 'normal_saline', label: '0.9% Normal Saline Control', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'Verifies absence of spontaneous auto-agglutination or rouleaux.' }
    ],
    parameters: [
      {
        id: 'donorPhenotype',
        label: 'Test Sample Genotype/Phenotype',
        unit: '',
        kind: 'select',
        defaultValue: 'A_pos',
        assessmentDefaultValue: 'B_neg',
        options: [
          { value: 'A_pos', label: 'Sample #101 (A Positive)' },
          { value: 'B_neg', label: 'Sample #102 (B Negative)' },
          { value: 'AB_pos', label: 'Sample #103 (AB Positive)' },
          { value: 'O_neg', label: 'Sample #104 (O Negative)' }
        ],
        description: 'Unknown clinical blood sample.'
      },
      {
        id: 'stickHygiene',
        label: 'Mixing Stick Handling',
        unit: '',
        kind: 'select',
        defaultValue: 'separate',
        assessmentDefaultValue: 'separate',
        options: [
          { value: 'separate', label: 'Separate Clean Stick Per Well' },
          { value: 'reused', label: 'Reused Same Stick Across Wells (Cross-Contaminated!)' }
        ],
        description: 'Demonstrates false AB+ cross-contamination artifact.'
      }
    ],
    steps: [
      {
        id: 'read_saline_ctrl',
        title: 'Inspect 0.9% Saline Negative Control',
        instruction: 'Mix blood with isotonic saline in well 4 and confirm uniform smooth suspension before reading A/B/D.',
        checkpointPrompt: 'If the Saline Control well shows clumping, what should you do?',
        choices: [
          { id: 'invalid_wash', label: 'Test is invalid (auto-agglutination/rouleaux); wash RBCs in warm saline and repeat', isCorrect: true, feedback: 'Correct! Never report a group when negative control clumps.' },
          { id: 'report_ab', label: 'Report blood group as AB+', isCorrect: false, feedback: 'Incorrect: Spontaneous clumping makes all wells look falsely positive.' }
        ],
        prerequisiteStepIds: [],
        progressiveHints: ['What is the purpose of a negative control well in any diagnostic assay?'],
        errorFeedbackIfSkipped: 'Verify saline control first.'
      }
    ],
    calculationSpec: {
      kind: 'abo_blood_group',
      prompt: 'Enter the numeric phenotype code observed: 1=A+, 2=A-, 3=B+, 4=B-, 5=AB+, 6=AB-, 7=O+, 8=O-.',
      formulaDisplay: 'Code Mapping: 1:A+ | 2:A- | 3:B+ | 4:B- | 5:AB+ | 6:AB- | 7:O+ | 8:O-',
      variableDefinitions: 'Agglutination = Antigen Present',
      targetLabel: 'Blood Group Phenotype Code',
      targetUnit: 'code',
      tolerancePct: 0.1,
      hints: ['Check which wells clumped (+): Anti-A, Anti-B, Anti-D.', 'No clumping in A or B = O; Clumping in D = Positive (+).']
    },
    interpretationPrompts: [
      {
        id: 'interp_abo',
        question: 'Which blood group possesses NEITHER A, B, nor Rh(D) antigens on RBCs (Universal RBC Donor)?',
        options: ['O Negative', 'AB Positive', 'A Positive', 'O Positive'],
        correctIndex: 0,
        explanation: 'O Negative RBCs lack A, B, and D antigens, preventing acute hemolytic transfusion reactions in emergencies.',
        progressiveHint: 'Look for zero clumping across Anti-A, Anti-B, and Anti-D.'
      }
    ],
    referenceBenchmarks: [
      { label: 'Saline Negative Control', value: 'Smooth (No Clumping)', unit: 'Mandatory check', source: 'Tortora / Practical Hematology' }
    ],
    illustrativeExampleRow: { Anti_A: 'Clumped (+)', Anti_B: 'Smooth (-)', Anti_D: 'Clumped (+)', Saline: 'Smooth (-)', Group: 'A+' },
    visualIds: [],
    asset3dIds: [],
    suitabilityNote: 'Teaches diagnostic negative-control discipline and antigen-antibody logic.'
  },

  // =========================================================================
  // 22. MICROBIOLOGY — P3 Bridged Growth & Autoclave Sterilization (Sem III)
  // =========================================================================
  {
    id: 'sim_microbial_autoclave',
    catalogEntryId: 'sem3_microbial_sim',
    p3ExperimentId: 'exp_microbial_growth_sterilization',
    semesterId: 'sem_3',
    semesterLabel: 'Semester III',
    subjectCode: 'SEM3_MICROBIOP',
    subjectTitle: 'Pharmaceutical Microbiology (Practical)',
    title: 'Microbial Growth (Monod) & Autoclave Sterilization Lethality (D, z, F0)',
    shortTitle: 'Microbial Growth & Autoclave F0',
    domain: 'microbiology',
    simulationTypeLabel: 'Monod Bioreactor & Bigelow Thermal Lethality Solver',
    difficulty: 'intermediate',
    estimatedMinutes: 14,
    syllabusVerified: false,
    learningObjectives: [
      'Differentiate Lag, Exponential, and Stationary bacterial growth phases across T, pH, and substrate S0.',
      'Calculate temperature-adjusted Decimal Reduction Time D(T) and lethal equivalent F0.',
      'Verify minimum autoclave exposure time to achieve USP Sterility Assurance Level SAL ≤ 10⁻⁶.'
    ],
    supportedModes: ['guided', 'practice', 'assessment'],
    interactionCapabilities: ['Dual Growth/Sterilization Solver', 'Autoclave/Bioreactor Visualizer', 'D-Value & SAL Verifier'],
    scientificModel: {
      fidelityLevel: 'scientifically_based_calculation',
      fidelityLabel: 'Monod–Logistic & Bigelow First-Order Thermal Death',
      principleSummary:
        'Bigelow equation D(T) = D121 · 10^((121.1−T)/z) determines exposure minutes required per 90% spore log-reduction.',
      variables: [
        { symbol: 'T', name: 'Sterilization Temp', unit: '°C', role: 'Autoclave holding temp' },
        { symbol: 'D121', name: 'Reference D-value (121.1 °C)', unit: 'min', role: 'Spore heat resistance' },
        { symbol: 'z', name: 'Thermal Resistance z-value', unit: '°C', role: 'Temp shift for 10× D change' }
      ],
      constants: [{ symbol: 'T_ref', name: 'Pharmacopoeial Reference Temp', value: '121.1', unit: '°C' }],
      governingEquations: [
        { name: 'Bigelow D(T)', formula: 'D(T) = D₁₂₁ · 10^((121.1 − T) / z)', conditions: 'Saturated steam contact' },
        { name: 'Sterility Assurance Level Log Reduction', formula: 't_min = D(T) × (log₁₀ N₀ − (−6))', conditions: 'SAL ≤ 10⁻⁶ CFU' }
      ],
      assumptions: ['Instantaneous air purge and uniform saturated steam penetration.'],
      constraints: ['Air pockets trap unheated gas, reducing lethal moist-heat rate dramatically.'],
      expectedBehavior: 'Raising steam temp from 111.1 °C to 121.1 °C (with z = 10 °C) drops required cycle time 10-fold!',
      limitations: ['Does not integrate ramp-up/cool-down lethality outside holding phase.']
    },
    apparatusPool: [
      { id: 'autoclave_121', label: 'Validated Saturated Steam Autoclave (121.1 °C / 15 psi)', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Delivers pressurized moist heat for Geobacillus spore destruction.' },
      { id: 'bio_indicator', label: 'Geobacillus stearothermophilus Spore Strips', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Validates true biological lethality inside worst-case load pockets.' }
    ],
    reagentPool: [
      { id: 'tryptic_soy', label: 'Soybean Casein Digest Recovery Broth', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'Tests post-autoclave spore viability.' }
    ],
    parameters: [
      {
        id: 'mode',
        label: 'Microbiology Mode',
        unit: '',
        kind: 'select',
        defaultValue: 'sterilization',
        assessmentDefaultValue: 'sterilization',
        options: [
          { value: 'sterilization', label: 'Moist-Heat Autoclave Sterilization (D, z, F0)' },
          { value: 'growth', label: 'Monod Bioreactor Fermentation Growth' }
        ],
        description: 'Select thermal sterilization or bioreactor growth.'
      },
      { id: 'sterilTempC', label: 'Autoclave Temp (T)', unit: '°C', kind: 'number', min: 108, max: 134, step: 1, defaultValue: 121.1, assessmentDefaultValue: 115, description: 'Steam holding temperature.' },
      { id: 'dValue121Min', label: 'Spore D121 Value', unit: 'min', kind: 'number', min: 0.5, max: 3.0, step: 0.2, defaultValue: 1.5, assessmentDefaultValue: 1.5, description: 'Minutes for 1 log reduction at 121.1 °C.' },
      { id: 'zValueC', label: 'Spore z-Value', unit: '°C', kind: 'number', min: 6, max: 15, step: 1, defaultValue: 10, assessmentDefaultValue: 10, description: 'Temperature change for 10-fold D shift.' },
      { id: 'initialBioburdenLog', label: 'Initial Bioburden (log10 N0)', unit: 'log10 CFU', kind: 'number', min: 2, max: 7, step: 1, defaultValue: 4, assessmentDefaultValue: 4, description: 'Pre-sterilization spore count.' }
    ],
    steps: [
      {
        id: 'purge_air',
        title: 'Evacuate Air Before Timing',
        instruction: 'Open bleed valve until pure saturated steam emerges so chamber pressure matches true steam temperature.',
        checkpointPrompt: 'Why does incomplete air evacuation invalidate a 121 °C pressure-gauge cycle?',
        choices: [
          { id: 'dalton_temp', label: 'Air–steam mixture lowers partial steam pressure & temperature below 121.1 °C at 15 psi', isCorrect: true, feedback: 'Correct! Only 100% saturated steam gives 121.1 °C at 15 psi gauge.' },
          { id: 'feeds_spores', label: 'Oxygen increases D121 value by 100×', isCorrect: false, feedback: 'Incorrect: Lower actual heat transfer and dry air pockets explain the failure.' }
        ],
        prerequisiteStepIds: [],
        progressiveHints: ['Recall Dalton’s law of partial pressures for steam–air mixtures.'],
        errorFeedbackIfSkipped: 'Purge chamber air before starting cycle hold.'
      }
    ],
    calculationSpec: {
      kind: 'p3_microbial_f0_dvalue',
      prompt: 'Calculate the temperature-adjusted Decimal Reduction Time D(T) in minutes at your chosen Autoclave Temp (T).',
      formulaDisplay: 'D(T) = D₁₂₁ × 10^((121.1 − T) / z)',
      variableDefinitions: 'D121 = D-value at 121.1 °C (min), T = autoclave temp (°C), z = thermal resistance (°C)',
      targetLabel: 'Decimal Reduction Time D(T)',
      targetUnit: 'min',
      tolerancePct: 2.5,
      hints: ['Compute exponent (121.1 − T) / z.', 'Raise 10 to that power and multiply by D121.']
    },
    interpretationPrompts: [
      {
        id: 'interp_steril',
        question: 'With N0 = 10⁴ spores (log10 N0 = 4) and D(121.1 °C) = 1.5 min, what minimum holding time achieves SAL 10⁻⁶ (10 total log reductions)?',
        options: ['15.0 min', '6.0 min', '9.0 min', '24.0 min'],
        correctIndex: 0,
        explanation: 'Going from +4 to -6 requires 10 log reductions; 10 × 1.5 min = 15.0 min.',
        progressiveHint: 'Total log reductions = 4 − (−6) = 10.'
      }
    ],
    referenceBenchmarks: [
      { label: 'USP Reference Autoclave Cycle', value: '121.1 °C · 15 min', unit: 'F0 ≥ 15 min', source: 'USP <1229> Sterilization' }
    ],
    illustrativeExampleRow: { T_C: 121.1, D121: 1.5, z: 10, D_T_min: 1.5, t_SAL_min: 15.0 },
    visualIds: ['builtin_bacterial_cell_wall'],
    asset3dIds: [],
    suitabilityNote: 'Direct bridge to P3 Bigelow autoclave sterilization & Monod bioreactor engine.'
  },

  // =========================================================================
  // 23. MICROBIOLOGY — Differential Gram Staining Workflow (Sem III Microbiology)
  // =========================================================================
  {
    id: 'sim_gram_staining_workflow',
    catalogEntryId: 'sem3_microbial_sim',
    semesterId: 'sem_3',
    semesterLabel: 'Semester III',
    subjectCode: 'SEM3_MICROBIOP',
    subjectTitle: 'Pharmaceutical Microbiology (Practical)',
    title: 'Differential Gram Staining Procedural Execution & Decolorization Control',
    shortTitle: 'Gram Staining Lab',
    domain: 'microbiology',
    simulationTypeLabel: 'Sequential Microbiological Staining & Cell-Wall Outcome',
    difficulty: 'introductory',
    estimatedMinutes: 12,
    syllabusVerified: false,
    learningObjectives: [
      'Execute the 4-reagent Gram sequence in exact order: Crystal Violet → Iodine → Alcohol Decolorizer → Safranin.',
      'Explain why peptidoglycan wall thickness (Gram+ ~30–80 nm vs Gram− ~2–7 nm + outer LPS) causes differential retention.',
      'Diagnose false Gram-negative conversion caused by excessive alcohol decolorization (> 30 s).'
    ],
    supportedModes: ['guided', 'practice', 'assessment'],
    interactionCapabilities: ['Microscope Field Staining Visualizer', 'Reagent Sequence Enforcement', 'Decolorizer Timing Error'],
    scientificModel: {
      fidelityLevel: 'procedural_guided_simulation',
      fidelityLabel: 'Peptidoglycan Dye–Iodine Complex Retention Model',
      principleSummary:
        'Crystal Violet + Gram’s Iodine forms a bulky CV-I precipitate inside cells. Acetone-alcohol dissolves Gram-negative outer LPS lipids rapidly while dehydrating thick Gram-positive peptidoglycan; over-decolorizing (> 30 s) breaches even Gram-positive walls.',
      variables: [
        { symbol: 'Org', name: 'Bacterial Culture', unit: '', role: 'Gram+ Staphylococcus vs Gram- E. coli' },
        { symbol: 't_dec', name: 'Decolorizer Exposure Time', unit: 's', role: 'Critical 10–15 s timing' }
      ],
      constants: [],
      governingEquations: [
        { name: 'Gram Outcome Rule', formula: 'Valid Violet Gram+ ⇔ 5 s ≤ t_decolorize ≤ 20 s', conditions: 'Fresh log-phase 18–24 h culture; heat-fixed smear' }
      ],
      assumptions: ['Young 18–24 h culture (old Gram+ cultures lose peptidoglycan integrity and appear Gram-variable).'],
      constraints: ['Decolorization > 30 s strips CV-I from Gram-positive cocci, producing false pink cocci!'],
      expectedBehavior: 'At 12 s decolorization, S. aureus stains purple cocci in clusters while E. coli stains pink rods.',
      limitations: ['Framework simulation mapped to Sem III Microbiology practical slot.']
    },
    apparatusPool: [
      { id: 'microscope_oil', label: 'Compound Microscope (100× Oil Immersion Objective)', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Bacteria (~1 µm) require 1000× total magnification with cedarwood/immersion oil.' },
      { id: 'inoculating_loop', label: 'Nichrome Inoculating Loop & Bunsen Burner', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Prepares and heat-fixes bacterial smear.' }
    ],
    reagentPool: [
      { id: 'crystal_violet', label: '1. Crystal Violet (Primary Stain, 60 s)', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'Stains all bacterial cells purple initially.' },
      { id: 'grams_iodine', label: '2. Gram’s Iodine (Mordant, 60 s)', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'Forms insoluble large CV–I complex trapped in thick peptidoglycan.' },
      { id: 'ethanol_95', label: '3. 95% Ethanol / Acetone-Alcohol (Decolorizer, 10–15 s)', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'Critical differentiating step stripping dye from thin Gram-negative walls.' },
      { id: 'safranin', label: '4. Safranin (Counterstain, 45 s)', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'Colors decolorized Gram-negative bacteria pink/red.' }
    ],
    parameters: [
      {
        id: 'organism',
        label: 'Bacterial Test Culture',
        unit: '',
        kind: 'select',
        defaultValue: 'staph_aureus',
        assessmentDefaultValue: 'staph_aureus',
        options: [
          { value: 'staph_aureus', label: 'Staphylococcus aureus (Gram+ Cocci)' },
          { value: 'ecoli', label: 'Escherichia coli (Gram− Bacilli)' }
        ],
        description: 'Select specimen smear.'
      },
      { id: 'decolorizeSec', label: 'Alcohol Decolorization Time', unit: 's', kind: 'number', min: 0, max: 60, step: 5, defaultValue: 15, assessmentDefaultValue: 45, description: 'Optimal window is 10–15 s.' }
    ],
    steps: [
      {
        id: 'apply_mordant',
        title: 'Apply Crystal Violet then Gram’s Iodine',
        instruction: 'Flood heat-fixed smear with Crystal Violet (60 s), rinse, then flood with Gram’s Iodine (60 s).',
        checkpointPrompt: 'What happens if you forget Gram’s Iodine and proceed straight to alcohol decolorization?',
        choices: [
          { id: 'cv_washes_out', label: 'Uncomplexed Crystal Violet washes out of BOTH Gram+ and Gram− cells, making all bacteria pink', isCorrect: true, feedback: 'Correct! Without the bulky CV-I mordant complex, thick peptidoglycan cannot retain free dye.' },
          { id: 'all_purple', label: 'All bacteria remain permanently purple', isCorrect: false, feedback: 'Incorrect: Alcohol readily extracts unbound crystal violet.' }
        ],
        prerequisiteStepIds: [],
        progressiveHints: ['Gram’s iodine acts as a mordant trapping crystal violet inside peptidoglycan.'],
        errorFeedbackIfSkipped: 'Apply Crystal Violet and Iodine before decolorizing.'
      },
      {
        id: 'decolorize_counterstain',
        title: 'Timed Decolorization & Safranin Counterstain',
        instruction: 'Tilt slide, apply 95% ethanol drop-by-drop for 10–15 s, rinse immediately, then counterstain with Safranin.',
        checkpointPrompt: 'Why is decolorization considered the most critical step in Gram staining?',
        choices: [
          { id: 'timing_sensitive', label: 'Over-decolorizing turns Gram+ falsely pink; under-decolorizing leaves Gram− falsely purple', isCorrect: true, feedback: 'Correct! Exact 10–15 s timing preserves differential cell-wall selectivity.' },
          { id: 'kills_spores', label: 'Alcohol sterilizes the slide', isCorrect: false, feedback: 'Incorrect: Smear is already heat-fixed; timing controls differential dye retention.' }
        ],
        prerequisiteStepIds: ['apply_mordant'],
        progressiveHints: ['Consider both extremes: 0 s vs 60 s alcohol exposure.'],
        errorFeedbackIfSkipped: 'Apply primary stain and iodine mordant first.'
      }
    ],
    calculationSpec: {
      kind: 'gram_stain_outcome',
      prompt: 'Predict the observed microscopic color code under your current decolorizer timing: 1 = True Purple (Gram+), 2 = True Pink (Gram−), 3 = False Pink Artifact (Over-decolorized Gram+), 4 = False Purple Artifact (Under-decolorized Gram−).',
      formulaDisplay: 'Outcome Code (1–4) determined by Cell Wall × Decolorize Time',
      variableDefinitions: 'Optimal: 5–20 s; Under: < 5 s; Over: > 30 s',
      targetLabel: 'Microscopic Staining Outcome Code',
      targetUnit: 'code',
      tolerancePct: 0.1,
      hints: ['Check your culture (Staph = Gram+ or E. coli = Gram-) and whether Decolorize Time exceeds 30 s or is < 5 s.']
    },
    interpretationPrompts: [
      {
        id: 'interp_gram',
        question: 'You stain a fresh 18 h Staphylococcus aureus culture, accidentally leave 95% alcohol on for 45 seconds, then add Safranin. What will you see?',
        options: [
          'Pink cocci in clusters (false Gram-negative artifact due to over-decolorization)',
          'Purple bacilli',
          'Purple cocci unaffected by alcohol',
          'Colorless ghost cells'
        ],
        correctIndex: 0,
        explanation: 'Prolonged alcohol washes CV-I out of Gram+ peptidoglycan, allowing Safranin to counterstain the cocci pink.',
        progressiveHint: 'Cocci retain their shape, so what changes when decolorizer strips purple dye?'
      }
    ],
    referenceBenchmarks: [
      { label: 'Optimal 95% Ethanol Decolorization', value: '10 – 15', unit: 'seconds', source: 'Pelczar Microbiology / IP Microbial Tests' }
    ],
    illustrativeExampleRow: { organism: 'S. aureus', decolorize_s: 15, stain_color: 'Purple (1)', status: 'Valid Gram+' },
    visualIds: ['builtin_bacterial_cell_wall'],
    asset3dIds: [],
    suitabilityNote: 'Enforces exact Gram stain order and demonstrates time-dependent decolorization artifacts.'
  },

  // =========================================================================
  // 24. INDUSTRIAL PHARMACY — Rotary Tablet Compression & QC (Sem V)
  // =========================================================================
  {
    id: 'sim_tablet_compression_qc',
    catalogEntryId: 'sem5_indpharm1_slot',
    semesterId: 'sem_5',
    semesterLabel: 'Semester V',
    subjectCode: 'SEM5_INDPHARM1P',
    subjectTitle: 'Industrial Pharmacy I (Practical)',
    title: 'Tablet Granulation Flowability & Compression Force QC Lab',
    shortTitle: 'Tablet Compression & QC',
    domain: 'industrial_pharmacy',
    simulationTypeLabel: 'Carr Index Flow & Compression Hardness–Friability–DT Model',
    difficulty: 'advanced',
    estimatedMinutes: 16,
    syllabusVerified: false,
    learningObjectives: [
      'Evaluate granule flowability via Carr Compressibility Index and Hausner Ratio from bulk vs tapped density.',
      'Balance rotary punch compression force (kN) to achieve 4–8 kg/cm² hardness with < 1.0% friability and < 15 min disintegration.',
      'Diagnose capping/lamination and failed disintegration when over-compressed or under-lubricated.'
    ],
    supportedModes: ['guided', 'practice', 'assessment'],
    interactionCapabilities: ['Hardness vs Disintegration Trade-off Curve', 'Punch Press Visualizer', 'Carr Index & QC Verifier'],
    scientificModel: {
      fidelityLevel: 'simplified_educational_simulation',
      fidelityLabel: 'Carr Flowability & Empirical Heckel Hardness–DT Trade-Off',
      principleSummary:
        'Increasing punch force densifies tablet compact, boosting tensile hardness and lowering friability — until excessive force (> 24 kN) seals interparticulate pores, delaying disintegration past 15 min and triggering capping.',
      variables: [
        { symbol: 'rho_b', name: 'Bulk Density', unit: 'g/mL', role: 'Untapped granule packing' },
        { symbol: 'rho_t', name: 'Tapped Density', unit: 'g/mL', role: 'Consolidated granule packing' },
        { symbol: 'F_comp', name: 'Compression Force', unit: 'kN', role: 'Main punch load' }
      ],
      constants: [
        { symbol: 'Friab_max', name: 'IP Maximum Friability (100 rev)', value: '1.0', unit: '% weight loss' },
        { symbol: 'DT_max', name: 'IP Uncoated Tablet DT Limit', value: '15.0', unit: 'min' }
      ],
      governingEquations: [
        { name: 'Carr Compressibility Index', formula: 'Carr (%) = [(ρ_tapped − ρ_bulk) / ρ_tapped] × 100', conditions: 'Excellent flow ≤ 10%; Good 11–15%; Poor > 25%' }
      ],
      assumptions: ['4% disintegrant (sodium starch glycolate) and 1% magnesium stearate lubricated granules for 500 mg uncoated tablet.'],
      constraints: ['Low force (< 8 kN) fails friability > 1.0%; excessive force (> 23 kN) fails IP 15 min disintegration or induces capping.'],
      expectedBehavior: 'An optimal compression window (12–19 kN) satisfies Hardness ≥ 4 kg/cm², Friability ≤ 1.0%, and DT ≤ 15 min simultaneously.',
      limitations: ['Empirical Heckel sensitivity coefficients generalized for educational IP QC illustration; Sem V syllabus pending official import.']
    },
    apparatusPool: [
      { id: 'tablet_press', label: 'Single/Rotary Tablet Compression Press + 12 mm Punches', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Controls upper-punch compression load and die fill.' },
      { id: 'roche_friabilator', label: 'Roche Friabilator (25 rpm, 4 min) & Hardness Tester', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Quantifies mechanical resistance against chipping and abrasion.' },
      { id: 'dt_apparatus', label: 'IP Disintegration Test Apparatus (37 °C)', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Verifies tablet breaks down within 15 min.' }
    ],
    reagentPool: [
      { id: 'lubricated_granules', label: 'Lactose–Starch Granules + 1% Mg Stearate', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'Standard excipient blend for immediate-release tablets.' }
    ],
    parameters: [
      { id: 'bulkDensity', label: 'Granule Bulk Density (ρ_b)', unit: 'g/mL', kind: 'number', min: 0.3, max: 0.7, step: 0.02, defaultValue: 0.52, assessmentDefaultValue: 0.48, description: 'Poured bulk density.' },
      { id: 'tappedDensity', label: 'Granule Tapped Density (ρ_t)', unit: 'g/mL', kind: 'number', min: 0.35, max: 0.85, step: 0.02, defaultValue: 0.6, assessmentDefaultValue: 0.6, description: 'Tapped 500× density.' },
      { id: 'compressionKn', label: 'Main Compression Force', unit: 'kN', kind: 'number', min: 4, max: 30, step: 1, defaultValue: 15, assessmentDefaultValue: 15, description: 'Upper punch force.' }
    ],
    steps: [
      {
        id: 'inspect_flow',
        title: 'Screen Granule Flowability Before Compression',
        instruction: 'Measure bulk and tapped density in a 100 mL cylinder to verify Carr Index < 20% before loading press hopper.',
        checkpointPrompt: 'Why does a Carr Index of 30% cause wide tablet weight variation on a high-speed rotary press?',
        choices: [
          { id: 'erratic_die_fill', label: 'Cohesive powder bridges in the hopper, causing inconsistent gravity filling into dies', isCorrect: true, feedback: 'Correct! Poor flow produces erratic die fill and fails IP weight variation.' },
          { id: 'melts_punches', label: 'High Carr Index melts magnesium stearate', isCorrect: false, feedback: 'Incorrect: Interparticulate friction/cohesion disrupts volumetric die filling.' }
        ],
        prerequisiteStepIds: [],
        progressiveHints: ['Rotary tablet presses meter dose by die VOLUME, relying on uniform powder flow.'],
        errorFeedbackIfSkipped: 'Verify granule flowability first.'
      }
    ],
    calculationSpec: {
      kind: 'tablet_compression_qc',
      prompt: 'Calculate the Carr Compressibility Index (%) from Granule Bulk Density (ρ_b) and Tapped Density (ρ_t).',
      formulaDisplay: 'Carr Index (%) = [(ρ_t − ρ_b) / ρ_t] × 100',
      variableDefinitions: 'ρ_t = tapped density (g/mL), ρ_b = bulk density (g/mL)',
      targetLabel: 'Carr Compressibility Index',
      targetUnit: '%',
      tolerancePct: 1.5,
      hints: ['Subtract bulk density from tapped density, divide by TAPPED density (not bulk density), and multiply by 100.']
    },
    interpretationPrompts: [
      {
        id: 'interp_tab',
        question: 'Increasing punch force from 15 kN to 28 kN raises tablet hardness to 11 kg/cm² but disintegration jumps to 24 minutes. What should the formulator do?',
        options: [
          'Reduce compression force back into the 13–17 kN optimal window',
          'Increase force further to 35 kN',
          'Remove disintegrant',
          'Double magnesium stearate mixing time to 30 min'
        ],
        correctIndex: 0,
        explanation: 'Reducing excessive compression force restores capillary porosity for rapid water wicking while retaining friability < 1%.',
        progressiveHint: 'Over-hydrophobic lubrication or over-compression blocks pore wicking.'
      }
    ],
    chartTemplate: {
      xAxisLabel: 'Compression Force',
      xAxisUnit: 'kN',
      yAxisLabel: 'Hardness (kg/cm²) & DT (min)',
      yAxisUnit: 'units',
      xMax: 30,
      yDomain: [0, 30],
      series: [
        { id: 'hardness', label: 'Hardness (kg/cm²)', unit: 'kg/cm²', colorHex: '#2563eb' },
        { id: 'dt', label: 'Disintegration Time (min)', unit: 'min', colorHex: '#dc2626' }
      ]
    },
    referenceBenchmarks: [
      { label: 'IP Friability & Uncoated DT Limits', value: 'Friab ≤ 1.0% · DT ≤ 15 min', unit: 'IP Tablet QC', source: 'Indian Pharmacopoeia / Lachman Industrial Pharmacy' }
    ],
    illustrativeExampleRow: { rho_b: 0.52, rho_t: 0.6, carr_pct: 13.3, force_kN: 15, friability_pct: 0.42, DT_min: 7.4 },
    visualIds: ['builtin_chemistry_apparatus'],
    asset3dIds: [],
    suitabilityNote: 'Models industrial preformulation flow & compression QC trade-offs cleanly.'
  },

  // =========================================================================
  // 25. QUALITY ASSURANCE — Antacid Acid-Neutralizing Capacity QC (BP111P 3b)
  // =========================================================================
  {
    id: 'sim_antacid_anc_qc',
    catalogEntryId: 'bp111p_3b',
    semesterId: 'sem_1',
    semesterLabel: 'Semester I',
    subjectCode: 'BP111P',
    subjectTitle: 'Pharmaceutical Inorganic and Analytical Chemistry (Practical)',
    title: 'Quality Assurance: Antacid Acid-Neutralizing Capacity (USP/IP Back-Titration)',
    shortTitle: 'Antacid ANC Back-Titration QC',
    domain: 'quality_assurance',
    simulationTypeLabel: 'Compendial Purity/Potency Back-Titration & OOS Acceptance Check',
    difficulty: 'intermediate',
    estimatedMinutes: 14,
    syllabusVerified: true,
    learningObjectives: [
      'Digest antacid sample in 30.0 mL of 1.0 N HCl at 37 °C with continuous stirring.',
      'Back-titrate excess unneutralized HCl rapidly to pH 3.5 using standardized 0.5 N NaOH.',
      'Compute Acid-Neutralizing Capacity (mEq per g) and determine USP/IP batch acceptance vs OOS failure.'
    ],
    supportedModes: ['guided', 'practice', 'assessment'],
    interactionCapabilities: ['37 °C Digestion Timer Check', 'Back-Titration pH 3.5 Endpoint', 'mEq/g OOS Evaluator'],
    scientificModel: {
      fidelityLevel: 'scientifically_based_calculation',
      fidelityLabel: 'Exact Acid–Base Milliequivalent Mass Balance',
      principleSummary:
        'Total HCl added (mEq) minus unconsumed HCl back-titrated by NaOH to pH 3.5 equals net mEq of gastric acid neutralized per gram antacid.',
      variables: [
        { symbol: 'V_HCl', name: '1.0 N HCl Added', unit: 'mL', role: 'Simulated gastric acid load' },
        { symbol: 'V_NaOH', name: '0.5 N NaOH Back-Titer', unit: 'mL', role: 'Residual HCl titer' },
        { symbol: 'm', name: 'Antacid Gel Weight', unit: 'g', role: 'Sample mass' }
      ],
      constants: [{ symbol: 'USP_min', name: 'USP Minimal Antacid ANC Criterion', value: '5.0', unit: 'mEq / dose' }],
      governingEquations: [
        { name: 'Total & Per-Gram ANC', formula: 'ANC (mEq/g) = [(V_HCl · N_HCl) − (V_NaOH · N_NaOH)] / m', conditions: '15 min digestion at 37 ± 3 °C; titration completed within 5 min to pH 3.5' }
      ],
      assumptions: ['CO2 purged if carbonate present; calibrated glass pH electrode at 37 °C.'],
      constraints: ['Exceeding 5 min during back-titration lets slow Al(OH)3 polymer dissolve extra acid, inflating apparent ANC!'],
      expectedBehavior: 'Higher potency Al(OH)3 gel consumes more HCl, yielding smaller NaOH back-titer and higher mEq/g.',
      limitations: ['Models steady USP <301> end-point rather than Rossett–Rice dynamic pH-stat curve.']
    },
    apparatusPool: [
      { id: 'water_bath_37', label: '37 °C Magnetic Stirring Water Bath', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Mimics physiological gastric temperature during 15 min digestion.' },
      { id: 'calibrated_ph', label: 'Calibrated Digital pH Meter + Burette', category: 'apparatus', isRequired: true, reasonIfWrongOrMissing: 'Stops back-titration cleanly at pH 3.5.' }
    ],
    reagentPool: [
      { id: 'std_hcl_1n', label: 'Standardized 1.0 N Hydrochloric Acid (30.0 mL)', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'Provides 30.0 mEq gastric acid challenge.' },
      { id: 'std_naoh_05n', label: 'Standardized 0.5 N Sodium Hydroxide', category: 'reagent', isRequired: true, reasonIfWrongOrMissing: 'Back-titrates residual unneutralized HCl to pH 3.5.' }
    ],
    parameters: [
      { id: 'gelMassG', label: 'Antacid Gel Sample Mass (m)', unit: 'g', kind: 'number', min: 1.0, max: 3.0, step: 0.2, defaultValue: 2.0, assessmentDefaultValue: 1.8, description: 'Weighed antacid sample.' },
      { id: 'trueAncMeqG', label: 'Batch True ANC Potency', unit: 'mEq/g', kind: 'number', min: 3.0, max: 12.0, step: 0.5, defaultValue: 8.5, assessmentDefaultValue: 9.0, description: 'Simulated batch potency.' },
      { id: 'hclVolMl', label: '1.0 N HCl Added (V_HCl)', unit: 'mL', kind: 'number', min: 25, max: 40, step: 5, defaultValue: 30, assessmentDefaultValue: 30, description: 'Excess acid challenge.' }
    ],
    steps: [
      {
        id: 'titrate_within_5min',
        title: 'Digest 15 min & Back-Titrate Within 5 min',
        instruction: 'Stir antacid + 30 mL 1.0 N HCl at 37 °C for 15 min, then titrate rapidly with 0.5 N NaOH to stable pH 3.5 within 5 min.',
        checkpointPrompt: 'Why does USP <301> require back-titration to pH 3.5 to finish within 5 minutes?',
        choices: [
          { id: 'kinetic_limit', label: 'Measures physiologically relevant rapid neutralization rather than slow equilibrium dissolution', isCorrect: true, feedback: 'Correct! Antacids leave the stomach rapidly; slow reaction past 5 min overstates clinical efficacy.' },
          { id: 'naoh_boils', label: 'Because NaOH evaporates after 5 min', isCorrect: false, feedback: 'Incorrect: Gastric transit kinetics is the compendial rationale.' }
        ],
        prerequisiteStepIds: [],
        progressiveHints: ['Think about stomach residence time vs slow aluminium hydroxide polymer dissolution.'],
        errorFeedbackIfSkipped: 'Verify digestion timing rule first.'
      }
    ],
    calculationSpec: {
      kind: 'antacid_anc_meq',
      prompt: 'Calculate Acid-Neutralizing Capacity (mEq/g) from Total Added HCl (30.0 mEq) and Observed 0.5 N NaOH Back-Titer (V_NaOH).',
      formulaDisplay: 'ANC (mEq/g) = [(V_HCl × 1.0) − (V_NaOH × 0.5)] / m',
      variableDefinitions: 'V_HCl = 1.0 N HCl volume (mL), V_NaOH = 0.5 N NaOH volume (mL), m = sample mass (g)',
      targetLabel: 'Acid-Neutralizing Capacity',
      targetUnit: 'mEq/g',
      tolerancePct: 1.5,
      hints: ['Compute initial mEq HCl = V_HCl × 1.0.', 'Subtract (V_NaOH × 0.5), then divide net neutralized mEq by sample mass m (g).']
    },
    interpretationPrompts: [
      {
        id: 'interp_anc',
        question: 'A 1.0 g tablet dose neutralizes 4.2 mEq HCl under USP <301> (minimum label requirement ≥ 5.0 mEq per dose). What QA action applies?',
        options: ['Flag Out-Of-Specification (OOS) failure and reject/quarantine lot', 'Approve batch for market', 'Multiply result by 1.2', 'Titrate to pH 10 instead'],
        correctIndex: 0,
        explanation: 'Failure to meet ≥ 5.0 mEq per minimum labeled dose is a mandatory QA OOS rejection.',
        progressiveHint: 'Compare 4.2 mEq against the USP minimum 5.0 mEq criterion.'
      }
    ],
    referenceBenchmarks: [
      { label: 'USP <301> Minimum Antacid Threshold', value: '≥ 5.0', unit: 'mEq per minimum dose', source: 'USP <301> Acid-Neutralizing Capacity' }
    ],
    illustrativeExampleRow: { sample_g: 2.0, V_HCl_1N: 30, V_NaOH_05N: 26.0, net_mEq: 17.0, ANC_mEq_g: 8.5 },
    visualIds: [],
    asset3dIds: [],
    suitabilityNote: 'Quantitative back-titration QC assay & compendial OOS decision-making.'
  }
];

export function getSimulationsForCatalogEntry(catalogEntryId: string): PracticalSimulationSpec[] {
  return PRACTICAL_SIMULATION_CATALOG.filter(
    (s) =>
      s.catalogEntryId === catalogEntryId ||
      (catalogEntryId === 'bp109p_exp15' && s.id === 'sim_cardiac_hemodynamics')
  );
}

export function getSimulationById(simulationId: string): PracticalSimulationSpec | undefined {
  return PRACTICAL_SIMULATION_CATALOG.find(
    (s) => s.id === simulationId || s.p3ExperimentId === simulationId
  );
}
