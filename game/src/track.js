// track.js - the circuit as geometry: a closed Catmull-Rom spline sampled into
// evenly spaced points with headings, curvature and cumulative length, plus the
// lookup every car uses to know where it is on the lap.

import { TRACK_POINTS, TRACK_WIDTH, SAMPLES_PER_SEGMENT } from './config.js';

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

function buildSamples() {
  const pts = TRACK_POINTS;
  const raw = [];
  for (let i = 0; i < pts.length; i++) {
    const p0 = pts[(i - 1 + pts.length) % pts.length];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % pts.length];
    const p3 = pts[(i + 2) % pts.length];
    for (let s = 0; s < SAMPLES_PER_SEGMENT; s++) {
      const t = s / SAMPLES_PER_SEGMENT;
      raw.push({ x: catmull(p0[0], p1[0], p2[0], p3[0], t), y: catmull(p0[1], p1[1], p2[1], p3[1], t) });
    }
  }
  // Headings and lengths from neighbours, then curvature as heading change per step.
  const n = raw.length;
  let length = 0;
  for (let i = 0; i < n; i++) {
    const a = raw[i];
    const b = raw[(i + 1) % n];
    a.angle = Math.atan2(b.y - a.y, b.x - a.x);
    a.seg = Math.hypot(b.x - a.x, b.y - a.y);
    a.dist = length;
    length += a.seg;
  }
  for (let i = 0; i < n; i++) {
    const prev = raw[(i - 2 + n) % n];
    const next = raw[(i + 2) % n];
    let turn = next.angle - prev.angle;
    while (turn > Math.PI) turn -= Math.PI * 2;
    while (turn < -Math.PI) turn += Math.PI * 2;
    raw[i].curve = Math.abs(turn);
  }
  return { samples: raw, length };
}

const built = buildSamples();
export const SAMPLES = built.samples;
export const TRACK_LENGTH = built.length;
export const SAMPLE_COUNT = SAMPLES.length;

export function sampleAt(index) {
  const n = SAMPLE_COUNT;
  return SAMPLES[((Math.round(index) % n) + n) % n];
}

// The sample nearest to a point, searched in a window around a hint so a car is
// tracked continuously instead of snapping across the circuit where it folds.
export function nearestSample(x, y, hint) {
  const n = SAMPLE_COUNT;
  let best = hint;
  let bestD = Infinity;
  for (let off = -70; off <= 70; off++) {
    const i = (((hint + off) % n) + n) % n;
    const s = SAMPLES[i];
    const d = (s.x - x) * (s.x - x) + (s.y - y) * (s.y - y);
    if (d < bestD) { bestD = d; best = i; }
  }
  const s = SAMPLES[best];
  // Signed sideways distance: positive to the right of the direction of travel.
  const nx = Math.sin(s.angle);
  const ny = -Math.cos(s.angle);
  const lateral = (x - s.x) * nx + (y - s.y) * ny;
  return { index: best, lateral, distance: Math.sqrt(bestD) };
}

export function isOffTrack(lateral) {
  return Math.abs(lateral) > TRACK_WIDTH / 2 - 8;
}

// How hard the road bends in the stretch ahead of a sample: drivers and the AI
// read this to brake before a corner instead of inside it.
export function maxCurveAhead(index, steps) {
  let m = 0;
  for (let i = 0; i < steps; i += 4) {
    const c = sampleAt(index + i).curve;
    if (c > m) m = c;
  }
  return m;
}
