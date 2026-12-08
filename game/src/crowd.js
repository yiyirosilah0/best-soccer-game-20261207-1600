// Sunset Strikers — the crowd: two stands of supporters around the pitch
// who bounce, wave and roar when the ball crosses the line. The excitement
// level is driven by the match (a goal spikes it, then it settles).

import { VIEW } from './config.js';
import { makeRng, range } from './rng.js';

const STAND_TOP = { y: 8, height: 74 };
const STAND_BOTTOM = { y: 648, height: 64 };
const SHIRT_COLORS = ['#f43f5e', '#f59e0b', '#38bdf8', '#a78bfa', '#f8fafc', '#34d399', '#fb7185'];

export class Crowd {
  constructor() {
    this.excitement = 0.25;
    this.time = 0;
    this.fans = [];
    const rng = makeRng(20261207);
    for (const stand of [STAND_TOP, STAND_BOTTOM]) {
      const rows = 3;
      for (let row = 0; row < rows; row++) {
        for (let x = 24; x < VIEW.width - 16; x += 17) {
          this.fans.push({
            x: x + range(rng, -4, 4),
            y: stand.y + 12 + row * 22,
            color: SHIRT_COLORS[Math.floor(rng() * SHIRT_COLORS.length)],
            phase: rng() * Math.PI * 2,
            speed: range(rng, 6, 11),
            arms: rng() > 0.6,
          });
        }
      }
    }
  }

  celebrate(power = 1) {
    this.excitement = Math.min(1, this.excitement + power);
  }

  update(dt) {
    this.time += dt;
    // Excitement fades back to a murmur after the moment passes.
    this.excitement += (0.25 - this.excitement) * 0.25 * dt;
  }

  draw(ctx) {
    // Stand backdrops: dark terraces above and below the pitch.
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, VIEW.width, STAND_TOP.y + STAND_TOP.height);
    ctx.fillRect(0, STAND_BOTTOM.y, VIEW.width, STAND_BOTTOM.height);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, STAND_TOP.y + STAND_TOP.height - 6, VIEW.width, 6);
    ctx.fillRect(0, STAND_BOTTOM.y, VIEW.width, 6);

    // Advertising boards between the stands and the pitch.
    this.drawBoards(ctx, STAND_TOP.y + STAND_TOP.height - 6);
    this.drawBoards(ctx, STAND_BOTTOM.y);

    for (const fan of this.fans) {
      const bounce = Math.sin(this.time * fan.speed + fan.phase) * (1 + this.excitement * 7);
      const y = fan.y - Math.max(0, bounce);
      // Head.
      ctx.fillStyle = '#f2c89b';
      ctx.beginPath();
      ctx.arc(fan.x, y - 6, 3.4, 0, Math.PI * 2);
      ctx.fill();
      // Shirt.
      ctx.fillStyle = fan.color;
      ctx.fillRect(fan.x - 4, y - 3, 8, 7);
      // Arms in the air when the crowd is roaring.
      if (fan.arms && this.excitement > 0.55) {
        ctx.strokeStyle = fan.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(fan.x - 4, y - 2);
        ctx.lineTo(fan.x - 8, y - 10);
        ctx.moveTo(fan.x + 4, y - 2);
        ctx.lineTo(fan.x + 8, y - 10);
        ctx.stroke();
      }
    }
  }

  drawBoards(ctx, y) {
    const ads = [
      { text: 'SUNSET STRIKERS', bg: '#f97316' },
      { text: 'EMBER COAST FC', bg: '#0ea5a5' },
      { text: 'MAKE.FUN CUP', bg: '#7c3aed' },
      { text: 'TIDEPOOL UTD', bg: '#dc2626' },
    ];
    const width = VIEW.width / ads.length;
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ads.forEach((ad, i) => {
      ctx.fillStyle = ad.bg;
      ctx.fillRect(i * width, y - 14, width, 14);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(ad.text, i * width + width / 2, y - 7);
    });
  }
}
