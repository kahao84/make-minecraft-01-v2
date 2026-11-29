// The running game: gravity turns over every forty seconds, the islander mines and
// builds, storm wisps patrol the gap between the bands, and the Sky Anchor waits for
// all six gems. Title, play, pause, win and loss are modes here; drawing lives in render.js.
import {
  AIR, BLOCKS, CLOUD, CLOUDSTONE, DAY_PERIOD, FLIP_PERIOD, FLIP_WARNING,
  GEM, GEM_TOTAL, HOTBAR, LANTERN, LIVES, PLAYER, SAND, STARTING_KIT, TILE, VIEW,
  WATER, WORLD,
} from './config.js';
import { createPlayer } from './player.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';

export const MODE_TITLE = 'title';
export const MODE_PLAY = 'play';
export const MODE_PAUSE = 'pause';
export const MODE_WON = 'won';
export const MODE_LOST = 'lost';

const SAVE_MESSAGE = 1.8;

export function createGame(seed, audio) {
  const game = {
    seed,
    world: createWorld(seed),
    player: null,
    audio,
    mode: MODE_TITLE,
    gravity: 1,
    dayTime: 0.33,
    time: 0,
    clock: 0,
    flipClock: FLIP_PERIOD,
    lastWarn: 0,
    camera: { x: 0, y: 0, shake: 0 },
    particles: [],
    wisps: [],
    mining: null,
    mineTick: 0,
    placeCooldown: 0,
    buildMode: false,
    slot: 0,
    inventory: {},
    collected: new Set(),
    target: null,
    message: '',
    messageTimer: 0,
    invuln: 0,
    flash: 0,
    respawn: 0,
    deaths: 0,
    flips: 0,
    gems: 0,
    mined: 0,
    placed: 0,
    best: 0,
    runTime: 0,
    noiseSeed: (seed >>> 0) || 1,
    anchorPulse: 0,
    titleSeed: String(seed),
    titleEditing: false,
    titleHowTo: false,
    pauseConfirm: false,
    shot: null,
    audioMuted: false,
  };

  game.player = createPlayer(game.world);
  resetInventory();
  makeWisps(seed);
  spawnPlayer();
  snapCamera();

  function resetInventory() {
    game.inventory = {};
    for (const id of Object.keys(STARTING_KIT)) game.inventory[id] = STARTING_KIT[id];
  }

  function makeWisps(wispSeed) {
    const random = createRandom(wispSeed ^ 0x9e3779b9);
    game.wisps = [];
    for (let i = 0; i < 4; i += 1) {
      game.wisps.push({
        x: 16 + random() * (WORLD.width - 32),
        baseY: 44 + random() * 13,
        phase: random() * Math.PI * 2,
        speed: 0.8 + random() * 0.8,
        dir: random() < 0.5 ? -1 : 1,
        radius: 1.05,
        bob: 1.4 + random() * 1.8,
      });
    }
  }

  function spawnPlayer(gravity = 1) {
    const s = game.world.state.spawn;
    if (gravity > 0) {
      game.player.spawn(s.x, s.y, 1);
    } else {
      const upper = game.world.state.islands.find((island) => island.id === 'upper-2');
      const x = upper.cx;
      const local = Math.max(0, Math.min(upper.width - 1, x - upper.x0));
      const surface = upper.bottomAt[local];
      game.player.spawn(x - PLAYER.width / 2, surface + 1 + 0.02, -1);
    }
    game.player.body.onGround = false;
  }

  function snapCamera() {
    const c = game.player.centre();
    game.camera.x = clamp(c.x * TILE - VIEW.width / 2, 0, WORLD.width * TILE - VIEW.width);
    game.camera.y = clamp(c.y * TILE - VIEW.height / 2, 0, WORLD.height * TILE - VIEW.height);
    game.camera.shake = 0;
  }

  function reset(newSeed = game.seed) {
    game.seed = newSeed >>> 0;
    game.world = createWorld(game.seed);
    game.player = createPlayer(game.world);
    game.gravity = 1;
    game.flipClock = FLIP_PERIOD;
    game.lastWarn = 0;
    game.time = 0;
    game.clock = 0;
    game.dayTime = 0.33;
    game.gems = 0;
    game.mined = 0;
    game.placed = 0;
    game.deaths = 0;
    game.flips = 0;
    game.lives = LIVES;
    game.collected = new Set();
    game.inventory = {};
    resetInventory();
    game.mining = null;
    game.mineTick = 0;
    game.particles = [];
    game.message = '';
    game.messageTimer = 0;
    game.invuln = 0;
    game.flash = 0;
    game.respawn = 0;
    game.buildMode = false;
    game.slot = 0;
    game.target = null;
    game.pauseConfirm = false;
    game.runTime = 0;
    game.anchorPulse = 0;
    makeWisps(game.seed);
    spawnPlayer(1);
    snapCamera();
    return game;
  }

  function start(newSeed) {
    reset(newSeed);
    game.mode = MODE_PLAY;
    game.titleEditing = false;
    game.titleHowTo = false;
    setMessage('Collect 6 sky-gems, then reach the Sky Anchor', 3.4);
  }

  function setMessage(text, seconds = SAVE_MESSAGE) {
    game.message = text;
    game.messageTimer = seconds;
  }

  function markDirty(particles) {
    if (particles) game.particles.push(...particles);
  }

  function blockParticles(x, y, id, count = 9) {
    const random = createRandom((x * 73856093) ^ (y * 19349663) ^ game.seed);
    const block = BLOCKS[id] ?? BLOCKS[CLOUDSTONE];
    const out = [];
    for (let i = 0; i < count; i += 1) {
      const a = random() * Math.PI * 2;
      const speed = 1.5 + random() * 5;
      out.push({
        x: x + 0.2 + random() * 0.6,
        y: y + 0.2 + random() * 0.6,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed - game.gravity * 1.5,
        life: 0.4 + random() * 0.7,
        max: 0.4 + random() * 0.7,
        size: 0.08 + random() * 0.16,
        color: random() < 0.5 ? block.color : block.light,
        gravity: 1,
      });
    }
    markDirty(out);
  }

  function sparkle(x, y, color, count = 10, spread = 1.2) {
    const random = createRandom((game.noiseSeed += 9871));
    const out = [];
    for (let i = 0; i < count; i += 1) {
      const a = random() * Math.PI * 2;
      const speed = random() * spread;
      out.push({
        x: x + 0.5 + (random() - 0.5) * 0.5,
        y: y + 0.5 + (random() - 0.5) * 0.5,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        life: 0.5 + random() * 0.8,
        max: 1.3,
        size: 0.06 + random() * 0.1,
        color,
        glow: true,
        gravity: 0,
      });
    }
    markDirty(out);
  }

  function flipGravity() {
    game.gravity *= -1;
    game.flips += 1;
    game.flipClock = FLIP_PERIOD;
    game.lastWarn = 0;
    game.flash = 0.65;
    game.camera.shake = 9;
    game.player.body.vy = 0;
    game.player.body.onGround = false;
    game.audio.flip();
    for (let i = 0; i < 46; i += 1) {
      const random = createRandom(game.noiseSeed += 7919);
      game.particles.push({
        x: random() * WORLD.width,
        y: random() * (VIEW.height / TILE) + game.camera.y / TILE,
        vx: (random() - 0.5) * 4,
        vy: -game.gravity * (2 + random() * 6),
        life: 0.6 + random() * 0.9,
        max: 1.5,
        size: 0.05 + random() * 0.12,
        color: '#c9f5ff',
        glow: true,
        gravity: 0,
      });
    }
    setMessage('GRAVITY FLIPPED — the sky is the floor now', 2.6);
  }

  function loseLife(reason) {
    if (game.invuln > 0 || game.respawn > 0 || game.mode !== MODE_PLAY) return;
    game.gems = Math.max(0, game.gems);
    game.deaths += 1;
    game.lives = (game.lives ?? LIVES) - 1;
    if (game.lives < 0) game.lives = 0;
    game.invuln = 2.6;
    game.flash = 0.5;
    game.camera.shake = 11;
    game.audio.hurt();
    if (game.lives <= 0) {
      game.mode = MODE_LOST;
      game.audio.lose();
      setMessage(reason, 999);
    } else {
      setMessage(`${reason} — ${game.lives} ${game.lives === 1 ? 'life' : 'lives'} left`, 2.8);
    }
  }

  function voidDeath() {
    game.audio.voidFall();
    game.deaths += 1;
    game.lives = (game.lives ?? LIVES) - 1;
    if (game.lives < 0) game.lives = 0;
    game.invuln = 0;
    game.flash = 0.5;
    game.camera.shake = 8;
    game.player.body.vx = 0;
    game.player.body.vy = 0;
    if (game.lives <= 0) {
      game.mode = MODE_LOST;
      game.audio.lose();
    } else {
      game.respawn = 1.0;
      setMessage('Lost to the void', 2.4);
    }
  }

  function respawnPlayer() {
    spawnPlayer(game.gravity);
    game.respawn = 0;
    game.invuln = 2.4;
    game.mining = null;
    snapCamera();
  }

  function cellTarget(mouse) {
    const wx = (mouse.x + game.camera.x) / TILE;
    const wy = (mouse.y + game.camera.y) / TILE;
    return { x: Math.floor(wx), y: Math.floor(wy) };
  }

  function canReach(x, y) {
    return game.player.reaches(x, y);
  }

  function adjacentToWorld(x, y) {
    return (
      game.world.get(x - 1, y) !== AIR || game.world.get(x + 1, y) !== AIR ||
      game.world.get(x, y - 1) !== AIR || game.world.get(x, y + 1) !== AIR
    );
  }

  /** Break a block immediately (used by the screenshot scenes and by mining). */
  function breakBlock(x, y) {
    const id = game.world.get(x, y);
    if (id === AIR) return false;
    game.world.set(x, y, AIR);
    game.mined += 1;
    blockParticles(x, y, id, id === GEM ? 16 : 9);
    game.audio.blockBreak(BLOCKS[id].soft);
    if (id === GEM) {
      game.gems += 1;
      game.collected.add(`${x},${y}`);
      game.audio.gem();
      sparkle(x, y, '#8dfff0', 20, 2.4);
      if (game.gems >= GEM_TOTAL) {
        setMessage('All six sky-gems! Reach the Sky Anchor', 4);
        game.audio.anchor(true);
      } else {
        setMessage(`Sky-gem ${game.gems} / ${GEM_TOTAL}`, 2.2);
      }
    } else {
      const key = String(id);
      game.inventory[key] = (game.inventory[key] ?? 0) + 1;
    }
    return true;
  }

  /** Place a block immediately, without reach checks (screenshot scenes use this too). */
  function buildBlock(x, y, id) {
    if (!game.world.place(x, y, id)) return false;
    game.placed += 1;
    game.audio.place();
    blockParticles(x, y, id, 5);
    return true;
  }

  function currentBlock() {
    return HOTBAR[game.slot] ?? CLOUDSTONE;
  }

  function hasBlock(id) {
    return (game.inventory[String(id)] ?? 0) > 0;
  }

  function tryPlace(x, y) {
    if (!game.world.inside(x, y)) return;
    if (!canReach(x, y)) return;
    if (game.player.overlaps(x, y)) {
      setMessage('Not inside your own pockets');
      return;
    }
    if (!adjacentToWorld(x, y)) {
      setMessage('Build out from a block');
      return;
    }
    if (game.world.get(x, y) !== AIR) return;
    const id = currentBlock();
    if (!hasBlock(id)) {
      setMessage(`No ${BLOCKS[id].name} left — mine more`);
      return;
    }
    if (!buildBlock(x, y, id)) return;
    game.inventory[String(id)] -= 1;
  }

  function updateMining(dt, mouse, mining) {
    const cell = cellTarget(mouse);
    game.target = cell;
    if (!mining) {
      game.mining = null;
      return;
    }
    const id = game.world.get(cell.x, cell.y);
    if (id === AIR || !canReach(cell.x, cell.y)) {
      game.mining = null;
      return;
    }
    if (!game.mining || game.mining.x !== cell.x || game.mining.y !== cell.y) {
      game.mining = { x: cell.x, y: cell.y, progress: 0 };
      game.mineTick = 0;
    }
    const block = BLOCKS[id];
    const speed = block.soft ? 2.5 : 1;
    game.mining.progress += (dt * speed) / Math.max(0.08, block.hardness);
    game.mineTick -= dt;
    const h = Math.max(1, block.hardness);
    if (game.mineTick <= 0) {
      game.mineTick = Math.min(0.22, h * 0.35);
      game.audio.mineTick(block.soft);
      blockParticles(cell.x, cell.y, id, 2);
    }
    if (game.mining.progress >= 1) {
      breakBlock(cell.x, cell.y);
      game.mining = null;
    }
  }

  function updateParticles(dt) {
    const g = game.gravity;
    for (let i = game.particles.length - 1; i >= 0; i -= 1) {
      const p = game.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        game.particles.splice(i, 1);
        continue;
      }
      p.vy += (p.gravity ?? 1) * g * 18 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 1 - 1.4 * dt;
      p.vy *= 1 - 0.5 * dt;
    }
  }

  function updateWisps(dt) {
    for (const wisp of game.wisps) {
      wisp.phase += dt * 1.1;
      wisp.x += wisp.dir * wisp.speed * dt;
      if (wisp.x < 10) {
        wisp.x = 10;
        wisp.dir = 1;
      }
      if (wisp.x > WORLD.width - 10) {
        wisp.x = WORLD.width - 10;
        wisp.dir = -1;
      }
      const y = wisp.baseY + Math.sin(wisp.phase) * wisp.bob;
      const p = game.player.centre();
      const dx = p.x - wisp.x;
      const dy = p.y - y;
      if (Math.hypot(dx, dy) < wisp.radius + 0.55 && game.invuln <= 0) {
        loseLife('A storm wisp zapped you');
        game.audio.zap();
        const len = Math.max(0.001, Math.hypot(dx, dy));
        game.player.body.vx = (dx / len) * 3;
        game.player.body.vy = (dy / len) * 8;
        sparkle(Math.floor(wisp.x), Math.floor(y), '#c39bff', 14, 3);
      }
    }
  }

  function updateCamera(dt) {
    const look = game.player.body.facing * 70;
    const c = game.player.centre();
    const tx = clamp(c.x * TILE - VIEW.width / 2 + look, 0, WORLD.width * TILE - VIEW.width);
    const ty = clamp(c.y * TILE - VIEW.height / 2, 0, WORLD.height * TILE - VIEW.height);
    const ease = 1 - Math.exp(-(game.gravity < 0 ? 9 : 7) * dt);
    game.camera.x += (tx - game.camera.x) * ease;
    game.camera.y += (ty - game.camera.y) * ease;
    game.camera.shake = Math.max(0, game.camera.shake - dt * 28);
  }

  function nearAnchor() {
    const a = game.world.state.anchor;
    const p = game.player.centre();
    return Math.hypot(p.x - (a.x + 0.5), p.y - (a.y - 2)) <= a.radius + 1.2;
  }

  function step(dt, input) {
    game.clock += dt;
    game.flash = Math.max(0, game.flash - dt * 2.2);
    game.camera.shake = Math.max(0, game.camera.shake - dt * 20);
    if (game.messageTimer > 0) game.messageTimer -= dt;
    game.placeCooldown = Math.max(0, game.placeCooldown - dt);
    updateParticles(dt);
    if (game.mode !== MODE_PLAY) {
      if (game.mode === MODE_WON || game.mode === MODE_LOST) updateCamera(dt);
      return;
    }

    game.runTime += dt;
    game.dayTime = (game.dayTime + dt / DAY_PERIOD) % 1;
    game.time += dt;
    game.flipClock -= dt;
    const secondsLeft = Math.ceil(game.flipClock);
    if (game.flipClock <= FLIP_WARNING && secondsLeft !== game.lastWarn && secondsLeft >= 1) {
      game.lastWarn = secondsLeft;
      game.audio.warn(secondsLeft);
    }
    if (game.flipClock <= 0) flipGravity();

    if (game.respawn > 0) {
      game.respawn -= dt;
      if (game.respawn <= 0) respawnPlayer();
      updateCamera(dt);
      stayInBounds();
      return;
    }

    game.invuln = Math.max(0, game.invuln - dt);
    const jump = input.jump;
    const wasGrounded = game.player.body.onGround;
    const result = game.player.update(dt, input.move, jump, game.gravity);
    if (result.bounced) {
      game.audio.bounce();
      sparkle(Math.floor(game.player.body.x), Math.floor(game.player.body.y), '#eaf6ff', 8, 2);
    } else if (result.landed && !wasGrounded) {
      game.audio.step();
      game.camera.shake = Math.max(game.camera.shake, Math.min(5, result.impact * 0.18));
    }
    if (jump && wasGrounded) game.audio.jump();

    game.world.settle(dt, game.gravity);
    updateWisps(dt);
    updateMining(dt, input.mouse, input.mine);

    if (input.build && game.placeCooldown <= 0) {
      const cell = cellTarget(input.mouse);
      tryPlace(cell.x, cell.y);
      game.placeCooldown = 0.16;
    }

    stayInBounds();

    if (game.gems >= GEM_TOTAL && nearAnchor()) {
      game.mode = MODE_WON;
      game.audio.win();
      game.camera.shake = 6;
      for (let i = 0; i < 70; i += 1) {
        const random = createRandom(game.noiseSeed += 3331);
        game.particles.push({
          x: game.world.state.anchor.x + (random() - 0.5) * 8,
          y: game.world.state.anchor.y - 2 + (random() - 0.5) * 5,
          vx: (random() - 0.5) * 8,
          vy: -game.gravity * (2 + random() * 7),
          life: 1 + random() * 1.6,
          max: 2.6,
          size: 0.06 + random() * 0.14,
          color: random() < 0.5 ? '#ffe48a' : '#8dfff0',
          glow: true,
          gravity: 0.4,
        });
      }
    } else if (game.gems >= GEM_TOTAL && nearAnchorDistance() < 9) {
      game.anchorPulse += dt;
    }

    updateCamera(dt);
  }

  function nearAnchorDistance() {
    const a = game.world.state.anchor;
    const p = game.player.centre();
    return Math.hypot(p.x - (a.x + 0.5), p.y - (a.y - 2));
  }

  function stayInBounds() {
    const b = game.player.body;
    if (b.y > WORLD.height + 3 || b.y < -5) {
      if (game.respawn <= 0 && game.mode === MODE_PLAY) voidDeath();
    }
  }

  game.lives = LIVES;
  Object.assign(game, {
    reset,
    start,
    step,
    breakBlock,
    buildBlock,
    setMessage,
    flipGravity,
    nearAnchor,
    nearAnchorDistance,
    cellTarget,
    tryPlace,
    blockParticles,
    sparkle,
    updateCamera,
    spawnPlayer,
    snapCamera,
    currentBlock,
    isSolid: (x, y) => game.world.solid(x, y),
  });
  return game;
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}
