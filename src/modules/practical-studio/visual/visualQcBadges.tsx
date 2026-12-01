import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  FileWarning,
  ShieldAlert,
  ShieldCheck,
  XCircle
} from 'lucide-react';
import { VisualQcStatus } from './practicalVisualTypes';

export const VISUAL_QC_BADGE_META: Record<
  VisualQcStatus,
  {
    cls: string;
    icon: React.ComponentType<{ className?: string }>;
    shortHint: string;
  }
> = {
  'Verified Relevant': {
    cls: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/70',
    icon: CheckCircle2,
    shortHint: 'Academically verified as relevant to this experiment'
  },
  'Source Verified': {
    cls: 'bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-800/70',
    icon: ShieldCheck,
    shortHint: 'Primary textbook, manual, or repository source confirmed'
  },
  'Needs Review': {
    cls: 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/70',
    icon: AlertTriangle,
    shortHint: 'Pending educator/reviewer verification of relevance or labels'
  },
  'Incorrect or Unrelated': {
    cls: 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/70',
    icon: XCircle,
    shortHint: 'Flagged as mismatched or unrelated to this practical'
  },
  'Low Quality': {
    cls: 'bg-orange-50 dark:bg-orange-950/50 text-orange-700 dark:text-orange-300 border-orange-200 dark:border-orange-800/70',
    icon: AlertCircle,
    shortHint: 'Low resolution, blurry, or difficult to read in lab bench view'
  },
  'Missing Attribution': {
    cls: 'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800/70',
    icon: FileWarning,
    shortHint: 'Creator or source credit line needs completion'
  },
  'Missing License Information': {
    cls: 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800/70',
    icon: ShieldAlert,
    shortHint: 'Reuse license must be verified before curriculum distribution'
  }
};

export function VisualQcStatusChip({ status }: { status: VisualQcStatus }) {
  const meta = VISUAL_QC_BADGE_META[status];
  const Icon = meta.icon;
  return (
    <span
      title={meta.shortHint}
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] font-semibold ${meta.cls}`}
    >
      <Icon className="w-3 h-3 shrink-0" />
      <span>{status}</span>
    </span>
  );
}
