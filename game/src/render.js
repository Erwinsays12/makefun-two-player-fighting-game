// All drawing of the HUD, announcements and screens: health bars with lag,
// round pips, timer, meter bars, title screen, help overlay and the winner
// screen. The fighters and stage draw themselves.

import { VIEW_H, VIEW_W } from './config.js';

export class Renderer {
  draw(ctx, game, now) {
    const m = game.match;
    game.stage.draw(ctx);
    const shake = game.particles.shakeOffset();
    ctx.save();
    ctx.translate(shake.x, shake.y);

    // Projectiles (under the fighters).
    for (const pr of m.projectiles) this._drawProjectile(ctx, pr, now);

    m.p2.draw(ctx, now);
    m.p1.draw(ctx, now);
    game.particles.draw(ctx);
    ctx.restore();

    if (game.screen === 'fight') {
      this._drawHUD(ctx, m);
      this._drawAnnounce(ctx, m, now);
    }

    if (game.screen === 'title') this._drawTitle(ctx, game, now);
    else if (game.screen === 'help') this._drawHelp(ctx, game);
    else if (game.screen === 'end') this._drawEnd(ctx, game, now);
  }

  _drawProjectile(ctx, pr, now) {
    const g = ctx.createRadialGradient(pr.x, pr.y, 2, pr.x, pr.y, pr.def.radius + 16);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.35, pr.def.glow);
    g.addColorStop(1, 'rgba(255, 140, 42, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(pr.x, pr.y, pr.def.radius + 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pr.def.color;
    ctx.beginPath();
    ctx.arc(pr.x, pr.y, pr.def.radius, 0, Math.PI * 2);
    ctx.fill();
    // Trail.
    ctx.fillStyle = pr.def.glow;
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    ctx.arc(pr.x - pr.dir * 26, pr.y, pr.def.radius * 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  _healthBar(ctx, x, y, w, hp, lagHp, color, flip) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
    ctx.fillRect(x - 3, y - 3, w + 6, 26);
    // Lag (white) bar shows recent damage draining away.
    ctx.fillStyle = '#f5f0e6';
    const lagW = (w * lagHp) / 100;
    if (flip) ctx.fillRect(x + w - lagW, y, lagW, 20);
    else ctx.fillRect(x, y, lagW, 20);
    // Live bar.
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, color);
    grad.addColorStop(1, '#ffd23f');
    ctx.fillStyle = grad;
    const liveW = (w * hp) / 100;
    if (flip) ctx.fillRect(x + w - liveW, y, liveW, 20);
    else ctx.fillRect(x, y, liveW, 20);
    ctx.strokeStyle = '#0e0716';
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 3, y - 3, w + 6, 26);
  }

  _drawHUD(ctx, m) {
    const y = 26;
    // Names.
    ctx.textAlign = 'left';
    ctx.font = 'bold 24px Arial, sans-serif';
    ctx.fillStyle = '#ffb347';
    ctx.fillText('PYRA', 24, y + 58);
    ctx.fillStyle = '#7fd8ff';
    ctx.textAlign = 'right';
    ctx.fillText('GLACIA', VIEW_W - 24, y + 58);

    // Health bars (lag bars ease toward live hp in main.js).
    this._healthBar(ctx, 24, y, 500, m.p1.hp, m.p1Lag, '#ff5a2a', false);
    this._healthBar(ctx, VIEW_W - 524, y, 500, m.p2.hp, m.p2Lag, '#38b6e8', true);

    // Round pips.
    for (let i = 0; i < 2; i++) {
      ctx.fillStyle = i < m.p1.roundsWon ? '#ffd23f' : 'rgba(255, 255, 255, 0.25)';
      ctx.beginPath();
      ctx.arc(150 + i * 26, y + 44, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = i < m.p2.roundsWon ? '#ffd23f' : 'rgba(255, 255, 255, 0.25)';
      ctx.beginPath();
      ctx.arc(VIEW_W - 150 - i * 26, y + 44, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Timer.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
    ctx.beginPath();
    ctx.arc(VIEW_W / 2, y + 10, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(VIEW_W / 2, y + 10, 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 30px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(Math.max(0, m.timer)), VIEW_W / 2, y + 21);

    // Meter bars.
    this._meter(ctx, 24, y + 66, m.p1.meter, '#ff8c2a', false);
    this._meter(ctx, VIEW_W - 224, y + 66, m.p2.meter, '#7fd8ff', true);
    ctx.font = 'bold 13px Arial, sans-serif';
    ctx.fillStyle = '#ffd23f';
    ctx.textAlign = 'left';
    ctx.fillText('METER — H for Ember Bolt', 24, y + 96);
    ctx.textAlign = 'right';
    ctx.fillText('METER — L for Frost Shard', VIEW_W - 24, y + 96);

    // Controls hint during the fight.
    ctx.font = '13px Arial, sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.textAlign = 'center';
    ctx.fillText('P1: A/D move · W jump · S block · F jab · G kick · H special      P2: ←/→ move · ↑ jump · ↓ block · J jab · K kick · L special', VIEW_W / 2, VIEW_H - 12);
  }

  _meter(ctx, x, y, value, color, flip) {
    const w = 200;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillRect(x - 2, y - 2, w + 4, 12);
    ctx.fillStyle = value >= 50 ? color : 'rgba(255, 255, 255, 0.35)';
    const mw = (w * value) / 100;
    if (flip) ctx.fillRect(x + w - mw, y, mw, 8);
    else ctx.fillRect(x, y, mw, 8);
  }

  _drawAnnounce(ctx, m, now) {
    if (m.phase === 'intro' || (m.phase === 'fight' && m.phaseTime < 40)) {
      const text = m.phase === 'intro' ? m.announce : 'FIGHT!';
      const scale = m.phase === 'intro' ? 1 : 1 + Math.max(0, 0.4 - m.phaseTime * 0.01);
      ctx.save();
      ctx.translate(VIEW_W / 2, 300);
      ctx.scale(scale, scale);
      ctx.font = 'bold 84px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 10;
      ctx.strokeStyle = '#1a0a00';
      ctx.strokeText(text, 0, 0);
      ctx.fillStyle = m.announce.includes('K.O.') ? '#ff3b30' : '#ffd23f';
      ctx.fillText(text, 0, 0);
      ctx.restore();
    }
    if (m.phase === 'roundEnd' || m.phase === 'matchEnd') {
      const text = m.announce;
      const pulse = 1 + Math.sin(now * 0.08) * 0.03;
      ctx.save();
      ctx.translate(VIEW_W / 2, 300);
      ctx.scale(pulse, pulse);
      ctx.font = 'bold 92px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 12;
      ctx.strokeStyle = '#1a0a00';
      ctx.strokeText(text, 0, 0);
      ctx.fillStyle = text.includes('WINS') ? '#ffd23f' : '#ff3b30';
      ctx.fillText(text, 0, 0);
      ctx.restore();
      if (m.phase === 'roundEnd' && !m.winner && m.phaseTime > 60) {
        ctx.font = 'bold 26px Arial, sans-serif';
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        ctx.fillText('Next round begins…', VIEW_W / 2, 360);
      }
    }
  }

  _button(ctx, x, y, w, h, label, hovered) {
    ctx.fillStyle = hovered ? '#ffd23f' : '#ff8c2a';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#1a0a00';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = '#1a0a00';
    ctx.font = 'bold 26px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x + w / 2, y + h / 2 + 9);
  }

  _drawTitle(ctx, game, now) {
    // Dim the arena behind the title.
    ctx.fillStyle = 'rgba(10, 4, 20, 0.72)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const flicker = 1 + Math.sin(now * 0.1) * 0.02;
    ctx.save();
    ctx.translate(VIEW_W / 2, 190);
    ctx.scale(flicker, flicker);
    ctx.font = 'bold 96px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 12;
    ctx.strokeStyle = '#1a0a00';
    ctx.strokeText('EMBER CLASH', 0, 0);
    const grad = ctx.createLinearGradient(-260, 0, 260, 0);
    grad.addColorStop(0, '#ff5a2a');
    grad.addColorStop(0.5, '#ffd23f');
    grad.addColorStop(1, '#38b6e8');
    ctx.fillStyle = grad;
    ctx.fillText('EMBER CLASH', 0, 0);
    ctx.restore();

    ctx.font = 'bold 28px Arial, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.fillText('PYRA, the Ember Knight  vs  GLACIA, the Frost Warden', VIEW_W / 2, 250);
    ctx.font = '20px Arial, sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fillText('Best of 3 rounds · 60 seconds a round · First to 2 round wins takes the arena', VIEW_W / 2, 288);

    // Buttons.
    const mx = game.input.mouse.x;
    const my = game.input.mouse.y;
    const startHover = mx > 490 && mx < 790 && my > 340 && my < 400;
    const helpHover = mx > 490 && mx < 790 && my > 420 && my < 470;
    this._button(ctx, 490, 340, 300, 60, '▶  START FIGHT', startHover);
    this._button(ctx, 490, 420, 300, 50, 'HOW TO PLAY', helpHover);
    game.titleButtons = {
      start: { x: 490, y: 340, w: 300, h: 60 },
      help: { x: 490, y: 420, w: 300, h: 50 },
    };

    ctx.font = '17px Arial, sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.fillText('or press ENTER — click a button or use your keyboard', VIEW_W / 2, 510);
    ctx.fillText('P1: A/D move · W jump · S block · F jab · G kick · H special', VIEW_W / 2, 545);
    ctx.fillText('P2: ←/→ move · ↑ jump · ↓ block · J jab · K kick · L special', VIEW_W / 2, 572);
    ctx.fillText('Block with S / ↓ — a special costs 50 meter. Crouch + K sweeps. Jump + F uppercuts.', VIEW_W / 2, 599);
  }

  _drawHelp(ctx, game) {
    ctx.fillStyle = 'rgba(10, 4, 20, 0.88)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 44px Arial, sans-serif';
    ctx.fillText('HOW TO PLAY', VIEW_W / 2, 110);
    ctx.fillStyle = '#fff';
    ctx.font = '21px Arial, sans-serif';
    const lines = [
      'Two fighters, one arena. Win 2 rounds to take the match.',
      '',
      'PYRA (left) — A/D move · W jump · S block · F jab · G kick · H Ember Bolt',
      'GLACIA (right) — ←/→ move · ↑ jump · ↓ block · J jab · K kick · L Frost Shard',
      '',
      'Jab is fast and short. Kick reaches further but recovers slowly.',
      'Crouch + kick sweeps low. Jump + jab is an uppercut that launches.',
      'Hold block to cut damage to a chip — but blocking builds no meter.',
      'Land hits to fill your meter. At 50 meter, unleash your special:',
      'Ember Bolt burns, Frost Shard slows the enemy down.',
      'A round ends by KO or when the 60-second timer runs out.',
    ];
    lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 170 + i * 34));
    const mx = game.input.mouse.x;
    const my = game.input.mouse.y;
    const hover = mx > 540 && mx < 740 && my > 560 && my < 610;
    this._button(ctx, 540, 560, 200, 50, 'BACK', hover);
    game.helpButton = { x: 540, y: 560, w: 200, h: 50 };
    ctx.font = '17px Arial, sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.fillText('or press ESC', VIEW_W / 2, 640);
  }

  _drawEnd(ctx, game, now) {
    const m = game.match;
    ctx.fillStyle = 'rgba(10, 4, 20, 0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const w = m.winner;
    ctx.textAlign = 'center';
    ctx.font = 'bold 72px Arial, sans-serif';
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#1a0a00';
    const text = `${w.def.name} WINS THE MATCH!`;
    ctx.strokeText(text, VIEW_W / 2, 260);
    ctx.fillStyle = w.def.id === 'pyra' ? '#ff8c2a' : '#7fd8ff';
    ctx.fillText(text, VIEW_W / 2, 260);
    ctx.font = '26px Arial, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText(`"${w.def.taunt}"`, VIEW_W / 2, 310);
    ctx.fillText(`Rounds: Pyra ${m.p1.roundsWon} — ${m.p2.roundsWon} Glacia`, VIEW_W / 2, 350);
    const mx = game.input.mouse.x;
    const my = game.input.mouse.y;
    const hover = mx > 490 && mx < 790 && my > 400 && my < 460;
    this._button(ctx, 490, 400, 300, 60, '↻  REMATCH', hover);
    game.endButton = { x: 490, y: 400, w: 300, h: 60 };
    ctx.font = '17px Arial, sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.fillText('or press ENTER for a rematch', VIEW_W / 2, 500);
  }
}
