import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type {
  BriefingResult,
  HealthScoreResult,
  ShopSnapshot,
  ZoneId,
} from '@biztwin/shared';
import { api } from '../services/api';

export interface PosterPrefill {
  productId?: string | null;
  offerText: string;
}

interface BizTwinContextValue {
  snapshot: ShopSnapshot | null;
  health: HealthScoreResult | null;
  briefing: BriefingResult | null;
  storageMode: 'firebase' | 'local';
  activeZone: ZoneId;
  setActiveZone: (zone: ZoneId) => void;
  demoMode: boolean;
  setDemoMode: (v: boolean) => void;
  loading: boolean;
  briefingLoading: boolean;
  error: string | null;
  toast: string | null;
  showToast: (msg: string) => void;
  refreshAll: () => Promise<void>;
  refreshBriefing: (healthOverride?: HealthScoreResult) => Promise<void>;
  updateFromMutation: (snapshot: ShopSnapshot, health: HealthScoreResult) => void;
  resetDemoData: () => Promise<void>;
  posterPrefill: PosterPrefill | null;
  setPosterPrefill: (prefill: PosterPrefill | null) => void;
  liveDemoStep: number | null;
  setLiveDemoStep: (step: number | null) => void;
}

const BizTwinContext = createContext<BizTwinContextValue | null>(null);

export const BizTwinProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [snapshot, setSnapshot] = useState<ShopSnapshot | null>(null);
  const [health, setHealth] = useState<HealthScoreResult | null>(null);
  const [briefing, setBriefing] = useState<BriefingResult | null>(null);
  const [storageMode, setStorageMode] = useState<'firebase' | 'local'>('local');
  const [activeZone, setActiveZone] = useState<ZoneId>('home');
  const [demoMode, setDemoMode] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [briefingLoading, setBriefingLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [posterPrefill, setPosterPrefill] = useState<PosterPrefill | null>(null);
  const [liveDemoStep, setLiveDemoStep] = useState<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3500);
  }, []);

  const refreshBriefing = useCallback(async () => {
    setBriefingLoading(true);
    try {
      const res = await api.getHealthAndBriefing(demoMode);
      setHealth(res.health);
      setBriefing(res.briefing);
    } catch {
      // Keep existing health if briefing fails
    } finally {
      setBriefingLoading(false);
    }
  }, [demoMode]);

  const refreshAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const snap = await api.getSnapshot();
      setSnapshot(snap);
      setHealth(snap.health);
      setStorageMode(snap.storageMode);
      setLoading(false);
      // Fetch AI Morning Briefing in background so UI renders immediately
      refreshBriefing();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load shop data');
      setLoading(false);
    }
  }, [refreshBriefing]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const updateFromMutation = useCallback(
    (newSnap: ShopSnapshot, newHealth: HealthScoreResult) => {
      setSnapshot(newSnap);
      setHealth(newHealth);
      // Refresh briefing asynchronously so "Today's 3 things" reflects new state
      refreshBriefing();
    },
    [refreshBriefing]
  );

  const resetDemoData = useCallback(async () => {
    setLoading(true);
    try {
      const snap = await api.resetDemoData();
      setSnapshot(snap);
      setHealth(snap.health);
      setPosterPrefill(null);
      setLiveDemoStep(null);
      showToast('Demo data reset to fresh kirana store!');
      refreshBriefing();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to reset data');
    } finally {
      setLoading(false);
    }
  }, [refreshBriefing, showToast]);

  return (
    <BizTwinContext.Provider
      value={{
        snapshot,
        health,
        briefing,
        storageMode,
        activeZone,
        setActiveZone,
        demoMode,
        setDemoMode,
        loading,
        briefingLoading,
        error,
        toast,
        showToast,
        refreshAll,
        refreshBriefing,
        updateFromMutation,
        resetDemoData,
        posterPrefill,
        setPosterPrefill,
        liveDemoStep,
        setLiveDemoStep,
      }}
    >
      {children}
    </BizTwinContext.Provider>
  );
};

export function useBizTwin() {
  const ctx = useContext(BizTwinContext);
  if (!ctx) throw new Error('useBizTwin must be used inside BizTwinProvider');
  return ctx;
}
