import fs from 'node:fs';
import path from 'node:path';

const FREE_LIMIT = 3;
const CONTACT_EMAIL = 'Dystofflinegamesappsstudio@gmail.com';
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
      durationSec: kind === 'sfx' ? 0.6 + (idx % 6) * 0.25 : undefined,
      sfxType: kind === 'sfx' ? ['whoosh', 'pop', 'boom', 'chime', 'glitch', 'riser'][idx % 6] : undefined,
    };
  });
}

// 1. 1,100 visual assets + 100 Sound FX + 200 Templates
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
    'export const VOICE_FX_LIST = [',
    '  { id: "normal", name: "Normal", desc: "Original clean voice", free: true },',
    '  { id: "chipmunk", name: "Chipmunk", desc: "High bright pitch", free: true },',
    '  { id: "deep_bass", name: "Deep Bass", desc: "Heavy movie voice", free: true },',
    '  { id: "echo", name: "Echo", desc: "Repeating delay", free: false },',
    '  { id: "hall_reverb", name: "Hall Reverb", desc: "Spacious room echo", free: false },',
    '  { id: "robot", name: "Robot", desc: "Metallic synth tone", free: false },',
    '  { id: "walkie", name: "Walkie Radio", desc: "Bandpass FM/AM", free: false },',
    '  { id: "phone", name: "Phone Call", desc: "Vintage handset", free: false },',
    '  { id: "studio_eq", name: "Studio EQ", desc: "Crisp podcast boost", free: false },',
    '  { id: "monster", name: "Monster", desc: "Dark growl low-end", free: false },',
    '];',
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

// 3. Patch src/app.js: Voice Effects DSP + Sound FX synth + Settings (About, Feedback, Contact Us)
const appPath = 'src/app.js';
if (fs.existsSync(appPath)) {
  let app = fs.readFileSync(appPath, 'utf8');

  app = app
    .replace(/Sticker or PIP Overlay\s*[—-]\s*1st Free,\s*AD Every Use/gi, 'Sticker / PIP — 3 Free • Ad Unlock')
    .replace(/Text & Indian Fonts \(66\+\)\s*[—-]\s*1st Free,\s*AD Every Use/gi, 'Text & Indian Fonts — 3 Free / Lang • Ad Unlock')
    .replace(/Audio Effects \([^)]*\)\s*[—-]\s*1st Free,\s*AD Every Use/gi, 'Audio Effects — 3 Free • Ad Unlock')
    .replace(/TEXT COLOR \(1ST FREE[^)]*\)/gi, 'TEXT COLOR (3 FREE • AD)')
    .replace(/BG BOX \(1ST[^)]*\)/gi, 'BG BOX (3 FREE • AD)')
    .replace(/ANIMATION \(1ST[^)]*\)/gi, 'ANIMATION (3 FREE • AD)')
    .replace(/exportFree\s*:\s*false/g, 'exportFree: true');

  if (!app.includes('SOUND_FX_100')) {
    app = app.replace(
      /from '\.\/data\/catalog\.js';/,
      ", SOUND_FX_100, VOICE_FX_LIST, isItemFree3 } from './data/catalog.js';"
    );
  }

  // Ensure Settings always has About Mobile Cut Pro, Feedback, Contact Us
  app = app.replace(
    /function openSettingsSheet\(\)[\s\S]*?\n\}/,
    `function openSettingsSheet() {
  const bd = document.createElement('div');
  bd.className = 'sheet-backdrop';
  bd.innerHTML = \`<div class="sheet">
    <div class="sheet-header">
      <span class="sheet-title">Settings — Mobile Cut Pro</span>
      <button class="icon-btn" id="stClose">\${ICO.close}</button>
    </div>
    <div class="sheet-body list-stack">
      <button class="btn-dark" style="justify-content:flex-start;" id="stAbout">ℹ️ About Mobile Cut Pro</button>
      <button class="btn-dark" style="justify-content:flex-start;" id="stFeedback">⭐ Feedback</button>
      <button class="btn-dark" style="justify-content:flex-start;" id="stContact">✉️ Contact Us</button>
      <button class="btn-dark" style="justify-content:flex-start;" id="stGallery">📂 Open Device Gallery</button>
    </div>
  </div>\`;
  document.body.appendChild(bd);
  bd.onclick = (e) => { if (e.target === bd) bd.remove(); };
  bd.querySelector('#stClose').onclick = () => bd.remove();
  bd.querySelector('#stGallery').onclick = () => { bd.remove(); openDeviceGallery(); };
  bd.querySelector('#stAbout').onclick = () => openInfoModal('About Mobile Cut Pro', [
    'Version: 3.2.1',
    'Catalog: 500 FX, 300 Transitions, 300 Filters, 200 Templates, 100 Sound FX.',
    'Monetization: First 3 free per category; remaining unlock via Rewarded Video Ads.',
  ]);
  bd.querySelector('#stFeedback').onclick = () => {
    window.location.href = 'mailto:${CONTACT_EMAIL}?subject=Mobile%20Cut%20Pro%20Feedback';
  };
  bd.querySelector('#stContact').onclick = () => {
    window.location.href = 'mailto:${CONTACT_EMAIL}?subject=Mobile%20Cut%20Pro%20Support';
  };
}`
  );

  if (!app.includes('applyVoiceEffectChain')) {
    const audioPatch = `
function playSynthSfx(sfxType = 'whoosh', durationSec = 0.8) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    const dur = Math.min(2.0, Math.max(0.25, durationSec));
    if (sfxType === 'boom') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(36, now + dur);
    } else if (sfxType === 'chime') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(1320, now + dur);
    } else if (sfxType === 'glitch') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.setValueAtTime(210, now + dur * 0.4);
      osc.frequency.setValueAtTime(760, now + dur * 0.7);
    } else {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(640, now + dur * 0.5);
      osc.frequency.exponentialRampToValueAtTime(180, now + dur);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.25, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
    setTimeout(() => ctx.close().catch(() => {}), (dur + 0.2) * 1000);
  } catch (_) {}
}

function applyVoiceEffectChain(audioEl, fxId = 'normal', volumeGain = 1.0) {
  if (!audioEl) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioEl.__mcpCtx) {
      const ctx = new AudioCtx();
      const src = ctx.createMediaElementSource(audioEl);
      const filter = ctx.createBiquadFilter();
      const delay = ctx.createDelay(1.0);
      const feedback = ctx.createGain();
      const master = ctx.createGain();
      delay.delayTime.value = 0;
      feedback.gain.value = 0;
      src.connect(filter);
      filter.connect(master);
      filter.connect(delay);
      delay.connect(feedback);
      feedback.connect(delay);
      delay.connect(master);
      master.connect(ctx.destination);
      audioEl.__mcpCtx = { ctx, filter, delay, feedback, master };
    }
    const { ctx, filter, delay, feedback, master } = audioEl.__mcpCtx;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    delay.delayTime.value = 0;
    feedback.gain.value = 0;
    audioEl.playbackRate = 1.0;
    filter.type = 'allpass';
    filter.frequency.value = 1000;
    filter.Q.value = 1;
    if (fxId === 'chipmunk') {
      audioEl.playbackRate = 1.32;
      filter.type = 'highshelf'; filter.frequency.value = 1800; filter.gain.value = 8;
    } else if (fxId === 'deep_bass') {
      audioEl.playbackRate = 0.85;
      filter.type = 'lowshelf'; filter.frequency.value = 180; filter.gain.value = 12;
    } else if (fxId === 'echo') {
      delay.delayTime.value = 0.28; feedback.gain.value = 0.42;
    } else if (fxId === 'hall_reverb') {
      delay.delayTime.value = 0.14; feedback.gain.value = 0.55;
      filter.type = 'lowpass'; filter.frequency.value = 2400;
    } else if (fxId === 'robot') {
      filter.type = 'bandpass'; filter.frequency.value = 920; filter.Q.value = 9;
    } else if (fxId === 'walkie') {
      filter.type = 'bandpass'; filter.frequency.value = 1450; filter.Q.value = 4.5;
    } else if (fxId === 'phone') {
      filter.type = 'bandpass'; filter.frequency.value = 1150; filter.Q.value = 2.4;
    } else if (fxId === 'studio_eq') {
      filter.type = 'peaking'; filter.frequency.value = 3200; filter.Q.value = 1.5; filter.gain.value = 6;
    } else if (fxId === 'monster') {
      audioEl.playbackRate = 0.72;
      filter.type = 'lowpass'; filter.frequency.value = 520;
    }
    master.gain.value = Math.max(0, Math.min(2.0, Number(volumeGain ?? 1)));
  } catch (_) {}
}

function openVoiceEffectsSheet() {
  const clip = getActiveClip();
  if (!clip) return;
  const current = clip.voiceFx || 'normal';
  makeSheet(
    'Audio Effects — 3 Free • Ad Unlock',
    '<div class="preset-grid cols-2">' + VOICE_FX_LIST.map((fx, i) =>
      '<button class="preset-item ' + (current === fx.id ? 'active' : '') + '" data-vfx="' + fx.id + '" data-idx="' + i + '">' +
      (i < 3 ? '<span class="free-tag">FREE</span>' : '<span class="lock-tag">AD</span>') +
      '<div style="font-weight:800;">' + esc(fx.name) + '</div>' +
      '<span style="font-size:10px;opacity:0.75;">' + esc(fx.desc) + '</span></button>'
    ).join('') + '</div>',
    (bd) => {
      bd.querySelectorAll('[data-vfx]').forEach((btn) => {
        btn.onclick = async () => {
          const idx = Number(btn.dataset.idx);
          const fx = VOICE_FX_LIST[idx];
          if (!fx || !(await requireAdEveryTime(fx.name, idx < 3))) return;
          pushUndo();
          clip.voiceFx = fx.id;
          const mediaEl = document.querySelector('video, audio');
          if (mediaEl) applyVoiceEffectChain(mediaEl, fx.id, clip.muted ? 0 : (clip.volume ?? 1));
          toast('Voice FX: ' + fx.name);
          scheduleDraftSave();
        };
      });
    }
  );
}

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
          playSynthSfx(item.sfxType, item.durationSec || 0.8);
          state.project.audioTracks = state.project.audioTracks || [];
          state.project.audioTracks.push({
            id: uid('sfx'), kind: 'sfx', name: item.name, sfxType: item.sfxType,
            start: state.playhead, end: state.playhead + (item.durationSec || 1.2),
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
        const mediaEl = document.querySelector('video, audio');
        if (mediaEl) applyVoiceEffectChain(mediaEl, clip.voiceFx || 'normal', clip.muted ? 0 : clip.volume);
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
    app = app.replace(/function paintPreviewCanvas\(/, `${audioPatch}\nfunction paintPreviewCanvas(`);
    app = app.replace(
      /<button class="tb-btn" id="tVo">/,
      '<button class="tb-btn" id="tSfx">🔊<span>100 SFX</span></button><button class="tb-btn" id="tVfx">🎛️<span>Voice FX</span></button><button class="tb-btn" id="tVol">🔉<span>Volume</span></button><button class="tb-btn" id="tWm">🚫<span>No WM Ad</span></button><button class="tb-btn" id="tVo">'
    );
    app = app.replace(
      /document\.getElementById\('tVo'\)\.onclick = openVoiceoverSheet;/,
      "document.getElementById('tVo').onclick = openVoiceoverSheet;\n  document.getElementById('tSfx').onclick = openSoundFxSheet;\n  document.getElementById('tVfx').onclick = openVoiceEffectsSheet;\n  document.getElementById('tVol').onclick = openVolumeSheet;\n  document.getElementById('tWm').onclick = unlockWatermarkWithAd;"
    );
  }

  fs.writeFileSync(appPath, app, 'utf8');
}

// 4. Native Android MobileCutAds plugin + play-services-ads + Test IDs
const javaRoots = ['android/app/src/main/java', 'android/app/src/main/kotlin'];
for (const root of javaRoots) {
  if (!fs.existsSync(root)) continue;
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name === 'MainActivity.java') {
        const rawMain = fs.readFileSync(p, 'utf8');
        const pkg = (rawMain.match(/package\s+([\w.]+);/) || [])[1] || 'com.mobilecut.pro';
        fs.writeFileSync(
          path.join(path.dirname(p), 'MobileCutAdsPlugin.java'),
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
        if (!rawMain.includes('MobileCutAdsPlugin.class')) {
          const updated = /public\s+class\s+MainActivity\s+extends\s+BridgeActivity\s*\{/.test(rawMain)
            ? rawMain.replace(
                /public\s+class\s+MainActivity\s+extends\s+BridgeActivity\s*\{/,
                'public class MainActivity extends BridgeActivity {\n    @Override\n    public void onCreate(android.os.Bundle savedInstanceState) {\n        registerPlugin(MobileCutAdsPlugin.class);\n        super.onCreate(savedInstanceState);\n    }'
              )
            : rawMain.replace(
                /super\.onCreate\([^)]*\);/,
                'registerPlugin(MobileCutAdsPlugin.class);\n        super.onCreate(savedInstanceState);'
              );
          fs.writeFileSync(p, updated, 'utf8');
        }
      }
    }
  };
  walk(root);
}

const manifestPath = 'android/app/src/main/AndroidManifest.xml';
if (fs.existsSync(manifestPath)) {
  let manifest = fs.readFileSync(manifestPath, 'utf8');
  manifest = /android:name="com\.google\.android\.gms\.ads\.APPLICATION_ID"/.test(manifest)
    ? manifest.replace(/(<meta-data\s+android:name="com\.google\.android\.gms\.ads\.APPLICATION_ID"\s+android:value=")[^"]*(")/, `$1${TEST_APP_ID}$2`)
    : manifest.replace('</application>', `\n        <meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="${TEST_APP_ID}" />\n    </application>`);
  fs.writeFileSync(manifestPath, manifest, 'utf8');
}

const gradlePath = 'android/app/build.gradle';
if (fs.existsSync(gradlePath)) {
  let gradle = fs.readFileSync(gradlePath, 'utf8');
  if (!gradle.includes('com.google.android.gms:play-services-ads')) {
    gradle = gradle.replace(/dependencies\s*\{/, "dependencies {\n    implementation 'com.google.android.gms:play-services-ads:23.6.0'");
  }
  gradle = gradle.replace(/versionCode\s+\d+/, 'versionCode 8').replace(/versionName\s+"[^"]+"/, 'versionName "3.2.1"');
  fs.writeFileSync(gradlePath, gradle, 'utf8');
}

console.log('[v32-patch] Ready: 1100 visual assets + 200 templates + 100 SFX + Voice FX DSP + Settings menu.');
