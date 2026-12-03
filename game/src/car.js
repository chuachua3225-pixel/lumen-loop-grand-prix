// car.js - one car's arcade physics: throttle, brake, speed-sensitive steering,
// a handbrake drift that lets the nose point inside the slide, grass drag and a
// soft run-off limit. Progress around the lap is tracked here as an unwrapped
// sample count so laps and positions never depend on a single crossing check.

import { SAMPLE_COUNT, nearestSample, isOffTrack, sampleAt } from './track.js';
import { TRACK_WIDTH } from './config.js';

let nextId = 1;

export class Car {
  constructor(driver, startIndex, lateral) {
    this.id = nextId++;
    this.driver = driver;
    this.isPlayer = driver.number === 7;
    const s = sampleAt(startIndex);
    const nx = Math.sin(s.angle);
    const ny = -Math.cos(s.angle);
    this.x = s.x + nx * lateral;
    this.y = s.y + ny * lateral;
    this.angle = s.angle;
    this.speed = 0;
    this.slide = 0; // sideways slip angle added to the heading while drifting
    this.sampleIndex = startIndex;
    this.lateral = lateral;
    this.progress = 0; // samples travelled since the start, unwrapped
    this.lap = 1;
    this.finished = false;
    this.finishTime = null;
    this.drifting = false;
    this.offTrack = false;
    this.scrape = 0; // flashes when the car rubs the run-off edge
    this.steerVis = 0;
  }

  placeAt(index, lateral, speed) {
    const s = sampleAt(index);
    const nx = Math.sin(s.angle);
    const ny = -Math.cos(s.angle);
    this.x = s.x + nx * lateral;
    this.y = s.y + ny * lateral;
    this.angle = s.angle;
    this.speed = speed;
    this.sampleIndex = ((Math.round(index) % SAMPLE_COUNT) + SAMPLE_COUNT) % SAMPLE_COUNT;
    this.lateral = lateral;
  }

  // input: {up, down, left, right, drift} as plain booleans, from a person or the AI.
  update(dt, input) {
    const d = this.driver;
    const steer = (input.left ? -1 : 0) + (input.right ? 1 : 0);
    this.steerVis = steer;
    // Steering bites less as speed rises, so the straights are calm and the
    // corners are taken with the brakes, not with a twitch.
    const speedNorm = Math.min(1, Math.abs(this.speed) / d.topSpeed);
    const steerRate = (1.95 - speedNorm * 0.72) * (input.drift ? 1.45 : 1);
    if (this.speed > 4 || this.speed < -4) {
      this.angle += steer * steerRate * dt * Math.sign(this.speed);
    }
    if (input.up) this.speed += d.accel * dt;
    else if (input.down) this.speed -= (this.speed > 12 ? 300 : 120) * dt;
    else this.speed -= this.speed * 0.32 * dt; // engine braking
    if (input.drift && this.speed > 60) {
      this.drifting = true;
      this.slide += steer * 1.5 * dt;
      this.speed -= this.speed * 0.24 * dt;
    } else {
      this.drifting = false;
      this.slide -= this.slide * Math.min(1, 7.5 * dt);
    }
    this.slide = Math.max(-0.62, Math.min(0.62, this.slide));
    // Grass punishes a wide line hard enough that braking for the corner wins.
    this.offTrack = isOffTrack(this.lateral);
    if (this.offTrack) {
      this.speed -= this.speed * 1.55 * dt;
      if (Math.abs(this.speed) > 130) this.scrape = 1;
    }
    const runOff = TRACK_WIDTH / 2 + 64;
    if (Math.abs(this.lateral) > runOff) {
      // Soft wall at the edge of the run-off: push back toward the road, scrub speed.
      const s = sampleAt(this.sampleIndex);
      const push = (Math.abs(this.lateral) - runOff) * 2.4 * dt * 60 * 0.016;
      const nx = Math.sin(s.angle);
      const ny = -Math.cos(s.angle);
      const dir = this.lateral > 0 ? -1 : 1;
      this.x += nx * dir * push;
      this.y += ny * dir * push;
      this.speed *= (1 - 1.6 * dt);
      this.scrape = 1;
    }
    this.scrape = Math.max(0, this.scrape - dt * 2.4);
    const maxRev = -68;
    this.speed = Math.max(maxRev, Math.min(d.topSpeed, this.speed));
    const moveAngle = this.angle + this.slide * 0.72;
    this.x += Math.cos(moveAngle) * this.speed * dt;
    this.y += Math.sin(moveAngle) * this.speed * dt;
    // Track where the car is on the lap.
    const near = nearestSample(this.x, this.y, this.sampleIndex);
    let delta = near.index - this.sampleIndex;
    if (delta > SAMPLE_COUNT / 2) delta -= SAMPLE_COUNT;
    if (delta < -SAMPLE_COUNT / 2) delta += SAMPLE_COUNT;
    this.progress += delta;
    this.sampleIndex = near.index;
    this.lateral = near.lateral;
    this.lap = Math.floor(this.progress / SAMPLE_COUNT) + 1;
  }

  get speedKmh() {
    return Math.abs(Math.round(this.speed * 0.62));
  }
}
