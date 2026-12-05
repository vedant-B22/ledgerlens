import React from 'react';
import {
  Sparkles,
  Camera,
  Mic,
  Users,
  Image as ImageIcon,
  ArrowRight,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { useBizTwin } from '../../context/BizTwinContext';
import { HealthGauge } from './HealthGauge';

export const HomeDashboard: React.FC = () => {
  const {
    snapshot,
    health,
    briefing,
    briefingLoading,
    refreshBriefing,
    setActiveZone,
    setLiveDemoStep,
  } = useBizTwin();

  if (!snapshot || !health) return null;

  const lowStockCount = snapshot.products.filter(
    (p) => p.stock <= p.reorderLevel
  ).length;

  return (
    <div className="space-y-5">
      {/* Health Score Gauge */}
      <HealthGauge health={health} />

      {/* Today's 3 Things (Morning Briefing) */}
      <div className="rounded-2xl bg-gradient-to-br from-teal-700 to-teal-900 text-white p-5 shadow-md">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-white/15">
              <Sparkles className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h2 className="text-lg font-bold leading-tight">
                Today&apos;s 3 Things (Morning Briefing)
              </h2>
              <p className="text-xs text-teal-100">
                {snapshot.shopProfile.name} • {snapshot.shopProfile.city}
              </p>
            </div>
          </div>
          <button
            onClick={() => refreshBriefing()}
            disabled={briefingLoading}
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 transition text-white/90"
            title="Refresh briefing"
          >
            <RefreshCw
              className={`w-4 h-4 ${briefingLoading ? 'animate-spin' : ''}`}
            />
          </button>
        </div>

        {briefingLoading && !briefing ? (
          <div className="space-y-2.5 animate-pulse">
            <div className="h-4 bg-white/20 rounded w-3/4" />
            <div className="h-14 bg-white/15 rounded-xl" />
            <div className="h-14 bg-white/15 rounded-xl" />
            <div className="h-14 bg-white/15 rounded-xl" />
          </div>
        ) : briefing ? (
          <>
            <p className="text-sm sm:text-base text-teal-50 mb-4 leading-relaxed">
              {briefing.explanation}
            </p>
            {briefing.usedFallback && briefing.fallbackReason && (
              <div className="mb-3 flex items-center gap-2 text-xs bg-amber-400/20 text-amber-100 border border-amber-300/30 rounded-lg px-3 py-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>{briefing.fallbackReason}</span>
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {briefing.topThreeActions.map((act, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveZone(act.targetZone)}
                  className="text-left rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 p-3.5 transition flex flex-col justify-between gap-2 group"
                >
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                        #{idx + 1} Action
                      </span>
                      <ArrowRight className="w-4 h-4 text-white/70 group-hover:translate-x-0.5 transition" />
                    </div>
                    <div className="font-semibold text-sm text-white mb-1">
                      {act.title}
                    </div>
                    <p className="text-xs text-teal-100 leading-snug">
                      {act.reason}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </>
        ) : null}
      </div>

      {/* One Connected Story Quick Launch */}
      <div className="rounded-2xl bg-white p-4 sm:p-5 border border-slate-200 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Run Your Shop in One Connected Flow
            </h3>
            <p className="text-xs text-slate-500">
              Every scan, bill, and decision updates your shop&apos;s Health Score live.
            </p>
          </div>
          <button
            onClick={() => {
              setLiveDemoStep(1);
              setActiveZone('see');
            }}
            className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs sm:text-sm shadow-sm transition cursor-pointer"
          >
            Start Guided Live Demo →
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <button
            onClick={() => setActiveZone('see')}
            className="p-3.5 rounded-xl border border-slate-200 hover:border-teal-500 hover:bg-teal-50/40 text-left transition cursor-pointer"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="p-2 rounded-lg bg-teal-100 text-teal-700">
                <Camera className="w-5 h-5" />
              </div>
              {lowStockCount > 0 && (
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700">
                  {lowStockCount} low
                </span>
              )}
            </div>
            <div className="font-bold text-sm text-slate-900">1. Shelf Scan</div>
            <div className="text-xs text-slate-500 mt-0.5">
              Snap shelf &amp; update stock
            </div>
          </button>

          <button
            onClick={() => setActiveZone('talk')}
            className="p-3.5 rounded-xl border border-slate-200 hover:border-teal-500 hover:bg-teal-50/40 text-left transition cursor-pointer"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="p-2 rounded-lg bg-sky-100 text-sky-700">
                <Mic className="w-5 h-5" />
              </div>
            </div>
            <div className="font-bold text-sm text-slate-900">2. Voice Billing</div>
            <div className="text-xs text-slate-500 mt-0.5">
              Speak Hinglish order &amp; bill
            </div>
          </button>

          <button
            onClick={() => setActiveZone('predict')}
            className="p-3.5 rounded-xl border border-slate-200 hover:border-teal-500 hover:bg-teal-50/40 text-left transition cursor-pointer"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="p-2 rounded-lg bg-purple-100 text-purple-700">
                <Users className="w-5 h-5" />
              </div>
            </div>
            <div className="font-bold text-sm text-slate-900">3. AI Boardroom</div>
            <div className="text-xs text-slate-500 mt-0.5">
              Debate offers before spending
            </div>
          </button>

          <button
            onClick={() => setActiveZone('grow')}
            className="p-3.5 rounded-xl border border-slate-200 hover:border-teal-500 hover:bg-teal-50/40 text-left transition cursor-pointer"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="p-2 rounded-lg bg-amber-100 text-amber-700">
                <ImageIcon className="w-5 h-5" />
              </div>
            </div>
            <div className="font-bold text-sm text-slate-900">4. Poster Studio</div>
            <div className="text-xs text-slate-500 mt-0.5">
              1-tap WhatsApp offer ads
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};
