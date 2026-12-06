import React, { Suspense, lazy, useEffect, useState } from 'react';
import {
  Home,
  Camera,
  Mic,
  Store,
  TrendingUp,
  Grid,
  RotateCcw,
  Play,
  Sparkles,
  Database,
  ScanLine,
  WifiOff,
  Search,
} from 'lucide-react';
import type { ZoneId } from '@biztwin/shared';
import { BizTwinProvider, useBizTwin } from './context/BizTwinContext';
import { HomeDashboard } from './components/Dashboard/HomeDashboard';

const ShelfScanZone = lazy(() =>
  import('./components/ShelfScan/ShelfScanZone').then((m) => ({
    default: m.ShelfScanZone,
  }))
);
const VoiceBillingZone = lazy(() =>
  import('./components/VoiceBilling/VoiceBillingZone').then((m) => ({
    default: m.VoiceBillingZone,
  }))
);
const BoardroomZone = lazy(() =>
  import('./components/Boardroom/BoardroomZone').then((m) => ({
    default: m.BoardroomZone,
  }))
);
const PosterStudioZone = lazy(() =>
  import('./components/PosterStudio/PosterStudioZone').then((m) => ({
    default: m.PosterStudioZone,
  }))
);
const ControlZone = lazy(() =>
  import('./components/Control/ControlZone').then((m) => ({
    default: m.ControlZone,
  }))
);
const RoadmapZone = lazy(() =>
  import('./components/Roadmap/RoadmapZone').then((m) => ({
    default: m.RoadmapZone,
  }))
);

type NavGroup = {
  id: string;
  label: string;
  targetZone: ZoneId;
  matchZones: ZoneId[];
  icon: React.ComponentType<{ className?: string }>;
};

const NAV_GROUPS: NavGroup[] = [
  { id: 'home', label: 'Home', targetZone: 'home', matchZones: ['home'], icon: Home },
  { id: 'scan', label: 'Scan', targetZone: 'see', matchZones: ['see'], icon: Camera },
  { id: 'bill', label: 'Bill', targetZone: 'talk', matchZones: ['talk'], icon: Mic },
  { id: 'bazaar', label: 'Bazaar', targetZone: 'compete', matchZones: ['compete'], icon: Store },
  { id: 'grow', label: 'Grow', targetZone: 'grow', matchZones: ['grow', 'predict'], icon: TrendingUp },
  { id: 'more', label: 'More', targetZone: 'control', matchZones: ['control', 'practise'], icon: Grid },
];

const MORE_FEATURES: Array<{ title: string; subtitle: string; zone: ZoneId }> = [
  { title: 'Business Tools & Stock', subtitle: 'Stock, Price Watch, Expiry Rescue, Credit Book, Sales', zone: 'control' },
  { title: 'Poster Studio', subtitle: 'Create WhatsApp-ready offer posters', zone: 'grow' },
  { title: 'AI Boardroom', subtitle: 'Debate offers with Accountant, Marketer & Customer', zone: 'predict' },
  { title: 'Practise & Roadmap', subtitle: 'Bargain Arena & upcoming tools', zone: 'practise' },
];

const ZoneSkeleton: React.FC = () => (
  <div className="space-y-4 animate-pulse">
    <div className="h-12 bg-[#141B24] rounded-[16px] border border-[#243041] w-2/3" />
    <div className="h-48 bg-[#141B24] rounded-[16px] border border-[#243041]" />
    <div className="h-36 bg-[#141B24] rounded-[16px] border border-[#243041]" />
  </div>
);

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

  const [isOffline, setIsOffline] = useState<boolean>(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [moreSearch, setMoreSearch] = useState<string>('');

  // Online / Offline listener
  useEffect(() => {
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Phone back-button (History API) support + scroll to top on zone switch
  const navigateZone = (zone: ZoneId) => {
    if (zone !== activeZone) {
      window.history.pushState({ zone }, '', `#${zone}`);
      setActiveZone(zone);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    window.history.replaceState({ zone: activeZone }, '', `#${activeZone}`);
    const onPopState = (e: PopStateEvent) => {
      const target = (e.state?.zone as ZoneId) || 'home';
      setActiveZone(target);
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading && !snapshot) {
    return (
      <div className="min-h-dvh bg-[#0B0F14] flex items-center justify-center p-6">
        <div className="max-w-md w-full space-y-4 animate-pulse">
          <div className="h-10 bg-[#141B24] rounded-[12px] w-1/2 mx-auto border border-[#243041]" />
          <div className="h-44 bg-[#141B24] rounded-[16px] border border-[#243041]" />
          <div className="h-36 bg-[#141B24] rounded-[16px] border border-[#243041]" />
        </div>
      </div>
    );
  }

  if (error && !snapshot) {
    return (
      <div className="min-h-dvh bg-[#0B0F14] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#141B24] rounded-[16px] border border-[#FF5C6C]/40 p-6 text-center shadow-lg">
          <h2 className="font-heading text-lg font-bold text-[#FF5C6C]">
            Unable to load Ledgerlens
          </h2>
          <p className="text-sm text-[#93A1B3] mt-1">{error}</p>
          <button
            onClick={refreshAll}
            className="mt-4 min-h-[48px] px-5 py-2 rounded-[12px] bg-[#2EE6A6] text-[#0B0F14] text-sm font-bold cursor-pointer"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const currentGroup = NAV_GROUPS.find((g) => g.matchZones.includes(activeZone));
  const filteredMore = MORE_FEATURES.filter(
    (item) =>
      !moreSearch.trim() ||
      item.title.toLowerCase().includes(moreSearch.toLowerCase()) ||
      item.subtitle.toLowerCase().includes(moreSearch.toLowerCase())
  );

  return (
    <div className="min-h-dvh bg-[#0B0F14] text-[#F4F7FA] lens-glow flex">
      {/* Desktop Left Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-[#141B24]/95 border-r border-[#243041] z-30">
        <div className="p-5 border-b border-[#243041] flex items-center gap-3">
          <div className="w-10 h-10 rounded-[12px] bg-[#2EE6A6]/15 border border-[#2EE6A6]/40 text-[#2EE6A6] flex items-center justify-center relative">
            <span className="w-3.5 h-3.5 rounded-full border-2 border-[#2EE6A6] absolute" />
            <span className="sr-only">L</span>
          </div>
          <div className="min-w-0">
            <div className="font-heading font-bold text-[#F4F7FA] tracking-tight text-lg leading-none">
              Ledgerlens
            </div>
            <p className="text-xs text-[#93A1B3] truncate mt-1">
              {snapshot?.shopProfile.name || 'AI Shop Twin'}
            </p>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto" aria-label="Main navigation">
          {NAV_GROUPS.map((g) => {
            const Icon = g.icon;
            const active = g.matchZones.includes(activeZone);
            return (
              <button
                key={g.id}
                onClick={() => navigateZone(g.targetZone)}
                className={`w-full min-h-[48px] flex items-center gap-3 px-3.5 py-2.5 rounded-[12px] text-sm font-semibold transition duration-200 cursor-pointer ${
                  active
                    ? 'bg-[#2EE6A6] text-[#0B0F14] shadow-sm'
                    : 'text-[#93A1B3] hover:bg-[#0B0F14]/70 hover:text-[#F4F7FA]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{g.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#243041] space-y-2">
          <div className="px-3 py-1.5 rounded-[10px] bg-[#0B0F14] border border-[#243041] text-xs text-[#93A1B3] flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-[#2EE6A6]" />
              Storage
            </span>
            <span className="font-semibold text-[#F4F7FA]">
              {storageMode === 'firebase' ? 'Firebase' : 'Local Mock'}
            </span>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 md:pl-64 flex flex-col min-h-dvh pb-28 md:pb-8">
        {/* Top Utility Bar with Safe Area */}
        <header className="sticky top-0 z-20 bg-[#0B0F14]/90 backdrop-blur-md border-b border-[#243041] pt-safe">
          <div className="max-w-6xl mx-auto px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
            {/* Mobile Brand */}
            <div className="flex md:hidden items-center gap-2">
              <div className="w-9 h-9 rounded-[12px] bg-[#2EE6A6]/15 border border-[#2EE6A6]/40 text-[#2EE6A6] flex items-center justify-center">
                <ScanLine className="w-4 h-4" />
              </div>
              <div>
                <div className="font-heading font-bold text-[#F4F7FA] leading-none text-base">
                  Ledgerlens
                </div>
                <p className="text-[11px] text-[#93A1B3] mt-0.5 truncate max-w-[140px]">
                  {snapshot?.shopProfile.name}
                </p>
              </div>
            </div>

            <div className="hidden md:block text-sm font-medium text-[#93A1B3]">
              {currentGroup?.label || 'Home'} Workspace
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                onClick={() => setDemoMode(!demoMode)}
                className={`min-h-[48px] inline-flex items-center gap-1.5 px-3 py-2 rounded-[12px] text-xs font-bold border transition duration-200 cursor-pointer ${
                  demoMode
                    ? 'bg-[#FFB020]/15 text-[#FFB020] border-[#FFB020]/40'
                    : 'bg-[#141B24] text-[#93A1B3] border-[#243041] hover:text-[#F4F7FA]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{demoMode ? 'Demo' : 'Live'}</span>
              </button>

              <button
                onClick={() => {
                  setLiveDemoStep(1);
                  navigateZone('see');
                }}
                className="min-h-[48px] inline-flex items-center gap-1.5 px-3 py-2 rounded-[12px] bg-[#2EE6A6] hover:bg-[#2EE6A6]/90 text-[#0B0F14] text-xs font-bold transition duration-200 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Tour</span>
              </button>

              <button
                onClick={resetDemoData}
                className="min-h-[48px] min-w-[48px] inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-[12px] bg-[#141B24] hover:bg-[#243041] text-[#93A1B3] hover:text-[#F4F7FA] border border-[#243041] text-xs font-semibold transition duration-200 cursor-pointer"
                title="Reset demo data"
                aria-label="Reset demo data"
              >
                <RotateCcw className="w-4 h-4" />
                <span className="hidden sm:inline">Reset</span>
              </button>
            </div>
          </div>
        </header>

        {/* Offline Banner */}
        {isOffline && (
          <div className="bg-[#FFB020]/15 border-b border-[#FFB020]/40 px-4 py-2.5 text-xs sm:text-sm text-[#FFB020] flex items-center justify-center gap-2 text-center">
            <WifiOff className="w-4 h-4 shrink-0" />
            <span>
              You are offline — AI analysis needs internet. Cached shop data remains viewable.
            </span>
          </div>
        )}

        {/* Main Content */}
        <main className="max-w-6xl w-full mx-auto px-3 sm:px-4 py-5 flex-1">
          {liveDemoStep !== null && (
            <div className="mb-5 rounded-[16px] bg-[#7C6CFF]/15 border border-[#7C6CFF]/40 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs sm:text-sm font-semibold text-[#F4F7FA]">
                <span className="text-[#7C6CFF] font-bold">
                  Guided Tour ({liveDemoStep}/4):
                </span>{' '}
                {liveDemoStep === 1 && 'Scan shelf & confirm stock'}
                {liveDemoStep === 2 && 'Parse voice order & save bill'}
                {liveDemoStep === 3 && 'Debate a decision & click "Create poster for this"'}
                {liveDemoStep === 4 && 'Generate & share your WhatsApp offer poster'}
              </div>
              <button
                onClick={() => setLiveDemoStep(null)}
                className="min-h-[48px] px-3 text-xs font-semibold text-[#93A1B3] hover:text-[#F4F7FA] cursor-pointer"
              >
                Exit Tour
              </button>
            </div>
          )}

          <Suspense fallback={<ZoneSkeleton />}>
            {activeZone === 'home' && <HomeDashboard />}
            {activeZone === 'see' && <ShelfScanZone />}
            {activeZone === 'talk' && <VoiceBillingZone />}

            {(activeZone === 'grow' || activeZone === 'predict') && (
              <div className="space-y-4">
                <div className="flex gap-2 bg-[#141B24] border border-[#243041] p-1 rounded-[12px] w-full sm:w-fit">
                  <button
                    onClick={() => navigateZone('grow')}
                    className={`flex-1 sm:flex-initial min-h-[48px] px-4 py-2 rounded-[10px] text-xs font-bold transition cursor-pointer ${
                      activeZone === 'grow'
                        ? 'bg-[#2EE6A6] text-[#0B0F14]'
                        : 'text-[#93A1B3] hover:text-[#F4F7FA]'
                    }`}
                  >
                    Poster Studio
                  </button>
                  <button
                    onClick={() => navigateZone('predict')}
                    className={`flex-1 sm:flex-initial min-h-[48px] px-4 py-2 rounded-[10px] text-xs font-bold transition cursor-pointer ${
                      activeZone === 'predict'
                        ? 'bg-[#7C6CFF] text-[#F4F7FA]'
                        : 'text-[#93A1B3] hover:text-[#F4F7FA]'
                    }`}
                  >
                    AI Boardroom
                  </button>
                </div>
                {activeZone === 'grow' ? <PosterStudioZone /> : <BoardroomZone />}
              </div>
            )}

            {activeZone === 'compete' && <RoadmapZone zone="compete" />}

            {(activeZone === 'control' || activeZone === 'practise') && (
              <div className="space-y-4">
                {/* Search inside More */}
                <div className="rounded-[16px] bg-[#141B24] border border-[#243041] p-3.5 space-y-3">
                  <div className="relative">
                    <Search className="w-4 h-4 text-[#93A1B3] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={moreSearch}
                      onChange={(e) => setMoreSearch(e.target.value)}
                      placeholder="Search tools (Stock, Price Watch, Expiry, Credit, Poster...)"
                      className="w-full min-h-[48px] pl-10 pr-4 py-2 rounded-[12px] border border-[#243041] bg-[#0B0F14] text-[#F4F7FA] text-base"
                    />
                  </div>
                  {moreSearch.trim() && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {filteredMore.map((item) => (
                        <button
                          key={item.title}
                          onClick={() => {
                            navigateZone(item.zone);
                            setMoreSearch('');
                          }}
                          className="min-h-[48px] text-left p-3 rounded-[12px] bg-[#0B0F14] border border-[#243041] hover:border-[#2EE6A6] cursor-pointer"
                        >
                          <div className="text-sm font-bold text-[#F4F7FA]">{item.title}</div>
                          <div className="text-xs text-[#93A1B3]">{item.subtitle}</div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex gap-2 bg-[#141B24] border border-[#243041] p-1 rounded-[12px] w-full sm:w-fit">
                  <button
                    onClick={() => navigateZone('control')}
                    className={`flex-1 sm:flex-initial min-h-[48px] px-4 py-2 rounded-[10px] text-xs font-bold transition cursor-pointer ${
                      activeZone === 'control'
                        ? 'bg-[#2EE6A6] text-[#0B0F14]'
                        : 'text-[#93A1B3] hover:text-[#F4F7FA]'
                    }`}
                  >
                    Business Tools
                  </button>
                  <button
                    onClick={() => navigateZone('practise')}
                    className={`flex-1 sm:flex-initial min-h-[48px] px-4 py-2 rounded-[10px] text-xs font-bold transition cursor-pointer ${
                      activeZone === 'practise'
                        ? 'bg-[#7C6CFF] text-[#F4F7FA]'
                        : 'text-[#93A1B3] hover:text-[#F4F7FA]'
                    }`}
                  >
                    Practise &amp; Roadmap
                  </button>
                </div>
                {activeZone === 'control' ? <ControlZone /> : <RoadmapZone zone="practise" />}
              </div>
            )}
          </Suspense>
        </main>
      </div>

      {/* Mobile Bottom Navigation: Home, Bill, Large Central Scan, Bazaar, More */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#141B24]/95 backdrop-blur-md border-t border-[#243041] px-2 pt-1.5 pb-safe flex items-center justify-around"
        aria-label="Mobile navigation"
      >
        <button
          onClick={() => navigateZone('home')}
          className={`min-h-[48px] min-w-[48px] flex flex-col items-center justify-center px-2 rounded-[12px] transition duration-200 ${
            activeZone === 'home' ? 'text-[#2EE6A6] font-bold' : 'text-[#93A1B3]'
          }`}
        >
          <Home className="w-5 h-5" />
          <span className="text-[11px] mt-0.5">Home</span>
        </button>

        <button
          onClick={() => navigateZone('talk')}
          className={`min-h-[48px] min-w-[48px] flex flex-col items-center justify-center px-2 rounded-[12px] transition duration-200 ${
            activeZone === 'talk' ? 'text-[#2EE6A6] font-bold' : 'text-[#93A1B3]'
          }`}
        >
          <Mic className="w-5 h-5" />
          <span className="text-[11px] mt-0.5">Bill</span>
        </button>

        {/* Large Central Scan Button */}
        <button
          onClick={() => navigateZone('see')}
          className="min-h-[56px] min-w-[56px] -mt-5 flex flex-col items-center justify-center rounded-full bg-[#2EE6A6] text-[#0B0F14] shadow-lg shadow-[#2EE6A6]/25 border-4 border-[#0B0F14] px-3.5 py-2 transition duration-200"
          aria-label="Scan"
        >
          <Camera className="w-6 h-6" />
        </button>

        <button
          onClick={() => navigateZone('compete')}
          className={`min-h-[48px] min-w-[48px] flex flex-col items-center justify-center px-2 rounded-[12px] transition duration-200 ${
            activeZone === 'compete' ? 'text-[#2EE6A6] font-bold' : 'text-[#93A1B3]'
          }`}
        >
          <Store className="w-5 h-5" />
          <span className="text-[11px] mt-0.5">Bazaar</span>
        </button>

        <button
          onClick={() => navigateZone('control')}
          className={`min-h-[48px] min-w-[48px] flex flex-col items-center justify-center px-2 rounded-[12px] transition duration-200 ${
            activeZone === 'control' || activeZone === 'practise' || activeZone === 'grow' || activeZone === 'predict'
              ? 'text-[#2EE6A6] font-bold'
              : 'text-[#93A1B3]'
          }`}
        >
          <Grid className="w-5 h-5" />
          <span className="text-[11px] mt-0.5">More</span>
        </button>
      </nav>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-24 md:bottom-6 right-4 z-50 bg-[#141B24] border border-[#2EE6A6]/50 text-[#F4F7FA] px-4 py-3 rounded-[12px] shadow-xl text-sm font-medium">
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
