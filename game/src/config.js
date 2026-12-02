// Tidefire: every tuning number and colour in one place.

export const VIEW = { width: 960, height: 600, horizon: 196 };

export const STEP = 1 / 60;

// Sea lanes from the horizon (far, small, worth more) to the shore (near, big, dangerous).
export const LANES = [
  { y: 236, scale: 0.6, worth: 2.0 },
  { y: 292, scale: 0.76, worth: 1.6 },
  { y: 360, scale: 0.94, worth: 1.3 },
  { y: 440, scale: 1.12, worth: 1.0 },
];

export const PLAYER = {
  y: 542,
  minX: 44,
  maxX: 916,
  speed: 400,
  fireDelay: 0.16,
  twinFireDelay: 0.11,
  shellSpeed: 760,
  maxAim: 1.15, // radians either side of straight up
  hitRadius: 20,
  grazeRadius: 46,
  invulnTime: 2.2,
  startLives: 3,
  maxLives: 5,
  startSalvos: 2,
  maxSalvos: 3,
};

export const CHAIN = { perStep: 5, maxMult: 8 };

export const SCORE = {
  graze: 25,
  torpedo: 60,
  crate: 150,
  waveClear: 1000,
  perfectWave: 2500,
};

// Enemy designs: hp, base points, sailing speed, fire pattern and cooldown range in seconds.
export const ENEMY_TYPES = {
  skiff: { hp: 1, points: 100, speed: 150, fire: null, length: 70, label: 'SKIFF' },
  gunboat: { hp: 3, points: 200, speed: 95, fire: 'aimed', cooldown: [2.2, 3.6], length: 104, label: 'GUNBOAT' },
  sub: { hp: 3, points: 300, speed: 70, fire: 'torpedo', cooldown: [3.0, 4.4], length: 110, label: 'U-RAY SUB' },
  destroyer: { hp: 6, points: 450, speed: 70, fire: 'spread', cooldown: [2.6, 3.8], length: 150, label: 'DESTROYER' },
  bomber: { hp: 2, points: 350, speed: 160, fire: 'bomb', cooldown: [1.4, 2.4], length: 96, label: 'SKY BOMBER' },
  ironmaw: { hp: 60, points: 6000, speed: 40, fire: 'boss', cooldown: [0.5, 0.5], length: 380, label: 'IRONMAW' },
};

export const CRATES = ['twin', 'shield', 'repair', 'salvo'];

// Each wave paints the sky in one of these moods; they cycle as the waves climb.
export const MOODS = [
  {
    name: 'EMBER DUSK',
    sky: ['#12082e', '#4a0f5c', '#d81f6b', '#ff8a3d'],
    sun: ['#fff27a', '#ff4f6d'],
    seaTop: '#3a1360',
    seaBottom: '#04040f',
    glint: '#ff9d5c',
    foam: '#7ef9ff',
  },
  {
    name: 'STORM NIGHT',
    sky: ['#02030d', '#0b1640', '#2a3f8f', '#48c6d9'],
    sun: ['#e9fbff', '#6cc9ff'],
    seaTop: '#0c2b55',
    seaBottom: '#01040a',
    glint: '#8fe8ff',
    foam: '#c3fbff',
  },
  {
    name: 'TOXIC DAWN',
    sky: ['#071a14', '#0f4d3a', '#5fd35a', '#f4ff6b'],
    sun: ['#ffffff', '#c6ff3d'],
    seaTop: '#0f3b3a',
    seaBottom: '#020a09',
    glint: '#d9ff6b',
    foam: '#f5ff9e',
  },
];

export const COLORS = {
  player: '#2ff3ff',
  playerDark: '#0b3c4f',
  enemy: '#ff3b3b',
  enemyTrim: '#ffb02e',
  enemyDark: '#1a0b14',
  shell: '#eaffff',
  enemyShell: '#ff5a1f',
  torpedo: '#fffbe0',
  hud: '#ffffff',
  hudAccent: '#ffe14d',
  danger: '#ff2f5e',
};
