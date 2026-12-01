import React, { useMemo } from 'react';
import { Calculator } from 'lucide-react';
import { StandardizedPracticalRecord } from './types';

interface Props {
  mode: NonNullable<StandardizedPracticalRecord['calculatorMode']>;
  inputs: Record<string, string>;
  onChangeInputs: (next: Record<string, string>) => void;
}

function numVal(inputs: Record<string, string>, key: string, fallback: number): number {
  const raw = inputs[key];
  if (raw === undefined || raw.trim() === '') return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export default function PracticalCalculatorWidget({ mode, inputs, onChangeInputs }: Props) {
  const updateField = (key: string, value: string) => {
    onChangeInputs({ ...inputs, [key]: value });
  };

  const output = useMemo(() => {
    switch (mode) {
      case 'percentage_assay': {
        const titer = numVal(inputs, 'titerMl', 24.5);
        const actualN = numVal(inputs, 'actualN', 0.985);
        const nominalN = Math.max(0.0001, numVal(inputs, 'nominalN', 1.0));
        const eqFactor = numVal(inputs, 'eqFactor', 0.053);
        const sampleWt = Math.max(0.0001, numVal(inputs, 'sampleWt', 1.32));
        const assayPct = ((titer * actualN * eqFactor * 100) / (sampleWt * nominalN));
        return {
          title: 'Volumetric % Assay Result',
          primary: `${assayPct.toFixed(2)} % w/w`,
          detail: `Active mass = ${(titer * (actualN / nominalN) * eqFactor).toFixed(4)} g across ${sampleWt} g sample.`
        };
      }
      case 'alligation_dilution': {
        const high = numVal(inputs, 'highPct', 95);
        const low = numVal(inputs, 'lowPct', 0);
        const target = numVal(inputs, 'targetPct', 70);
        const totalVol = Math.max(1, numVal(inputs, 'totalVol', 100));
        if (target < Math.min(high, low) || target > Math.max(high, low) || high === low) {
          return {
            title: 'Alligation Check',
            primary: 'Target % out of range',
            detail: 'Target concentration must lie strictly between High % and Low %.'
          };
        }
        const partsHigh = Math.abs(target - low);
        const partsLow = Math.abs(high - target);
        const totalParts = partsHigh + partsLow;
        const volHigh = (partsHigh / totalParts) * totalVol;
        const volLow = (partsLow / totalParts) * totalVol;
        return {
          title: 'Alligation Alternate Proportions',
          primary: `${volHigh.toFixed(2)} mL (High) + ${volLow.toFixed(2)} mL (Low)`,
          detail: `Ratio ${partsHigh.toFixed(2)} : ${partsLow.toFixed(2)} (${totalParts.toFixed(2)} total parts) for ${totalVol} mL target.`
        };
      }
      case 'stomatal_index': {
        const S = Math.max(0, numVal(inputs, 'stomataS', 18));
        const E = Math.max(1, numVal(inputs, 'epidermalE', 102));
        const si = (S / (E + S)) * 100;
        return {
          title: 'Quantitative Leaf Constant',
          primary: `Stomatal Index (I) = ${si.toFixed(2)} %`,
          detail: `S = ${S}, E = ${E}, Total cells (E + S) = ${E + S}.`
        };
      }
      case 'percentage_yield': {
        const reactantMass = Math.max(0.0001, numVal(inputs, 'reactantMass', 10));
        const mwReactant = Math.max(0.01, numVal(inputs, 'mwReactant', 78));
        const mwProduct = Math.max(0.01, numVal(inputs, 'mwProduct', 78));
        const stoichRatio = Math.max(0.01, numVal(inputs, 'stoichRatio', 1));
        const actualYield = Math.max(0, numVal(inputs, 'actualYield', 8.2));
        const theoretical = (reactantMass / mwReactant) * stoichRatio * mwProduct;
        const pctYield = theoretical > 0 ? (actualYield / theoretical) * 100 : 0;
        return {
          title: 'Stoichiometric Theoretical & % Practical Yield',
          primary: `${pctYield.toFixed(2)} % Yield`,
          detail: `Theoretical Yield = ${theoretical.toFixed(3)} g · Actual Yield = ${actualYield.toFixed(3)} g.`
        };
      }
      case 'swelling_ash_qc': {
        const sampleWt = Math.max(0.0001, numVal(inputs, 'sampleWt', 2.0));
        const crucibleWt = numVal(inputs, 'crucibleWt', 18.42);
        const postDryWt = numVal(inputs, 'postDryWt', 18.61);
        const residue = Math.max(0, postDryWt - crucibleWt);
        const pct = (residue / sampleWt) * 100;
        return {
          title: 'Gravimetric Ash / Extractive Value',
          primary: `${pct.toFixed(2)} % w/w`,
          detail: `Net residue = ${residue.toFixed(4)} g from ${sampleWt} g air-dried crude drug.`
        };
      }
      case 'arrhenius_t90': {
        const k1 = Math.max(1e-8, numVal(inputs, 'k1', 0.0042));
        const t1C = numVal(inputs, 't1C', 60);
        const t2C = numVal(inputs, 't2C', 25);
        const eaKj = numVal(inputs, 'eaKj', 65);
        const R = 8.314;
        const T1 = t1C + 273.15;
        const T2 = t2C + 273.15;
        const k2 = k1 * Math.exp(((eaKj * 1000) / R) * (1 / T1 - 1 / T2));
        const t90 = k2 > 0 ? 0.105 / k2 : 0;
        return {
          title: 'Arrhenius Accelerated Stability Extrapolation',
          primary: `t90 at ${t2C}°C = ${t90.toFixed(1)} days`,
          detail: `k(${t2C}°C) = ${k2.toExponential(3)} day⁻¹ using Ea = ${eaKj} kJ/mol.`
        };
      }
      case 'hemocytometry_rbc_wbc': {
        const cells = Math.max(0, numVal(inputs, 'cellsCounted', 420));
        const dilution = Math.max(1, numVal(inputs, 'dilution', 200));
        const areaMm2 = Math.max(0.01, numVal(inputs, 'areaMm2', 0.2));
        const depthMm = Math.max(0.01, numVal(inputs, 'depthMm', 0.1));
        const countPerMm3 = (cells * dilution) / (areaMm2 * depthMm);
        return {
          title: 'Neubauer Chamber Cell Count',
          primary: `${Math.round(countPerMm3).toLocaleString()} cells/mm³`,
          detail: `(${countPerMm3.toExponential(2)} cells/µL) across ${areaMm2} mm² × ${depthMm} mm depth.`
        };
      }
      case 'limit_test_ppm': {
        const sampleWtG = Math.max(0.001, numVal(inputs, 'sampleWtG', 1.0));
        const stdVolMl = Math.max(0, numVal(inputs, 'stdVolMl', 1.0));
        const stdConcUgPerMl = Math.max(0, numVal(inputs, 'stdConcUgPerMl', 10));
        const ppm = (stdVolMl * stdConcUgPerMl) / sampleWtG;
        return {
          title: 'Pharmacopoeial Impurity Limit (ppm)',
          primary: `${ppm.toFixed(1)} ppm (${(ppm / 10000).toFixed(4)} %)`,
          detail: `Equivalent to ${(stdVolMl * stdConcUgPerMl).toFixed(1)} µg ion in ${sampleWtG} g sample.`
        };
      }
      default:
        return null;
    }
  }, [mode, inputs]);

  if (mode === 'none' || !output) return null;

  const fieldDefs: Array<{ key: string; label: string; placeholder: string }> = (() => {
    switch (mode) {
      case 'percentage_assay':
        return [
          { key: 'titerMl', label: 'Concordant Titer (mL)', placeholder: '24.5' },
          { key: 'actualN', label: 'Actual Normality / Molarity', placeholder: '0.985' },
          { key: 'nominalN', label: 'Nominal IP Strength (N/M)', placeholder: '1.0' },
          { key: 'eqFactor', label: 'IP Equivalent Factor (g/mL)', placeholder: '0.053' },
          { key: 'sampleWt', label: 'Sample Mass (g)', placeholder: '1.32' }
        ];
      case 'alligation_dilution':
        return [
          { key: 'highPct', label: 'Higher Concentration (%)', placeholder: '95' },
          { key: 'lowPct', label: 'Lower Concentration (%)', placeholder: '0' },
          { key: 'targetPct', label: 'Target Concentration (%)', placeholder: '70' },
          { key: 'totalVol', label: 'Target Volume (mL)', placeholder: '100' }
        ];
      case 'stomatal_index':
        return [
          { key: 'stomataS', label: 'Stomata Count (S)', placeholder: '18' },
          { key: 'epidermalE', label: 'Epidermal Cell Count (E)', placeholder: '102' }
        ];
      case 'percentage_yield':
        return [
          { key: 'reactantMass', label: 'Limiting Reactant Mass (g)', placeholder: '10' },
          { key: 'mwReactant', label: 'MW Reactant (g/mol)', placeholder: '78' },
          { key: 'mwProduct', label: 'MW Product (g/mol)', placeholder: '78' },
          { key: 'stoichRatio', label: 'Molar Ratio (Prod/React)', placeholder: '1' },
          { key: 'actualYield', label: 'Actual Dry Yield (g)', placeholder: '8.2' }
        ];
      case 'swelling_ash_qc':
        return [
          { key: 'sampleWt', label: 'Sample Weight (g)', placeholder: '2.0' },
          { key: 'crucibleWt', label: 'Empty Crucible / Tare (g)', placeholder: '18.42' },
          { key: 'postDryWt', label: 'Crucible + Residue Mass (g)', placeholder: '18.61' }
        ];
      case 'arrhenius_t90':
        return [
          { key: 'k1', label: 'Rate Constant k₁ (day⁻¹)', placeholder: '0.0042' },
          { key: 't1C', label: 'Accelerated Temp T₁ (°C)', placeholder: '60' },
          { key: 't2C', label: 'Storage Temp T₂ (°C)', placeholder: '25' },
          { key: 'eaKj', label: 'Activation Energy Ea (kJ/mol)', placeholder: '65' }
        ];
      case 'hemocytometry_rbc_wbc':
        return [
          { key: 'cellsCounted', label: 'Cells Counted (N)', placeholder: '420' },
          { key: 'dilution', label: 'Dilution Factor', placeholder: '200' },
          { key: 'areaMm2', label: 'Counted Area (mm²)', placeholder: '0.2' },
          { key: 'depthMm', label: 'Chamber Depth (mm)', placeholder: '0.1' }
        ];
      case 'limit_test_ppm':
        return [
          { key: 'sampleWtG', label: 'Sample Weight (g)', placeholder: '1.0' },
          { key: 'stdVolMl', label: 'Standard Solution Volume (mL)', placeholder: '1.0' },
          { key: 'stdConcUgPerMl', label: 'Standard Conc (µg/mL)', placeholder: '10' }
        ];
      default:
        return [];
    }
  })();

  return (
    <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Calculator className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <h4 className="text-sm font-bold text-slate-900 dark:text-white">
            Interactive Practical Calculator
          </h4>
        </div>
        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
          Inputs auto-saved to your lab notebook
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {fieldDefs.map((field) => (
          <label key={field.key} className="block space-y-1 text-xs">
            <span className="font-medium text-slate-600 dark:text-slate-400">
              {field.label}
            </span>
            <input
              type="number"
              step="any"
              value={inputs[field.key] ?? ''}
              placeholder={field.placeholder}
              onChange={(e) => updateField(field.key, e.target.value)}
              className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white tabular-nums focus:outline-none focus:border-emerald-500"
            />
          </label>
        ))}
      </div>

      <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
            {output.title}
          </p>
          <p className="text-xs text-emerald-700/90 dark:text-emerald-400/90">
            {output.detail}
          </p>
        </div>
        <p className="text-lg font-extrabold text-emerald-800 dark:text-emerald-200 tabular-nums shrink-0">
          {output.primary}
        </p>
      </div>
    </div>
  );
}
