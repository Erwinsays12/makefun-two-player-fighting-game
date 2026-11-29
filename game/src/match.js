// The match: rounds, timer, hit resolution, projectiles and the demo AI.
// One match is best of 3 rounds; a round ends by KO or by the 60-second timer.

import { FIGHTERS, GROUND_Y, ROUND_TIME, VIEW_W } from './config.js';
import { Fighter } from './fighter.js';
import { clamp, mulberry32 } from './rng.js';

export class Projectile {
  constructor(x, y, dir, def, owner) {
    this.x = x;
    this.y = y;
    this.dir = dir;
    this.def = def;
    this.owner = owner;
    this.dead = false;
    this.life = 240;
  }

  update() {
    this.x += this.dir * this.def.speed;
    this.life--;
    if (this.x < -40 || this.x > VIEW_W + 40 || this.life <= 0) this.dead = true;
  }
}

export class Match {
  constructor(sounds, particles) {
    this.sounds = sounds;
    this.particles = particles;
    this.rng = mulberry32(20261129);
    this.p1 = new Fighter(FIGHTERS.pyra, 380, 0);
    this.p2 = new Fighter(FIGHTERS.glacia, 900, 1);
    this.round = 1;
    this.phase = 'intro'; // intro | fight | roundEnd | matchEnd
    this.phaseTime = 0;
    this.timer = ROUND_TIME;
    this.frame = 0;
    this.hitstop = 0;
    this.winner = null;
    this.roundWinner = null;
    this.projectiles = [];
    this.announce = 'ROUND 1';
    this.demo = false; // attract mode: both fighters AI-controlled
    this.ai = { p1: null, p2: null };
  }

  startRound() {
    this.p1.reset(380, 0);
    this.p2.reset(900, 1);
    this.projectiles = [];
    this.timer = ROUND_TIME;
    this.phase = 'intro';
    this.phaseTime = 0;
    this.announce = `ROUND ${this.round}`;
    this.roundWinner = null;
    this.hitstop = 0;
  }

  startMatch(demo) {
    this.demo = !!demo;
    this.p1.roundsWon = 0;
    this.p2.roundsWon = 0;
    this.round = 1;
    this.startRound();
  }

  update(input) {
    this.frame++;
    this.phaseTime++;

    if (this.phase === 'intro') {
      if (this.phaseTime === 1) this.sounds.round();
      if (this.phaseTime > 75) {
        this.phase = 'fight';
        this.phaseTime = 0;
        this.announce = 'FIGHT!';
      }
      this.p1.update(this._blankInput(), this.frame, false);
      this.p2.update(this._blankInput(), this.frame, false);
      return;
    }

    if (this.phase === 'fight') {
      // Timer counts down once per second (60 frames).
      if (this.frame % 60 === 0) this.timer--;
      if (this.timer <= 0) {
        this._endRound(this.p1.hp === this.p2.hp ? null : this.p1.hp > this.p2.hp ? this.p1 : this.p2);
        return;
      }
    }

    const frozen = this.hitstop > 0;
    if (this.hitstop > 0) this.hitstop--;

    const in1 = this._controlFor(this.p1, this.p2, input, 'p1');
    const in2 = this._controlFor(this.p2, this.p1, input, 'p2');
    this.p1.update(in1, this.frame, frozen);
    this.p2.update(in2, this.frame, frozen);

    // Facing: fighters always face each other when free.
    if (!this.p1.busy && !this.p2.busy) {
      this.p1.facing = this.p1.x < this.p2.x ? 1 : -1;
      this.p2.facing = this.p2.x < this.p1.x ? 1 : -1;
    }

    // Keep bodies from overlapping.
    const minGap = 58;
    if (Math.abs(this.p1.x - this.p2.x) < minGap && Math.abs(this.p1.y - this.p2.y) < 120) {
      const mid = (this.p1.x + this.p2.x) / 2;
      this.p1.x = Math.min(this.p1.x, mid - minGap / 2);
      this.p2.x = Math.max(this.p2.x, mid + minGap / 2);
      if (this.p1.x < this.p2.x) {
        this.p1.x = mid - minGap / 2;
        this.p2.x = mid + minGap / 2;
      }
    }
    this.p1.x = clamp(this.p1.x, 60, 1220);
    this.p2.x = clamp(this.p2.x, 60, 1220);

    // Melee hits.
    if (this.phase === 'fight') {
      this._resolveMelee(this.p1, this.p2);
      this._resolveMelee(this.p2, this.p1);
    }

    // Specials spawn a projectile at the end of startup.
    for (const f of [this.p1, this.p2]) {
      if (f.attack === 'special' && !f.projectileSpawned) {
        const m = f.moveData();
        if (f.stateTime >= 10) {
          f.projectileSpawned = true;
          this.projectiles.push(new Projectile(
            f.x + f.facing * 50, f.y - 96, f.facing, f.def.special, f,
          ));
          this.sounds.special();
          this.particles.ring(f.x + f.facing * 50, f.y - 96, f.def.special.color);
        }
      }
      if (f.attack !== 'special') f.projectileSpawned = false;
    }

    // Projectiles move and hit.
    for (const pr of this.projectiles) {
      pr.update();
      const target = pr.owner === this.p1 ? this.p2 : this.p1;
      if (!pr.dead && target.bodyHit(pr.x, pr.y)) {
        pr.dead = true;
        this._applyHit(pr.owner, target, pr.def.dmg, 8, pr.def.color, { slow: pr.owner.def.id === 'glacia' });
      }
    }
    this.projectiles = this.projectiles.filter((p) => !p.dead);

    // KO check.
    if (this.phase === 'fight') {
      if (this.p1.hp <= 0 || this.p2.hp <= 0) {
        this._endRound(this.p1.hp <= 0 ? this.p2 : this.p1);
      }
    }

    if (this.phase === 'roundEnd' && this.phaseTime > 150) {
      if (this.winner) {
        this.phase = 'matchEnd';
        this.phaseTime = 0;
      } else {
        this.round++;
        this.startRound();
      }
    }
  }

  _blankInput() {
    return {
      forward: false, back: false, jump: false, block: false, crouch: false,
      jab: false, kick: false, special: false, anyAttack: false, upHeld: false,
    };
  }

  _controlFor(self, foe, input, key) {
    if (this.phase !== 'fight') return this._blankInput();
    if (this.demo) return this._aiInput(self, foe);
    const map = input.player(key === 'p1' ? this._keys.p1 : this._keys.p2, self.facing);
    return {
      forward: map.forward, back: map.back, jump: map.jump,
      block: map.block, crouch: map.crouch,
      jab: map.jab, kick: map.kick, special: map.special,
      anyAttack: map.anyAttack, upHeld: input.down.has(key === 'p1' ? 'KeyW' : 'ArrowUp'),
    };
  }

  setKeys(keys) {
    this._keys = keys;
  }

  _aiInput(self, foe) {
    const dist = Math.abs(self.x - foe.x);
    const toward = self.x < foe.x ? 1 : -1;
    const facing = self.facing;
    const fwd = toward === facing;
    const r = this.rng();
    const out = this._blankInput();
    if (self.busy) return out;
    // Occasionally hold block when the foe is mid-attack.
    if (foe.attack && dist < 180 && r < 0.3) {
      out.block = true;
      out.crouch = true;
      return out;
    }
    if (dist > 130) {
      out.forward = true;
      if (r < 0.05) out.jump = true;
    } else if (dist > 70) {
      if (r < 0.35) out.forward = true;
      else if (r < 0.55) out.jab = true;
      else if (r < 0.7) out.kick = true;
      else if (r < 0.75 && self.meter >= 50) out.special = true;
      else if (r < 0.8) out.jump = true;
    } else {
      if (r < 0.3) out.jab = true;
      else if (r < 0.5) out.kick = true;
      else if (r < 0.58) out.crouch = true, out.kick = true;
      else if (r < 0.63 && self.meter >= 50) out.special = true;
      else if (r < 0.7) out.back = true;
      else if (r < 0.75) out.jump = true;
    }
    return out;
  }

  _resolveMelee(attacker, defender) {
    if (!attacker.attackActive() || attacker.attackHit) return;
    const m = attacker.moveData();
    const front = attacker.attackFront();
    const inRange = attacker.facing === 1
      ? front >= defender.x - defender.width * 0.5 && attacker.x < defender.x
      : front <= defender.x + defender.width * 0.5 && attacker.x > defender.x;
    const heightOk = Math.abs(attacker.y - defender.y) < 130 || attacker.attack === 'upper';
    if (inRange && heightOk) {
      attacker.attackHit = true;
      this._applyHit(attacker, defender, m.dmg, m.knock, attacker.def.colors.accent, {
        hitstop: m.hitstop,
      });
    }
  }

  _applyHit(attacker, defender, dmg, knock, color, opts) {
    const res = defender.takeHit(dmg, knock, attacker, opts);
    const hx = defender.x - attacker.facing * 20;
    const hy = defender.y - 110;
    if (res.blocked) {
      this.sounds.block();
      this.particles.spark(hx, hy, '#9fd8ff', 8, 4);
      this.particles.damageNumber(defender.x, defender.y - 190, 'BLOCK', '#9fd8ff');
    } else {
      if (dmg >= 11) this.sounds.heavyHit();
      else this.sounds.hit();
      this.hitstop = opts.hitstop ?? 6;
      this.particles.spark(hx, hy, color, dmg >= 11 ? 18 : 10, 6);
      this.particles.addShake(dmg >= 11 ? 7 : 3);
      this.particles.damageNumber(defender.x, defender.y - 190, `-${dmg}`, '#ffd23f');
      if (opts.slow) defender.slowUntil = this.frame + 150;
      if (defender.hp <= 0) {
        this.sounds.ko();
        this.particles.burst(hx, hy, color, 30);
        this.particles.ring(hx, hy, color);
        this.particles.addShake(12);
      }
    }
  }

  _endRound(winner) {
    this.roundWinner = winner;
    this.phase = 'roundEnd';
    this.phaseTime = 0;
    this.announce = winner ? 'K.O.!' : 'TIME UP — DRAW';
    if (winner) {
      winner.roundsWon++;
      const loser = winner === this.p1 ? this.p2 : this.p1;
      loser.setState('ko');
      winner.setState('win');
      if (winner.roundsWon >= 2) {
        this.winner = winner;
        this.announce = `${winner.def.name} WINS!`;
      }
    } else {
      this.p1.setState('idle');
      this.p2.setState('idle');
    }
    this.sounds.bell();
  }
}
