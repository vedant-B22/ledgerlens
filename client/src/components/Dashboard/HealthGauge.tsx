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
      ? 'text-emerald-600'
      : health.status === 'watch'
        ? 'text-amber-500'
        : 'text-rose-600';

  const strokeColor =
    health.status === 'healthy'
      ? '#059669'
      : health.status === 'watch'
        ? '#f59e0b'
        : '#e11d48';

  const badgeText =
    health.status === 'healthy'
      ? 'Healthy Shop'
      : health.status === 'watch'
        ? 'Needs Attention'
        : 'Action Required';

  const badgeBg =
    health.status === 'healthy'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : health.status === 'watch'
        ? 'bg-amber-50 text-amber-700 border-amber-200'
        : 'bg-rose-50 text-rose-700 border-rose-200';

  return (
    <div className="rounded-2xl bg-white p-4 sm:p-6 shadow-sm border border-slate-200">
      <div className="flex flex-col sm:flex-row items-center gap-6">
        {/* Radial Gauge */}
        <div className="relative flex flex-col items-center justify-center shrink-0">
          <svg className="w-36 h-36 -rotate-90" viewBox="0 0 128 128">
            <circle
              cx="64"
              cy="64"
              r={radius}
              fill="none"
              stroke="#e2e8f0"
              strokeWidth="12"
            />
            <circle
              cx="64"
              cy="64"
              r={radius}
              fill="none"
              stroke={strokeColor}
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-all duration-700 ease-out"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className={`text-4xl font-extrabold tracking-tight ${colorClass}`}>
              {health.overall}
            </span>
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
              / 100
            </span>
          </div>
          <span
            className={`mt-2 px-3 py-0.5 rounded-full text-xs font-semibold border ${badgeBg}`}
          >
            {badgeText}
          </span>
        </div>

        {/* 4 Sub-scores */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
          {health.subScores.map((sub) => {
            const Icon = ICON_MAP[sub.key];
            const barColor =
              sub.score >= 75
                ? 'bg-emerald-500'
                : sub.score >= 50
                  ? 'bg-amber-500'
                  : 'bg-rose-500';
            return (
              <div
                key={sub.key}
                className="rounded-xl bg-slate-50 p-3 border border-slate-100"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                    <Icon className="w-4 h-4 text-teal-700" />
                    <span>{sub.label}</span>
                  </div>
                  <span className="text-sm font-bold text-slate-900">
                    {sub.score}
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden mb-1.5">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                    style={{ width: `${sub.score}%` }}
                  />
                </div>
                <p className="text-xs text-slate-600 leading-snug">{sub.reason}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
