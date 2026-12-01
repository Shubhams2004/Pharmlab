import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Award,
  BookOpen,
  ExternalLink,
  Link2,
  ShieldCheck,
  Tag
} from 'lucide-react';
import {
  ALL_HISTOLOGY_BY_ID,
  ALL_HISTOLOGY_SPECIMENS,
  HISTOLOGY_SYSTEM_META,
  TISSUE_COMPARISON_BY_ID,
  TISSUE_COMPARISON_PRESETS
} from './expandedHistologyCatalog';
import { DigestiveHistologySpecimen, TissueComparisonPreset } from './types';
import VirtualMicroscopeViewer from './VirtualMicroscopeViewer';

interface TissueComparisonLabProps {
  initialComparisonId?: string | null;
  initialLeftSpecimenId?: string | null;
  onOpenSpecimenInLearn: (specimenId: string) => void;
  onRecordComparisonAnswer?: (params: {
    questionId: string;
    specimenId: string;
    prompt: string;
    submittedAnswer: string;
    correctAnswer: string;
    explanation: string;
    isCorrect: boolean;
  }) => void;
}

export default function TissueComparisonLab({
  initialComparisonId,
  initialLeftSpecimenId,
  onOpenSpecimenInLearn,
  onRecordComparisonAnswer
}: TissueComparisonLabProps) {
  const initialPreset: TissueComparisonPreset = useMemo(() => {
    if (initialComparisonId && TISSUE_COMPARISON_BY_ID[initialComparisonId]) {
      return TISSUE_COMPARISON_BY_ID[initialComparisonId];
    }
    if (initialLeftSpecimenId) {
      const matched = TISSUE_COMPARISON_PRESETS.find(
        (p) =>
          p.leftSpecimenId === initialLeftSpecimenId ||
          p.rightSpecimenId === initialLeftSpecimenId ||
          p.additionalSpecimenIds?.includes(initialLeftSpecimenId)
      );
      if (matched) return matched;
    }
    return TISSUE_COMPARISON_PRESETS[0];
  }, [initialComparisonId, initialLeftSpecimenId]);

  const [selectedPresetId, setSelectedPresetId] = useState<string>(initialPreset.id);
  const [leftSpecimenId, setLeftSpecimenId] = useState<string>(initialPreset.leftSpecimenId);
  const [rightSpecimenId, setRightSpecimenId] = useState<string>(initialPreset.rightSpecimenId);

  const [leftViewId, setLeftViewId] = useState<string>('primary');
  const [rightViewId, setRightViewId] = useState<string>('primary');
  const [leftStructureId, setLeftStructureId] = useState<string | null>(null);
  const [rightStructureId, setRightStructureId] = useState<string | null>(null);

  const [syncZoom, setSyncZoom] = useState<boolean>(true);
  const [sharedZoom, setSharedZoom] = useState<number>(1);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, number>>({});

  useEffect(() => {
    if (initialComparisonId && TISSUE_COMPARISON_BY_ID[initialComparisonId]) {
      const p = TISSUE_COMPARISON_BY_ID[initialComparisonId];
      setSelectedPresetId(p.id);
      setLeftSpecimenId(p.leftSpecimenId);
      setRightSpecimenId(p.rightSpecimenId);
      setLeftViewId('primary');
      setRightViewId('primary');
      setLeftStructureId(null);
      setRightStructureId(null);
      setSharedZoom(1);
      setMcqAnswers({});
    }
  }, [initialComparisonId]);

  const leftSpecimen: DigestiveHistologySpecimen =
    ALL_HISTOLOGY_BY_ID[leftSpecimenId] || ALL_HISTOLOGY_SPECIMENS[0];
  const rightSpecimen: DigestiveHistologySpecimen =
    ALL_HISTOLOGY_BY_ID[rightSpecimenId] || ALL_HISTOLOGY_SPECIMENS[1];

  const activePreset = useMemo(() => {
    const byId = TISSUE_COMPARISON_BY_ID[selectedPresetId];
    if (
      byId &&
      ((byId.leftSpecimenId === leftSpecimenId && byId.rightSpecimenId === rightSpecimenId) ||
        (byId.leftSpecimenId === rightSpecimenId && byId.rightSpecimenId === leftSpecimenId) ||
        (byId.leftSpecimenId === leftSpecimenId &&
          byId.additionalSpecimenIds?.includes(rightSpecimenId)) ||
        (byId.additionalSpecimenIds?.includes(leftSpecimenId) &&
          byId.rightSpecimenId === rightSpecimenId))
    ) {
      return byId;
    }
    return (
      TISSUE_COMPARISON_PRESETS.find(
        (p) =>
          (p.leftSpecimenId === leftSpecimenId && p.rightSpecimenId === rightSpecimenId) ||
          (p.leftSpecimenId === rightSpecimenId && p.rightSpecimenId === leftSpecimenId)
      ) || null
    );
  }, [selectedPresetId, leftSpecimenId, rightSpecimenId]);

  const handleSelectPreset = (preset: TissueComparisonPreset) => {
    setSelectedPresetId(preset.id);
    setLeftSpecimenId(preset.leftSpecimenId);
    setRightSpecimenId(preset.rightSpecimenId);
    setLeftViewId('primary');
    setRightViewId('primary');
    setLeftStructureId(null);
    setRightStructureId(null);
    setSharedZoom(1);
    setMcqAnswers({});
  };

  const handleSwapSides = () => {
    setLeftSpecimenId(rightSpecimen.id);
    setRightSpecimenId(leftSpecimen.id);
    setLeftViewId(rightViewId);
    setRightViewId(leftViewId);
    setLeftStructureId(null);
    setRightStructureId(null);
  };

  const dynamicComparisonRows = useMemo(() => {
    if (activePreset) return activePreset.rows;
    return [
      {
        criterion: 'Tissue Architecture',
        leftValue: leftSpecimen.tissueIdentificationGuide,
        rightValue: rightSpecimen.tissueIdentificationGuide
      },
      {
        criterion: 'Cell Arrangement',
        leftValue: leftSpecimen.histologicalCharacteristics[0] || leftSpecimen.tissueName,
        rightValue: rightSpecimen.histologicalCharacteristics[0] || rightSpecimen.tissueName
      },
      {
        criterion: 'Identifying Microscopic Features',
        leftValue: leftSpecimen.keyMicroscopicStructures.slice(0, 3).join(' · '),
        rightValue: rightSpecimen.keyMicroscopicStructures.slice(0, 3).join(' · ')
      },
      {
        criterion: 'Stain & Scope',
        leftValue: `${leftSpecimen.stain} (${leftSpecimen.magnificationNote})`,
        rightValue: `${rightSpecimen.stain} (${rightSpecimen.magnificationNote})`
      },
      {
        criterion: 'Practical Exam Clues',
        leftValue: leftSpecimen.practicalExamPoints[0] || leftSpecimen.spottingCluePrompt,
        rightValue: rightSpecimen.practicalExamPoints[0] || rightSpecimen.spottingCluePrompt
      }
    ];
  }, [activePreset, leftSpecimen, rightSpecimen]);

  const specimensBySystem = useMemo(() => {
    return HISTOLOGY_SYSTEM_META.map((sys) => ({
      system: sys,
      specimens: ALL_HISTOLOGY_SPECIMENS.filter((s) => (s.systemId || 'digestive') === sys.id)
    })).filter((g) => g.specimens.length > 0);
  }, []);

  return (
    <div className="space-y-5">
      {/* Preset Bar & Custom A-vs-B Controls */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Side-by-Side Differential Microscopy
            </p>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              Tissue Comparison Laboratory
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSyncZoom((v) => !v)}
              className={`min-h-[32px] px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                syncZoom
                  ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                  : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Link2 className="w-3.5 h-3.5" />
              <span>Sync Zoom {syncZoom ? 'On' : 'Off'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowLabels((v) => !v)}
              className={`min-h-[32px] px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                showLabels
                  ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                  : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Tag className="w-3.5 h-3.5" />
              <span>Pins {showLabels ? 'On' : 'Off'}</span>
            </button>

            <button
              type="button"
              onClick={handleSwapSides}
              className="min-h-[32px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:border-emerald-500/40 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <ArrowLeftRight className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Swap A / B</span>
            </button>
          </div>
        </div>

        {/* High-yield Exam Comparison Presets */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {TISSUE_COMPARISON_PRESETS.map((preset) => {
            const active = activePreset?.id === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset)}
                className={`min-h-[34px] px-3 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-emerald-500/40'
                }`}
              >
                {preset.title}
              </button>
            );
          })}
        </div>

        {/* Arbitrary A / B Slide Selectors + Optional Trio Quick-Swap */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
          <div className="space-y-1">
            <label
              htmlFor="cmp-select-left"
              className="block text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400"
            >
              Specimen A (Left Microscope)
            </label>
            <select
              id="cmp-select-left"
              value={leftSpecimen.id}
              onChange={(e) => {
                setSelectedPresetId('');
                setLeftSpecimenId(e.target.value);
                setLeftViewId('primary');
                setLeftStructureId(null);
              }}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs sm:text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
            >
              {specimensBySystem.map((group) => (
                <optgroup key={group.system.id} label={group.system.label}>
                  {group.specimens.map((s) => (
                    <option key={s.id} value={s.id}>
                      #{s.orderIndex} · {s.organName} ({s.stain.split('(')[0].trim()})
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="cmp-select-right"
              className="block text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400"
            >
              Specimen B (Right Microscope)
            </label>
            <select
              id="cmp-select-right"
              value={rightSpecimen.id}
              onChange={(e) => {
                setSelectedPresetId('');
                setRightSpecimenId(e.target.value);
                setRightViewId('primary');
                setRightStructureId(null);
              }}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs sm:text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
            >
              {specimensBySystem.map((group) => (
                <optgroup key={group.system.id} label={group.system.label}>
                  {group.specimens.map((s) => (
                    <option key={s.id} value={s.id}>
                      #{s.orderIndex} · {s.organName} ({s.stain.split('(')[0].trim()})
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
        </div>

        {/* Trio / Companion Quick Swap when preset includes additionalSpecimenIds */}
        {activePreset?.additionalSpecimenIds && activePreset.additionalSpecimenIds.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
            <span className="font-mono text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Companion Slides in Group:
            </span>
            {[
              activePreset.leftSpecimenId,
              activePreset.rightSpecimenId,
              ...activePreset.additionalSpecimenIds
            ].map((id) => {
              const spec = ALL_HISTOLOGY_BY_ID[id];
              if (!spec) return null;
              const isLoaded = leftSpecimen.id === id || rightSpecimen.id === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    if (leftSpecimen.id !== id && rightSpecimen.id !== id) {
                      setRightSpecimenId(id);
                      setRightViewId('primary');
                      setRightStructureId(null);
                    }
                  }}
                  className={`px-2.5 py-1 rounded-md border text-xs font-medium whitespace-nowrap ${
                    isLoaded
                      ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-emerald-500/40'
                  }`}
                >
                  {spec.organName}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Dual Side-by-Side Virtual Microscopes */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {[
          {
            side: 'A',
            specimen: leftSpecimen,
            viewId: leftViewId,
            setViewId: setLeftViewId,
            structureId: leftStructureId,
            setStructureId: setLeftStructureId
          },
          {
            side: 'B',
            specimen: rightSpecimen,
            viewId: rightViewId,
            setViewId: setRightViewId,
            structureId: rightStructureId,
            setStructureId: setRightStructureId
          }
        ].map((pane) => (
          <div key={pane.side} className="space-y-2.5">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400">
                  Specimen {pane.side} · {pane.specimen.systemLabel || 'Histology'} ·{' '}
                  {pane.specimen.stain}
                </p>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {pane.specimen.organName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onOpenSpecimenInLearn(pane.specimen.id)}
                className="min-h-[30px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:border-emerald-500/40 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <BookOpen className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Study Slide</span>
              </button>
            </div>

            <VirtualMicroscopeViewer
              specimen={pane.specimen}
              activeViewId={pane.viewId}
              onSelectViewId={(id) => {
                pane.setViewId(id);
                pane.setStructureId(null);
              }}
              selectedStructureId={pane.structureId}
              onSelectStructureId={pane.setStructureId}
              showLabels={showLabels}
              onToggleLabels={() => setShowLabels((v) => !v)}
              maskIdentity={false}
              compact
              externalZoom={syncZoom ? sharedZoom : undefined}
              onZoomChange={syncZoom ? (z) => setSharedZoom(z) : undefined}
            />

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5 truncate min-w-0">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span className="truncate">{pane.specimen.attribution}</span>
              </span>
              {pane.specimen.sourceUrl && (
                <a
                  href={pane.specimen.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 hover:underline font-medium whitespace-nowrap"
                >
                  <span>Source</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Comparative Histology Matrix */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              {activePreset
                ? `${activePreset.title} — Differential Comparison`
                : `${leftSpecimen.organName} vs ${rightSpecimen.organName} — Live Comparison`}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {activePreset
                ? activePreset.subtitle
                : 'Side-by-side comparison generated from verified specimen records.'}
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60">
                <th className="py-2.5 px-4 font-mono text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 w-44">
                  Criterion
                </th>
                <th className="py-2.5 px-4 font-bold text-slate-900 dark:text-white">
                  A · {leftSpecimen.organName}
                </th>
                <th className="py-2.5 px-4 font-bold text-slate-900 dark:text-white">
                  B · {rightSpecimen.organName}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {dynamicComparisonRows.map((row) => (
                <tr key={row.criterion} className="align-top">
                  <td className="py-3 px-4 font-semibold text-slate-800 dark:text-slate-200 bg-slate-50/40 dark:bg-slate-950/40">
                    {row.criterion}
                  </td>
                  <td className="py-3 px-4 text-slate-700 dark:text-slate-300 leading-relaxed">
                    {row.leftValue}
                  </td>
                  <td className="py-3 px-4 text-slate-700 dark:text-slate-300 leading-relaxed">
                    {row.rightValue}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {activePreset?.examTakeaway && (
          <div className="px-4 sm:px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-emerald-500/10 text-xs sm:text-sm text-slate-800 dark:text-slate-200">
            <strong className="text-emerald-700 dark:text-emerald-400">Exam Takeaway: </strong>
            {activePreset.examTakeaway}
          </div>
        )}
      </section>

      {/* Differential Comparison Practice Questions */}
      {activePreset && activePreset.comparisonQuestions.length > 0 && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Differential Identification Questions ({activePreset.comparisonQuestions.length})
            </h3>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {activePreset.comparisonQuestions.map((q, qIdx) => {
              const chosen = mcqAnswers[q.id];
              const answered = typeof chosen === 'number';
              return (
                <div
                  key={q.id}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    <span>Comparison Check {qIdx + 1}</span>
                    <span className="uppercase">{q.difficulty}</span>
                  </div>
                  <p className="font-semibold text-slate-900 dark:text-white leading-relaxed text-xs sm:text-sm">
                    {q.question}
                  </p>
                  <div className="space-y-1.5">
                    {q.options.map((opt, optIdx) => {
                      const isPicked = chosen === optIdx;
                      const isRight = q.correctIndex === optIdx;
                      let btnStyle =
                        'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-emerald-500/40';
                      if (answered) {
                        if (isRight) {
                          btnStyle =
                            'bg-emerald-500/15 border-emerald-500 text-emerald-800 dark:text-emerald-200 font-semibold';
                        } else if (isPicked) {
                          btnStyle =
                            'bg-rose-500/15 border-rose-500 text-rose-800 dark:text-rose-200';
                        }
                      }
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            setMcqAnswers((prev) => ({ ...prev, [q.id]: optIdx }));
                            onRecordComparisonAnswer?.({
                              questionId: q.id,
                              specimenId: activePreset.leftSpecimenId,
                              prompt: q.question,
                              submittedAnswer: opt,
                              correctAnswer: q.options[q.correctIndex],
                              explanation: q.explanation,
                              isCorrect: optIdx === q.correctIndex
                            });
                          }}
                          className={`w-full text-left px-3 py-2 rounded-lg border transition-colors ${btnStyle}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {answered && (
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed pt-1 border-t border-slate-200/70 dark:border-slate-800">
                      {q.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
