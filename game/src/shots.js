// Staged shots for screenshots: ?shot=start | fight | clash | ko (&seed=N).
// Each one sets the match up in a real, playable state and lets the demo AI
// fight, so the screenshots are genuine renders of the game's own code.

import { mulberry32 } from './rng.js';

export function applyShot(game, params) {
  const shot = params.get('shot');
  if (!shot) return false;
  const seed = Number(params.get('seed') || '1');
  game.rng = mulberry32(seed);
  const m = game.match;

  if (shot === 'start') {
    game.screen = 'title';
    return true;
  }

  if (shot === 'fight') {
    game.screen = 'fight';
    m.startMatch(true);
    // Skip the intro and drop both fighters into a mid-fight brawl.
    m.phase = 'fight';
    m.phaseTime = 30;
    m.timer = 47;
    m.p1.hp = 62;
    m.p2.hp = 71;
    m.p1.meter = 64;
    m.p2.meter = 38;
    m.p1.x = 520;
    m.p2.x = 760;
    return true;
  }

  if (shot === 'clash') {
    game.screen = 'fight';
    m.startMatch(true);
    m.phase = 'fight';
    m.phaseTime = 30;
    m.timer = 33;
    m.p1.hp = 48;
    m.p2.hp = 55;
    m.p1.meter = 20;
    m.p2.meter = 12;
    m.p1.x = 430;
    m.p2.x = 850;
    // Both specials already flying at each other.
    m.projectiles.push({
      x: 560, y: 516, dir: 1, def: m.p1.def.special, owner: m.p1,
      dead: false, life: 200,
      update() { this.x += this.dir * this.def.speed; },
    });
    m.projectiles.push({
      x: 720, y: 516, dir: -1, def: m.p2.def.special, owner: m.p2,
      dead: false, life: 200,
      update() { this.x += this.dir * this.def.speed; },
    });
    return true;
  }

  if (shot === 'ko') {
    game.screen = 'fight';
    m.startMatch(true);
    m.phase = 'roundEnd';
    m.phaseTime = 0;
    m.timer = 21;
    m.p1.hp = 34;
    m.p2.hp = 0;
    m.p1.meter = 80;
    m.p2.meter = 10;
    m.p1.roundsWon = 1;
    m.p2.roundsWon = 0;
    m.p1.setState('win');
    m.p2.setState('ko');
    m.p1.x = 560;
    m.p2.x = 820;
    m.roundWinner = m.p1;
    m.announce = 'K.O.!';
    game.particles.burst(800, 500, '#7fd8ff', 24);
    game.particles.spark(800, 500, '#ffd23f', 14, 6);
    return true;
  }

  return false;
}
