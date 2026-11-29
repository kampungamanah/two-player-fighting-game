// Ember Clash — the match: loop, rounds, timer, hit resolution, screens.
// One clear job: own the game state and drive the frame. Fighters fight,
// render draws, effects sparkle; this file decides when a round ends.

import { CONTROLS_LABEL, FIGHTERS, GROUND_Y, MOVES, ROUNDS_TO_WIN, ROUND_TIME, VIEW_H, VIEW_W } from './config.js';
import { installInput, readPlayer, endFrame, isPressed } from './input.js';
import { Fighter } from './fighter.js';
import { Effects } from './effects.js';
import { drawBanner, drawFighter, drawHud, drawMatchEnd, drawStage, drawTitle } from './render.js';
import { sfx, unlockAudio, toggleMute } from './audio.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const shot = params.get('shot'); // start | play | end — fixed states for screenshots

class Game {
  constructor() {
    this.p1 = new Fighter(FIGHTERS.kira, 430, 1);
    this.p2 = new Fighter(FIGHTERS.bram, 850, -1);
    this.effects = new Effects();
    this.phase = 'title'; // title | intro | fight | roundEnd | matchEnd
    this.round = 1;
    this.timer = ROUND_TIME;
    this.timerAcc = 0;
    this.banner = '';
    this.bannerSub = '';
    this.bannerUntil = 0;
    this.hitstop = 0;
    this.frame = 0;
    this.muted = false;
    this.frozen = false; // shot modes freeze the fight for a clean picture
  }

  startMatch() {
    this.p1.roundsWon = 0;
    this.p2.roundsWon = 0;
    this.round = 1;
    this.startRound();
  }

  startRound() {
    this.p1.reset(430, 1);
    this.p2.reset(850, -1);
    this.timer = ROUND_TIME;
    this.timerAcc = 0;
    this.phase = 'intro';
    this.showBanner(`ROUND ${this.round}`, 'First to 2 rounds takes the rooftop', 70);
    sfx.bell();
  }

  showBanner(big, small, frames) {
    this.banner = big;
    this.bannerSub = small;
    this.bannerUntil = this.frame + frames;
  }

  // One fighter's active attack landing on the other.
  resolveHits() {
    for (const [attacker, defender] of [[this.p1, this.p2], [this.p2, this.p1]]) {
      const moveKey = attacker.attackHits(defender);
      if (!moveKey) continue;
      attacker.moveHasHit = true;
      const move = MOVES[moveKey];
      const before = defender.hp;
      const result = defender.takeHit(moveKey, attacker);
      const dealt = before - defender.hp;
      const hitX = attacker.frontX() + attacker.facing * (move.range * 0.6);
      const hitY = GROUND_Y - 110;
      this.effects.hitSpark(hitX, hitY, result === 'blocked');
      this.effects.damageNumber(hitX, hitY - 30, dealt, result === 'blocked');
      this.hitstop = move.hitstop;
      if (result === 'ko') this.endRound(attacker, defender);
    }
  }

  endRound(winner, loser) {
    this.phase = 'roundEnd';
    winner.roundsWon++;
    loser.state = 'ko';
    this.effects.koBurst(loser.x, GROUND_Y - 90);
    sfx.ko();
    if (winner.roundsWon >= ROUNDS_TO_WIN) {
      this.showBanner('K.O.!', `${winner.def.name} wins round ${this.round}`, 110);
      setTimeout(() => { winner.celebrate(); this.phase = 'matchEnd'; sfx.roundWin(); }, 1400);
    } else {
      this.showBanner('K.O.!', `${winner.def.name} wins round ${this.round}`, 110);
      setTimeout(() => { this.round++; this.startRound(); }, 1600);
    }
  }

  endRoundByTime() {
    if (this.p1.hp === this.p2.hp) {
      this.showBanner('DRAW', 'Nobody takes round ' + this.round, 110);
      setTimeout(() => this.startRound(), 1600);
      this.phase = 'roundEnd';
      return;
    }
    const winner = this.p1.hp > this.p2.hp ? this.p1 : this.p2;
    const loser = winner === this.p1 ? this.p2 : this.p1;
    this.endRound(winner, loser);
    this.banner = 'TIME!';
    this.bannerSub = `${winner.def.name} wins round ${this.round} on health`;
  }

  update() {
    this.frame++;
    if (this.phase === 'title' || this.frozen) return;
    if (this.phase === 'intro') {
      if (this.frame >= this.bannerUntil) { this.phase = 'fight'; this.showBanner('FIGHT!', '', 40); }
      return;
    }
    if (this.phase === 'roundEnd' || this.phase === 'matchEnd') {
      this.effects.update();
      return;
    }
    // phase === 'fight'
    if (this.hitstop > 0) { this.hitstop--; this.effects.update(); return; }
    this.p1.update(readPlayer('p1'), this.p2);
    this.p2.update(readPlayer('p2'), this.p1);
    this.p1.separateFrom(this.p2);
    this.resolveHits();
    this.effects.update();

    this.timerAcc++;
    if (this.timerAcc >= 60) {
      this.timerAcc = 0;
      this.timer--;
      if (this.timer <= 0) this.endRoundByTime();
    }
  }

  draw() {
    ctx.save();
    if (this.effects.shake > 0) {
      ctx.translate((Math.random() - 0.5) * this.effects.shake, (Math.random() - 0.5) * this.effects.shake);
    }
    drawStage(ctx, this.frame);
    drawFighter(ctx, this.p1, this.frame);
    drawFighter(ctx, this.p2, this.frame);
    this.effects.draw(ctx);
    if (this.phase !== 'title') drawHud(ctx, this);
    if (this.frame < this.bannerUntil && this.banner) drawBanner(ctx, this.banner, this.bannerSub);
    if (this.phase === 'title') drawTitle(ctx, this, this.frame);
    if (this.phase === 'matchEnd') drawMatchEnd(ctx, this);
    ctx.restore();
  }
}

const game = new Game();

function announce(text) {
  statusEl.textContent = text;
}

installInput(canvas, (x, y) => {
  unlockAudio();
  if (game.phase === 'title') {
    // The title screen's big "fight" line is the click target; any click
    // on the title screen starts the match.
    game.startMatch();
    announce('Round 1. Kira versus Bram. Fight!');
  } else if (game.phase === 'matchEnd' && (x === undefined || y === undefined)) {
    // Keyboard starts a rematch from the end screen.
    game.startMatch();
  }
});

window.addEventListener('keydown', (event) => {
  unlockAudio();
  if (event.code === 'KeyM') game.muted = toggleMute();
  if (event.code === 'KeyR' && game.phase === 'matchEnd') game.startMatch();
});

// Fixed states for the maker's screenshots: ?shot=start | play | end.
function applyShot() {
  if (shot === 'start') {
    game.phase = 'title';
    game.p1.x = 300;
    game.p2.x = 980;
    game.frozen = true;
  } else if (shot === 'play') {
    game.startMatch();
    game.phase = 'fight';
    game.p1.hp = 62;
    game.p2.hp = 71;
    game.timer = 42;
    game.p1.x = 560; game.p2.x = 690;
    game.p1.state = 'attack'; game.p1.move = 'kick'; game.p1.stateFrame = 10;
    game.p2.state = 'hit'; game.p2.stateFrame = 2; game.p2.hitstunLeft = 17; game.p2.flash = 4;
    game.effects.hitSpark(700, GROUND_Y - 110, false);
    game.effects.damageNumber(700, GROUND_Y - 150, 9, false);
    game.frozen = true;
  } else if (shot === 'end') {
    game.startMatch();
    game.p1.roundsWon = 1;
    game.p2.roundsWon = 0;
    game.p2.hp = 0;
    game.p2.state = 'ko';
    game.p2.x = 820;
    game.p1.x = 620;
    game.p1.celebrate();
    game.phase = 'roundEnd';
    game.timer = 18;
    game.showBanner('K.O.!', 'KIRA wins round 1', 999999);
    game.effects.koBurst(820, GROUND_Y - 90);
    game.effects.flash = 0; // keep the burst, drop the white wash for the shot
    game.frozen = true;
  }
}

applyShot();

let last = performance.now();
function loop(now) {
  const dt = Math.min(100, now - last);
  last = now;
  // Fixed 60 fps steps so the fight plays the same on any display.
  Game.acc = (Game.acc || 0) + dt;
  while (Game.acc >= 1000 / 60) {
    game.update();
    Game.acc -= 1000 / 60;
  }
  game.draw();
  endFrame();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// Test hook: the play-test reads this, never the pixels.
window.__fight = {
  game,
  state() {
    return {
      phase: game.phase,
      round: game.round,
      timer: Math.ceil(game.timer),
      p1hp: game.p1.hp,
      p2hp: game.p2.hp,
      p1state: game.p1.state,
      p2state: game.p2.state,
      p1wins: game.p1.roundsWon,
      p2wins: game.p2.roundsWon,
      p1x: Math.round(game.p1.x),
      p2x: Math.round(game.p2.x),
      errors: window.__errors || [],
    };
  },
};
window.__errors = [];
window.addEventListener('error', (e) => window.__errors.push(String(e.message)));
