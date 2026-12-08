// Sunset Strikers — shared constants: pitch, teams, timing and physics.
// One place for every number the rest of the game reads, so tuning stays here.

export const VIEW = { width: 1280, height: 720 };

// The pitch sits inside the stands: goals on the left and right ends.
export const PITCH = {
  left: 90,
  top: 96,
  right: 1190,
  bottom: 624,
  goalTop: 300,
  goalBottom: 420,
  goalDepth: 26,
  crossbarZ: 42,
};
PITCH.centerX = (PITCH.left + PITCH.right) / 2;
PITCH.centerY = (PITCH.top + PITCH.bottom) / 2;
PITCH.width = PITCH.right - PITCH.left;
PITCH.height = PITCH.bottom - PITCH.top;

export const MATCH_SECONDS = 120;
export const TEAM_SIZE = 5;

export const TEAMS = {
  home: {
    key: 'home',
    name: 'Ember Coast',
    short: 'EMB',
    shirt: '#f97316',
    shorts: '#7c2d12',
    socks: '#fdba74',
    attackDir: 1, // attacks the right-hand goal
  },
  away: {
    key: 'away',
    name: 'Tidepool United',
    short: 'TID',
    shirt: '#0ea5a5',
    shorts: '#134e4a',
    socks: '#5eead4',
    attackDir: -1, // attacks the left-hand goal
  },
};

// Physics and feel, tuned for a fast arcade match.
export const PHYSICS = {
  playerAccel: 1500,
  playerMaxSpeed: 235,
  sprintMaxSpeed: 315,
  sprintDrain: 34, // stamina per second while sprinting
  staminaRegen: 16, // stamina per second while not sprinting
  staminaMinSprint: 12, // need this much to start a sprint
  lowStaminaSpeed: 0.82, // speed factor when stamina is under 25
  ballFriction: 1.35, // exponential damping per second
  ballWallBounce: 0.55,
  passSpeed: 470,
  passLead: 0.22, // seconds of the receiver's motion a pass leads by
  shootBaseSpeed: 540,
  shootChargeSpeed: 640,
  shootRise: 300,
  stealRadius: 24,
  stealHoldSeconds: 0.32,
  trapRadius: 26,
  trapMaxSpeed: 560,
  keeperReach: 34,
};

export const AI = {
  pressRadius: 250, // defenders inside this chase the carrier
  supportSpread: 150, // how far teammates spread from the ball
  shootRange: 330, // inside this, attackers may shoot
  shootChancePerSecond: 0.55,
  passChancePerSecond: 0.9,
  keeperLine: 26, // how far off the line the keeper stands
  reactionSeconds: 0.22,
};

export const CROWD = {
  rowsTop: 3,
  rowsBottom: 3,
  excitementDecay: 0.25, // per second after a goal
};
