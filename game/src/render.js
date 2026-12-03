// render.js - everything the player sees: the painted circuit, the cars with
// their different silhouettes, skid marks and smoke, the dashboard (lap, place,
// speed, times) and the title, countdown and finish screens.

import { SAMPLES, SAMPLE_COUNT, sampleAt } from './track.js';
import { TRACK_WIDTH, RACE_LAPS, VIEW, RACE_TITLE, RACE_SUBTITLE, START_SAMPLE } from './config.js';
import { formatTime } from './race.js';

let scenery = null;

function buildScenery() {
  const c = document.createElement('canvas');
  c.width = VIEW.width;
  c.height = VIEW.height;
  const g = c.getContext('2d');
  // Mown grass: alternating diagonal bands in two greens.
  g.fillStyle = '#3f7d33';
  g.fillRect(0, 0, VIEW.width, VIEW.height);
  g.save();
  g.beginPath();
  g.rect(0, 0, VIEW.width, VIEW.height);
  g.clip();
  g.rotate(-0.35);
  g.fillStyle = '#478a39';
  for (let x = -500; x < 1900; x += 92) g.fillRect(x, -500, 46, 1900);
  g.restore();
  // A lake in the top-left infield corner and a sand trap by the hairpin.
  g.fillStyle = '#2e6fb7';
  g.beginPath();
  g.ellipse(120, 92, 105, 52, -0.2, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#57a0dd';
  g.beginPath();
  g.ellipse(105, 82, 72, 32, -0.2, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#d9c27a';
  g.beginPath();
  g.ellipse(1185, 130, 62, 40, 0.4, 0, Math.PI * 2);
  g.fill();
  // Trees: dark green blobs with a lighter crown, placed clear of the road.
  const trees = [
    [70, 620], [180, 660], [330, 640], [520, 660], [760, 660], [960, 650], [1210, 620],
    [640, 90], [760, 110], [430, 110], [300, 90], [1150, 480], [90, 470], [560, 420],
    [700, 400], [880, 420], [480, 330], [1010, 330], [180, 120],
  ];
  for (const [x, y] of trees) {
    g.fillStyle = '#2c5c26';
    g.beginPath(); g.arc(x, y, 17, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#3a742f';
    g.beginPath(); g.arc(x - 4, y - 5, 11, 0, Math.PI * 2); g.fill();
  }
  // Grandstand along the bottom straight, with a dotted crowd and its name
  // painted on the roof band, clear of the track above it.
  g.fillStyle = '#5a4632';
  g.fillRect(300, 660, 430, 48);
  g.fillStyle = '#7a6248';
  g.fillRect(300, 650, 430, 14);
  const crowd = ['#e8e3d8', '#c84f43', '#e8c832', '#4f74c8', '#e88ec8', '#7ec850'];
  for (let i = 0; i < 260; i++) {
    g.fillStyle = crowd[i % crowd.length];
    g.fillRect(308 + (i * 37) % 414, 668 + (i * 13) % 34, 4, 4);
  }
  g.fillStyle = '#ffffff';
  g.font = 'bold 11px system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillText('LUMEN LOOP', 515, 660);
  return c;
}

function trackPath(ctx) {
  ctx.beginPath();
  for (let i = 0; i <= SAMPLE_COUNT; i++) {
    const s = SAMPLES[i % SAMPLE_COUNT];
    if (i === 0) ctx.moveTo(s.x, s.y);
    else ctx.lineTo(s.x, s.y);
  }
  ctx.closePath();
}

function drawTrack(ctx) {
  // Kerbs first: alternating red and white segments under the asphalt edge.
  const segLen = 6;
  for (let i = 0; i < SAMPLE_COUNT; i += segLen) {
    const a = SAMPLES[i];
    const b = SAMPLES[Math.min(i + segLen, SAMPLE_COUNT - 1)];
    ctx.strokeStyle = (i / segLen) % 2 === 0 ? '#d8402f' : '#f2f0ea';
    ctx.lineWidth = TRACK_WIDTH + 16;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.lineJoin = 'round';
  trackPath(ctx);
  ctx.strokeStyle = '#33373d';
  ctx.lineWidth = TRACK_WIDTH;
  ctx.stroke();
  trackPath(ctx);
  ctx.strokeStyle = '#3d4148';
  ctx.lineWidth = TRACK_WIDTH - 14;
  ctx.stroke();
  // Edge lines and a dashed centre line.
  for (const off of [-1, 1]) {
    ctx.beginPath();
    for (let i = 0; i <= SAMPLE_COUNT; i += 2) {
      const s = SAMPLES[i % SAMPLE_COUNT];
      const x = s.x + Math.sin(s.angle) * (TRACK_WIDTH / 2 - 5) * off;
      const y = s.y - Math.cos(s.angle) * (TRACK_WIDTH / 2 - 5) * off;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.strokeStyle = 'rgba(245,245,240,0.85)';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.setLineDash([16, 22]);
  trackPath(ctx);
  ctx.strokeStyle = 'rgba(255,214,64,0.5)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.setLineDash([]);
  drawStartLine(ctx);
  drawGantry(ctx);
  // Orange cones marking the hairpin apex.
  ctx.fillStyle = '#e86a17';
  for (const idx of [248, 262, 276]) {
    const s = sampleAt(idx);
    const x = s.x + Math.sin(s.angle) * (TRACK_WIDTH / 2 + 13);
    const y = s.y - Math.cos(s.angle) * (TRACK_WIDTH / 2 + 13);
    ctx.beginPath();
    ctx.moveTo(x, y - 7); ctx.lineTo(x + 5, y + 5); ctx.lineTo(x - 5, y + 5);
    ctx.closePath(); ctx.fill();
  }
}

function drawStartLine(ctx) {
  const s = sampleAt(START_SAMPLE);
  const nx = Math.sin(s.angle);
  const ny = -Math.cos(s.angle);
  const rows = 2;
  const cols = 8;
  const cellW = TRACK_WIDTH / cols;
  const cellL = 9;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const along = (r - rows / 2) * cellL;
      const side = -TRACK_WIDTH / 2 + col * cellW;
      const cx = s.x + Math.cos(s.angle) * along + nx * side;
      const cy = s.y + Math.sin(s.angle) * along + ny * side;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(s.angle);
      ctx.fillStyle = (r + col) % 2 === 0 ? '#f5f5f2' : '#15161a';
      ctx.fillRect(-cellL / 2, -cellW / 2, cellL, cellW);
      ctx.restore();
    }
  }
}

function drawGantry(ctx) {
  // The gantry stands a little before the line so it never hides the chequers.
  const s = sampleAt(START_SAMPLE - 17);
  const nx = Math.sin(s.angle);
  const ny = -Math.cos(s.angle);
  const half = TRACK_WIDTH / 2 + 16;
  const x1 = s.x + nx * half, y1 = s.y + ny * half;
  const x2 = s.x - nx * half, y2 = s.y - ny * half;
  ctx.strokeStyle = '#20242c';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.fillStyle = '#101319';
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  ctx.save();
  ctx.translate(mx, my);
  ctx.rotate(s.angle + Math.PI / 2);
  ctx.fillRect(-58, -13, 116, 26);
  ctx.fillStyle = '#ffd740';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('START', 0, 1);
  ctx.restore();
}

function drawCar(ctx, car) {
  const d = car.driver;
  ctx.save();
  ctx.translate(car.x, car.y);
  // Shadow first, unrotated with the slide so the car reads as sitting on the road.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(3, 5, 24, 13, car.angle, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(car.angle + car.slide * 0.35);
  const shape = d.shape || 'player';
  let len = 44, wid = 21;
  if (shape === 'long') { len = 50; wid = 19; }
  if (shape === 'wide') { len = 40; wid = 25; }
  if (shape === 'wedge') { len = 46; wid = 20; }
  if (shape === 'hatch') { len = 38; wid = 21; }
  // Tyres.
  ctx.fillStyle = '#101114';
  for (const [tx, ty] of [[len / 2 - 9, -wid / 2], [len / 2 - 9, wid / 2], [-len / 2 + 8, -wid / 2], [-len / 2 + 8, wid / 2]]) {
    ctx.save();
    ctx.translate(tx, ty);
    if (Math.abs(ty) > 0 && tx > 0) ctx.rotate(car.steerVis * 0.32);
    ctx.fillRect(-5, -3, 10, 6);
    ctx.restore();
  }
  // Body.
  ctx.fillStyle = d.color;
  ctx.beginPath();
  if (shape === 'wedge') {
    ctx.moveTo(len / 2 + 4, 0); ctx.lineTo(-len / 2, -wid / 2); ctx.lineTo(-len / 2, wid / 2); ctx.closePath();
  } else {
    ctx.roundRect(-len / 2, -wid / 2, len, wid, 7);
  }
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Nose stripe and accent.
  ctx.fillStyle = d.accent;
  ctx.fillRect(len / 2 - 13, -3, 11, 6);
  // Cockpit.
  ctx.fillStyle = '#1b2432';
  ctx.beginPath();
  ctx.roundRect(-6, -wid / 2 + 4, 15, wid - 8, 5);
  ctx.fill();
  ctx.fillStyle = '#9fd8ef';
  ctx.fillRect(3, -wid / 2 + 6, 4, wid - 12);
  // Rear wing.
  ctx.fillStyle = d.accent;
  ctx.fillRect(-len / 2 - 2, -wid / 2 - 2, 5, wid + 4);
  // Number roundel.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(-13, 0, 6.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#15161a';
  ctx.font = 'bold 9px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(d.number), -13, 0.5);
  ctx.restore();
  // Scrape sparks: a bright tick at the rubbing side.
  if (car.scrape > 0.3) {
    ctx.fillStyle = '#ffcf4d';
    ctx.beginPath();
    ctx.arc(car.x + (Math.random() - 0.5) * 22, car.y + (Math.random() - 0.5) * 22, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  if (car.isPlayer) {
    // A soft marker ring so the player's car is never lost in the pack.
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(car.x, car.y, 31, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawHud(ctx, race, muted) {
  ctx.fillStyle = 'rgba(10,14,20,0.88)';
  ctx.fillRect(0, 0, VIEW.width, 64);
  ctx.fillStyle = '#ffd740';
  ctx.fillRect(0, 64, VIEW.width, 3);
  ctx.textBaseline = 'middle';
  // Lap counter.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LAP ' + race.playerLapDisplay + '/' + RACE_LAPS, 22, 34);
  // Live place.
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('POS ' + race.playerPlace + '/6', 400, 34);
  // Race clock and best lap.
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillStyle = '#cfe3ef';
  ctx.fillText('TIME ' + formatTime(race.time), 640, 24);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('BEST ' + formatTime(race.bestLap), 640, 47);
  // Speed readout, the biggest number on the dash.
  const kmh = race.player.speedKmh;
  ctx.textAlign = 'right';
  ctx.fillStyle = kmh > 180 ? '#ff9d5c' : '#ffffff';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText(String(kmh), 1150, 34);
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillStyle = '#cfe3ef';
  ctx.fillText('km/h', 1248, 38);
  // Speed bar under the number.
  ctx.fillStyle = '#2a3442';
  ctx.fillRect(1010, 56, 238, 5);
  ctx.fillStyle = '#ffd740';
  ctx.fillRect(1010, 56, 238 * Math.min(1, kmh / 215), 5);
  if (muted) {
    ctx.textAlign = 'left';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillStyle = '#8fa6b8';
    ctx.fillText('MUTED (M)', 22, 78);
  }
  if (race.player.offTrack && race.state === 'running') {
    ctx.textAlign = 'center';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillStyle = '#ffb0a0';
    ctx.fillText('OFF TRACK - SLOW!', 640, 84);
  }
}

function panel(ctx, w, h) {
  const x = (VIEW.width - w) / 2;
  const y = (VIEW.height - h) / 2;
  ctx.fillStyle = 'rgba(8,12,18,0.86)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = '#ffd740';
  ctx.lineWidth = 3;
  ctx.stroke();
  return { x, y };
}

function drawTitle(ctx, race) {
  drawWorld(ctx, race);
  ctx.fillStyle = 'rgba(6,10,16,0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const { x, y } = panel(ctx, 620, 430);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd740';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText(RACE_TITLE, VIEW.width / 2, y + 78);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(RACE_SUBTITLE, VIEW.width / 2, y + 122);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = '#cfe3ef';
  ctx.fillText('Out-brake five rivals on a coastal circuit of', VIEW.width / 2, y + 168);
  ctx.fillText('one hairpin, one chicane and a long home straight.', VIEW.width / 2, y + 194);
  ctx.fillText('Grass is slow. The kerbs are not. Finish 3 laps', VIEW.width / 2, y + 220);
  ctx.fillText('ahead of the pack - the line only counts a full lap.', VIEW.width / 2, y + 246);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText('ARROWS / WASD  drive      SPACE  drift', VIEW.width / 2, y + 292);
  ctx.fillText('R  restart      P  pause      M  sound', VIEW.width / 2, y + 322);
  ctx.fillStyle = '#ffd740';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('PRESS ENTER TO RACE', VIEW.width / 2, y + 378);
  void x;
}

function drawFinish(ctx, race) {
  const { y } = panel(ctx, 560, 400);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd740';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('FINISH!', VIEW.width / 2, y + 52);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 74px system-ui, sans-serif';
  const place = race.finishPlace || race.playerPlace;
  ctx.fillText('P' + place + '  / 6', VIEW.width / 2, y + 128);
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillStyle = '#cfe3ef';
  ctx.fillText('TOTAL  ' + formatTime(race.time), VIEW.width / 2, y + 182);
  ctx.fillText('BEST LAP  ' + formatTime(race.bestLap), VIEW.width / 2, y + 216);
  ctx.font = '16px system-ui, sans-serif';
  race.playerLapTimes.forEach((t, i) => {
    ctx.fillText('LAP ' + (i + 1) + '   ' + formatTime(t), VIEW.width / 2, y + 252 + i * 24);
  });
  ctx.fillStyle = '#ffd740';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('PRESS R TO RACE AGAIN', VIEW.width / 2, y + 360);
}

function drawWorld(ctx, race) {
  if (!scenery) scenery = buildScenery();
  ctx.drawImage(scenery, 0, 0);
  drawTrack(ctx);
  // Skid marks under the cars.
  ctx.fillStyle = '#191b1f';
  for (const s of race.skids) {
    ctx.globalAlpha = s.alpha;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const ranked = [...race.cars].sort((a, b) => a.y - b.y);
  for (const car of ranked) drawCar(ctx, car);
  // Smoke above the cars so a drift reads even in a still frame.
  for (const p of race.smoke) {
    ctx.globalAlpha = (p.life / p.max) * 0.5;
    ctx.fillStyle = '#e8e8e8';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size + (p.max - p.life) * 22, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function draw(ctx, race, muted) {
  drawWorld(ctx, race);
  drawHud(ctx, race, muted);
  if (race.state === 'title') drawTitle(ctx, race);
  else if (race.state === 'countdown') {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(8,12,18,0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#ffd740';
    ctx.font = 'bold 130px system-ui, sans-serif';
    const n = Math.ceil(race.countdown);
    ctx.fillText(n > 0 ? String(n) : 'GO!', VIEW.width / 2, VIEW.height / 2);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('LUMEN LOOP GRAND PRIX - 3 LAPS', VIEW.width / 2, VIEW.height / 2 + 92);
  } else if (race.state === 'finished') {
    drawFinish(ctx, race);
  } else if (race.state === 'running' && race.messageTime > 0 && race.message) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd740';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillText(race.message, VIEW.width / 2, 118);
  }
  if (race.paused) {
    ctx.fillStyle = 'rgba(8,12,18,0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2);
  }
}
