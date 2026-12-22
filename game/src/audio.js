// Tiny WebAudio synth: engine hum, pickups, boosts, countdown, fanfare.
let ctx = null, engineOsc = null, engineGain = null, muted = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  engineOsc = ctx.createOscillator();
  engineGain = ctx.createGain();
  engineOsc.type = "sawtooth";
  engineOsc.frequency.value = 60;
  engineGain.gain.value = 0;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass"; filter.frequency.value = 520;
  engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
  engineOsc.start();
  return ctx;
}

export function setEngine(speedRatio, racing) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  engineOsc.frequency.setTargetAtTime(55 + speedRatio * 165, t, 0.08);
  engineGain.gain.setTargetAtTime(racing ? 0.018 + speedRatio * 0.03 : 0, t, 0.1);
}

export function toggleMute() {
  muted = !muted;
  if (engineGain) engineGain.gain.value = 0;
  return muted;
}

function tone(freq, dur, type, vol, slideTo, delay) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + (delay || 0);
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type || "sine";
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(vol || 0.08, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t); o.stop(t + dur + 0.02);
}

export const sfx = {
  count(final) { tone(final ? 880 : 440, final ? 0.45 : 0.16, "square", 0.07); },
  pickup() { tone(660, 0.12, "sine", 0.09, 990); tone(990, 0.16, "sine", 0.07, 1320, 0.09); },
  boost() { tone(220, 0.5, "sawtooth", 0.06, 880); },
  shield() { tone(520, 0.3, "triangle", 0.09, 780); },
  peel() { tone(300, 0.18, "square", 0.05, 180); },
  spin() { tone(700, 0.55, "square", 0.06, 140); },
  bump() { tone(110, 0.14, "square", 0.1, 70); },
  lap() { tone(784, 0.14, "triangle", 0.09); tone(1046, 0.22, "triangle", 0.09, null, 0.13); },
  fanfare(win) {
    const notes = win ? [523, 659, 784, 1046, 784, 1046] : [392, 370, 349, 311];
    notes.forEach((n, i) => tone(n, 0.32, "triangle", 0.1, null, i * 0.17));
  },
};
