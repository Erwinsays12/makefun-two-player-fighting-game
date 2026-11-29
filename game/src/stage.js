// The arena backdrop: a sunset sky, a low sun, layered mountains, burning
// braziers, stone floor and hanging banners. Drawn fresh every frame so the
// flames and embers stay alive behind the fighters.

import { GROUND_Y, STAGE, VIEW_H, VIEW_W } from './config.js';

export class Stage {
  constructor(rng) {
    this.rng = rng;
    this.time = 0;
    // Fixed ember motes drifting up from the braziers.
    this.motes = [];
    for (let i = 0; i < 46; i++) {
      this.motes.push({
        x: this.rng() * VIEW_W,
        y: GROUND_Y - this.rng() * 260,
        s: 1 + this.rng() * 2.4,
        v: 0.3 + this.rng() * 0.7,
        hue: this.rng() > 0.5 ? '#ffb347' : '#ff7a3c',
      });
    }
  }

  update() {
    this.time++;
    for (const m of this.motes) {
      m.y -= m.v;
      m.x += Math.sin((this.time + m.y) * 0.02) * 0.3;
      if (m.y < 90) {
        m.y = GROUND_Y - 10;
        m.x = this.rng() * VIEW_W;
      }
    }
  }

  draw(ctx) {
    // Sky.
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    sky.addColorStop(0, STAGE.skyTop);
    sky.addColorStop(0.55, STAGE.skyMid);
    sky.addColorStop(1, STAGE.skyLow);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW_W, GROUND_Y + 2);

    // Sun with glow.
    const sx = VIEW_W / 2;
    const sy = 208;
    const glow = ctx.createRadialGradient(sx, sy, 10, sx, sy, 190);
    glow.addColorStop(0, 'rgba(255, 210, 63, 0.85)');
    glow.addColorStop(1, 'rgba(255, 210, 63, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sx - 200, sy - 200, 400, 400);
    ctx.fillStyle = STAGE.sun;
    ctx.beginPath();
    ctx.arc(sx, sy, 62, 0, Math.PI * 2);
    ctx.fill();

    // Mountain silhouettes.
    this._ridge(ctx, STAGE.mountainFar, 300, 60, 0.011, 7);
    this._ridge(ctx, STAGE.mountainNear, 430, 80, 0.017, 13);

    // Ruined pillars.
    ctx.fillStyle = '#3a2044';
    this._pillar(ctx, 120, 300, 46, 250);
    this._pillar(ctx, 1120, 330, 46, 220);
    ctx.fillStyle = '#241028';
    ctx.fillRect(96, 290, 94, 16);
    ctx.fillRect(1096, 320, 94, 16);

    // Banners.
    this._banner(ctx, 300, 150, '#7a1f2b');
    this._banner(ctx, 980, 150, '#1f4d7a');

    // Braziers with live flames.
    this._brazier(ctx, 210, GROUND_Y);
    this._brazier(ctx, 1070, GROUND_Y);

    // Stone floor.
    const floor = ctx.createLinearGradient(0, GROUND_Y, 0, VIEW_H);
    floor.addColorStop(0, STAGE.floorTop);
    floor.addColorStop(1, STAGE.floorBottom);
    ctx.fillStyle = floor;
    ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
    ctx.fillStyle = 'rgba(255, 190, 90, 0.25)';
    ctx.fillRect(0, GROUND_Y, VIEW_W, 3);
    // Floor cracks and tiles.
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.lineWidth = 2;
    for (let x = 90; x < VIEW_W; x += 170) {
      ctx.beginPath();
      ctx.moveTo(x, GROUND_Y + 6);
      ctx.lineTo(x - 24, VIEW_H);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y + 62);
    ctx.lineTo(VIEW_W, GROUND_Y + 62);
    ctx.stroke();

    // Drifting embers.
    for (const m of this.motes) {
      ctx.globalAlpha = 0.5 + 0.4 * Math.sin(this.time * 0.08 + m.x);
      ctx.fillStyle = m.hue;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  _ridge(ctx, color, base, amp, freq, seed) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, base + 40);
    for (let x = 0; x <= VIEW_W; x += 16) {
      const y = base - Math.abs(Math.sin(x * freq + seed)) * amp - Math.sin(x * 0.004 + seed) * 26;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(VIEW_W, base + 40);
    ctx.closePath();
    ctx.fill();
  }

  _pillar(ctx, x, top, w, h) {
    ctx.fillRect(x, top, w, h);
    ctx.fillRect(x - 8, top - 12, w + 16, 14);
    ctx.fillRect(x - 8, top + h - 8, w + 16, 10);
  }

  _banner(ctx, x, top, color) {
    const sway = Math.sin(this.time * 0.02 + x) * 4;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x + 54, top);
    ctx.lineTo(x + 54 + sway, top + 150);
    ctx.lineTo(x + 27 + sway, top + 128);
    ctx.lineTo(x + sway, top + 150);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 210, 63, 0.9)';
    ctx.beginPath();
    ctx.arc(x + 27 + sway * 0.5, top + 62, 12, 0, Math.PI * 2);
    ctx.fill();
  }

  _brazier(ctx, x, y) {
    const flick = Math.sin(this.time * 0.25 + x) * 3 + Math.sin(this.time * 0.11 + x * 2) * 2;
    // Stand and bowl.
    ctx.fillStyle = '#241a12';
    ctx.fillRect(x - 4, y - 46, 8, 46);
    ctx.fillStyle = '#4a3423';
    ctx.beginPath();
    ctx.ellipse(x, y - 46, 26, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    // Flame.
    const flame = ctx.createLinearGradient(0, y - 46, 0, y - 96 - flick);
    flame.addColorStop(0, '#ff5a2a');
    flame.addColorStop(0.6, '#ffb347');
    flame.addColorStop(1, '#ffe9a8');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(x - 13, y - 48);
    ctx.quadraticCurveTo(x - 16, y - 78 - flick, x, y - 96 - flick);
    ctx.quadraticCurveTo(x + 16, y - 78 - flick, x + 13, y - 48);
    ctx.closePath();
    ctx.fill();
    // Warm light on the floor.
    const light = ctx.createRadialGradient(x, y - 8, 4, x, y - 8, 120);
    light.addColorStop(0, 'rgba(255, 150, 50, 0.28)');
    light.addColorStop(1, 'rgba(255, 150, 50, 0)');
    ctx.fillStyle = light;
    ctx.fillRect(x - 130, y - 130, 260, 140);
  }
}
