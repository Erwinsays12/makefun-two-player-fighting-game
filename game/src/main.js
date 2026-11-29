// Ember Clash — entry point: the game loop, screens and wiring.
// Title → fight (best of 3) → winner screen. Idle on the title for a while
// and the demo AI takes over so the arena never sits empty.

import { VIEW_H, VIEW_W } from './config.js';
import { Input, KEYS } from './input.js';
import { SoundBank } from './audio.js';
import { Particles } from './particles.js';
import { Stage } from './stage.js';
import { Match } from './match.js';
import { Renderer } from './render.js';
import { applyShot } from './shots.js';
import { mulberry32 } from './rng.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

window.addEventListener('error', (e) => {
  const el = document.getElementById('err');
  if (el) el.textContent = `JS ERROR: ${e.message}`;
});

class Game {
  constructor() {
    this.input = new Input();
    this.input.attach(canvas);
    this.sounds = new SoundBank();
    this.particles = new Particles();
    this.rng = mulberry32(20261129);
    this.stage = new Stage(this.rng);
    this.match = new Match(this.sounds, this.particles);
    this.match.setKeys(KEYS);
    this.renderer = new Renderer();
    this.screen = 'title'; // title | help | fight | end
    this.frame = 0;
    this.idleTime = 0;
    this.p1Lag = 100;
    this.p2Lag = 100;
    this.titleButtons = null;
    this.helpButton = null;
    this.endButton = null;
    this.shotMode = false;
    // A demo fight runs behind the title screen so the arena is alive.
    this.match.startMatch(true);
  }

  startFight(demo) {
    this.screen = 'fight';
    this.match.startMatch(demo);
    this.p1Lag = 100;
    this.p2Lag = 100;
    this.sounds.unlock();
    this.sounds.startMusic();
  }

  backToTitle() {
    this.screen = 'title';
    this.sounds.stopMusic();
    this.match.startMatch(true);
    this.idleTime = 0;
  }

  _inButton(b) {
    return b && this.input.mouse.x >= b.x && this.input.mouse.x <= b.x + b.w
      && this.input.mouse.y >= b.y && this.input.mouse.y <= b.y + b.h;
  }

  update() {
    this.frame++;
    this.stage.update();
    this.particles.update();

    // Health-bar lag drains toward live hp.
    const m = this.match;
    this.p1Lag += (m.p1.hp - this.p1Lag) * 0.03;
    this.p2Lag += (m.p2.hp - this.p2Lag) * 0.03;

    const clicked = this.input.mouse.clicked;
    const enter = this.input.pressed.has('Enter');
    const esc = this.input.pressed.has('Escape');

    if (this.screen === 'title') {
      this.idleTime++;
      if (enter || (clicked && this._inButton(this.titleButtons?.start))) {
        this.startFight(false);
      } else if (clicked && this._inButton(this.titleButtons?.help)) {
        this.screen = 'help';
      } else if (this.input.anyKeyPressed() && !this.shotMode) {
        this.startFight(false);
      }
      // Attract mode: after 12 idle seconds the AI demos the game.
      if (this.idleTime > 720 && m.phase !== 'fight') {
        this.screen = 'fight';
        m.startMatch(true);
        this.sounds.unlock();
      }
      if (this.screen === 'fight') m.update(this.input);
      else m.update(this.input);
    } else if (this.screen === 'help') {
      if (esc || enter || (clicked && this._inButton(this.helpButton))) this.screen = 'title';
    } else if (this.screen === 'fight') {
      if (esc) {
        this.backToTitle();
      } else {
        m.update(this.input);
        if (m.phase === 'matchEnd' && m.phaseTime > 90) this.screen = 'end';
      }
    } else if (this.screen === 'end') {
      if (enter || (clicked && this._inButton(this.endButton))) this.startFight(false);
      if (esc) this.backToTitle();
    }

    this.input.endFrame();
  }

  draw() {
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);
    this.renderer.draw(ctx, this, this.frame);
  }
}

const game = new Game();
const params = new URLSearchParams(window.location.search);
game.shotMode = applyShot(game, params);
if (game.shotMode) {
  // In shot mode the demo AI fights on its own; no music, no gestures needed.
  game.sounds.unlock();
}

let last = 0;
function loop(ts) {
  // Fixed 60fps step; leftover time is dropped, never accumulated.
  if (ts - last >= 1000 / 60) {
    last = ts;
    game.update();
    game.draw();
  }
  window.requestAnimationFrame(loop);
}
window.requestAnimationFrame(loop);
