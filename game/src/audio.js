// Tiny WebAudio synth for kitchen sounds. No audio files, no network:
// every effect is an oscillator (or a short noise burst) shaped by a gain
// envelope. Safe to call before any user gesture — it stays silent until
// the AudioContext is created on the first key or pointer press.

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (ctx || typeof window === 'undefined') return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  } catch { /* headless or blocked — stay silent */ }
}

export function toggleMute() {
  muted = !muted;
  return muted;
}
export function isMuted() { return muted; }

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx || muted) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    gain.gain.setValueAtTime(vol || 0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur + 0.02);
  } catch { /* ignore */ }
}

function noiseBurst(dur, vol, filterFreq) {
  if (!ctx || muted) return;
  try {
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq || 3000;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol || 0.2, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start();
  } catch { /* ignore */ }
}

export const sfx = {
  chop() { noiseBurst(0.07, 0.25, 1800); tone(180, 0.06, 'square', 0.08); },
  pickup() { tone(520, 0.08, 'sine', 0.12, 700); },
  place() { tone(300, 0.09, 'triangle', 0.14, 220); },
  ding() { tone(880, 0.18, 'sine', 0.18); tone(1320, 0.28, 'sine', 0.12); },
  coin() { tone(988, 0.09, 'sine', 0.14); tone(1319, 0.22, 'sine', 0.14); },
  sizzle() { noiseBurst(0.4, 0.08, 5000); },
  burn() { tone(220, 0.3, 'sawtooth', 0.12, 110); },
  error() { tone(160, 0.18, 'square', 0.1, 120); },
  pop() { tone(440, 0.06, 'sine', 0.12, 660); },
  rush() { tone(523, 0.12, 'square', 0.12); tone(659, 0.12, 'square', 0.12); tone(784, 0.2, 'square', 0.12); },
};
