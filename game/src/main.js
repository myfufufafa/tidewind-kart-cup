import {
  SEG_LEN, ROAD_W, TOTAL_LAPS, MAX_SPEED, RACERS, ITEM_LABEL,
  buildTrack, trackLength, wrapZ, segAt, rankRacers, positionOf,
  crossLine, rollItem, driftBoost, speedStep, aiTargetSpeed,
  formatTime, ordinal, progressOf,
} from "./logic.js";
import { rr, drawSky, drawKart, drawProp, drawItemBox, shade } from "./render.js";
import { ensureAudio, setEngine, toggleMute, sfx } from "./audio.js";

const canvas = document.getElementById("game");
const c = canvas.getContext("2d");
const W = canvas.width, H = canvas.height;
const segs = buildTrack();
const LEN = trackLength(segs);
const CAM_H = 1150, CAM_DEPTH = 0.84, DRAW = 72;
const params = new URLSearchParams(location.search);

let seed = 20261222;
const rand = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;

const BOX_Z = [0.08, 0.21, 0.34, 0.47, 0.6, 0.73, 0.86, 0.95].map((f) => f * LEN);
const PAD_Z = [0.16, 0.42, 0.68, 0.9].map((f) => f * LEN);
const DIFF = { Rookie: 0.9, Pro: 0.965, Legend: 1.005 };

let state, racers, player, boxes, pads, peels, particles, keys, touch;
let raceTime, lapStart, bestLap, countdown, message, msgUntil, difficulty;
let paused, skyScroll, shake, finishedAt, resultRank, itemRoulette;

function makeRacers() {
  return RACERS.map((r, i) => ({
    ...r, idx: i, isPlayer: i === 0,
    z: wrapZ(-(i + 1) * SEG_LEN * 2.2 + (i % 2) * SEG_LEN * 0.7, LEN),
    x: (i % 2 ? 0.42 : -0.42), speed: 0, lap: 1, checkpoint: false,
    base: 0.9 + rand() * 0.055 - i * 0.004, phase: rand() * 9,
    finished: false, finishTime: null, spin: 0, shield: 0, boost: 0,
    item: null, lean: 0,
  }));
}

function reset(scene) {
  seed = 20261222;
  racers = makeRacers();
  player = racers[0];
  player.z = wrapZ(-SEG_LEN * 25, LEN); player.x = -0.35;
  racers.slice(1).forEach((r, i) => {
    r.z = wrapZ(player.z + (7 - i) * SEG_LEN * 3.1, LEN);
    r.x = i % 2 ? 0.42 : -0.42;
  });
  boxes = BOX_Z.flatMap((z) => [-0.55, 0, 0.55].map((x) => ({ z, x, taken: 0 })));
  pads = PAD_Z.map((z, i) => ({ z, x: [-0.4, 0.35, -0.2, 0.45][i] }));
  peels = []; particles = []; keys = {}; touch = {};
  raceTime = 0; lapStart = 0; bestLap = Infinity;
  countdown = 3.999; message = ""; msgUntil = 0;
  difficulty = difficulty || "Pro";
  paused = false; skyScroll = 0; shake = 0; itemRoulette = 0;
  finishedAt = null; resultRank = null;
  state = "grid";
  if (scene === "race" || scene === "item") stageRace(scene);
  if (scene === "grid") { state = "countdown"; countdown = 2.4; }
  if (scene === "finish") stageFinish();
  syncButtons();
}

function stageRace(scene) {
  state = "race"; raceTime = 68400; lapStart = 41000; bestLap = 39872;
  player.lap = 2; player.checkpoint = true;
  player.z = LEN * 0.31; player.x = -0.28; player.speed = MAX_SPEED * 0.94;
  player.item = scene === "item" ? "ember" : "shield";
  player.boost = scene === "item" ? 1.6 : 0;
  player.driftCharge = 1.75; player.drifting = true;
  const offs = [5200, 2600, -1800, -4200, 8200, -7000, 11200];
  racers.slice(1).forEach((r, i) => {
    r.lap = 2; r.checkpoint = true;
    r.z = wrapZ(player.z + offs[i], LEN);
    r.x = [-0.5, 0.45, 0.55, -0.55, 0.1, 0.3, -0.15][i];
    r.speed = MAX_SPEED * 0.92;
  });
  message = scene === "item" ? "EMBER BOOST!" : "LAP 2/3 — SUPER DRIFT READY!";
  msgUntil = performance.now() + 60000;
  for (let i = 0; i < 46; i++) spawnSpark(player.x, true);
}

function stageFinish() {
  stageRace("race");
  state = "finished"; raceTime = 118420; bestLap = 38410;
  player.lap = TOTAL_LAPS + 1; player.finished = true; player.z = LEN * 0.012;
  player.item = null; player.drifting = false;
  racers.slice(1).forEach((r, i) => {
    r.lap = TOTAL_LAPS; r.z = wrapZ(player.z - 3000 - i * 2600, LEN);
  });
  resultRank = 1; finishedAt = raceTime;
  message = "FINISH — 1st PLACE!";
  msgUntil = performance.now() + 60000;
  for (let i = 0; i < 130; i++) particles.push({
    x: rand() * W, y: rand() * H * 0.55, vx: (rand() - 0.5) * 60, vy: 40 + rand() * 110,
    life: 2 + rand() * 2, color: ["#ffd23f", "#ff5d73", "#39d0a5", "#4fc3ff"][i % 4], confetti: true,
  });
}

function say(text, ms) { message = text; msgUntil = performance.now() + (ms || 2200); }

function spawnSpark(x, burst) {
  particles.push({
    x: W / 2 + x * 90 + (rand() - 0.5) * 130, y: H - 92 + rand() * 26,
    vx: (rand() - 0.5) * 260, vy: -40 - rand() * 130,
    life: 0.35 + rand() * 0.4, color: burst ? "#7be0ff" : "#ffd23f", size: 2 + rand() * 4,
  });
}

function useItem() {
  if (state !== "race" || !player.item || itemRoulette > 0) return;
  const item = player.item; player.item = null;
  if (item === "ember") { player.boost = Math.max(player.boost, 2.2); say("EMBER BOOST!"); sfx.boost(); }
  if (item === "shield") { player.shield = 7; say("TIDE SHIELD UP!"); sfx.shield(); }
  if (item === "star") {
    player.boost = Math.max(player.boost, 3); player.shield = Math.max(player.shield, 3);
    say("MAGNET STAR!"); sfx.boost();
  }
  if (item === "peel") {
    peels.push({ prog: progressOf(player, LEN) - SEG_LEN * 2.4, x: player.x, owner: 0 });
    say("PEEL SLICK DROPPED!"); sfx.peel();
  }
}

function update(dt) {
  const now = performance.now();
  particles = particles.filter((p) => (p.life -= dt) > 0);
  for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; if (!p.confetti) p.vy += 320 * dt; }
  if (paused) return;
  if (state === "countdown") {
    const before = Math.ceil(countdown);
    countdown -= dt;
    if (Math.ceil(countdown) !== before && countdown > 0) sfx.count(false);
    if (countdown <= 0) { state = "race"; say("GO! GO! GO!", 1400); sfx.count(true); }
    return;
  }
  if (state !== "race") { setEngine(0, false); return; }
  raceTime += dt * 1000;
  const demo = params.has("scene");
  const steer = demo ? Math.max(-1, Math.min(1, -player.x * 1.6))
    : (keys.ArrowLeft || keys.KeyA || touch.left ? -1 : 0) +
      (keys.ArrowRight || keys.KeyD || touch.right ? 1 : 0);
  const accel = demo || keys.ArrowUp || keys.KeyW || touch.gas;
  const brake = keys.ArrowDown || keys.KeyS || touch.brake;
  const wantDrift = (demo || keys.ShiftLeft || keys.ShiftRight || touch.drift) && steer !== 0 &&
    player.speed > MAX_SPEED * 0.45;
  if (wantDrift) {
    player.drifting = true;
    player.driftCharge = (player.driftCharge || 0) + dt;
    spawnSpark(player.x, player.driftCharge >= 1.6);
  } else if (player.drifting) {
    const b = driftBoost(player.driftCharge || 0);
    if (b.seconds) { player.boost = Math.max(player.boost, b.seconds); say(b.label); sfx.boost(); }
    player.drifting = false; player.driftCharge = 0;
  }
  const seg = segAt(segs, player.z);
  const offroad = Math.abs(player.x) > 1.02;
  player.boost = Math.max(0, player.boost - dt);
  player.shield = Math.max(0, player.shield - dt);
  player.spin = Math.max(0, player.spin - dt);
  player.speed = speedStep(player.speed, {
    accel, brake, offroad, boost: player.boost > 0, spin: player.spin,
  }, dt);
  const steerRate = 2.15 * (player.speed / MAX_SPEED) * (player.drifting ? 1.45 : 1);
  player.x += steer * steerRate * dt;
  player.x -= seg.curve * (player.speed / MAX_SPEED) * dt * 0.31;
  player.x = Math.max(-1.85, Math.min(1.85, player.x));
  player.lean += ((steer || seg.curve * 0.22) - player.lean) * Math.min(1, dt * 8);
  if (offroad && player.speed > MAX_SPEED * 0.2) {
    shake = Math.min(6, shake + dt * 22);
    if (rand() < 0.55) particles.push({
      x: W / 2 + (rand() - 0.5) * 190, y: H - 78, vx: (rand() - 0.5) * 190,
      vy: -70 - rand() * 90, life: 0.5, color: "#e8cf9a", size: 3 + rand() * 5,
    });
  } else shake = Math.max(0, shake - dt * 26);
  moveRacer(player, dt, true);
  for (const r of racers.slice(1)) updateAI(r, dt);
  collide(dt);
  pickups(dt);
  if (itemRoulette > 0) {
    itemRoulette -= dt;
    if (itemRoulette <= 0) {
      player.item = rollItem(rand, positionOf(racers, player, LEN));
      say(ITEM_LABEL[player.item] + " — SPACE / CLICK TO USE", 2400); sfx.pickup();
    }
  }
  skyScroll += seg.curve * (player.speed / MAX_SPEED) * dt * 130;
  setEngine(player.speed / (MAX_SPEED * 1.32), true);
  if (now > msgUntil) message = "";
}

function moveRacer(r, dt, isPlayer) {
  const prev = wrapZ(r.z, LEN);
  r.z = wrapZ(r.z + r.speed * dt, LEN);
  const res = crossLine(prev, r.z, LEN, r.checkpoint);
  r.checkpoint = res.checkpoint;
  if (res.lap && !r.finished) {
    r.lap += 1; r.checkpoint = false;
    if (isPlayer) {
      const lapMs = raceTime - lapStart; lapStart = raceTime;
      if (r.lap > 2) bestLap = Math.min(bestLap, lapMs);
      if (r.lap > TOTAL_LAPS) finishRace();
      else { say(r.lap === TOTAL_LAPS ? "FINAL LAP!" : `LAP ${r.lap}/${TOTAL_LAPS}`); sfx.lap(); }
    } else if (r.lap > TOTAL_LAPS) {
      r.finished = true; r.finishTime = raceTime;
    }
  }
}

function updateAI(r, dt) {
  r.boost = Math.max(0, r.boost - dt);
  r.shield = Math.max(0, r.shield - dt);
  r.spin = Math.max(0, r.spin - dt);
  const gap = progressOf(player, LEN) - progressOf(r, LEN);
  let target = aiTargetSpeed(r.base, gap, DIFF[difficulty]);
  if (r.boost > 0) target *= 1.16;
  if (r.spin > 0) target = MAX_SPEED * 0.16;
  if (rand() < dt * 0.012 && !r.finished) r.boost = 1.4;
  r.speed += Math.sign(target - r.speed) * Math.min(Math.abs(target - r.speed), MAX_SPEED * 0.3 * dt);
  const seg = segAt(segs, r.z);
  const line = Math.sin(raceTime / 2600 + r.phase) * 0.52 - seg.curve * 0.09;
  r.x += (Math.max(-0.82, Math.min(0.82, line)) - r.x) * Math.min(1, dt * 0.9);
  r.lean = Math.max(-1, Math.min(1, seg.curve * 0.24));
  moveRacer(r, dt, false);
  // AI slips on peels too
  for (const p of peels) {
    if (Math.abs(progressOf(r, LEN) - p.prog) < SEG_LEN * 0.7 && Math.abs(r.x - p.x) < 0.34 && r.spin <= 0) {
      if (r.shield > 0) r.shield = 0; else r.spin = 1.15;
      p.prog = -1e12;
    }
  }
}

function collide(dt) {
  for (const r of racers.slice(1)) {
    const dz = progressOf(r, LEN) - progressOf(player, LEN);
    if (Math.abs(dz) < SEG_LEN * 1.15 && Math.abs(r.x - player.x) < 0.42) {
      const push = player.x < r.x ? -1 : 1;
      player.x += push * dt * 1.7; r.x -= push * dt * 0.8;
      if (player.boost <= 0 && player.shield <= 0) player.speed *= 1 - dt * 1.5;
      if (rand() < dt * 7) sfx.bump();
      shake = Math.min(7, shake + dt * 18);
    }
  }
}

function pickups(dt) {
  const pz = wrapZ(player.z, LEN);
  for (const b of boxes) {
    b.taken = Math.max(0, b.taken - dt);
    let dz = b.z - pz; if (dz < -LEN / 2) dz += LEN; if (dz > LEN / 2) dz -= LEN;
    if (b.taken <= 0 && Math.abs(dz) < SEG_LEN * 0.85 && Math.abs(b.x - player.x) < 0.4 &&
        !player.item && itemRoulette <= 0) {
      b.taken = 7; itemRoulette = 0.85; say("ITEM...", 850); sfx.pickup();
    }
  }
  for (const p of pads) {
    let dz = p.z - pz; if (dz < -LEN / 2) dz += LEN; if (dz > LEN / 2) dz -= LEN;
    if (Math.abs(dz) < SEG_LEN * 0.8 && Math.abs(p.x - player.x) < 0.48 && player.boost < 0.9) {
      player.boost = 1.25; say("BOOST PAD!"); sfx.boost();
    }
  }
  const prog = progressOf(player, LEN);
  for (const p of peels) {
    if (p.owner !== 0 && Math.abs(prog - p.prog) < SEG_LEN * 0.7 && Math.abs(player.x - p.x) < 0.34) {
      p.prog = -1e12;
      if (player.shield > 0) { player.shield = 0; say("SHIELD BLOCKED THE PEEL!"); }
      else if (player.spin <= 0) { player.spin = 1.25; say("PEEL SLICK — SPIN OUT!"); sfx.spin(); }
    }
  }
  peels = peels.filter((p) => p.prog > -1e11);
}

function finishRace() {
  state = "finished"; player.finished = true; finishedAt = raceTime;
  resultRank = positionOf(racers, player, LEN);
  say(resultRank === 1 ? "FINISH — 1st PLACE!" : `FINISH — ${ordinal(resultRank)} PLACE`, 60000);
  sfx.fanfare(resultRank <= 3);
  setEngine(0, false);
  syncButtons();
}

// ---------- rendering ----------
function project(zAhead, worldX, worldY, camX, camY) {
  const scale = CAM_DEPTH / Math.max(1, zAhead);
  return {
    x: W / 2 + scale * (worldX - camX) * W / 2,
    y: H * 0.52 - scale * (worldY - camY) * H / 2,
    w: scale * ROAD_W * W / 2, scale,
  };
}

function render(time) {
  const baseSeg = segAt(segs, player.z);
  const baseIdx = baseSeg.index;
  const camY = CAM_H + baseSeg.worldY;
  const camX = player.x * ROAD_W;
  const horizon = H * 0.52 - (baseSeg.worldY % 90) * 0.12;
  drawSky(c, W, H, horizon, skyScroll + baseIdx * 2);
  const projected = new Map();
  let x = 0, dx = -(baseSeg.curve * ((wrapZ(player.z, LEN) % SEG_LEN) / SEG_LEN));
  let maxY = H;
  const rows = [];
  for (let n = 0; n < DRAW; n++) {
    const seg = segs[(baseIdx + n) % segs.length];
    const looped = baseIdx + n >= segs.length;
    const zAhead = n * SEG_LEN - (wrapZ(player.z, LEN) % SEG_LEN) + SEG_LEN * 2.2;
    const p1 = project(zAhead, x, seg.worldY, camX, camY);
    x += dx; dx += seg.curve * 1.55;
    const p2 = project(zAhead + SEG_LEN, x, seg.worldY, camX, camY);
    if (zAhead <= 0 || p1.y >= maxY) continue;
    maxY = p1.y;
    rows.push({ seg, p1, p2, n, looped });
    projected.set(seg.index, { ...p1, zAhead });
  }
  for (let i = rows.length - 1; i >= 0; i--) drawSegment(rows[i], time);
  drawSprites(projected, time);
  // player kart
  const pw = 300 + Math.sin(time * 24) * (player.speed / MAX_SPEED) * 3;
  const px = W / 2 + (shake ? (rand() - 0.5) * shake : 0);
  if (player.drifting) for (let i = 0; i < 3; i++) spawnSpark(player.x, (player.driftCharge || 0) >= 1.6);
  drawKart(c, px, H - 54, pw, player, {
    lean: player.lean, boost: player.boost > 0, shield: player.shield > 0,
    spin: player.spin > 0, time, number: 1,
  });
  for (const p of particles) {
    c.globalAlpha = Math.max(0, Math.min(1, p.life));
    c.fillStyle = p.color;
    if (p.confetti) c.fillRect(p.x, p.y, 9, 5);
    else { c.beginPath(); c.arc(p.x, p.y, p.size || 3, 0, 7); c.fill(); }
  }
  c.globalAlpha = 1;
  if (player.boost > 0) {
    c.strokeStyle = "rgba(255,255,255,.5)"; c.lineWidth = 3;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + time * 0.7;
      const r1 = 330 + (i % 3) * 60;
      c.beginPath();
      c.moveTo(W / 2 + Math.cos(a) * r1, H / 2 + Math.sin(a) * r1 * 0.62);
      c.lineTo(W / 2 + Math.cos(a) * (r1 + 74), H / 2 + Math.sin(a) * (r1 + 74) * 0.62);
      c.stroke();
    }
  }
  drawHUD(time);
  if (state === "grid") drawTitle();
  if (state === "countdown") drawCountdown();
  if (state === "finished") drawResults();
  if (paused) overlayText("PAUSED", "P / ESC to resume");
}

function poly(x1, y1, x2, y2, x3, y3, x4, y4, fill) {
  c.fillStyle = fill; c.beginPath();
  c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x3, y3); c.lineTo(x4, y4);
  c.closePath(); c.fill();
}

function drawSegment({ seg, p1, p2, n }, time) {
  const band = Math.floor(seg.index / 3) % 2;
  const grass = seg.kind === "tide" ? (band ? "#d9bd7f" : "#e6cc8f")
    : seg.kind === "cliff" ? (band ? "#7d6a9e" : "#8b78ad")
    : (band ? "#2f9e6e" : "#35ad79");
  c.fillStyle = grass; c.fillRect(0, p2.y, W, p1.y - p2.y + 1);
  const rumble = band ? "#e94f64" : "#f6f1e7";
  poly(p1.x - p1.w * 1.14, p1.y, p1.x + p1.w * 1.14, p1.y,
    p2.x + p2.w * 1.14, p2.y, p2.x - p2.w * 1.14, p2.y, rumble);
  const road = seg.index < 3 || seg.index >= segs.length - 3
    ? (Math.floor(seg.index) % 2 ? "#3c4250" : "#454c5c")
    : (band ? "#454c5c" : "#4c5464");
  poly(p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y, road);
  if (band) for (const lane of [-0.36, 0.36]) {
    poly(p1.x + p1.w * lane - p1.w * 0.018, p1.y, p1.x + p1.w * lane + p1.w * 0.018, p1.y,
      p2.x + p2.w * lane + p2.w * 0.018, p2.y, p2.x + p2.w * lane - p2.w * 0.018, p2.y,
      "rgba(255,244,200,.92)");
  }
  // start / finish checker line
  if (seg.index === 2) {
    for (let i = 0; i < 10; i++) {
      const fx1 = p1.x - p1.w + (2 * p1.w * i) / 10, fx2 = p1.x - p1.w + (2 * p1.w * (i + 1)) / 10;
      poly(fx1, p1.y, fx2, p1.y, fx2, p2.y, fx1, p2.y, i % 2 ? "#171a22" : "#ffffff");
    }
  }
  // boost pads
  for (const pad of pads) {
    if (Math.floor(wrapZ(pad.z, LEN) / SEG_LEN) === seg.index) {
      const cx1 = p1.x + p1.w * pad.x, cx2 = p2.x + p2.w * pad.x;
      poly(cx1 - p1.w * 0.3, p1.y, cx1 + p1.w * 0.3, p1.y,
        cx2 + p2.w * 0.3, p2.y, cx2 - p2.w * 0.3, p2.y, "#ffb703");
      c.fillStyle = "#7a4a00"; c.font = `900 ${Math.max(8, p1.w * 0.16)}px system-ui`;
      c.textAlign = "center"; if (p1.w > 42) c.fillText(">>>", cx1, (p1.y + p2.y) / 2);
    }
  }
  // roadside props
  if (seg.index % 4 === 0) {
    const kind = seg.kind === "lantern" ? "lantern" : seg.kind === "cliff" ? "rock"
      : seg.kind === "tide" ? "buoy" : "palm";
    if (n > 2) {
      const ps = Math.max(6, Math.min(105, p1.w * 0.42));
      drawProp(c, p1.x - p1.w * 1.6, p1.y, ps, kind, time, -1);
      drawProp(c, p1.x + p1.w * 1.6, p1.y, ps, kind, time, 1);
    }
  }
  if (Math.abs(seg.curve) > 2.4 && seg.index % 6 === 0) {
    drawProp(c, p1.x + Math.sign(seg.curve) * p1.w * 1.45, p1.y,
      Math.max(8, p1.w * 0.42), "sign", time, Math.sign(seg.curve));
  }
  if (seg.index === 9) drawGantry(p1, time);
}

function drawGantry(p, time) {
  const w = p.w * 1.25, top = p.y - p.w * 1.05;
  c.fillStyle = "#26324a";
  c.fillRect(p.x - w - 8, top, 14, p.y - top);
  c.fillRect(p.x + w - 6, top, 14, p.y - top);
  const g = c.createLinearGradient(p.x - w, 0, p.x + w, 0);
  g.addColorStop(0, "#1466c3"); g.addColorStop(0.5, "#e94f64"); g.addColorStop(1, "#ffb703");
  c.fillStyle = g; rr(c, p.x - w, top - p.w * 0.34, w * 2, p.w * 0.4, 10); c.fill();
  c.strokeStyle = "#fff"; c.lineWidth = 3; c.stroke();
  c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle";
  c.font = `900 ${Math.max(13, p.w * 0.24)}px system-ui,sans-serif`;
  c.fillText("TIDEWIND KART CUP", p.x, top - p.w * 0.13);
  for (let i = 0; i < 12; i++) {
    c.fillStyle = i % 2 ? "#171a22" : "#fff";
    const bw = (w * 2) / 12;
    c.fillRect(p.x - w + i * bw, top + p.w * 0.07, bw, p.w * 0.09);
  }
}

function screenFor(z, x, projected) {
  let dz = wrapZ(z, LEN) - wrapZ(player.z, LEN);
  if (dz < -LEN / 2) dz += LEN;
  if (dz < SEG_LEN * 0.4 || dz > DRAW * SEG_LEN) return null;
  const idx = Math.floor(wrapZ(z, LEN) / SEG_LEN) % segs.length;
  const p = projected.get(idx) || projected.get((idx + segs.length - 1) % segs.length);
  if (!p) return null;
  return { x: p.x + p.w * x, y: p.y, w: p.w, dz };
}

function drawSprites(projected, time) {
  const items = [];
  for (const b of boxes) if (b.taken <= 0) {
    const s = screenFor(b.z, b.x, projected);
    if (s) items.push({ ...s, kind: "box" });
  }
  for (const p of peels) {
    const z = wrapZ(p.prog, LEN);
    const s = screenFor(z, p.x, projected);
    if (s) items.push({ ...s, kind: "peel" });
  }
  for (const r of racers.slice(1)) {
    const s = screenFor(r.z, r.x, projected);
    if (s) items.push({ ...s, kind: "kart", r });
  }
  items.sort((a, b) => b.dz - a.dz);
  for (const it of items) {
    if (it.kind === "box") drawItemBox(c, it.x, it.y - Math.min(120, it.w * 0.42), Math.max(10, Math.min(92, it.w * 0.3)), time);
    else if (it.kind === "peel") {
      c.fillStyle = "#ffd23f"; c.beginPath();
      c.ellipse(it.x, it.y, Math.max(6, it.w * 0.16), Math.max(3, it.w * 0.06), 0, 0, 7); c.fill();
      c.strokeStyle = "#b8860b"; c.lineWidth = 2; c.stroke();
    } else {
      const kw = Math.max(14, Math.min(285, it.w * 0.62));
      drawKart(c, it.x, it.y, kw, it.r, {
        lean: it.r.lean, boost: it.r.boost > 0, shield: it.r.shield > 0,
        spin: it.r.spin > 0, time, number: it.r.idx + 1,
      });
      if (kw > 64) {
        c.font = "800 13px system-ui,sans-serif"; c.textAlign = "center";
        const tw = c.measureText(it.r.name).width + 16;
        c.fillStyle = "rgba(18,22,40,.72)"; rr(c, it.x - tw / 2, it.y - kw * 0.98, tw, 21, 10); c.fill();
        c.fillStyle = it.r.color; c.beginPath(); c.arc(it.x - tw / 2 + 11, it.y - kw * 0.98 + 10.5, 5, 0, 7); c.fill();
        c.fillStyle = "#fff"; c.fillText(it.r.name, it.x + 6, it.y - kw * 0.98 + 14);
      }
    }
  }
}

function panel(x, y, w, h) {
  c.fillStyle = "rgba(16,20,42,.78)"; rr(c, x, y, w, h, 14); c.fill();
  c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = 1.5; c.stroke();
}

function drawHUD(time) {
  const pos = positionOf(racers, player, LEN);
  // position tower
  panel(16, 16, 172, 252);
  c.textAlign = "left"; c.textBaseline = "alphabetic";
  c.fillStyle = "#ffd23f"; c.font = "900 15px system-ui,sans-serif";
  c.fillText("TIDEWIND CUP", 30, 42);
  rankRacers(racers, LEN).forEach((r, i) => {
    const y = 68 + i * 24;
    if (r.isPlayer) { c.fillStyle = "rgba(255,210,63,.28)"; rr(c, 24, y - 16, 156, 21, 7); c.fill(); }
    c.fillStyle = r.color; rr(c, 30, y - 13, 15, 15, 4); c.fill();
    c.fillStyle = "#fff"; c.font = r.isPlayer ? "900 14px system-ui" : "700 13px system-ui";
    c.fillText(`${i + 1}  ${r.name}`, 52, y);
    c.fillStyle = "rgba(255,255,255,.75)"; c.font = "700 11px system-ui";
    c.fillText(r.finished ? "FIN" : "L" + Math.min(r.lap, TOTAL_LAPS), 152, y);
  });
  // lap + position big
  panel(W - 216, 16, 200, 104);
  c.textAlign = "right";
  c.fillStyle = "#fff"; c.font = "900 40px system-ui,sans-serif";
  c.fillText(`${ordinal(pos)} / 8`, W - 34, 62);
  c.fillStyle = "#ffd23f"; c.font = "900 21px system-ui,sans-serif";
  c.fillText(`LAP ${Math.min(player.lap, TOTAL_LAPS)}/${TOTAL_LAPS}`, W - 34, 94);
  c.fillStyle = "rgba(255,255,255,.85)"; c.font = "700 14px ui-monospace,monospace";
  c.fillText(formatTime(raceTime), W - 34, 114);
  // item slot
  panel(W - 216, 132, 200, 74);
  c.textAlign = "left"; c.fillStyle = "rgba(255,255,255,.75)";
  c.font = "800 11px system-ui"; c.fillText("ITEM  [SPACE]", W - 200, 152);
  const label = itemRoulette > 0 ? "ROLLING..." : player.item ? ITEM_LABEL[player.item] : "— drive through ? —";
  c.fillStyle = player.item ? "#7be0ff" : "rgba(255,255,255,.55)";
  c.font = "900 19px system-ui"; c.fillText(label, W - 200, 182);
  if (player.shield > 0) { c.fillStyle = "#7be0ff"; c.font = "800 12px system-ui"; c.fillText("SHIELD ACTIVE", W - 200, 200); }
  // speed + drift meter
  const kmh = Math.round((player.speed / MAX_SPEED) * 148);
  panel(16, H - 118, 218, 102);
  c.fillStyle = "#fff"; c.font = "900 42px system-ui"; c.textAlign = "left";
  c.fillText(String(kmh), 32, H - 62);
  c.font = "800 14px system-ui"; c.fillStyle = "#ffd23f"; c.fillText("km/h", 118, H - 62);
  c.fillStyle = "rgba(255,255,255,.25)"; rr(c, 32, H - 48, 186, 10, 5); c.fill();
  c.fillStyle = player.boost > 0 ? "#7be0ff" : "#ff9f43";
  rr(c, 32, H - 48, 186 * Math.min(1, player.speed / (MAX_SPEED * 1.32)), 10, 5); c.fill();
  const charge = Math.min(1, (player.driftCharge || 0) / 1.6);
  c.fillStyle = "rgba(255,255,255,.75)"; c.font = "800 11px system-ui";
  c.fillText("DRIFT BOOST", 32, H - 30);
  c.fillStyle = "rgba(255,255,255,.25)"; rr(c, 118, H - 40, 100, 9, 5); c.fill();
  c.fillStyle = charge >= 1 ? "#7be0ff" : "#ffd23f";
  if (charge > 0) { rr(c, 118, H - 40, 100 * charge, 9, 5); c.fill(); }
  drawMinimap();
  // controls bar
  c.fillStyle = "rgba(16,20,42,.66)"; rr(c, W / 2 - 330, H - 34, 660, 26, 13); c.fill();
  c.fillStyle = "#fff"; c.font = "700 13px system-ui"; c.textAlign = "center";
  c.fillText("W/↑ drive   S/↓ brake   A D steer   SHIFT drift   SPACE item   P pause   R restart", W / 2, H - 16);
  if (message && performance.now() < msgUntil) {
    c.font = "900 44px system-ui,sans-serif"; c.textAlign = "center";
    c.lineWidth = 8; c.strokeStyle = "rgba(18,22,48,.85)";
    c.strokeText(message, W / 2, 104);
    c.fillStyle = "#ffd23f"; c.fillText(message, W / 2, 104);
  }
}

function drawMinimap() {
  const mx = W - 150, my = H - 196, mw = 126, mh = 158;
  panel(mx - 8, my - 8, mw + 16, mh + 16);
  c.strokeStyle = "rgba(255,255,255,.9)"; c.lineWidth = 7; c.lineJoin = "round";
  c.beginPath();
  const pts = [];
  for (let i = 0; i < segs.length; i += 4) {
    const t = (i / segs.length) * Math.PI * 2;
    const rad = 0.72 + 0.28 * Math.sin(t * 3 + 1.2);
    pts.push([mx + mw / 2 + Math.cos(t) * mw * 0.42 * rad,
              my + mh / 2 + Math.sin(t) * mh * 0.42 * rad]);
  }
  pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
  c.closePath(); c.stroke();
  c.strokeStyle = "#454c5c"; c.lineWidth = 3.5; c.stroke();
  for (const r of racers) {
    const t = (wrapZ(r.z, LEN) / LEN) * Math.PI * 2;
    const rad = 0.72 + 0.28 * Math.sin(t * 3 + 1.2);
    const x = mx + mw / 2 + Math.cos(t) * mw * 0.42 * rad;
    const y = my + mh / 2 + Math.sin(t) * mh * 0.42 * rad;
    c.fillStyle = r.color; c.beginPath(); c.arc(x, y, r.isPlayer ? 6.5 : 4.5, 0, 7); c.fill();
    c.strokeStyle = "#171a22"; c.lineWidth = 1.6; c.stroke();
  }
  c.fillStyle = "#fff"; c.font = "800 10px system-ui"; c.textAlign = "center";
  c.fillText("LANTERN COAST", mx + mw / 2, my + mh + 4);
}

function overlayText(big, small) {
  c.fillStyle = "rgba(12,14,36,.55)"; c.fillRect(0, 0, W, H);
  c.textAlign = "center"; c.fillStyle = "#fff";
  c.font = "900 64px system-ui"; c.fillText(big, W / 2, H / 2 - 8);
  c.font = "700 20px system-ui"; c.fillText(small, W / 2, H / 2 + 34);
}

function drawTitle() {
  c.fillStyle = "rgba(12,14,36,.34)"; c.fillRect(0, 0, W, H);
  c.textAlign = "center";
  c.font = "900 76px system-ui,sans-serif"; c.lineWidth = 12;
  c.strokeStyle = "rgba(18,22,48,.9)"; c.strokeText("TIDEWIND KART CUP", W / 2, 138);
  const g = c.createLinearGradient(W / 2 - 380, 0, W / 2 + 380, 0);
  g.addColorStop(0, "#ffd23f"); g.addColorStop(0.55, "#ff7e5f"); g.addColorStop(1, "#7be0ff");
  c.fillStyle = g; c.fillText("TIDEWIND KART CUP", W / 2, 138);
  c.font = "800 23px system-ui"; c.fillStyle = "#fff";
  c.fillText("8 karts  ·  3 laps  ·  drift-boost  ·  4 items  ·  sunset Lantern Coast", W / 2, 176);
  panel(W / 2 - 300, 196, 600, 92);
  c.font = "700 17px system-ui"; c.fillStyle = "#fff";
  c.fillText("Grab ? boxes, drift corners for boost, dodge peel slicks,", W / 2, 228);
  c.fillText("and cross the finish first. Top 3 takes the podium!", W / 2, 254);
}

function drawCountdown() {
  const n = Math.ceil(countdown);
  c.textAlign = "center";
  c.font = "900 150px system-ui"; c.lineWidth = 16;
  c.strokeStyle = "rgba(18,22,48,.9)"; c.strokeText(String(n), W / 2, H * 0.42);
  c.fillStyle = "#ffd23f"; c.fillText(String(n), W / 2, H * 0.42);
  c.font = "800 24px system-ui"; c.fillStyle = "#fff";
  c.fillText("ON THE GRID — GET READY", W / 2, H * 0.42 + 46);
  for (let i = 0; i < 3; i++) {
    c.fillStyle = i < 4 - n ? "#e94f64" : "rgba(255,255,255,.3)";
    c.beginPath(); c.arc(W / 2 - 52 + i * 52, H * 0.42 + 86, 17, 0, 7); c.fill();
    c.strokeStyle = "#171a22"; c.lineWidth = 3; c.stroke();
  }
}

function drawResults() {
  c.fillStyle = "rgba(12,14,36,.48)"; c.fillRect(0, 0, W, H);
  panel(W / 2 - 280, 118, 560, 420);
  c.textAlign = "center";
  c.fillStyle = resultRank <= 3 ? "#ffd23f" : "#fff";
  c.font = "900 52px system-ui";
  c.fillText(resultRank === 1 ? "YOU WIN THE CUP!" : resultRank <= 3 ? "PODIUM FINISH!" : "RACE FINISHED", W / 2, 182);
  c.fillStyle = "#fff"; c.font = "800 24px system-ui";
  c.fillText(`${ordinal(resultRank)} of 8  ·  ${formatTime(finishedAt)}  ·  best lap ${formatTime(bestLap)}`, W / 2, 222);
  rankRacers(racers, LEN).forEach((r, i) => {
    const y = 262 + i * 31;
    if (r.isPlayer) { c.fillStyle = "rgba(255,210,63,.3)"; rr(c, W / 2 - 230, y - 21, 460, 27, 8); c.fill(); }
    c.fillStyle = r.color; rr(c, W / 2 - 214, y - 18, 20, 20, 5); c.fill();
    c.fillStyle = "#fff"; c.font = r.isPlayer ? "900 19px system-ui" : "700 18px system-ui";
    c.textAlign = "left"; c.fillText(`${i + 1}. ${r.name}`, W / 2 - 182, y);
    c.textAlign = "right";
    c.fillText(r.finished && r.finishTime ? formatTime(r.finishTime) : r.isPlayer ? formatTime(finishedAt) : "—", W / 2 + 214, y);
    c.textAlign = "center";
  });
}

// ---------- input / buttons ----------
const startBtn = document.getElementById("start");
const diffBtn = document.getElementById("difficulty");
const muteBtn = document.getElementById("mute");
function syncButtons() {
  startBtn.textContent = state === "finished" ? "RACE AGAIN" : state === "race" ? "RESTART" : "START RACE";
  diffBtn.textContent = "DIFFICULTY: " + (difficulty || "Pro").toUpperCase();
}
startBtn.addEventListener("click", () => {
  ensureAudio(); reset(); state = "countdown"; countdown = 3.999; syncButtons();
});
diffBtn.addEventListener("click", () => {
  difficulty = difficulty === "Rookie" ? "Pro" : difficulty === "Pro" ? "Legend" : "Rookie";
  syncButtons();
});
muteBtn.addEventListener("click", () => { muteBtn.textContent = toggleMute() ? "SOUND: OFF" : "SOUND: ON"; });
canvas.addEventListener("pointerdown", () => { ensureAudio(); useItem(); });
for (const [id, key] of [["left", "left"], ["right", "right"], ["gas", "gas"], ["brake", "brake"], ["drift", "drift"]]) {
  const el = document.getElementById(id);
  el.addEventListener("pointerdown", (e) => { e.preventDefault(); ensureAudio(); touch[key] = true; });
  for (const ev of ["pointerup", "pointerleave", "pointercancel"])
    el.addEventListener(ev, () => { touch[key] = false; });
}
document.getElementById("item").addEventListener("click", () => { ensureAudio(); useItem(); });
addEventListener("keydown", (e) => {
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
  ensureAudio(); keys[e.code] = true;
  if (e.code === "Space") useItem();
  if (e.code === "KeyP" || e.code === "Escape") paused = !paused;
  if (e.code === "KeyR") { reset(); state = "countdown"; syncButtons(); }
  if (e.code === "Enter" && state !== "race") startBtn.click();
});
addEventListener("keyup", (e) => { keys[e.code] = false; });

reset(params.get("scene") || undefined);
let last = performance.now();
function frame(now) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now;
  update(dt);
  render(now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
