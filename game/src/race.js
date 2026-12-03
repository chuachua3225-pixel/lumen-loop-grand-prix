// race.js - the race as a state machine: title, countdown, running, finished.
// It owns the cars, the clock, lap timing, live positions and the finish, and
// it counts a lap only when a car has travelled the whole spline, so cutting
// across the infield can never fake a lap or a place.

import { Car } from './car.js';
import { aiInput, rubberBand } from './ai.js';
import { PLAYER_DRIVER, RIVALS, RACE_LAPS, COUNTDOWN_SECONDS, START_SAMPLE } from './config.js';
import { SAMPLE_COUNT } from './track.js';

export class Race {
  constructor(sound) {
    this.sound = sound;
    this.reset();
  }

  reset() {
    this.state = 'title';
    this.countdown = COUNTDOWN_SECONDS;
    this.lastCount = 4;
    this.time = 0;
    this.message = '';
    this.messageTime = 0;
    this.skids = [];
    this.smoke = [];
    this.playerLapTimes = [];
    this.currentLapStart = 0;
    this.bestLap = null;
    this.finishPlace = null;
    this.paused = false;
    const grid = [];
    // Starting grid just behind the finish line, two columns, player last-but-one
    // so there is a field to chase from the first corner.
    const order = [RIVALS[0], RIVALS[1], RIVALS[2], PLAYER_DRIVER, RIVALS[3], RIVALS[4]];
    order.forEach((driver, i) => {
      const row = Math.floor(i / 2);
      const col = i % 2;
      const car = new Car(driver, START_SAMPLE - 14 - row * 15, col === 0 ? -19 : 19);
      car.progress = -(14 + row * 15);
      car.lap = 0; // still behind the line: the first crossing starts lap 1's clock
      grid.push(car);
    });
    this.cars = grid;
    this.player = grid.find((c) => c.isPlayer);
    this.updatePositions();
  }

  startRace() {
    if (this.state === 'title' || this.state === 'finished') {
      const keepState = this.state;
      this.reset();
      this.state = 'countdown';
      this.countdown = COUNTDOWN_SECONDS;
      this.lastCount = 4;
      if (keepState === 'finished') this.state = 'countdown';
    }
  }

  updatePositions() {
    const ranked = [...this.cars].sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.progress - a.progress;
    });
    ranked.forEach((car, i) => { car.place = i + 1; });
    this.playerPlace = this.player.place;
    return ranked;
  }

  update(dt, playerInput) {
    if (this.paused) return;
    if (this.state === 'countdown') {
      this.countdown -= dt;
      const count = Math.ceil(this.countdown);
      if (count !== this.lastCount && count >= 0) {
        this.lastCount = count;
        if (this.sound) this.sound.countdownBeep(count === 0);
      }
      if (this.countdown <= 0) {
        this.state = 'running';
        this.time = 0;
        this.currentLapStart = 0;
      }
      return;
    }
    if (this.state !== 'running') return;
    this.time += dt;
    const playerBefore = this.player.lap;
    for (const car of this.cars) {
      if (car.isPlayer) {
        car.update(dt, playerInput);
      } else {
        const topBefore = car.driver.topSpeed;
        car.driver.topSpeed = rubberBand(car, this.player);
        car.update(dt, aiInput(car, this.cars, this.time));
        car.driver.topSpeed = topBefore;
      }
      if (car.drifting && Math.abs(car.speed) > 90) this.addSkid(car);
      if ((car.drifting || car.offTrack) && Math.abs(car.speed) > 120 && Math.random() < 0.5) {
        this.smoke.push({ x: car.x, y: car.y, life: 0.55, max: 0.55, size: 7 + Math.random() * 8 });
      }
      if (!car.finished && car.progress >= RACE_LAPS * SAMPLE_COUNT) {
        car.finished = true;
        car.finishTime = this.time;
        if (car.isPlayer) this.finishRace();
      }
    }
    if (this.player.lap > playerBefore && this.player.lap <= RACE_LAPS) {
      // A lap time is recorded only when a full lap has actually been driven:
      // the 0 -> 1 crossing at the start merely starts the first lap's clock.
      if (playerBefore >= 1) {
        const lapTime = this.time - this.currentLapStart;
        this.playerLapTimes.push(lapTime);
        if (this.bestLap === null || lapTime < this.bestLap) this.bestLap = lapTime;
      }
      this.currentLapStart = this.time;
      if (this.player.lap === RACE_LAPS) {
        this.message = 'FINAL LAP';
        this.messageTime = 2.2;
      } else if (this.player.lap > 1) {
        this.message = 'LAP ' + this.player.lap;
        this.messageTime = 1.6;
      }
    }
    this.messageTime = Math.max(0, this.messageTime - dt);
    for (const p of this.smoke) p.life -= dt;
    this.smoke = this.smoke.filter((p) => p.life > 0);
    for (const s of this.skids) s.alpha -= dt * 0.05;
    this.skids = this.skids.filter((s) => s.alpha > 0.05);
    this.updatePositions();
  }

  addSkid(car) {
    const back = 13;
    const side = 8;
    for (const sgn of [-1, 1]) {
      const wx = car.x - Math.cos(car.angle) * back + Math.sin(car.angle) * side * sgn;
      const wy = car.y - Math.sin(car.angle) * back - Math.cos(car.angle) * side * sgn;
      this.skids.push({ x: wx, y: wy, alpha: 0.5 });
    }
    if (this.skids.length > 700) this.skids.splice(0, this.skids.length - 700);
  }

  finishRace() {
    this.state = 'finished';
    const lastLap = this.time - this.currentLapStart;
    this.playerLapTimes.push(lastLap);
    if (this.bestLap === null || lastLap < this.bestLap) this.bestLap = lastLap;
    this.updatePositions();
    this.finishPlace = this.player.place;
    if (this.sound) this.sound.jingle();
  }

  get playerLapDisplay() {
    return Math.min(RACE_LAPS, Math.max(1, this.player.lap));
  }
}

export function formatTime(seconds) {
  if (seconds === null || seconds === undefined || !isFinite(seconds)) return '--:--.---';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return m + ':' + s.toFixed(3).padStart(6, '0');
}
