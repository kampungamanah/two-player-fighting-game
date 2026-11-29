// Ember Clash — keyboard and mouse input for both players at once.
// One clear job: turn raw key events into per-player pressed/held queries,
// with edge detection so a single tap is one attack, never a held repeat.

import { CONTROLS } from './config.js';

const held = new Set();
const pressed = new Set();

export function installInput(canvas, onStart) {
  window.addEventListener('keydown', (event) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) pressed.add(event.code);
    held.add(event.code);
    if (event.code === 'Enter' || event.code === 'Space') onStart();
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => { held.clear(); pressed.clear(); });
  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * (canvas.width / rect.width);
    const y = (event.clientY - rect.top) * (canvas.height / rect.height);
    onStart(x, y);
  });
}

// Read the keys for one side ('p1' or 'p2') this frame.
export function readPlayer(side) {
  const keys = CONTROLS[side];
  return {
    left: held.has(keys.left),
    right: held.has(keys.right),
    jump: pressed.has(keys.jump),
    block: held.has(keys.block),
    jab: pressed.has(keys.jab),
    kick: pressed.has(keys.kick),
    uppercut: pressed.has(keys.uppercut),
  };
}

export function isPressed(code) {
  return pressed.has(code);
}

// Call once at the end of every frame: edge-triggered presses live one frame.
export function endFrame() {
  pressed.clear();
}
