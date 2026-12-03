# Lumen Loop Grand Prix

An original top-down racing game for a desktop browser, built for the make.fun
"Make the best racing game" bounty. Three laps, six cars, one coastal circuit
with a hairpin and a chicane.

## Play

```sh
node serve.ts
# open http://localhost:8080
```

Arrow keys or WASD drive, Space drifts, R restarts, P pauses, M toggles sound.
The dashboard shows the lap counter, live position, race and best-lap times and
a big speed readout. A lap only counts when the car has travelled the whole
circuit, and the chequered start/finish line decides the result.

## Layout

- `game/` - the playable game as static files (no build step, no network)
  - `game/src/config.js` - tuning and the driver roster
  - `game/src/track.js` - the circuit spline, samples and progress lookup
  - `game/src/car.js` - car physics, drift, grass and run-off
  - `game/src/ai.js` - rival drivers and the gentle rubber band
  - `game/src/race.js` - race state, lap timing, positions and the finish
  - `game/src/render.js` - track, cars, dashboard and screens
  - `game/src/audio.js` - WebAudio engine, skid, beeps and jingle
  - `game/src/input.js` - keyboard
  - `game/src/shots.js` - deterministic scenes for the screenshots
  - `game/src/main.js` - bootstrap and the game loop
- `main.ts` - the hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json`
- `screenshots/` - real renders of the game in a browser
- `vendor/makefun-game.ts` - the make.fun dossier library, unchanged from the kit

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
