// Ember Clash — everything the player sees: stage, fighters, HUD, screens.
// One clear job: canvas drawing only. It reads game state, never changes it.
// All art is drawn with canvas shapes — no image files, no fonts from disk.

import { GROUND_Y, VIEW_H, VIEW_W } from './config.js';

const FONT = '"Trebuchet MS", "Segoe UI", sans-serif';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function limb(ctx, x, y, len, angle, width, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  roundRect(ctx, 0, -width / 2, len, width, width / 2);
  ctx.fill();
  ctx.restore();
}

// ---- the stage: a sunset rooftop above a sleeping city ----
export function drawStage(ctx, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, '#241040');
  sky.addColorStop(0.45, '#7a2d5e');
  sky.addColorStop(0.8, '#e85d3d');
  sky.addColorStop(1, '#ffb347');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y + 4);

  // Low sun, half-sunk behind the skyline — drawn AFTER the far skyline
  // so its disc stays visible behind the fighters.
  drawSkyline(ctx, 0.55, '#4a2358', 150);
  drawSkyline(ctx, 0.8, '#33163f', 90);
  ctx.fillStyle = '#ffd97a';
  ctx.beginPath();
  ctx.arc(640, 500, 100, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 217, 122, 0.22)';
  ctx.beginPath();
  ctx.arc(640, 500, 150, 0, Math.PI * 2);
  ctx.fill();
  drawSkyline(ctx, 1.0, '#22102c', 40);

  // Rooftop slab and its warm edge.
  ctx.fillStyle = '#2c1a2e';
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = '#4a2b3d';
  ctx.fillRect(0, GROUND_Y, VIEW_W, 10);
  ctx.fillStyle = '#6b3a4d';
  for (let x = 20; x < VIEW_W; x += 90) ctx.fillRect(x, GROUND_Y + 26, 54, 6);

  drawTorch(ctx, 96, GROUND_Y, t);
  drawTorch(ctx, VIEW_W - 96, GROUND_Y, t);
}

function drawSkyline(ctx, seed, color, base) {
  ctx.fillStyle = color;
  let x = -20;
  let s = seed;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  while (x < VIEW_W + 40) {
    const w = 50 + rnd() * 90;
    const h = base + rnd() * 130;
    ctx.fillRect(x, GROUND_Y - h, w, h);
    if (rnd() > 0.6) ctx.fillRect(x + w * 0.3, GROUND_Y - h - 22, w * 0.25, 22);
    // Lit windows, sparse so the stage never fights the fighters.
    ctx.fillStyle = 'rgba(255, 190, 90, 0.5)';
    for (let wy = GROUND_Y - h + 14; wy < GROUND_Y - 16; wy += 26) {
      for (let wx = x + 10; wx < x + w - 12; wx += 20) {
        if (rnd() > 0.72) ctx.fillRect(wx, wy, 7, 10);
      }
    }
    ctx.fillStyle = color;
    x += w + 8 + rnd() * 30;
  }
}

function drawTorch(ctx, x, groundY, t) {
  ctx.fillStyle = '#3a2a1a';
  ctx.fillRect(x - 4, groundY - 74, 8, 74);
  const flick = Math.sin(t * 0.3 + x) * 3;
  ctx.fillStyle = '#ff9d2e';
  ctx.beginPath();
  ctx.ellipse(x + flick, groundY - 86, 12, 20 + Math.sin(t * 0.5) * 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe08a';
  ctx.beginPath();
  ctx.ellipse(x + flick, groundY - 82, 6, 11, 0, 0, Math.PI * 2);
  ctx.fill();
}

// ---- the fighters: procedural, distinct silhouettes, no sprites ----
export function drawFighter(ctx, f, t) {
  const d = f.def;
  const bob = f.state === 'idle' ? Math.sin(t * 0.08 + f.x) * 2 : 0;

  // A warm halo behind the fighter so the silhouette pops off the skyline.
  const halo = ctx.createRadialGradient(f.x, GROUND_Y - 95, 10, f.x, GROUND_Y - 95, 170);
  halo.addColorStop(0, 'rgba(255, 190, 110, 0.30)');
  halo.addColorStop(1, 'rgba(255, 190, 110, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(f.x - 170, GROUND_Y - 265, 340, 340);

  ctx.save();
  ctx.translate(f.x, f.y - bob);
  if (f.state === 'ko') {
    // Flat on the rooftop, head toward the opponent.
    ctx.scale(f.facing * 1.45, 1.45);
    ctx.rotate(f.facing * Math.PI * 0.5 * 0.94);
    ctx.translate(0, -d.height * 0.12);
  } else {
    ctx.scale(f.facing * 1.45, 1.45);
  }
  const flash = f.flash > 0;
  const body = flash ? '#ffffff' : d.primary;
  const dark = flash ? '#e8e8e8' : d.dark;
  const pants = flash ? '#ffffff' : d.pants;
  const skin = flash ? '#ffffff' : d.skin;

  const legSwing = f.state === 'walk' ? Math.sin(f.walkCycle) * 14 : 0;
  const crouch = f.state === 'block' ? 10 : 0;
  const lean = f.state === 'hit' ? -0.22 : f.state === 'attack' && f.move === 'kick' ? 0.18 : 0;

  ctx.rotate(lean);
  ctx.translate(0, crouch);

  // Tail (Kira) trails behind the body.
  if (d.id === 'kira' && f.state !== 'ko') {
    ctx.strokeStyle = d.hair;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-14, -58);
    ctx.quadraticCurveTo(-44, -70 + Math.sin(t * 0.12) * 6, -52, -44 + Math.sin(t * 0.1) * 5);
    ctx.stroke();
    ctx.fillStyle = '#fff3e0';
    ctx.beginPath();
    ctx.arc(-52, -44 + Math.sin(t * 0.1) * 5, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Legs (bright pants so they read against the dark skyline).
  const hipY = -62;
  if (f.state === 'attack' && f.move === 'kick') {
    limb(ctx, 4, hipY, 66, -0.12, 16, pants); // extended kick leg
    limb(ctx, -6, hipY, 40, 1.15, 16, pants);
  } else if (f.state === 'jump') {
    limb(ctx, 2, hipY, 42, 0.7, 15, pants);
    limb(ctx, -4, hipY, 42, 1.1, 15, pants);
  } else {
    limb(ctx, 2, hipY, 46, 1.62 + legSwing * 0.02, 15, pants);
    limb(ctx, -4, hipY, 46, 1.62 - legSwing * 0.02, 15, pants);
  }
  // Feet.
  ctx.fillStyle = dark;
  ctx.fillRect(-14, -8, 16, 8);
  ctx.fillRect(2, -8, 16, 8);

  // Torso.
  ctx.fillStyle = body;
  if (d.id === 'bram') roundRect(ctx, -26, -118, 52, 60, 14);
  else roundRect(ctx, -20, -116, 40, 58, 14);
  ctx.fill();
  // Belt.
  ctx.fillStyle = d.secondary;
  ctx.fillRect(-20, -66, 40, 7);

  // Brass shoulder plates (Bram).
  if (d.id === 'bram') {
    ctx.fillStyle = flash ? '#ffffff' : '#c9a227';
    ctx.beginPath(); ctx.arc(-20, -108, 12, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(20, -108, 12, 0, Math.PI * 2); ctx.fill();
  }

  // Arms: guard pose by default; attacks override the front arm.
  const shoulderY = -102;
  const guardA = -0.5;
  if (f.state === 'block') {
    limb(ctx, 6, shoulderY, 34, -1.2, 12, skin);
    limb(ctx, -2, shoulderY, 34, -1.9, 12, skin);
  } else if (f.state === 'attack' && f.move === 'jab') {
    limb(ctx, 6, shoulderY, 52, -0.06, 13, skin); // extended punch
    limb(ctx, -2, shoulderY, 30, -0.9, 12, skin);
  } else if (f.state === 'attack' && f.move === 'uppercut') {
    limb(ctx, 6, shoulderY, 50, -1.75, 13, skin); // rising fist
    limb(ctx, -2, shoulderY, 30, -0.9, 12, skin);
  } else if (f.state === 'attack' && f.move === 'kick') {
    limb(ctx, 6, shoulderY, 32, -0.4, 12, skin);
    limb(ctx, -2, shoulderY, 30, 0.5, 12, skin);
  } else if (f.state === 'hit') {
    limb(ctx, 6, shoulderY, 34, -2.4, 12, skin);
    limb(ctx, -2, shoulderY, 34, 0.6, 12, skin);
  } else if (f.state === 'win') {
    limb(ctx, 6, shoulderY, 44, -1.9, 13, skin); // raised fist
    limb(ctx, -2, shoulderY, 30, -0.6, 12, skin);
  } else {
    limb(ctx, 6, shoulderY, 32, guardA, 12, skin);
    limb(ctx, -2, shoulderY, 30, -1.1, 12, skin);
  }

  // Head.
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(2, -134, 17, 0, Math.PI * 2);
  ctx.fill();
  // Eyes, always looking toward the foe.
  ctx.fillStyle = '#1c0f14';
  ctx.fillRect(8, -138, 4, 5);
  ctx.fillRect(15, -138, 4, 5);
  // Headband / horns.
  if (d.id === 'kira') {
    ctx.fillStyle = d.hair;
    ctx.beginPath(); ctx.moveTo(-10, -146); ctx.lineTo(-16, -168); ctx.lineTo(-2, -152); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(6, -149); ctx.lineTo(12, -170); ctx.lineTo(18, -150); ctx.closePath(); ctx.fill();
    ctx.fillStyle = d.secondary;
    ctx.fillRect(-15, -146, 34, 5);
  } else {
    ctx.strokeStyle = '#e8dcc0';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-12, -144); ctx.quadraticCurveTo(-30, -160, -26, -140); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(14, -144); ctx.quadraticCurveTo(32, -160, 28, -140); ctx.stroke();
    ctx.fillStyle = d.hair;
    ctx.fillRect(-15, -152, 34, 6);
  }
  ctx.restore();

  // Health-bar chip above a hurt fighter? No — the HUD carries it.
}

// ---- the HUD: health, names, round pips, timer ----
export function drawHud(ctx, game) {
  const { p1, p2, timer } = game;
  drawHealthBar(ctx, 40, 28, 520, 26, p1, false);
  drawHealthBar(ctx, 720, 28, 520, 26, p2, true);
  ctx.font = `bold 24px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#1a0b12';
  ctx.lineWidth = 5;
  ctx.strokeText('P1 · KIRA', 42, 84);
  ctx.fillText('P1 · KIRA', 42, 84);
  ctx.textAlign = 'right';
  ctx.strokeText('BRAM · P2', 1238, 84);
  ctx.fillText('BRAM · P2', 1238, 84);

  // Round pips.
  drawPips(ctx, 42, 96, p1.roundsWon);
  drawPips(ctx, 1238, 96, p2.roundsWon, true);

  // Timer in the middle.
  ctx.fillStyle = '#1a0b12';
  ctx.beginPath(); ctx.arc(640, 48, 34, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(640, 48, 34, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = timer <= 10 ? '#ff5a3c' : '#ffffff';
  ctx.font = `bold 34px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(timer))), 640, 60);
}

function drawPips(ctx, x, y, won, rightAlign) {
  for (let i = 0; i < 2; i++) {
    const px = rightAlign ? x - i * 26 : x + i * 26;
    ctx.beginPath();
    ctx.arc(px, y, 8, 0, Math.PI * 2);
    ctx.fillStyle = i < won ? '#ffd23f' : 'rgba(255,255,255,0.25)';
    ctx.fill();
    ctx.strokeStyle = '#1a0b12';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function drawHealthBar(ctx, x, y, w, h, fighter, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  ctx.fillStyle = '#3d1420';
  ctx.fillRect(x, y, w, h);
  const frac = Math.max(0, fighter.hp / 100);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  if (flip) { grad.addColorStop(0, '#2dd4bf'); grad.addColorStop(1, '#0ea5a5'); }
  else { grad.addColorStop(0, '#ffb020'); grad.addColorStop(1, '#e5484d'); }
  ctx.fillStyle = grad;
  const bw = w * frac;
  if (flip) ctx.fillRect(x + w - bw, y, bw, h);
  else ctx.fillRect(x, y, bw, h);
  // Low-health pulse.
  if (frac > 0 && frac < 0.25) {
    ctx.fillStyle = `rgba(255,60,60,${0.25 + 0.2 * Math.sin(Date.now() / 150)})`;
    ctx.fillRect(x, y, w, h);
  }
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

// ---- banners and screens ----
export function drawBanner(ctx, big, small) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = `bold 92px ${FONT}`;
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#1a0b12';
  ctx.fillStyle = '#ffd23f';
  ctx.strokeText(big, 640, 320);
  ctx.fillText(big, 640, 320);
  if (small) {
    ctx.font = `bold 30px ${FONT}`;
    ctx.fillStyle = '#ffffff';
    ctx.strokeText(small, 640, 372);
    ctx.fillText(small, 640, 372);
  }
  ctx.restore();
}

export function drawTitle(ctx, game, t) {
  ctx.fillStyle = 'rgba(20, 6, 24, 0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = `bold 110px ${FONT}`;
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#1a0b12';
  ctx.fillStyle = '#ff5a3c';
  ctx.strokeText('EMBER', 640, 190);
  ctx.fillText('EMBER', 640, 190);
  ctx.fillStyle = '#ffd23f';
  ctx.strokeText('CLASH', 640, 300);
  ctx.fillText('CLASH', 640, 300);
  ctx.font = `bold 28px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.strokeText('A TWO-PLAYER ROOFTOP FIGHTER', 640, 348);
  ctx.fillText('A TWO-PLAYER ROOFTOP FIGHTER', 640, 348);
  ctx.restore();

  // Versus card: names as plates under each fighter's feet, VS between them.
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillStyle = '#ffb020';
  ctx.fillText('KIRA — The Ember Fox', 300, 668);
  ctx.fillStyle = '#2dd4bf';
  ctx.fillText('BRAM — The Brass Bull', 980, 668);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 40px ${FONT}`;
  ctx.fillText('VS', 640, 430);
  ctx.font = `20px ${FONT}`;
  ctx.fillStyle = '#ffe9c9';
  ctx.fillText('P1:  A / D move · W jump · S block · F punch · G kick · V uppercut', 640, 500);
  ctx.fillText('P2:  ← / → move · ↑ jump · ↓ block · , punch · . kick · / uppercut', 640, 532);
  ctx.fillStyle = '#ffd23f';
  ctx.font = `bold 26px ${FONT}`;
  const pulse = 0.7 + 0.3 * Math.sin(t * 0.12);
  ctx.globalAlpha = pulse;
  ctx.fillText('PRESS ENTER OR CLICK TO FIGHT  ·  FIRST TO 2 ROUNDS', 640, 600);
  ctx.globalAlpha = 1;
  ctx.font = `16px ${FONT}`;
  ctx.fillStyle = '#c9a0b8';
  ctx.fillText('M mute · R rematch after a match ends', 640, 700);
  ctx.restore();
}

export function drawMatchEnd(ctx, game) {
  ctx.fillStyle = 'rgba(20, 6, 24, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const winner = game.p1.roundsWon >= 2 ? game.p1 : game.p2;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = `bold 84px ${FONT}`;
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#1a0b12';
  ctx.fillStyle = winner.def.primary;
  ctx.strokeText(`${winner.def.name} WINS!`, 640, 320);
  ctx.fillText(`${winner.def.name} WINS!`, 640, 320);
  ctx.font = `bold 28px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${winner.def.name} takes the rooftop — ${game.p1.roundsWon} : ${game.p2.roundsWon}`, 640, 372);
  ctx.fillStyle = '#ffd23f';
  ctx.fillText('PRESS R FOR A REMATCH', 640, 440);
  ctx.restore();
}
