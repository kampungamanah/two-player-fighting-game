// Ember Clash — one fighter: movement, attacks, blocking, damage.
// One clear job: the fighting state machine. Rendering lives in render.js,
// the round flow lives in main.js; this file only decides what a fighter does.

import { ARENA_LEFT, ARENA_RIGHT, GRAVITY, GROUND_Y, MOVES } from './config.js';
import { sfx } from './audio.js';

export class Fighter {
  constructor(def, x, facing) {
    this.def = def;
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 = faces right, -1 = faces left
    this.hp = 100;
    this.state = 'idle'; // idle | walk | jump | attack | block | hit | ko | win
    this.stateFrame = 0;
    this.move = null; // active move key: jab | kick | uppercut
    this.moveHasHit = false;
    this.grounded = true;
    this.roundsWon = 0;
    this.flash = 0; // white hit-flash frames
    this.walkCycle = 0;
  }

  get width() { return this.def.width; }
  get height() { return this.def.height; }

  get busy() {
    return this.state === 'attack' || this.state === 'hit' || this.state === 'ko';
  }

  // Front edge of the fighter, used for range checks.
  frontX() { return this.x + (this.facing * this.width) / 2; }

  startAttack(moveKey) {
    if (this.busy || !this.grounded) return false;
    this.move = moveKey;
    this.state = 'attack';
    this.stateFrame = 0;
    this.moveHasHit = false;
    if (moveKey === 'jab') sfx.jab();
    else if (moveKey === 'kick') sfx.kick();
    else sfx.uppercut();
    return true;
  }

  startBlock() {
    if (this.busy || !this.grounded) return;
    this.state = 'block';
    this.stateFrame = 0;
  }

  jump() {
    if (!this.grounded || this.busy) return;
    this.vy = this.def.jump;
    this.grounded = false;
    this.state = 'jump';
    sfx.jump();
  }

  // Damage from an opponent's move. Returns 'hit' | 'blocked' | 'ko'.
  takeHit(moveKey, attacker) {
    const move = MOVES[moveKey];
    const blocking = this.state === 'block' && this.isFacing(attacker);
    if (blocking) {
      this.hp = Math.max(0, this.hp - move.chip);
      this.state = 'hit';
      this.stateFrame = 0;
      this.hitstunLeft = move.blockstun;
      this.blockedLast = true;
      this.vx = attacker.facing * 1.5;
      sfx.block();
      return 'blocked';
    }
    this.hp = Math.max(0, this.hp - move.damage);
    this.flash = 5;
    this.state = 'hit';
    this.stateFrame = 0;
    this.hitstunLeft = move.hitstun;
    this.blockedLast = false;
    this.vx = attacker.facing * move.knockback;
    if (move.launch) { this.vy = move.launch; this.grounded = false; }
    if (this.hp <= 0) { this.state = 'ko'; this.stateFrame = 0; return 'ko'; }
    return 'hit';
  }

  isFacing(other) {
    return (other.x > this.x && this.facing === 1) || (other.x < this.x && this.facing === -1);
  }

  // Is this fighter's active attack frame overlapping the opponent now?
  attackHits(opponent) {
    if (this.state !== 'attack' || !this.move || this.moveHasHit) return null;
    const move = MOVES[this.move];
    if (this.stateFrame < move.startup || this.stateFrame >= move.startup + move.active) return null;
    const reach = this.frontX() + this.facing * move.range;
    const oppFront = opponent.x - (opponent.facing * opponent.width) / 2;
    const oppBack = opponent.x + (opponent.facing * opponent.width) / 2;
    const lo = Math.min(reach, this.frontX());
    const hi = Math.max(reach, this.frontX());
    const oppLo = Math.min(oppFront, oppBack);
    const oppHi = Math.max(oppFront, oppBack);
    const overlap = hi >= oppLo && lo <= oppHi;
    // A jump attack whiffs a crouching blocker only if the foe is airborne too far up.
    const heightOk = opponent.y > GROUND_Y - 150 || this.y > GROUND_Y - 150 || Math.abs(this.y - opponent.y) < 90;
    return overlap && heightOk ? this.move : null;
  }

  update(input, opponent) {
    this.stateFrame++;
    if (this.flash > 0) this.flash--;
    if (this.state === 'ko' || this.state === 'win') { this.applyPhysics(); return; }

    if (this.state === 'hit') {
      if (this.stateFrame >= (this.hitstunLeft || 10)) { this.state = 'idle'; this.stateFrame = 0; }
      this.applyPhysics();
      return;
    }

    if (this.state === 'attack') {
      const move = MOVES[this.move];
      if (this.stateFrame >= move.startup + move.active + move.recovery) {
        this.state = 'idle'; this.stateFrame = 0; this.move = null;
      }
      this.applyPhysics();
      return;
    }

    // Face the opponent while standing free.
    if (this.grounded) this.facing = opponent.x >= this.x ? 1 : -1;

    if (input.jump) this.jump();
    if (input.jab) this.startAttack('jab');
    else if (input.kick) this.startAttack('kick');
    else if (input.uppercut) this.startAttack('uppercut');

    if (this.state === 'attack') { this.applyPhysics(); return; }

    if (input.block && this.grounded) {
      this.startBlock();
      this.vx = 0;
    } else if (this.state === 'block' && !input.block) {
      this.state = 'idle';
      this.stateFrame = 0;
    }

    if (this.state !== 'block') {
      const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      this.vx = dir * this.def.speed;
      if (dir !== 0 && this.grounded) {
        this.state = 'walk';
        this.walkCycle += 0.25;
      } else if (this.grounded && this.state === 'walk') {
        this.state = 'idle';
      }
    }
    this.applyPhysics();
  }

  applyPhysics() {
    this.vy += GRAVITY;
    this.x += this.vx;
    this.y += this.vy;
    // Friction on the ground so knockback slides to a stop.
    if (this.grounded) this.vx *= 0.75;
    if (this.y >= GROUND_Y) { this.y = GROUND_Y; this.vy = 0; this.grounded = true; if (this.state === 'jump') { this.state = 'idle'; this.stateFrame = 0; } }
    else this.grounded = false;
    const half = this.width / 2 + 6;
    this.x = Math.max(ARENA_LEFT + half, Math.min(ARENA_RIGHT - half, this.x));
  }

  // Push two overlapping fighters apart so they never stand inside each other.
  separateFrom(other) {
    const minGap = (this.width + other.width) / 2 + 4;
    const gap = other.x - this.x;
    if (Math.abs(gap) < minGap && Math.abs(this.y - other.y) < 100) {
      const push = (minGap - Math.abs(gap)) / 2;
      const dir = gap >= 0 ? 1 : -1;
      this.x -= dir * push;
      other.x += dir * push;
      this.x = Math.max(ARENA_LEFT + this.width / 2, Math.min(ARENA_RIGHT - this.width / 2, this.x));
      other.x = Math.max(ARENA_LEFT + other.width / 2, Math.min(ARENA_RIGHT - other.width / 2, other.x));
    }
  }

  reset(x, facing) {
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.hp = 100;
    this.state = 'idle';
    this.stateFrame = 0;
    this.move = null;
    this.moveHasHit = false;
    this.grounded = true;
    this.flash = 0;
  }

  celebrate() { this.state = 'win'; this.stateFrame = 0; }
}
