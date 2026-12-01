import { StandardizedPracticalRecord } from '../types';
import {
  DigitalPracticalNotebookRecord,
  NotebookSectionOverrides
} from './practicalNotebookTypes';

function escapeCsv(raw: unknown): string {
  const s = raw === undefined || raw === null ? '' : String(raw);
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function exportNotebookRecordCsv(
  record: DigitalPracticalNotebookRecord,
  master: StandardizedPracticalRecord
): string {
  const lines: string[] = [];
  lines.push(`# PharmaLab Digital Practical Notebook Export (P5.5)`);
  lines.push(`# Experiment: ${master.title}`);
  lines.push(`# Course: ${record.subjectCode} - ${record.subjectTitle} (${record.semesterLabel})`);
  lines.push(`# Record ID: ${record.recordId} | Status: ${record.notebookStatus} | Basis: ${record.completionBasis}`);
  lines.push(`# Last Saved: ${new Date(record.lastSavedAt).toISOString()}`);
  lines.push('');
  lines.push('Section,Origin,Label,Conditions_Or_Unit,Data,Notes');

  for (const row of record.richObservationRows) {
    const colSummary = master.observationColumns
      .map((col) => `${col.label}${col.unit ? ` (${col.unit})` : ''}: ${row.values[col.key] ?? '—'}`)
      .join(' | ');
    const extraCols = Object.entries(row.values)
      .filter(([k]) => !master.observationColumns.some((c) => c.key === k))
      .map(([k, v]) => `${k}: ${v}`)
      .join(' | ');

    lines.push(
      [
        'Observation',
        row.origin === 'simulated' ? 'simulated (P5.4)' : 'student_entered',
        row.trialLabel,
        row.conditions || row.unitsNote || '',
        [colSummary, extraCols].filter(Boolean).join(' | '),
        row.rowNotes || ''
      ]
        .map(escapeCsv)
        .join(',')
    );
  }

  lines.push(
    [
      'Calculation',
      'auto_calculated',
      record.calculationRecord.autoCalculatedLabel,
      '',
      record.calculationRecord.autoCalculatedValue || 'Not computed',
      record.calculationRecord.autoCalculatedDetail
    ]
      .map(escapeCsv)
      .join(',')
  );

  lines.push(
    [
      'Calculation',
      'student_entered',
      'Student Reported Value & Working',
      record.calculationRecord.studentUnit,
      record.calculationRecord.studentEnteredResult || 'Not entered',
      record.calculationRecord.intermediateWork
    ]
      .map(escapeCsv)
      .join(',')
  );

  lines.push(
    [
      'Result',
      'student_entered',
      'Final Lab Result',
      '',
      record.studentResultText,
      record.calculationRecord.mistakeCorrectionNote
    ]
      .map(escapeCsv)
      .join(',')
  );

  return lines.join('\n');
}

export function exportNotebookRecordJson(
  record: DigitalPracticalNotebookRecord,
  master: StandardizedPracticalRecord,
  effective: NotebookSectionOverrides
): string {
  return JSON.stringify(
    {
      schema: 'pharmlab.digital_practical_notebook.v2',
      exportedAt: new Date().toISOString(),
      identity: {
        recordId: record.recordId,
        experimentId: record.experimentId,
        catalogEntryId: record.catalogEntryId,
        semester: record.semesterLabel,
        subjectCode: record.subjectCode,
        subjectTitle: record.subjectTitle,
        experimentTitle: master.title,
        experimentDate: effective.experimentDate,
        notebookStatus: record.notebookStatus,
        completionBasis: record.completionBasis
      },
      academicSections: {
        aim: effective.aim,
        principle: effective.principle,
        requirements: effective.requirementsText,
        procedure: effective.procedureText,
        interpretation: effective.interpretation,
        precautions: effective.precautionsText,
        vivaPreparation: effective.vivaPrepNotes,
        references: effective.referencesText,
        personalNotes: effective.personalNotes
      },
      observations: record.richObservationRows.map((row) => ({
        id: row.id,
        trialLabel: row.trialLabel,
        origin: row.origin,
        sourceSimulationId: row.sourceSimulationId || null,
        conditions: row.conditions || null,
        recordedAt: row.recordedAt,
        unitsNote: row.unitsNote || null,
        values: row.values,
        notes: row.rowNotes || null
      })),
      calculations: {
        autoCalculated: {
          origin: 'auto_calculated',
          label: record.calculationRecord.autoCalculatedLabel,
          value: record.calculationRecord.autoCalculatedValue,
          detail: record.calculationRecord.autoCalculatedDetail
        },
        studentEntered: {
          origin: 'student_entered',
          inputs: record.calculationRecord.inputs,
          studentResult: record.calculationRecord.studentEnteredResult,
          unit: record.calculationRecord.studentUnit,
          intermediateWork: record.calculationRecord.intermediateWork,
          correctionNotes: record.calculationRecord.mistakeCorrectionNote
        }
      },
      finalResult: record.studentResultText,
      modifiedSections: record.modifiedSections,
      revisionCount: record.revisions.length
    },
    null,
    2
  );
}

export function triggerTextDownload(
  filename: string,
  content: string,
  mimeType: string
): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
