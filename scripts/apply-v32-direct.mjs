import fs from 'node:fs';
import path from 'node:path';

function makePic(label, bg1, bg2, accent) {
  const safe = String(label).replace(/[<>&"]/g, '');
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="96" viewBox="0 0 160 96">' +
    '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
    `<stop offset="0%" stop-color="${bg1}"/><stop offset="100%" stop-color="${bg2}"/>` +
    '</linearGradient></defs>' +
    '<rect width="160" height="96" rx="10" fill="url(#g)"/>' +
    `<circle cx="132" cy="24" r="16" fill="${accent}" opacity="0.28"/>` +
    `<text x="80" y="54" text-anchor="middle" fill="#FFD600" font-family="sans-serif" font-size="13" font-weight="700">${safe}</text>` +
    '</svg>';
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function buildList(prefix, kind, total, palettes) {
  return Array.from({ length: total }, (_, idx) => {
    const n = idx + 1;
    const p = palettes[idx % palettes.length];
    const name = `${prefix} ${n}`;
    return {
      id: `${kind}_${n}`,
      name,
      icon: kind === 'fx' ? '✦' : kind === 'tr' ? '⇄' : '◐',
      pic: makePic(name, p[0], p[1], p[2]),
      isFree: n <= 5,
      free: n <= 5,
      hue: (idx * 29) % 360,
      mode: idx % 6,
    };
  });
}

// 1. Write deterministic 1,100 video-editing assets + templates to src/data/catalog.js
const FX_500 = buildList('FX', 'fx', 500, [
  ['#2b1d00', '#0d0d0f', '#FFD600'],
  ['#330b14', '#0d0d0f', '#FF3B30'],
  ['#09273a', '#0d0d0f', '#00E5FF'],
  ['#23103b', '#0d0d0f', '#C77DFF'],
]);
const TRANSITIONS_300 = buildList('TR', 'tr', 300, [
  ['#1f2409', '#0d0d0f', '#FFD600'],
  ['#3b1e08', '#0d0d0f', '#FF9500'],
  ['#0d2b24', '#0d0d0f', '#00F5D4'],
]);
const FILTERS_300 = buildList('FIL', 'fil', 300, [
  ['#2a1f16', '#101014', '#FFB703'],
  ['#18222f', '#0c0f14', '#90E0EF'],
  ['#2a1424', '#120c12', '#FF758F'],
]);
const TEMPLATES_200 = Array.from({ length: 200 }, (_, i) => {
  const n = i + 1;
  const cats = ['Reels', 'Lyrical', 'Travel', 'Wedding', 'Facts', 'Gaming', 'Intro'];
  return {
    id: `tpl_${n}`,
    name: `Template ${n}`,
    category: cats[i % cats.length],
    aspectRatio: i % 3 === 0 ? '16:9' : '9:16',
    filterId: `fil_${(i % 300) + 1}`,
    fxId: `fx_${(i % 500) + 1}`,
    transitionId: `tr_${(i % 300) + 1}`,
    bgStyle: 'black',
    font: 'poppins',
    color: '#FFD600',
    text: `Template ${n}`,
    isFree: n <= 5,
  };
});

const catalogPath = 'src/data/catalog.js';
if (fs.existsSync(path.dirname(catalogPath))) {
  const catalogCode = [
    `export const FX_500 = ${JSON.stringify(FX_500)};`,
    `export const TRANSITIONS_300 = ${JSON.stringify(TRANSITIONS_300)};`,
    `export const FILTERS_300 = ${JSON.stringify(FILTERS_300)};`,
    `export const TEMPLATES_200 = ${JSON.stringify(TEMPLATES_200)};`,
    'const langFreeCount = new Map();',
    'export function isFontFreeForLang(fontObj) {',
    '  if (!fontObj) return false;',
    '  const lang = fontObj.lang || "English";',
    '  const used = langFreeCount.get(lang) || 0;',
    '  if (used < 3) { langFreeCount.set(lang, used + 1); return true; }',
    '  return false;',
    '}',
    '',
  ].join('\n');
  fs.writeFileSync(catalogPath, catalogCode, 'utf8');
  console.log('[v32-direct] Updated src/data/catalog.js (500 FX, 300 TR, 300 FIL, 200 TPL, 3 free fonts/lang).');
}

// 2. Patch src/app.js labels & exportFree safely
const appPath = 'src/app.js';
if (fs.existsSync(appPath)) {
  let app = fs.readFileSync(appPath, 'utf8');
  app = app
    .replace(/Text & Indian Fonts \(66\+\)\s*[—-]\s*1st Free,\s*AD Every Use/gi, 'Text & Indian Fonts — 3 Free / Lang • Ad Unlock')
    .replace(/TEXT COLOR \(1ST FREE • OTHERS AD\)/gi, 'TEXT COLOR (3 FREE • AD)')
    .replace(/BG BOX \(1ST NONE FREE • OTHERS AD\)/gi, 'BG BOX (2 FREE • AD)')
    .replace(/exportFree\s*:\s*false/g, 'exportFree: true');
  fs.writeFileSync(appPath, app, 'utf8');
  console.log('[v32-direct] Patched src/app.js');
}

// 3. Patch Android Manifest, Gradle version (3.2.0 / 5), and Test AdMob App ID if android/ exists
const admobAppId = process.env.ADMOB_APP_ID || 'ca-app-pub-3940256099942544~3347511713';
const manifestPath = 'android/app/src/main/AndroidManifest.xml';
const gradlePath = 'android/app/build.gradle';

if (fs.existsSync(manifestPath)) {
  let manifest = fs.readFileSync(manifestPath, 'utf8');
  if (/android:name="com\.google\.android\.gms\.ads\.APPLICATION_ID"/.test(manifest)) {
    manifest = manifest.replace(
      /(<meta-data\s+android:name="com\.google\.android\.gms\.ads\.APPLICATION_ID"\s+android:value=")[^"]*(")/,
      `$1${admobAppId}$2`
    );
  } else {
    manifest = manifest.replace(
      '</application>',
      `\n        <meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="${admobAppId}" />\n    </application>`
    );
  }
  fs.writeFileSync(manifestPath, manifest, 'utf8');
}

if (fs.existsSync(gradlePath)) {
  let gradle = fs.readFileSync(gradlePath, 'utf8');
  gradle = gradle.replace(/versionCode\s+\d+/, 'versionCode 5');
  gradle = gradle.replace(/versionName\s+"[^"]+"/, 'versionName "3.2.0"');
  fs.writeFileSync(gradlePath, gradle, 'utf8');
}

console.log('[v32-direct] Done.');
