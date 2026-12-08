// Sunset Strikers — the pitch itself: mowing stripes, white markings, the
// two goals with nets, and the corner flags. Pure drawing, no game state.

import { PITCH } from './config.js';

const LINE = '#f8fafc';
const STRIPE_A = '#16a34a';
const STRIPE_B = '#15803d';

export function drawPitch(ctx) {
  const { left, top, right, bottom, centerX, centerY, goalTop, goalBottom, goalDepth } = PITCH;
  const width = right - left;
  const height = bottom - top;

  // Grass: alternating mowing stripes.
  const stripes = 11;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? STRIPE_A : STRIPE_B;
    ctx.fillRect(left + (width / stripes) * i, top, width / stripes + 1, height);
  }

  // Subtle vignette so the ball and kits pop against the grass.
  const shade = ctx.createRadialGradient(centerX, centerY, height * 0.3, centerX, centerY, width * 0.62);
  shade.addColorStop(0, 'rgba(255,255,255,0.05)');
  shade.addColorStop(1, 'rgba(0,0,0,0.16)');
  ctx.fillStyle = shade;
  ctx.fillRect(left, top, width, height);

  ctx.strokeStyle = LINE;
  ctx.fillStyle = LINE;
  ctx.lineWidth = 3;

  // Outer boundary.
  ctx.strokeRect(left, top, width, height);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(centerX, top);
  ctx.lineTo(centerX, bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(centerX, centerY, 82, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(centerX, centerY, 5, 0, Math.PI * 2);
  ctx.fill();

  // Penalty areas and six-yard boxes, both ends.
  for (const side of [1, -1]) {
    const boxX = side === 1 ? left : right - 150;
    ctx.strokeRect(boxX, centerY - 132, 150, 264);
    const sixX = side === 1 ? left : right - 62;
    ctx.strokeRect(sixX, centerY - 78, 62, 156);
    // Penalty spot and arc.
    const spotX = side === 1 ? left + 104 : right - 104;
    ctx.beginPath();
    ctx.arc(spotX, centerY, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    const arcX = side === 1 ? left + 150 : right - 150;
    const start = side === 1 ? -Math.PI / 3.2 : Math.PI - Math.PI / 3.2;
    const end = side === 1 ? Math.PI / 3.2 : Math.PI + Math.PI / 3.2;
    ctx.arc(arcX, centerY, 72, start, end, side === -1);
    ctx.stroke();
  }

  // Corner arcs.
  for (const [cx, cy, a0] of [
    [left, top, 0],
    [right, top, Math.PI / 2],
    [right, bottom, Math.PI],
    [left, bottom, -Math.PI / 2],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 14, a0, a0 + Math.PI / 2);
    ctx.stroke();
  }

  drawGoal(ctx, left, goalTop, goalBottom, goalDepth, -1);
  drawGoal(ctx, right, goalTop, goalBottom, goalDepth, 1);
  drawCornerFlags(ctx);
}

function drawGoal(ctx, x, goalTop, goalBottom, goalDepth, dir) {
  const mouth = goalBottom - goalTop;
  // Net: a pale mesh behind the mouth, deeper on the outside.
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(x + (dir === 1 ? 0 : -goalDepth), goalTop, goalDepth, mouth);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const gx = x + (dir === 1 ? (goalDepth / 4) * i : -(goalDepth / 4) * i);
    ctx.beginPath();
    ctx.moveTo(gx, goalTop);
    ctx.lineTo(gx, goalBottom);
    ctx.stroke();
  }
  for (let i = 0; i <= 5; i++) {
    const gy = goalTop + (mouth / 5) * i;
    ctx.beginPath();
    ctx.moveTo(x + (dir === 1 ? 0 : -goalDepth), gy);
    ctx.lineTo(x, gy);
    ctx.stroke();
  }
  // Posts and crossbar: thick white, so a goal reads at a glance.
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x, goalTop);
  ctx.lineTo(x, goalBottom);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x, goalTop, 5, 0, Math.PI * 2);
  ctx.arc(x, goalBottom, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawCornerFlags(ctx) {
  const { left, top, right, bottom } = PITCH;
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 2;
  for (const [x, y, dy] of [
    [left, top, 1],
    [right, top, 1],
    [right, bottom, -1],
    [left, bottom, -1],
  ]) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + dy * 16);
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(x, y + dy * 16);
    ctx.lineTo(x + 10, y + dy * 13);
    ctx.lineTo(x, y + dy * 10);
    ctx.closePath();
    ctx.fill();
  }
}
