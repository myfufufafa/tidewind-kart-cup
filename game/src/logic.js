// Tidewind Kart Cup — pure race logic (no DOM), unit-tested in tests/.
export const SEG_LEN = 200;
export const RUMBLE = 3;
export const ROAD_W = 2100;
export const TOTAL_LAPS = 3;
export const MAX_SPEED = SEG_LEN * 62;
export const ITEMS = ["ember", "shield", "peel", "star"];
export const ITEM_LABEL = {
  ember: "EMBER BOOST",
  shield: "TIDE SHIELD",
  peel: "PEEL SLICK",
  star: "MAGNET STAR",
};
export const RACERS = [
  { name: "YOU", color: "#ffcf3f", suit: "#1466c3" },
  { name: "MIRA", color: "#ff5d73", suit: "#7a1f3d" },
  { name: "KOBO", color: "#39d0a5", suit: "#0d5c46" },
  { name: "SABLE", color: "#8b7bff", suit: "#352a7a" },
  { name: "PIP", color: "#ff9f43", suit: "#8a4a08" },
  { name: "NOVA", color: "#4fc3ff", suit: "#0d4a73" },
  { name: "JUNIPER", color: "#9be15d", suit: "#3d6b12" },
  { name: "OTTO", color: "#f2f2f2", suit: "#555f6e" },
];

export function buildTrack() {
  const segs = [];
  const add = (n, curve, hill, kind) => {
    for (let i = 0; i < n; i++) {
      const t = i / n;
      segs.push({
        index: segs.length,
        curve: curve * Math.sin(t * Math.PI),
        y: hill * Math.sin(t * Math.PI),
        kind: kind || "coast",
      });
    }
  };
  add(28, 0, 0, "start");
  add(34, 2.2, 420, "coast");
  add(26, -1.4, -260, "lantern");
  add(38, 3.4, 700, "cliff");
  add(24, 0, -500, "tide");
  add(36, -3.1, 380, "lantern");
  add(30, 1.8, -180, "coast");
  add(40, -2.4, 820, "cliff");
  add(26, 0.9, -640, "tide");
  add(34, 2.8, 300, "lantern");
  add(30, -1.7, -320, "coast");
  add(24, 0, 0, "finish");
  let y = 0;
  for (const s of segs) { y += s.y / 24; s.worldY = y; }
  const drift = y;
  segs.forEach((s, i) => { s.worldY -= drift * (i / segs.length); });
  return segs;
}

export const trackLength = (segs) => segs.length * SEG_LEN;
export const wrapZ = (z, len) => ((z % len) + len) % len;
export const segAt = (segs, z) =>
  segs[Math.floor(wrapZ(z, trackLength(segs)) / SEG_LEN) % segs.length];

export function progressOf(r, len) {
  const z = wrapZ(r.z, len);
  // On the starting grid (lap 1, before the line) progress is negative,
  // so crossing the line does not teleport a racer to the back.
  const base = r.lap === 1 && !r.checkpoint && z > len / 2 ? z - len : (r.lap - 1) * len + z;
  return base + (r.finished ? len : 0);
}

export function rankRacers(racers, len) {
  return [...racers].sort((a, b) => progressOf(b, len) - progressOf(a, len));
}

export function positionOf(racers, me, len) {
  return rankRacers(racers, len).indexOf(me) + 1;
}

// Crossing the start line only counts after the halfway checkpoint,
// so reversing over the line can never farm laps.
export function crossLine(prevZ, nextZ, len, checkpoint) {
  const half = len / 2;
  const crossedHalf = prevZ < half && nextZ >= half && nextZ - prevZ < len / 2;
  const crossedStart = prevZ > len * 0.75 && nextZ < len * 0.25;
  return { checkpoint: checkpoint || crossedHalf, lap: crossedStart && checkpoint };
}

export function rollItem(rand, position) {
  const r = rand();
  if (position <= 2) return r < 0.45 ? "peel" : r < 0.8 ? "shield" : "ember";
  if (position >= 6) return r < 0.4 ? "star" : r < 0.8 ? "ember" : "shield";
  return ITEMS[Math.floor(r * ITEMS.length) % ITEMS.length];
}

export function driftBoost(charge) {
  if (charge >= 1.6) return { tier: 2, seconds: 1.5, label: "SUPER DRIFT BOOST!" };
  if (charge >= 0.8) return { tier: 1, seconds: 0.9, label: "DRIFT BOOST!" };
  return { tier: 0, seconds: 0, label: "" };
}

export function speedStep(speed, input, dt) {
  const top = input.boost ? MAX_SPEED * 1.32 : MAX_SPEED;
  let s = speed;
  if (input.accel) s += MAX_SPEED * 0.42 * dt;
  else s -= MAX_SPEED * 0.22 * dt;
  if (input.brake) s -= MAX_SPEED * 0.85 * dt;
  if (input.offroad && s > MAX_SPEED * 0.34)
    s = Math.max(MAX_SPEED * 0.34, s - MAX_SPEED * 1.15 * dt);
  if (input.spin > 0) s = Math.min(s, MAX_SPEED * 0.18);
  return Math.max(0, Math.min(top, s));
}

export function aiTargetSpeed(base, gapToPlayer, difficulty) {
  const rubber = Math.max(-0.045, Math.min(0.055, gapToPlayer / 900000));
  return MAX_SPEED * (base + rubber) * difficulty;
}

export function formatTime(ms) {
  if (!isFinite(ms) || ms < 0) return "--:--.---";
  const m = Math.floor(ms / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const t = Math.floor(ms % 1000);
  return `${m}:${String(s).padStart(2, "0")}.${String(t).padStart(3, "0")}`;
}

export function ordinal(n) {
  return n + (["th", "st", "nd", "rd"][((n % 100) > 10 && (n % 100) < 14) ? 0 : Math.min(n % 10, 4)] || "th");
}
