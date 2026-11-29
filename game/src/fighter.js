// One fighter: movement, the attack state machine, blocking, meter, and the
// vector-drawn character. Two fighters share this class; their data in
// config.js is what makes Pyra and Glacia play and look different.

import { GRAVITY, GROUND_Y } from './config.js';
import { clamp, mulberry32 } from './rng.js';

export class Fighter {
  constructor(def, x, side) {
    this.def = def;
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = side === 0 ? 1 : -1;
    this.hp = 100;
    this.meter = 0;
    this.roundsWon = 0;
    this.state = 'idle';
    this.stateTime = 0;
    this.attack = null; // active move key: jab | kick | sweep | upper | special
    this.attackHit = false;
    this.blocking = false;
    this.onGround = true;
    this.slowUntil = 0;
    this.walkPhase = 0;
    this.rng = mulberry32(side === 0 ? 1234 : 9876);
  }

  get width() { return this.def.width; }
  get height() { return this.def.height; }
  get busy() {
    return ['jab', 'kick', 'sweep', 'upper', 'special', 'hit', 'blockstun', 'ko'].includes(this.state);
  }

  reset(x, side) {
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = side === 0 ? 1 : -1;
    this.hp = 100;
    this.meter = 0;
    this.state = 'idle';
    this.stateTime = 0;
    this.attack = null;
    this.blocking = false;
    this.onGround = true;
    this.slowUntil = 0;
  }

  setState(state) {
    this.state = state;
    this.stateTime = 0;
    if (!['jab', 'kick', 'sweep', 'upper', 'special'].includes(state)) this.attack = null;
  }

  startAttack(kind, now) {
    this.attack = kind;
    this.attackHit = false;
    this.setState(kind);
    this.stateTime = 0;
    return this.def[kind];
  }

  // Current move's frame data, or null when not attacking.
  moveData() {
    if (!this.attack) return null;
    return this.def[this.attack];
  }

  // Is the attack in its active (hitting) frames right now?
  attackActive() {
    const m = this.moveData();
    if (!m) return false;
    return this.stateTime >= m.startup && this.stateTime < m.startup + m.active;
  }

  // Front edge of the attack's reach, in world coordinates.
  attackFront() {
    const m = this.moveData();
    if (!m) return this.x + this.facing * this.width * 0.5;
    return this.x + this.facing * (this.width * 0.5 + m.range);
  }

  // Does the fighter's body overlap the given point (for projectiles)?
  bodyHit(x, y) {
    const h = this.state === 'block' || this.state === 'sweep' ? this.height * 0.72 : this.height;
    return Math.abs(x - this.x) < this.width * 0.62 && y > this.y - h && y < this.y + 4;
  }

  update(input, now, frozen) {
    this.stateTime++;
    if (frozen) return;

    const slow = now < this.slowUntil ? 0.55 : 1;

    // Gravity and landing.
    if (!this.onGround) {
      this.vy += GRAVITY;
      this.y += this.vy;
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y;
        this.vy = 0;
        this.onGround = true;
        if (this.state === 'jump') this.setState('idle');
      }
    }

    // Attack states run their frame data, then return to idle.
    if (this.attack) {
      const m = this.moveData();
      if (this.stateTime >= m.startup + m.active + m.recovery) {
        this.setState('idle');
      }
      return;
    }

    if (this.state === 'hit' || this.state === 'blockstun') {
      if (this.stateTime > (this.state === 'hit' ? 12 : 9)) this.setState('idle');
      this.x += this.vx;
      this.vx *= 0.8;
      return;
    }
    if (this.state === 'ko' || this.state === 'win' || this.state === 'intro') return;

    // Grounded controls.
    this.blocking = false;
    if (input.block && this.onGround) {
      this.setState('block');
      this.blocking = true;
      return;
    }
    if (this.state === 'block' && !input.block) this.setState('idle');

    if (input.jump && this.onGround) {
      this.vy = this.def.jumpVel;
      this.onGround = false;
      this.setState('jump');
      return;
    }
    if (input.jab) {
      if (input.upHeld) this.startAttack('upper', now);
      else this.startAttack('jab', now);
      return;
    }
    if (input.kick) {
      if (input.crouch) this.startAttack('sweep', now);
      else this.startAttack('kick', now);
      return;
    }
    if (input.special && this.meter >= this.def.special.cost) {
      this.meter -= this.def.special.cost;
      this.startAttack('special', now);
      return;
    }
    if (input.special && this.meter < this.def.special.cost) {
      // Not enough meter: a small shake of the head is the feedback.
      this.meterFlash = now;
    }

    // Walk.
    const speed = this.def.speed * slow;
    if (input.forward) {
      this.x += speed * this.facing;
      if (this.state !== 'walk') this.setState('walk');
      this.walkPhase += 0.22;
    } else if (input.back) {
      this.x -= speed * 0.7 * this.facing;
      if (this.state !== 'walk') this.setState('walk');
      this.walkPhase += 0.16;
    } else if (this.state === 'walk') {
      this.setState('idle');
    }

    this.x = clamp(this.x, 60, 1220);
  }

  takeHit(dmg, knock, attacker, opts) {
    const blocked = this.blocking && !opts.unblockable;
    if (blocked) {
      this.hp = Math.max(1, this.hp - 1);
      this.meter = Math.min(100, this.meter + 4);
      this.setState('blockstun');
      this.vx = attacker.facing * 1.5;
      return { blocked: true, dmg: 1 };
    }
    this.hp = Math.max(0, this.hp - dmg);
    this.meter = Math.min(100, this.meter + dmg * 0.5);
    attacker.meter = Math.min(100, attacker.meter + dmg * 0.7);
    this.setState(this.hp <= 0 ? 'ko' : 'hit');
    this.vx = attacker.facing * knock;
    if (this.hp <= 0) this.vy = 0;
    return { blocked: false, dmg };
  }

  // ---- drawing ----------------------------------------------------------

  draw(ctx, now) {
    const c = this.def.colors;
    const h = this.height;
    const t = this.stateTime;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.scale(this.facing, 1);

    // Shadow.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    const airH = GROUND_Y - this.y;
    const shScale = clamp(1 - airH / 500, 0.5, 1);
    ctx.beginPath();
    ctx.ellipse(0, 4, 42 * shScale, 8 * shScale, 0, 0, Math.PI * 2);
    ctx.fill();

    if (this.state === 'ko') {
      this._drawKO(ctx, c, h);
      ctx.restore();
      return;
    }

    // Pose parameters per state.
    let bob = Math.sin(now * 0.06) * 2;
    let lean = 0;
    let crouch = 0;
    let armF = { x: 26, y: -96 };
    let armB = { x: -14, y: -92 };
    let legF = { x: 14, y: 0 };
    let legB = { x: -14, y: 0 };
    let glowOrb = null;

    if (this.state === 'walk') {
      const s = Math.sin(this.walkPhase);
      legF = { x: 16 + s * 14, y: -Math.max(0, Math.cos(this.walkPhase)) * 8 };
      legB = { x: -16 - s * 14, y: -Math.max(0, -Math.cos(this.walkPhase)) * 8 };
      bob = 0;
    } else if (this.state === 'jump') {
      legF = { x: 18, y: -26 };
      legB = { x: -10, y: -18 };
      armF = { x: 30, y: -118 };
      armB = { x: -18, y: -112 };
    } else if (this.state === 'block') {
      crouch = 16;
      armF = { x: 30, y: -78 };
      armB = { x: 26, y: -66 };
      legF = { x: 20, y: 0 };
      legB = { x: -18, y: 0 };
      lean = -4;
    } else if (this.state === 'jab') {
      const ext = t < this.moveData().startup ? 0 : 1;
      armF = { x: 26 + ext * 46, y: -98 };
      armB = { x: -16, y: -88 };
      lean = ext * 8;
    } else if (this.state === 'kick') {
      const ext = t < this.moveData().startup ? 0 : 1;
      legF = { x: 20 + ext * 66, y: -78 };
      legB = { x: -18, y: 0 };
      armF = { x: -6, y: -100 };
      armB = { x: -22, y: -88 };
      lean = ext * 10;
    } else if (this.state === 'sweep') {
      const ext = t < this.moveData().startup ? 0 : 1;
      crouch = 26;
      legF = { x: 18 + ext * 62, y: -12 };
      legB = { x: -22, y: 0 };
      armF = { x: -10, y: -72 };
      armB = { x: -24, y: -66 };
    } else if (this.state === 'upper') {
      const ext = t < this.moveData().startup ? 0 : 1;
      armF = { x: 14, y: -96 - ext * 52 };
      armB = { x: -18, y: -90 };
      lean = -ext * 6;
    } else if (this.state === 'special') {
      const charge = Math.min(1, t / 10);
      armF = { x: 30, y: -96 };
      armB = { x: 26, y: -96 };
      glowOrb = { x: 44, y: -96, r: 8 + charge * 10 };
      lean = 6;
    } else if (this.state === 'hit') {
      lean = -12;
      armF = { x: 10, y: -110 };
      armB = { x: -24, y: -100 };
    } else if (this.state === 'blockstun') {
      lean = -6;
      crouch = 8;
      armF = { x: 30, y: -80 };
      armB = { x: 26, y: -68 };
    } else if (this.state === 'win') {
      armF = { x: 18, y: -150 };
      armB = { x: -16, y: -104 };
      bob = Math.abs(Math.sin(now * 0.12)) * -6;
    } else if (this.state === 'intro') {
      armF = { x: 24, y: -96 };
      armB = { x: -14, y: -92 };
      bob = 0;
    }

    const hipY = -84 + crouch;
    const shoulderY = -128 + crouch + bob * 0.4;
    const headY = shoulderY - 26;

    // Cape / cloak behind the body.
    ctx.fillStyle = this.def.id === 'pyra' ? '#7a1a0e' : '#1b4a6b';
    ctx.beginPath();
    ctx.moveTo(-6, shoulderY + 6);
    ctx.lineTo(-34 + Math.sin(now * 0.05) * 3, -10);
    ctx.lineTo(-10, -2);
    ctx.closePath();
    ctx.fill();

    // Legs.
    this._limb(ctx, -6, hipY, legF.x, legF.y, c.dark, 11);
    this._limb(ctx, 6, hipY, legB.x, legB.y, c.dark, 11);
    // Boots.
    ctx.fillStyle = c.dark;
    ctx.fillRect(legF.x - 4, legF.y - 8, 22, 9);
    ctx.fillRect(legB.x - 4, legB.y - 8, 22, 9);

    // Torso.
    ctx.fillStyle = c.main;
    ctx.beginPath();
    ctx.moveTo(-20, hipY + 4);
    ctx.lineTo(-24, shoulderY + 8);
    ctx.lineTo(24, shoulderY + 8);
    ctx.lineTo(20, hipY + 4);
    ctx.closePath();
    ctx.fill();
    // Chest plate / belt.
    ctx.fillStyle = c.dark;
    ctx.fillRect(-21, hipY - 2, 42, 8);
    ctx.fillStyle = c.accent;
    ctx.fillRect(-4, hipY - 2, 8, 8);
    // Shoulder pads.
    ctx.fillStyle = c.light;
    ctx.beginPath();
    ctx.arc(-16, shoulderY + 10, 11, 0, Math.PI * 2);
    ctx.arc(16, shoulderY + 10, 11, 0, Math.PI * 2);
    ctx.fill();

    // Back arm, then head, then front arm (so the front arm reads on top).
    this._limb(ctx, -10, shoulderY + 12, armB.x, armB.y, c.main, 9);
    this._drawHead(ctx, c, headY, lean);
    this._limb(ctx, 10, shoulderY + 12, armF.x, armF.y, c.main, 9);
    // Fists.
    ctx.fillStyle = c.skin;
    ctx.beginPath();
    ctx.arc(armF.x, armF.y, 8, 0, Math.PI * 2);
    ctx.arc(armB.x, armB.y, 7, 0, Math.PI * 2);
    ctx.fill();

    // Special charge glow.
    if (glowOrb) {
      const g = ctx.createRadialGradient(glowOrb.x, glowOrb.y, 2, glowOrb.x, glowOrb.y, glowOrb.r + 14);
      g.addColorStop(0, this.def.special.glow);
      g.addColorStop(1, 'rgba(255, 140, 42, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(glowOrb.x, glowOrb.y, glowOrb.r + 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(glowOrb.x, glowOrb.y, glowOrb.r * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }

    // Slow (frost) tint.
    if (now < this.slowUntil) {
      ctx.fillStyle = 'rgba(127, 216, 255, 0.25)';
      ctx.fillRect(-30, -h - 10, 60, h + 12);
    }

    ctx.restore();
  }

  _limb(ctx, x1, y1, x2, y2, color, w) {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  _drawHead(ctx, c, headY, lean) {
    ctx.save();
    ctx.translate(lean * 0.3, headY);
    // Face.
    ctx.fillStyle = c.skin;
    ctx.beginPath();
    ctx.arc(2, 0, 17, 0, Math.PI * 2);
    ctx.fill();
    // Eyes (fierce, forward).
    ctx.fillStyle = '#1a0a00';
    ctx.fillRect(8, -4, 5, 3);
    if (this.def.id === 'pyra') {
      // Horned ember helm.
      ctx.fillStyle = c.dark;
      ctx.beginPath();
      ctx.moveTo(-14, -8);
      ctx.quadraticCurveTo(-2, -30, 16, -12);
      ctx.lineTo(16, -4);
      ctx.lineTo(-12, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.moveTo(-12, -12);
      ctx.lineTo(-26, -26);
      ctx.lineTo(-8, -18);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(12, -14);
      ctx.lineTo(26, -28);
      ctx.lineTo(16, -12);
      ctx.closePath();
      ctx.fill();
    } else {
      // Frost crown.
      ctx.fillStyle = c.light;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 10 - 5, -10);
        ctx.lineTo(i * 10, -30 - Math.abs(i) * -4);
        ctx.lineTo(i * 10 + 5, -10);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = c.main;
      ctx.beginPath();
      ctx.moveTo(-14, -6);
      ctx.quadraticCurveTo(0, -20, 16, -8);
      ctx.lineTo(14, -2);
      ctx.lineTo(-12, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  _drawKO(ctx, c, h) {
    // Lying flat on the ground, stars circling the head.
    ctx.fillStyle = c.main;
    ctx.fillRect(-h * 0.45, -16, h * 0.9, 30);
    ctx.fillStyle = c.dark;
    ctx.fillRect(-h * 0.45, 6, h * 0.9, 8);
    ctx.fillStyle = c.skin;
    ctx.beginPath();
    ctx.arc(h * 0.48, 0, 16, 0, Math.PI * 2);
    ctx.fill();
    // Dizzy stars.
    ctx.fillStyle = c.accent;
    for (let i = 0; i < 3; i++) {
      const a = (Date.now() / 300 + i * 2.1) % (Math.PI * 2);
      ctx.beginPath();
      ctx.arc(h * 0.48 + Math.cos(a) * 26, -26 + Math.sin(a) * 8, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
