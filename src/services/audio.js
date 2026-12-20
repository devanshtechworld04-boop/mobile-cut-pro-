let audioCtx = null;
let masterGain = null;

export function getAudioCtx() {
  if (!audioCtx && typeof window !== 'undefined') {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) {
      audioCtx = new Ctx();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = 1.0;
      masterGain.connect(audioCtx.destination);
    }
  }
  return audioCtx;
}

export function getPreviewMasterGain() {
  getAudioCtx();
  return masterGain;
}

export async function resumeAudioCtx() {
  const ctx = getAudioCtx();
  if (ctx && ctx.state === 'suspended') {
    try { await ctx.resume(); } catch {}
  }
  return ctx;
}

export function setPreviewSpeakerMuted(muted) {
  if (masterGain) masterGain.gain.value = muted ? 0 : 1;
}

export function previewSfx() {}

export function generateBgmBuffer(ctx, _presetId, sec = 5) {
  const len = Math.max(1, Math.floor(ctx.sampleRate * sec));
  return ctx.createBuffer(1, len, ctx.sampleRate);
}

export function generateSfxBuffer(ctx) {
  return ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.3), ctx.sampleRate);
}

export function buildVoiceEffectChain(ctx, _effect, vol = 1, dest) {
  const g = ctx.createGain();
  g.gain.value = vol;
  g.connect(dest);
  return { input: g };
}

export function createVoiceRecorder() {
  let mediaRecorder = null;
  let chunks = [];
  let startMs = 0;

  return {
    async start() {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      chunks = [];
      startMs = Date.now();
      mediaRecorder = new MediaRecorder(stream);
      mediaRecorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
      mediaRecorder.start();
    },
    async stop() {
      return new Promise((resolve) => {
        if (!mediaRecorder) return resolve({ blob: new Blob([]), url: '', duration: 1 });
        mediaRecorder.onstop = () => {
          const blob = new Blob(chunks, { type: 'audio/webm' });
          const dur = Math.max(0.5, (Date.now() - startMs) / 1000);
          resolve({ blob, url: URL.createObjectURL(blob), duration: dur });
        };
        mediaRecorder.stop();
      });
    },
  };
}
