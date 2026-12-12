// Tiny procedural sound kit: no audio files, just WebAudio blips with a
// pentatonic warung-radio flavour. Created lazily on the first user gesture.

let ctx = null;
let muted = false;

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur = 0.12, type = 'triangle', gain = 0.08, when = 0) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  const start = ac.currentTime + when;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  amp.gain.setValueAtTime(gain, start);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(start);
  osc.stop(start + dur + 0.02);
}

export const sfx = {
  play() { tone(523, 0.09); tone(784, 0.1, 'triangle', 0.06, 0.05); },
  hit() { tone(160, 0.14, 'sawtooth', 0.07); tone(90, 0.18, 'square', 0.05, 0.02); },
  block() { tone(330, 0.1, 'sine', 0.09); tone(440, 0.12, 'sine', 0.07, 0.06); },
  heal() { tone(659, 0.14, 'sine', 0.07); tone(880, 0.18, 'sine', 0.06, 0.09); },
  coin() { tone(988, 0.08, 'square', 0.04); tone(1319, 0.14, 'square', 0.04, 0.07); },
  hurt() { tone(220, 0.16, 'sawtooth', 0.08); tone(147, 0.2, 'sawtooth', 0.06, 0.08); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.08, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.26, 'triangle', 0.08, i * 0.16)); },
  click() { tone(700, 0.05, 'sine', 0.05); },
};

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}
