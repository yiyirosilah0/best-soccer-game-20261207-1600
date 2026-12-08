// Sunset Strikers — team brains. Teammates spread out and make runs so a
// pass has somewhere to go; opponents press the carrier, mark up, and shoot
// when the goal is in range. The human's team plays the same way off the ball.

import { AI, PITCH, PHYSICS, TEAMS } from './config.js';
import { angleTo, clamp, distance } from './rng.js';

function goalCenter(teamKey) {
  const dir = TEAMS[teamKey].attackDir;
  const x = dir === 1 ? PITCH.right : PITCH.left;
  return { x, y: PITCH.centerY };
}

function ownGoalCenter(teamKey) {
  const dir = TEAMS[teamKey].attackDir;
  const x = dir === 1 ? PITCH.left : PITCH.right;
  return { x, y: PITCH.centerY };
}

// Where a player should stand when their team has the ball: shifted up the
// pitch toward the goal they attack, spread across the width.
export function attackSpot(player, ball) {
  const team = TEAMS[player.team];
  const shift = team.attackDir * 130;
  const spread = player.role === 'DF' ? 0.25 : player.role === 'MF' ? 0.55 : 0.8;
  const x = clamp(player.homeX + shift * spread + (ball.x - PITCH.centerX) * 0.22, PITCH.left + 20, PITCH.right - 20);
  const y = clamp(player.homeY + (ball.y - PITCH.centerY) * 0.3, PITCH.top + 20, PITCH.bottom - 20);
  return { x, y };
}

// Where a player should stand when defending: between the ball and their
// own goal, tightened toward the middle.
export function defendSpot(player, ball) {
  const own = ownGoalCenter(player.team);
  const t = player.role === 'GK' ? 0.06 : player.role === 'DF' ? 0.3 : 0.45;
  const x = own.x + (ball.x - own.x) * t;
  const y = own.y + (ball.y - own.y) * (player.role === 'GK' ? 0.55 : 0.35);
  return {
    x: clamp(x, PITCH.left - 24, PITCH.right + 24),
    y: clamp(y, PITCH.top + 20, PITCH.bottom - 20),
  };
}

// The goalkeeper: hold the line, shuffle with the ball, and dive at shots.
export function keeperMove(player, ball, dt) {
  const own = ownGoalCenter(player.team);
  const dir = TEAMS[player.team].attackDir;
  const targetX = own.x + dir * AI.keeperLine;
  let targetY = PITCH.centerY + (ball.y - PITCH.centerY) * 0.55;
  let speed = PHYSICS.playerMaxSpeed * 0.8;

  // A fast ball heading for the goal: dive across to cut it off.
  const goal = goalCenter(player.team === 'home' ? 'away' : 'home');
  const incoming = ball.free && ball.speed > 380;
  const headingHere = incoming && Math.sign(ball.vx) === -TEAMS[player.team].attackDir;
  if (headingHere) {
    const timeToLine = Math.abs((own.x - ball.x) / (ball.vx || 1));
    const arriveY = ball.y + ball.vy * timeToLine;
    if (timeToLine < 0.9 && arriveY > PITCH.goalTop - 30 && arriveY < PITCH.goalBottom + 30) {
      targetY = clamp(arriveY, PITCH.goalTop + 6, PITCH.goalBottom - 6);
      speed = PHYSICS.sprintMaxSpeed;
    }
  }
  player.steerTo(targetX, targetY, dt, speed);
}

// One AI-controlled outfield player, per frame.
export function aiMove(player, match, dt) {
  const { ball, players } = match;
  const team = players[player.team];
  const hasBall = ball.owner && ball.owner.team === player.team;
  const isCarrier = ball.owner === player;

  if (player.role === 'GK') {
    keeperMove(player, ball, dt);
    return;
  }

  if (isCarrier) {
    // With the ball: dribble toward the goal, away from the nearest marker.
    const goal = goalCenter(player.team);
    const opponents = players[player.team === 'home' ? 'away' : 'home'];
    let nearest = null;
    let nearestDist = Infinity;
    for (const opp of opponents) {
      const d = player.distanceTo(opp.x, opp.y);
      if (d < nearestDist) {
        nearestDist = d;
        nearest = opp;
      }
    }
    let tx = goal.x;
    let ty = goal.y;
    if (nearest && nearestDist < 70) {
      // Sidestep the press: veer away from the marker.
      const away = angleTo(nearest.x, nearest.y, player.x, player.y);
      tx = player.x + Math.cos(away) * 120 + (goal.x - player.x) * 0.4;
      ty = player.y + Math.sin(away) * 120;
    }
    player.steerTo(tx, ty, dt, PHYSICS.playerMaxSpeed * 0.92);
    maybeAct(player, match, dt);
    return;
  }

  if (hasBall) {
    // A teammate has it: make a run into space.
    const spot = attackSpot(player, ball);
    player.steerTo(spot.x, spot.y, dt, PHYSICS.playerMaxSpeed * 0.85);
    return;
  }

  // Defending: the nearest two press, the rest hold the shape.
  const carrier = ball.owner;
  const distToBall = carrier ? player.distanceTo(carrier.x, carrier.y) : Infinity;
  const mates = team.filter((p) => p.role !== 'GK' && p !== player);
  const closerMates = mates.filter(
    (p) => (carrier ? p.distanceTo(carrier.x, carrier.y) : Infinity) < distToBall,
  ).length;
  if (carrier && distToBall < AI.pressRadius && closerMates < 1) {
    player.steerTo(carrier.x, carrier.y, dt, PHYSICS.sprintMaxSpeed * 0.94);
  } else {
    const spot = defendSpot(player, ball);
    player.steerTo(spot.x, spot.y, dt, PHYSICS.playerMaxSpeed * 0.8);
  }
}

// The carrier's brain: pass when a teammate is open, shoot in range.
function maybeAct(player, match, dt) {
  const { ball, rng } = match;
  const goal = goalCenter(player.team);
  const distGoal = distance(player.x, player.y, goal.x, goal.y);
  const roll = rng();

  if (distGoal < AI.shootRange && roll < AI.shootChancePerSecond * dt) {
    match.shoot(player, 0.45 + rng() * 0.4);
    return;
  }
  if (roll < AI.passChancePerSecond * dt) {
    const mate = bestPassTarget(player, match);
    if (mate) match.passTo(player, mate);
  }
}

// The open teammate: the one furthest up the pitch who is not marked.
export function bestPassTarget(player, match) {
  const mates = match.players[player.team].filter((p) => p !== player && p.role !== 'GK');
  if (mates.length === 0) return null;
  const dir = TEAMS[player.team].attackDir;
  let best = null;
  let bestScore = -Infinity;
  for (const mate of mates) {
    const forward = (mate.x - player.x) * dir;
    const dist = player.distanceTo(mate.x, mate.y);
    const opponents = match.players[player.team === 'home' ? 'away' : 'home'];
    let nearestOpp = Infinity;
    for (const opp of opponents) nearestOpp = Math.min(nearestOpp, mate.distanceTo(opp.x, opp.y));
    const score = forward * 1.4 + nearestOpp * 0.8 - dist * 0.25;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}
