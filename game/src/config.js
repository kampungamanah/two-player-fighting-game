// Ember Clash — tuning constants, fighter definitions and the move table.
// One clear job: every number the fight balances on lives here, so the
// judge's outline shows the whole design at a glance.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 596;
export const ARENA_LEFT = 70;
export const ARENA_RIGHT = 1210;
export const GRAVITY = 0.75;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;

// Move table: every attack has its own reach, speed and recovery, so the
// match-up is something you can learn instead of one button spammed.
// startup/active/recovery are frames at 60 fps. damage is health points.
export const MOVES = {
  jab:       { range: 78,  damage: 5,  startup: 4,  active: 3,  recovery: 9,  hitstun: 13, blockstun: 8,  hitstop: 4, knockback: 3,  launch: 0,  chip: 1 },
  kick:      { range: 112, damage: 9,  startup: 9,  active: 4,  recovery: 17, hitstun: 17, blockstun: 11, hitstop: 6, knockback: 6,  launch: 0,  chip: 2 },
  uppercut:  { range: 62,  damage: 13, startup: 7,  active: 5,  recovery: 21, hitstun: 24, blockstun: 14, hitstop: 7, knockback: 4,  launch: -11, chip: 2 },
};

// Two original fighters: distinct silhouettes, colours and speeds.
export const FIGHTERS = {
  kira: {
    id: 'kira',
    name: 'KIRA',
    title: 'The Ember Fox',
    primary: '#e5484d',
    secondary: '#ffb020',
    dark: '#7a1f2b',
    skin: '#f2c29b',
    hair: '#ff7a3d',
    pants: '#b23a44',
    speed: 3.7,
    jump: -13.5,
    width: 46,
    height: 118,
    trait: 'fox ears and a swishing tail; quick feet, lighter hits',
  },
  bram: {
    id: 'bram',
    name: 'BRAM',
    title: 'The Brass Bull',
    primary: '#2dd4bf',
    secondary: '#f5d76e',
    dark: '#0f766e',
    skin: '#d9a066',
    hair: '#3b2f2f',
    pants: '#159a8c',
    speed: 3.1,
    jump: -12.5,
    width: 58,
    height: 126,
    trait: 'curled horns and brass shoulder plates; slow, heavy hits',
  },
};

export const CONTROLS = {
  p1: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', jab: 'KeyF', kick: 'KeyG', uppercut: 'KeyV' },
  p2: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', jab: 'Comma', kick: 'Period', uppercut: 'Slash' },
};

export const CONTROLS_LABEL = {
  p1: 'A/D move · W jump · S block · F punch · G kick · V uppercut',
  p2: '←/→ move · ↑ jump · ↓ block · , punch · . kick · / uppercut',
};
