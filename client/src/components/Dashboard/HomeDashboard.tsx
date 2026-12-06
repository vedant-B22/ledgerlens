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
  Receipt,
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
    <div className="space-y-6">
      {/* Health Score Ring */}
      <HealthGauge health={health} />

      {/* Three Actions for Today */}
      <div className="rounded-[16px] bg-[#141B24] border border-[#7C6CFF]/35 p-5 shadow-lg shadow-black/20 relative overflow-hidden">
        <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-[#7C6CFF]/10 blur-2xl pointer-events-none" />
        <div className="flex items-start justify-between gap-3 mb-3 relative">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-[12px] bg-[#7C6CFF]/15 border border-[#7C6CFF]/30">
              <Sparkles className="w-5 h-5 text-[#7C6CFF]" />
            </div>
            <div>
              <h2 className="font-heading text-lg font-bold text-[#F4F7FA] leading-tight">
                Today&apos;s 3 Things
              </h2>
              <p className="text-xs text-[#93A1B3]">
                {snapshot.shopProfile.name} • {snapshot.shopProfile.city}
              </p>
            </div>
          </div>
          <button
            onClick={() => refreshBriefing()}
            disabled={briefingLoading}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-[12px] bg-[#0B0F14] hover:bg-[#243041] border border-[#243041] transition duration-200 text-[#93A1B3] hover:text-[#F4F7FA] cursor-pointer"
            title="Refresh briefing"
            aria-label="Refresh briefing"
          >
            <RefreshCw
              className={`w-4 h-4 ${briefingLoading ? 'animate-spin text-[#7C6CFF]' : ''}`}
            />
          </button>
        </div>

        {briefingLoading && !briefing ? (
          <div className="space-y-3 animate-pulse">
            <div className="h-4 bg-[#243041] rounded w-3/4" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="h-24 bg-[#0B0F14] rounded-[12px] border border-[#243041]" />
              <div className="h-24 bg-[#0B0F14] rounded-[12px] border border-[#243041]" />
              <div className="h-24 bg-[#0B0F14] rounded-[12px] border border-[#243041]" />
            </div>
          </div>
        ) : briefing ? (
          <>
            <p className="text-sm sm:text-base text-[#F4F7FA]/90 mb-4 leading-relaxed">
              {briefing.explanation}
            </p>
            {briefing.usedFallback && briefing.fallbackReason && (
              <div className="mb-3 flex items-center gap-2 text-xs bg-[#FFB020]/10 text-[#FFB020] border border-[#FFB020]/30 rounded-[12px] px-3 py-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{briefing.fallbackReason}</span>
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {briefing.topThreeActions.map((act, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveZone(act.targetZone)}
                  className="text-left min-h-[44px] rounded-[12px] bg-[#0B0F14]/80 hover:bg-[#0B0F14] border border-[#243041] hover:border-[#2EE6A6]/60 p-4 transition duration-200 flex flex-col justify-between gap-2 group cursor-pointer"
                >
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#2EE6A6]">
                        #{idx + 1} Action
                      </span>
                      <ArrowRight className="w-4 h-4 text-[#93A1B3] group-hover:text-[#2EE6A6] group-hover:translate-x-0.5 transition duration-200" />
                    </div>
                    <div className="font-semibold text-sm text-[#F4F7FA] mb-1">
                      {act.title}
                    </div>
                    <p className="text-xs text-[#93A1B3] leading-snug">
                      {act.reason}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </>
        ) : null}
      </div>

      {/* Quick Buttons */}
      <div className="rounded-[16px] bg-[#141B24] p-4 sm:p-5 border border-[#243041]">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="font-heading text-base font-bold text-[#F4F7FA]">
              Quick Actions
            </h3>
            <p className="text-xs text-[#93A1B3]">
              Every scan, bill, and decision updates your Health Score live.
            </p>
          </div>
          <button
            onClick={() => {
              setLiveDemoStep(1);
              setActiveZone('see');
            }}
            className="min-h-[44px] px-4 py-2 rounded-[12px] bg-[#2EE6A6] hover:bg-[#2EE6A6]/90 text-[#0B0F14] font-bold text-xs sm:text-sm transition duration-200 cursor-pointer"
          >
            Start Guided Live Demo →
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <button
            onClick={() => setActiveZone('see')}
            className="min-h-[44px] p-4 rounded-[12px] bg-[#0B0F14]/70 border border-[#243041] hover:border-[#2EE6A6] text-left transition duration-200 cursor-pointer"
          >
            <div className="flex items-center justify-between mb-2.5">
              <div className="p-2 rounded-[10px] bg-[#2EE6A6]/15 text-[#2EE6A6]">
                <Camera className="w-5 h-5" />
              </div>
              {lowStockCount > 0 && (
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#FF5C6C]/15 text-[#FF5C6C] tabular-nums">
                  {lowStockCount} low
                </span>
              )}
            </div>
            <div className="font-bold text-sm text-[#F4F7FA]">Shelf &amp; Bill Scan</div>
            <div className="text-xs text-[#93A1B3] mt-0.5">
              Count shelves or invoices
            </div>
          </button>

          <button
            onClick={() => setActiveZone('talk')}
            className="min-h-[44px] p-4 rounded-[12px] bg-[#0B0F14]/70 border border-[#243041] hover:border-[#2EE6A6] text-left transition duration-200 cursor-pointer"
          >
            <div className="flex items-center justify-between mb-2.5">
              <div className="p-2 rounded-[10px] bg-[#2EE6A6]/15 text-[#2EE6A6]">
                <Mic className="w-5 h-5" />
              </div>
            </div>
            <div className="font-bold text-sm text-[#F4F7FA]">Voice Billing</div>
            <div className="text-xs text-[#93A1B3] mt-0.5">
              Speak Hinglish order
            </div>
          </button>

          <button
            onClick={() => setActiveZone('predict')}
            className="min-h-[44px] p-4 rounded-[12px] bg-[#0B0F14]/70 border border-[#243041] hover:border-[#7C6CFF] text-left transition duration-200 cursor-pointer"
          >
            <div className="flex items-center justify-between mb-2.5">
              <div className="p-2 rounded-[10px] bg-[#7C6CFF]/15 text-[#7C6CFF]">
                <Users className="w-5 h-5" />
              </div>
            </div>
            <div className="font-bold text-sm text-[#F4F7FA]">AI Boardroom</div>
            <div className="text-xs text-[#93A1B3] mt-0.5">
              Debate before spending
            </div>
          </button>

          <button
            onClick={() => setActiveZone('grow')}
            className="min-h-[44px] p-4 rounded-[12px] bg-[#0B0F14]/70 border border-[#243041] hover:border-[#FFB020] text-left transition duration-200 cursor-pointer"
          >
            <div className="flex items-center justify-between mb-2.5">
              <div className="p-2 rounded-[10px] bg-[#FFB020]/15 text-[#FFB020]">
                <ImageIcon className="w-5 h-5" />
              </div>
            </div>
            <div className="font-bold text-sm text-[#F4F7FA]">Poster Studio</div>
            <div className="text-xs text-[#93A1B3] mt-0.5">
              1-tap WhatsApp ads
            </div>
          </button>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="rounded-[16px] bg-[#141B24] border border-[#243041] p-4 sm:p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Receipt className="w-4 h-4 text-[#2EE6A6]" />
            <h3 className="font-heading text-base font-bold text-[#F4F7FA]">
              Recent Activity
            </h3>
          </div>
          <button
            onClick={() => setActiveZone('control')}
            className="text-xs font-semibold text-[#2EE6A6] hover:underline min-h-[44px] px-2 cursor-pointer"
          >
            View all →
          </button>
        </div>

        {snapshot.sales.length === 0 ? (
          <p className="text-sm text-[#93A1B3] py-4 text-center">
            No sales recorded yet. Use Voice Billing to log your first sale.
          </p>
        ) : (
          <div className="divide-y divide-[#243041]">
            {snapshot.sales.slice(0, 5).map((sale) => (
              <div
                key={sale.id}
                className="py-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-[#F4F7FA] truncate">
                    {sale.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}
                  </div>
                  <div className="text-xs text-[#93A1B3] mt-0.5">
                    {new Date(sale.createdAt).toLocaleString('en-IN', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                    {sale.customerName ? ` • ${sale.customerName}` : ''}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-heading font-bold text-[#F4F7FA] tabular-nums">
                    ₹{sale.total.toLocaleString('en-IN')}
                  </div>
                  <span
                    className={`inline-block text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                      sale.paymentStatus === 'credit'
                        ? 'bg-[#FFB020]/15 text-[#FFB020]'
                        : sale.paymentStatus === 'upi'
                          ? 'bg-[#7C6CFF]/15 text-[#7C6CFF]'
                          : 'bg-[#2EE6A6]/15 text-[#2EE6A6]'
                    }`}
                  >
                    {sale.paymentStatus}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
