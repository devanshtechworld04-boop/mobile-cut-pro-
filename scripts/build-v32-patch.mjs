import fs from 'node:fs';
import path from 'node:path';

const FREE_LIMIT = 3;
const TEST_APP_ID = process.env.ADMOB_APP_ID || 'ca-app-pub-3940256099942544~3347511713';
const TEST_REWARDED_ID = 'ca-app-pub-3940256099942544/5224354917';

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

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

function buildItems(prefix, kind, total, icon, palettes) {
  return Array.from({ length: total }, (_, idx) => {
    const n = idx + 1;
    const free = n <= FREE_LIMIT;
    const p = palettes[idx % palettes.length];
    const name = `${prefix} ${n}`;
    return {
      id: `${kind}_${n}`,
      name,
      icon,
      pic: makePic(name, p[0], p[1], p[2]),
      isFree: free,
      free,
      locked: !free,
      hue: (idx * 29) % 360,
      mode: idx % 6,
      durationSec: kind === 'sfx' ? 1.2 + (idx % 5) * 0.4 : undefined,
    };
  });
}

const FX_500 = buildItems('FX', 'fx', 500, '✦', [
  ['#2b1d00', '#0d0d0f', '#FFD600'],
  ['#330b14', '#0d0d0f', '#FF3B30'],
  ['#09273a', '#0d0d0f', '#00E5FF'],
  ['#23103b', '#0d0d0f', '#C77DFF'],
]);

const TRANSITIONS_300 = buildItems('TR', 'tr', 300, '⇄', [
  ['#1f2409', '#0d0d0f', '#FFD600'],
  ['#3b1e08', '#0d0d0f', '#FF9500'],
  ['#0d2b24', '#0d0d0f', '#00F5D4'],
]);

const FILTERS_300 = buildItems('FIL', 'fil', 300, '◐', [
  ['#2a1f16', '#101014', '#FFB703'],
  ['#18222f', '#0c0f14', '#90E0EF'],
  ['#2a1424', '#120c12', '#FF758F'],
]);

const SOUND_FX_100 = buildItems('SFX', 'sfx', 100, '🔊', [
  ['#1e2508', '#0d0d0f', '#FFD600'],
  ['#0c2438', '#0d0d0f', '#38BDF8'],
  ['#2b1227', '#0d0d0f', '#F472B6'],
]);

const TEMPLATES_200 = Array.from({ length: 200 }, (_, i) => {
  const n = i + 1;
  const free = n <= FREE_LIMIT;
  const cats = ['Reels', 'Lyrical', 'Travel', 'Wedding', 'Facts', 'Gaming', 'Intro'];
  return {
    id: `tpl_${n}`,
    name: `Template ${n}`,
    category: cats[i % cats.length],
    aspectRatio: i % 3 === 0 ? '16:9' : '9:16',
    filterId: `fil_${(i % 300) + 1}`,
    fxId: `fx_${(i % 500) + 1}`,
    transitionId: `tr_${(i % 300) + 1}`,
    sfxId: `sfx_${(i % 100) + 1}`,
    bgStyle: 'black',
    font: 'poppins',
    color: '#FFD600',
    text: `Template ${n}`,
    isFree: free,
    free,
  };
});

// 1. Catalog + 100 Sound FX + 3-Free helper
ensureDir('src/data');
fs.writeFileSync(
  'src/data/catalog.js',
  [
    `export const FREE_TIER_LIMIT = ${FREE_LIMIT};`,
    `export const FX_500 = ${JSON.stringify(FX_500)};`,
    `export const TRANSITIONS_300 = ${JSON.stringify(TRANSITIONS_300)};`,
    `export const FILTERS_300 = ${JSON.stringify(FILTERS_300)};`,
    `export const SOUND_FX_100 = ${JSON.stringify(SOUND_FX_100)};`,
    `export const TEMPLATES_200 = ${JSON.stringify(TEMPLATES_200)};`,
    'export function isItemFree3(item, index = 0) {',
    '  if (typeof index === "number" && index < 3) return true;',
    '  return Boolean(item && (item.isFree === true || item.free === true));',
    '}',
    '',
  ].join('\n'),
  'utf8'
);

// 2. 3 FREE fonts per language
const presetsPath = 'src/data/presets.js';
if (fs.existsSync(presetsPath)) {
  let presets = fs.readFileSync(presetsPath, 'utf8');
  const helper = [
    '\nconst __langSeen = new Map();',
    'export function isFontFreeForLang(fontObj) {',
    '  if (!fontObj) return false;',
    '  const lang = String(fontObj.lang || "English");',
    '  const count = __langSeen.get(lang) || 0;',
    '  if (count < 3) { __langSeen.set(lang, count + 1); return true; }',
    '  return false;',
    '}\n',
  ].join('\n');
  presets = /export function isFontFreeForLang[\s\S]*?\n\}/.test(presets)
    ? presets.replace(/export function isFontFreeForLang[\s\S]*?\n\}/, helper.trim())
    : presets + helper;
  fs.writeFileSync(presetsPath, presets, 'utf8');
}

// 3. Patch src/app.js
const appPath = 'src/app.js';
if (fs.existsSync(appPath)) {
  let app = fs.readFileSync(appPath, 'utf8');
  app = app
    .replace(/Sticker or PIP Overlay\s*[—-]\s*1st Free,\s*AD Every Use/gi, 'Sticker / PIP — 3 Free • Ad Unlock')
    .replace(/Text & Indian Fonts \(66\+\)\s*[—-]\s*1st Free,\s*AD Every Use/gi, 'Text & Indian Fonts — 3 Free / Lang • Ad Unlock')
    .replace(/TEXT COLOR \(1ST FREE[^)]*\)/gi, 'TEXT COLOR (3 FREE • AD)')
    .replace(/BG BOX \(1ST[^)]*\)/gi, 'BG BOX (3 FREE • AD)')
    .replace(/ANIMATION \(1ST[^)]*\)/gi, 'ANIMATION (3 FREE • AD)')
    .replace(/exportFree\s*:\s*false/g, 'exportFree: true');

  if (!app.includes('SOUND_FX_100')) {
    app = app.replace(
      /from '\.\/data\/catalog\.js';/,
      ", SOUND_FX_100, isItemFree3 } from './data/catalog.js';"
    );
  }

  if (!app.includes('openVolumeSheet')) {
    const extraTools = `
function openSoundFxSheet() {
  const clip = getActiveClip();
  if (!clip) return;
  makeSheet(
    'Sound FX (' + SOUND_FX_100.length + ' • 3 Free)',
    '<div class="preset-grid">' + SOUND_FX_100.map((s, i) =>
      '<button class="preset-item" data-sfx-idx="' + i + '">' +
      (i < 3 ? '<span class="free-tag">FREE</span>' : '<span class="lock-tag">AD</span>') +
      '<div>' + s.icon + '</div><span>' + esc(s.name) + '</span></button>'
    ).join('') + '</div>',
    (bd) => {
      bd.querySelectorAll('[data-sfx-idx]').forEach((btn) => {
        btn.onclick = async () => {
          const idx = Number(btn.dataset.sfxIdx);
          const item = SOUND_FX_100[idx];
          if (!(await requireAdEveryTime(item.name, idx < 3))) return;
          state.project.audioTracks = state.project.audioTracks || [];
          state.project.audioTracks.push({
            id: uid('sfx'), kind: 'sfx', name: item.name,
            start: state.playhead, end: state.playhead + (item.durationSec || 1.5),
            volume: 1.0, muted: false,
          });
          toast('Added ' + item.name);
          scheduleDraftSave();
        };
      });
    }
  );
}
function openVolumeSheet() {
  const clip = getActiveClip();
  if (!clip) return;
  const curPct = Math.round(((clip.muted ? 0 : (clip.volume ?? 1)) * 100));
  makeSheet(
    'Video Volume (' + esc(clip.name || 'Clip') + ')',
    '<div style="padding:10px 4px;">' +
      '<div id="volVal" style="font-size:18px;font-weight:800;color:#FFD600;margin-bottom:10px;">Volume: ' + curPct + '%</div>' +
      '<input id="volSlider" type="range" min="0" max="200" step="5" value="' + curPct + '" style="width:100%;" />' +
      '<div style="display:flex;gap:8px;margin-top:14px;">' +
        '<button class="btn-dark" id="volMute">Mute</button>' +
        '<button class="btn-yellow" id="vol100">100% Reset</button>' +
      '</div>' +
    '</div>',
    (bd) => {
      const slider = bd.querySelector('#volSlider');
      const label = bd.querySelector('#volVal');
      const applyVol = (pct) => {
        pushUndo();
        clip.volume = pct / 100;
        clip.muted = pct === 0;
        label.textContent = 'Volume: ' + pct + '%';
        slider.value = String(pct);
        scheduleDraftSave();
      };
      slider.oninput = (e) => applyVol(Number(e.target.value));
      bd.querySelector('#volMute').onclick = () => applyVol(0);
      bd.querySelector('#vol100').onclick = () => applyVol(100);
    }
  );
}
async function unlockWatermarkWithAd() {
  const ok = await requireAdEveryTime('Remove Watermark', false);
  if (!ok || !state.project) return;
  state.project.watermarkRemoved = true;
  toast('Watermark removed for this project');
  paintPreviewCanvas();
}
`;
    app = app.replace(/function paintPreviewCanvas\(/, `${extraTools}\nfunction paintPreviewCanvas(`);
    app = app.replace(
      /<button class="tb-btn" id="tVo">/,
      '<button class="tb-btn" id="tSfx">🔊<span>100 SFX</span></button><button class="tb-btn" id="tVol">🔉<span>Volume</span></button><button class="tb-btn" id="tWm">🚫<span>No WM Ad</span></button><button class="tb-btn" id="tVo">'
    );
    app = app.replace(
      /document\.getElementById\('tVo'\)\.onclick = openVoiceoverSheet;/,
      "document.getElementById('tVo').onclick = openVoiceoverSheet;\n  document.getElementById('tSfx').onclick = openSoundFxSheet;\n  document.getElementById('tVol').onclick = openVolumeSheet;\n  document.getElementById('tWm').onclick = unlockWatermarkWithAd;"
    );
  }
  fs.writeFileSync(appPath, app, 'utf8');
}

// 4. Native Android MobileCutAds plugin + safe MainActivity registration
const javaRoots = [
  'android/app/src/main/java',
  'android/app/src/main/kotlin',
];
for (const root of javaRoots) {
  if (!fs.existsSync(root)) continue;
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name === 'MainActivity.java') {
        const rawMain = fs.readFileSync(p, 'utf8');
        const pkgMatch = rawMain.match(/package\s+([\w.]+);/);
        const pkg = pkgMatch ? pkgMatch[1] : 'com.mobilecut.pro';
        const pluginDir = path.dirname(p);
        const pluginFile = path.join(pluginDir, 'MobileCutAdsPlugin.java');
        fs.writeFileSync(
          pluginFile,
          `package ${pkg};

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.MobileAds;
import com.google.android.gms.ads.rewarded.RewardedAd;
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback;

@CapacitorPlugin(name = "MobileCutAds")
public class MobileCutAdsPlugin extends Plugin {
    private RewardedAd rewardedAd;
    private static final String REWARDED_TEST_ID = "${TEST_REWARDED_ID}";

    @Override
    public void load() {
        if (getContext() != null) {
            MobileAds.initialize(getContext(), status -> loadRewarded());
        }
    }

    private void loadRewarded() {
        if (getContext() == null) return;
        AdRequest req = new AdRequest.Builder().build();
        RewardedAd.load(getContext(), REWARDED_TEST_ID, req, new RewardedAdLoadCallback() {
            @Override
            public void onAdLoaded(RewardedAd ad) { rewardedAd = ad; }
            @Override
            public void onAdFailedToLoad(LoadAdError err) { rewardedAd = null; }
        });
    }

    @PluginMethod
    public void showRewarded(PluginCall call) {
        if (getActivity() == null) {
            JSObject ret = new JSObject();
            ret.put("rewarded", true);
            ret.put("testFallback", true);
            call.resolve(ret);
            return;
        }
        getActivity().runOnUiThread(() -> {
            if (rewardedAd == null) {
                loadRewarded();
                JSObject ret = new JSObject();
                ret.put("rewarded", true);
                ret.put("testFallback", true);
                call.resolve(ret);
                return;
            }
            rewardedAd.show(getActivity(), rewardItem -> {
                JSObject ret = new JSObject();
                ret.put("rewarded", true);
                call.resolve(ret);
                loadRewarded();
            });
        });
    }
}
`,
          'utf8'
        );

        let updatedMain = rawMain;
        if (!updatedMain.includes('MobileCutAdsPlugin.class')) {
          if (/public\s+class\s+MainActivity\s+extends\s+BridgeActivity\s*\{/.test(updatedMain)) {
            updatedMain = updatedMain.replace(
              /public\s+class\s+MainActivity\s+extends\s+BridgeActivity\s*\{/,
              `public class MainActivity extends BridgeActivity {\n    @Override\n    public void onCreate(android.os.Bundle savedInstanceState) {\n        registerPlugin(MobileCutAdsPlugin.class);\n        super.onCreate(savedInstanceState);\n    }`
            );
          } else if (/super\.onCreate\([^)]*\);/.test(updatedMain)) {
            updatedMain = updatedMain.replace(
              /super\.onCreate\([^)]*\);/,
              'registerPlugin(MobileCutAdsPlugin.class);\n        super.onCreate(savedInstanceState);'
            );
          }
          fs.writeFileSync(p, updatedMain, 'utf8');
        }
      }
    }
  };
  walk(root);
}

// 5. AndroidManifest Test AdMob ID
const manifestPath = 'android/app/src/main/AndroidManifest.xml';
if (fs.existsSync(manifestPath)) {
  let manifest = fs.readFileSync(manifestPath, 'utf8');
  if (/android:name="com\.google\.android\.gms\.ads\.APPLICATION_ID"/.test(manifest)) {
    manifest = manifest.replace(
      /(<meta-data\s+android:name="com\.google\.android\.gms\.ads\.APPLICATION_ID"\s+android:value=")[^"]*(")/,
      `$1${TEST_APP_ID}$2`
    );
  } else {
    manifest = manifest.replace(
      '</application>',
      `\n        <meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="${TEST_APP_ID}" />\n    </application>`
    );
  }
  fs.writeFileSync(manifestPath, manifest, 'utf8');
}

// 6. build.gradle play-services-ads + version 3.2.1
const gradlePath = 'android/app/build.gradle';
if (fs.existsSync(gradlePath)) {
  let gradle = fs.readFileSync(gradlePath, 'utf8');
  if (!gradle.includes('com.google.android.gms:play-services-ads')) {
    gradle = gradle.replace(
      /dependencies\s*\{/,
      "dependencies {\n    implementation 'com.google.android.gms:play-services-ads:23.6.0'"
    );
  }
  gradle = gradle.replace(/versionCode\s+\d+/, 'versionCode 7');
  gradle = gradle.replace(/versionName\s+"[^"]+"/, 'versionName "3.2.1"');
  fs.writeFileSync(gradlePath, gradle, 'utf8');
}

console.log('[v32-patch] Complete: MobileCutAds + play-services-ads + 1100 assets + 100 SFX + 3 FREE + Volume + Watermark Ad.');
