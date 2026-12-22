import test from "node:test";
import assert from "node:assert/strict";
import {
  buildTrack, trackLength, wrapZ, segAt, rankRacers, positionOf,
  crossLine, rollItem, driftBoost, speedStep, aiTargetSpeed,
  formatTime, ordinal, MAX_SPEED, TOTAL_LAPS,
} from "../game/src/logic.js";

const segs = buildTrack();
const LEN = trackLength(segs);

test("track is a closed loop with curves, hills and a start straight", () => {
  assert.ok(segs.length > 300);
  assert.ok(segs.some((s) => Math.abs(s.curve) > 2));
  assert.ok(segs.some((s) => s.worldY > 100));
  assert.equal(segs[0].kind, "start");
  assert.equal(segAt(segs, -1).index, segs.length - 1);
  assert.equal(wrapZ(LEN + 5, LEN), 5);
});

test("ranking follows lap then track position", () => {
  const a = { lap: 2, z: 100 }, b = { lap: 1, z: LEN - 100 }, d = { lap: 2, z: 5000 };
  assert.deepEqual(rankRacers([a, b, d], LEN), [d, a, b]);
  assert.equal(positionOf([a, b, d], a, LEN), 2);
});

test("lap only counts after the halfway checkpoint", () => {
  assert.equal(crossLine(LEN * 0.9, LEN * 0.05, LEN, false).lap, false);
  assert.equal(crossLine(LEN * 0.9, LEN * 0.05, LEN, true).lap, true);
  assert.equal(crossLine(LEN * 0.4, LEN * 0.6, LEN, false).checkpoint, true);
  assert.equal(crossLine(100, 200, LEN, false).lap, false);
});

test("item roll is position-aware and always valid", () => {
  for (const p of [1, 2, 4, 6, 8]) {
    for (let i = 0; i < 40; i++) {
      const item = rollItem(() => i / 40, p);
      assert.ok(["ember", "shield", "peel", "star"].includes(item));
    }
  }
  assert.equal(rollItem(() => 0.1, 8), "star");
  assert.equal(rollItem(() => 0.1, 1), "peel");
});

test("drift charge tiers", () => {
  assert.equal(driftBoost(0.4).tier, 0);
  assert.equal(driftBoost(0.9).tier, 1);
  assert.equal(driftBoost(1.7).tier, 2);
});

test("speed model: accel, brake, offroad cap, spin cap, boost top", () => {
  assert.ok(speedStep(0, { accel: true }, 1) > 0);
  assert.equal(speedStep(100, { brake: true }, 1), 0);
  assert.ok(speedStep(MAX_SPEED, { accel: true, offroad: true }, 1) < MAX_SPEED * 0.5);
  assert.ok(speedStep(MAX_SPEED, { accel: true, spin: 1 }, 0.1) <= MAX_SPEED * 0.18 + 1);
  assert.ok(speedStep(MAX_SPEED, { accel: true, boost: true }, 1) > MAX_SPEED);
  assert.ok(speedStep(MAX_SPEED * 2, { accel: true }, 0.01) <= MAX_SPEED);
});

test("AI rubber-banding is bounded", () => {
  const behind = aiTargetSpeed(0.93, 1e9, 1);
  const ahead = aiTargetSpeed(0.93, -1e9, 1);
  assert.ok(behind > ahead);
  assert.ok(behind <= MAX_SPEED * 0.99);
  assert.ok(ahead >= MAX_SPEED * 0.88);
});

test("formatting helpers", () => {
  assert.equal(formatTime(118420), "1:58.420");
  assert.equal(formatTime(Infinity), "--:--.---");
  assert.equal(ordinal(1), "1st");
  assert.equal(ordinal(2), "2nd");
  assert.equal(ordinal(3), "3rd");
  assert.equal(ordinal(8), "8th");
  assert.equal(TOTAL_LAPS, 3);
});
