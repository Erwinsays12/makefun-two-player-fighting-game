// Particles, hit sparks, floating damage numbers and screen shake.
// All drawing is canvas vector work; nothing is loaded from a file.

export class Particles {
  constructor() {
    this.list = [];
    this.numbers = [];
    this.shake = 0;
  }

  spark(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = (0.4 + Math.random() * 0.6) * speed;
      this.list.push({
        kind: 'spark', x, y,
        vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1,
        life: 14 + Math.random() * 10, max: 24,
        color, size: 2 + Math.random() * 3,
      });
    }
  }

  burst(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = 1 + Math.random() * 5;
      this.list.push({
        kind: 'dot', x, y,
        vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2,
        life: 20 + Math.random() * 18, max: 38,
        color, size: 2 + Math.random() * 4,
      });
    }
  }

  dust(x, y, count) {
    for (let i = 0; i < count; i++) {
      this.list.push({
        kind: 'dust', x: x + (Math.random() - 0.5) * 30, y,
        vx: (Math.random() - 0.5) * 2, vy: -0.5 - Math.random(),
        life: 16 + Math.random() * 10, max: 26,
        color: '#c9b18a', size: 3 + Math.random() * 4,
      });
    }
  }

  ring(x, y, color) {
    this.list.push({
      kind: 'ring', x, y, vx: 0, vy: 0,
      life: 18, max: 18, color, size: 6,
    });
  }

  damageNumber(x, y, text, color) {
    this.numbers.push({ x, y, text, color, life: 40, max: 40 });
  }

  addShake(amount) {
    this.shake = Math.min(14, this.shake + amount);
  }

  update() {
    for (const p of this.list) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.kind !== 'ring') p.vy += 0.18;
      p.life--;
    }
    this.list = this.list.filter((p) => p.life > 0);
    for (const n of this.numbers) {
      n.y -= 1.2;
      n.life--;
    }
    this.numbers = this.numbers.filter((n) => n.life > 0);
    this.shake *= 0.86;
    if (this.shake < 0.3) this.shake = 0;
  }

  draw(ctx) {
    for (const p of this.list) {
      const t = p.life / p.max;
      ctx.globalAlpha = Math.max(0, Math.min(1, t * 1.4));
      if (p.kind === 'spark') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size * 0.7;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 2.2, p.y - p.vy * 2.2);
        ctx.stroke();
      } else if (p.kind === 'ring') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size + (p.max - p.life) * 4, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(0.5, p.size * t), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    for (const n of this.numbers) {
      const t = n.life / n.max;
      ctx.globalAlpha = Math.min(1, t * 2);
      ctx.font = 'bold 26px Arial, sans-serif';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#1a0a00';
      ctx.strokeText(n.text, n.x, n.y);
      ctx.fillStyle = n.color;
      ctx.fillText(n.text, n.x, n.y);
    }
    ctx.globalAlpha = 1;
  }

  shakeOffset() {
    if (!this.shake) return { x: 0, y: 0 };
    return {
      x: (Math.random() - 0.5) * this.shake,
      y: (Math.random() - 0.5) * this.shake,
    };
  }
}
