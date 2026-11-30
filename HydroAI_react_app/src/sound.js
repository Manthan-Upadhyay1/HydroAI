// Playful sound effects, synthesized with the Web Audio API (no audio files).
// Sounds only play after the person has interacted with the page, can be muted, and the choice is remembered.
const KEY = 'hydroai_sound';
let ctx = null, master = null, last = 0;
let muted = (() => { try { return localStorage.getItem(KEY) === 'off'; } catch { return false; } })();

export const isMuted = () => muted;
export function setMuted(m) {
  muted = m;
  try { localStorage.setItem(KEY, m ? 'off' : 'on'); } catch { /* storage can be blocked */ }
  if (!m) blip();
}

function ensure() {
  if (ctx) return ctx;
  const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  if (!AC) return null;
  try {
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.35;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp);
    comp.connect(ctx.destination);
  } catch { ctx = null; }
  return ctx;
}

// one enveloped note: optional pitch slide, vibrato and low-pass
function tone({ f0, f1 = f0, t = 0, dur = 0.15, type = 'sine', vol = 0.35, vib = 0, rate = 7, lp = 0 }) {
  const s = ctx.currentTime + t;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f0, s);
  if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(f1, s + dur);
  g.gain.setValueAtTime(0.0001, s);
  g.gain.linearRampToValueAtTime(vol, s + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, s + dur);
  let out = osc;
  if (lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; osc.connect(f); out = f; }
  out.connect(g); g.connect(master);
  if (vib) {
    const lfo = ctx.createOscillator(), depth = ctx.createGain();
    lfo.frequency.value = rate; depth.gain.value = vib;
    lfo.connect(depth); depth.connect(osc.frequency);
    lfo.start(s); lfo.stop(s + dur + 0.05);
  }
  osc.start(s); osc.stop(s + dur + 0.05);
}

const pop = (t) => { const f = 380 + Math.random() * 260; tone({ f0: f, f1: f * 2.2, t, dur: 0.09, vol: 0.22 }); };

function ready() {
  if (muted) return false;
  const now = Date.now();
  if (now - last < 220) return false; // no machine-gun sounds while dragging a slider
  const ac = ensure();
  if (!ac) return false;
  if (ac.state === 'suspended') ac.resume().catch(() => {});
  last = now;
  return true;
}

// Droppy changed mood: 0 happy, 1 unsure, 2 worried, 3 sick
export function playMood(cls) {
  if (!ready()) return;
  if (cls === 0) {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone({ f0: f, t: i * 0.085, dur: 0.17, type: 'triangle', vol: 0.34 }));
    for (let i = 0; i < 6; i++) pop(0.36 + i * 0.07 + Math.random() * 0.03);
  } else if (cls === 1) {
    tone({ f0: 392, f1: 349, dur: 0.22, type: 'triangle', vol: 0.3, vib: 5 });
    tone({ f0: 349, f1: 330, t: 0.22, dur: 0.3, type: 'triangle', vol: 0.28, vib: 6 });
  } else if (cls === 2) {
    tone({ f0: 330, f1: 262, dur: 0.18, type: 'sawtooth', vol: 0.2, lp: 1300 });
    tone({ f0: 262, f1: 196, t: 0.22, dur: 0.34, type: 'sawtooth', vol: 0.22, lp: 1100, vib: 8, rate: 6 });
  } else {
    tone({ f0: 240, f1: 80, dur: 0.75, type: 'sawtooth', vol: 0.24, lp: 650, vib: 14, rate: 9 });
    tone({ f0: 360, f1: 120, t: 0.05, dur: 0.7, type: 'sine', vol: 0.18, vib: 10, rate: 8 });
  }
}

export function blip() {
  const ac = ensure();
  if (!ac || muted) return;
  if (ac.state === 'suspended') ac.resume().catch(() => {});
  tone({ f0: 660, f1: 990, dur: 0.1, type: 'triangle', vol: 0.3 });
}
