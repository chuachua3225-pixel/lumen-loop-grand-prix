// input.js - keyboard state for the player car and the race controls.

export const keys = {
  up: false, down: false, left: false, right: false, drift: false,
};

const HANDLED = new Set([
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space',
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyR', 'KeyP', 'KeyM', 'Enter', 'ShiftLeft', 'ShiftRight',
]);

const listeners = { start: [], restart: [], pause: [], mute: [] };

export function onAction(name, fn) {
  listeners[name].push(fn);
}

function fire(name) {
  for (const fn of listeners[name]) fn();
}

function apply(code, down) {
  if (code === 'ArrowUp' || code === 'KeyW') keys.up = down;
  else if (code === 'ArrowDown' || code === 'KeyS') keys.down = down;
  else if (code === 'ArrowLeft' || code === 'KeyA') keys.left = down;
  else if (code === 'ArrowRight' || code === 'KeyD') keys.right = down;
  else if (code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight') keys.drift = down;
}

export function bindInput(target) {
  target.addEventListener('keydown', (ev) => {
    if (HANDLED.has(ev.code)) ev.preventDefault();
    if (ev.repeat) return;
    apply(ev.code, true);
    if (ev.code === 'Enter') fire('start');
    else if (ev.code === 'KeyR') fire('restart');
    else if (ev.code === 'KeyP') fire('pause');
    else if (ev.code === 'KeyM') fire('mute');
  });
  target.addEventListener('keyup', (ev) => apply(ev.code, false));
  target.addEventListener('blur', () => {
    keys.up = keys.down = keys.left = keys.right = keys.drift = false;
  });
}
