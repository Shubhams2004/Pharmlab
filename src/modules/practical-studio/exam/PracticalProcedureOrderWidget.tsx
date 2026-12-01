import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import { evaluateProcedureOrder } from './practicalExamBank';
import { PracticalExamQuestion } from './practicalExamTypes';

interface Props {
  question: PracticalExamQuestion;
  submittedResult?: { isCorrect: boolean; feedback: string } | null;
  onSubmitOrder: (order: number[], isCorrect: boolean, summary: string, feedback: string) => void;
}

export default function PracticalProcedureOrderWidget({
  question,
  submittedResult = null,
  onSubmitOrder
}: Props) {
  const proc = question.procedureOrder;
  const [order, setOrder] = useState<number[]>(() => proc?.initialShuffledOrder || []);

  useEffect(() => {
    setOrder(question.procedureOrder?.initialShuffledOrder || []);
  }, [question.id, question.procedureOrder?.initialShuffledOrder]);

  if (!proc) return null;

  const isSubmitted = Boolean(submittedResult);

  const moveItem = (pos: number, dir: -1 | 1) => {
    if (isSubmitted) return;
    const target = pos + dir;
    if (target < 0 || target >= order.length) return;
    const next = [...order];
    const tmp = next[pos];
    next[pos] = next[target];
    next[target] = tmp;
    setOrder(next);
  };

  const handleSubmit = () => {
    const evalRes = evaluateProcedureOrder(question, order);
    const summary = `${evalRes.exactPositions}/${evalRes.totalSteps} steps aligned`;
    onSubmitOrder(order, evalRes.isCorrect, summary, evalRes.feedback);
  };

  return (
    <div className="space-y-3">
      <p className="text-xs text-slate-600 dark:text-slate-400">
        Use the Up / Down controls to arrange the experimental steps in exact chronological order from Step 1 to Step {proc.canonicalSteps.length}.
      </p>

      <div className="space-y-2">
        {order.map((canonicalIdx, pos) => {
          const text = proc.canonicalSteps[canonicalIdx];
          const inExactSpot = isSubmitted && canonicalIdx === pos;
          const wrongSpot = isSubmitted && canonicalIdx !== pos;
          return (
            <div
              key={`${canonicalIdx}_${pos}`}
              className={`p-3 rounded-xl border flex items-center justify-between gap-3 text-xs ${
                inExactSpot
                  ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800'
                  : wrongSpot
                  ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800'
                  : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <span className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 font-mono font-bold text-slate-800 dark:text-slate-200 shrink-0 tabular-nums">
                  {pos + 1}
                </span>
                <span className="text-sm text-slate-800 dark:text-slate-100 leading-relaxed">
                  {text}
                </span>
              </div>

              {!isSubmitted && (
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={pos === 0}
                    onClick={() => moveItem(pos, -1)}
                    aria-label={`Move step ${pos + 1} up`}
                    className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 disabled:opacity-40"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={pos === order.length - 1}
                    onClick={() => moveItem(pos, 1)}
                    aria-label={`Move step ${pos + 1} down`}
                    className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 disabled:opacity-40"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {!isSubmitted && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={handleSubmit}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
          >
            Check Procedure Sequence
          </button>
          <button
            type="button"
            onClick={() => setOrder(proc.initialShuffledOrder)}
            className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Order</span>
          </button>
        </div>
      )}

      {submittedResult && (
        <div
          className={`p-4 rounded-xl border text-xs space-y-2 ${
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
          {!submittedResult.isCorrect && (
            <div className="space-y-1 pt-1">
              <p className="font-bold">Correct Chronological Sequence:</p>
              <ol className="list-decimal pl-5 space-y-0.5">
                {proc.canonicalSteps.map((s, idx) => (
                  <li key={idx}>{s}</li>
                ))}
              </ol>
            </div>
          )}
          <p>{question.explanation}</p>
        </div>
      )}
    </div>
  );
}
