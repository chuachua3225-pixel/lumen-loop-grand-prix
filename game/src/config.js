// config.js - Lumen Loop Grand Prix: every tuning number and the roster in one place.

export const VIEW = { width: 1280, height: 720 };

export const RACE_LAPS = 3;
export const COUNTDOWN_SECONDS = 3.2;

// The circuit's centre line, driven clockwise on screen. The points make a shape a
// viewer remembers: a long bottom straight, a climbing right-hand hairpin, a fast
// chicane across the top and a tight left loop back down to the start.
export const TRACK_POINTS = [
  [250, 545], [430, 578], [630, 552], [815, 585], [985, 540], [1105, 430],
  [1115, 285], [985, 205], [845, 245], [705, 165], [545, 235], [385, 175],
  [235, 250], [160, 385],
];
export const TRACK_WIDTH = 98;
export const SAMPLES_PER_SEGMENT = 42;
// The start/finish line sits on the bottom straight, this many samples along
// the spline; every lap and progress figure is measured from here.
export const START_SAMPLE = 30;

// Speed is kept in px/s inside the physics; the dash reads km/h through this scale.
export const KMH_PER_PX = 0.62;

export const PLAYER_DRIVER = {
  name: 'YOU', number: 7, color: '#12b5a5', accent: '#ffffff', topSpeed: 342, accel: 205,
};

// Five rivals, told apart by silhouette and paint: a long-nose gold car, a wide
// crimson car, a violet wedge, a lime hatch and a white-blue classic.
export const RIVALS = [
  { name: 'MIRA', number: 3, color: '#e8a812', accent: '#231a04', topSpeed: 336, accel: 196, skill: 0.97, lane: -18, shape: 'long' },
  { name: 'BORO', number: 11, color: '#d63a2f', accent: '#ffffff', topSpeed: 330, accel: 202, skill: 0.94, lane: 16, shape: 'wide' },
  { name: 'VESK', number: 5, color: '#7a4fd0', accent: '#ffe45e', topSpeed: 338, accel: 190, skill: 0.95, lane: -6, shape: 'wedge' },
  { name: 'PIP', number: 21, color: '#7ec850', accent: '#12300a', topSpeed: 326, accel: 208, skill: 0.92, lane: 22, shape: 'hatch' },
  { name: 'ANA', number: 9, color: '#eef1f4', accent: '#2050c8', topSpeed: 333, accel: 194, skill: 0.93, lane: 4, shape: 'classic' },
];

export const RACE_TITLE = 'LUMEN LOOP';
export const RACE_SUBTITLE = 'GRAND PRIX - 3 LAPS - 6 CARS';
