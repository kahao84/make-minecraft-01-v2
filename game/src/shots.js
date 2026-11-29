// Staged screenshot scenes behind ?shot=start|play|under|win|end&seed=N. Each runs the
// real world generation and the real game rules forward, then paints once and sets
// window.__shotReady. Same seed, same frame, every time.
import { CLOUD, CLOUDSTONE, CLOUDWOOD, LANTERN, STEP, TILE, VIEW, WATER } from './config.js';
import { MODE_LOST, MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';

function run(game, seconds, controls = {}) {
  const input = { move: 0, jump: false, mine: false, build: false, mouse: { x: 640, y: 360 }, ...controls };
  for (let i = 0; i < Math.ceil(seconds / STEP); i += 1) game.step(STEP, input);
}

function faceCamera(game) {
  game.snapCamera();
  const c = game.player.centre();
  game.camera.x = Math.max(0, Math.min(game.world.width * TILE - VIEW.width, c.x * TILE - VIEW.width / 2));
  game.camera.y = Math.max(0, Math.min(game.world.height * TILE - VIEW.height, c.y * TILE - VIEW.height / 2 - 40));
}

function spearMining(game, cell) {
  game.target = { x: cell.x, y: cell.y };
  game.mining = { x: cell.x, y: cell.y, progress: 0.64 };
}

export function stageShot(name, game, seed) {
  game.reset(seed);
  game.mode = MODE_TITLE;
  game.best = game.best || 0;

  if (name === 'start') {
    game.mode = MODE_TITLE;
    game.dayTime = 0.3;
    game.clock = 12;
    game.camera.x = Math.max(0, 54 * TILE - VIEW.width / 2);
    game.camera.y = 20 * TILE;
    return;
  }

  game.mode = MODE_PLAY;
  game.dayTime = name === 'under' ? 0.7 : name === 'win' ? 0.53 : name === 'end' ? 0.86 : 0.47;
  game.clock = 26;
  game.blockParticles(0, 0, 0, 0);

  if (name === 'play') {
    game.gems = 2;
    game.mined = 23;
    game.placed = 11;
    game.flipClock = 3.2;
    game.flips = 1;
    game.dayTime = 0.42;
    const central = game.world.state.islands.find((i) => i.id === 'lower-2');
    const gem = game.world.state.gems.find((g) => g.side === 'lower' && g.x >= central.x0 && g.x <= central.x1);
    if (gem) {
      const local = gem.x - central.x0;
      const top = central.topAt[local];
      game.player.spawn(gem.x - 2.05, top - 1.72, 1);
      run(game, 0.3);
      // Open the seam around the gem so its light is visible from the surface.
      game.breakBlock(gem.x, gem.y - 2);
      game.breakBlock(gem.x, gem.y - 1);
      game.breakBlock(gem.x + 1, gem.y - 2);
      game.breakBlock(gem.x + 1, gem.y - 1);
      game.world.set(gem.x - 1, top - 1, LANTERN);
      game.world.set(gem.x + 2, top - 1, CLOUDWOOD);
      game.world.set(gem.x + 2, top - 2, LANTERN);
      game.target = { x: gem.x, y: gem.y };
      game.mining = { x: gem.x, y: gem.y, progress: 0.58 };
      game.sparkle(gem.x, gem.y, '#8dfff0', 9, 1.6);
    }
    const foot = game.player.footCell();
    game.breakBlock(foot.x - 1, foot.y);
    game.breakBlock(foot.x - 2, foot.y);
    game.mined = 23;
    game.placed = 11;
    game.inventory[String(CLOUDSTONE)] = 18;
    game.inventory[String(CLOUDWOOD)] = 9;
    game.inventory[String(LANTERN)] = 5;
    game.gems = 2;
    game.message = 'A flip is coming — find an underside';
    game.messageTimer = 3.5;
    game.player.body.facing = 1;
    game.sparkle(foot.x - 2, foot.y - 3, '#ffe38a', 5, 1.4);
    faceCamera(game);
    return;
  }

  if (name === 'under') {
    game.gravity = -1;
    game.gems = 4;
    game.mined = 41;
    game.placed = 27;
    game.flips = 2;
    game.flipClock = 16;
    game.dayTime = 0.7;
    const island = game.world.state.islands.find((i) => i.id === 'upper-2');
    const local = Math.max(4, Math.min(island.width - 5, 12));
    const x = island.x0 + local;
    const floor = island.bottomAt[local];
    const edge = island.x1 + 1;
    // A deck out past the island's lip, built while gravity pulls up: here it is a floor.
    for (let i = 0; i < 7; i += 1) {
      if (game.world.get(edge + i, floor) === 0) game.buildBlock(edge + i, floor, i === 4 ? LANTERN : CLOUDSTONE);
    }
    for (let i = 1; i < 6; i += 1) {
      if (game.world.get(edge + i, floor - 1) === 0 && i % 3 === 1) game.buildBlock(edge + i, floor - 1, CLOUDWOOD);
    }
    if (game.world.get(edge + 5, floor + 1) === 0) game.buildBlock(edge + 5, floor + 1, CLOUDWOOD);
    if (game.world.get(edge + 5, floor + 2) === 0) game.buildBlock(edge + 5, floor + 2, LANTERN);
    if (game.world.get(edge + 6, floor - 2) === 0) game.buildBlock(edge + 6, floor - 2, CLOUD);
    // A thread of water climbs past the deck: the twist made visible.
    if (game.world.get(edge + 8, floor - 1) === 0) game.world.set(edge + 8, floor - 1, WATER);
    if (game.world.get(edge + 8, floor) === 0) game.world.set(edge + 8, floor, WATER);
    game.placed = 31;
    game.mined = 44;
    game.gems = 4;
    game.inventory[String(CLOUDSTONE)] = 5;
    game.inventory[String(CLOUDWOOD)] = 3;
    game.inventory[String(LANTERN)] = 1;
    game.inventory[String(CLOUD)] = 2;
    // Stand on the new deck, upside down, and keep working a seam above.
    game.player.spawn(edge + 2.4, floor + 1.02, -1);
    game.player.body.onGround = false;
    run(game, 0.35);
    const gem = game.world.state.gems.find((g) => g.side === 'upper' && Math.abs(g.x - x) < 14) ?? game.world.state.gems[0];
    if (gem) spearMining(game, gem);
    game.setMessage('GRAVITY UP · the underside is solid ground', 6);
    game.player.body.facing = 1;
    game.sparkle(edge + 3, floor + 1, '#8dfff0', 8, 1.6);
    faceCamera(game);
    const deckCentre = (edge + 3) * TILE;
    game.camera.x = Math.max(0, Math.min(game.world.width * TILE - VIEW.width, deckCentre - VIEW.width * 0.44));
    game.camera.y = Math.max(0, Math.min(game.world.height * TILE - VIEW.height, (floor + 2) * TILE - VIEW.height * 0.5));
    return;
  }

  if (name === 'win') {
    game.gems = 6;
    game.lives = 2;
    game.mined = 68;
    game.placed = 42;
    game.deaths = 1;
    game.flips = 3;
    game.runTime = 164;
    const a = game.world.state.anchor;
    game.player.spawn(a.x + 0.5 - 0.36, a.y - 4.2, 1);
    game.player.body.onGround = false;
    run(game, 0.4);
    game.mode = MODE_WON;
    game.camera.y = Math.max(0, (a.y * TILE - VIEW.height * 0.62));
    game.camera.x = Math.max(0, Math.min(game.world.width * TILE - VIEW.width, (a.x + 0.5) * TILE - VIEW.width / 2));
    for (let i = 0; i < 60; i += 1) {
      const random = (i * 0.618) % 1;
      game.particles.push({
        x: a.x + (random - 0.5) * 8,
        y: a.y - 2 + ((i * 0.37) % 1 - 0.5) * 6,
        vx: (random - 0.5) * 3,
        vy: -1 - ((i * 0.71) % 1) * 3,
        life: 1.2 + random,
        max: 2.2,
        size: 0.05 + random * 0.09,
        color: i % 2 ? '#ffe48a' : '#8dfff0',
        glow: true,
        gravity: 0,
      });
    }
    return;
  }

  if (name === 'end') {
    game.gems = 3;
    game.lives = 0;
    game.mined = 31;
    game.placed = 14;
    game.deaths = 3;
    game.flips = 2;
    game.runTime = 96;
    game.mode = MODE_LOST;
    game.message = 'The void took you';
    game.messageTimer = 999;
    faceCamera(game);
    return;
  }

  game.mode = MODE_TITLE;
}
