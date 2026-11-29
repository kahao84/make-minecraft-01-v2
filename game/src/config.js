// Skyfall Isles — tuning constants, the ten block kinds, and the sky palettes.
// Lengths are in tiles, times in seconds. Gravity is a sign: +1 pulls down, -1 pulls up.

export const STEP = 1 / 60;
export const VIEW = { width: 1280, height: 720 };
export const TILE = 32;

/** The sky is a tall letterbox of floating rock: an upper band and its mirror below. */
export const WORLD = { width: 140, height: 112 };

/** Gravity turns over every 40 seconds; the last 5 are the warning. */
export const FLIP_PERIOD = 40;
export const FLIP_WARNING = 5;
/** A full day tints the sky for three minutes. */
export const DAY_PERIOD = 180;
export const LIVES = 3;
export const GEM_TOTAL = 6;

export const AIR = 0;
export const SKYGRASS = 1;
export const CLOUDSTONE = 2;
export const CLOUDWOOD = 3;
export const LEAVES = 4;
export const CRYSTAL = 5;
export const GEM = 6;
export const SAND = 7;
export const WATER = 8;
export const LANTERN = 9;
export const CLOUD = 10;

/**
 * The ten kinds of block. `hardness` is the seconds a tool needs at full speed;
 * `loose` blocks obey gravity, `soft` blocks give way faster, `bounce` blocks kick back.
 */
export const BLOCKS = [
  { name: 'Air', color: '#000000', dark: '#000000', light: '#000000', solid: false, loose: false, soft: true, hardness: 0, bounce: 0 },
  { name: 'Skygrass', color: '#5aa94c', dark: '#3e7c39', light: '#8fd177', solid: true, loose: false, soft: false, hardness: 0.34, bounce: 0 },
  { name: 'Cloudstone', color: '#7f8ca0', dark: '#5d697c', light: '#aeb9c9', solid: true, loose: false, soft: false, hardness: 0.58, bounce: 0 },
  { name: 'Cloudwood', color: '#9a6a45', dark: '#6f4a31', light: '#c08f63', solid: true, loose: false, soft: false, hardness: 0.48, bounce: 0 },
  { name: 'Leaves', color: '#5cb768', dark: '#3f8a4d', light: '#8edb8f', solid: true, loose: false, soft: true, hardness: 0.18, bounce: 0 },
  { name: 'Crystal ore', color: '#5a7c93', dark: '#436074', light: '#8fb8cc', solid: true, loose: false, soft: false, hardness: 0.8, bounce: 0 },
  { name: 'Sky-gem', color: '#56e7d2', dark: '#2c9e9a', light: '#c7fff5', solid: true, loose: false, soft: false, hardness: 1.1, bounce: 0 },
  { name: 'Sand', color: '#ddc68c', dark: '#b7a06a', light: '#f2e2b2', solid: true, loose: true, soft: true, hardness: 0.2, bounce: 0 },
  { name: 'Water', color: '#3d94dd', dark: '#2769aa', light: '#8fd6ff', solid: false, loose: true, soft: true, hardness: 0.14, bounce: 0 },
  { name: 'Lantern', color: '#ffcf6c', dark: '#c98a35', light: '#fff3c4', solid: true, loose: false, soft: true, hardness: 0.3, bounce: 0, glow: true },
  { name: 'Cloud', color: '#eef5ff', dark: '#c3d2e6', light: '#ffffff', solid: true, loose: false, soft: true, hardness: 0.12, bounce: 0.62 },
];

export const HOTBAR = [SKYGRASS, CLOUDSTONE, CLOUDWOOD, LEAVES, SAND, LANTERN, CLOUD, CRYSTAL, WATER];

/** The starting pack: enough to bridge one gap and light the way. */
export const STARTING_KIT = { [CLOUDSTONE]: 24, [CLOUDWOOD]: 12, [LANTERN]: 6, [CLOUD]: 8, [SAND]: 4 };

export const PLAYER = {
  width: 0.72,
  height: 1.62,
  speed: 6.4,
  jump: 12.6,
  gravity: 34,
  maxFall: 28,
  reach: 5.4,
};

/** Nine sky palettes, sampled by time of day. `star` is the star-field strength. */
export const SKY_PHASES = [
  { at: 0.0, top: '#080b22', mid: '#1a2148', low: '#33305e', haze: '#6b5a86', sun: '#dbe4ff', sunAlpha: 0.8, star: 1 },
  { at: 0.16, top: '#1b2857', mid: '#4f4a7c', low: '#a06f89', haze: '#e8a47e', sun: '#ffd9b0', sunAlpha: 0.9, star: 0.55 },
  { at: 0.26, top: '#3a7fbe', mid: '#7fc2e2', low: '#ffd9b8', haze: '#ffe6c4', sun: '#fff5d8', sunAlpha: 0.55, star: 0.1 },
  { at: 0.44, top: '#2f83c9', mid: '#7cc6e6', low: '#c9eff4', haze: '#e9fbff', sun: '#ffffff', sunAlpha: 0.35, star: 0 },
  { at: 0.66, top: '#2b76ba', mid: '#7db9dc', low: '#ffe0ad', haze: '#ffd9a0', sun: '#fff0c0', sunAlpha: 0.45, star: 0 },
  { at: 0.78, top: '#3b4c8f', mid: '#a06f92', low: '#f09a6a', haze: '#ffbd82', sun: '#ffcf8e', sunAlpha: 0.7, star: 0.15 },
  { at: 0.88, top: '#161c40', mid: '#3a3560', low: '#6f4f72', haze: '#a06f80', sun: '#e8d9ff', sunAlpha: 0.6, star: 0.7 },
  { at: 1.0, top: '#080b22', mid: '#1a2148', low: '#33305e', haze: '#6b5a86', sun: '#dbe4ff', sunAlpha: 0.8, star: 1 },
];

export const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
export const SERIF = 'Georgia, "Times New Roman", serif';

export const BEST_KEY = 'skyfall-isles-best';
export const MUTE_KEY = 'skyfall-isles-muted';

/** Fixed decorative star and cloud seeds, so the sky is the same every reload. */
export const SKY_SEED = 0x5c1f11e5;
