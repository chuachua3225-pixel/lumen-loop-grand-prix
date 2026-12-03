// ai.js - rival drivers: each follows the spline with its own lane offset and
// braking judgement, lifts for the car ahead, and is rubber-banded gently so
// the field stays close for a whole race without ever teleporting.

import { sampleAt, maxCurveAhead } from './track.js';

export function aiInput(car, cars, raceTime) {
  const d = car.driver;
  const lookAhead = 14 + Math.abs(car.speed) * 0.16;
  const targetIndex = car.sampleIndex + lookAhead;
  const s = sampleAt(targetIndex);
  // Lane offset wanders a little with time so rivals do not run in a train.
  const wander = Math.sin(raceTime * 0.35 + car.id * 2.1) * 7;
  const lane = d.lane + wander;
  const nx = Math.sin(s.angle);
  const ny = -Math.cos(s.angle);
  const tx = s.x + nx * lane;
  const ty = s.y + ny * lane;
  let want = Math.atan2(ty - car.y, tx - car.x) - car.angle;
  while (want > Math.PI) want -= Math.PI * 2;
  while (want < -Math.PI) want += Math.PI * 2;
  const input = { up: true, down: false, left: false, right: false, drift: false };
  if (want < -0.045) input.left = true;
  else if (want > 0.045) input.right = true;
  // Brake for the bend ahead: the sharper the coming curve, the lower the entry speed.
  const curve = maxCurveAhead(car.sampleIndex, 64);
  const cornerSpeed = d.topSpeed * Math.max(0.34, 1 - curve * 6.4) * d.skill;
  // A car close ahead caps the speed too, which keeps the pack bunched.
  let aheadGap = Infinity;
  for (const other of cars) {
    if (other === car) continue;
    let gap = other.progress - car.progress;
    if (gap > 0 && gap < aheadGap) aheadGap = gap;
  }
  let target = cornerSpeed;
  if (aheadGap < 26) target = Math.min(target, Math.abs(carsSpeed(cars, car, aheadGap)) * 0.98 + 30);
  if (car.speed > target + 14) {
    input.up = false;
    input.down = car.speed > target + 42;
  }
  // Drift only the long hairpin entry, where the slide reads on screen.
  if (input.down && curve > 0.055 && car.speed > 170) input.drift = true;
  return input;
}

function carsSpeed(cars, self, gapWanted) {
  let best = null;
  let bestGap = Infinity;
  for (const other of cars) {
    if (other === self) continue;
    const gap = other.progress - self.progress;
    if (gap > 0 && gap < bestGap) { bestGap = gap; best = other; }
  }
  return best ? best.speed : self.speed;
}

// Gentle rubber band applied to a rival's top speed for this frame: a rival far
// behind gains a little, one far ahead loses a little, both capped at 4%.
export function rubberBand(car, player) {
  const gapLaps = (player.progress - car.progress) / 588;
  const factor = Math.max(-0.04, Math.min(0.04, gapLaps * 0.05));
  return car.driver.topSpeed * (1 + factor);
}
