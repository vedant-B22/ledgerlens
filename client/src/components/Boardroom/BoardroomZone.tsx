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
      <div className="rounded-[16px] bg-[#141B24] border border-[#243041] p-4 sm:p-6 shadow-lg space-y-4">
        <div>
          <h2 className="font-heading text-xl font-bold text-[#F4F7FA] flex items-center gap-2">
            <Users className="w-5 h-5 text-[#7C6CFF]" />
            AI Boardroom (Test Decisions Before Spending)
          </h2>
          <p className="text-xs sm:text-sm text-[#93A1B3] mt-0.5">
            Ask a business question. Your Accountant, Marketer, and Tough Customer debate using your real shop numbers.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {QUICK_QUESTIONS.map((q) => (
            <button
              key={q}
              onClick={() => handleAsk(q)}
              disabled={loading}
              className="min-h-[44px] px-3.5 py-2 rounded-[12px] bg-[#0B0F14] hover:bg-[#7C6CFF]/15 text-[#F4F7FA] text-xs font-semibold border border-[#243041] hover:border-[#7C6CFF]/50 transition duration-200 cursor-pointer"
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
            className="flex-1 min-h-[44px] px-4 py-2.5 rounded-[12px] border border-[#243041] bg-[#0B0F14] text-[#F4F7FA] text-sm"
          />
          <button
            type="submit"
            disabled={loading || !question.trim()}
            className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-[12px] bg-[#7C6CFF] hover:bg-[#7C6CFF]/90 text-[#F4F7FA] font-bold text-sm disabled:opacity-50 cursor-pointer transition duration-200"
          >
            <Send className="w-4 h-4" />
            Debate
          </button>
        </form>
      </div>

      {loading && (
        <div className="rounded-[16px] bg-[#141B24] border border-[#243041] p-6 space-y-4 animate-pulse">
          <div className="h-5 bg-[#243041] rounded w-1/3" />
          <div className="h-20 bg-[#0B0F14] rounded-[12px]" />
          <div className="h-20 bg-[#0B0F14] rounded-[12px]" />
          <div className="h-20 bg-[#0B0F14] rounded-[12px]" />
        </div>
      )}

      {!loading && result && (
        <div className="space-y-4">
          {result.usedFallback && result.fallbackReason && (
            <div className="text-xs bg-[#FFB020]/10 text-[#FFB020] border border-[#FFB020]/30 rounded-[12px] px-3.5 py-2 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{result.fallbackReason}</span>
            </div>
          )}

          {/* Chat-style 3-Persona Debate */}
          <div className="space-y-3">
            {result.debate.map((reply) => {
              const style =
                reply.persona === 'accountant'
                  ? {
                      border: 'border-[#7C6CFF]/35',
                      avatarBg: 'bg-[#7C6CFF]/20 text-[#7C6CFF] border-[#7C6CFF]/40',
                      badge: 'text-[#7C6CFF]',
                      icon: Calculator,
                    }
                  : reply.persona === 'marketer'
                    ? {
                        border: 'border-[#2EE6A6]/35',
                        avatarBg: 'bg-[#2EE6A6]/20 text-[#2EE6A6] border-[#2EE6A6]/40',
                        badge: 'text-[#2EE6A6]',
                        icon: Megaphone,
                      }
                    : {
                        border: 'border-[#FF5C6C]/35',
                        avatarBg: 'bg-[#FF5C6C]/20 text-[#FF5C6C] border-[#FF5C6C]/40',
                        badge: 'text-[#FF5C6C]',
                        icon: Flame,
                      };
              const Icon = style.icon;

              return (
                <div
                  key={reply.persona}
                  className={`rounded-[16px] bg-[#141B24] border p-4 shadow-md flex items-start gap-3.5 ${style.border}`}
                >
                  <div
                    className={`w-11 h-11 rounded-[12px] border flex items-center justify-center shrink-0 ${style.avatarBg}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-heading font-bold text-sm text-[#F4F7FA]">
                        {reply.name}
                      </span>
                      <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#0B0F14] border border-[#243041] ${style.badge}`}>
                        {reply.role}
                      </span>
                    </div>
                    <p className="text-sm text-[#F4F7FA]/90 leading-relaxed">
                      {reply.argument}
                    </p>
                    <div className="text-xs font-semibold text-[#93A1B3] pt-1">
                      Takeaway: <span className="text-[#F4F7FA]">{reply.keyPoint}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Highlighted Verdict Card */}
          <div className="rounded-[16px] bg-[#141B24] border-2 border-[#7C6CFF]/60 p-5 sm:p-6 shadow-xl shadow-[#7C6CFF]/10 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#7C6CFF]" />
                <h3 className="font-heading text-lg font-bold text-[#F4F7FA]">
                  Boardroom Verdict
                </h3>
              </div>
              <span className="px-3 py-1 rounded-full bg-[#FFB020]/15 text-[#FFB020] border border-[#FFB020]/30 text-xs font-bold">
                {result.verdict.estimateLabel || 'Estimate'}
              </span>
            </div>

            <p className="text-base font-semibold text-[#2EE6A6] leading-snug">
              {result.verdict.recommendation}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="rounded-[12px] bg-[#0B0F14] border border-[#243041] p-3.5 space-y-1.5">
                <div className="font-bold text-[#FFB020] uppercase tracking-wider">
                  Key Numbers (Estimate)
                </div>
                <ul className="space-y-1 text-[#F4F7FA]/90 list-disc pl-4 tabular-nums">
                  {result.verdict.keyNumbers.map((n, i) => (
                    <li key={i}>{n}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-[12px] bg-[#0B0F14] border border-[#243041] p-3.5 space-y-1.5">
                <div className="font-bold text-[#7C6CFF] uppercase tracking-wider">
                  Assumptions
                </div>
                <ul className="space-y-1 text-[#F4F7FA]/90 list-disc pl-4">
                  {result.verdict.assumptions.map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-[12px] bg-[#0B0F14] border border-[#243041] p-3.5 space-y-1.5">
                <div className="font-bold text-[#FF5C6C] uppercase tracking-wider">
                  Risks to Watch
                </div>
                <ul className="space-y-1 text-[#F4F7FA]/90 list-disc pl-4">
                  {result.verdict.risks.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#243041]">
              <div className="flex items-center gap-2 text-xs text-[#93A1B3]">
                <CheckCircle2 className="w-4 h-4 text-[#2EE6A6] shrink-0" />
                <span>Next: {result.verdict.suggestedNextAction}</span>
              </div>

              <button
                onClick={handleCreatePoster}
                className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-[12px] bg-[#2EE6A6] hover:bg-[#2EE6A6]/90 text-[#0B0F14] font-bold text-sm transition duration-200 cursor-pointer"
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
