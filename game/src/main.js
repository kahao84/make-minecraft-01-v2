// Boot and the single loop. Input is read once a frame, the simulation advances in
// fixed 1/60 s steps, and the renderer paints whatever state that leaves.
//
//   ?seed=N        fixes the world
//   ?shot=...      stages a screenshot scene (start, play, under, win, end)
import { BEST_KEY, LIVES, MUTE_KEY, STEP, TILE, VIEW } from './config.js';
import { createAudio } from './audio.js';
import { createGame, MODE_LOST, MODE_PAUSE, MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import {
  END_RESTART, HOW_CLOSE, PAUSE_RESTART, PAUSE_RESUME, PAUSE_SOUND, TITLE_HOW,
  TITLE_PLAY, TITLE_SEED, inRect,
} from './screens.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam >>> 0 : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const audio = createAudio();
const game = createGame(seed, audio);
const renderer = createRenderer(canvas);
const input = createInput(canvas);

try {
  game.best = Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  const muted = window.localStorage.getItem(MUTE_KEY) === '1';
  game.audioMuted = muted;
  audio.setMuted(muted);
} catch {
  game.best = 0;
}
game.titleSeed = String(game.seed);

function saveBest() {
  if (game.best === 0 || game.runTime < game.best) {
    game.best = game.runTime;
    try {
      window.localStorage.setItem(BEST_KEY, String(Math.floor(game.best)));
    } catch {
      // storage may be off; the record lasts this visit
    }
  }
}

function toggleMute() {
  game.audioMuted = !game.audioMuted;
  audio.setMuted(game.audioMuted);
  try {
    window.localStorage.setItem(MUTE_KEY, game.audioMuted ? '1' : '0');
  } catch {
    // ignore
  }
}

function startFromTitle() {
  const parsed = Number.parseInt(game.titleSeed, 10);
  const newSeed = Number.isInteger(parsed) ? parsed >>> 0 : Math.floor(Math.random() * 4294967296);
  game.titleSeed = String(newSeed);
  game.start(newSeed);
  game.best = game.best || 0;
}

function handleKeys(events) {
  for (const code of events.presses) {
    if (code === 'KeyM') {
      toggleMute();
      continue;
    }
    if (game.mode === MODE_TITLE) {
      if (game.titleEditing) {
        if (/^Digit\d$/.test(code)) {
          if (game.titleSeed.length < 10) game.titleSeed += code.slice(5);
          continue;
        }
        if (/^Numpad\d$/.test(code)) {
          if (game.titleSeed.length < 10) game.titleSeed += code.slice(6);
          continue;
        }
        if (code === 'Backspace') {
          game.titleSeed = game.titleSeed.slice(0, -1);
          continue;
        }
        if (code === 'Enter' || code === 'NumpadEnter') {
          game.titleEditing = false;
          startFromTitle();
          audio.ensure();
          continue;
        }
        if (code === 'Escape') {
          game.titleEditing = false;
          continue;
        }
      }
      if (code === 'Space' || code === 'Enter' || code === 'NumpadEnter') {
        if (game.titleHowTo) game.titleHowTo = false;
        else {
          startFromTitle();
          audio.ensure();
        }
      }
      if (code === 'Escape' && game.titleHowTo) game.titleHowTo = false;
      continue;
    }
    if (game.mode === MODE_PLAY) {
      if (code === 'Escape' || code === 'KeyP') game.mode = MODE_PAUSE;
      else if (code === 'KeyQ') game.buildMode = !game.buildMode;
      else if (/^Digit[1-9]$/.test(code)) game.slot = Number(code.slice(5)) - 1;
      else if (/^Numpad[1-9]$/.test(code)) game.slot = Number(code.slice(6)) - 1;
      continue;
    }
    if (game.mode === MODE_PAUSE) {
      if (code === 'Escape' || code === 'KeyP' || code === 'Space' || code === 'Enter') {
        game.mode = MODE_PLAY;
        game.pauseConfirm = false;
      } else if (code === 'KeyR') {
        if (game.pauseConfirm) {
          game.reset(game.seed);
          game.mode = MODE_PLAY;
          game.pauseConfirm = false;
        } else game.pauseConfirm = true;
      }
      continue;
    }
    if (game.mode === MODE_WON || game.mode === MODE_LOST) {
      if (code === 'Space' || code === 'Enter' || code === 'NumpadEnter') startFromTitle();
    }
  }
}

function handleClicks(events) {
  if (events.clicks.length > 0) audio.ensure();
  for (const click of events.clicks) {
    if (click.button !== 0) continue;
    if (game.mode === MODE_TITLE) {
      if (game.titleHowTo) {
        if (inRect(click, HOW_CLOSE)) game.titleHowTo = false;
        continue;
      }
      if (inRect(click, TITLE_PLAY)) {
        startFromTitle();
      } else if (inRect(click, TITLE_SEED)) {
        game.titleEditing = true;
        game.titleSeed = '';
      } else if (inRect(click, TITLE_HOW)) {
        game.titleHowTo = true;
      } else {
        game.titleEditing = false;
      }
      continue;
    }
    if (game.mode === MODE_PAUSE) {
      if (inRect(click, PAUSE_RESUME)) {
        game.mode = MODE_PLAY;
        game.pauseConfirm = false;
      } else if (inRect(click, PAUSE_RESTART)) {
        if (game.pauseConfirm) {
          game.reset(game.seed);
          game.mode = MODE_PLAY;
          game.pauseConfirm = false;
        } else game.pauseConfirm = true;
      } else if (inRect(click, PAUSE_SOUND)) {
        toggleMute();
      }
      continue;
    }
    if (game.mode === MODE_WON || game.mode === MODE_LOST) {
      if (inRect(click, END_RESTART)) startFromTitle();
    }
  }
}

function simulate(dt, jump) {
  const held = input.held;
  const left = held.has('KeyA') || held.has('ArrowLeft');
  const right = held.has('KeyD') || held.has('ArrowRight');
  const move = (right ? 1 : 0) - (left ? 1 : 0);
  const mouse = input.mouse;
  const mine = mouse.left && !game.buildMode && game.mode === MODE_PLAY;
  const build = (mouse.right || (game.buildMode && mouse.left)) && game.mode === MODE_PLAY;
  game.step(dt, { move, jump, mine, build, mouse });
}

function runShot(name) {
  stageShot(name, game, seed);
  let painted = 0;
  function frame() {
    game.clock += 0.016;
    renderer.draw(game, { x: 640, y: 360 });
    painted += 1;
    if (painted < 3) requestAnimationFrame(frame);
    else window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

function runGame() {
  let accumulator = 0;
  let last = performance.now();
  let jumpPending = false;

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, 0.25);
    last = now;
    const events = input.drain();
    handleKeys(events);
    handleClicks(events);
    if (game.mode === MODE_TITLE) jumpPending = false;
    else if (events.presses.includes('Space') || events.presses.includes('KeyW') || events.presses.includes('ArrowUp')) jumpPending = true;

    while (accumulator >= STEP) {
      const before = game.mode;
      simulate(STEP, jumpPending);
      jumpPending = false;
      if (before === MODE_PLAY && game.mode === MODE_WON) saveBest();
      accumulator -= STEP;
      if (game.mode !== MODE_PLAY && game.mode !== MODE_PAUSE) accumulator = 0;
    }
    renderer.draw(game, input.mouse);
  }
  requestAnimationFrame(frame);
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.mode === MODE_PLAY) game.mode = MODE_PAUSE;
});

if (shot) runShot(shot);
else runGame();

// These stay visible for the screenshot harness and for anyone poking at the game.
window.__skyfall = { game, view: VIEW, tile: TILE, lives: LIVES };
