import React from 'react';
import ProcessVisualizer from '../../interactive-experiments/ProcessVisualizer';
import { INTERACTIVE_EXPERIMENTS } from '../../interactive-experiments/experiments';
import { ExperimentVisualizerKind, ParameterValue, SimulationSnapshot } from '../../interactive-experiments/types';
import { PracticalSimulationSpec, SimulationExecutionResult } from './practicalSimulationTypes';

interface Props {
  spec: PracticalSimulationSpec;
  simResult: SimulationExecutionResult;
}

const SIM_TO_P3_VISUALIZER: Record<string, ExperimentVisualizerKind> = {
  sim_bp111p_acid_base_nh4cl: 'titration_burette',
  sim_usp2_dissolution: 'dissolution_vessel',
  sim_one_compartment_pk: 'pk_compartments',
  sim_fick_diffusion_franz: 'diffusion_cell',
  sim_cardiac_hemodynamics: 'cardiac_pump',
  sim_microbial_autoclave: 'microbial_bioreactor'
};

export default function PracticalSimulationBenchVisualizer({ spec, simResult }: Props) {
  const p3Kind = spec.visualizerKind || SIM_TO_P3_VISUALIZER[spec.id];

  if (p3Kind) {
    const p3Exp = spec.p3ExperimentId
      ? INTERACTIVE_EXPERIMENTS.find((e) => e.id === spec.p3ExperimentId)
      : undefined;
    const synthSnapshot: SimulationSnapshot = {
      stepIndex: 1,
      simTime: 0,
      timeUnit: p3Exp?.simulation.timeUnit || 'min',
      completed: true,
      phaseLabel: simResult.statusHeadline,
      state: {},
      metrics: {},
      seriesHistory: simResult.seriesHistory || {},
      visualState: simResult.visualState,
      warnings: []
    };
    return <ProcessVisualizer kind={p3Kind} snapshot={synthSnapshot} params={simResult.clampedParams as Record<string, ParameterValue>} />;
  }

  const v = simResult.visualState || {};

  if (spec.id === 'sim_chloride_limit_ip') {
    const testOp = Math.min(1, Number(v.testTurbidity ?? 0.72) * 0.52);
    const stdOp = 0.52;
    const pass = Boolean(v.pass ?? true);
    return (
      <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3">
        <div className="flex items-center justify-between text-xs font-mono text-slate-500 dark:text-slate-400 mb-2">
          <span>NESSLER CYLINDERS (AXIAL VIEW)</span>
          <span className={pass ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-rose-600 dark:text-rose-400 font-semibold'}>
            {pass ? 'TEST < STD (PASS)' : 'TEST > STD (FAIL)'}
          </span>
        </div>
        <svg viewBox="0 0 280 185" className="w-full h-44 mx-auto" role="img" aria-label="Nessler cylinder opalescence comparison">
          <rect x="20" y="152" width="240" height="14" rx="4" className="fill-slate-900 dark:fill-black" />
          {/* Standard Tube */}
          <rect x="58" y="34" width="54" height="118" rx="4" fill="none" className="stroke-slate-400 dark:stroke-slate-500" strokeWidth="2" />
          <rect x="60" y="56" width="50" height="94" fill="#cbd5e1" fillOpacity={stdOp} />
          <text x="85" y="25" textAnchor="middle" className="fill-slate-700 dark:fill-slate-300 text-[10px] font-semibold">STANDARD (250 µg)</text>
          {/* Test Tube */}
          <rect x="168" y="34" width="54" height="118" rx="4" fill="none" className="stroke-slate-400 dark:stroke-slate-500" strokeWidth="2" />
          <rect x="170" y="56" width="50" height="94" fill="#cbd5e1" fillOpacity={testOp} />
          <text x="195" y="25" textAnchor="middle" className="fill-slate-700 dark:fill-slate-300 text-[10px] font-semibold">TEST SAMPLE</text>
          <text x="140" y="178" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono">
            AgCl Turbidity Ratio: {Number(v.testTurbidity ?? 0.72).toFixed(2)}× Standard
          </text>
        </svg>
      </div>
    );
  }

  if (spec.id === 'sim_arsenic_gutzeit_ip') {
    const stainPct = Number(v.stainIntensityPct ?? 70);
    const scrubber = Boolean(v.scrubberPresent ?? true);
    const fill = !scrubber ? '#1f2937' : stainPct > 100 ? '#b45309' : '#f59e0b';
    return (
      <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3">
        <div className="flex items-center justify-between text-xs font-mono text-slate-500 dark:text-slate-400 mb-2">
          <span>GUTZEIT ARSENIC APPARATUS</span>
          <span>{scrubber ? 'Pb(OAc)2 Scrubber ON' : 'NO H2S Scrubber!'}</span>
        </div>
        <svg viewBox="0 0 280 185" className="w-full h-44 mx-auto" role="img" aria-label="Gutzeit arsenic limit test apparatus">
          <path d="M96,154 L96,92 L120,66 L120,28 L160,28 L160,66 L184,92 L184,154 Z" fill="none" className="stroke-slate-500" strokeWidth="2" />
          <rect x="98" y="114" width="84" height="38" fill="#bae6fd" fillOpacity={0.45} />
          {/* Lead acetate cotton plug */}
          <rect x="123" y="42" width="34" height="22" rx="4" fill={scrubber ? '#e2e8f0' : 'none'} className={scrubber ? 'stroke-slate-400' : 'stroke-rose-500'} strokeDasharray={scrubber ? undefined : '3 2'} />
          <text x="140" y="56" textAnchor="middle" className="fill-slate-700 text-[8px] font-mono">{scrubber ? 'Pb-Cotton' : 'MISSING'}</text>
          {/* HgCl2 Stain Disc Comparison */}
          <circle cx="80" cy="40" r="14" fill="#fbbf24" fillOpacity={0.55} stroke="#d97706" strokeWidth="1.5" />
          <text x="80" y="64" textAnchor="middle" className="fill-slate-500 text-[9px]">Std (10 µg)</text>
          <circle cx="212" cy="40" r="14" fill={fill} fillOpacity={Math.min(0.95, stainPct / 130)} stroke="#92400e" strokeWidth="1.5" />
          <text x="212" y="64" textAnchor="middle" className="fill-slate-500 text-[9px]">Test Stain</text>
        </svg>
      </div>
    );
  }

  if (spec.id === 'sim_abo_blood_group') {
    const wells = [
      { label: 'Anti-A', clumped: Boolean(v.obsA), cx: 52, ring: '#38bdf8' },
      { label: 'Anti-B', clumped: Boolean(v.obsB), cx: 112, ring: '#facc15' },
      { label: 'Anti-D', clumped: Boolean(v.obsD), cx: 172, ring: '#94a3b8' },
      { label: 'Saline', clumped: false, cx: 232, ring: '#cbd5e1' }
    ];
    return (
      <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3">
        <div className="flex items-center justify-between text-xs font-mono text-slate-500 dark:text-slate-400 mb-2">
          <span>PORCELAIN AGGLUTINATION TILE</span>
          <span>{String(v.hygiene || 'separate') === 'separate' ? 'Clean Separate Sticks' : 'Cross-Contaminated!'}</span>
        </div>
        <svg viewBox="0 0 280 140" className="w-full h-36 mx-auto" role="img" aria-label="ABO and Rh slide agglutination wells">
          <rect x="14" y="18" width="252" height="104" rx="12" className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.5" />
          {wells.map((w) => (
            <g key={w.label}>
              <circle cx={w.cx} cy="64" r="22" fill={w.ring} fillOpacity={0.2} stroke={w.ring} strokeWidth="2" />
              {w.clumped ? (
                <>
                  <circle cx={w.cx - 8} cy="58" r="4" fill="#b91c1c" />
                  <circle cx={w.cx + 7} cy="60" r="4.5" fill="#991b1b" />
                  <circle cx={w.cx - 2} cy="71" r="4" fill="#b91c1c" />
                  <circle cx={w.cx + 8} cy="70" r="3.5" fill="#7f1d1d" />
                </>
              ) : (
                <circle cx={w.cx} cy="64" r="15" fill="#ef4444" fillOpacity={0.55} />
              )}
              <text x={w.cx} y="102" textAnchor="middle" className="fill-slate-700 dark:fill-slate-300 text-[10px] font-semibold">
                {w.label} ({w.clumped ? '+' : '−'})
              </text>
            </g>
          ))}
        </svg>
      </div>
    );
  }

  if (spec.id === 'sim_hemocytometry_rbc') {
    const nCells = Number(v.cellsCounted ?? 480);
    const lysed = String(v.diluent) === 'turk';
    const dotCount = lysed ? 0 : Math.min(45, Math.max(8, Math.round(nCells / 15)));
    return (
      <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3">
        <div className="flex items-center justify-between text-xs font-mono text-slate-500 dark:text-slate-400 mb-2">
          <span>NEUBAUER CENTRAL 5 RBC SQUARES</span>
          <span>{lysed ? 'RBCs LYSED BY TURK FLUID' : `${nCells} cells / 0.02 mm³`}</span>
        </div>
        <svg viewBox="0 0 280 170" className="w-full h-40 mx-auto" role="img" aria-label="Neubauer hemocytometer grid">
          <rect x="70" y="15" width="140" height="140" className="fill-white dark:fill-slate-900 stroke-slate-400" strokeWidth="1.5" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <React.Fragment key={i}>
              <line x1={70 + i * 28} y1="15" x2={70 + i * 28} y2="155" className="stroke-slate-300 dark:stroke-slate-700" strokeWidth="0.9" />
              <line x1="70" y1={15 + i * 28} x2="210" y2={15 + i * 28} className="stroke-slate-300 dark:stroke-slate-700" strokeWidth="0.9" />
            </React.Fragment>
          ))}
          {/* Highlight 5 standard RBC squares (4 corners + center) */}
          {[
            [70, 15],
            [182, 15],
            [126, 71],
            [70, 127],
            [182, 127]
          ].map(([x, y], idx) => (
            <rect key={idx} x={x} y={y} width="28" height="28" fill="#ef4444" fillOpacity={0.1} stroke="#ef4444" strokeWidth="1.2" />
          ))}
          {Array.from({ length: dotCount }).map((_, idx) => (
            <circle key={idx} cx={78 + ((idx * 31) % 124)} cy={23 + ((idx * 47) % 124)} r="2.2" fill="#dc2626" opacity={0.85} />
          ))}
        </svg>
      </div>
    );
  }

  if (spec.id === 'sim_gram_staining_workflow') {
    const colorHex = String(v.colorHex ?? '#6d28d9');
    const isCocci = String(v.org ?? 'staph_aureus') === 'staph_aureus';
    return (
      <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3">
        <div className="flex items-center justify-between text-xs font-mono text-slate-500 dark:text-slate-400 mb-2">
          <span>1000× OIL IMMERSION FIELD</span>
          <span>Decolorize: {String(v.dec ?? 15)} s</span>
        </div>
        <svg viewBox="0 0 280 150" className="w-full h-36 mx-auto" role="img" aria-label="Gram stain microscopic field">
          <circle cx="140" cy="75" r="64" className="fill-amber-50 dark:fill-slate-900 stroke-slate-400" strokeWidth="2.5" />
          {Array.from({ length: 14 }).map((_, i) => {
            const x = 96 + ((i * 29) % 88);
            const y = 38 + ((i * 23) % 72);
            return isCocci ? (
              <circle key={i} cx={x} cy={y} r="4.2" fill={colorHex} opacity={0.88} />
            ) : (
              <rect key={i} x={x - 6} y={y - 2} width="12" height="4.2" rx="2" fill={colorHex} opacity={0.88} transform={`rotate(${(i * 35) % 180} ${x} ${y})`} />
            );
          })}
        </svg>
      </div>
    );
  }

  // Generic crisp scientific bench meter / analytical schematic for remaining specialized models
  const topMetrics = simResult.metrics.slice(0, 3);
  return (
    <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4">
      <div className="flex items-center justify-between text-xs font-mono text-slate-500 dark:text-slate-400 mb-3">
        <span>BENCH INSTRUMENT &amp; PROCESS READOUT</span>
        <span>{spec.simulationTypeLabel}</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {topMetrics.map((m) => (
          <div
            key={m.key}
            className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-2.5"
          >
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{m.label}</div>
            <div className="text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5 truncate">
              {m.value}
            </div>
          </div>
        ))}
      </div>
      <p className="mt-2.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
        {simResult.statusHeadline}
      </p>
    </div>
  );
}
