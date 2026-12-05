import React from 'react';
import {
  Home,
  Camera,
  Mic,
  Users,
  Image as ImageIcon,
  MapPin,
  Swords,
  SlidersHorizontal,
  RotateCcw,
  Play,
  Sparkles,
  Database,
} from 'lucide-react';
import type { ZoneId } from '@biztwin/shared';
import { BizTwinProvider, useBizTwin } from './context/BizTwinContext';
import { HomeDashboard } from './components/Dashboard/HomeDashboard';
import { ShelfScanZone } from './components/ShelfScan/ShelfScanZone';
import { VoiceBillingZone } from './components/VoiceBilling/VoiceBillingZone';
import { BoardroomZone } from './components/Boardroom/BoardroomZone';
import { PosterStudioZone } from './components/PosterStudio/PosterStudioZone';
import { ControlZone } from './components/Control/ControlZone';
import { RoadmapZone } from './components/Roadmap/RoadmapZone';

const ZONES: Array<{ id: ZoneId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'see', label: 'See', icon: Camera },
  { id: 'talk', label: 'Talk', icon: Mic },
  { id: 'predict', label: 'Predict', icon: Users },
  { id: 'grow', label: 'Grow', icon: ImageIcon },
  { id: 'compete', label: 'Compete', icon: MapPin },
  { id: 'practise', label: 'Practise', icon: Swords },
  { id: 'control', label: 'Control', icon: SlidersHorizontal },
];

const AppShell: React.FC = () => {
  const {
    snapshot,
    storageMode,
    activeZone,
    setActiveZone,
    demoMode,
    setDemoMode,
    loading,
    error,
    toast,
    resetDemoData,
    liveDemoStep,
    setLiveDemoStep,
    refreshAll,
  } = useBizTwin();

  if (loading && !snapshot) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full space-y-4 animate-pulse">
          <div className="h-10 bg-slate-200 rounded-xl w-1/2 mx-auto" />
          <div className="h-44 bg-slate-200 rounded-2xl" />
          <div className="h-36 bg-slate-200 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (error && !snapshot) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-2xl border border-rose-200 p-6 text-center shadow-sm">
          <h2 className="text-lg font-bold text-rose-700">Unable to load Ledgerlens</h2>
          <p className="text-sm text-slate-600 mt-1">{error}</p>
          <button
            onClick={refreshAll}
            className="mt-4 px-4 py-2 rounded-xl bg-teal-700 text-white text-sm font-semibold cursor-pointer"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-24 md:pb-10">
      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-teal-700 text-white flex items-center justify-center font-black text-lg shadow-sm">
              L
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-slate-900 tracking-tight">
                  Ledgerlens
                </span>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 inline-flex items-center gap-1">
                  <Database className="w-3 h-3" />
                  {storageMode === 'firebase' ? 'Firebase' : 'Local Mock'}
                </span>
              </div>
              <p className="text-xs text-slate-500 leading-none mt-0.5">
                {snapshot?.shopProfile.name || 'Your AI Shop Twin'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Demo Mode Toggle */}
            <button
              onClick={() => setDemoMode(!demoMode)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                demoMode
                  ? 'bg-amber-100 text-amber-900 border-amber-300'
                  : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
              }`}
              title="Use cached AI responses when offline or out of quota"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Demo Mode: {demoMode ? 'ON' : 'OFF'}
            </button>

            {/* Guided Live Demo */}
            <button
              onClick={() => {
                setLiveDemoStep(1);
                setActiveZone('see');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold shadow-sm transition cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              Live Demo
            </button>

            {/* Reset Demo Data */}
            <button
              onClick={resetDemoData}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold transition cursor-pointer"
              title="Reset seeded kirana store data"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reset demo data</span>
            </button>
          </div>
        </div>

        {/* Desktop Zone Tabs */}
        <div className="hidden md:block border-t border-slate-100 bg-slate-50/70">
          <div className="max-w-5xl mx-auto px-4 flex items-center gap-1 overflow-x-auto py-1.5">
            {ZONES.map((z) => {
              const Icon = z.icon;
              const active = activeZone === z.id;
              return (
                <button
                  key={z.id}
                  onClick={() => setActiveZone(z.id)}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold transition whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-teal-700 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-white hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {z.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-4 py-5">
        {liveDemoStep !== null && (
          <div className="mb-4 rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs sm:text-sm font-bold text-amber-950">
              Guided Live Demo — Step {liveDemoStep} of 4:{' '}
              <span className="font-normal">
                {liveDemoStep === 1 && 'Scan shelf & confirm stock'}
                {liveDemoStep === 2 && 'Parse voice order & save bill'}
                {liveDemoStep === 3 && 'Debate a decision & click "Create poster for this"'}
                {liveDemoStep === 4 && 'Generate & share your WhatsApp offer poster'}
              </span>
            </div>
            <button
              onClick={() => setLiveDemoStep(null)}
              className="text-xs font-semibold text-amber-800 hover:underline cursor-pointer"
            >
              Exit Tour
            </button>
          </div>
        )}
        {activeZone === 'home' && <HomeDashboard />}
        {activeZone === 'see' && <ShelfScanZone />}
        {activeZone === 'talk' && <VoiceBillingZone />}
        {activeZone === 'predict' && <BoardroomZone />}
        {activeZone === 'grow' && <PosterStudioZone />}
        {(activeZone === 'compete' || activeZone === 'practise') && (
          <RoadmapZone zone={activeZone} />
        )}
        {activeZone === 'control' && <ControlZone />}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 px-1 py-1.5 flex items-center justify-around">
        {ZONES.slice(0, 5).map((z) => {
          const Icon = z.icon;
          const active = activeZone === z.id;
          return (
            <button
              key={z.id}
              onClick={() => setActiveZone(z.id)}
              className={`flex flex-col items-center justify-center px-2.5 py-1 rounded-xl min-w-[56px] transition ${
                active ? 'text-teal-700 font-bold' : 'text-slate-500'
              }`}
            >
              <Icon className="w-5 h-5 mb-0.5" />
              <span className="text-[11px]">{z.label}</span>
            </button>
          );
        })}
        <button
          onClick={() => setActiveZone('control')}
          className={`flex flex-col items-center justify-center px-2.5 py-1 rounded-xl min-w-[56px] transition ${
            activeZone === 'control' ? 'text-teal-700 font-bold' : 'text-slate-500'
          }`}
        >
          <SlidersHorizontal className="w-5 h-5 mb-0.5" />
          <span className="text-[11px]">Control</span>
        </button>
      </nav>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-20 md:bottom-6 right-4 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-lg text-sm font-medium">
          {toast}
        </div>
      )}
    </div>
  );
};

export function App() {
  return (
    <BizTwinProvider>
      <AppShell />
    </BizTwinProvider>
  );
}

export default App;
