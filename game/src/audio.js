// Ember Clash — synthesized sound effects, no audio files.
// One clear job: tiny WebAudio bleeps for hits, blocks, bells and the KO
// boom, created on first input so browsers allow them.

let ctx = null;
let muted = false;

export function unlockAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(dur, vol, lowpass) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start(t);
}

export const sfx = {
  jab() { noise(0.07, 0.5, 900); tone(180, 0.07, 'square', 0.12, 90); },
  kick() { noise(0.12, 0.6, 600); tone(120, 0.12, 'sine', 0.3, 45); },
  uppercut() { tone(220, 0.16, 'sawtooth', 0.18, 520); noise(0.1, 0.4, 1200); },
  block() { tone(1200, 0.05, 'square', 0.1, 900); noise(0.04, 0.25, 4000); },
  jump() { tone(300, 0.1, 'sine', 0.08, 480); },
  bell() { tone(880, 0.5, 'sine', 0.2); tone(1320, 0.4, 'sine', 0.12); },
  ko() { noise(0.5, 0.7, 300); tone(70, 0.5, 'sine', 0.4, 30); },
  roundWin() { tone(523, 0.12, 'triangle', 0.2); setTimeout(() => tone(659, 0.12, 'triangle', 0.2), 120); setTimeout(() => tone(784, 0.25, 'triangle', 0.2), 240); },
};
