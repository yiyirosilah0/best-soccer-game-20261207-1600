// Sunset Strikers — the ball: position, velocity and height. A shot rises
// (z climbs and falls under gravity) while its shadow stays on the grass, so
// a lob reads at speed; the trail behind it sells the pace.

import { PITCH, PHYSICS } from './config.js';
import { clamp } from './rng.js';

export class Ball {
  constructor() {
    this.trail = [];
    this.reset(PITCH.centerX, PITCH.centerY);
  }

  reset(x, y) {
    this.x = x;
    this.y = y;
    this.z = 0;
    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    this.owner = null;
    this.lastTouch = null;
    this.kickedAt = -99; // match time of the last kick: the kicker cannot
    this.trail.length = 0; // re-trap their own pass on the first frame.
    this.spin = 0;
  }

  // Mark the ball as just kicked, so the kicker gets a short grace period
  // before they may trap it again.
  markKicked(now) {
    this.kickedAt = now;
  }

  get speed() {
    return Math.hypot(this.vx, this.vy);
  }

  get free() {
    return this.owner === null;
  }

  // A pass: flat, fast, aimed at a point, with a little hop for life.
  kickTo(tx, ty, speed, rise = 26) {
    const dx = tx - this.x;
    const dy = ty - this.y;
    const dist = Math.hypot(dx, dy) || 1;
    this.vx = (dx / dist) * speed;
    this.vy = (dy / dist) * speed;
    this.vz = rise;
    this.owner = null;
  }

  // A shot: hard, rising, aimed at the goal mouth with a little error.
  shoot(tx, ty, power) {
    const error = (Math.random() - 0.5) * 26 * (1.15 - power);
    this.kickTo(tx, ty + error, PHYSICS.shootBaseSpeed + PHYSICS.shootChargeSpeed * power, PHYSICS.shootRise * (0.5 + power));
  }

  update(dt) {
    if (this.owner) {
      // Glued a step ahead of its owner's run.
      const o = this.owner;
      this.x = o.x + Math.cos(o.facing) * 16;
      this.y = o.y + Math.sin(o.facing) * 16;
      this.z = 0;
      this.vx = 0;
      this.vy = 0;
      this.vz = 0;
      this.trail.length = 0;
      return;
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.z += this.vz * dt;
    this.vz -= 520 * dt; // gravity pulls a rising shot back down
    if (this.z < 0) {
      this.z = 0;
      this.vz = Math.abs(this.vz) > 60 ? -this.vz * 0.35 : 0;
    }
    const damp = Math.exp(-PHYSICS.ballFriction * dt);
    this.vx *= damp;
    this.vy *= damp;
    if (this.speed < 4) {
      this.vx = 0;
      this.vy = 0;
    }
    this.spin += this.speed * dt * 0.06;

    // Touchlines bounce the ball back in: the match never stops for a throw.
    if (this.y < PITCH.top + 8) {
      this.y = PITCH.top + 8;
      this.vy = Math.abs(this.vy) * PHYSICS.ballWallBounce;
    }
    if (this.y > PITCH.bottom - 8) {
      this.y = PITCH.bottom - 8;
      this.vy = -Math.abs(this.vy) * PHYSICS.ballWallBounce;
    }

    // Trail: the last few ground positions, for the speed streak.
    this.trail.unshift({ x: this.x, y: this.y, z: this.z });
    if (this.trail.length > 7) this.trail.pop();
  }

  // Which end line the ball crossed, if any, and whether it was on target.
  crossedLine() {
    if (this.x < PITCH.left - 4) {
      const onTarget = this.y > PITCH.goalTop && this.y < PITCH.goalBottom && this.z < PITCH.crossbarZ;
      return { side: 'left', goal: onTarget };
    }
    if (this.x > PITCH.right + 4) {
      const onTarget = this.y > PITCH.goalTop && this.y < PITCH.goalBottom && this.z < PITCH.crossbarZ;
      return { side: 'right', goal: onTarget };
    }
    return null;
  }

  draw(ctx) {
    // The trail: fading white streaks behind a fast ball.
    if (this.speed > 260) {
      for (let i = 0; i < this.trail.length; i++) {
        const p = this.trail[i];
        const alpha = 0.28 * (1 - i / this.trail.length);
        ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 7 - i * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const drawX = this.x;
    const drawY = this.y - this.z;
    const radius = 9 + this.z * 0.02;

    // Shadow on the grass: small and sharp under a low ball, wide and faint
    // under a high one — the cue that tells a shot is rising.
    const shadowScale = clamp(1 - this.z / 260, 0.35, 1);
    ctx.fillStyle = `rgba(0,0,0,${(0.32 * shadowScale).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(this.x, this.y + 4, 9 * shadowScale + 2, 4.5 * shadowScale + 1, 0, 0, Math.PI * 2);
    ctx.fill();

    // The ball: white with a dark pentagon and spinning seam dots.
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(drawX, drawY, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(drawX, drawY, radius * 0.38, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 5; i++) {
      const a = this.spin + (i * Math.PI * 2) / 5;
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(drawX + Math.cos(a) * radius * 0.68, drawY + Math.sin(a) * radius * 0.68, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
