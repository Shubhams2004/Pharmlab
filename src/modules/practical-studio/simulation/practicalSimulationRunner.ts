import { INTERACTIVE_EXPERIMENTS } from '../../interactive-experiments/experiments';
import { runSimulationToCompletion } from '../../interactive-experiments/simulationRunner';
import { ExperimentDefinition, ParameterValue, SimulationSeriesPoint } from '../../interactive-experiments/types';
import {
  CalculationStepTrace,
  CalculationVerificationResult,
  ObservationDataOrigin,
  PracticalSimulationProgressRecord,
  PracticalSimulationSpec,
  SimulationExecutionResult,
  SimulationLearningMode,
  SimulationMetricReadout,
  SimulationObservationRow
} from './practicalSimulationTypes';

export interface SetupValidationResult {
  isComplete: boolean;
  hasErrors: boolean;
  missingRequired: Array<{ id: string; label: string; reason: string }>;
  wrongSelected: Array<{ id: string; label: string; reason: string }>;
  feedbackSummary: string;
}

export interface StepValidationResult {
  accepted: boolean;
  completedStepIds: string[];
  feedback: string;
  hintSuggestion?: string;
}

export function getDefaultSimParams(
  spec: PracticalSimulationSpec,
  mode: SimulationLearningMode = 'guided'
): Record<string, ParameterValue> {
  const out: Record<string, ParameterValue> = {};
  for (const p of spec.parameters) {
    out[p.id] =
      mode === 'assessment' && p.assessmentDefaultValue !== undefined
        ? p.assessmentDefaultValue
        : p.defaultValue;
  }
  return out;
}

export function clampSimParams(
  spec: PracticalSimulationSpec,
  rawParams: Record<string, unknown>
): { clamped: Record<string, ParameterValue>; warnings: string[] } {
  const clamped: Record<string, ParameterValue> = {};
  const warnings: string[] = [];

  for (const p of spec.parameters) {
    const raw = rawParams[p.id];
    if (p.kind === 'number') {
      const num = typeof raw === 'number' ? raw : Number(raw);
      if (!Number.isFinite(num)) {
        clamped[p.id] = p.defaultValue;
        warnings.push(`${p.label} received an invalid number and was reset to ${String(p.defaultValue)} ${p.unit}.`);
        continue;
      }
      const min = typeof p.min === 'number' ? p.min : -Infinity;
      const max = typeof p.max === 'number' ? p.max : Infinity;
      const bounded = Math.min(max, Math.max(min, num));
      const rounded = Math.round(bounded * 10000) / 10000;
      if (Math.abs(bounded - num) > 1e-6) {
        warnings.push(
          `${p.label} was clamped to safe experimental range [${min}, ${max}] ${p.unit}.`.trim()
        );
      }
      clamped[p.id] = rounded;
    } else {
      const opts = p.options || [];
      const found = opts.find((o) => String(o.value) === String(raw));
      if (found) {
        clamped[p.id] = found.value;
      } else {
        clamped[p.id] = p.defaultValue;
        if (raw !== undefined) {
          warnings.push(`${p.label} option "${String(raw)}" was invalid and reset to default.`);
        }
      }
    }
  }

  // Domain-specific physical coherence check (e.g. tapped density >= bulk density)
  if (
    typeof clamped.bulkDensity === 'number' &&
    typeof clamped.tappedDensity === 'number' &&
    clamped.tappedDensity <= clamped.bulkDensity
  ) {
    const correctedTapped = Math.min(0.85, Math.round((clamped.bulkDensity + 0.04) * 100) / 100);
    clamped.tappedDensity = correctedTapped;
    warnings.push(
      `Tapped density (ρ_t) cannot physically be lower than poured bulk density (ρ_b); adjusted to ${correctedTapped} g/mL.`
    );
  }

  return { clamped, warnings };
}

export function validateSetupSelection(
  spec: PracticalSimulationSpec,
  selectedApparatusIds: string[],
  selectedReagentIds: string[],
  mode: SimulationLearningMode
): SetupValidationResult {
  const appSet = new Set(selectedApparatusIds);
  const reagSet = new Set(selectedReagentIds);

  const missingRequired: Array<{ id: string; label: string; reason: string }> = [];
  const wrongSelected: Array<{ id: string; label: string; reason: string }> = [];

  for (const item of spec.apparatusPool) {
    const isSel = appSet.has(item.id);
    if (item.isRequired && !isSel) {
      missingRequired.push({ id: item.id, label: item.label, reason: item.reasonIfWrongOrMissing });
    } else if (!item.isRequired && isSel) {
      wrongSelected.push({ id: item.id, label: item.label, reason: item.reasonIfWrongOrMissing });
    }
  }

  for (const item of spec.reagentPool) {
    const isSel = reagSet.has(item.id);
    if (item.isRequired && !isSel) {
      missingRequired.push({ id: item.id, label: item.label, reason: item.reasonIfWrongOrMissing });
    } else if (!item.isRequired && isSel) {
      wrongSelected.push({ id: item.id, label: item.label, reason: item.reasonIfWrongOrMissing });
    }
  }

  const isComplete = missingRequired.length === 0 && wrongSelected.length === 0;
  let feedbackSummary = 'All required calibrated apparatus and reagents are verified for bench execution.';
  if (!isComplete) {
    const parts: string[] = [];
    if (missingRequired.length > 0) {
      parts.push(
        mode === 'assessment'
          ? `${missingRequired.length} essential apparatus/reagent item(s) missing.`
          : `Missing required items: ${missingRequired.map((m) => m.label).join(', ')}.`
      );
    }
    if (wrongSelected.length > 0) {
      parts.push(
        mode === 'assessment'
          ? `${wrongSelected.length} inappropriate apparatus/reagent item(s) selected.`
          : `Inappropriate selection: ${wrongSelected.map((w) => w.label).join(', ')}.`
      );
    }
    feedbackSummary = parts.join(' ');
  }

  return {
    isComplete,
    hasErrors: wrongSelected.length > 0 || missingRequired.length > 0,
    missingRequired,
    wrongSelected,
    feedbackSummary
  };
}

export function validateStepExecution(
  spec: PracticalSimulationSpec,
  stepIndex: number,
  choiceId: string,
  completedStepIds: string[],
  mode: SimulationLearningMode
): StepValidationResult {
  const step = spec.steps[stepIndex];
  if (!step) {
    return {
      accepted: false,
      completedStepIds,
      feedback: 'Requested procedural step does not exist in this protocol.'
    };
  }

  const missingPrereqs = step.prerequisiteStepIds.filter((pid) => !completedStepIds.includes(pid));
  if (missingPrereqs.length > 0) {
    const prereqTitles = missingPrereqs
      .map((pid) => spec.steps.find((s) => s.id === pid)?.title || pid)
      .join(', ');
    return {
      accepted: false,
      completedStepIds,
      feedback: `${step.errorFeedbackIfSkipped} (Complete first: ${prereqTitles})`,
      hintSuggestion: mode === 'assessment' ? undefined : step.progressiveHints[0]
    };
  }

  const choice = step.choices.find((c) => c.id === choiceId);
  if (!choice) {
    return {
      accepted: false,
      completedStepIds,
      feedback: 'Please select a valid procedural action.'
    };
  }

  if (!choice.isCorrect) {
    return {
      accepted: false,
      completedStepIds,
      feedback:
        mode === 'assessment'
          ? 'Procedural checkpoint failed. Review the underlying scientific principle before retrying.'
          : choice.feedback,
      hintSuggestion: mode === 'assessment' ? undefined : step.progressiveHints[0]
    };
  }

  const updated = completedStepIds.includes(step.id)
    ? completedStepIds
    : [...completedStepIds, step.id];

  return {
    accepted: true,
    completedStepIds: updated,
    feedback: choice.feedback
  };
}

function findP3Experiment(p3Id?: string): ExperimentDefinition | undefined {
  if (!p3Id) return undefined;
  return INTERACTIVE_EXPERIMENTS.find((e) => e.id === p3Id);
}

function buildP3MappedParams(spec: PracticalSimulationSpec, p: Record<string, ParameterValue>): Record<string, ParameterValue> {
  if (spec.id === 'sim_bp111p_acid_base_nh4cl') {
    const sys = String(p.systemType || 'weak_acid_strong_base');
    const pKa = Number(p.pKa) || 4.76;
    return {
      acidSystem: sys === 'strong_acid_strong_base' ? 'hcl' : 'custom_weak',
      customPka: sys === 'weak_base_strong_acid' ? Math.max(1.5, Math.min(10.5, 14 - pKa)) : pKa,
      acidMolarity: Number(p.analyteConcM) || 0.1,
      acidVolMl: Number(p.analyteVolMl) || 25,
      baseMolarity: Number(p.titrantConcM) || 0.1,
      indicator: sys === 'weak_base_strong_acid' ? 'methyl_orange' : 'phenolphthalein'
    };
  }

  if (spec.id === 'sim_fick_diffusion_franz') {
    return {
      donorConcMgMl: Number(p.donorConcMgMl) || 10,
      partitionKp: Number(p.partitionKp) || 1.5,
      thicknessUm: Number(p.thicknessUm) || 150,
      diffusivityE6Cm2S: Number(p.diffusivityE6Cm2S) || 2.0,
      areaCm2: 2.0,
      donorVolMl: 5,
      receptorVolMl: 20
    };
  }

  if (spec.id === 'sim_usp2_dissolution') {
    return {
      doseMg: Number(p.doseMg) || 500,
      solubilityMgMl: Number(p.solubilityMgMl) || 1.2,
      surfaceAreaCm2: 2.8,
      lagMin: 2.0,
      volumeMl: Number(p.volumeMl) || 900,
      rpm: Number(p.rpm) || 50,
      tempC: 37,
      enforceSink: false
    };
  }

  if (spec.id === 'sim_one_compartment_pk') {
    return {
      route: String(p.route || 'oral_single'),
      doseMg: Number(p.doseMg) || 500,
      dosingIntervalHr: 8,
      bioavailability: Number(p.bioavailability) || 0.85,
      kaPerHr: 1.4,
      vdLiters: Number(p.vdLiters) || 35,
      clLitersPerHr: Number(p.clLitersPerHr) || 5.0,
      mecMgL: 4.0,
      mtcMgL: 18.0
    };
  }

  if (spec.id === 'sim_cardiac_hemodynamics') {
    const edv = Number(p.edvMl) || 120;
    return {
      heartRateBpm: Number(p.heartRateBpm) || 72,
      preloadFactor: Math.min(1.5, Math.max(0.5, edv / 120)),
      contractility: Number(p.contractility) || 1.0,
      tprMmHgMinPerL: Number(p.tprMmHgMinL) || 17.5,
      arterialCompliance: 1.0
    };
  }

  if (spec.id === 'sim_microbial_autoclave') {
    return {
      processMode: String(p.mode || 'sterilization') === 'growth' ? 'growth' : 'sterilization',
      autoclaveTempC: Number(p.sterilTempC) || 121.1,
      d121Min: Number(p.dValue121Min) || 1.5,
      zTempC: Number(p.zValueC) || 10,
      initialLog10Cfu: Number(p.initialBioburdenLog) || 4,
      tempC: 37,
      mediumPh: 7.0,
      muMaxPerHr: 1.2,
      substrateInitialGL: 5.0,
      lagDurationHr: 1.5,
      carryingCapLog10: 9.5
    };
  }

  return p;
}

function roundTo(val: number, decimals = 2): number {
  const factor = Math.pow(10, decimals);
  return Math.round(val * factor) / factor;
}

export function runPracticalSimulation(
  spec: PracticalSimulationSpec,
  rawParams: Record<string, unknown> = {}
): SimulationExecutionResult {
  const { clamped, warnings } = clampSimParams(spec, rawParams);
  const now = Date.now();

  // -------------------------------------------------------------------------
  // A. P3 ENGINE BRIDGED SIMULATIONS (6 core quantitative dynamic models)
  // -------------------------------------------------------------------------
  if (spec.p3ExperimentId) {
    const p3Exp = findP3Experiment(spec.p3ExperimentId);
    if (p3Exp) {
      const p3Params = buildP3MappedParams(spec, clamped);
      const { snapshot } = runSimulationToCompletion(p3Exp, p3Params);
      const allWarnings = [...warnings, ...snapshot.warnings.map((w) => w.message)];

      if (spec.id === 'sim_bp111p_acid_base_nh4cl') {
        const va = Number(clamped.analyteVolMl) || 25;
        const ca = Number(clamped.analyteConcM) || 0.1;
        const cb = Number(clamped.titrantConcM) || 0.1;
        const ve = roundTo((ca * va) / cb, 2);
        const phCurve = snapshot.seriesHistory.ph_curve || [];
        const eqPt = phCurve.reduce(
          (best, pt) => (Math.abs(pt.x - ve) < Math.abs(best.x - ve) ? pt : best),
          phCurve[0] || { x: ve, y: 7.0 }
        );
        const halfEqPt = phCurve.reduce(
          (best, pt) => (Math.abs(pt.x - ve / 2) < Math.abs(best.x - ve / 2) ? pt : best),
          phCurve[0] || { x: ve / 2, y: 4.76 }
        );
        const pH_eq = roundTo(eqPt.y, 2);
        const metrics: SimulationMetricReadout[] = [
          { key: 've', label: 'Equivalence Volume (Ve)', value: `${ve.toFixed(2)} mL`, numericValue: ve, unit: 'mL', tone: ve > 50 ? 'warn' : 'good' },
          { key: 'phEq', label: 'Equivalence pH', value: pH_eq.toFixed(2), numericValue: pH_eq, tone: 'neutral' },
          { key: 'phHalf', label: 'Half-Eq pH (½ Ve)', value: halfEqPt.y.toFixed(2), numericValue: roundTo(halfEqPt.y, 2), tone: 'neutral' },
          { key: 'cb', label: 'Burette Titrant Cb', value: `${cb.toFixed(2)} M`, numericValue: cb, unit: 'M', tone: 'neutral' }
        ];
        const observationRows: SimulationObservationRow[] = [
          {
            id: 'sim_titration_initial',
            label: 'Initial Analyte Flask (V = 0.0 mL)',
            origin: 'simulated',
            values: { Vol_mL: 0, pH: roundTo(phCurve[0]?.y ?? 2.88, 2), Region: 'Initial Dissociation' },
            units: { Vol_mL: 'mL', pH: '' }
          },
          {
            id: 'sim_titration_half',
            label: `Half-Equivalence Zone (V ≈ ${(ve / 2).toFixed(2)} mL)`,
            origin: 'simulated',
            values: { Vol_mL: roundTo(ve / 2, 2), pH: roundTo(halfEqPt.y, 2), Region: 'Buffer Plateau (pH ≈ pKa)' },
            units: { Vol_mL: 'mL', pH: '' }
          },
          {
            id: 'sim_titration_eq',
            label: `Observed Endpoint / Inflection (Ve = ${ve.toFixed(2)} mL)`,
            origin: 'simulated',
            values: { Vol_mL: ve, pH: pH_eq, Region: 'Stoichiometric Equivalence' },
            units: { Vol_mL: 'mL', pH: '' }
          }
        ];
        return {
          simulationId: spec.id,
          executedAt: now,
          clampedParams: clamped,
          warnings: allWarnings,
          metrics,
          statusHeadline: `Equivalence reached at Ve = ${ve.toFixed(2)} mL (pH ${pH_eq.toFixed(2)}) for ${va} mL analyte vs ${cb.toFixed(2)} M titrant.`,
          observationRows,
          seriesHistory: snapshot.seriesHistory,
          visualState: { ...snapshot.visualState, equivalenceVolMl: ve, buretteVolMl: ve, ph: pH_eq },
          p3SnapshotMetrics: { ve, pH_eq, halfEqPh: roundTo(halfEqPt.y, 2) }
        };
      }

      if (spec.id === 'sim_fick_diffusion_franz') {
        const jss = Number(snapshot.metrics.fluxUgCm2Hr) || 0;
        const tLag = Number(snapshot.metrics.lagTimeMin) || 0;
        const pEff = Number(snapshot.metrics.permeabilityCmHr) || 0;
        const qFinal = Number(snapshot.metrics.cumulativeMg) || 0;
        const curve = snapshot.seriesHistory.cumulative_mg || [];
        const pt60 = curve.find((pt) => pt.x >= 60)?.y ?? qFinal * 0.25;
        const pt120 = curve.find((pt) => pt.x >= 120)?.y ?? qFinal * 0.5;
        return {
          simulationId: spec.id,
          executedAt: now,
          clampedParams: clamped,
          warnings: allWarnings,
          metrics: [
            { key: 'flux', label: 'Steady-State Flux (Jss)', value: `${jss.toFixed(1)} µg/cm²/h`, numericValue: roundTo(jss, 2), unit: 'µg/cm²/h', tone: 'good' },
            { key: 'lag', label: 'Diffusion Lag Time (t_lag)', value: `${tLag.toFixed(2)} min`, numericValue: roundTo(tLag, 2), unit: 'min', tone: 'neutral' },
            { key: 'peff', label: 'Permeability (P_eff)', value: `${pEff.toFixed(4)} cm/h`, numericValue: roundTo(pEff, 4), unit: 'cm/h', tone: 'neutral' },
            { key: 'q240', label: 'Cumulative Q(240 min)', value: `${qFinal.toFixed(2)} mg`, numericValue: roundTo(qFinal, 2), unit: 'mg', tone: 'neutral' }
          ],
          statusHeadline: `Fickian flux Jss = ${jss.toFixed(1)} µg/cm²/h established after transient lag time t_lag = ${tLag.toFixed(2)} min.`,
          observationRows: [
            { id: 'sim_fick_60', label: 'Franz Receptor Sample (60 min)', origin: 'simulated', values: { Time_min: 60, Cumulative_Q_mg: roundTo(pt60, 3), Flux_Jss: roundTo(jss, 1) }, units: { Time_min: 'min', Cumulative_Q_mg: 'mg', Flux_Jss: 'µg/cm²/h' } },
            { id: 'sim_fick_120', label: 'Franz Receptor Sample (120 min)', origin: 'simulated', values: { Time_min: 120, Cumulative_Q_mg: roundTo(pt120, 3), Flux_Jss: roundTo(jss, 1) }, units: { Time_min: 'min', Cumulative_Q_mg: 'mg', Flux_Jss: 'µg/cm²/h' } },
            { id: 'sim_fick_240', label: 'Franz Receptor Final (240 min)', origin: 'simulated', values: { Time_min: 240, Cumulative_Q_mg: roundTo(qFinal, 3), Lag_min: roundTo(tLag, 2) }, units: { Time_min: 'min', Cumulative_Q_mg: 'mg', Lag_min: 'min' } }
          ],
          seriesHistory: snapshot.seriesHistory,
          visualState: snapshot.visualState,
          p3SnapshotMetrics: { fluxUgCm2Hr: jss, lagTimeMin: tLag, cumulativeMg: qFinal }
        };
      }

      if (spec.id === 'sim_usp2_dissolution') {
        const pct = Number(snapshot.metrics.pctDissolved) || 0;
        const dose = Number(clamped.doseMg) || 500;
        const vol = Number(clamped.volumeMl) || 900;
        const cs = Number(clamped.solubilityMgMl) || 1.2;
        const satPct = roundTo(((dose / vol) / cs) * 100, 2);
        const curve = snapshot.seriesHistory.pct_dissolved || [];
        const q15 = curve.find((c) => c.x >= 15)?.y ?? pct;
        const q30 = curve.find((c) => c.x >= 30)?.y ?? pct;
        const q45 = curve.find((c) => c.x >= 45)?.y ?? pct;
        const sinkPass = satPct <= 33.33;
        return {
          simulationId: spec.id,
          executedAt: now,
          clampedParams: clamped,
          warnings: allWarnings,
          metrics: [
            { key: 'q45', label: 'Dissolved at 45 min (Q45)', value: `${q45.toFixed(1)}%`, numericValue: roundTo(q45, 1), unit: '%', tone: q45 >= 80 ? 'good' : 'warn' },
            { key: 'sat', label: 'Medium Saturation Ratio', value: `${satPct.toFixed(1)}%`, numericValue: satPct, unit: '%', tone: sinkPass ? 'good' : 'bad' },
            { key: 't50', label: 't50% Release Time', value: typeof snapshot.metrics.t50 === 'number' ? `${snapshot.metrics.t50.toFixed(1)} min` : String(snapshot.metrics.t50 || 'Pending'), tone: 'neutral' },
            { key: 't80', label: 't80% (Q80) Time', value: typeof snapshot.metrics.t80 === 'number' ? `${snapshot.metrics.t80.toFixed(1)} min` : String(snapshot.metrics.t80 || 'Pending'), tone: typeof snapshot.metrics.t80 === 'number' && snapshot.metrics.t80 <= 45 ? 'good' : 'warn' }
          ],
          statusHeadline: `${q45.toFixed(1)}% dissolved by 45 min. Theoretical max medium saturation = ${satPct.toFixed(1)}% (${sinkPass ? 'Sink Maintained ≤ 33.3%' : 'Non-Sink Risk > 33.3%'}).`,
          observationRows: [
            { id: 'sim_diss_15', label: 'USP II Sample @ 15 min', origin: 'simulated', values: { Time_min: 15, Q_pct: roundTo(q15, 1) }, units: { Time_min: 'min', Q_pct: '%' } },
            { id: 'sim_diss_30', label: 'USP II Sample @ 30 min', origin: 'simulated', values: { Time_min: 30, Q_pct: roundTo(q30, 1) }, units: { Time_min: 'min', Q_pct: '%' } },
            { id: 'sim_diss_45', label: 'USP II Spec Point @ 45 min', origin: 'simulated', values: { Time_min: 45, Q_pct: roundTo(q45, 1), Max_Sat_pct: satPct }, units: { Time_min: 'min', Q_pct: '%', Max_Sat_pct: '%' } }
          ],
          seriesHistory: snapshot.seriesHistory,
          visualState: snapshot.visualState,
          p3SnapshotMetrics: { q45, satPct }
        };
      }

      if (spec.id === 'sim_one_compartment_pk') {
        const cmax = Number(snapshot.metrics.cMaxObserved) || 0;
        const tmax = Number(snapshot.metrics.tMaxObserved) || 0;
        const t12 = Number(snapshot.metrics.halfLifeHr) || 0;
        const auc = Number(snapshot.metrics.auc0T) || 0;
        const vd = Number(clamped.vdLiters) || 35;
        const cl = Number(clamped.clLitersPerHr) || 5.0;
        const exactT12 = roundTo((0.6931 * vd) / cl, 2);
        return {
          simulationId: spec.id,
          executedAt: now,
          clampedParams: clamped,
          warnings: allWarnings,
          metrics: [
            { key: 'cmax', label: 'Peak Plasma Cmax', value: `${cmax.toFixed(2)} mg/L`, numericValue: roundTo(cmax, 2), unit: 'mg/L', tone: cmax > 18 ? 'bad' : cmax >= 4 ? 'good' : 'warn' },
            { key: 'tmax', label: 'Time to Peak Tmax', value: `${tmax.toFixed(2)} h`, numericValue: roundTo(tmax, 2), unit: 'h', tone: 'neutral' },
            { key: 't12', label: 'Elimination Half-Life t1/2', value: `${t12.toFixed(2)} h`, numericValue: exactT12, unit: 'h', tone: 'neutral' },
            { key: 'auc', label: 'Cumulative AUC0–36h', value: `${auc.toFixed(1)} mg·h/L`, numericValue: roundTo(auc, 1), unit: 'mg·h/L', tone: 'good' }
          ],
          statusHeadline: `1-Compartment PK (${String(clamped.route)}): Cmax = ${cmax.toFixed(2)} mg/L at ${tmax.toFixed(1)} h, t1/2 = ${exactT12.toFixed(2)} h.`,
          observationRows: [
            { id: 'sim_pk_peak', label: 'Peak Concentration Telemetry', origin: 'simulated', values: { Cmax_mg_L: roundTo(cmax, 2), Tmax_h: roundTo(tmax, 2), t_half_h: exactT12 }, units: { Cmax_mg_L: 'mg/L', Tmax_h: 'h', t_half_h: 'h' } },
            { id: 'sim_pk_auc', label: '36-Hour Exposure Integration', origin: 'simulated', values: { AUC_0_36: roundTo(auc, 1), CL_L_h: cl, Vd_L: vd }, units: { AUC_0_36: 'mg·h/L', CL_L_h: 'L/h', Vd_L: 'L' } }
          ],
          seriesHistory: snapshot.seriesHistory,
          visualState: snapshot.visualState,
          p3SnapshotMetrics: { cmax, tmax, t12: exactT12, auc }
        };
      }

      if (spec.id === 'sim_cardiac_hemodynamics') {
        const co = Number(snapshot.metrics.cardiacOutput) || 5.0;
        const sv = Number(snapshot.metrics.strokeVolume) || 70;
        const sbp = Number(snapshot.visualState.sbpMmHg) || 120;
        const dbp = Number(snapshot.visualState.dbpMmHg) || 80;
        const mapWindkessel = roundTo(dbp + (sbp - dbp) / 3, 2);
        const pp = roundTo(sbp - dbp, 1);
        return {
          simulationId: spec.id,
          executedAt: now,
          clampedParams: clamped,
          warnings: allWarnings,
          metrics: [
            { key: 'bp', label: 'Arterial BP (SBP / DBP)', value: `${sbp.toFixed(0)} / ${dbp.toFixed(0)} mmHg`, unit: 'mmHg', tone: sbp >= 140 || dbp >= 90 ? 'warn' : 'good' },
            { key: 'map', label: 'Mean Arterial Pressure (MAP)', value: `${mapWindkessel.toFixed(1)} mmHg`, numericValue: mapWindkessel, unit: 'mmHg', tone: mapWindkessel > 110 ? 'warn' : 'good' },
            { key: 'co', label: 'Cardiac Output (CO)', value: `${co.toFixed(2)} L/min`, numericValue: roundTo(co, 2), unit: 'L/min', tone: 'neutral' },
            { key: 'sv', label: 'Stroke Volume / Pulse Press.', value: `${sv.toFixed(1)} mL (PP ${pp.toFixed(0)})`, numericValue: roundTo(sv, 1), unit: 'mL', tone: 'neutral' }
          ],
          statusHeadline: `BP = ${sbp.toFixed(0)}/${dbp.toFixed(0)} mmHg (MAP ${mapWindkessel.toFixed(1)} mmHg), Cardiac Output = ${co.toFixed(2)} L/min.`,
          observationRows: [
            { id: 'sim_card_1', label: 'Windkessel Arterial Waveform Summary', origin: 'simulated', values: { SBP_mmHg: roundTo(sbp, 1), DBP_mmHg: roundTo(dbp, 1), MAP_mmHg: mapWindkessel, CO_L_min: roundTo(co, 2) }, units: { SBP_mmHg: 'mmHg', DBP_mmHg: 'mmHg', MAP_mmHg: 'mmHg', CO_L_min: 'L/min' } }
          ],
          seriesHistory: snapshot.seriesHistory,
          visualState: snapshot.visualState,
          p3SnapshotMetrics: { sbp: roundTo(sbp, 1), dbp: roundTo(dbp, 1), map: mapWindkessel, co }
        };
      }

      if (spec.id === 'sim_microbial_autoclave') {
        const mode = String(clamped.mode || 'sterilization');
        const tSter = Number(clamped.sterilTempC) || 121.1;
        const d121 = Number(clamped.dValue121Min) || 1.5;
        const z = Number(clamped.zValueC) || 10;
        const n0 = Number(clamped.initialBioburdenLog) || 4;
        const dT = roundTo(d121 * Math.pow(10, (121.1 - tSter) / z), 3);
        const salTime = roundTo((n0 + 6) * dT, 2);
        const finalLog = Number(snapshot.metrics.log10Viable) || 0;
        return {
          simulationId: spec.id,
          executedAt: now,
          clampedParams: clamped,
          warnings: allWarnings,
          metrics: [
            { key: 'dt', label: 'Thermal D(T) Value', value: `${dT.toFixed(3)} min`, numericValue: dT, unit: 'min', tone: 'neutral' },
            { key: 'sal', label: 'Required Time for SAL 10⁻⁶', value: `${salTime.toFixed(1)} min`, numericValue: salTime, unit: 'min', tone: salTime <= 20 ? 'good' : 'warn' },
            { key: 'finalLog', label: 'End-of-Run log10 CFU', value: `${finalLog.toFixed(2)}`, numericValue: roundTo(finalLog, 2), unit: 'log10', tone: mode === 'sterilization' ? (finalLog <= -6 ? 'good' : 'bad') : 'neutral' },
            { key: 'status', label: 'Cycle Status', value: String(snapshot.metrics.phaseState || snapshot.phaseLabel), tone: mode === 'sterilization' && finalLog <= -6 ? 'good' : 'warn' }
          ],
          statusHeadline:
            mode === 'sterilization'
              ? `At ${tSter.toFixed(1)} °C, D(T) = ${dT.toFixed(2)} min → ${salTime.toFixed(1)} min required to reach SAL 10⁻⁶ from 10^${n0} bioburden.`
              : `Broth culture Monod growth run completed at 37 °C reaching 10^${finalLog.toFixed(2)} CFU/mL.`,
          observationRows: [
            { id: 'sim_autoclave_row', label: mode === 'sterilization' ? `Autoclave Cycle @ ${tSter.toFixed(1)} °C` : 'Batch Growth Endpoint', origin: 'simulated', values: { Temp_C: tSter, D_T_min: dT, SAL_Time_min: salTime, Final_log10: roundTo(finalLog, 2) }, units: { Temp_C: '°C', D_T_min: 'min', SAL_Time_min: 'min', Final_log10: 'log10' } }
          ],
          seriesHistory: snapshot.seriesHistory,
          visualState: snapshot.visualState,
          p3SnapshotMetrics: { dT, salTime, finalLog }
        };
      }
    }
  }

  // -------------------------------------------------------------------------
  // B. SPECIALIZED BENCH SIMULATIONS (19 Pharmaceutical Sciences Models)
  // -------------------------------------------------------------------------
  switch (spec.id) {
    case 'sim_edta_calcium_gluconate': {
      const m = Number(clamped.sampleMassG) || 0.5;
      const molarity = Number(clamped.edtaMolarity) || 0.05;
      const truePurity = Number(clamped.samplePurityTruePct) || 99.2;
      const ph = Number(clamped.bufferPh) || 10;
      const eqFactor = 0.02242; // g per mL of 0.05 M EDTA
      const titerMl = roundTo((truePurity * m * (0.05 / molarity)) / (eqFactor * 100), 2);
      const localWarnings = [...warnings];
      if (ph < 9.5) {
        localWarnings.push('Buffer pH < 9.5 destabilizes Eriochrome Black T / Mg-EDTA complexation; IP specifies alkaline pH 10 NH3–NH4Cl buffer.');
      }
      const inIpSpec = truePurity >= 98.0 && truePurity <= 102.0;
      const curve: SimulationSeriesPoint[] = Array.from({ length: 16 }, (_, idx) => {
        const v = roundTo((titerMl * 1.3 * idx) / 15, 2);
        const pCa = v < titerMl ? 3.2 + 2.5 * (v / Math.max(0.1, titerMl)) : 8.5 + 1.8 * Math.min(1, (v - titerMl) / 3);
        return { x: v, y: roundTo(pCa, 2) };
      });
      return {
        simulationId: spec.id,
        executedAt: now,
        clampedParams: clamped,
        warnings: localWarnings,
        metrics: [
          { key: 'titer', label: 'Observed EDTA Titer (V)', value: `${titerMl.toFixed(2)} mL`, numericValue: titerMl, unit: 'mL', tone: 'good' },
          { key: 'ph', label: 'Alkaline Buffer pH', value: `${ph.toFixed(1)}`, numericValue: ph, tone: ph >= 9.5 && ph <= 10.5 ? 'good' : 'warn' },
          { key: 'endpoint', label: 'Indicator Shift', value: ph >= 9.5 ? 'Wine-Red → Pure Blue' : 'Sluggish / Premature Endpoint', tone: ph >= 9.5 ? 'good' : 'bad' },
          { key: 'spec', label: 'IP Spec Status (98–102%)', value: inIpSpec ? 'Within IP Limits' : 'Outside IP Spec', tone: inIpSpec ? 'good' : 'warn' }
        ],
        statusHeadline: `Wine-red → sky-blue endpoint reached at V = ${titerMl.toFixed(2)} mL of ${molarity.toFixed(3)} M EDTA (sample ${m.toFixed(2)} g).`,
        observationRows: [
          { id: 'obs_edta', label: 'Complexometric Mg-EDTA Replacement Titer', origin: 'simulated', values: { Sample_g: m, EDTA_M: molarity, Titer_mL: titerMl, Buffer_pH: ph }, units: { Sample_g: 'g', EDTA_M: 'M', Titer_mL: 'mL' } }
        ],
        seriesHistory: { pCa_curve: curve },
        visualState: { titerMl, bufferPh: ph, endpointColor: ph >= 9.5 ? '#2563eb' : '#9333ea', initialColor: '#be123c' }
      };
    }

    case 'sim_volhard_nacl': {
      const m = Number(clamped.naclMassG) || 0.15;
      const vAg = Number(clamped.agVolMl) || 40;
      const truePurity = Number(clamped.truePurityPct) || 99.4;
      const coated = String(clamped.coatAgCl || 'coated') === 'coated';
      const netAgMl = (truePurity * m) / (0.005844 * 100);
      const rawVscn = Math.max(0.5, vAg - netAgMl);
      // Uncoated AgCl reacts slightly with SCN- inflating V_SCN by ~2.2%
      const vScn = roundTo(coated ? rawVscn : rawVscn * 1.045, 2);
      const localWarnings = [...warnings];
      if (!coated) {
        localWarnings.push('Critical Error: AgCl precipitate was NOT coated/filtered! SCN⁻ reacted with solid AgCl, inflating V_SCN and under-reporting % NaCl.');
      }
      if (vAg <= netAgMl + 1) {
        localWarnings.push('Warning: Excess AgNO3 margin is dangerously narrow (< 1 mL). Add 40–50 mL 0.1 M AgNO3.');
      }
      return {
        simulationId: spec.id,
        executedAt: now,
        clampedParams: clamped,
        warnings: localWarnings,
        metrics: [
          { key: 'vAg', label: 'Total 0.1 M AgNO3 Added', value: `${vAg.toFixed(1)} mL`, numericValue: vAg, unit: 'mL', tone: 'neutral' },
          { key: 'vScn', label: 'Back-Titer 0.1 M NH4SCN', value: `${vScn.toFixed(2)} mL`, numericValue: vScn, unit: 'mL', tone: coated ? 'good' : 'bad' },
          { key: 'netMl', label: 'Net Consumed AgNO3', value: `${(vAg - vScn).toFixed(2)} mL`, numericValue: roundTo(vAg - vScn, 2), unit: 'mL', tone: 'neutral' },
          { key: 'agcl', label: 'AgCl Protection', value: coated ? 'Nitrobenzene Coated' : 'Uncoated (Side-Reaction Error)', tone: coated ? 'good' : 'bad' }
        ],
        statusHeadline: `Back-titrated excess Ag+ with ${vScn.toFixed(2)} mL NH4SCN to permanent ferric thiocyanate reddish-brown endpoint.`,
        observationRows: [
          { id: 'obs_volhard', label: 'Volhard Back-Titration Bench Log', origin: 'simulated', values: { NaCl_g: m, V_AgNO3_mL: vAg, V_NH4SCN_mL: vScn, Protection: coated ? 'Coated' : 'Omitted' }, units: { NaCl_g: 'g', V_AgNO3_mL: 'mL', V_NH4SCN_mL: 'mL' } }
        ],
        visualState: { vAg, vScn, coated, precipitateColor: coated ? '#f8fafc' : '#fde68a', supernatantColor: '#b45309' }
      };
    }

    case 'sim_uv_beer_lambert': {
      const cuvette = String(clamped.cuvetteType || 'quartz');
      const wl = Number(clamped.wavelengthNm) || 257;
      const absTrue = Number(clamped.unknownAbs) || 0.572;
      const df = Number(clamped.dilutionFactor) || 50000;
      const localWarnings = [...warnings];
      if (cuvette === 'glass') {
        localWarnings.push('Error: Borosilicate glass cuvettes strongly absorb UV radiation below 320 nm, corrupting 257 nm Paracetamol measurement!');
      }
      if (Math.abs(wl - 257) > 3) {
        localWarnings.push(`Wavelength ${wl} nm is off λmax (257 nm); sensitivity drops off the Paracetamol chromophore peak.`);
      }
      const peakFactor = Math.exp(-Math.pow((wl - 257) / 14, 2));
      const measuredAbs = roundTo(cuvette === 'glass' ? 2.45 : absTrue * peakFactor, 3);
      const specSeries: SimulationSeriesPoint[] = [];
      for (let lambda = 220; lambda <= 300; lambda += 4) {
        const shape = measuredAbs * Math.exp(-Math.pow((lambda - 257) / 14, 2));
        specSeries.push({ x: lambda, y: roundTo(shape, 3) });
      }
      return {
        simulationId: spec.id,
        executedAt: now,
        clampedParams: clamped,
        warnings: localWarnings,
        metrics: [
          { key: 'abs', label: `Measured Absorbance (${wl} nm)`, value: `${measuredAbs.toFixed(3)} AU`, numericValue: measuredAbs, unit: 'AU', tone: cuvette === 'quartz' && measuredAbs >= 0.2 && measuredAbs <= 0.8 ? 'good' : 'bad' },
          { key: 'cuvette', label: 'Optical Cell', value: cuvette === 'quartz' ? 'Quartz (UV-Transparent)' : 'Glass (Blocked <320 nm)', tone: cuvette === 'quartz' ? 'good' : 'bad' },
          { key: 'a1pct', label: 'IP Specific A(1%, 1 cm)', value: '715', numericValue: 715, tone: 'neutral' },
          { key: 'df', label: 'Dilution Factor', value: `${df.toLocaleString()}×`, numericValue: df, tone: 'neutral' }
        ],
        statusHeadline: `UV readout A(${wl} nm) = ${measuredAbs.toFixed(3)} AU in ${cuvette} cuvette (optimal Beer–Lambert band 0.20–0.80 AU).`,
        observationRows: [
          { id: 'obs_uv', label: 'UV-Vis Spectrophotometer Readout', origin: 'simulated', values: { Wavelength_nm: wl, Cuvette: cuvette, Absorbance_AU: measuredAbs, Dilution: df }, units: { Wavelength_nm: 'nm', Absorbance_AU: 'AU' } }
        ],
        seriesHistory: { uv_spectrum: specSeries },
        visualState: { wavelengthNm: wl, absorbance: measuredAbs, cuvette }
      };
    }

    case 'sim_arsenic_gutzeit_ip': {
      const m = Number(clamped.sampleMassG) || 5;
      const ppm = Number(clamped.sampleArsenicPpm) || 1.4;
      const scrubber = String(clamped.scrubberStatus || 'present') === 'present';
      const limitPpm = roundTo(10 / m, 2);
      const stainPct = roundTo((ppm / limitPpm) * 100, 1);
      const localWarnings = [...warnings];
      if (!scrubber) {
        localWarnings.push('False Positive Alert: Omitting lead acetate cotton wool allows H2S gas to blacken HgCl2 paper, invalidating the IP Arsenic Limit Test!');
      }
      const pass = scrubber && ppm <= limitPpm;
      return {
        simulationId: spec.id,
        executedAt: now,
        clampedParams: clamped,
        warnings: localWarnings,
        metrics: [
          { key: 'limit', label: 'Specified IP Pass Limit', value: `${limitPpm.toFixed(2)} ppm`, numericValue: limitPpm, unit: 'ppm', tone: 'neutral' },
          { key: 'stain', label: 'Test Stain vs Standard', value: scrubber ? `${stainPct.toFixed(0)}% of standard` : 'Blackened (H2S Interference)', numericValue: stainPct, unit: '%', tone: pass ? 'good' : 'bad' },
          { key: 'verdict', label: 'Pharmacopoeial Verdict', value: pass ? 'PASS (Lighter than Standard)' : 'FAIL / INVALID', tone: pass ? 'good' : 'bad' }
        ],
        statusHeadline: `HgCl2 paper stain intensity ${scrubber ? `${stainPct.toFixed(0)}% of 10 µg As standard` : 'blackened by H2S'}.`,
        observationRows: [
          { id: 'obs_arsenic', label: 'Gutzeit Apparatus Stain Comparison', origin: 'simulated', values: { Sample_g: m, Std_As_ug: 10, Stain_vs_Std_pct: stainPct, H2S_Scrubber: scrubber ? 'Present' : 'Omitted' }, units: { Sample_g: 'g', Std_As_ug: 'µg', Stain_vs_Std_pct: '%' } }
        ],
        visualState: { stainIntensityPct: scrubber ? Math.min(160, stainPct) : 150, scrubberPresent: scrubber, standardIntensityPct: 100 }
      };
    }

    case 'sim_chloride_limit_ip': {
      const m = Number(clamped.sampleMassG) || 1;
      const clPpm = Number(clamped.sampleClPpm) || 180;
      const limitPpm = roundTo(250 / m, 1);
      const ratio = roundTo(clPpm / limitPpm, 2);
      const pass = clPpm <= limitPpm;
      return {
        simulationId: spec.id,
        executedAt: now,
        clampedParams: clamped,
        warnings,
        metrics: [
          { key: 'limit', label: 'IP Chloride Limit', value: `${limitPpm.toFixed(1)} ppm`, numericValue: limitPpm, unit: 'ppm', tone: 'neutral' },
          { key: 'ratio', label: 'Test / Standard Opalescence', value: `${ratio.toFixed(2)}× standard`, numericValue: ratio, tone: pass ? 'good' : 'bad' },
          { key: 'verdict', label: 'Nessler Comparison Verdict', value: pass ? 'PASS (Less Opalescent)' : 'FAIL (More Opalescent)', tone: pass ? 'good' : 'bad' }
        ],
        statusHeadline: `Nessler tube test opalescence is ${ratio.toFixed(2)}× the 250 µg Cl⁻ IP standard (${pass ? 'PASS' : 'FAIL'}).`,
        observationRows: [
          { id: 'obs_chloride', label: 'Nessler Cylinder Opalescence Readout', origin: 'simulated', values: { Sample_g: m, Std_Cl_ug: 250, Test_Cl_ppm: clPpm, Opalescence_Ratio: ratio }, units: { Sample_g: 'g', Std_Cl_ug: 'µg', Test_Cl_ppm: 'ppm' } }
        ],
        visualState: { testTurbidity: Math.min(1.6, ratio), stdTurbidity: 1.0, pass }
      };
    }

    case 'sim_potash_alum_prep': {
      const mK = Number(clamped.massK2SO4G) || 5;
      const mAl = Number(clamped.massAl2SO4G) || 20;
      const chillC = Number(clamped.chillTempC) || 10;
      const nK = mK / 174.26;
      const nAl = mAl / 630.39;
      const limiting = nK <= nAl ? 'K2SO4' : 'Al2(SO4)3·16H2O';
      const theoreticalG = roundTo(2 * Math.min(nK, nAl) * 474.39, 2);
      // Lower chill temperature minimizes solubility loss of alum crystals (~10% at 10C vs ~28% at 25C)
      const recoveryFrac = Math.min(0.92, Math.max(0.62, 0.91 - Math.max(0, chillC - 2) * 0.011));
      const actualG = roundTo(theoreticalG * recoveryFrac, 2);
      const yieldPct = roundTo((actualG / theoreticalG) * 100, 1);
      return {
        simulationId: spec.id,
        executedAt: now,
        clampedParams: clamped,
        warnings,
        metrics: [
          { key: 'limiting', label: 'Limiting Reagent', value: limiting, tone: 'neutral' },
          { key: 'theo', label: 'Theoretical Yield', value: `${theoreticalG.toFixed(2)} g`, numericValue: theoreticalG, unit: 'g', tone: 'neutral' },
          { key: 'actual', label: 'Recovered Dry Crystals', value: `${actualG.toFixed(2)} g`, numericValue: actualG, unit: 'g', tone: 'good' },
          { key: 'pct', label: 'Practical Efficiency', value: `${yieldPct.toFixed(1)}%`, numericValue: yieldPct, unit: '%', tone: yieldPct >= 75 ? 'good' : 'warn' }
        ],
        statusHeadline: `Limiting reagent ${limiting} predicts ${theoreticalG.toFixed(2)} g; chilled at ${chillC} °C recovered ${actualG.toFixed(2)} g octahedral crystals.`,
        observationRows: [
          { id: 'obs_alum', label: 'Stoichiometric Crystallization Balance', origin: 'simulated', values: { K2SO4_g: mK, Al2SO4_g: mAl, Theoretical_g: theoreticalG, Actual_g: actualG }, units: { K2SO4_g: 'g', Al2SO4_g: 'g', Theoretical_g: 'g', Actual_g: 'g' } }
        ],
        visualState: { theoreticalG, actualG, chillC, crystalFill: recoveryFrac }
      };
    }

    case 'sim_organic_qualitative': {
      const sample = String(clamped.unknownSample || 'sample_benzoic_acid');
      const diazoT = Number(clamped.diazotizeTempC) || 5;
      const localWarnings = [...warnings];
      if (sample === 'sample_aniline' && diazoT > 8) {
        localWarnings.push(`Temperature ${diazoT} °C exceeds 0–5 °C! Diazonium salt hydrolyzes into phenol + N2 gas, weakening scarlet azo dye test.`);
      }
      const profiles: Record<string, { code: number; group: string; naHco3: string; feCl3: string; tollens: string; azo: string; mpBp: string }> = {
        sample_benzoic_acid: { code: 1, group: 'Carboxylic Acid (Ar-COOH)', naHco3: 'Brisk CO2 Effervescence (+)', feCl3: 'Buff Precipitate (-)', tollens: 'Negative (-)', azo: 'Negative (-)', mpBp: 'm.p. 122 °C' },
        sample_phenol: { code: 2, group: 'Phenolic Hydroxyl (Ar-OH)', naHco3: 'No Effervescence (-)', feCl3: 'Deep Violet Complex (+)', tollens: 'Negative (-)', azo: 'Negative (-)', mpBp: 'm.p. 41 °C' },
        sample_benzaldehyde: { code: 3, group: 'Aldehyde (Ar-CHO)', naHco3: 'Negative (-)', feCl3: 'Negative (-)', tollens: 'Silver Mirror (+)', azo: 'Negative (-)', mpBp: 'b.p. 179 °C' },
        sample_aniline: { code: 4, group: 'Primary Aromatic Amine (Ar-NH2)', naHco3: 'Negative (-)', feCl3: 'Negative (-)', tollens: 'Negative (-)', azo: diazoT <= 8 ? 'Scarlet Red Azo Dye (+)' : 'Decomposed Brown (Temp > 5 °C)', mpBp: 'b.p. 184 °C' }
      };
      const prof = profiles[sample] || profiles.sample_benzoic_acid;
      return {
        simulationId: spec.id,
        executedAt: now,
        clampedParams: clamped,
        warnings: localWarnings,
        metrics: [
          { key: 'nahco3', label: 'NaHCO3 Test', value: prof.naHco3, tone: prof.code === 1 ? 'good' : 'neutral' },
          { key: 'fecl3', label: 'Neutral FeCl3 Test', value: prof.feCl3, tone: prof.code === 2 ? 'good' : 'neutral' },
          { key: 'tollens', label: 'Tollens / Schiff Test', value: prof.tollens, tone: prof.code === 3 ? 'good' : 'neutral' },
          { key: 'azo', label: 'Diazotization + β-Naphthol', value: prof.azo, tone: prof.code === 4 ? (diazoT <= 8 ? 'good' : 'warn') : 'neutral' }
        ],
        statusHeadline: `Diagnostic reagent responses recorded (${prof.mpBp}). Identify the functional group class code (1–4) in Calculate.`,
        observationRows: [
          { id: 'obs_org', label: 'Organic Qualitative Diagnostic Matrix', origin: 'simulated', values: { NaHCO3: prof.naHco3, FeCl3: prof.feCl3, Tollens: prof.tollens, Azo_Dye: prof.azo, Constant: prof.mpBp }, units: {} }
        ],
        visualState: { sample, diazoT, code: prof.code }
      };
    }

    case 'sim_alligation_dilution': {
      const h = Number(clamped.highPct) || 95;
      const l = Number(clamped.lowPct) || 0;
      const t = Number(clamped.targetPct) || 70;
      const vTotal = Number(clamped.totalVolMl) || 500;
      const localWarnings = [...warnings];
      let vHigh = 0;
      let vLow = vTotal;
      if (t <= l || t >= h || h <= l) {
        localWarnings.push('Invalid alligation bounds: Target % (T) must lie strictly between Low % (L) and High % (H).');
      } else {
        vHigh = roundTo(((t - l) / (h - l)) * vTotal, 2);
        vLow = roundTo(vTotal - vHigh, 2);
      }
      const curve: SimulationSeriesPoint[] = [10, 25, 50, 75, 90].map((pct) => ({
        x: pct,
        y: pct > l && pct < h ? roundTo(((pct - l) / (h - l)) * vTotal, 1) : 0
      }));
      return {
        simulationId: spec.id,
        executedAt: now,
        clampedParams: clamped,
        warnings: localWarnings,
        metrics: [
          { key: 'partsHigh', label: 'High-Stock Parts (T − L)', value: `${roundTo(Math.max(0, t - l), 1)} parts`, numericValue: roundTo(Math.max(0, t - l), 1), tone: 'neutral' },
          { key: 'partsLow', label: 'Diluent Parts (H − T)', value: `${roundTo(Math.max(0, h - t), 1)} parts`, numericValue: roundTo(Math.max(0, h - t), 1), tone: 'neutral' },
          { key: 'vHigh', label: 'High Stock Volume (V_high)', value: `${vHigh.toFixed(1)} mL`, numericValue: vHigh, unit: 'mL', tone: 'good' },
          { key: 'vLow', label: 'Low Stock / Water (V_low)', value: `${vLow.toFixed(1)} mL`, numericValue: vLow, unit: 'mL', tone: 'good' }
        ],
        statusHeadline: `Alligation balance yields ${vHigh.toFixed(1)} mL of ${h}% stock + ${vLow.toFixed(1)} mL of ${l}% diluent → ${vTotal} mL @ ${t}%.`,
        observationRows: [
          { id: 'obs_allig', label: 'Alligation Alternate Mixing Proportions', origin: 'simulated', values: { H_pct: h, L_pct: l, Target_pct: t, V_high_mL: vHigh, V_low_mL: vLow }, units: { H_pct: '%', L_pct: '%', Target_pct: '%', V_high_mL: 'mL', V_low_mL: 'mL' } }
        ],
        seriesHistory: { alligation_curve: curve },
        visualState: { h, l, t, vTotal, vHigh, vLow }
      };
    }

    case 'sim_simple_syrup_ip': {
      const mSuc = Number(clamped.sucroseG) || 66.7;
      const mTot = Number(clamped.finalMassG) || 100;
      const temp = Number(clamped.heatingTempC) || 70;
      const pctWw = roundTo((mSuc / mTot) * 100, 2);
      // Empirical sucrose aqueous density correlation ~ 1 + 0.00469 * (%w/w)
      const sg = roundTo(0.998 + 0.00385 * pctWw + 0.0000132 * pctWw * pctWw, 3);
      const localWarnings = [...warnings];
      if (temp > 85) {
        localWarnings.push('Excessive heating (> 85 °C) promotes sucrose caramelization and inversion to glucose/fructose.');
      }
      if (pctWw < 65.0) {
        localWarnings.push('Concentration < 65% w/w fails to exert self-preserving osmotic pressure; microbial growth risk increases.');
      }
      return {
        simulationId: spec.id,
        executedAt: now,
        clampedParams: clamped,
        warnings: localWarnings,
        metrics: [
          { key: 'pct', label: 'Sucrose Strength', value: `${pctWw.toFixed(2)}% w/w`, numericValue: pctWw, unit: '% w/w', tone: pctWw >= 65 && pctWw <= 68 ? 'good' : 'warn' },
          { key: 'sg', label: 'Specific Gravity (20 °C)', value: `${sg.toFixed(3)}`, numericValue: sg, tone: sg >= 1.3 ? 'good' : 'warn' },
          { key: 'wv', label: 'Equivalent % w/v', value: `${roundTo(pctWw * sg, 1)}% w/v`, numericValue: roundTo(pctWw * sg, 1), unit: '% w/v', tone: 'neutral' },
          { key: 'pres', label: 'Self-Preservation', value: pctWw >= 65 ? 'Osmotically Self-Preserving' : 'Requires Preservative', tone: pctWw >= 65 ? 'good' : 'bad' }
        ],
        statusHeadline: `Syrup strength = ${pctWw.toFixed(2)}% w/w (SG ${sg.toFixed(3)}) compounded at ${temp} °C.`,
        observationRows: [
          { id: 'obs_syrup', label: 'Simple Syrup IP Hydrometer & Mass Check', origin: 'simulated', values: { Sucrose_g: mSuc, Total_g: mTot, Strength_ww: pctWw, Specific_Gravity: sg }, units: { Sucrose_g: 'g', Total_g: 'g', Strength_ww: '% w/w' } }
        ],
        visualState: { pctWw, sg, temp }
      };
    }

    case 'sim_suppository_dv': {
      const m = Number(clamped.mouldCapacityG) || 1.0;
      const n = Number(clamped.calcUnitsN) || 8;
      const d = Number(clamped.drugPerUnitG) || 0.3;
      const dv = Number(clamped.displacementVal) || 1.5;
      const meltT = Number(clamped.meltTempC) || 35;
      const totalDrug = roundTo(n * d, 2);
      const displacedBase = roundTo(totalDrug / dv, 2);
      const baseNeeded = roundTo(n * m - displacedBase, 2);
      const localWarnings = [...warnings];
      if (meltT > 40) {
        localWarnings.push('Overheating cocoa butter > 40 °C destroys β-polymorph crystal nuclei, lowering solidification point to metastable α/γ forms!');
      }
      if (baseNeeded <= 0) {
        localWarnings.push('Drug volume exceeds mould capacity! Reduce drug per unit or use larger mould.');
      }
      return {
        simulationId: spec.id,
        executedAt: now,
        clampedParams: clamped,
        warnings: localWarnings,
        metrics: [
          { key: 'drug', label: `Total Drug (${n} units)`, value: `${totalDrug.toFixed(2)} g`, numericValue: totalDrug, unit: 'g', tone: 'neutral' },
          { key: 'disp', label: 'Displaced Base Mass', value: `${displacedBase.toFixed(2)} g`, numericValue: displacedBase, unit: 'g', tone: 'neutral' },
          { key: 'base', label: 'Required Cocoa Butter', value: `${baseNeeded.toFixed(2)} g`, numericValue: baseNeeded, unit: 'g', tone: baseNeeded > 0 ? 'good' : 'bad' },
          { key: 'poly', label: 'Polymorph Stability', value: meltT <= 38 ? 'Stable β-Polymorph (34–35 °C)' : 'Polymorph Transition Risk', tone: meltT <= 38 ? 'good' : 'warn' }
        ],
        statusHeadline: `For ${n} × ${m} g moulds (${d} g API, DV ${dv}): Weigh ${totalDrug.toFixed(2)} g API + ${baseNeeded.toFixed(2)} g cocoa butter.`,
        observationRows: [
          { id: 'obs_supp', label: 'Suppository Mould Displacement Sheet', origin: 'simulated', values: { Units_N: n, Mould_g: m, Drug_g: totalDrug, DV: dv, Base_g: baseNeeded }, units: { Mould_g: 'g', Drug_g: 'g', Base_g: 'g' } }
        ],
        visualState: { n, m, d, dv, baseNeeded, meltT }
      };
    }

    case 'sim_stomatal_index': {
      const species = String(clamped.leafSpecies || 'cassia_senna');
      const habitat = String(clamped.habitatCondition || 'moderate');
      const baseData: Record<string, { label: string; S: number; E: number; refRange: string; type: string }> = {
        cassia_senna: { label: 'Cassia angustifolia (Indian Senna)', S: 38, E: 165, refRange: '17.0 – 20.0%', type: 'Paracytic (Rubiaceous)' },
        datura_stramonium: { label: 'Datura stramonium', S: 44, E: 162, refRange: '20.0 – 23.0%', type: 'Anisocytic (Cruciferous)' },
        digitalis_purpurea: { label: 'Digitalis purpurea', S: 26, E: 185, refRange: '11.0 – 14.0%', type: 'Anomocytic (Ranunculaceous)' }
      };
      const base = baseData[species] || baseData.cassia_senna;
      // Ecological invariance: shade_moist vs sunny_dry shifts Stomatal Number S & Epidermal E proportionally, leaving Index I nearly invariant!
      const scale = habitat === 'sunny_dry' ? 1.25 : habitat === 'shade_moist' ? 0.82 : 1.0;
      const sCount = Math.round(base.S * scale);
      const eCount = Math.round(base.E * scale);
      const idxPct = roundTo((sCount / (eCount + sCount)) * 100, 2);
      return {
        simulationId: spec.id,
        executedAt: now,
        clampedParams: clamped,
        warnings,
        metrics: [
          { key: 's', label: 'Stomata Count (S / mm²)', value: `${sCount}`, numericValue: sCount, unit: '/mm²', tone: 'neutral' },
          { key: 'e', label: 'Epidermal Cells (E / mm²)', value: `${eCount}`, numericValue: eCount, unit: '/mm²', tone: 'neutral' },
          { key: 'idx', label: 'Stomatal Index (I)', value: `${idxPct.toFixed(2)}%`, numericValue: idxPct, unit: '%', tone: 'good' },
          { key: 'type', label: 'Stomatal Architecture', value: base.type, tone: 'neutral' }
        ],
        statusHeadline: `${base.label} (${habitat}): S = ${sCount}/mm², E = ${eCount}/mm² → Stomatal Index I = ${idxPct.toFixed(2)}% (Ref: ${base.refRange}).`,
        observationRows: [
          { id: 'obs_stomata', label: '400× Camera Lucida Epidermal Field', origin: 'simulated', values: { Species: base.label, S_mm2: sCount, E_mm2: eCount, Stomatal_Index_pct: idxPct }, units: { S_mm2: '/mm²', E_mm2: '/mm²', Stomatal_Index_pct: '%' } }
        ],
        visualState: { species, habitat, sCount, eCount, idxPct }
      };
    }

    case 'sim_ash_extractive_qc': {
      const wDrug = Number(clamped.drugSampleG) || 2.0;
      const sandPct = Number(clamped.sandContamPct) || 0.5;
      const tempC = Number(clamped.ignitionTempC) || 450;
      const tareG = 18.42;
      const physiologicalAshPct = 4.9;
      const totalAshPct = roundTo(physiologicalAshPct + sandPct, 2);
      const netAshG = roundTo((wDrug * totalAshPct) / 100, 4);
      const postG = roundTo(tareG + netAshG, 4);
      const localWarnings = [...warnings];
      if (tempC > 550) {
        localWarnings.push('Ignition > 550 °C volatilizes alkali chlorides and alters calcium carbonate residues!');
      }
      if (sandPct > 1.5) {
        localWarnings.push('Adulteration Warning: Acid-insoluble siliceous matter exceeds typical IP limit (≤ 1.5%).');
      }
      return {
        simulationId: spec.id,
        executedAt: now,
        clampedParams: clamped,
        warnings: localWarnings,
        metrics: [
          { key: 'tare', label: 'Empty Crucible Tare', value: `${tareG.toFixed(2)} g`, numericValue: tareG, unit: 'g', tone: 'neutral' },
          { key: 'post', label: 'Post-Ignition Crucible', value: `${postG.toFixed(4)} g`, numericValue: postG, unit: 'g', tone: 'neutral' },
          { key: 'netAsh', label: 'Net Ash Residue', value: `${netAshG.toFixed(4)} g`, numericValue: netAshG, unit: 'g', tone: 'good' },
          { key: 'aia', label: 'Acid-Insoluble Sand', value: `${sandPct.toFixed(2)}%`, numericValue: sandPct, unit: '%', tone: sandPct <= 1.5 ? 'good' : 'bad' }
        ],
        statusHeadline: `Crucible ignited at ${tempC} °C yielded ${netAshG.toFixed(4)} g carbon-free ash from ${wDrug.toFixed(2)} g crude drug.`,
        observationRows: [
          { id: 'obs_ash', label: 'Gravimetric Ash Crucible Balance', origin: 'simulated', values: { Drug_g: wDrug, Tare_g: tareG, Post_Ignition_g: postG, Net_Ash_g: netAshG, AIA_pct: sandPct }, units: { Drug_g: 'g', Tare_g: 'g', Post_Ignition_g: 'g', Net_Ash_g: 'g', AIA_pct: '%' } }
        ],
        visualState: { tempC, sandPct, totalAshPct, netAshG }
      };
    }

    case 'sim_schild_pkpd_bioassay': {
      const antType = String(clamped.antagonismType || 'competitive');
      const ec50 = Number(clamped.ec50BaselineUm) || 1.0;
      const bConc = Number(clamped.antagonistConcUm) || 3.0;
      const kb = Number(clamped.kbUm) || 1.0;
      const dr = roundTo(1 + bConc / kb, 3);
      const emaxCtrl = 100;
      const emaxAnt = antType === 'competitive' ? 100 : roundTo(100 / (1 + 0.65 * (bConc / kb)), 1);
      const ec50App = antType === 'competitive' ? roundTo(ec50 * dr, 3) : ec50;
      const ctrlSeries: SimulationSeriesPoint[] = [];
      const antSeries: SimulationSeriesPoint[] = [];
      for (let logC = -2; logC <= 2.5; logC += 0.25) {
        const conc = Math.pow(10, logC);
        const yCtrl = (emaxCtrl * conc) / (ec50 + conc);
        const yAnt = (emaxAnt * conc) / (ec50App + conc);
        ctrlSeries.push({ x: roundTo(logC, 2), y: roundTo(yCtrl, 2) });
        antSeries.push({ x: roundTo(logC, 2), y: roundTo(yAnt, 2) });
      }
      return {
        simulationId: spec.id,
        executedAt: now,
        clampedParams: clamped,
        warnings,
        metrics: [
          { key: 'dr', label: 'Schild Dose Ratio (DR)', value: `${dr.toFixed(2)}×`, numericValue: dr, tone: 'good' },
          { key: 'ec50App', label: 'Apparent EC50 (+[B])', value: `${ec50App.toFixed(2)} µM`, numericValue: ec50App, unit: 'µM', tone: 'neutral' },
          { key: 'emax', label: 'Attainable Emax (+[B])', value: `${emaxAnt.toFixed(1)}%`, numericValue: emaxAnt, unit: '%', tone: antType === 'competitive' ? 'good' : 'warn' },
          { key: 'pA2', label: 'Schild pA2 (-log10 KB)', value: `${roundTo(-Math.log10(kb * 1e-6), 2).toFixed(2)}`, tone: 'neutral' }
        ],
        statusHeadline:
          antType === 'competitive'
            ? `Surmountable parallel rightward shift: DR = ${dr.toFixed(2)}×, Emax preserved at 100%.`
            : `Non-competitive depression: Emax dropped to ${emaxAnt.toFixed(1)}% without pure EC50 parallel shift.`,
        observationRows: [
          { id: 'obs_schild', label: 'Isolated Organ Bath DRC Summary', origin: 'simulated', values: { Antagonism: antType, EC50_Ctrl_uM: ec50, Antagonist_B_uM: bConc, KB_uM: kb, Dose_Ratio_DR: dr, Emax_pct: emaxAnt }, units: { EC50_Ctrl_uM: 'µM', Antagonist_B_uM: 'µM', KB_uM: 'µM' } }
        ],
        seriesHistory: { control_drc: ctrlSeries, antagonist_drc: antSeries },
        visualState: { antType, dr, emaxAnt, ec50App }
      };
    }

    case 'sim_arrhenius_stability': {
      const k1 = Number(clamped.k1PerDay) || 0.006;
      const t1C = Number(clamped.t1C) || 60;
      const t2C = Number(clamped.t2C) || 25;
      const eaKj = Number(clamped.eaKjMol) || 70;
      const R = 8.314;
      const t1K = t1C + 273.15;
      const t2K = t2C + 273.15;
      const k2 = k1 * Math.exp(((eaKj * 1000) / R) * (1 / t1K - 1 / t2K));
      const t90Days = roundTo(0.10536 / k2, 2);
      const t90Years = roundTo(t90Days / 365.25, 2);
      const curve: SimulationSeriesPoint[] = [];
      for (let tc = 20; tc <= 70; tc += 5) {
        const tk = tc + 273.15;
        const kt = k1 * Math.exp(((eaKj * 1000) / R) * (1 / t1K - 1 / tk));
        curve.push({ x: roundTo(1000 / tk, 3), y: roundTo(Math.log10(kt), 3) });
      }
      return {
        simulationId: spec.id,
        executedAt: now,
        clampedParams: clamped,
        warnings,
        metrics: [
          { key: 'k2', label: `Rate Constant k(${t2C} °C)`, value: `${k2.toExponential(3)} day⁻¹`, numericValue: k2, unit: 'day⁻¹', tone: 'neutral' },
          { key: 't90', label: `Predicted Shelf-Life t90 (${t2C} °C)`, value: `${t90Days.toFixed(1)} days`, numericValue: t90Days, unit: 'days', tone: t90Days >= 365 ? 'good' : 'warn' },
          { key: 'years', label: 'Equivalent Years', value: `${t90Years.toFixed(2)} yr`, numericValue: t90Years, unit: 'yr', tone: 'neutral' }
        ],
        statusHeadline: `Arrhenius extrapolation from ${t1C} °C to ${t2C} °C (Ea = ${eaKj} kJ/mol): t90 = ${t90Days.toFixed(1)} days (${t90Years.toFixed(2)} yr).`,
        observationRows: [
          { id: 'obs_arrh', label: 'Accelerated Stability Arrhenius Extrapolation', origin: 'simulated', values: { k1_day: k1, T1_C: t1C, T2_C: t2C, Ea_kJ_mol: eaKj, k2_day: Number(k2.toExponential(4)), t90_days: t90Days }, units: { k1_day: '/day', T1_C: '°C', T2_C: '°C', Ea_kJ_mol: 'kJ/mol', t90_days: 'days' } }
        ],
        seriesHistory: { arrhenius_line: curve },
        visualState: { k1, t1C, t2C, eaKj, t90Days }
      };
    }

    case 'sim_hemocytometry_rbc': {
      const nCells = Number(clamped.cellsCounted5Sq) || 480;
      const diluent = String(clamped.diluentChoice || 'hayem');
      const df = Number(clamped.dilutionFactor) || 200;
      const localWarnings = [...warnings];
      if (diluent === 'turk') {
        localWarnings.push("Critical Reagent Error: Turk's fluid contains glacial acetic acid, which lyses RBCs completely! Use Hayem's or Gower's isotonic fluid for RBC counting.");
      }
      const volMm3 = 0.02;
      const countMillions = diluent === 'turk' ? 0 : roundTo((nCells * df) / (volMm3 * 1_000_000), 3);
      return {
        simulationId: spec.id,
        executedAt: now,
        clampedParams: clamped,
        warnings: localWarnings,
        metrics: [
          { key: 'n', label: 'Cells in 5 Central Squares', value: diluent === 'turk' ? '0 (RBCs Lysed)' : `${nCells}`, numericValue: diluent === 'turk' ? 0 : nCells, tone: diluent === 'hayem' ? 'good' : 'bad' },
          { key: 'vol', label: 'Counted Chamber Volume', value: '0.020 mm³', numericValue: 0.02, unit: 'mm³', tone: 'neutral' },
          { key: 'rbc', label: 'Total RBC Count', value: `${countMillions.toFixed(2)} ×10⁶/mm³`, numericValue: countMillions, unit: 'M/mm³', tone: countMillions >= 4.0 && countMillions <= 5.9 ? 'good' : 'warn' }
        ],
        statusHeadline:
          diluent === 'turk'
            ? "RBCs lysed by Turk's acetic acid diluent — chamber yields 0 intact erythrocytes!"
            : `Counted ${nCells} RBCs across 0.02 mm³ (1:${df} dilution) → ${countMillions.toFixed(2)} million/mm³.`,
        observationRows: [
          { id: 'obs_hemo', label: 'Neubauer Improved Chamber Grid Readout', origin: 'simulated', values: { Diluent: diluent, Cells_5Sq: diluent === 'turk' ? 0 : nCells, Dilution: df, Volume_mm3: 0.02, RBC_Million_mm3: countMillions }, units: { Volume_mm3: 'mm³', RBC_Million_mm3: 'M/mm³' } }
        ],
        visualState: { cellsCounted: diluent === 'turk' ? 0 : nCells, diluent, countMillions }
      };
    }

    case 'sim_abo_blood_group': {
      const pheno = String(clamped.donorPhenotype || 'A_pos');
      const hygiene = String(clamped.stickHygiene || 'separate');
      const map: Record<string, { code: number; label: string; a: boolean; b: boolean; d: boolean }> = {
        A_pos: { code: 1, label: 'A Positive (A+)', a: true, b: false, d: true },
        B_neg: { code: 4, label: 'B Negative (B−)', a: false, b: true, d: false },
        AB_pos: { code: 5, label: 'AB Positive (AB+)', a: true, b: true, d: true },
        O_neg: { code: 8, label: 'O Negative (O−)', a: false, b: false, d: false }
      };
      const p = map[pheno] || map.A_pos;
      const obsA = p.a;
      // Reusing stick carries trace Anti-A/Anti-B into subsequent wells causing false cross-agglutination!
      const obsB = hygiene === 'reused' && p.a ? true : p.b;
      const obsD = p.d;
      const localWarnings = [...warnings];
      if (hygiene === 'reused') {
        localWarnings.push('Cross-Contamination Alert: Reusing a single mixing stick transferred antisera between wells, risking false-positive AB agglutination!');
      }
      return {
        simulationId: spec.id,
        executedAt: now,
        clampedParams: clamped,
        warnings: localWarnings,
        metrics: [
          { key: 'antiA', label: 'Anti-A Well', value: obsA ? 'Agglutinated (+)' : 'Smooth (−)', tone: obsA ? 'warn' : 'good' },
          { key: 'antiB', label: 'Anti-B Well', value: obsB ? 'Agglutinated (+)' : 'Smooth (−)', tone: obsB ? 'warn' : 'good' },
          { key: 'antiD', label: 'Anti-D (Rh) Well', value: obsD ? 'Agglutinated (+)' : 'Smooth (−)', tone: obsD ? 'warn' : 'good' },
          { key: 'hygiene', label: 'Mixing Hygiene', value: hygiene === 'separate' ? 'Clean Separate Sticks' : 'Cross-Contaminated', tone: hygiene === 'separate' ? 'good' : 'bad' }
        ],
        statusHeadline: `Observed wells: Anti-A ${obsA ? '+' : '−'}, Anti-B ${obsB ? '+' : '−'}, Anti-D ${obsD ? '+' : '−'}. Decode exact blood phenotype code (1–8) in Calculate.`,
        observationRows: [
          { id: 'obs_abo', label: 'Slide Agglutination Tile Wells', origin: 'simulated', values: { Anti_A: obsA ? 'Clumped (+)' : 'Smooth (-)', Anti_B: obsB ? 'Clumped (+)' : 'Smooth (-)', Anti_D: obsD ? 'Clumped (+)' : 'Smooth (-)', Saline_Control: 'Smooth (-)' }, units: {} }
        ],
        visualState: { obsA, obsB, obsD, hygiene }
      };
    }

    case 'sim_gram_staining_workflow': {
      const org = String(clamped.organism || 'staph_aureus');
      const dec = Number(clamped.decolorizeSec) || 15;
      const isGramPos = org === 'staph_aureus';
      let outcomeCode = 1;
      let outcomeText = 'Violet / Purple Cocci in Clusters (True Gram+)';
      const localWarnings = [...warnings];
      if (isGramPos) {
        if (dec > 30) {
          outcomeCode = 3;
          outcomeText = 'False Pink Cocci Artifact (Over-Decolorized > 30 s!)';
          localWarnings.push('Over-decolorization (> 30 s) stripped CV–I complex from Gram+ Staphylococcus peptidoglycan, producing a false Gram− appearance.');
        } else {
          outcomeCode = 1;
          outcomeText = 'Deep Violet Cocci in Clusters (Valid Gram+)';
        }
      } else {
        if (dec < 5) {
          outcomeCode = 4;
          outcomeText = 'False Purple Rods Artifact (Under-Decolorized < 5 s!)';
          localWarnings.push('Under-decolorization (< 5 s) failed to wash CV–I out of thin E. coli outer membrane, causing a false Gram+ reading.');
        } else {
          outcomeCode = 2;
          outcomeText = 'Counterstained Pink/Red Rods (Valid Gram−)';
        }
      }
      return {
        simulationId: spec.id,
        executedAt: now,
        clampedParams: clamped,
        warnings: localWarnings,
        metrics: [
          { key: 'org', label: 'Inoculated Culture', value: isGramPos ? 'Staphylococcus aureus (Cocci)' : 'Escherichia coli (Bacilli)', tone: 'neutral' },
          { key: 'dec', label: '95% Alcohol Decolorize', value: `${dec} s`, numericValue: dec, unit: 's', tone: dec >= 5 && dec <= 25 ? 'good' : 'bad' },
          { key: 'stain', label: '1000× Oil Immersion View', value: outcomeText, tone: outcomeCode <= 2 ? 'good' : 'bad' }
        ],
        statusHeadline: `100× oil immersion view (${dec} s decolorization): ${outcomeText}.`,
        observationRows: [
          { id: 'obs_gram', label: 'Differential Gram Microscopy Smear', origin: 'simulated', values: { Organism: isGramPos ? 'S. aureus' : 'E. coli', Decolorize_s: dec, Microscopy: outcomeText, Code: outcomeCode }, units: { Decolorize_s: 's' } }
        ],
        visualState: { org, dec, outcomeCode, colorHex: outcomeCode === 1 || outcomeCode === 4 ? '#6d28d9' : '#e11d48' }
      };
    }

    case 'sim_tablet_compression_qc': {
      const rhoB = Number(clamped.bulkDensity) || 0.52;
      const rhoT = Number(clamped.tappedDensity) || 0.6;
      const forceKn = Number(clamped.compressionKn) || 15;
      const carrPct = roundTo(((rhoT - rhoB) / rhoT) * 100, 2);
      const hausner = roundTo(rhoT / rhoB, 2);
      const hardness = roundTo(1.8 + 0.42 * forceKn, 2);
      const friability = roundTo(Math.max(0.08, 2.9 * Math.exp(-0.125 * forceKn)), 2);
      const dtMin = roundTo(2.4 + 0.032 * forceKn * forceKn, 1);
      const localWarnings = [...warnings];
      if (friability > 1.0) {
        localWarnings.push(`Compression force ${forceKn} kN is too low: Friability ${friability}% exceeds IP ≤ 1.0% limit!`);
      }
      if (dtMin > 15.0) {
        localWarnings.push(`Over-compression at ${forceKn} kN sealed capillary pores: Disintegration Time ${dtMin} min fails IP ≤ 15 min limit!`);
      }
      const curveHardness: SimulationSeriesPoint[] = [];
      const curveDt: SimulationSeriesPoint[] = [];
      for (let f = 4; f <= 30; f += 2) {
        curveHardness.push({ x: f, y: roundTo(1.8 + 0.42 * f, 2) });
        curveDt.push({ x: f, y: roundTo(2.4 + 0.032 * f * f, 1) });
      }
      return {
        simulationId: spec.id,
        executedAt: now,
        clampedParams: clamped,
        warnings: localWarnings,
        metrics: [
          { key: 'carr', label: 'Carr Compressibility Index', value: `${carrPct.toFixed(1)}% (HR ${hausner})`, numericValue: carrPct, unit: '%', tone: carrPct <= 15 ? 'good' : carrPct <= 20 ? 'warn' : 'bad' },
          { key: 'hard', label: 'Tablet Hardness', value: `${hardness.toFixed(1)} kg/cm²`, numericValue: hardness, unit: 'kg/cm²', tone: hardness >= 4 && hardness <= 10 ? 'good' : 'warn' },
          { key: 'friab', label: 'Roche Friability (≤1%)', value: `${friability.toFixed(2)}%`, numericValue: friability, unit: '%', tone: friability <= 1.0 ? 'good' : 'bad' },
          { key: 'dt', label: 'Disintegration Time (≤15m)', value: `${dtMin.toFixed(1)} min`, numericValue: dtMin, unit: 'min', tone: dtMin <= 15.0 ? 'good' : 'bad' }
        ],
        statusHeadline: `Force ${forceKn} kN → Hardness ${hardness.toFixed(1)} kg/cm², Friability ${friability.toFixed(2)}%, DT ${dtMin.toFixed(1)} min.`,
        observationRows: [
          { id: 'obs_tablet', label: 'Preformulation & Tablet Compression QC Batch', origin: 'simulated', values: { Bulk_g_mL: rhoB, Tapped_g_mL: rhoT, Force_kN: forceKn, Hardness_kg_cm2: hardness, Friability_pct: friability, DT_min: dtMin }, units: { Force_kN: 'kN', Hardness_kg_cm2: 'kg/cm²', Friability_pct: '%', DT_min: 'min' } }
        ],
        seriesHistory: { hardness: curveHardness, dt: curveDt },
        visualState: { forceKn, hardness, friability, dtMin, carrPct }
      };
    }

    case 'sim_antacid_anc_qc':
    default: {
      const m = Number(clamped.gelMassG) || 2.0;
      const trueAnc = Number(clamped.trueAncMeqG) || 8.5;
      const hclVol = Number(clamped.hclVolMl) || 30;
      const hclMeq = hclVol * 1.0;
      const neutralizedMeq = trueAnc * m;
      const excessHclMeq = Math.max(0.5, hclMeq - neutralizedMeq);
      const naohVol = roundTo(excessHclMeq / 0.5, 2);
      const localWarnings = [...warnings];
      if (trueAnc * m >= hclMeq - 1) {
        localWarnings.push('Antacid neutralized almost all added 1.0 N HCl! Increase HCl volume so residual excess acid remains for back-titration.');
      }
      const passUsp = trueAnc >= 5.0;
      return {
        simulationId: spec.id,
        executedAt: now,
        clampedParams: clamped,
        warnings: localWarnings,
        metrics: [
          { key: 'hcl', label: 'Initial Acid Load', value: `${hclMeq.toFixed(1)} mEq`, numericValue: hclMeq, unit: 'mEq', tone: 'neutral' },
          { key: 'naoh', label: '0.5 N NaOH Back-Titer', value: `${naohVol.toFixed(2)} mL`, numericValue: naohVol, unit: 'mL', tone: 'good' },
          { key: 'net', label: 'Net Neutralized HCl', value: `${(hclMeq - naohVol * 0.5).toFixed(2)} mEq`, numericValue: roundTo(hclMeq - naohVol * 0.5, 2), unit: 'mEq', tone: 'neutral' },
          { key: 'qa', label: 'USP ≥ 5.0 mEq Status', value: passUsp ? 'PASS Compendial Spec' : 'OOS FAILURE (< 5.0 mEq)', tone: passUsp ? 'good' : 'bad' }
        ],
        statusHeadline: `Digested ${m.toFixed(2)} g antacid in ${hclVol} mL 1.0 N HCl → back-titrated with ${naohVol.toFixed(2)} mL of 0.5 N NaOH to pH 3.5.`,
        observationRows: [
          { id: 'obs_anc', label: 'USP <301> Antacid Back-Titration Log', origin: 'simulated', values: { Mass_g: m, HCl_1N_mL: hclVol, NaOH_05N_mL: naohVol }, units: { Mass_g: 'g', HCl_1N_mL: 'mL', NaOH_05N_mL: 'mL' } }
        ],
        visualState: { m, hclVol, naohVol, passUsp }
      };
    }
  }
}

/**
 * Typed Scientific Calculation Verifier — strictly NO eval() or new Function().
 */
export function verifyStudentCalculation(
  spec: PracticalSimulationSpec,
  simResult: SimulationExecutionResult,
  rawStudentInput: string | number | null | undefined,
  mode: SimulationLearningMode = 'guided'
): CalculationVerificationResult {
  const p = simResult.clampedParams;
  const steps: CalculationStepTrace[] = [];
  let expectedValue = 0;
  let decimals = 2;

  switch (spec.calculationSpec.kind) {
    case 'p3_titration_assay': {
      const va = Number(p.analyteVolMl) || 25;
      const cb = Number(p.titrantConcM) || 0.1;
      const ve = simResult.p3SnapshotMetrics?.ve ?? ((Number(p.analyteConcM) || 0.1) * va) / cb;
      expectedValue = (cb * ve) / va;
      decimals = 4;
      steps.push(
        { label: 'Moles of Titrant at Equivalence', expression: `n = Cb × Ve = ${cb} × ${ve.toFixed(2)}`, value: `${(cb * ve).toFixed(3)} mmol` },
        { label: 'Analyte Molarity', expression: `Ca = ${(cb * ve).toFixed(3)} / ${va}`, value: `${expectedValue.toFixed(4)} M` }
      );
      break;
    }
    case 'edta_calcium_assay': {
      const m = Number(p.sampleMassG) || 0.5;
      const edtaM = Number(p.edtaMolarity) || 0.05;
      const titer = Number(simResult.metrics.find((x) => x.key === 'titer')?.numericValue ?? 22.12);
      const effVol = titer * (edtaM / 0.05);
      expectedValue = (effVol * 0.02242 * 100) / m;
      decimals = 2;
      steps.push(
        { label: 'Standardized Equivalent 0.05 M Volume', expression: `${titer.toFixed(2)} × (${edtaM} / 0.05)`, value: `${effVol.toFixed(3)} mL` },
        { label: 'Calcium Gluconate Mass', expression: `${effVol.toFixed(3)} × 0.02242 g/mL`, value: `${(effVol * 0.02242).toFixed(4)} g` },
        { label: 'Percentage Purity', expression: `(${(effVol * 0.02242).toFixed(4)} / ${m}) × 100`, value: `${expectedValue.toFixed(2)} % w/w` }
      );
      break;
    }
    case 'volhard_chloride_assay': {
      const m = Number(p.naclMassG) || 0.15;
      const vAg = Number(p.agVolMl) || 40;
      const vScn = Number(simResult.metrics.find((x) => x.key === 'vScn')?.numericValue ?? 14.5);
      const net = vAg - vScn;
      expectedValue = (net * 0.005844 * 100) / m;
      decimals = 2;
      steps.push(
        { label: 'Net 0.1 M AgNO3 Consumed', expression: `${vAg.toFixed(1)} − ${vScn.toFixed(2)}`, value: `${net.toFixed(2)} mL` },
        { label: 'NaCl Mass Equivalent', expression: `${net.toFixed(2)} × 0.005844`, value: `${(net * 0.005844).toFixed(5)} g` },
        { label: 'Sodium Chloride % Purity', expression: `(${(net * 0.005844).toFixed(5)} / ${m}) × 100`, value: `${expectedValue.toFixed(2)} % w/w` }
      );
      break;
    }
    case 'beer_lambert_uv': {
      const abs = Number(simResult.metrics.find((x) => x.key === 'abs')?.numericValue ?? 0.572);
      expectedValue = abs / 0.0715;
      decimals = 2;
      steps.push(
        { label: 'Specific Absorptivity Conversion', expression: 'a = A(1%, 1 cm) / 10 = 715 / 10 / 1000', value: '0.0715 AU/(µg/mL)' },
        { label: 'Working Sample Concentration', expression: `${abs.toFixed(3)} / 0.0715`, value: `${expectedValue.toFixed(2)} µg/mL` }
      );
      break;
    }
    case 'arsenic_gutzeit_limit': {
      const m = Number(p.sampleMassG) || 5;
      expectedValue = 10 / m;
      decimals = 2;
      steps.push({ label: 'IP Arsenic Limit', expression: `10 µg As / ${m} g`, value: `${expectedValue.toFixed(2)} ppm` });
      break;
    }
    case 'chloride_limit_ppm': {
      const m = Number(p.sampleMassG) || 1;
      expectedValue = 250 / m;
      decimals = 1;
      steps.push({ label: 'IP Chloride Limit', expression: `250 µg Cl⁻ / ${m} g`, value: `${expectedValue.toFixed(1)} ppm` });
      break;
    }
    case 'potash_alum_yield': {
      const theo = Number(simResult.metrics.find((x) => x.key === 'theo')?.numericValue ?? 27.22);
      const act = Number(simResult.metrics.find((x) => x.key === 'actual')?.numericValue ?? 22.8);
      expectedValue = (act / theo) * 100;
      decimals = 1;
      steps.push(
        { label: 'Theoretical Yield (2× limiting mol × 474.39)', expression: 'Calculated from limiting reactant', value: `${theo.toFixed(2)} g` },
        { label: 'Practical Yield %', expression: `(${act.toFixed(2)} / ${theo.toFixed(2)}) × 100`, value: `${expectedValue.toFixed(1)} %` }
      );
      break;
    }
    case 'organic_functional_test': {
      expectedValue = Number(simResult.visualState.code ?? 1);
      decimals = 0;
      steps.push({ label: 'Diagnostic Functional Class Code', expression: '1: COOH | 2: Ar-OH | 3: R-CHO | 4: Ar-NH2', value: `${expectedValue}` });
      break;
    }
    case 'alligation_dilution': {
      const h = Number(p.highPct) || 95;
      const l = Number(p.lowPct) || 0;
      const t = Number(p.targetPct) || 70;
      const vTot = Number(p.totalVolMl) || 500;
      const partsH = Math.max(0, t - l);
      const totalParts = Math.max(0.0001, h - l);
      expectedValue = (partsH / totalParts) * vTot;
      decimals = 1;
      steps.push(
        { label: 'High-Stock Parts (T − L)', expression: `${t} − ${l}`, value: `${partsH}` },
        { label: 'Total Parts (H − L)', expression: `${h} − ${l}`, value: `${totalParts}` },
        { label: 'Required High Stock Volume', expression: `(${partsH} / ${totalParts}) × ${vTot}`, value: `${expectedValue.toFixed(1)} mL` }
      );
      break;
    }
    case 'simple_syrup_qc': {
      const suc = Number(p.sucroseG) || 66.7;
      const tot = Number(p.finalMassG) || 100;
      expectedValue = (suc / tot) * 100;
      decimals = 2;
      steps.push({ label: 'Sucrose Weight/Weight Strength', expression: `(${suc} / ${tot}) × 100`, value: `${expectedValue.toFixed(2)} % w/w` });
      break;
    }
    case 'suppository_displacement': {
      const n = Number(p.calcUnitsN) || 8;
      const m = Number(p.mouldCapacityG) || 1;
      const d = Number(p.drugPerUnitG) || 0.3;
      const dv = Number(p.displacementVal) || 1.5;
      const blankBase = n * m;
      const totalDrug = n * d;
      const displaced = totalDrug / dv;
      expectedValue = blankBase - displaced;
      decimals = 2;
      steps.push(
        { label: 'Blank Mould Capacity (N × M)', expression: `${n} × ${m}`, value: `${blankBase.toFixed(2)} g` },
        { label: 'Displaced Base (N × d / DV)', expression: `${totalDrug.toFixed(2)} / ${dv}`, value: `${displaced.toFixed(2)} g` },
        { label: 'Net Cocoa Butter Required', expression: `${blankBase.toFixed(2)} − ${displaced.toFixed(2)}`, value: `${expectedValue.toFixed(2)} g` }
      );
      break;
    }
    case 'p3_fick_flux_lag': {
      const hCm = (Number(p.thicknessUm) || 150) / 10000;
      const dCm2S = (Number(p.diffusivityE6Cm2S) || 2.0) * 1e-6;
      expectedValue = (hCm * hCm) / (6 * dCm2S) / 60;
      decimals = 2;
      steps.push(
        { label: 'Membrane Thickness in cm', expression: `${p.thicknessUm} µm / 10,000`, value: `${hCm.toFixed(4)} cm` },
        { label: 'Time-Lag t_lag = h²/(6·D)', expression: `(${hCm.toFixed(4)})² / (6 × ${dCm2S.toExponential(2)}) / 60 s/min`, value: `${expectedValue.toFixed(2)} min` }
      );
      break;
    }
    case 'p3_dissolution_q_time': {
      const dose = Number(p.doseMg) || 500;
      const vol = Number(p.volumeMl) || 900;
      const cs = Number(p.solubilityMgMl) || 1.2;
      const cMaxTheoretical = dose / vol;
      expectedValue = (cMaxTheoretical / cs) * 100;
      decimals = 2;
      steps.push(
        { label: 'Max Medium Concentration (Dose / V)', expression: `${dose} / ${vol}`, value: `${cMaxTheoretical.toFixed(4)} mg/mL` },
        { label: 'Saturation Percentage', expression: `(${cMaxTheoretical.toFixed(4)} / ${cs}) × 100`, value: `${expectedValue.toFixed(2)} %` }
      );
      break;
    }
    case 'stomatal_index': {
      const sCount = Number(simResult.metrics.find((x) => x.key === 's')?.numericValue ?? 38);
      const eCount = Number(simResult.metrics.find((x) => x.key === 'e')?.numericValue ?? 165);
      expectedValue = (sCount / (eCount + sCount)) * 100;
      decimals = 2;
      steps.push(
        { label: 'Total Cells (E + S)', expression: `${eCount} + ${sCount}`, value: `${eCount + sCount}` },
        { label: 'Stomatal Index I', expression: `(${sCount} / ${eCount + sCount}) × 100`, value: `${expectedValue.toFixed(2)} %` }
      );
      break;
    }
    case 'ash_extractive_qc': {
      const wDrug = Number(p.drugSampleG) || 2;
      const netAsh = Number(simResult.metrics.find((x) => x.key === 'netAsh')?.numericValue ?? 0.108);
      expectedValue = (netAsh / wDrug) * 100;
      decimals = 2;
      steps.push({ label: 'Total Ash % w/w', expression: `(${netAsh.toFixed(4)} / ${wDrug}) × 100`, value: `${expectedValue.toFixed(2)} % w/w` });
      break;
    }
    case 'p3_pk_auc_t12': {
      const vd = Number(p.vdLiters) || 35;
      const cl = Number(p.clLitersPerHr) || 5;
      expectedValue = (0.6931 * vd) / cl;
      decimals = 2;
      steps.push({ label: 'First-Order Half-Life t1/2', expression: `0.6931 × ${vd} / ${cl}`, value: `${expectedValue.toFixed(2)} h` });
      break;
    }
    case 'schild_pk_bioassay': {
      const b = Number(p.antagonistConcUm) || 3;
      const kb = Number(p.kbUm) || 1;
      expectedValue = 1 + b / kb;
      decimals = 2;
      steps.push({ label: 'Schild Dose Ratio DR', expression: `1 + (${b} / ${kb})`, value: `${expectedValue.toFixed(2)} fold` });
      break;
    }
    case 'arrhenius_t90': {
      const k1 = Number(p.k1PerDay) || 0.006;
      const t1K = (Number(p.t1C) || 60) + 273.15;
      const t2K = (Number(p.t2C) || 25) + 273.15;
      const eaKj = Number(p.eaKjMol) || 70;
      const k2 = k1 * Math.exp(((eaKj * 1000) / 8.314) * (1 / t1K - 1 / t2K));
      expectedValue = 0.10536 / k2;
      decimals = 1;
      steps.push(
        { label: 'Arrhenius k(T2)', expression: `${k1} × exp[(${eaKj}×1000/8.314) × (1/${t1K.toFixed(2)} − 1/${t2K.toFixed(2)})]`, value: `${k2.toExponential(4)} day⁻¹` },
        { label: 'First-Order Shelf Life t90', expression: `0.10536 / ${k2.toExponential(4)}`, value: `${expectedValue.toFixed(1)} days` }
      );
      break;
    }
    case 'p3_cardiac_map_co': {
      const sbp = simResult.p3SnapshotMetrics?.sbp ?? 120;
      const dbp = simResult.p3SnapshotMetrics?.dbp ?? 80;
      expectedValue = dbp + (sbp - dbp) / 3;
      decimals = 1;
      steps.push({ label: 'Windkessel MAP Formula', expression: `${dbp.toFixed(0)} + (${sbp.toFixed(0)} − ${dbp.toFixed(0)}) / 3`, value: `${expectedValue.toFixed(1)} mmHg` });
      break;
    }
    case 'hemocytometry_rbc_wbc': {
      const nCells = Number(simResult.visualState.cellsCounted ?? 480);
      const df = Number(p.dilutionFactor) || 200;
      expectedValue = (nCells * df) / (0.02 * 1_000_000);
      decimals = 2;
      steps.push(
        { label: 'Total Cells per mm³', expression: `(${nCells} × ${df}) / 0.02`, value: `${(nCells * df / 0.02).toLocaleString()} /mm³` },
        { label: 'RBC Count in Millions/mm³', expression: 'Divide by 1,000,000', value: `${expectedValue.toFixed(2)} M/mm³` }
      );
      break;
    }
    case 'abo_blood_group': {
      const obsA = Boolean(simResult.visualState.obsA);
      const obsB = Boolean(simResult.visualState.obsB);
      const obsD = Boolean(simResult.visualState.obsD);
      expectedValue = obsA && obsB ? (obsD ? 5 : 6) : obsA ? (obsD ? 1 : 2) : obsB ? (obsD ? 3 : 4) : obsD ? 7 : 8;
      decimals = 0;
      steps.push({ label: 'Agglutination Code Decode', expression: `Anti-A=${obsA ? '+' : '-'}, Anti-B=${obsB ? '+' : '-'}, Anti-D=${obsD ? '+' : '-'}`, value: `Code ${expectedValue}` });
      break;
    }
    case 'p3_microbial_f0_dvalue': {
      const tSter = Number(p.sterilTempC) || 121.1;
      const d121 = Number(p.dValue121Min) || 1.5;
      const z = Number(p.zValueC) || 10;
      expectedValue = d121 * Math.pow(10, (121.1 - tSter) / z);
      decimals = 3;
      steps.push({ label: 'Thermal D(T) Scaling', expression: `${d121} × 10^((121.1 − ${tSter}) / ${z})`, value: `${expectedValue.toFixed(3)} min` });
      break;
    }
    case 'gram_stain_outcome': {
      expectedValue = Number(simResult.visualState.outcomeCode ?? 1);
      decimals = 0;
      steps.push({ label: 'Stain Outcome Code', expression: '1: True Gram+ Purple | 2: True Gram- Pink | 3: False Pink | 4: False Purple', value: `${expectedValue}` });
      break;
    }
    case 'tablet_compression_qc': {
      const rhoB = Number(p.bulkDensity) || 0.52;
      const rhoT = Number(p.tappedDensity) || 0.6;
      expectedValue = ((rhoT - rhoB) / rhoT) * 100;
      decimals = 2;
      steps.push({ label: 'Carr Compressibility Index', expression: `[(${rhoT} − ${rhoB}) / ${rhoT}] × 100`, value: `${expectedValue.toFixed(2)} %` });
      break;
    }
    case 'antacid_anc_meq': {
      const m = Number(p.gelMassG) || 2.0;
      const hclVol = Number(p.hclVolMl) || 30;
      const naohVol = Number(simResult.metrics.find((x) => x.key === 'naoh')?.numericValue ?? 26);
      const netMeq = hclVol * 1.0 - naohVol * 0.5;
      expectedValue = netMeq / m;
      decimals = 2;
      steps.push(
        { label: 'Net Neutralized HCl', expression: `(${hclVol} × 1.0) − (${naohVol.toFixed(2)} × 0.5)`, value: `${netMeq.toFixed(2)} mEq` },
        { label: 'ANC per gram', expression: `${netMeq.toFixed(2)} / ${m}`, value: `${expectedValue.toFixed(2)} mEq/g` }
      );
      break;
    }
  }

  const expectedFormatted = `${expectedValue.toFixed(decimals)} ${spec.calculationSpec.targetUnit}`.trim();
  const parsed =
    rawStudentInput === null || rawStudentInput === undefined || String(rawStudentInput).trim() === ''
      ? null
      : Number(rawStudentInput);

  if (parsed === null || !Number.isFinite(parsed)) {
    return {
      expectedValue,
      expectedFormatted,
      unit: spec.calculationSpec.targetUnit,
      formulaUsed: spec.calculationSpec.formulaDisplay,
      intermediateSteps: steps,
      tolerancePct: spec.calculationSpec.tolerancePct,
      studentValue: null,
      percentError: null,
      isWithinTolerance: false,
      feedback: 'Enter your calculated numerical value above and click Check Calculation.'
    };
  }

  const denom = Math.max(1e-6, Math.abs(expectedValue));
  const percentError = roundTo((Math.abs(parsed - expectedValue) / denom) * 100, 2);
  const isWithinTolerance = percentError <= spec.calculationSpec.tolerancePct;

  let feedback = '';
  if (isWithinTolerance) {
    feedback = `Accurate! Your value (${parsed}) matches the verified scientific result within ${percentError.toFixed(2)}% (tolerance ≤ ${spec.calculationSpec.tolerancePct}%).`;
  } else if (mode === 'assessment') {
    feedback = `Submitted value (${parsed}) differs from expected scientific outcome (${percentError.toFixed(2)}% error, exceeds ±${spec.calculationSpec.tolerancePct}% tolerance).`;
  } else {
    const direction = parsed > expectedValue ? 'higher' : 'lower';
    feedback = `Outside ±${spec.calculationSpec.tolerancePct}% tolerance (${percentError.toFixed(2)}% error — your value is ${direction} than expected). Check unit conversions and step order: ${spec.calculationSpec.hints[0] || spec.calculationSpec.formulaDisplay}`;
  }

  return {
    expectedValue,
    expectedFormatted,
    unit: spec.calculationSpec.targetUnit,
    formulaUsed: spec.calculationSpec.formulaDisplay,
    intermediateSteps: steps,
    tolerancePct: spec.calculationSpec.tolerancePct,
    studentValue: parsed,
    percentError,
    isWithinTolerance,
    feedback
  };
}

function escapeCsvCell(raw: string | number | undefined): string {
  const s = raw === undefined || raw === null ? '' : String(raw);
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export interface ExportableObservationEntry {
  label: string;
  origin: ObservationDataOrigin;
  values: Record<string, string | number>;
}

export function exportSimObservationsCsv(
  spec: PracticalSimulationSpec,
  rows: ExportableObservationEntry[],
  params: Record<string, ParameterValue>
): string {
  const lines: string[] = [];
  lines.push(`# PharmaLab P5.4 Simulation Export: ${spec.title}`);
  lines.push(`# Catalog Entry ID: ${spec.catalogEntryId} | Subject: ${spec.subjectCode} | Domain: ${spec.domain}`);
  lines.push(`# Model Fidelity: ${spec.scientificModel.fidelityLabel}`);
  lines.push(
    `# Parameters: ${Object.entries(params)
      .map(([k, v]) => `${k}=${String(v)}`)
      .join('; ')}`
  );
  lines.push('Origin,Record_Label,Measurements_JSON');
  for (const r of rows) {
    lines.push(
      [
        escapeCsvCell(r.origin),
        escapeCsvCell(r.label),
        escapeCsvCell(
          Object.entries(r.values)
            .map(([k, v]) => `${k}: ${String(v)}`)
            .join(' | ')
        )
      ].join(',')
    );
  }
  return lines.join('\n');
}

export function exportSimObservationsJson(
  spec: PracticalSimulationSpec,
  rows: ExportableObservationEntry[],
  params: Record<string, ParameterValue>,
  progress?: PracticalSimulationProgressRecord | null
): string {
  return JSON.stringify(
    {
      schema: 'pharmlab.practical_simulation_export.v1',
      exportedAt: new Date().toISOString(),
      simulation: {
        id: spec.id,
        catalogEntryId: spec.catalogEntryId,
        subjectCode: spec.subjectCode,
        title: spec.title,
        domain: spec.domain,
        fidelity: spec.scientificModel.fidelityLevel
      },
      parameters: params,
      observations: rows.map((r) => ({
        origin: r.origin,
        label: r.label,
        values: r.values
      })),
      progressSummary: progress
        ? {
            attempts: progress.attempts,
            completedStages: progress.completedStages,
            bestCalculationAccuracyPct: progress.bestCalculationAccuracyPct,
            assessmentScorePct: progress.assessmentScorePct
          }
        : null
    },
    null,
    2
  );
}
