import React from 'react';
import { ArrowLeft, Printer } from 'lucide-react';
import { ResolvedNotebookDocument } from './practicalNotebookTypes';

interface Props {
  documents: ResolvedNotebookDocument[];
  title: string;
  subtitle: string;
  onClosePrintPreview: () => void;
}

/**
 * Safe lightweight formatter rendering headings (###), bullet lists (-),
 * numbered lists (1.), and markdown pipe tables (| a | b |) as pure React nodes.
 * Zero dangerouslySetInnerHTML / raw HTML injection.
 */
function FormattedAcademicText({ text }: { text: string }) {
  if (!text || !text.trim()) {
    return <p className="text-slate-500 italic">Not recorded.</p>;
  }

  const blocks = text.split(/\n{2,}/);
  return (
    <div className="space-y-2.5 text-[11pt] leading-relaxed text-slate-900">
      {blocks.map((block, bIdx) => {
        const lines = block
          .split('\n')
          .map((l) => l.trimEnd())
          .filter((l) => l.trim().length > 0);
        if (lines.length === 0) return null;

        // Heading block
        if (lines.length === 1 && /^#{1,4}\s+/.test(lines[0])) {
          return (
            <h4 key={bIdx} className="font-bold text-slate-900 pt-1 text-[11.5pt]">
              {lines[0].replace(/^#{1,4}\s+/, '')}
            </h4>
          );
        }

        // Markdown pipe table block
        if (lines.length >= 2 && lines[0].trim().startsWith('|') && lines[1].trim().startsWith('|')) {
          const parseCells = (row: string) =>
            row
              .trim()
              .replace(/^\|/, '')
              .replace(/\|$/, '')
              .split('|')
              .map((c) => c.trim());
          const headers = parseCells(lines[0]);
          const bodyStart = lines[1].includes('---') ? 2 : 1;
          const rows = lines.slice(bodyStart).map(parseCells);
          return (
            <div key={bIdx} className="overflow-x-auto">
              <table className="w-full border-collapse border border-slate-400 text-[10pt]">
                <thead>
                  <tr className="bg-slate-100">
                    {headers.map((h, i) => (
                      <th key={i} className="border border-slate-400 px-2.5 py-1.5 text-left font-bold">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, rIdx) => (
                    <tr key={rIdx}>
                      {headers.map((_, cIdx) => (
                        <td key={cIdx} className="border border-slate-400 px-2.5 py-1.5">
                          {r[cIdx] || ''}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        // Bullet list
        if (lines.every((l) => /^[-*]\s+/.test(l.trim()))) {
          return (
            <ul key={bIdx} className="list-disc pl-5 space-y-1">
              {lines.map((l, i) => (
                <li key={i}>{l.trim().replace(/^[-*]\s+/, '')}</li>
              ))}
            </ul>
          );
        }

        // Numbered list
        if (lines.every((l) => /^\d+\.\s+/.test(l.trim()))) {
          return (
            <ol key={bIdx} className="list-decimal pl-5 space-y-1">
              {lines.map((l, i) => (
                <li key={i}>{l.trim().replace(/^\d+\.\s+/, '')}</li>
              ))}
            </ol>
          );
        }

        return (
          <div key={bIdx} className="space-y-1">
            {lines.map((l, i) => {
              if (/^#{1,4}\s+/.test(l)) {
                return (
                  <h4 key={i} className="font-bold text-slate-900 pt-1 text-[11.5pt]">
                    {l.replace(/^#{1,4}\s+/, '')}
                  </h4>
                );
              }
              return <p key={i}>{l}</p>;
            })}
          </div>
        );
      })}
    </div>
  );
}

export default function PracticalNotebookPrintView({
  documents,
  title,
  subtitle,
  onClosePrintPreview
}: Props) {
  return (
    <div className="space-y-5">
      {/* Screen-only toolbar; automatically hidden during browser print / Save as PDF */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <div className="space-y-0.5">
          <p className="text-sm font-bold text-slate-900 dark:text-white">{title}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {subtitle} · Clean academic print formatting ({documents.length} practical record{documents.length === 1 ? '' : 's'})
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClosePrintPreview}
            className="min-h-[40px] px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Notebook</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[40px] px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Printer className="w-4 h-4" />
            <span>Print / Save as PDF</span>
          </button>
        </div>
      </div>

      {/* Printable Academic Document Sheet */}
      <div className="notebook-print-sheet bg-white text-slate-900 border border-slate-300 rounded-xl p-6 sm:p-10 space-y-10 max-w-4xl mx-auto">
        {documents.map(({ record, master, effectiveSections }, docIdx) => (
          <article
            key={record.recordId}
            className={docIdx > 0 ? 'notebook-print-page-break pt-6 space-y-5' : 'space-y-5'}
          >
            {/* Academic Practical Header */}
            <header className="border-b-2 border-slate-800 pb-3 space-y-1.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-[10pt] text-slate-700">
                <span className="font-semibold">
                  {record.semesterLabel} · {record.subjectCode} — {record.subjectTitle}
                </span>
                <span className="tabular-nums">
                  Date: {effectiveSections.experimentDate || '—'} · Experiment ID: {record.experimentId}
                </span>
              </div>
              <h1 className="text-xl font-bold text-slate-950 leading-snug">
                {docIdx + 1}. {master.title}
              </h1>
              <p className="text-[9.5pt] text-slate-600">
                Record Status: {record.notebookStatus.replace('_', ' ')} · Verification Basis:{' '}
                {record.completionBasis === 'academically_verified'
                  ? 'Academically Complete Criteria Met'
                  : record.completionBasis === 'self_reported'
                  ? 'Student Self-Reported Complete'
                  : 'In Progress / Draft'}
              </p>
            </header>

            {/* 1. Aim */}
            <section className="space-y-1">
              <h2 className="text-sm font-bold uppercase tracking-wide text-slate-900 border-b border-slate-300 pb-0.5">
                Aim
              </h2>
              <FormattedAcademicText text={effectiveSections.aim} />
            </section>

            {/* 2. Principle / Theory */}
            <section className="space-y-1">
              <h2 className="text-sm font-bold uppercase tracking-wide text-slate-900 border-b border-slate-300 pb-0.5">
                Principle &amp; Theory
              </h2>
              <FormattedAcademicText text={effectiveSections.principle} />
            </section>

            {/* 3. Requirements */}
            <section className="space-y-1">
              <h2 className="text-sm font-bold uppercase tracking-wide text-slate-900 border-b border-slate-300 pb-0.5">
                Requirements (Apparatus &amp; Chemicals)
              </h2>
              <FormattedAcademicText text={effectiveSections.requirementsText} />
            </section>

            {/* 4. Procedure */}
            <section className="space-y-1">
              <h2 className="text-sm font-bold uppercase tracking-wide text-slate-900 border-b border-slate-300 pb-0.5">
                Procedure
              </h2>
              <FormattedAcademicText text={effectiveSections.procedureText} />
            </section>

            {/* 5. Observation Tables */}
            <section className="space-y-2">
              <h2 className="text-sm font-bold uppercase tracking-wide text-slate-900 border-b border-slate-300 pb-0.5">
                Observations &amp; Data
              </h2>
              {record.richObservationRows.length === 0 ? (
                <p className="text-[10.5pt] text-slate-600 italic">No observation trials recorded.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse border border-slate-400 text-[9.5pt] tabular-nums">
                    <thead>
                      <tr className="bg-slate-100">
                        <th className="border border-slate-400 px-2 py-1.5 text-left">Trial / Label</th>
                        <th className="border border-slate-400 px-2 py-1.5 text-left">Origin</th>
                        {master.observationColumns.map((col) => (
                          <th key={col.key} className="border border-slate-400 px-2 py-1.5 text-left">
                            {col.label}
                            {col.unit ? ` (${col.unit})` : ''}
                          </th>
                        ))}
                        <th className="border border-slate-400 px-2 py-1.5 text-left">Conditions / Time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {record.richObservationRows.map((row) => (
                        <tr key={row.id}>
                          <td className="border border-slate-400 px-2 py-1.5 font-medium">{row.trialLabel}</td>
                          <td className="border border-slate-400 px-2 py-1.5">
                            {row.origin === 'simulated' ? 'Simulated (P5.4)' : 'Student Bench'}
                          </td>
                          {master.observationColumns.map((col) => (
                            <td key={col.key} className="border border-slate-400 px-2 py-1.5">
                              {row.values[col.key] || '—'}
                            </td>
                          ))}
                          <td className="border border-slate-400 px-2 py-1.5">
                            {[row.conditions, row.recordedAt, row.rowNotes].filter(Boolean).join(' · ') || '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* 6. Calculations */}
            <section className="space-y-1.5">
              <h2 className="text-sm font-bold uppercase tracking-wide text-slate-900 border-b border-slate-300 pb-0.5">
                Calculations
              </h2>
              {master.equations.length > 0 && (
                <ul className="list-disc pl-5 text-[10pt] space-y-0.5">
                  {master.equations.map((eq) => (
                    <li key={eq.id}>
                      <strong>{eq.label}:</strong> <span className="font-mono">{eq.formula}</span> ({eq.units})
                    </li>
                  ))}
                </ul>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[10pt] pt-1">
                <div className="border border-slate-300 p-2.5 rounded">
                  <p className="font-bold text-slate-800">Auto-Calculated Reference ({record.calculationRecord.autoCalculatedLabel})</p>
                  <p className="tabular-nums font-semibold">{record.calculationRecord.autoCalculatedValue || 'Not computed'}</p>
                  <p className="text-slate-600">{record.calculationRecord.autoCalculatedDetail}</p>
                </div>
                <div className="border border-slate-300 p-2.5 rounded">
                  <p className="font-bold text-slate-800">Student-Entered Value</p>
                  <p className="tabular-nums font-semibold">
                    {record.calculationRecord.studentEnteredResult || 'Not entered'}{' '}
                    {record.calculationRecord.studentUnit}
                  </p>
                  {record.calculationRecord.mistakeCorrectionNote && (
                    <p className="text-slate-700">Correction: {record.calculationRecord.mistakeCorrectionNote}</p>
                  )}
                </div>
              </div>
              {record.calculationRecord.intermediateWork && (
                <div className="pt-1">
                  <p className="text-[10pt] font-bold">Intermediate Calculation Steps:</p>
                  <FormattedAcademicText text={record.calculationRecord.intermediateWork} />
                </div>
              )}
            </section>

            {/* 7. Result & Interpretation */}
            <section className="space-y-1">
              <h2 className="text-sm font-bold uppercase tracking-wide text-slate-900 border-b border-slate-300 pb-0.5">
                Result &amp; Interpretation
              </h2>
              <p className="text-[11pt] font-medium">
                <strong>Result:</strong> {record.studentResultText || 'Pending entry.'}
              </p>
              <FormattedAcademicText text={effectiveSections.interpretation} />
            </section>

            {/* 8. Precautions */}
            <section className="space-y-1">
              <h2 className="text-sm font-bold uppercase tracking-wide text-slate-900 border-b border-slate-300 pb-0.5">
                Precautions
              </h2>
              <FormattedAcademicText text={effectiveSections.precautionsText} />
            </section>

            {/* 9. References */}
            <section className="space-y-1">
              <h2 className="text-sm font-bold uppercase tracking-wide text-slate-900 border-b border-slate-300 pb-0.5">
                References
              </h2>
              <FormattedAcademicText text={effectiveSections.referencesText} />
            </section>
          </article>
        ))}
      </div>
    </div>
  );
}
