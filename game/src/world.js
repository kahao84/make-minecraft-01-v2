// The world: two mirrored bands of floating islands, their ten block kinds, the six
// sky-gems buried in them, and the rule that makes the sky dangerous — sand and water
// always obey the current pull of gravity, whichever way it points.
import {
  AIR, BLOCKS, CLOUD, CLOUDSTONE, CLOUDWOOD, CRYSTAL, GEM, LANTERN, LEAVES, SAND,
  SKYGRASS, WATER, WORLD,
} from './config.js';
import { createRandom } from './random.js';

const W = WORLD.width;
const H = WORLD.height;

/** Five islands in the upper sky; each has a matching island hung below it. */
const ISLAND_LAYOUT = [
  { cx: 16, width: 15, top: 33, depth: 7, treed: true },
  { cx: 40, width: 19, top: 27, depth: 8, treed: true, pond: true },
  { cx: 69, width: 29, top: 31, depth: 11, treed: false },
  { cx: 98, width: 18, top: 26, depth: 8, treed: true },
  { cx: 121, width: 20, top: 34, depth: 9, treed: true, pond: true },
];

export function createWorld(seed) {
  const random = createRandom(seed);
  const cells = new Uint8Array(W * H);
  const state = {
    seed,
    gems: [],
    islands: [],
    freeClouds: [],
    anchor: null,
    spawn: { x: 0, y: 0 },
    settleClock: 0,
    drained: 0,
  };

  const index = (x, y) => y * W + x;
  const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const get = (x, y) => (inside(x, y) ? cells[index(x, y)] : AIR);
  const set = (x, y, id) => {
    if (inside(x, y)) cells[index(x, y)] = id;
  };
  const solid = (x, y) => BLOCKS[get(x, y)].solid;
  const liquid = (x, y) => get(x, y) === WATER;

  /** Fill the body of one island and return its column profile. */
  function carveIsland(spec, isUpper) {
    const topAt = new Int16Array(spec.width).fill(H);
    const bottomAt = new Int16Array(spec.width).fill(-1);
    const x0 = spec.cx - Math.floor(spec.width / 2);
    const half = spec.width / 2;
    for (let i = 0; i < spec.width; i += 1) {
      const x = x0 + i;
      if (x < 1 || x >= W - 1) continue;
      const t = (x - spec.cx) / half;
      const belly = Math.sqrt(Math.max(0, 1 - t * t));
      const dome = Math.round((1 - belly) * 2.4 + (random() - 0.5) * 0.9);
      const top = spec.top + dome;
      const depth = Math.max(2, Math.round(spec.depth * (0.28 + 0.72 * belly) + (random() - 0.5) * 1.2));
      const bottom = Math.min(H - 2, top + depth);
      topAt[i] = top;
      bottomAt[i] = bottom;
      for (let y = top; y <= bottom; y += 1) {
        const edge = bottom - y === 0 || y === top;
        set(x, y, y === top ? SKYGRASS : CLOUDSTONE);
        if (!edge && random() < 0.055) set(x, y, CRYSTAL);
      }
    }
    return { ...spec, upper: isUpper, x0, x1: x0 + spec.width - 1, topAt, bottomAt };
  }

  function plantTree(island, side) {
    const span = island.width - 4;
    const local = 2 + Math.floor(random() * Math.max(1, span));
    const x = island.x0 + local;
    if (get(x, island.topAt[local]) !== SKYGRASS) return;
    const base = island.topAt[local];
    const trunk = 2 + Math.floor(random() * 2);
    for (let i = 1; i <= trunk; i += 1) set(x, base - i, CLOUDWOOD);
    const crown = base - trunk;
    for (let dy = -2; dy <= 1; dy += 1) {
      for (let dx = -2; dx <= 2; dx += 1) {
        if (Math.abs(dx) + Math.abs(dy) > 3) continue;
        if (dx === 0 && dy > -2) continue;
        if (get(x + dx, crown + dy) === AIR) set(x + dx, crown + dy, LEAVES);
      }
    }
    island.decorTrees = island.decorTrees ?? [];
    island.decorTrees.push({ x, base, trunk, side });
  }

  function digPond(island, localStart) {
    for (let i = 0; i < 5; i += 1) {
      const local = localStart + i;
      const x = island.x0 + local;
      const y = island.topAt[local];
      if (i === 0 || i === 4) set(x, y, SAND);
      else set(x, y, WATER);
    }
  }

  function generate() {
    cells.fill(AIR);
    state.gems.length = 0;
    state.islands.length = 0;
    state.freeClouds.length = 0;
    state.drained = 0;

    ISLAND_LAYOUT.forEach((spec, i) => {
      const upper = carveIsland(spec, true);
      upper.id = `upper-${i}`;
      state.islands.push(upper);

      const mirroredTop = H - 1 - (spec.top + spec.depth) + 1;
      const lowerSpec = { ...spec, top: Math.max(10, H - 1 - (spec.top + spec.depth) + 1) };
      const lower = carveIsland(lowerSpec, false);
      lower.id = `lower-${i}`;
      lower.mirrorOf = upper.id;
      lower.top = lowerSpec.top;
      state.islands.push(lower);

      // Grass tufts and hanging roots are render-only; store their seeds.
      upper.tufts = Array.from({ length: 8 }, () => random());
      lower.tufts = Array.from({ length: 8 }, () => random());

      if (spec.treed) {
        plantTree(upper, 'upper');
        plantTree(lower, 'lower');
        if (random() < 0.5) plantTree(lower, 'lower');
      }
      if (spec.pond) {
        const start = 3 + Math.floor(random() * Math.max(1, spec.width - 11));
        digPond(upper, start);
        digPond(lower, start);
      }
    });

    const upperIslands = state.islands.filter((i) => i.upper);
    const lowerIslands = state.islands.filter((i) => !i.upper);

    // Hanging cloud puffs soften the upper islands' undersides.
    upperIslands.forEach((island) => {
      for (let i = 1; i < island.width - 1; i += 4) {
        if (random() < 0.5) continue;
        const x = island.x0 + i;
        const y = island.bottomAt[i] + 1;
        set(x, y, CLOUD);
        if (random() < 0.4) set(x, y + 1, CLOUD);
      }
    });

    // Free-drifting cloud shelves in the middle sky: landing spots and bridges.
    for (let i = 0; i < 11; i += 1) {
      const cx = 8 + Math.floor(random() * (W - 16));
      const cy = 44 + Math.floor(random() * 12);
      const width = 2 + Math.floor(random() * 4);
      for (let dx = 0; dx < width; dx += 1) {
        if (get(cx + dx, cy) === AIR) set(cx + dx, cy, CLOUD);
      }
      state.freeClouds.push({ x: cx, y: cy, width });
    }

    // Six sky-gems: three in the upper isles' bellies, three under lower isles' grass.
    const upperPicks = [0, 2, 4];
    const lowerPicks = [0, 2, 4];
    upperPicks.forEach((p) => {
      const island = upperIslands[p];
      const local = 3 + Math.floor(random() * Math.max(1, island.width - 6));
      const x = island.x0 + local;
      const y = Math.max(island.topAt[local] + 2, island.bottomAt[local] - 3);
      set(x, y, GEM);
      state.gems.push({ x, y, side: 'upper' });
    });
    lowerPicks.forEach((p) => {
      const island = lowerIslands[p];
      const local = 3 + Math.floor(random() * Math.max(1, island.width - 6));
      const x = island.x0 + local;
      const y = island.topAt[local] + 2 + Math.floor(random() * 2);
      set(x, y, GEM);
      state.gems.push({ x, y, side: 'lower' });
    });

    // The Sky Anchor on the wide central island below.
    const central = lowerIslands[2];
    const ax = central.cx + 5;
    const top = central.topAt[ax - central.x0];
    state.anchor = { x: ax, y: top, radius: 3.1 };
    state.spawn = { x: central.cx - 6 + 0.14, y: central.topAt[central.cx - 6 - central.x0] - 1.7 };
    buildAnchor(central, ax);
    return state;
  }

  /** The anchor: a stone arch with lanterns, standing on the central island. */
  function buildAnchor(island, ax) {
    const columns = [];
    for (let dx = -3; dx <= 3; dx += 1) {
      const local = ax + dx - island.x0;
      if (local < 0 || local >= island.width) continue;
      columns.push({ x: ax + dx, top: island.topAt[local] });
    }
    for (const col of columns) set(col.x, col.top - 1, CLOUDSTONE);
    const left = columns.find((c) => c.x === ax - 3);
    const right = columns.find((c) => c.x === ax + 3);
    if (left && right) {
      for (let i = 2; i <= 5; i += 1) {
        set(left.x, left.top - i, CLOUDSTONE);
        set(right.x, right.top - i, CLOUDSTONE);
      }
      for (let x = ax - 3; x <= ax + 3; x += 1) set(x, Math.min(left.top, right.top) - 6, CLOUDSTONE);
      set(ax - 1, Math.min(left.top, right.top) - 6, LANTERN);
      set(ax + 1, Math.min(left.top, right.top) - 6, LANTERN);
      set(ax, Math.min(left.top, right.top) - 5, CRYSTAL);
      set(ax, left.top - 2, LANTERN);
    }
  }

  /** Break a cell; grass lifts as skygrass, water is scooped, gems never enter the pack. */
  function mine(x, y) {
    const id = get(x, y);
    if (id === AIR || !inside(x, y)) return { id: AIR, moved: null };
    set(x, y, AIR);
    return { id, moved: null };
  }

  /** Put a block in an empty cell. Water may be poured into a dry niche. */
  function place(x, y, id) {
    if (!inside(x, y)) return false;
    const here = get(x, y);
    if (here !== AIR && here !== WATER) return false;
    set(x, y, id);
    return true;
  }

  /**
   * Gravity's reach: sand and water fall toward the current pull. Loose blocks are
   * visited from the far side so a column falls one tile per tick, not all at once.
   */
  function settle(dt, gravity) {
    state.settleClock += dt;
    if (state.settleClock < 0.085) return 0;
    state.settleClock -= 0.085;
    let moved = 0;
    const startY = gravity > 0 ? H - 2 : 1;
    const endY = gravity > 0 ? -1 : H;
    const stepY = gravity > 0 ? -1 : 1;
    for (let y = startY; y !== endY; y += stepY) {
      for (let x = 1; x < W - 1; x += 1) {
        const id = get(x, y);
        if (id !== SAND && id !== WATER) continue;
        const ny = y + gravity;
        const ahead = get(x, ny);
        if (ahead === AIR) {
          set(x, ny, id);
          set(x, y, AIR);
          moved += 1;
          state.drained += id === WATER ? 1 : 0;
          continue;
        }
        if (id === SAND) {
          if (ahead === WATER) {
            set(x, ny, SAND);
            set(x, y, WATER);
            moved += 1;
          }
          continue;
        }
        if (ahead === AIR || ahead === WATER) continue;
        // Water that cannot fall tries one side, but only when it can fall there too.
        const side = ((x + y) & 1) === 0 ? 1 : -1;
        for (const dir of [side, -side]) {
          const nx = x + dir;
          if (get(nx, y) !== AIR) continue;
          if (get(nx, y + gravity) !== AIR) continue;
          set(nx, y, WATER);
          set(x, y, AIR);
          moved += 1;
          break;
        }
      }
    }
    return moved;
  }

  /** The first surface in a column, searching with or against gravity. */
  function reachSurface(x, fromY, gravity) {
    const step = gravity > 0 ? -1 : 1;
    for (let y = fromY; y >= 0 && y < H; y += step) if (solid(x, y)) return y;
    return null;
  }

  generate();
  return {
    state, get, set, solid, liquid, inside, mine, place, settle, reachSurface, generate,
    width: W, height: H, seed,
  };
}
