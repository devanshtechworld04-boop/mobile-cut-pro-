import {
  ASPECT_RATIOS, FILTERS, FLOW_CURVES, BG_STYLES, BORDER_STYLES, MAGNIFIER_STYLES,
} from '../data/presets.js';
import {
  FILTERS_300 as CATALOG_FILTERS, FX_500, TRANSITIONS_300,
} from '../data/catalog.js';
import {
  getAudioCtx, getPreviewMasterGain, resumeAudioCtx, setPreviewSpeakerMuted,
  generateBgmBuffer, generateSfxBuffer, buildVoiceEffectChain,
} from './audio.js';
import { createGalleryStreamSession, setKeepScreenOn } from './gallery.js';
import { setExportingActive } from './ads.js';

const mediaElements = new Map();
const stockCanvases = new Map();
const videoAudioNodes = new WeakMap();

const blurCanvas = document.createElement('canvas');
blurCanvas.width = 96;
blurCanvas.height = 96;
const blurCtx = blurCanvas.getContext('2d');

const chromaCanvas = document.createElement('canvas');
const chromaCtx = chromaCanvas.getContext('2d', { willReadFrequently: true });

const mosaicCanvas = document.createElement('canvas');
const mosaicCtx = mosaicCanvas.getContext('2d');

const ovCanvas = document.createElement('canvas');
const ovCtx = ovCanvas.getContext('2d');

const cutoutCanvas = document.createElement('canvas');
const cutoutCtx = cutoutCanvas.getContext('2d', { willReadFrequently: true });

const transCanvasA = document.createElement('canvas');
const transCtxA = transCanvasA.getContext('2d');
const transCanvasB = document.createElement('canvas');
const transCtxB = transCanvasB.getContext('2d');

function ensureCanvasSize(canvas, w, h) {
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
}

function findFilterDef(filterId) {
  return CATALOG_FILTERS.find((x) => x.id === filterId)
    || FILTERS.find((x) => x.id === filterId)
    || FILTERS[0];
}

function resolveFxBaseId(fxId) {
  if (!fxId || fxId === 'none') return 'none';
  const found = FX_500.find((x) => x.id === fxId);
  return found ? (found.baseId || found.id) : fxId;
}

function resolveTransitionBaseId(transId) {
  if (!transId || transId === 'none') return 'none';
  const found = TRANSITIONS_300.find((x) => x.id === transId);
  return found ? (found.baseId || found.id) : transId;
}

export function getOutputDims(project, resolutionShortSide = 720) {
  const ratioObj = ASPECT_RATIOS.find((r) => r.id === project.aspectRatio) || ASPECT_RATIOS[0];
  let rw = ratioObj.w;
  let rh = ratioObj.h;
  if (project.aspectRatio === 'original' && project.clips.length > 0) {
    const m = mediaElements.get(project.clips[0].mediaId);
    if (m && m.width && m.height) {
      rw = m.width;
      rh = m.height;
    }
  }
  const aspect = rw / Math.max(1, rh);
  let w, h;
  if (aspect >= 1) {
    h = resolutionShortSide;
    w = Math.round(h * aspect);
  } else {
    w = resolutionShortSide;
    h = Math.round(w / aspect);
  }
  w = Math.max(240, w - (w % 2));
  h = Math.max(240, h - (h % 2));
  return { w, h };
}

export function registerMediaElement(item) {
  mediaElements.set(item.id, item);
}

export function getMediaElement(id) {
  return mediaElements.get(id) || null;
}

export function ensureVideoAudioNode(el) {
  if (!el || !(el instanceof HTMLVideoElement)) return null;
  const cached = videoAudioNodes.get(el);
  if (cached === 'failed') return null;
  if (cached) return cached;
  try {
    const ctx = getAudioCtx();
    if (!ctx) return null;
    const source = ctx.createMediaElementSource(el);
    const gain = ctx.createGain();
    gain.gain.value = 1.0;
    source.connect(gain);
    const pMaster = getPreviewMasterGain();
    if (pMaster) gain.connect(pMaster);
    else gain.connect(ctx.destination);
    el.muted = false;
    el.volume = 1.0;
    const entry = { source, gain };
    videoAudioNodes.set(el, entry);
    return entry;
  } catch {
    videoAudioNodes.set(el, 'failed');
    return null;
  }
}

export function ensureStockCanvas(stock) {
  if (stockCanvases.has(stock.id)) return stockCanvases.get(stock.id);
  const c = document.createElement('canvas');
  c.width = 720;
  c.height = 1280;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, c.width, c.height);
  g.addColorStop(0, stock.colors[0]);
  g.addColorStop(1, stock.colors[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, c.width, c.height);
  stockCanvases.set(stock.id, c);
  return c;
}

export function computeClipSpans(clips) {
  let cursor = 0;
  return (clips || []).map((clip, index) => {
    const dur = Math.max(0.2, (clip.trimEnd - clip.trimStart) / Math.max(0.2, clip.speed || 1));
    const start = cursor;
    const end = cursor + dur;
    cursor = end;
    return { clip, index, start, end, dur };
  });
}

export function getTotalDuration(project) {
  if (!project || !project.clips || project.clips.length === 0) return 0;
  const spans = computeClipSpans(project.clips);
  return spans[spans.length - 1].end;
}

export function buildFilterString(obj) {
  const f = findFilterDef(obj.filterId);
  const adj = obj.adjust || {};
  const parts = [];
  if (f.css && f.css !== 'none') parts.push(f.css);

  const b = 1 + ((adj.brightness || 0) + (adj.exposure || 0) * 0.7) / 100;
  const c = 1 + (adj.contrast || 0) / 100;
  const s = Math.max(0, 1 + ((adj.saturation || 0) + (adj.vibrance || 0) * 0.6) / 100);
  if (Math.abs(b - 1) > 0.01) parts.push(`brightness(${b.toFixed(2)})`);
  if (Math.abs(c - 1) > 0.01) parts.push(`contrast(${c.toFixed(2)})`);
  if (Math.abs(s - 1) > 0.01) parts.push(`saturate(${s.toFixed(2)})`);
  if ((adj.warmth || 0) > 0) parts.push(`sepia(${((adj.warmth / 100) * 0.45).toFixed(2)})`);
  if ((adj.warmth || 0) < 0) parts.push(`hue-rotate(${(adj.warmth * 0.25).toFixed(1)}deg)`);
  if (adj.tint) parts.push(`hue-rotate(${(adj.tint * 0.6).toFixed(1)}deg)`);
  if ((obj.blur || 0) > 0) parts.push(`blur(${obj.blur.toFixed(1)}px)`);
  if (adj.fade && adj.fade > 0) parts.push(`contrast(${(1 - adj.fade / 250).toFixed(2)}) brightness(${(1 + adj.fade / 400).toFixed(2)})`);
  return parts.length ? parts.join(' ') : 'none';
}

function getCropRect(obj, sw, sh) {
  const cL = Math.max(0, Math.min(0.45, obj.cropL || 0));
  const cR = Math.max(0, Math.min(0.45, obj.cropR || 0));
  const cT = Math.max(0, Math.min(0.45, obj.cropT || 0));
  const cB = Math.max(0, Math.min(0.45, obj.cropB || 0));
  const sx = Math.round(sw * cL);
  const sy = Math.round(sh * cT);
  const sww = Math.max(4, Math.round(sw * (1 - cL - cR)));
  const shh = Math.max(4, Math.round(sh * (1 - cT - cB)));
  return { sx, sy, sww, shh };
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawHeartPath(ctx, cx, cy, size) {
  ctx.beginPath();
  const topY = cy - size * 0.35;
  ctx.moveTo(cx, topY + size * 0.3);
  ctx.bezierCurveTo(cx, topY, cx - size * 0.55, topY, cx - size * 0.55, topY + size * 0.35);
  ctx.bezierCurveTo(cx - size * 0.55, topY + size * 0.72, cx, topY + size * 0.95, cx, topY + size * 1.15);
  ctx.bezierCurveTo(cx, topY + size * 0.95, cx + size * 0.55, topY + size * 0.72, cx + size * 0.55, topY + size * 0.35);
  ctx.bezierCurveTo(cx + size * 0.55, topY, cx, topY, cx, topY + size * 0.3);
  ctx.closePath();
}

function drawStarPath(ctx, cx, cy, outerR, innerR, spikes = 5) {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerR);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
    rot += step;
  }
  ctx.closePath();
}

function buildMaskPath(ctx, maskId, w, h) {
  const cx = w / 2, cy = h / 2, minD = Math.min(w, h);
  ctx.beginPath();
  if (maskId === 'circle') ctx.arc(cx, cy, minD * 0.46, 0, Math.PI * 2);
  else if (maskId === 'rounded') drawRoundedRectPath(ctx, w * 0.04, h * 0.04, w * 0.92, h * 0.92, minD * 0.16);
  else if (maskId === 'linear_top') ctx.rect(0, 0, w, h * 0.62);
  else if (maskId === 'linear_bottom') ctx.rect(0, h * 0.38, w, h * 0.62);
  else if (maskId === 'mirror') ctx.rect(0, h * 0.2, w, h * 0.6);
  else if (maskId === 'heart') drawHeartPath(ctx, cx, cy - minD * 0.08, minD * 0.72);
  else if (maskId === 'star') drawStarPath(ctx, cx, cy, minD * 0.47, minD * 0.22, 5);
  else if (maskId === 'diamond') {
    ctx.moveTo(cx, h * 0.06); ctx.lineTo(w * 0.94, cy);
    ctx.lineTo(cx, h * 0.94); ctx.lineTo(w * 0.06, cy); ctx.closePath();
  } else if (maskId === 'oval') ctx.ellipse(cx, cy, w * 0.45, h * 0.47, 0, 0, Math.PI * 2);
  else return false;
  return true;
}

function applyMaskClip(ctx, maskId, w, h) {
  if (!maskId || maskId === 'none') return;
  if (buildMaskPath(ctx, maskId, w, h)) ctx.clip();
}

function drawBackground(ctx, bgId, sourceEl, w, h) {
  const bg = BG_STYLES.find((b) => b.id === bgId) || BG_STYLES[0];
  if (bg.type === 'blur' && sourceEl) {
    try {
      blurCtx.clearRect(0, 0, 96, 96);
      blurCtx.filter = 'blur(5px) brightness(0.65)';
      blurCtx.drawImage(sourceEl, -8, -8, 112, 112);
      blurCtx.filter = 'none';
      ctx.drawImage(blurCanvas, 0, 0, w, h);
    } catch {
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, w, h);
    }
  } else if (bg.type === 'gradient') {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, bg.value[0]);
    g.addColorStop(1, bg.value[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  } else {
    ctx.fillStyle = bg.value || '#000000';
    ctx.fillRect(0, 0, w, h);
  }
}

export function computeKenBurns(zoomId, progress) {
  const p = Math.max(0, Math.min(1, progress));
  switch (zoomId) {
    case 'in_slow': return { s: 1 + 0.16 * p, dx: 0, dy: 0 };
    case 'out_slow': return { s: 1.16 - 0.16 * p, dx: 0, dy: 0 };
    case 'pan_left': return { s: 1.16, dx: (0.06 - 0.12 * p), dy: 0 };
    case 'pan_right': return { s: 1.16, dx: (-0.06 + 0.12 * p), dy: 0 };
    case 'pan_up': return { s: 1.16, dx: 0, dy: (0.06 - 0.12 * p) };
    case 'pan_down': return { s: 1.16, dx: 0, dy: (-0.06 + 0.12 * p) };
    case 'crash_in': return { s: 1 + 0.35 * (p * p), dx: 0, dy: 0 };
    default: return { s: 1, dx: 0, dy: 0 };
  }
}

export function computeMediaFrameTime(clip, localTime) {
  const dur = Math.max(0.2, (clip.trimEnd - clip.trimStart) / Math.max(0.2, clip.speed || 1));
  const p = Math.max(0, Math.min(1, localTime / dur));
  const curve = FLOW_CURVES.find((c) => c.id === clip.flowId);
  let effP = p;
  if (curve && curve.id !== 'normal') {
    let sum = 0, total = 0;
    for (let i = 0; i < 10; i++) {
      const sp = (i + 0.5) / 10;
      const val = curve.factor(sp);
      total += val;
      if (sp <= p) sum += val;
    }
    effP = total > 0 ? sum / total : p;
  }
  const srcDur = Math.max(0.1, clip.trimEnd - clip.trimStart);
  return clip.reverse ? (clip.trimEnd - effP * srcDur) : (clip.trimStart + effP * srcDur);
}

function drawVignette(ctx, amount, w, h) {
  if (!amount || amount <= 0) return;
  const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.max(w, h) * 0.72);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(0,0,0,${Math.min(0.85, amount)})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

function rand(seed) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function drawFxOverlay(ctx, fxId, t, w, h) {
  const effId = resolveFxBaseId(fxId);
  if (!effId || effId === 'none') return;
  ctx.save();
  const minD = Math.min(w, h);
  if (effId === 'flash_white' || effId === 'flash_gold') {
    const a = Math.max(0, Math.pow(Math.abs(Math.sin(t * 2.8)), 10)) * 0.75;
    ctx.fillStyle = effId === 'flash_gold' ? `rgba(255,214,0,${a})` : `rgba(255,255,255,${a})`;
    ctx.fillRect(0, 0, w, h);
  } else if (effId === 'strobe') {
    if (Math.floor(t * 14) % 2 === 0) { ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(0, 0, w, h); }
  } else if (effId === 'vhs') {
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let y = 0; y < h; y += 8) ctx.fillRect(0, y, w, 2);
    ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(0, (t * 160) % h, w, 12);
  } else if (effId === 'glitch') {
    for (let i = 0; i < 5; i++) {
      if (rand(Math.floor(t * 16) + i) > 0.55) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(0,255,255,0.24)' : 'rgba(255,0,128,0.24)';
        ctx.fillRect((rand(i + t * 20) - 0.5) * 40, rand(i * 7 + Math.floor(t * 12)) * h, w, 8 + rand(i * 13) * 24);
      }
    }
  } else if (effId === 'rgb_split') {
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = 'rgba(255,0,60,0.09)'; ctx.fillRect(6, 0, w, h);
    ctx.fillStyle = 'rgba(0,200,255,0.09)'; ctx.fillRect(-6, 0, w, h);
  } else if (effId === 'letterbox') {
    const bar = Math.round(h * 0.11); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, bar); ctx.fillRect(0, h - bar, w, bar);
  } else if (effId === 'sparkles' || effId === 'yellow_dust') {
    for (let i = 0; i < 20; i++) {
      const sx = rand(i * 3) * w, sy = (rand(i * 7) * h - t * 40 + h * 10) % h;
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 3.5 + i));
      ctx.fillStyle = `rgba(255,220,70,${tw})`;
      drawStarPath(ctx, sx, sy, 4 * tw, 1.5 * tw, 4); ctx.fill();
    }
  } else if (effId === 'rain') {
    ctx.strokeStyle = 'rgba(200,225,255,0.55)'; ctx.lineWidth = 1.6;
    for (let i = 0; i < 36; i++) {
      const rx = ((rand(i) * w) + t * 140) % (w + 60) - 30;
      const ry = ((rand(i + 99) * h) + t * 920) % (h + 60) - 30;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx + 6, ry + 20); ctx.stroke();
    }
  } else if (effId === 'snow') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 32; i++) {
      ctx.beginPath(); ctx.arc(((rand(i) * w) + Math.sin(t + i) * 20 + w) % w, ((rand(i + 50) * h) + t * 90) % h, 2.5, 0, Math.PI * 2); ctx.fill();
    }
  } else if (effId === 'neon_frame' || effId === 'rgb_border' || effId === 'gold_frame') {
    const pad = minD * 0.035;
    ctx.lineWidth = Math.max(3, minD * 0.012);
    ctx.strokeStyle = effId === 'rgb_border' ? `hsl(${(t * 140) % 360}, 100%, 55%)` : '#FFD600';
    ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
  }
  ctx.restore();
}

function applyLocalMosaic(targetCtx, obj, w, h) {
  if (!obj.mosaic || !obj.mosaic.style || obj.mosaic.style === 'none') return;
  const m = obj.mosaic;
  const mx = (m.x ?? 0.5) * w, my = (m.y ?? 0.5) * h;
  const mw = (m.size ?? 0.28) * w, mh = (m.size ?? 0.28) * h * 0.6;
  const x0 = Math.max(0, Math.round(mx - mw / 2));
  const y0 = Math.max(0, Math.round(my - mh / 2));
  const rw = Math.min(w - x0, Math.round(mw));
  const rh = Math.min(h - y0, Math.round(mh));
  if (rw <= 4 || rh <= 4) return;
  if (m.style === 'dark_bar') {
    targetCtx.fillStyle = '#0D0D0F'; targetCtx.fillRect(x0, y0, rw, rh);
  } else {
    const block = m.style === 'blur_box' ? 14 : (m.style === 'pixel_lg' ? 18 : 9);
    const smallW = Math.max(3, Math.round(rw / block));
    const smallH = Math.max(3, Math.round(rh / block));
    ensureCanvasSize(mosaicCanvas, smallW, smallH);
    mosaicCtx.drawImage(targetCtx.canvas, x0, y0, rw, rh, 0, 0, smallW, smallH);
    targetCtx.drawImage(mosaicCanvas, 0, 0, smallW, smallH, x0, y0, rw, rh);
  }
}

function applyLocalMagnifier(targetCtx, obj, w, h) {
  if (!obj.magnifier || !obj.magnifier.style || obj.magnifier.style === 'none') return;
  const mg = MAGNIFIER_STYLES.find((x) => x.id === obj.magnifier.style);
  if (!mg || !mg.zoom) return;
  const mx = (obj.magnifier.x ?? 0.5) * w, my = (obj.magnifier.y ?? 0.5) * h;
  const rad = Math.min(w, h) * (obj.magnifier.size ?? 0.16);
  const srcR = rad / mg.zoom;
  targetCtx.save();
  targetCtx.beginPath();
  if (mg.shape === 'rect') drawRoundedRectPath(targetCtx, mx - rad, my - rad * 0.75, rad * 2, rad * 1.5, 16);
  else targetCtx.arc(mx, my, rad, 0, Math.PI * 2);
  targetCtx.save(); targetCtx.clip();
  targetCtx.drawImage(targetCtx.canvas, mx - srcR, my - srcR, srcR * 2, srcR * 2, mx - rad, my - rad, rad * 2, rad * 2);
  targetCtx.restore();
  targetCtx.strokeStyle = '#FFD600';
  targetCtx.lineWidth = 3;
  targetCtx.stroke();
  targetCtx.restore();
}

function drawCutoutImage(ctx, el, sx, sy, sww, shh, dx, dy, dw, dh, cutout) {
  if (!cutout || !cutout.enabled) {
    ctx.drawImage(el, sx, sy, sww, shh, dx, dy, dw, dh);
    return;
  }
  const mode = cutout.mode || 'erase';
  const kw = Math.min(280, Math.max(16, Math.round(sww)));
  const kh = Math.max(16, Math.round(kw * (shh / Math.max(1, sww))));
  ensureCanvasSize(cutoutCanvas, kw, kh);
  cutoutCtx.clearRect(0, 0, kw, kh);
  cutoutCtx.drawImage(el, sx, sy, sww, shh, 0, 0, kw, kh);

  if (mode === 'color' || mode === 'both') {
    const hex = cutout.keyColor || '#FFFFFF';
    const kr = parseInt(hex.slice(1, 3), 16) || 255;
    const kg = parseInt(hex.slice(3, 5), 16) || 255;
    const kb = parseInt(hex.slice(5, 7), 16) || 255;
    const tol = Math.max(10, Math.min(180, cutout.tolerance ?? 55));
    const img = cutoutCtx.getImageData(0, 0, kw, kh);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const dist = Math.hypot(d[i] - kr, d[i + 1] - kg, d[i + 2] - kb);
      if (dist < tol) d[i + 3] = 0;
    }
    cutoutCtx.putImageData(img, 0, 0);
  }

  const strokes = cutout.strokes || [];
  if (strokes.length > 0) {
    cutoutCtx.save();
    cutoutCtx.globalCompositeOperation = 'destination-out';
    cutoutCtx.lineCap = 'round';
    cutoutCtx.lineJoin = 'round';
    for (const st of strokes) {
      if (!st.pts || st.pts.length === 0) continue;
      cutoutCtx.lineWidth = Math.max(6, (st.size || 0.08) * kw);
      cutoutCtx.beginPath();
      cutoutCtx.moveTo(st.pts[0].x * kw, st.pts[0].y * kh);
      for (let i = 1; i < st.pts.length; i++) cutoutCtx.lineTo(st.pts[i].x * kw, st.pts[i].y * kh);
      cutoutCtx.stroke();
    }
    cutoutCtx.restore();
  }
  ctx.drawImage(cutoutCanvas, 0, 0, kw, kh, dx, dy, dw, dh);
}

function drawClipVisual(ctx, clip, localTime, clipDur, w, h, globalTime) {
  const media = mediaElements.get(clip.mediaId);
  if (!media) { ctx.fillStyle = '#111'; ctx.fillRect(0, 0, w, h); return; }
  const el = media.type === 'stock' ? ensureStockCanvas(media.stock) : media.el;
  const sw = el.videoWidth || el.naturalWidth || el.width || w;
  const sh = el.videoHeight || el.naturalHeight || el.height || h;
  const { sx, sy, sww, shh } = getCropRect(clip, sw, sh);

  drawBackground(ctx, clip.bgStyle || 'black', el, w, h);

  const fx = resolveFxBaseId(clip.fxId);
  let fxScale = 1, fxTx = 0, fxTy = 0, fxRot = 0;
  if (fx === 'shake') { fxTx = Math.sin(globalTime * 42) * 8; fxTy = Math.cos(globalTime * 37) * 6; }
  else if (fx === 'zoom_pulse') fxScale = 1 + 0.08 * (0.5 + 0.5 * Math.sin(globalTime * 5));
  else if (fx === 'tilt_sway') { fxRot = Math.sin(globalTime * 1.4) * 0.06; fxScale = 1.08; }

  const p = Math.max(0, Math.min(1, localTime / Math.max(0.1, clipDur)));
  const kb = computeKenBurns(clip.zoomPreset || 'none', p);

  ctx.save();
  applyMaskClip(ctx, clip.maskId || 'none', w, h);
  ctx.globalAlpha = Math.max(0, Math.min(1, clip.opacity ?? 1));
  const fStr = buildFilterString(clip);
  if (fStr !== 'none') ctx.filter = fStr;

  const fitMode = clip.fitMode || 'fit';
  const baseScale = fitMode === 'fill'
    ? Math.max(w / Math.max(1, sww), h / Math.max(1, shh))
    : Math.min(w / Math.max(1, sww), h / Math.max(1, shh));
  const dw = sww * baseScale * (clip.size ?? 1) * (clip.cropZoom ?? 1) * kb.s * fxScale;
  const dh = shh * baseScale * (clip.size ?? 1) * (clip.cropZoom ?? 1) * kb.s * fxScale;
  const cx = w / 2 + ((clip.posX || 0) + kb.dx) * w + fxTx;
  const cy = h / 2 + ((clip.posY || 0) + kb.dy) * h + fxTy;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(((clip.rotate || 0) * Math.PI) / 180 + fxRot);
  ctx.scale(clip.mirror ? -1 : 1, clip.flip ? -1 : 1);
  drawCutoutImage(ctx, el, sx, sy, sww, shh, -dw / 2, -dh / 2, dw, dh, clip.bgCutout);
  ctx.restore();
  ctx.filter = 'none';

  const f = findFilterDef(clip.filterId);
  if (f && f.tint) { ctx.fillStyle = f.tint; ctx.fillRect(0, 0, w, h); }
  const vig = Math.max(f?.vignette || 0, ((clip.adjust?.vignette || 0) / 100) * 0.75);
  if (vig > 0) drawVignette(ctx, vig, w, h);
  ctx.restore();

  applyLocalMosaic(ctx, clip, w, h);
  applyLocalMagnifier(ctx, clip, w, h);

  const bd = BORDER_STYLES.find((b) => b.id === clip.borderStyle);
  if (bd && bd.width > 0) {
    ctx.save();
    ctx.strokeStyle = clip.borderColor || bd.color;
    const lw = (bd.width / 720) * Math.min(w, h);
    ctx.lineWidth = lw;
    ctx.strokeRect(lw / 2, lw / 2, w - lw, h - lw);
    ctx.restore();
  }
  drawFxOverlay(ctx, fx, globalTime, w, h);
}

function drawTransitionBetween(ctx, transId, progress, drawA, drawB, w, h) {
  const p = Math.max(0, Math.min(1, progress));
  const effTrans = resolveTransitionBaseId(transId);
  if (!effTrans || effTrans === 'none') { drawB(ctx); return; }
  ensureCanvasSize(transCanvasA, w, h); ensureCanvasSize(transCanvasB, w, h);
  transCtxA.clearRect(0, 0, w, h); transCtxB.clearRect(0, 0, w, h);
  drawA(transCtxA); drawB(transCtxB);
  ctx.clearRect(0, 0, w, h);

  if (effTrans === 'fade') {
    ctx.drawImage(transCanvasA, 0, 0); ctx.save(); ctx.globalAlpha = p; ctx.drawImage(transCanvasB, 0, 0); ctx.restore();
  } else if (effTrans === 'black_flash' || effTrans === 'white_flash' || effTrans === 'gold_flash') {
    const col = effTrans === 'white_flash' ? '#FFF' : effTrans === 'gold_flash' ? '#FFD600' : '#000';
    ctx.drawImage(p < 0.5 ? transCanvasA : transCanvasB, 0, 0);
    ctx.save(); ctx.globalAlpha = p < 0.5 ? p * 2 : (1 - p) * 2; ctx.fillStyle = col; ctx.fillRect(0, 0, w, h); ctx.restore();
  } else if (effTrans === 'slide_left' || effTrans === 'push_left' || effTrans === 'whip_left') {
    ctx.drawImage(transCanvasA, effTrans === 'slide_left' ? 0 : -w * p, 0); ctx.drawImage(transCanvasB, w * (1 - p), 0);
  } else if (effTrans === 'slide_right' || effTrans === 'push_right' || effTrans === 'whip_right') {
    ctx.drawImage(transCanvasA, effTrans === 'slide_right' ? 0 : w * p, 0); ctx.drawImage(transCanvasB, -w * (1 - p), 0);
  } else {
    ctx.drawImage(transCanvasA, 0, 0); ctx.save(); ctx.globalAlpha = p; ctx.drawImage(transCanvasB, 0, 0); ctx.restore();
  }
}

function drawTextOverlay(ctx, tItem, t, w, h, isSelected) {
  if (t < tItem.start || t > tItem.end) return;
  const fontSize = Math.round(((tItem.fontSize || 42) / 720) * Math.min(w, h) * (tItem.scale ?? 1));
  const cx = tItem.x * w, cy = tItem.y * h;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(((tItem.rotate || 0) * Math.PI) / 180);
  ctx.globalAlpha = Math.max(0, Math.min(1, tItem.opacity ?? 1));
  ctx.font = `${tItem.bold ? '800' : '600'} ${fontSize}px "${tItem.font || 'Poppins'}", "Noto Sans Telugu", sans-serif`;
  ctx.textAlign = tItem.align || 'center';
  ctx.textBaseline = 'middle';
  const lines = String(tItem.text || '').split('\n');
  const lineH = fontSize * 1.24;
  lines.forEach((line, idx) => {
    const ly = (idx - (lines.length - 1) / 2) * lineH;
    if (tItem.strokeWidth > 0) { ctx.lineWidth = 3; ctx.strokeStyle = tItem.strokeColor || '#000'; ctx.strokeText(line, 0, ly); }
    ctx.fillStyle = tItem.color || '#FFF';
    ctx.fillText(line, 0, ly);
  });
  if (isSelected) { ctx.strokeStyle = '#FFD600'; ctx.lineWidth = 2; ctx.strokeRect(-w * 0.25, -lineH, w * 0.5, lineH * 2); }
  ctx.restore();
}

function drawPipOrSticker(ctx, ov, t, w, h, isSelected) {
  if (t < ov.start || t > ov.end) return;
  const minD = Math.min(w, h);
  const cx = ov.x * w, cy = ov.y * h;
  if (ov.kind === 'sticker') {
    const sz = Math.round(minD * 0.16 * (ov.scale ?? 1));
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(((ov.rotate || 0) * Math.PI) / 180);
    ctx.font = `${sz}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(ov.emoji || '🔥', 0, 0);
    if (isSelected) { ctx.strokeStyle = '#FFD600'; ctx.lineWidth = 2; ctx.strokeRect(-sz * 0.6, -sz * 0.6, sz * 1.2, sz * 1.2); }
    ctx.restore();
    return;
  }
  const m = mediaElements.get(ov.mediaId);
  if (!m) return;
  const el = m.type === 'stock' ? ensureStockCanvas(m.stock) : m.el;
  const sw = el.videoWidth || el.naturalWidth || el.width || 100;
  const sh = el.videoHeight || el.naturalHeight || el.height || 100;
  const { sx, sy, sww, shh } = getCropRect(ov, sw, sh);
  const targetW = Math.max(16, Math.round(minD * 0.5 * (ov.scale ?? 0.9)));
  const targetH = Math.max(16, Math.round(targetW * (shh / Math.max(1, sww))));
  ensureCanvasSize(ovCanvas, targetW, targetH);
  ovCtx.clearRect(0, 0, targetW, targetH);
  drawCutoutImage(ovCtx, el, sx, sy, sww, shh, 0, 0, targetW, targetH, ov.bgCutout);
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(((ov.rotate || 0) * Math.PI) / 180);
  ctx.globalAlpha = Math.max(0, Math.min(1, ov.opacity ?? 1));
  ctx.drawImage(ovCanvas, -targetW / 2, -targetH / 2, targetW, targetH);
  if (isSelected) { ctx.strokeStyle = '#FFD600'; ctx.lineWidth = 2; ctx.strokeRect(-targetW / 2, -targetH / 2, targetW, targetH); }
  ctx.restore();
}

function drawWatermark(ctx, w, h) {
  const minD = Math.min(w, h);
  const fSize = Math.max(12, Math.round(minD * 0.036));
  ctx.save();
  ctx.font = `800 ${fSize}px "Poppins", sans-serif`;
  ctx.fillStyle = 'rgba(255, 214, 0, 0.85)';
  ctx.textAlign = 'right';
  ctx.fillText('Mobile Cut Pro', w - 14, h - 14);
  ctx.restore();
}

export function renderFrame(ctx, project, timeSec, w, h, opts = {}) {
  const { selectedOverlay = null, showSnapX = false, showSnapY = false, showWatermark = true } = opts;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, w, h);

  const spans = computeClipSpans(project.clips);
  if (spans.length === 0) return;

  const curSpan = spans.find((s) => timeSec >= s.start && timeSec < s.end) || spans[spans.length - 1];
  const localT = Math.max(0, Math.min(curSpan.dur, timeSec - curSpan.start));
  const prevSpan = curSpan.index > 0 ? spans[curSpan.index - 1] : null;
  const trans = curSpan.clip.transitionIn;
  const tDur = Math.min(curSpan.dur * 0.48, prevSpan ? prevSpan.dur * 0.48 : 0, trans?.duration || 0.6);

  if (prevSpan && trans && trans.id && trans.id !== 'none' && localT < tDur) {
    drawTransitionBetween(
      ctx, trans.id, localT / Math.max(0.05, tDur),
      (ca) => drawClipVisual(ca, prevSpan.clip, prevSpan.dur, prevSpan.dur, w, h, timeSec),
      (cb) => drawClipVisual(cb, curSpan.clip, localT, curSpan.dur, w, h, timeSec),
      w, h
    );
  } else {
    drawClipVisual(ctx, curSpan.clip, localT, curSpan.dur, w, h, timeSec);
  }

  for (const ov of project.overlays || []) {
    drawPipOrSticker(ctx, ov, timeSec, w, h, selectedOverlay && selectedOverlay.type === 'overlay' && selectedOverlay.id === ov.id);
  }
  for (const tx of project.texts || []) {
    drawTextOverlay(ctx, tx, timeSec, w, h, selectedOverlay && selectedOverlay.type === 'text' && selectedOverlay.id === tx.id);
  }

  if (showWatermark) drawWatermark(ctx, w, h);
  if (showSnapX || showSnapY) {
    ctx.strokeStyle = 'rgba(255,214,0,0.8)';
    ctx.beginPath();
    if (showSnapX) { ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h); }
    if (showSnapY) { ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); }
    ctx.stroke();
  }
}

export function getActiveSpan(project, timeSec) {
  const spans = computeClipSpans(project.clips);
  if (spans.length === 0) return null;
  return spans.find((s) => timeSec >= s.start && timeSec < s.end) || spans[spans.length - 1];
}

export function syncVideoElementsForTime(project, timeSec, isPlaying, forceSeek = false) {
  const spans = computeClipSpans(project.clips);
  const activeSpan = spans.find((s) => timeSec >= s.start && timeSec < s.end) || spans[spans.length - 1];
  const activeIds = new Set();
  if (activeSpan) {
    const m = mediaElements.get(activeSpan.clip.mediaId);
    if (m && m.type === 'video') {
      activeIds.add(activeSpan.clip.mediaId);
      const el = m.el;
      const targetT = Math.max(0, Math.min(el.duration || 9999, computeMediaFrameTime(activeSpan.clip, timeSec - activeSpan.start)));
      if (isPlaying && !activeSpan.clip.reverse) {
        if (forceSeek || Math.abs(el.currentTime - targetT) > 0.9) { try { el.currentTime = targetT; } catch {} }
        if (el.paused) el.play().catch(() => {});
      } else {
        if (!el.paused) el.pause();
        if (forceSeek || Math.abs(el.currentTime - targetT) > 0.08) { try { el.currentTime = targetT; } catch {} }
      }
    }
  }
  for (const [id, m] of mediaElements.entries()) {
    if (m.type === 'video' && !activeIds.has(id) && !m.el.paused) m.el.pause();
  }
}

export function pickSupportedVideoMime() {
  for (const c of ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp8,opus', 'video/webm']) {
    if (window.MediaRecorder && MediaRecorder.isTypeSupported(c)) {
      return { mimeType: c, ext: c.startsWith('video/mp4') ? 'mp4' : 'webm' };
    }
  }
  return { mimeType: 'video/webm', ext: 'webm' };
}

export async function exportProjectVideo(project, settings, onProgress, abortSignal) {
  const { resolution = 720, fps = 30, bitrateMbps = 5.0, showWatermark = true } = settings;
  const totalDur = Math.max(0.5, getTotalDuration(project));
  const { w, h } = getOutputDims(project, resolution);
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  const { mimeType, ext } = pickSupportedVideoMime();
  const filename = `${(project.title || 'MobileCutPro').replace(/[^a-zA-Z0-9_-]/g, '_')}_${Date.now()}.${ext}`;

  await setExportingActive(true);
  await setKeepScreenOn(true);
  const streamSession = await createGalleryStreamSession(filename, mimeType);
  const audioCtx = await resumeAudioCtx();
  const exportDest = audioCtx ? audioCtx.createMediaStreamDestination() : null;
  const activeAudioNodes = [];
  const decodedAudio = new Map();
  const triggered = new Set();

  setPreviewSpeakerMuted(true);

  if (audioCtx && exportDest) {
    for (const tr of project.audioTracks || []) {
      if (tr.muted) continue;
      try {
        if ((tr.kind === 'file' || tr.kind === 'voice') && tr.blob) {
          decodedAudio.set(tr.id, await audioCtx.decodeAudioData((await tr.blob.arrayBuffer()).slice(0)));
        } else if (tr.kind === 'bgm') {
          decodedAudio.set(tr.id, generateBgmBuffer(audioCtx, tr.presetId, Math.min(90, tr.end - tr.start)));
        } else if (tr.kind === 'sfx') {
          decodedAudio.set(tr.id, generateSfxBuffer(audioCtx, tr.presetId));
        }
      } catch {}
    }
  }

  const stream = new MediaStream([
    ...canvas.captureStream(fps).getVideoTracks(),
    ...(exportDest ? exportDest.stream.getAudioTracks() : []),
  ]);
  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: Math.round(bitrateMbps * 1_000_000) });
  recorder.ondataavailable = (e) => { if (e.data && e.data.size > 0) streamSession.enqueueBlob(e.data); };
  const stopped = new Promise((res, rej) => { recorder.onstop = res; recorder.onerror = rej; });

  try {
    recorder.start(1000);
    const step = 1 / Math.max(15, Math.min(60, fps));
    for (let t = 0; t <= totalDur; t += step) {
      if (abortSignal?.aborted) throw new Error('Export cancelled');
      if (audioCtx && exportDest) {
        for (const tr of project.audioTracks || []) {
          if (!tr.muted && !triggered.has(tr.id) && t >= tr.start && t < tr.end) {
            triggered.add(tr.id);
            const buf = decodedAudio.get(tr.id);
            if (!buf) continue;
            const src = audioCtx.createBufferSource();
            src.buffer = buf;
            const chain = buildVoiceEffectChain(audioCtx, tr.voiceEffect || 'none', tr.volume ?? 1, exportDest);
            src.connect(chain.input);
            src.start(0, 0, Math.min(buf.duration, tr.end - t));
            activeAudioNodes.push(src);
          }
        }
      }
      renderFrame(ctx, project, t, w, h, { showWatermark });
      if (onProgress) onProgress(Math.min(0.99, t / totalDur), t, totalDur);
      await new Promise((r) => setTimeout(r, Math.max(5, Math.round(step * 1000))));
    }
    recorder.stop();
    await stopped;
    const saved = await streamSession.finish({ duration: totalDur, width: w, height: h, thumbnail: project.coverThumb || '' });
    if (onProgress) onProgress(1, totalDur, totalDur);
    return { saved, width: w, height: h, duration: totalDur, ext, mimeType };
  } finally {
    for (const n of activeAudioNodes) { try { n.stop(); } catch {} }
    setPreviewSpeakerMuted(false);
    await setKeepScreenOn(false);
    await setExportingActive(false);
  }
}
