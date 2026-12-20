// Mobile Cut Pro v3.2 — Parameterized Offline Catalog (Zero-Server, Lightweight)
// Counts: 500 Effects + 300 Transitions + 300 Filters + 200 Templates = 1,300 items

import {
  FILTERS as BASE_FILTERS,
  FX_EFFECTS as BASE_FX,
  TRANSITIONS as BASE_TRANS,
  FONTS,
  BG_STYLES,
} from './presets.js';

// Free limits (Only Ads model — rest unlocked via Rewarded Ad)
export const FREE_LIMITS = {
  fontsPerLang: 3, // ప్రతి లాంగ్వేజ్‌లో 3 FREE
  filters: 5,
  fx: 5,
  transitions: 5,
  templates: 10,
};

// ---------------- 1. 300 FILTERS ----------------
const FILTER_MODS = [
  { tag: 'Soft', b: 1.06, c: 0.96, s: 0.95 },
  { tag: 'Vivid', b: 1.04, c: 1.12, s: 1.32 },
  { tag: 'Deep', b: 0.92, c: 1.24, s: 1.05 },
  { tag: 'Warm', b: 1.05, c: 1.08, s: 1.18, sep: 0.16 },
  { tag: 'Cool', b: 1.02, c: 1.1, s: 0.9, hue: -10 },
];

export const FILTERS_300 = (() => {
  const list = BASE_FILTERS.map((f, i) => ({ ...f, isFree: i < FREE_LIMITS.filters }));
  let idx = 0;
  while (list.length < 300) {
    const base = BASE_FILTERS[1 + (idx % (BASE_FILTERS.length - 1))];
    const mod = FILTER_MODS[Math.floor(idx / (BASE_FILTERS.length - 1)) % FILTER_MODS.length];
    const n = list.length + 1;
    const extraCss = [
      base.css !== 'none' ? base.css : '',
      `brightness(${mod.b})`,
      `contrast(${mod.c})`,
      `saturate(${mod.s})`,
      mod.sep ? `sepia(${mod.sep})` : '',
      mod.hue ? `hue-rotate(${mod.hue}deg)` : '',
    ].filter(Boolean).join(' ');

    list.push({
      id: `${base.id}_v${n}`,
      name: `${base.name} ${mod.tag}`,
      cat: base.cat || 'Cinema',
      css: extraCss,
      tint: base.tint || null,
      vignette: Math.min(0.65, (base.vignette || 0.1) + (idx % 3) * 0.08),
      isFree: false,
    });
    idx++;
  }
  return list.slice(0, 300);
})();

// ---------------- 2. 500 FX EFFECTS ----------------
const FX_VARIANTS = ['Lite', 'Pro', 'Pulse', 'Boost', 'Soft', 'Max', 'Glow', 'Beat', 'Retro', 'Fast'];

export const FX_500 = (() => {
  const list = BASE_FX.map((f, i) => ({ ...f, baseId: f.id, intensity: 1, isFree: i < FREE_LIMITS.fx }));
  let idx = 0;
  while (list.length < 500) {
    const base = BASE_FX[1 + (idx % (BASE_FX.length - 1))];
    const vName = FX_VARIANTS[Math.floor(idx / (BASE_FX.length - 1)) % FX_VARIANTS.length];
    const n = list.length + 1;
    list.push({
      id: `${base.id}_fx${n}`,
      baseId: base.id,
      name: `${base.name} ${vName} ${Math.floor(idx / 50) + 1}`,
      icon: base.icon,
      intensity: 0.6 + ((idx % 5) * 0.2),
      isFree: false,
    });
    idx++;
  }
  return list.slice(0, 500);
})();

// ---------------- 3. 300 TRANSITIONS ----------------
const TRANS_SPEEDS = [
  { tag: 'Snap', dur: 0.35 },
  { tag: 'Fast', dur: 0.5 },
  { tag: 'Smooth', dur: 0.75 },
  { tag: 'Slow', dur: 1.1 },
  { tag: 'Cinema', dur: 1.4 },
  { tag: 'Dream', dur: 1.7 },
  { tag: 'Ultra', dur: 0.45 },
  { tag: 'Soft', dur: 0.9 },
];

export const TRANSITIONS_300 = (() => {
  const list = BASE_TRANS.map((t, i) => ({ ...t, baseId: t.id, defaultDur: 0.6, isFree: i < FREE_LIMITS.transitions }));
  let idx = 0;
  while (list.length < 300) {
    const base = BASE_TRANS[1 + (idx % (BASE_TRANS.length - 1))];
    const sp = TRANS_SPEEDS[Math.floor(idx / (BASE_TRANS.length - 1)) % TRANS_SPEEDS.length];
    const n = list.length + 1;
    list.push({
      id: `${base.id}_tr${n}`,
      baseId: base.id,
      name: `${base.name} ${sp.tag}`,
      icon: base.icon,
      defaultDur: sp.dur,
      isFree: false,
    });
    idx++;
  }
  return list.slice(0, 300);
})();

// ---------------- 4. 200 TEMPLATES (JSON Recipes) ----------------
const TEMPLATE_CATS = [
  { key: 'Reels', count: 40, ratio: '9:16', sample: 'WATCH TILL END' },
  { key: 'Lyrical', count: 40, ratio: '9:16', sample: '♪ తెలుగు లిరిక్స్ ♪' },
  { key: 'Travel', count: 30, ratio: '16:9', sample: 'TRAVEL VLOG' },
  { key: 'Wedding', count: 30, ratio: '9:16', sample: 'Forever Together' },
  { key: 'Facts', count: 25, ratio: '9:16', sample: 'DID YOU KNOW?' },
  { key: 'Gaming', count: 20, ratio: '16:9', sample: 'EPIC CLUTCH' },
  { key: 'Intro', count: 15, ratio: '16:9', sample: 'LIKE & SUBSCRIBE' },
];

export const TEMPLATES_200 = (() => {
  const out = [];
  let seq = 1;
  for (const cat of TEMPLATE_CATS) {
    for (let i = 1; i <= cat.count; i++) {
      const f = FILTERS_300[seq % FILTERS_300.length];
      const fx = FX_500[seq % FX_500.length];
      const tr = TRANSITIONS_300[seq % TRANSITIONS_300.length];
      const bg = BG_STYLES[seq % BG_STYLES.length];
      const font = FONTS[seq % FONTS.length];
      out.push({
        id: `tpl_${cat.key.toLowerCase()}_${i}`,
        name: `${cat.key} Pro #${i}`,
        category: cat.key,
        aspectRatio: cat.ratio,
        filterId: f.id,
        fxId: fx.id,
        transitionId: tr.id,
        bgStyle: bg.id,
        text: cat.sample,
        font: font.id,
        color: seq % 2 === 0 ? '#FFD600' : '#FFFFFF',
        isFree: seq <= FREE_LIMITS.templates,
      });
      seq++;
    }
  }
  return out;
})();

// ---------------- 5. FONT FREE HELPER (ప్రతి లాంగ్వేజ్‌లో 3 FREE) ----------------
export function isFontFreeForLang(fontObj) {
  if (!fontObj) return false;
  const sameLang = FONTS.filter((f) => f.lang === fontObj.lang);
  const pos = sameLang.findIndex((f) => f.id === fontObj.id);
  return pos >= 0 && pos < FREE_LIMITS.fontsPerLang;
}
