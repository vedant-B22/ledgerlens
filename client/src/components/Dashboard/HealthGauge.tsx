import React from 'react';
import type { HealthScoreResult } from '@biztwin/shared';
import { TrendingUp, Wallet, Package, Star } from 'lucide-react';

const ICON_MAP = {
  salesTrend: TrendingUp,
  pendingDues: Wallet,
  stockHealth: Package,
  reviewSentiment: Star,
};

export const HealthGauge: React.FC<{ health: HealthScoreResult }> = ({ health }) => {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (health.overall / 100) * circumference;

  const colorClass =
    health.status === 'healthy'
      ? 'text-[#2EE6A6]'
      : health.status === 'watch'
        ? 'text-[#FFB020]'
        : 'text-[#FF5C6C]';

  const strokeColor =
    health.status === 'healthy'
      ? '#2EE6A6'
      : health.status === 'watch'
        ? '#FFB020'
        : '#FF5C6C';

  const badgeText =
    health.status === 'healthy'
      ? 'Healthy Shop'
      : health.status === 'watch'
        ? 'Needs Attention'
        : 'Action Required';

  const badgeBg =
    health.status === 'healthy'
      ? 'bg-[#2EE6A6]/15 text-[#2EE6A6] border-[#2EE6A6]/30'
      : health.status === 'watch'
        ? 'bg-[#FFB020]/15 text-[#FFB020] border-[#FFB020]/30'
        : 'bg-[#FF5C6C]/15 text-[#FF5C6C] border-[#FF5C6C]/30';

  return (
    <div className="rounded-[16px] bg-[#141B24] p-4 sm:p-6 border border-[#243041] shadow-lg shadow-black/20">
      <div className="flex flex-col sm:flex-row items-center gap-6">
        {/* Radial Lens Gauge */}
        <div className="relative flex flex-col items-center justify-center shrink-0">
          <div className="relative">
            <svg className="w-36 h-36 -rotate-90" viewBox="0 0 128 128">
              <circle
                cx="64"
                cy="64"
                r={radius}
                fill="none"
                stroke="#243041"
                strokeWidth="10"
              />
              <circle
                cx="64"
                cy="64"
                r={radius}
                fill="none"
                stroke={strokeColor}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-700 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className={`font-heading text-4xl font-bold tabular-nums ${colorClass}`}>
                {health.overall}
              </span>
              <span className="text-[11px] font-medium text-[#93A1B3] uppercase tracking-wider">
                / 100
              </span>
            </div>
          </div>
          <span
            className={`mt-2 px-3 py-0.5 rounded-full text-xs font-semibold border ${badgeBg}`}
          >
            {badgeText}
          </span>
        </div>

        {/* 4 Sub-scores */}
        <div className="space-y-3 w-full">
          <div className="rounded-[10px] bg-[#0B0F14]/90 border border-[#243041] px-3.5 py-2 text-xs text-[#93A1B3] flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-[#F4F7FA]">Formula:</span>
            <span className="tabular-nums">
              25% Sales Trend + 25% Pending Dues + 25% Stock Health + 25% Reviews
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
          {health.subScores.map((sub) => {
            const Icon = ICON_MAP[sub.key];
            const barColor =
              sub.score >= 75
                ? 'bg-[#2EE6A6]'
                : sub.score >= 50
                  ? 'bg-[#FFB020]'
                  : 'bg-[#FF5C6C]';
            return (
              <div
                key={sub.key}
                className="rounded-[12px] bg-[#0B0F14]/70 p-3.5 border border-[#243041]"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#F4F7FA]">
                    <Icon className="w-4 h-4 text-[#2EE6A6]" />
                    <span>{sub.label}</span>
                  </div>
                  <span className="font-heading text-base font-bold tabular-nums text-[#F4F7FA]">
                    {sub.score}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-[#243041] rounded-full overflow-hidden mb-2">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                    style={{ width: `${sub.score}%` }}
                  />
                </div>
                <p className="text-xs text-[#93A1B3] leading-snug">{sub.reason}</p>
              </div>
            );
          })}
          </div>
        </div>
      </div>
    </div>
  );
};
