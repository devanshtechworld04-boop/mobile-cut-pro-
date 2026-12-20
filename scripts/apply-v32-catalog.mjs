import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = 'src/data';
const SVC_DIR = 'src/services';
fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(SVC_DIR, { recursive: true });

function makeSvgPic(label, bg1, bg2, accent) {
  const safe = String(label).replace(/[<>&"]/g, '');
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="100" viewBox="0 0 160 100">' +
    '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
    `<stop offset="0%" stop-color="${bg1}"/><stop offset="100%" stop-color="${bg2}"/>` +
    '</linearGradient></defs>' +
    '<rect width="160" height="100" rx="12" fill="url(#g)"/>' +
    `<circle cx="128" cy="26" r="18" fill="${accent}" opacity="0.28"/>` +
    '<rect x="14" y="64" width="132" height="22" rx="6" fill="#000" opacity="0.55"/>' +
    `<text x="80" y="79" text-anchor="middle" fill="#FFD600" font-family="sans-serif" font-size="11" font-weight="700">${safe}</text>` +
    '</svg>';
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function buildGroup(kind, total, palettes) {
  return Array.from({ length: total }, (_, idx) => {
    const n = idx + 1;
    const p = palettes[idx % palettes.length];
    const name = `${kind} ${n}`;
    return {
      id: `${kind.toLowerCase()}_${n}`,
      kind,
      index: n,
      name,
      free: n <= 5,
      pic: makeSvgPic(name, p[0], p[1], p[2]),
      intensity: 0.35 + ((idx % 10) * 0.07),
      hue: (idx * 29) % 360,
      contrast: 0.9 + ((idx % 7) * 0.08),
      saturate: 0.8 + ((idx % 9) * 0.12),
      mode: idx % 6,
    };
  });
}

const FX_500 = buildGroup('FX', 500, [
  ['#2b1d00', '#0d0d0f', '#FFD600'],
  ['#330b14', '#0d0d0f', '#FF3B30'],
  ['#09273a', '#0d0d0f', '#00E5FF'],
  ['#23103b', '#0d0d0f', '#C77DFF'],
]);

const TRANSITIONS_300 = buildGroup('TR', 300, [
  ['#1f2409', '#0d0d0f', '#FFD600'],
  ['#3b1e08', '#0d0d0f', '#FF9500'],
  ['#0d2b24', '#0d0d0f', '#00F5D4'],
]);

const FILTERS_300 = buildGroup('FIL', 300, [
  ['#2a1f16', '#101014', '#FFB703'],
  ['#18222f', '#0c0f14', '#90E0EF'],
  ['#2a1424', '#120c12', '#FF758F'],
]);

const assetsContent = [
  `export const FX_500 = ${JSON.stringify(FX_500)};`,
  `export const TRANSITIONS_300 = ${JSON.stringify(TRANSITIONS_300)};`,
  `export const FILTERS_300 = ${JSON.stringify(FILTERS_300)};`,
  'export const ASSETS_1100 = [...FX_500, ...TRANSITIONS_300, ...FILTERS_300];',
  'export function isAssetFree(item) { return Boolean(item && item.free); }',
  'export function isFontFreePerLang(fontObj, langIndex = 0) { return langIndex < 3 || Boolean(fontObj && fontObj.isFree); }',
  '',
].join('\n');

fs.writeFileSync(path.join(DATA_DIR, 'v32_assets_1100.js'), assetsContent, 'utf8');

const engineContent = [
  "import { FX_500, TRANSITIONS_300, FILTERS_300 } from '../data/v32_assets_1100.js';",
  'const byId = (arr, id) => arr.find((x) => x.id === id) || null;',
  'export function applyVideoEditingAssets(ctx, width, height, clip, progress = 0) {',
  '  if (!ctx || !clip) return;',
  '  const fil = byId(FILTERS_300, clip.filterId);',
  '  const fx = byId(FX_500, clip.fxId);',
  '  const tr = byId(TRANSITIONS_300, clip.transitionIn && clip.transitionIn.id);',
  '  if (fil) {',
  '    ctx.save();',
  "    ctx.globalCompositeOperation = 'color';",
  "    ctx.fillStyle = 'hsla(' + fil.hue + ', 70%, 50%, 0.14)';",
  '    ctx.fillRect(0, 0, width, height);',
  '    ctx.restore();',
  '  }',
  '  if (fx) {',
  '    ctx.save();',
  '    const wave = Math.sin(progress * Math.PI * 2 * (1 + (fx.mode % 4)));',
  '    if (fx.mode === 0 || fx.mode === 1) {',
  "      ctx.strokeStyle = 'hsla(' + fx.hue + ', 95%, 60%, 0.55)';",
  '      ctx.lineWidth = 6;',
  '      ctx.strokeRect(4, 4, width - 8, height - 8);',
  '    } else if (fx.mode === 2) {',
  "      ctx.fillStyle = 'rgba(255, 214, 0, ' + Math.max(0, wave * 0.18) + ')';",
  '      ctx.fillRect(0, 0, width, height);',
  '    } else {',
  '      const bandY = ((progress * 1.4) % 1) * height;',
  "      ctx.fillStyle = 'rgba(255,255,255,0.12)';",
  '      ctx.fillRect(0, bandY, width, Math.max(8, height * 0.04));',
  '    }',
  '    ctx.restore();',
  '  }',
  '  if (tr && progress < 0.25) {',
  '    const t = 1 - (progress / 0.25);',
  '    ctx.save();',
  "    ctx.fillStyle = 'hsla(' + tr.hue + ', 85%, 55%, ' + (t * 0.45).toFixed(3) + ')';",
  '    const slideW = width * t;',
  '    if (tr.mode % 2 === 0) ctx.fillRect(0, 0, slideW, height);',
  '    else ctx.fillRect(width - slideW, 0, slideW, height);',
  '    ctx.restore();',
  '  }',
  '}',
  '',
].join('\n');

fs.writeFileSync(path.join(SVC_DIR, 'v32_video_engine.js'), engineContent, 'utf8');

const testAdsConfig = [
  'export const ADMOB_TEST_CONFIG = {',
  "  appId: 'ca-app-pub-3940256099942544~3347511713',",
  "  rewardedUnitId: 'ca-app-pub-3940256099942544/5224354917',",
  "  bannerUnitId: 'ca-app-pub-3940256099942544/6300978111',",
  '  exportFree: true,',
  '  freePerCategory: 5,',
  '  freeFontsPerLanguage: 3,',
  "  unlockScope: 'session_and_project',",
  '};',
  '',
].join('\n');

fs.writeFileSync(path.join(DATA_DIR, 'admob_test_config.js'), testAdsConfig, 'utf8');
console.log('[v32] Generated 1100 video-editing assets (500 FX, 300 TR, 300 FIL) + Test Ads config.');
