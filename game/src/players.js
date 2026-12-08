// Sunset Strikers — the players: one entity per footballer, with a role, a
// home position to return to, stamina that sprinting drains, and the kit
// drawing that makes each team readable at a glance.

import { PITCH, PHYSICS, TEAMS } from './config.js';
import { clamp, distance } from './rng.js';

export const ROLES = ['GK', 'DF', 'DF', 'MF', 'FW'];

const FORMATION = {
  // Home-team shape, as fractions of the pitch from the left goal.
  home: [
    { x: 0.04, y: 0.5, role: 'GK' },
    { x: 0.22, y: 0.28, role: 'DF' },
    { x: 0.22, y: 0.72, role: 'DF' },
    { x: 0.48, y: 0.5, role: 'MF' },
    { x: 0.68, y: 0.5, role: 'FW' },
  ],
  // Away-team shape, mirrored, so both teams read the same way.
  away: [
    { x: 0.96, y: 0.5, role: 'GK' },
    { x: 0.78, y: 0.28, role: 'DF' },
    { x: 0.78, y: 0.72, role: 'DF' },
    { x: 0.52, y: 0.5, role: 'MF' },
    { x: 0.32, y: 0.5, role: 'FW' },
  ],
};

export class Player {
  constructor(teamKey, index, number) {
    const team = TEAMS[teamKey];
    this.team = teamKey;
    this.role = ROLES[index];
    this.number = number;
    this.shirt = team.shirt;
    this.shorts = team.shorts;
    const spot = FORMATION[teamKey][index];
    this.homeX = PITCH.left + spot.x * PITCH.width;
    this.homeY = PITCH.top + spot.y * PITCH.height;
    this.x = this.homeX;
    this.y = this.homeY;
    this.vx = 0;
    this.vy = 0;
    this.facing = team.attackDir === 1 ? 0 : Math.PI;
    this.stamina = 100;
    this.sprinting = false;
    this.controlled = false;
    this.pressTimer = 0;
    this.aiTarget = null;
    this.runCycle = Math.random() * Math.PI * 2;
  }

  get speed() {
    return Math.hypot(this.vx, this.vy);
  }

  get tired() {
    return this.stamina < 25;
  }

  // Move toward a point at up to maxSpeed, with acceleration so players
  // feel weighty instead of teleporting.
  steerTo(tx, ty, dt, maxSpeed) {
    const dx = tx - this.x;
    const dy = ty - this.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 4) {
      this.vx *= Math.exp(-6 * dt);
      this.vy *= Math.exp(-6 * dt);
      return;
    }
    const want = Math.min(maxSpeed, dist * 6);
    const ax = (dx / dist) * PHYSICS.playerAccel;
    const ay = (dy / dist) * PHYSICS.playerAccel;
    this.vx += ax * dt;
    this.vy += ay * dt;
    const sp = Math.hypot(this.vx, this.vy);
    if (sp > want) {
      this.vx = (this.vx / sp) * want;
      this.vy = (this.vy / sp) * want;
    }
    if (sp > 20) this.facing = Math.atan2(this.vy, this.vx);
  }

  // Direct control: the human's keys drive this player, sprinting on Shift.
  drive(axis, sprint, dt) {
    const wantSprint = sprint && this.stamina > PHYSICS.staminaMinSprint;
    this.sprinting = wantSprint && (axis.x !== 0 || axis.y !== 0);
    let max = this.sprinting ? PHYSICS.sprintMaxSpeed : PHYSICS.playerMaxSpeed;
    if (this.tired) max *= PHYSICS.lowStaminaSpeed;
    if (axis.x === 0 && axis.y === 0) {
      this.vx *= Math.exp(-8 * dt);
      this.vy *= Math.exp(-8 * dt);
    } else {
      this.vx += axis.x * PHYSICS.playerAccel * dt;
      this.vy += axis.y * PHYSICS.playerAccel * dt;
      const sp = Math.hypot(this.vx, this.vy);
      if (sp > max) {
        this.vx = (this.vx / sp) * max;
        this.vy = (this.vy / sp) * max;
      }
      this.facing = Math.atan2(axis.y, axis.x);
    }
    this.stamina = clamp(
      this.stamina + (this.sprinting ? -PHYSICS.sprintDrain : PHYSICS.staminaRegen) * dt,
      0,
      100,
    );
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    // Stay on the pitch (goalkeepers may step a little behind the line).
    const margin = this.role === 'GK' ? 30 : 10;
    this.x = clamp(this.x, PITCH.left - margin, PITCH.right + margin);
    this.y = clamp(this.y, PITCH.top + 8, PITCH.bottom - 8);
    this.runCycle += this.speed * dt * 0.05;
  }

  distanceTo(x, y) {
    return distance(this.x, this.y, x, y);
  }

  draw(ctx, ball) {
    const isCarrier = ball.owner === this;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(this.x, this.y + 12, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Controlled player: a gold ring and a small arrow above, so the human
    // always knows who they are driving.
    if (this.controlled) {
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(this.x, this.y, 19, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(this.x, this.y - 30);
      ctx.lineTo(this.x - 6, this.y - 21);
      ctx.lineTo(this.x + 6, this.y - 21);
      ctx.closePath();
      ctx.fill();
    }

    // Legs: two little strides that swing with the run cycle.
    const stride = Math.sin(this.runCycle) * (this.speed > 30 ? 4 : 0);
    ctx.strokeStyle = this.shorts;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(this.x - 4, this.y + 8);
    ctx.lineTo(this.x - 4 + stride, this.y + 15);
    ctx.moveTo(this.x + 4, this.y + 8);
    ctx.lineTo(this.x + 4 - stride, this.y + 15);
    ctx.stroke();

    // Shirt: a bold disc in the team colour, ringed dark for readability.
    ctx.fillStyle = this.shirt;
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(this.x, this.y, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Head.
    ctx.fillStyle = '#f2c89b';
    ctx.beginPath();
    ctx.arc(this.x, this.y - 15, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1f2937';
    ctx.beginPath();
    ctx.arc(this.x, this.y - 17, 7, Math.PI, 0);
    ctx.fill();

    // Shirt number, white on the team colour.
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(this.number), this.x, this.y + 0.5);

    // The ball carrier gets a bright ring: possession must read instantly.
    if (isCarrier) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.x, this.y, 16, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

export function makeTeam(teamKey) {
  const numbers = teamKey === 'home' ? [1, 4, 5, 8, 9] : [1, 2, 3, 7, 10];
  return numbers.map((number, index) => new Player(teamKey, index, number));
}
