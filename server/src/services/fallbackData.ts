import type {
  BoardroomResult,
  BriefingResult,
  HealthScoreResult,
  PosterStyle,
  PosterVariant,
  Product,
  ShelfScanItem,
  VoiceBillParse,
} from '@biztwin/shared';

export function getFallbackBriefing(health: HealthScoreResult): BriefingResult {
  const lowCount = health.metrics.lowStockCount + health.metrics.outOfStockCount;
  return {
    explanation: `Namaste! Aapki dukaan ka Health Score ${health.overall}/100 hai. Is hafte sales ₹${health.metrics.thisWeekSales.toLocaleString('en-IN')} rahi, lekin ${lowCount} items ka stock kam hai aur ₹${health.metrics.totalDues.toLocaleString('en-IN')} udhaar baaki hai.`,
    topThreeActions: [
      {
        title: `Restock ${lowCount} low-stock items`,
        reason: 'Amul Milk, Brown Bread & Lays jaldi khatam ho rahe hain — subah ka rush miss na ho.',
        targetZone: 'see',
      },
      {
        title: `Follow up on ₹${health.metrics.totalDues.toLocaleString('en-IN')} udhaar`,
        reason: `Pending dues weekly sales ka ${health.metrics.duesPctOfWeeklySales}% hain. Mahesh ji (₹1,150) ko WhatsApp reminder bhejein.`,
        targetZone: 'control',
      },
      {
        title: 'Run a weekend Maggi + Tea combo offer',
        reason: 'High-margin snacks par chhota offer weekend footfall badha sakta hai.',
        targetZone: 'predict',
      },
    ],
    usedFallback: true,
  };
}

export function getFallbackShelfScan(products: Product[]): ShelfScanItem[] {
  const picks = [
    { id: 'p01', name: 'Maggi 2-Minute Noodles 70g', count: 18, conf: 0.94 },
    { id: 'p02', name: 'Parle-G Gold Biscuits 100g', count: 24, conf: 0.91 },
    { id: 'p03', name: 'Amul Taaza Toned Milk 500ml', count: 5, conf: 0.88 },
    { id: 'p15', name: 'Lays Classic Salted 50g', count: 4, conf: 0.86 },
    { id: 'p28', name: 'Brown Bread 400g', count: 0, conf: 0.82 },
  ];

  return picks.map((p) => {
    const found = products.find((prod) => prod.id === p.id);
    return {
      name: found ? found.name : p.name,
      estimatedCount: p.count,
      confidence: p.conf,
      matchedProductId: found ? found.id : null,
    };
  });
}

export function getFallbackVoiceBill(): VoiceBillParse {
  return {
    items: [
      { name: 'Maggi', qty: 2 },
      { name: 'Parle-G', qty: 1 },
      { name: 'Amul milk', qty: 1 },
    ],
    customerName: 'Ramesh',
    paymentType: 'credit',
    transcript: '2 Maggi, 1 Parle-G aur ek Amul milk, Ramesh ko udhaar',
  };
}

export function getFallbackBoardroom(question: string): BoardroomResult {
  return {
    question,
    debate: [
      {
        persona: 'accountant',
        name: 'CA Mehta (AI Accountant)',
        role: 'Margins & Cashflow',
        argument:
          '20% flat discount on kirana staples like Atta or Oil will wipe out your 12–15% margin and cause a net loss! Limit any discount to high-margin snacks/beverages (20%+ margin) or set a minimum bill of ₹499.',
        keyPoint: 'Flat 20% off hurts staple margins; bundle high-margin items instead.',
      },
      {
        persona: 'marketer',
        name: 'Priya (AI Marketer)',
        role: 'Reach & Footfall',
        argument:
          'Weekend par colony WhatsApp groups mein ek catchy offer bhejne se 15–20 naye families aayengi. "Buy ₹499 & get 10% off on snacks" ya "Maggi + Cold Drink Weekend Combo" zyada viral hota hai!',
        keyPoint: 'Use a ₹499 combo threshold to boost basket size.',
      },
      {
        persona: 'angryCustomer',
        name: 'Sharma Ji (Tough Customer)',
        role: 'Value & Trust',
        argument:
          'Discount baad mein dena, pehle subah 8 baje Brown Bread aur Amul Milk toh stock mein rakho! Aur hidden conditions mat lagana, seedha aur saaf offer rakho.',
        keyPoint: 'Stock essentials first and keep offer rules transparent.',
      },
    ],
    verdict: {
      recommendation:
        'Skip flat 20% off. Run a "Weekend Family Combo: 10% off on Snacks & Tea on bills above ₹499" after restocking milk & bread.',
      estimateLabel: 'Estimate (based on 14-day sales & product margins)',
      keyNumbers: [
        'Estimated weekend revenue lift: +18% to +25% (₹3,200–₹4,400 extra)',
        'Protected gross margin: ~16.5% vs ~4% with flat 20% off',
        'Break-even extra customers needed: 7–9 families',
      ],
      assumptions: [
        'Assumes average basket size rises from ₹310 to ₹450+',
        'Assumes low-stock dairy & bread are restocked before Saturday 7 AM',
        'Excludes staples (Atta, Dal, Oil) from heavy discounting',
      ],
      risks: [
        'If bread/milk are out of stock, customers may leave unhappy',
        'Credit (udhaar) sales should be excluded from discount',
      ],
      suggestedNextAction: 'Create a WhatsApp poster for the Weekend Combo and share in your colony group.',
      posterOfferSuggestion: 'Weekend Special! 10% OFF on Snacks & Tea on orders above ₹499',
      suggestedProductId: 'p01',
    },
    usedFallback: true,
  };
}

export function makePosterSvgVariant(
  title: string,
  offer: string,
  style: PosterStyle,
  language: 'English' | 'Hinglish',
  variantIndex: number
): PosterVariant {
  const palettes: Record<PosterStyle, { bg1: string; bg2: string; accent: string; text: string }> = {
    festive: { bg1: '#B91C1C', bg2: '#D97706', accent: '#FEF08A', text: '#FFFFFF' },
    minimal: { bg1: '#0F172A', bg2: '#1E293B', accent: '#38BDF8', text: '#F8FAFC' },
    bold: { bg1: '#4C1D95', bg2: '#DB2777', accent: '#FDE047', text: '#FFFFFF' },
  };
  const pal = palettes[style] || palettes.festive;
  const badge =
    language === 'Hinglish'
      ? variantIndex === 0
        ? 'DHAMAKA OFFER!'
        : 'SIRF IS WEEKEND!'
      : variantIndex === 0
        ? 'SPECIAL OFFER'
        : 'LIMITED TIME';

  const safeTitle = title.slice(0, 32).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const safeOffer = offer.slice(0, 64).replace(/&/g, '&amp;').replace(/</g, '&lt;');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800">
    <defs>
      <linearGradient id="g${variantIndex}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${pal.bg1}"/>
        <stop offset="100%" stop-color="${pal.bg2}"/>
      </linearGradient>
    </defs>
    <rect width="800" height="800" rx="36" fill="url(#g${variantIndex})"/>
    <circle cx="680" cy="120" r="140" fill="rgba(255,255,255,0.08)"/>
    <circle cx="120" cy="680" r="180" fill="rgba(255,255,255,0.06)"/>
    <rect x="60" y="60" width="280" height="54" rx="27" fill="${pal.accent}"/>
    <text x="200" y="96" text-anchor="middle" font-family="sans-serif" font-size="24" font-weight="800" fill="#111827">${badge}</text>
    <text x="400" y="260" text-anchor="middle" font-family="sans-serif" font-size="44" font-weight="800" fill="${pal.text}">Gupta Kirana Store</text>
    <text x="400" y="330" text-anchor="middle" font-family="sans-serif" font-size="34" font-weight="700" fill="${pal.accent}">${safeTitle}</text>
    <rect x="70" y="390" width="660" height="190" rx="24" fill="rgba(0,0,0,0.28)" stroke="${pal.accent}" stroke-width="3"/>
    <foreignObject x="95" y="415" width="610" height="145">
      <div xmlns="http://www.w3.org/1999/xhtml" style="color:${pal.text};font-family:sans-serif;font-size:34px;font-weight:700;text-align:center;line-height:1.35;display:flex;align-items:center;justify-content:center;height:100%;">
        ${safeOffer}
      </div>
    </foreignObject>
    <text x="400" y="680" text-anchor="middle" font-family="sans-serif" font-size="26" font-weight="600" fill="${pal.text}">Free Home Delivery • UPI Accepted</text>
    <text x="400" y="730" text-anchor="middle" font-family="sans-serif" font-size="22" fill="${pal.accent}">Visit Today | Jaipur</text>
  </svg>`;

  return {
    id: `poster-fallback-${variantIndex}-${Date.now()}`,
    imageDataUrl: `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`,
    caption: `${badge} — ${offer}`,
  };
}
