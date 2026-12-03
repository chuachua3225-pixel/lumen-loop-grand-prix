// main.js - bootstrap: canvas, the fixed-step game loop, and the wiring between
// input, sound, race and renderer. Lumen Loop Grand Prix, an original game.

import { VIEW } from './config.js';
import { Race } from './race.js';
import { Sound } from './audio.js';
import { bindInput, keys, onAction } from './input.js';
import { draw } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const sound = new Sound();
const race = new Race(sound);
let muted = false;

bindInput(window);
onAction('start', () => {
  sound.start();
  if (race.state === 'title') race.startRace();
});
onAction('restart', () => {
  sound.start();
  race.reset();
  race.startRace();
});
onAction('pause', () => {
  if (race.state === 'running' || race.state === 'countdown') race.paused = !race.paused;
});
onAction('mute', () => { muted = sound.toggleMute(); });
canvas.addEventListener('pointerdown', () => {
  sound.start();
  if (race.state === 'title') race.startRace();
});

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) applyShot(race, shot);

const status = document.getElementById('status');
let last = performance.now();
let lastStatus = '';

function frame(now) {
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.05) dt = 0.05;
  if (!shot) {
    race.update(dt, keys);
    if (race.state === 'running') {
      sound.setEngine(Math.abs(race.player.speed) / race.player.driver.topSpeed, race.player.drifting);
    } else if (race.state === 'countdown') {
      sound.setEngine(0.25 + Math.random() * 0.05, false);
    } else {
      sound.setEngine(0, false);
    }
  }
  draw(ctx, race, muted);
  const text = race.state + ' lap ' + race.playerLapDisplay + ' place ' + race.playerPlace + ' speed ' + race.player.speedKmh;
  if (text !== lastStatus) {
    lastStatus = text;
    if (status) status.textContent = text;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__lumenLoopReady = true;
