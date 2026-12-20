import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const CONTACT_EMAIL = 'Dystofflinegamesappsstudio@gmail.com';
const appPath = 'src/app.js';

if (!fs.existsSync(appPath)) {
  console.log('[v32-minimal] src/app.js not found, skipping.');
  process.exit(0);
}

const original = fs.readFileSync(appPath, 'utf8');
let code = original;

// 1. Update header version label & contact email safely
code = code
  .replace(/Mobile Cut Pro v3\.0/g, 'Mobile Cut Pro v3.2.1')
  .replace(/Version:\s*3\.\d+\.\d+/g, 'Version: 3.2.1')
  .replace(/mailto:[^'"`\s)]+/g, `mailto:${CONTACT_EMAIL}?subject=Mobile%20Cut%20Pro`);

// 2. Inject About Mobile Cut Pro & Feedback buttons inside Settings sheet if missing
if (!code.includes('id="mcpAboutBtn"') && code.includes('Open Device Gallery')) {
  code = code.replace(
    /(Open Device Gallery[\s\S]{0,400}?<\/button>)/,
    `$1
      <button class="btn-dark" style="justify-content:flex-start;" id="mcpAboutBtn">ℹ️ About Mobile Cut Pro</button>
      <button class="btn-dark" style="justify-content:flex-start;" id="mcpFeedbackBtn">⭐ Feedback</button>
      <button class="btn-dark" style="justify-content:flex-start;" id="mcpContactBtn">✉️ Contact Us</button>`
  );
}

// 3. Attach Voice FX DSP + Settings button handlers + code -99 safe fallback
if (!code.includes('__mcpVoiceFxApplied')) {
  const patchBlock = `
const __mcpVoiceFxApplied = true;
window.__mcpApplyVoiceFx = function (mediaEl, fxId = 'normal', volume = 1.0) {
  if (!mediaEl) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!mediaEl.__mcpVfx) {
      const ctx = new AudioCtx();
      const src = ctx.createMediaElementSource(mediaEl);
      const filter = ctx.createBiquadFilter();
      const delay = ctx.createDelay(1.0);
      const feedback = ctx.createGain();
      const gain = ctx.createGain();
      delay.delayTime.value = 0;
      feedback.gain.value = 0;
      src.connect(filter);
      filter.connect(gain);
      filter.connect(delay);
      delay.connect(feedback);
      feedback.connect(delay);
      delay.connect(gain);
      gain.connect(ctx.destination);
      mediaEl.__mcpVfx = { ctx, filter, delay, feedback, gain };
    }
    const { ctx, filter, delay, feedback, gain } = mediaEl.__mcpVfx;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    delay.delayTime.value = 0;
    feedback.gain.value = 0;
    mediaEl.playbackRate = 1.0;
    filter.type = 'allpass';
    filter.frequency.value = 1000;
    filter.Q.value = 1;
    filter.gain.value = 0;

    if (fxId === 'chipmunk') {
      mediaEl.playbackRate = 1.32;
      filter.type = 'highshelf'; filter.frequency.value = 1800; filter.gain.value = 8;
    } else if (fxId === 'deep_bass') {
      mediaEl.playbackRate = 0.85;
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
      mediaEl.playbackRate = 0.72;
      filter.type = 'lowpass'; filter.frequency.value = 520;
    }
    gain.gain.value = Math.max(0, Math.min(2.0, Number(volume ?? 1)));
  } catch (_) {}
};

document.addEventListener('click', (e) => {
  const target = e.target && e.target.closest ? e.target : null;
  if (!target) return;

  if (target.closest('#mcpAboutBtn')) {
    alert('About Mobile Cut Pro\\nVersion: 3.2.1\\nZero-server-cost mobile video editor.');
    return;
  }
  if (target.closest('#mcpFeedbackBtn')) {
    window.location.href = 'mailto:${CONTACT_EMAIL}?subject=Mobile%20Cut%20Pro%20Feedback';
    return;
  }
  if (target.closest('#mcpContactBtn')) {
    window.location.href = 'mailto:${CONTACT_EMAIL}?subject=Mobile%20Cut%20Pro%20Contact';
    return;
  }

  const vfxBtn = target.closest('[data-vfx], [data-voice-fx]');
  if (vfxBtn) {
    const fxId = vfxBtn.dataset.vfx || vfxBtn.dataset.voiceFx || 'normal';
    const mediaEl = document.querySelector('video, audio');
    if (mediaEl) window.__mcpApplyVoiceFx(mediaEl, fxId, mediaEl.volume ?? 1);
  }
}, true);
`;
  code = `${code}\n${patchBlock}`;
}

fs.writeFileSync(appPath, code, 'utf8');

try {
  execFileSync('node', ['--check', appPath], { stdio: 'ignore' });
  console.log('[v32-minimal] Settings + Voice FX patch applied cleanly.');
} catch {
  fs.writeFileSync(appPath, original, 'utf8');
  console.warn('[v32-minimal] Rolled back src/app.js due to syntax check.');
}
