// Ember Clash — shared constants and the two fighters' data.
// Everything here is original: Pyra the Ember Knight and Glacia the Frost Warden.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 612;
export const ROUND_TIME = 60;
export const GRAVITY = 0.95;
export const WALK_SPEED = 4.4;
export const JUMP_VEL = -17.5;
export const MAX_METER = 100;

// One move's frame data. Times are in frames at 60fps.
function move(dmg, range, startup, active, recovery, hitstop, knock, meter) {
  return { dmg, range, startup, active, recovery, hitstop, knock, meter };
}

export const FIGHTERS = {
  pyra: {
    id: 'pyra',
    name: 'PYRA',
    title: 'the Ember Knight',
    colors: {
      main: '#ff5a2a', dark: '#a32e12', light: '#ffb347',
      accent: '#ffd23f', glow: '#ff7a3c', skin: '#f2c29b',
    },
    height: 168, width: 62,
    speed: 4.6, jumpVel: JUMP_VEL,
    jab: move(6, 66, 4, 3, 9, 4, 3, 8),
    kick: move(11, 96, 9, 4, 16, 7, 7, 12),
    sweep: move(9, 88, 11, 4, 20, 6, 6, 10),
    upper: move(13, 60, 7, 4, 22, 8, 9, 14),
    special: {
      name: 'Ember Bolt', dmg: 14, cost: 50, speed: 11,
      color: '#ff8c2a', glow: '#ffd23f', radius: 16,
    },
    taunt: 'Feel the forge!',
  },
  glacia: {
    id: 'glacia',
    name: 'GLACIA',
    title: 'the Frost Warden',
    colors: {
      main: '#38b6e8', dark: '#1b5f8a', light: '#aee6ff',
      accent: '#e8fbff', glow: '#6fd3ff', skin: '#dfeef5',
    },
    height: 178, width: 56,
    speed: 4.0, jumpVel: JUMP_VEL - 0.5,
    jab: move(6, 62, 5, 3, 9, 4, 3, 8),
    kick: move(11, 112, 11, 4, 18, 7, 7, 12),
    sweep: move(9, 96, 12, 4, 20, 6, 6, 10),
    upper: move(12, 58, 8, 4, 22, 8, 9, 14),
    special: {
      name: 'Frost Shard', dmg: 13, cost: 50, speed: 9,
      color: '#7fd8ff', glow: '#e8fbff', radius: 14,
    },
    taunt: 'Winter takes all.',
  },
};

export const STAGE = {
  name: 'The Sunken Ember Arena',
  skyTop: '#1d1038',
  skyMid: '#7a2d4d',
  skyLow: '#e8632c',
  sun: '#ffd23f',
  mountainFar: '#4a2350',
  mountainNear: '#2c1440',
  floorTop: '#6b4a35',
  floorBottom: '#2e1c12',
};
