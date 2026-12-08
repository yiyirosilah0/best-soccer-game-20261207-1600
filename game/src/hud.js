// Sunset Strikers — everything drawn over the match: the scoreboard and
// clock, the controlled player's stamina, the goal banner, and the title and
// full-time screens. The scoreboard is the match's face in every screenshot.

import { VIEW, TEAMS, MATCH_SECONDS } from './config.js';
import { formatClock } from './rng.js';

export class Hud {
  constructor() {
    this.banner = null; // {text, sub, until}
    this.flashUntil = 0;
  }

  showBanner(text, sub, seconds, now) {
    this.banner = { text, sub, until: now + seconds };
  }

  drawScoreboard(ctx, match) {
    const w = 420;
    const h = 52;
    const x = (VIEW.width - w) / 2;
    const y = 10;
    // Board: dark slab with a thin gold edge.
    ctx.fillStyle = 'rgba(2,6,23,0.88)';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, w, h, 10);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 19px sans-serif';
    ctx.fillText(`${TEAMS.home.short}  ${match.score.home} — ${match.score.away}  ${TEAMS.away.short}`, VIEW.width / 2, y + 17);

    // Clock: counts down, turns red in the last ten seconds.
    const low = match.clock <= 10 && match.phase === 'play';
    ctx.fillStyle = low ? '#f87171' : '#fde68a';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(formatClock(match.clock), VIEW.width / 2, y + 39);
  }

  drawStamina(ctx, player) {
    if (!player) return;
    const w = 190;
    const h = 12;
    const x = 24;
    const y = VIEW.height - 30;
    ctx.fillStyle = 'rgba(2,6,23,0.7)';
    roundRect(ctx, x - 8, y - 16, w + 16, 34, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`STAMINA  #${player.number}`, x, y - 8);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x, y, w, h);
    const frac = player.stamina / 100;
    ctx.fillStyle = frac > 0.5 ? '#22c55e' : frac > 0.25 ? '#f59e0b' : '#ef4444';
    ctx.fillRect(x, y, w * frac, h);
    // Sprint hint.
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '10px sans-serif';
    ctx.fillText('SHIFT sprint', x + w + 10, y + 6);
  }

  drawHints(ctx, phase) {
    if (phase !== 'play') return;
    ctx.fillStyle = 'rgba(2,6,23,0.65)';
    roundRect(ctx, VIEW.width - 332, VIEW.height - 30, 308, 22, 8);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('WASD move · SPACE pass · hold K shoot · click to pass', VIEW.width - 178, VIEW.height - 19);
  }

  drawBanner(ctx, now) {
    if (!this.banner || now > this.banner.until) return;
    const remain = this.banner.until - now;
    const alpha = Math.min(1, remain / 0.4);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 64px sans-serif';
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(2,6,23,0.8)';
    ctx.strokeText(this.banner.text, VIEW.width / 2, 300);
    ctx.fillStyle = '#facc15';
    ctx.fillText(this.banner.text, VIEW.width / 2, 300);
    if (this.banner.sub) {
      ctx.font = 'bold 22px sans-serif';
      ctx.lineWidth = 5;
      ctx.strokeText(this.banner.sub, VIEW.width / 2, 348);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(this.banner.sub, VIEW.width / 2, 348);
    }
    ctx.restore();
  }

  drawShotMeter(ctx, charge) {
    if (charge <= 0) return;
    const w = 150;
    const h = 10;
    const x = (VIEW.width - w) / 2;
    // Low over the crowd, like the stamina bar: clear of the boards.
    const y = VIEW.height - 44;
    ctx.fillStyle = 'rgba(2,6,23,0.75)';
    roundRect(ctx, x - 6, y - 6, w + 12, h + 12, 6);
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = charge > 0.75 ? '#ef4444' : '#facc15';
    ctx.fillRect(x, y, w * charge, h);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SHOT POWER', VIEW.width / 2, y + 22);
  }

  drawTitle(ctx) {
    ctx.fillStyle = 'rgba(2,6,23,0.62)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 76px sans-serif';
    ctx.fillText('SUNSET STRIKERS', VIEW.width / 2, 210);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('Ember Coast  vs  Tidepool United', VIEW.width / 2, 268);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '19px sans-serif';
    ctx.fillText('A 2-minute five-a-side match. Pass, press, shoot — win the cup.', VIEW.width / 2, 312);
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 21px sans-serif';
    ctx.fillText('WASD / arrows — move      SPACE — pass      hold K — shoot', VIEW.width / 2, 372);
    ctx.fillText('Click the pitch to pass there      SHIFT — sprint', VIEW.width / 2, 402);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('Press ENTER to kick off', VIEW.width / 2, 470);
  }

  drawFullTime(ctx, match) {
    ctx.fillStyle = 'rgba(2,6,23,0.66)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText('FULL TIME', VIEW.width / 2, 220);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 40px sans-serif';
    ctx.fillText(
      `${TEAMS.home.name}  ${match.score.home} — ${match.score.away}  ${TEAMS.away.name}`,
      VIEW.width / 2,
      292,
    );
    const result =
      match.score.home > match.score.away
        ? 'Ember Coast lift the Make.fun Cup!'
        : match.score.away > match.score.home
          ? 'Tidepool United lift the Make.fun Cup!'
          : 'Dead level — a draw under the lights.';
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '22px sans-serif';
    ctx.fillText(result, VIEW.width / 2, 344);
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('Press R to play again', VIEW.width / 2, 420);
  }
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
