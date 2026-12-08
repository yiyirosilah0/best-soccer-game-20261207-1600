// Sunset Strikers — the match itself: the loop, the phases (title, kick-off,
// play, goal, full time), possession, passing, shooting, steals, goals and
// restarts. This file wires the pitch, players, ball, crowd and HUD together.

import { VIEW, PITCH, MATCH_SECONDS, PHYSICS, TEAMS, AI } from './config.js';
import { makeRng, clamp, distance } from './rng.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { drawPitch } from './pitch.js';
import { Ball } from './ball.js';
import { makeTeam } from './players.js';
import { aiMove, bestPassTarget } from './ai.js';
import { Crowd } from './crowd.js';
import { Hud } from './hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const sounds = new SoundBank();
const input = new Input(canvas);
const crowd = new Crowd();
const hud = new Hud();
const rng = makeRng(0x5a11e9);

const match = {
  phase: 'title', // title | kickoff | play | goal | fulltime
  clock: MATCH_SECONDS,
  score: { home: 0, away: 0 },
  players: { home: makeTeam('home'), away: makeTeam('away') },
  ball: new Ball(),
  controlled: null,
  phaseUntil: 0,
  charge: 0,
  charging: false,
  now: 0,
  goals: [],
  paused: false,
};

const allPlayers = () => [...match.players.home, ...match.players.away];

function setControlled(player) {
  for (const p of allPlayers()) p.controlled = false;
  match.controlled = player;
  if (player) player.controlled = true;
}

// The human drives the outfield player of their team nearest the ball; on a
// turnover the control switches to the new nearest player automatically.
function refreshControl() {
  const mine = match.players.home;
  const ball = match.ball;
  let best = null;
  let bestDist = Infinity;
  for (const p of mine) {
    if (p.role === 'GK') continue;
    const d = p.distanceTo(ball.x, ball.y);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  if (best && best !== match.controlled) setControlled(best);
}

function resetPositions(kickoffTeam) {
  for (const p of allPlayers()) {
    p.x = p.homeX;
    p.y = p.homeY;
    p.vx = 0;
    p.vy = 0;
    p.stamina = 100;
    p.pressTimer = 0;
  }
  // The kick-off team lines up around the centre spot.
  const team = match.players[kickoffTeam];
  const fw = team.find((p) => p.role === 'FW');
  const mf = team.find((p) => p.role === 'MF');
  fw.x = PITCH.centerX - (kickoffTeam === 'home' ? 26 : -26);
  fw.y = PITCH.centerY;
  mf.x = PITCH.centerX + (kickoffTeam === 'home' ? 30 : -30);
  mf.y = PITCH.centerY + 40;
  match.ball.reset(PITCH.centerX, PITCH.centerY);
  match.ball.owner = fw;
  match.ball.lastTouch = fw;
  refreshControl();
}

function startMatch() {
  match.score.home = 0;
  match.score.away = 0;
  match.clock = MATCH_SECONDS;
  match.goals = [];
  resetPositions('home');
  match.phase = 'kickoff';
  match.phaseUntil = match.now + 1.1;
  hud.showBanner('KICK-OFF', 'Ember Coast vs Tidepool United', 1.0, match.now);
  sounds.whistle(1);
}

function goalScored(scoringTeam) {
  match.score[scoringTeam]++;
  const scorer = match.ball.lastTouch;
  const name = scorer ? `#${scorer.number} ${TEAMS[scoringTeam].name}` : TEAMS[scoringTeam].name;
  match.goals.push({ team: scoringTeam, clock: match.clock });
  match.phase = 'goal';
  match.phaseUntil = match.now + 2.6;
  hud.showBanner('GOAL!', `${name} — ${match.score.home} : ${match.score.away}`, 2.4, match.now);
  crowd.celebrate(1);
  sounds.setExcitement(1);
  sounds.cheer(1);
  sounds.goalHorn();
  match.ball.reset(PITCH.centerX, PITCH.centerY);
}

function goalKick(defendingTeam) {
  // Ball behind the goal, off target: the defending keeper takes it.
  const keeper = match.players[defendingTeam].find((p) => p.role === 'GK');
  const gx = defendingTeam === 'home' ? PITCH.left + 90 : PITCH.right - 90;
  match.ball.reset(gx, PITCH.centerY);
  match.ball.owner = keeper;
  match.ball.lastTouch = keeper;
  refreshControl();
}

function endMatch() {
  match.phase = 'fulltime';
  sounds.whistle(3);
  sounds.setExcitement(0.3);
}

export function passTo(from, target) {
  if (match.ball.owner !== from) return;
  const leadX = target.x + target.vx * 0.22;
  const leadY = target.y + target.vy * 0.22;
  match.ball.kickTo(leadX, leadY, PHYSICS.passSpeed, 20);
  match.ball.lastTouch = from;
  match.ball.markKicked(match.now);
  sounds.pass();
}

export function shoot(player, power) {
  if (match.ball.owner !== player) return;
  const goal = { x: player.team === 'home' ? PITCH.right : PITCH.left, y: PITCH.centerY };
  // Aim inside the mouth, away from the keeper's side.
  const keeper = match.players[player.team === 'home' ? 'away' : 'home'].find((p) => p.role === 'GK');
  const awayFromKeeper = keeper.y > PITCH.centerY ? -1 : 1;
  const targetY = PITCH.centerY + awayFromKeeper * 34;
  match.ball.shoot(goal.x, targetY, clamp(power, 0.15, 1));
  match.ball.lastTouch = player;
  match.ball.markKicked(match.now);
  sounds.kick(0.5 + power * 0.5);
  match.charge = 0;
  match.charging = false;
}

// The human's pass: toward the best teammate in the direction they face,
// or toward the clicked point when the mouse chose one.
function humanPass(clickPoint) {
  const me = match.controlled;
  if (!me || match.ball.owner !== me) return;
  if (clickPoint) {
    match.ball.kickTo(clickPoint.x, clickPoint.y, PHYSICS.passSpeed, 20);
    match.ball.lastTouch = me;
    match.ball.markKicked(match.now);
    sounds.pass();
    return;
  }
  const mate = bestPassTarget(me, match);
  if (mate) passTo(me, mate);
}

function humanShoot() {
  const me = match.controlled;
  if (!me) return;
  shoot(me, match.charge);
}

// Steals: a defender glued to the carrier for a beat wins the ball loose.
function trySteals(dt) {
  const carrier = match.ball.owner;
  if (!carrier) return;
  const opponents = match.players[carrier.team === 'home' ? 'away' : 'home'];
  for (const opp of opponents) {
    if (opp.role === 'GK') continue;
    const d = opp.distanceTo(carrier.x, carrier.y);
    if (d < PHYSICS.stealRadius) {
      opp.pressTimer += dt;
      if (opp.pressTimer > PHYSICS.stealHoldSeconds) {
        // The ball pops loose toward the defender's goal.
        match.ball.owner = null;
        match.ball.lastTouch = opp;
        const dir = TEAMS[opp.team].attackDir;
        match.ball.vx = dir * 160 + (Math.random() - 0.5) * 120;
        match.ball.vy = (Math.random() - 0.5) * 200;
        match.ball.vz = 60;
        match.ball.markKicked(match.now);
        opp.pressTimer = 0;
        sounds.kick(0.3);
        refreshControl();
        return;
      }
    } else {
      opp.pressTimer = Math.max(0, opp.pressTimer - dt * 2);
    }
  }
}

// A loose ball is trapped by the first player it reaches slowly enough.
// The player who just kicked it gets a short grace period first, so a pass
// cannot be re-trapped by its own passer on the first frame.
function tryTraps() {
  const ball = match.ball;
  if (!ball.free || ball.speed > PHYSICS.trapMaxSpeed) return;
  for (const p of allPlayers()) {
    if (p === ball.lastTouch && match.now - ball.kickedAt < 0.4) continue;
    if (p.distanceTo(ball.x, ball.y) < PHYSICS.trapRadius) {
      ball.owner = p;
      ball.lastTouch = p;
      ball.vx = 0;
      ball.vy = 0;
      ball.vz = 0;
      if (p.team === 'home') refreshControl();
      return;
    }
  }
}

// Keepers smother slow balls that roll into their box.
function keeperSaves() {
  const ball = match.ball;
  if (!ball.free) return;
  for (const teamKey of ['home', 'away']) {
    const keeper = match.players[teamKey].find((p) => p.role === 'GK');
    if (keeper === ball.lastTouch && match.now - ball.kickedAt < 0.4) continue;
    if (keeper.distanceTo(ball.x, ball.y) < PHYSICS.keeperReach && ball.speed < 700) {
      ball.owner = keeper;
      ball.lastTouch = keeper;
      ball.vx = 0;
      ball.vy = 0;
      ball.vz = 0;
      if (teamKey === 'home') refreshControl();
    }
  }
}

function update(dt) {
  crowd.update(dt);
  sounds.setExcitement(crowd.excitement);

  if (match.phase === 'title') {
    if (input.wasPressed('enter', ' ')) {
      sounds.ensure();
      sounds.click();
      startMatch();
    }
    return;
  }

  if (match.phase === 'fulltime') {
    if (input.wasPressed('r', 'enter')) {
      sounds.click();
      startMatch();
    }
    return;
  }

  if (match.phase === 'kickoff') {
    if (match.now >= match.phaseUntil) match.phase = 'play';
    return;
  }

  if (match.phase === 'goal') {
    if (match.now >= match.phaseUntil) {
      const conceded = match.goals[match.goals.length - 1].team === 'home' ? 'away' : 'home';
      resetPositions(conceded);
      match.phase = 'kickoff';
      match.phaseUntil = match.now + 1.1;
    }
    return;
  }

  // --- play ---
  match.clock -= dt;
  if (match.clock <= 0) {
    match.clock = 0;
    endMatch();
    return;
  }

  // The human's player.
  const me = match.controlled;
  if (me) {
    me.drive(input.moveAxis(), input.sprint, dt);
    if (input.passPressed) humanPass(null);
    if (input.clicked && match.ball.owner === me) humanPass(input.clicked);
    if (input.shootPressed && match.ball.owner === me) {
      match.charging = true;
      match.charge = 0;
    }
    if (match.charging) {
      match.charge = clamp(match.charge + dt / 0.7, 0, 1);
      if (!input.shootHeld) humanShoot();
    }
  }

  // Everyone else plays their role.
  for (const p of allPlayers()) {
    if (p === me) continue;
    aiMove(p, { ball: match.ball, players: match.players, rng, shoot, passTo }, dt);
  }

  // Integrate every player's movement before the ball moves.
  for (const p of allPlayers()) p.update(dt);

  // The ball and what happens to it.
  match.ball.update(dt);
  trySteals(dt);
  tryTraps();
  keeperSaves();

  const crossed = match.ball.crossedLine();
  if (crossed) {
    if (crossed.goal) {
      const scoring = crossed.side === 'right' ? 'home' : 'away';
      goalScored(scoring);
    } else {
      const defending = crossed.side === 'right' ? 'away' : 'home';
      goalKick(defending);
    }
  }

  // Control follows the ball when the team changes or the carrier changes.
  if (match.ball.owner && match.ball.owner.team === 'home' && match.ball.owner !== me) {
    refreshControl();
  }
}

function render() {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  crowd.draw(ctx);
  drawPitch(ctx);
  // Depth order: the ball's shadow is on the grass, players behind the ball
  // when it is high, so draw players first, then the ball.
  for (const p of allPlayers()) p.draw(ctx, match.ball);
  match.ball.draw(ctx);
  hud.drawScoreboard(ctx, match);
  hud.drawStamina(ctx, match.controlled);
  hud.drawHints(ctx, match.phase);
  hud.drawShotMeter(ctx, match.charge);
  hud.drawBanner(ctx, match.now);
  if (match.phase === 'title') hud.drawTitle(ctx);
  if (match.phase === 'fulltime') hud.drawFullTime(ctx, match);
}

// Posed scenes for the screenshots (?shot=kickoff|pass|shot|goal): the match
// is set up mid-moment and frozen, so every shot shows the full game.
function applyShotPreset(name) {
  startMatch();
  match.phase = 'play';
  match.paused = true;
  // Posed shots are frozen frames: drop the kick-off banner so it cannot
  // ghost across the pitch (the goal preset sets its own banner below).
  hud.banner = null;
  const home = match.players.home;
  const away = match.players.away;
  const fw = home.find((p) => p.role === 'FW');
  const mf = home.find((p) => p.role === 'MF');
  const df = home.find((p) => p.role === 'DF');
  const oppFw = away.find((p) => p.role === 'FW');
  const oppMf = away.find((p) => p.role === 'MF');

  if (name === 'pass') {
    match.clock = 87;
    fw.x = 760; fw.y = 330;
    mf.x = 560; mf.y = 430;
    df.x = 380; df.y = 300;
    oppFw.x = 700; oppFw.y = 420;
    oppMf.x = 880; oppMf.y = 300;
    match.ball.reset(620, 390);
    match.ball.vx = 420; match.ball.vy = -90; match.ball.vz = 30;
    match.ball.owner = null;
    match.ball.lastTouch = mf;
    refreshControl();
  } else if (name === 'shot') {
    match.clock = 54;
    fw.x = 980; fw.y = 360;
    mf.x = 820; mf.y = 470;
    df.x = 640; df.y = 300;
    oppFw.x = 900; oppFw.y = 250;
    oppMf.x = 1050; oppMf.y = 480;
    const keeper = away.find((p) => p.role === 'GK');
    keeper.x = 1150; keeper.y = 400;
    match.ball.reset(1010, 355);
    match.ball.vx = 640; match.ball.vy = -30; match.ball.vz = 190;
    // Frozen mid-flight: lift the ball itself, not just its velocity, so
    // the shadow on the grass sells that the shot is rising.
    match.ball.z = 120;
    match.ball.trail = [
      { x: 960, y: 350, z: 60 },
      { x: 920, y: 348, z: 25 },
      { x: 885, y: 346, z: 8 },
    ];
    match.ball.owner = null;
    match.ball.lastTouch = fw;
    match.charge = 0.85;
    refreshControl();
  } else if (name === 'goal') {
    match.clock = 41;
    match.score.home = 1;
    match.score.away = 0;
    fw.x = 1080; fw.y = 380;
    mf.x = 900; mf.y = 300;
    df.x = 760; df.y = 480;
    oppFw.x = 1000; oppFw.y = 250;
    match.ball.reset(1178, 360);
    match.ball.owner = null;
    match.ball.lastTouch = fw;
    crowd.celebrate(1);
    hud.showBanner('GOAL!', '#9 Ember Coast — 1 : 0', 999, match.now);
    refreshControl();
  }
  // 'kickoff' keeps the fresh startMatch pose: 0-0, ball on the spot.
}

function frame(timestamp) {
  const now = timestamp / 1000;
  const dt = Math.min(0.05, now - (frame.last ?? now));
  frame.last = now;
  match.now = now;
  if (!match.paused) update(dt);
  render();
  input.endFrame();
  requestAnimationFrame(frame);
}

// Exposed for the headless play-test: the test reads the match state and
// drives input through the same keys a player would press.
window.__match = match;
window.__input = input;

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  sounds.ensure();
  applyShotPreset(shot);
  render();
  requestAnimationFrame(frame);
} else {
  resetPositions('home');
  requestAnimationFrame(frame);
}
