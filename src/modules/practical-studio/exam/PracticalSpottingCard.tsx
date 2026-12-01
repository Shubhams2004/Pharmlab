import React, { useState } from 'react';
import { CheckCircle2, Eye, EyeOff, HelpCircle, Image as ImageIcon, XCircle } from 'lucide-react';
import { evaluateSpottingAnswer } from './practicalExamBank';
import { PracticalExamQuestion } from './practicalExamTypes';

interface Props {
  question: PracticalExamQuestion;
  hideAnswerUntilSubmit?: boolean;
  submittedResult?: { isCorrect: boolean; userSummary: string; feedback: string } | null;
  onSubmitAnswer: (isCorrect: boolean, userSummary: string, feedback: string) => void;
}

export default function PracticalSpottingCard({
  question,
  hideAnswerUntilSubmit = true,
  submittedResult = null,
  onSubmitAnswer
}: Props) {
  const sp = question.spotting;
  const [typedName, setTypedName] = useState('');
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [showLabels, setShowLabels] = useState<boolean>(Boolean(sp?.labeledByDefault));
  const [showHint, setShowHint] = useState(false);

  if (!sp) return null;

  const isSubmitted = Boolean(submittedResult);
  const canRevealLabels = !hideAnswerUntilSubmit || isSubmitted;

  const handleSubmit = () => {
    const res = evaluateSpottingAnswer(question, typedName, selectedOpt);
    const summary =
      selectedOpt !== null
        ? sp.options[selectedOpt] || ''
        : typedName.trim() || 'No identification entered';
    onSubmitAnswer(res.isCorrect, summary, res.feedback);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-semibold inline-flex items-center gap-1.5">
          <ImageIcon className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>Spot Category: {sp.specimenCategory}</span>
        </span>

        {sp.annotations.length > 0 && (
          <button
            type="button"
            disabled={!canRevealLabels && !showLabels}
            onClick={() => setShowLabels((v) => !v)}
            className="min-h-[34px] px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-50 inline-flex items-center gap-1.5"
          >
            {showLabels ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>
              {showLabels
                ? 'Hide Image Labels (Exam View)'
                : canRevealLabels
                ? `Show Verified Labels (${sp.annotations.length})`
                : 'Unlabeled Exam View (Submit to Unlock Labels)'}
            </span>
          </button>
        )}
      </div>

      {/* Authentic Visual Viewer with Optional Verified Labels */}
      <div className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-950 flex items-center justify-center max-h-[380px]">
        <img
          src={sp.imageUrl}
          alt={
            isSubmitted
              ? sp.title
              : `Unlabeled ${sp.specimenCategory} for practical spotting identification`
          }
          className="max-h-[370px] w-auto object-contain"
        />
        {showLabels &&
          canRevealLabels &&
          sp.annotations.map((ann, idx) => (
            <div
              key={ann.id}
              style={{ left: `${ann.xPct}%`, top: `${ann.yPct}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
            >
              <span className="px-2 py-0.5 rounded-md bg-slate-900/90 text-white border border-emerald-400 text-[11px] font-semibold shadow-sm whitespace-nowrap">
                {idx + 1}. {ann.label}
              </span>
            </div>
          ))}
      </div>

      <p className="text-[11px] text-slate-500 dark:text-slate-400">
        Source: {sp.sourceName} · {sp.attribution} · License: {sp.license}
      </p>

      {/* Identification Inputs */}
      <div className="space-y-3">
        <label className="block space-y-1 text-xs">
          <span className="font-semibold text-slate-700 dark:text-slate-300">
            Option A — Type Identification (Apparatus / Instrument / Specimen Name)
          </span>
          <input
            type="text"
            disabled={isSubmitted}
            value={typedName}
            onChange={(e) => {
              setTypedName(e.target.value);
              setSelectedOpt(null);
            }}
            placeholder="e.g., Compound Microscope, Gutzeit Apparatus, Nephron..."
            className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white disabled:opacity-70"
          />
        </label>

        {sp.options.length > 1 && (
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Option B — Or Select Matching Identification
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {sp.options.map((opt, idx) => {
                const picked = selectedOpt === idx;
                const isRight = idx === sp.correctOptionIndex;
                let cls =
                  'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200';
                if (isSubmitted && (!hideAnswerUntilSubmit || isSubmitted)) {
                  if (isRight) {
                    cls =
                      'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-900 dark:text-emerald-200 font-semibold';
                  } else if (picked) {
                    cls =
                      'bg-rose-50 dark:bg-rose-950/50 border-rose-500 text-rose-900 dark:text-rose-200';
                  }
                } else if (picked) {
                  cls =
                    'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-900 dark:text-emerald-200 font-semibold';
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={isSubmitted}
                    onClick={() => {
                      setSelectedOpt(idx);
                      setTypedName('');
                    }}
                    className={`p-3 rounded-xl border text-left text-xs transition-colors ${cls}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {!isSubmitted && (
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!typedName.trim() && selectedOpt === null}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold"
          >
            Submit Spotting Answer
          </button>
        )}

        {!hideAnswerUntilSubmit && (
          <button
            type="button"
            onClick={() => setShowHint((v) => !v)}
            className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>{showHint ? 'Hide Hint' : 'Show Hint'}</span>
          </button>
        )}
      </div>

      {showHint && !hideAnswerUntilSubmit && (
        <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200">
          <strong>Hint:</strong> {question.hint}
        </div>
      )}

      {submittedResult && (
        <div
          className={`p-4 rounded-xl border text-xs space-y-1.5 ${
            submittedResult.isCorrect
              ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200'
          }`}
        >
          <p className="font-bold flex items-center gap-1.5 text-sm">
            {submittedResult.isCorrect ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <XCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{submittedResult.feedback}</span>
          </p>
          <p className="leading-relaxed">
            <strong>Scientific Explanation:</strong> {question.explanation}
          </p>
        </div>
      )}
    </div>
  );
}
