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
      <div className="rounded-[16px] bg-[#141B24] border border-[#7C6CFF]/40 p-5 shadow-lg">
        <div className="flex items-center gap-2 text-[#7C6CFF] text-xs font-bold uppercase tracking-wider mb-1">
          <Sparkles className="w-4 h-4" />
          {isCompete ? 'Compete Zone (Stretch Preview)' : 'Practise Zone (Stretch Preview)'}
        </div>
        <div className="flex items-start gap-3.5 mt-2">
          <div className="p-2.5 rounded-[12px] bg-[#0B0F14] border border-[#243041] shrink-0">
            {isCompete ? (
              <MapPin className="w-6 h-6 text-[#2EE6A6]" />
            ) : (
              <Swords className="w-6 h-6 text-[#7C6CFF]" />
            )}
          </div>
          <div>
            <h2 className="font-heading text-lg font-bold text-[#F4F7FA]">
              {isCompete ? 'Street Spy — Local Competitor Radar' : 'Bargain Arena — Practise Haggling'}
            </h2>
            <p className="text-sm text-[#93A1B3] mt-1">
              {isCompete
                ? 'Analyze nearby kirana stores & gaps using Maps grounding and public info.'
                : 'Practise handling tough price-bargaining customers with Gemini Live and get a negotiation score.'}
            </p>
            <span className="inline-block mt-3 px-3 py-1 rounded-full bg-[#7C6CFF]/15 border border-[#7C6CFF]/30 text-xs font-semibold text-[#7C6CFF]">
              Coming Soon in Next Release
            </span>
          </div>
        </div>
      </div>

      <div>
        <h3 className="font-heading text-base font-bold text-[#F4F7FA] mb-3">
          Ledgerlens Roadmap — Coming Soon
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {ROADMAP_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-[16px] bg-[#141B24] border border-[#243041] p-4 shadow-md flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2.5">
                    <div className="p-2 rounded-[10px] bg-[#0B0F14] border border-[#243041] text-[#2EE6A6]">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-[#FFB020]/15 text-[#FFB020]">
                      Coming soon
                    </span>
                  </div>
                  <h4 className="font-heading font-bold text-sm text-[#F4F7FA]">
                    {item.title}
                  </h4>
                  <p className="text-xs text-[#93A1B3] mt-1 leading-relaxed">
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
