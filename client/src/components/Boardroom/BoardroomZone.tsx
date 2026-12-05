import React, { useState } from 'react';
import {
  Users,
  Send,
  Calculator,
  Megaphone,
  Flame,
  Sparkles,
  AlertTriangle,
  Image as ImageIcon,
  CheckCircle2,
} from 'lucide-react';
import type { BoardroomResult } from '@biztwin/shared';
import { useBizTwin } from '../../context/BizTwinContext';
import { api } from '../../services/api';

const QUICK_QUESTIONS = [
  'Should I give 20% off this weekend?',
  'Should I raise Atta & Dal prices by ₹5?',
  'Should I offer free home delivery above ₹299?',
];

export const BoardroomZone: React.FC = () => {
  const {
    demoMode,
    showToast,
    setPosterPrefill,
    setActiveZone,
    liveDemoStep,
    setLiveDemoStep,
  } = useBizTwin();

  const [question, setQuestion] = useState(QUICK_QUESTIONS[0]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<BoardroomResult | null>(null);

  const handleAsk = async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    setQuestion(trimmed);
    setLoading(true);
    try {
      const res = await api.boardroom(trimmed, demoMode);
      setResult(res);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Boardroom debate failed');
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePoster = () => {
    if (!result) return;
    setPosterPrefill({
      productId: result.verdict.suggestedProductId || null,
      offerText: result.verdict.posterOfferSuggestion,
    });
    if (liveDemoStep === 3) {
      setLiveDemoStep(4);
    }
    setActiveZone('grow');
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-6 shadow-sm space-y-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-purple-700" />
            AI Boardroom (Test Decisions Before Spending)
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Ask a business question. Your Accountant, Marketer, and a Tough Customer debate using your real shop numbers.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {QUICK_QUESTIONS.map((q) => (
            <button
              key={q}
              onClick={() => handleAsk(q)}
              disabled={loading}
              className="px-3 py-1.5 rounded-full bg-purple-50 hover:bg-purple-100 text-purple-900 text-xs font-semibold border border-purple-200 transition cursor-pointer"
            >
              {q}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAsk(question);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask your Boardroom (English or Hinglish)..."
            className="flex-1 px-4 py-3 rounded-xl border border-slate-300 text-sm"
          />
          <button
            type="submit"
            disabled={loading || !question.trim()}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-bold text-sm shadow-sm disabled:opacity-50 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            Debate
          </button>
        </form>
      </div>

      {loading && (
        <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4 animate-pulse">
          <div className="h-5 bg-slate-200 rounded w-1/3" />
          <div className="h-20 bg-slate-100 rounded-xl" />
          <div className="h-20 bg-slate-100 rounded-xl" />
          <div className="h-20 bg-slate-100 rounded-xl" />
        </div>
      )}

      {!loading && result && (
        <div className="space-y-4">
          {result.usedFallback && result.fallbackReason && (
            <div className="text-xs bg-amber-50 text-amber-900 border border-amber-200 rounded-xl px-3.5 py-2 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
              <span>{result.fallbackReason}</span>
            </div>
          )}

          {/* Chat-style 3-Persona Debate */}
          <div className="space-y-3">
            {result.debate.map((reply) => {
              const style =
                reply.persona === 'accountant'
                  ? {
                      bg: 'bg-sky-50 border-sky-200',
                      avatarBg: 'bg-sky-700 text-white',
                      icon: Calculator,
                    }
                  : reply.persona === 'marketer'
                    ? {
                        bg: 'bg-emerald-50 border-emerald-200',
                        avatarBg: 'bg-emerald-700 text-white',
                        icon: Megaphone,
                      }
                    : {
                        bg: 'bg-rose-50 border-rose-200',
                        avatarBg: 'bg-rose-700 text-white',
                        icon: Flame,
                      };
              const Icon = style.icon;

              return (
                <div
                  key={reply.persona}
                  className={`rounded-2xl border p-4 shadow-sm flex items-start gap-3 ${style.bg}`}
                >
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${style.avatarBg}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm text-slate-900">
                        {reply.name}
                      </span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white/80 text-slate-600">
                        {reply.role}
                      </span>
                    </div>
                    <p className="text-sm text-slate-800 leading-relaxed">
                      {reply.argument}
                    </p>
                    <div className="text-xs font-semibold text-slate-700 pt-1">
                      Takeaway: {reply.keyPoint}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Verdict Card */}
          <div className="rounded-2xl bg-slate-900 text-white p-5 sm:p-6 shadow-md space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-300" />
                <h3 className="text-lg font-extrabold">Boardroom Verdict</h3>
              </div>
              <span className="px-3 py-1 rounded-full bg-amber-400/20 text-amber-200 border border-amber-300/30 text-xs font-bold">
                {result.verdict.estimateLabel || 'Estimate'}
              </span>
            </div>

            <p className="text-base font-semibold text-emerald-300 leading-snug">
              {result.verdict.recommendation}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="rounded-xl bg-white/10 p-3.5 space-y-1.5">
                <div className="font-bold text-amber-300 uppercase tracking-wider">
                  Key Numbers (Estimate)
                </div>
                <ul className="space-y-1 text-slate-200 list-disc pl-4">
                  {result.verdict.keyNumbers.map((n, i) => (
                    <li key={i}>{n}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl bg-white/10 p-3.5 space-y-1.5">
                <div className="font-bold text-sky-300 uppercase tracking-wider">
                  Assumptions
                </div>
                <ul className="space-y-1 text-slate-200 list-disc pl-4">
                  {result.verdict.assumptions.map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl bg-white/10 p-3.5 space-y-1.5">
                <div className="font-bold text-rose-300 uppercase tracking-wider">
                  Risks to Watch
                </div>
                <ul className="space-y-1 text-slate-200 list-disc pl-4">
                  {result.verdict.risks.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/15">
              <div className="flex items-center gap-2 text-xs text-slate-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Next: {result.verdict.suggestedNextAction}</span>
              </div>

              <button
                onClick={handleCreatePoster}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm shadow-sm transition cursor-pointer"
              >
                <ImageIcon className="w-4 h-4" />
                Create poster for this →
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
