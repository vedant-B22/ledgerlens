import React from 'react';
import {
  FileText,
  Bot,
  BellRing,
  CalendarHeart,
  Music,
  Film,
  MessageSquareHeart,
  MapPin,
  Swords,
  Sparkles,
} from 'lucide-react';

const ROADMAP_ITEMS = [
  {
    title: 'Paper to Digital',
    desc: 'Snap a photo of your handwritten khata or supplier parchi to digitize bills.',
    icon: FileText,
  },
  {
    title: 'AI Co-founder (Voice Q&A)',
    desc: 'Ask anything about your daily profit, slow-moving stock, or GST in Hinglish.',
    icon: Bot,
  },
  {
    title: 'Payment Chaser',
    desc: 'Polite automated WhatsApp udhaar reminders scheduled by due age.',
    icon: BellRing,
  },
  {
    title: 'Festival Radar',
    desc: 'Stock & combo alerts 10 days before Diwali, Holi, Rakhi, and local melas.',
    icon: CalendarHeart,
  },
  {
    title: 'Jingle Maker (Lyria)',
    desc: 'Generate a catchy 15-sec Hindi/Hinglish shop audio jingle for WhatsApp Status.',
    icon: Music,
  },
  {
    title: 'Content Machine',
    desc: 'Auto-create weekly reel scripts & product captions for Instagram and WhatsApp.',
    icon: Film,
  },
  {
    title: 'Review Doctor',
    desc: 'Draft warm, polite replies to every Google & WhatsApp customer review.',
    icon: MessageSquareHeart,
  },
];

export const RoadmapZone: React.FC<{ zone: 'compete' | 'practise' }> = ({ zone }) => {
  const isCompete = zone === 'compete';

  return (
    <div className="space-y-6">
      {/* Stretch Feature Preview */}
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 to-slate-800 text-white p-5 shadow-sm">
        <div className="flex items-center gap-2 text-amber-300 text-xs font-bold uppercase tracking-wider mb-1">
          <Sparkles className="w-4 h-4" />
          {isCompete ? 'Compete Zone (Stretch Preview)' : 'Practise Zone (Stretch Preview)'}
        </div>
        <div className="flex items-start gap-3 mt-2">
          <div className="p-2.5 rounded-xl bg-white/10 shrink-0">
            {isCompete ? (
              <MapPin className="w-6 h-6 text-emerald-300" />
            ) : (
              <Swords className="w-6 h-6 text-sky-300" />
            )}
          </div>
          <div>
            <h2 className="text-lg font-bold">
              {isCompete ? 'Street Spy — Local Competitor Radar' : 'Bargain Arena — Practise Haggling'}
            </h2>
            <p className="text-sm text-slate-300 mt-1">
              {isCompete
                ? 'Analyze nearby kirana stores & gaps using Maps grounding and public info.'
                : 'Practise handling tough price-bargaining customers with Gemini Live and get a negotiation score.'}
            </p>
            <span className="inline-block mt-3 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold text-amber-200">
              Coming Soon in Next Release
            </span>
          </div>
        </div>
      </div>

      {/* Roadmap Cards */}
      <div>
        <h3 className="text-base font-bold text-slate-900 mb-3">
          Ledgerlens Roadmap — Coming Soon
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {ROADMAP_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2.5">
                    <div className="p-2 rounded-xl bg-slate-100 text-slate-700">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                      Coming soon
                    </span>
                  </div>
                  <h4 className="font-bold text-sm text-slate-900">{item.title}</h4>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
