// shots.js - deterministic scenes for the maker's own screenshots, reached with
// ?shot=start|play|chase|end. Each scene places real cars on the real track with
// a real dashboard, so a still frame shows the game exactly as it plays.

import { SAMPLE_COUNT } from './track.js';
import { START_SAMPLE } from './config.js';

// progress here is measured in samples travelled from the start/finish line,
// exactly as the race itself counts it; placeAt needs the raw spline index.
function setCar(race, driverIndex, progress, lateral, speed, slide) {
  const car = race.cars[driverIndex];
  car.placeAt(START_SAMPLE + progress, lateral, speed);
  car.progress = progress;
  car.lap = Math.floor(progress / SAMPLE_COUNT) + 1;
  car.slide = slide || 0;
  car.drifting = !!slide;
  car.angle += car.slide * 0.4;
  return car;
}

export function applyShot(race, name) {
  const L = SAMPLE_COUNT;
  if (name === 'start') {
    race.state = 'title';
    return;
  }
  if (name === 'play') {
    // Lap 2, the player drifting out of the top chicane, two rivals in reach.
    race.state = 'running';
    race.time = 24.61;
    race.bestLap = 15.208;
    race.playerLapTimes = [15.208];
    race.currentLapStart = 15.208;
    setCar(race, 3, L + 352, -10, 228, 0.34); // player (grid index 3)
    setCar(race, 0, L + 386, 14, 236, 0);
    setCar(race, 1, L + 318, 20, 214, 0.18);
    setCar(race, 2, L + 402, -24, 240, 0);
    setCar(race, 4, L + 285, -2, 205, 0);
    setCar(race, 5, L + 250, 16, 198, 0);
    for (let i = 0; i < 26; i++) {
      const p = race.player;
      race.skids.push({ x: p.x - i * 3.1, y: p.y + i * 1.15, alpha: 0.5 - i * 0.012 });
    }
    race.smoke.push(
      { x: race.player.x - 16, y: race.player.y + 8, life: 0.5, max: 0.55, size: 13 },
      { x: race.player.x - 30, y: race.player.y + 14, life: 0.4, max: 0.55, size: 18 },
    );
    race.updatePositions();
    return;
  }
  if (name === 'chase') {
    // Lap 1, the whole field streaming down to the finish line on the home straight.
    race.state = 'running';
    race.time = 12.84;
    setCar(race, 3, 545, -14, 292, 0);
    setCar(race, 0, 562, 12, 300, 0);
    setCar(race, 1, 528, 18, 284, 0);
    setCar(race, 2, 570, -22, 304, 0);
    setCar(race, 4, 512, -6, 276, 0);
    setCar(race, 5, 496, 14, 268, 0);
    race.updatePositions();
    return;
  }
  if (name === 'end') {
    // The player has just crossed the line to finish second; the panel tells the story.
    race.state = 'running';
    race.time = 46.904;
    race.playerLapTimes = [15.208, 15.631];
    race.currentLapStart = 30.839;
    setCar(race, 3, 3 * L + 18, -8, 246, 0);
    setCar(race, 0, 3 * L + 60, 15, 252, 0);
    setCar(race, 1, 3 * L - 120, 18, 238, 0);
    setCar(race, 2, 2 * L + 520, -16, 230, 0);
    setCar(race, 4, 2 * L + 470, 6, 222, 0);
    setCar(race, 5, 2 * L + 415, -20, 214, 0);
    race.bestLap = 15.208;
    race.player.finished = true;
    race.player.finishTime = race.time;
    race.cars[0].finished = true;
    race.cars[0].finishTime = 45.512;
    race.finishRace();
    return;
  }
  race.state = 'title';
}
