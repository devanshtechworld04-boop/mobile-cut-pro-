import './styles/theme.css';
import {
  ASPECT_RATIOS, FONTS, STOCK_BACKGROUNDS,
} from './data/presets.js';
import {
  FILTERS_300, FX_500, TRANSITIONS_300, TEMPLATES_200, isFontFreeForLang,
} from './data/catalog.js';
import {
  saveDraft, listDrafts, saveMediaBlob,
} from './services/storage.js';
import {
  createVoiceRecorder, resumeAudioCtx,
} from './services/audio.js';
import {
  initAds, preloadAllAds, checkOnline, suppressAppOpenOnce, setOverlaysSuppressed,
  getPrivacyOptionsRequired, openPrivacyOptionsForm, showBanner,
  showRewardedAd,
} from './services/ads.js';
import { openDeviceGallery } from './services/gallery.js';
import {
  registerMediaElement, ensureStockCanvas, computeClipSpans,
  getOutputDims, renderFrame,
} from './services/engine.js';

const ICO = {
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M15 18l-6-6 6-6"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M18 6L6 18M6 6l12 12"/></svg>',
  more: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
  export: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M12 15V4M7 9l5-5 5 5M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M20 6L9 17l-5-5"/></svg>',
  filter: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="7"/></svg>',
  trim: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="14" rx="3"/></svg>',
  fx: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12,2 15,9 22,9.5 16.5,14 18.2,21 12,17.2 5.8,21 7.5,14 2,9.5 9,9"/></svg>',
  spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2z"/></svg>',
  text: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M4 6h16M12 6v14M8 20h8"/></svg>',
  mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="2" width="6" height="11" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5"/></svg>',
};

const uid = (p = 'id') => `${p}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

const state = {
  screen: 'dashboard',
  isOnline: true,
  drafts: [],
  project: null,
  selectedClipIdx: 0,
  playhead: 0,
  undoStack: [],
  redoStack: [],
};

const appEl = document.getElementById('app');

function esc(str) {
  return String(str ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

function toast(msg) {
  let el = document.querySelector('.toast');
  if (!el) {
    el = document.createElement('div');
    el.className = 'toast';
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.add('hidden'), 2200);
}

function makeEmptyAdjust() {
  return {
    brightness: 0, contrast: 0, saturation: 0, exposure: 0,
    warmth: 0, tint: 0, vibrance: 0, vignette: 0, fade: 0,
  };
}

function defaultClip(m) {
  const dur = m.type === 'video' ? Math.max(0.5, Math.min(3600, m.duration || 5)) : 3.0;
  return {
    id: uid('clip'), mediaId: m.id, mediaType: m.type, name: m.name || 'Clip',
    thumb: m.thumb || '', trimStart: 0, trimEnd: dur, origDuration: dur,
    speed: 1, flowId: 'normal', reverse: false, filterId: 'none', fxId: 'none',
    adjust: makeEmptyAdjust(), size: 1, rotate: 0, posX: 0, posY: 0,
    mirror: false, flip: false, fitMode: 'fit', bgStyle: 'black',
    borderStyle: 'none', borderColor: '#FFD600', blur: 0, opacity: 1,
    maskId: 'none', transitionIn: { id: 'none', duration: 0.6 },
    volume: 1, muted: false,
  };
}

function getTotalDurationEngine(proj) {
  return computeClipSpans(proj.clips).slice(-1)[0]?.end || 0;
}

function getActiveClip() {
  return state.project?.clips?.[state.selectedClipIdx] || null;
}

function pushUndo() {
  if (!state.project) return;
  state.undoStack.push(JSON.stringify(state.project, (k, v) => (k === 'blob' || k === 'url' ? undefined : v)));
  state.redoStack = [];
}

function scheduleDraftSave() {
  if (!state.project) return;
  clearTimeout(scheduleDraftSave._t);
  scheduleDraftSave._t = setTimeout(() => {
    saveDraft({
      ...state.project,
      audioTracks: (state.project.audioTracks || []).map(({ blob, url, ...r }) => r),
    }).catch(() => {});
  }, 500);
}

async function requireAdEveryTime(label, isFree = false) {
  if (isFree) return true;
  const online = await checkOnline();
  if (!online) {
    toast('Turn on Data / Wi-Fi for Rewarded Ad');
    return false;
  }
  const res = await showRewardedAd(label);
  if (res.rewarded) {
    toast(`Unlocked: ${label}`);
    return true;
  }
  return false;
}

function openInfoModal(title, lines) {
  const bd = document.createElement('div');
  bd.className = 'modal-backdrop';
  bd.innerHTML = `<div class="modal-card">
    <div class="modal-title">${esc(title)}</div>
    <div class="modal-text">${lines.map((l) => `<div>${esc(l)}</div>`).join('')}</div>
    <div class="modal-actions"><button class="btn-yellow" id="ok">OK</button></div>
  </div>`;
  document.body.appendChild(bd);
  bd.querySelector('#ok').onclick = () => bd.remove();
}

async function openSettingsSheet() {
  const privacyReq = await getPrivacyOptionsRequired();
  const bd = document.createElement('div');
  bd.className = 'sheet-backdrop';
  bd.innerHTML = `<div class="sheet">
    <div class="sheet-header">
      <span class="sheet-title">Settings — Mobile Cut Pro</span>
      <button class="icon-btn" id="stClose">${ICO.close}</button>
    </div>
    <div class="sheet-body list-stack">
      <div class="media-card">
        <div class="mc-info">
          <div class="mc-title">Only Ads Model</div>
          <div class="mc-meta">500 FX • 300 Transitions • 300 Filters • 200 Templates</div>
        </div>
      </div>
      <button class="btn-dark" style="justify-content:flex-start;" id="stAbout">ℹ️ About Mobile Cut Pro</button>
      <button class="btn-dark" style="justify-content:flex-start;" id="stFeedback">⭐ Feedback</button>
      <button class="btn-dark" style="justify-content:flex-start;" id="stContact">✉️ Contact Us</button>
      <button class="btn-dark" style="justify-content:flex-start;" id="stGallery">📂 Open Device Gallery</button>
      ${privacyReq ? `<button class="btn-dark" style="justify-content:flex-start;" id="stConsent">🛡 Manage Ad Privacy Choices</button>` : ''}
      <button class="btn-dark" style="justify-content:flex-start;" id="stPrivacy">📜 Privacy Policy</button>
    </div>
  </div>`;
  document.body.appendChild(bd);
  bd.onclick = (e) => { if (e.target === bd) bd.remove(); };
  bd.querySelector('#stClose').onclick = () => bd.remove();
  bd.querySelector('#stGallery').onclick = () => { bd.remove(); openDeviceGallery(); };
  const cBtn = bd.querySelector('#stConsent');
  if (cBtn) cBtn.onclick = async () => { bd.remove(); await openPrivacyOptionsForm(); };

  bd.querySelector('#stAbout').onclick = () => openInfoModal('About Mobile Cut Pro', [
    'Version: 3.2.0 (Offline-First Video Editor)',
    'Catalog: 500 Effects, 300 Transitions, 300 Filters, 200 Templates.',
    'Fonts: 3 FREE per language; extra items unlock via Rewarded Ads.',
  ]);
  bd.querySelector('#stFeedback').onclick = () => {
    window.location.href = 'mailto:Dystofflinegamesappsstudio@gmail.com?subject=Mobile%20Cut%20Pro%20Feedback';
  };
  bd.querySelector('#stContact').onclick = () => {
    window.location.href = 'mailto:Dystofflinegamesappsstudio@gmail.com?subject=Mobile%20Cut%20Pro%20Support';
  };
  bd.querySelector('#stPrivacy').onclick = () => openInfoModal('Privacy Policy', [
    'All video editing happens locally on your device.',
    'Contact: Dystofflinegamesappsstudio@gmail.com',
  ]);
}

function makeSheet(title, bodyHtml, onMount) {
  document.querySelector('.sheet-backdrop')?.remove();
  const bd = document.createElement('div');
  bd.className = 'sheet-backdrop';
  bd.innerHTML = `<div class="sheet">
    <div class="sheet-header">
      <span class="sheet-title">${esc(title)}</span>
      <button class="icon-btn" id="shDone" style="color:#FFD600;">${ICO.check}</button>
    </div>
    <div class="sheet-body">${bodyHtml}</div>
  </div>`;
  document.body.appendChild(bd);
  const close = () => { bd.remove(); paintPreviewCanvas(); scheduleDraftSave(); };
  bd.querySelector('#shDone').onclick = close;
  bd.onclick = (e) => { if (e.target === bd) close(); };
  if (onMount) onMount(bd, close);
}

function openTemplates200Sheet() {
  const cats = ['All', 'Reels', 'Lyrical', 'Travel', 'Wedding', 'Facts', 'Gaming', 'Intro'];
  let activeCat = 'All';
  const drawGrid = (bd) => {
    const list = activeCat === 'All' ? TEMPLATES_200 : TEMPLATES_200.filter((t) => t.category === activeCat);
    const grid = bd.querySelector('#tpl200Grid');
    grid.innerHTML = list.map((tpl) => `
      <button class="preset-item" data-tpl="${tpl.id}">
        ${tpl.isFree ? '<span class="free-tag">FREE</span>' : '<span class="lock-tag">AD</span>'}
        <div style="font-size:11px;font-weight:800;">${esc(tpl.name)}</div>
        <span style="font-size:9px;opacity:0.75;">${tpl.category} • ${tpl.aspectRatio}</span>
      </button>`).join('');
    grid.querySelectorAll('[data-tpl]').forEach((b) => {
      b.onclick = async () => {
        const tpl = TEMPLATES_200.find((x) => x.id === b.dataset.tpl);
        if (!tpl || !(await requireAdEveryTime(tpl.name, tpl.isFree))) return;
        pushUndo();
        state.project.aspectRatio = tpl.aspectRatio;
        state.project.clips.forEach((c, ci) => {
          c.filterId = tpl.filterId;
          c.fxId = tpl.fxId;
          c.bgStyle = tpl.bgStyle;
          if (ci > 0) c.transitionIn = { id: tpl.transitionId, duration: 0.6 };
        });
        state.project.texts.push({
          id: uid('txt'), text: tpl.text, start: 0,
          end: Math.min(3.5, getTotalDurationEngine(state.project) || 3.5),
          x: 0.5, y: 0.5, font: tpl.font, fontSize: 48, bold: true,
          color: tpl.color, strokeColor: '#000', strokeWidth: 3, shadow: true,
          bg: 'transparent', align: 'center', opacity: 1, scale: 1, rotate: 0, anim: 'pop',
        });
        toast(`Applied ${tpl.name}`);
        paintPreviewCanvas();
      };
    });
  };
  makeSheet(
    `Templates (${TEMPLATES_200.length})`,
    `<div class="chip-row" style="margin-bottom:8px;">${cats.map((c) => `<button class="ratio-chip" data-tcat2="${c}">${c}</button>`).join('')}</div>
     <div class="preset-grid cols-2" id="tpl200Grid" style="max-height:360px;overflow-y:auto;"></div>`,
    (bd) => {
      drawGrid(bd);
      bd.querySelectorAll('[data-tcat2]').forEach((b) => {
        b.onclick = () => { activeCat = b.dataset.tcat2; drawGrid(bd); };
      });
    }
  );
}

function openFiltersSheet() {
  const clip = getActiveClip();
  if (!clip) return;
  makeSheet(
    `Filters (${FILTERS_300.length})`,
    `<div class="preset-grid">${FILTERS_300.map((f, i) => `
      <button class="preset-item ${clip.filterId === f.id ? 'active' : ''}" data-fid="${f.id}" data-idx="${i}">
        ${f.isFree ? '<span class="free-tag">FREE</span>' : '<span class="lock-tag">AD</span>'}
        <span>${esc(f.name)}</span>
      </button>`).join('')}</div>`,
    (bd) => {
      bd.querySelectorAll('[data-fid]').forEach((b) => {
        b.onclick = async () => {
          const f = FILTERS_300[Number(b.dataset.idx)];
          if (!(await requireAdEveryTime(f.name, f.isFree))) return;
          pushUndo();
          clip.filterId = f.id;
          paintPreviewCanvas();
        };
      });
    }
  );
}

function openFxSheet() {
  const clip = getActiveClip();
  if (!clip) return;
  makeSheet(
    `FX (${FX_500.length})`,
    `<div class="preset-grid">${FX_500.map((f, i) => `
      <button class="preset-item ${clip.fxId === f.id ? 'active' : ''}" data-fx="${f.id}" data-idx="${i}">
        ${f.isFree ? '<span class="free-tag">FREE</span>' : '<span class="lock-tag">AD</span>'}
        <div style="font-size:18px;">${f.icon}</div>
        <span>${esc(f.name)}</span>
      </button>`).join('')}</div>`,
    (bd) => {
      bd.querySelectorAll('[data-fx]').forEach((b) => {
        b.onclick = async () => {
          const f = FX_500[Number(b.dataset.idx)];
          if (!(await requireAdEveryTime(f.name, f.isFree))) return;
          pushUndo();
          clip.fxId = f.id;
          paintPreviewCanvas();
        };
      });
    }
  );
}

function openTransitionsSheet(clipIdx) {
  const clip = state.project.clips[clipIdx];
  if (!clip) return;
  makeSheet(
    `Transitions (${TRANSITIONS_300.length})`,
    `<div class="preset-grid">${TRANSITIONS_300.map((tr, i) => `
      <button class="preset-item ${clip.transitionIn?.id === tr.id ? 'active' : ''}" data-tr="${tr.id}" data-idx="${i}">
        ${tr.isFree ? '<span class="free-tag">FREE</span>' : '<span class="lock-tag">AD</span>'}
        <div style="font-size:18px;">${tr.icon}</div>
        <span>${esc(tr.name)}</span>
      </button>`).join('')}</div>`,
    (bd) => {
      bd.querySelectorAll('[data-tr]').forEach((b) => {
        b.onclick = async () => {
          const tr = TRANSITIONS_300[Number(b.dataset.idx)];
          if (!(await requireAdEveryTime(tr.name, tr.isFree))) return;
          pushUndo();
          clip.transitionIn = { id: tr.id, duration: tr.defaultDur || 0.6 };
          paintPreviewCanvas();
        };
      });
    }
  );
}

function openTextEditorSheet(existing) {
  const tot = Math.max(2, getTotalDurationEngine(state.project));
  let item = existing;
  if (!item) {
    pushUndo();
    item = {
      id: uid('txt'), text: 'Your Text', start: state.playhead,
      end: Math.min(tot, state.playhead + 3), x: 0.5, y: 0.5,
      font: FONTS[0].id, fontSize: 48, bold: true, color: '#FFD600',
      strokeColor: '#000', strokeWidth: 3, shadow: true, bg: 'transparent',
      align: 'center', opacity: 1, scale: 1, rotate: 0, anim: 'none',
    };
    state.project.texts.push(item);
  }
  const langs = ['All', 'Telugu', 'Hindi', 'Tamil', 'Kannada', 'Malayalam', 'Bengali', 'Gujarati', 'Punjabi', 'Odia', 'Urdu', 'English'];
  let activeLang = 'All';
  const drawFonts = (bd) => {
    const list = activeLang === 'All' ? FONTS : FONTS.filter((f) => f.lang === activeLang);
    const grid = bd.querySelector('#fontGrid');
    grid.innerHTML = list.map((f) => {
      const free = isFontFreeForLang(f);
      return `<button class="preset-item ${item.font === f.id ? 'active' : ''}" data-font="${esc(f.id)}">
        ${free ? '<span class="free-tag">FREE</span>' : '<span class="lock-tag">AD</span>'}
        <span>${esc(f.sample)}</span>
        <span style="font-size:9px;">${esc(f.lang)}</span>
      </button>`;
    }).join('');
    grid.querySelectorAll('[data-font]').forEach((b) => {
      b.onclick = async () => {
        const f = FONTS.find((x) => x.id === b.dataset.font);
        if (!f || !(await requireAdEveryTime(f.name, isFontFreeForLang(f)))) return;
        item.font = f.id;
        paintPreviewCanvas();
      };
    });
  };
  makeSheet(
    'Text & Fonts (3 Free / Lang)',
    `<textarea class="text-input" id="txInp" rows="2">${esc(item.text)}</textarea>
     <div class="chip-row" style="margin:8px 0;">${langs.map((l) => `<button class="ratio-chip" data-flang="${l}">${l}</button>`).join('')}</div>
     <div class="preset-grid cols-2" id="fontGrid" style="max-height:220px;overflow-y:auto;"></div>`,
    (bd) => {
      drawFonts(bd);
      bd.querySelector('#txInp').oninput = (e) => { item.text = e.target.value; paintPreviewCanvas(); };
      bd.querySelectorAll('[data-flang]').forEach((b) => {
        b.onclick = () => { activeLang = b.dataset.flang; drawFonts(bd); };
      });
    }
  );
}

function openVoiceoverSheet() {
  const rec = createVoiceRecorder();
  let recording = false;
  makeSheet('Voiceover Recorder', `
    <div style="text-align:center;padding:12px 0;">
      <div id="voStatus" style="font-size:14px;font-weight:700;margin-bottom:14px;color:#FFD600;">Ready</div>
      <button class="btn-yellow" id="voBtn">🎙 Start Recording (AD)</button>
    </div>`, (bd, close) => {
    const btn = bd.querySelector('#voBtn');
    const st = bd.querySelector('#voStatus');
    btn.onclick = async () => {
      if (!recording) {
        if (!(await requireAdEveryTime('Voiceover Recording', false))) return;
        suppressAppOpenOnce();
        await rec.start();
        recording = true;
        btn.textContent = '⏹ Stop & Save';
        st.textContent = '● Recording...';
      } else {
        const res = await rec.stop();
        recording = false;
        pushUndo();
        const id = uid('vo');
        saveMediaBlob(id, res.blob, { type: 'audio', name: 'Voiceover' });
        state.project.audioTracks.push({
          id, kind: 'voice', name: 'Voiceover',
          start: state.playhead, end: state.playhead + res.duration,
          volume: 1.0, blob: res.blob, url: res.url, muted: false,
        });
        toast('Voiceover saved');
        close();
      }
    };
  });
}

function paintPreviewCanvas() {
  const c = document.getElementById('previewCanvas');
  if (!c || !state.project) return;
  const { w, h } = getOutputDims(state.project, 480);
  c.width = w;
  c.height = h;
  renderFrame(c.getContext('2d'), state.project, state.playhead, w, h, { showWatermark: true });
}

function renderEditor() {
  const proj = state.project;
  appEl.innerHTML = `<div class="screen">
    <div class="topbar">
      <button class="icon-btn" id="edBack">${ICO.back}</button>
      <div style="font-weight:800;">${esc(proj.title)}</div>
      <button class="export-top-btn" id="edExport">${ICO.export}</button>
    </div>
    <div class="preview-area"><canvas id="previewCanvas"></canvas></div>
    <div class="toolbar-dock">
      <button class="tb-btn" id="tTpl">${ICO.spark}<span>200 Tpl</span></button>
      <button class="tb-btn" id="tFil">${ICO.filter}<span>300 Fil</span></button>
      <button class="tb-btn" id="tFx">${ICO.fx}<span>500 FX</span></button>
      <button class="tb-btn" id="tTr">${ICO.trim}<span>300 Tr</span></button>
      <button class="tb-btn" id="tTxt">${ICO.text}<span>Fonts</span></button>
      <button class="tb-btn" id="tVo">${ICO.mic}<span>Voice</span></button>
      <button class="tb-btn" id="tSet">${ICO.more}<span>Settings</span></button>
    </div>
  </div>`;
  document.getElementById('edBack').onclick = () => { state.screen = 'dashboard'; renderDashboard(); };
  document.getElementById('edExport').onclick = () => toast('Export ready in full v3.2 build');
  document.getElementById('tTpl').onclick = openTemplates200Sheet;
  document.getElementById('tFil').onclick = openFiltersSheet;
  document.getElementById('tFx').onclick = openFxSheet;
  document.getElementById('tTr').onclick = () => openTransitionsSheet(Math.max(0, state.selectedClipIdx));
  document.getElementById('tTxt').onclick = () => openTextEditorSheet(null);
  document.getElementById('tVo').onclick = openVoiceoverSheet;
  document.getElementById('tSet').onclick = openSettingsSheet;
  paintPreviewCanvas();
}

async function renderDashboard() {
  state.isOnline = await checkOnline();
  state.drafts = await listDrafts();
  appEl.innerHTML = `<div class="screen">
    <div class="topbar">
      <div class="brand"><div class="brand-badge">▶</div>Mobile Cut <span class="pro">PRO</span></div>
      <button class="icon-btn" id="dashMenu">${ICO.more}</button>
    </div>
    <div class="dash-body">
      <button class="new-video-card" id="btnStartDemo">
        <div class="nv-title">Open Editor (v3.2)</div>
        <div class="nv-sub">500 FX • 300 Tr • 300 Fil • 200 Tpl</div>
      </button>
    </div>
  </div>`;
  document.getElementById('dashMenu').onclick = openSettingsSheet;
  document.getElementById('btnStartDemo').onclick = () => {
    const c = ensureStockCanvas(STOCK_BACKGROUNDS[0]);
    registerMediaElement({
      id: 'stk_0', type: 'stock', el: c, width: 720, height: 1280,
      duration: 5, thumb: c.toDataURL('image/jpeg', 0.7), stock: STOCK_BACKGROUNDS[0],
    });
    state.project = {
      id: uid('proj'), title: 'Mobile Cut Pro', aspectRatio: ASPECT_RATIOS[1].id,
      clips: [defaultClip({ id: 'stk_0', type: 'stock', name: 'Stock', duration: 5, thumb: '' })],
      texts: [], overlays: [], audioTracks: [],
      mixer: { original: 1, music: 0.85, voice: 1, sfx: 0.9 },
    };
    state.screen = 'editor';
    renderEditor();
  };
  if (state.isOnline) showBanner('bottom', 0, 12);
}

async function boot() {
  await resumeAudioCtx();
  await initAds();
  await preloadAllAds();
  setOverlaysSuppressed(false);
  suppressAppOpenOnce();
  await renderDashboard();
}
boot();
