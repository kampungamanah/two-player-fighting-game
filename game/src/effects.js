// Ember Clash — hit sparks, floating damage numbers and screen shake.
// One clear job: the juice. The fight logic never touches the canvas;
// it asks this file for a burst, a number or a shake.

export class Effects {
  constructor() {
    this.particles = [];
    this.floaters = [];
    this.shake = 0;
    this.flash = 0;
  }

  burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.6;
      const v = speed * (0.4 + Math.random() * 0.8);
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v - 1.5,
        life: 14 + Math.random() * 10,
        maxLife: 24,
        size: 3 + Math.random() * 5,
        color,
      });
    }
  }

  hitSpark(x, y, blocked) {
    this.burst(x, y, blocked ? '#7dd3fc' : '#ffd23f', blocked ? 10 : 16, blocked ? 4 : 7);
    this.burst(x, y, '#ffffff', 5, 3);
    this.shake = Math.max(this.shake, blocked ? 3 : 6);
  }

  koBurst(x, y) {
    this.burst(x, y, '#ff5a3c', 30, 9);
    this.burst(x, y, '#ffd23f', 20, 6);
    this.shake = 14;
    this.flash = 6;
  }

  damageNumber(x, y, amount, blocked) {
    this.floaters.push({ x, y, text: blocked ? `-${amount} BLOCK` : `-${amount}`, life: 40, color: blocked ? '#7dd3fc' : '#ffffff' });
  }

  update() {
    for (const p of this.particles) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.3; p.vx *= 0.96; p.life--;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const f of this.floaters) { f.y -= 1.2; f.life--; }
    this.floaters = this.floaters.filter((f) => f.life > 0);
    if (this.shake > 0) this.shake *= 0.85;
    if (this.shake < 0.4) this.shake = 0;
    if (this.flash > 0) this.flash--;
  }

  draw(ctx) {
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
    for (const f of this.floaters) {
      ctx.globalAlpha = Math.max(0, f.life / 40);
      ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = f.color;
      ctx.strokeStyle = '#1a0b12';
      ctx.lineWidth = 4;
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
    if (this.flash > 0) {
      ctx.fillStyle = `rgba(255, 240, 200, ${this.flash / 12})`;
      ctx.fillRect(0, 0, 1280, 720);
    }
  }
}
