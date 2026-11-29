// Keyboard and mouse: the held state the simulation reads each step, and the fresh
// presses and clicks the screens consume once per frame.
import { VIEW } from './config.js';

const BLOCKED_DEFAULTS = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab']);

export function createInput(canvas) {
  const held = new Set();
  const presses = [];
  const clicks = [];
  const mouse = { x: VIEW.width / 2, y: VIEW.height / 2, left: false, right: false, inside: false };

  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    const sx = rect.width > 0 ? VIEW.width / rect.width : 1;
    const sy = rect.height > 0 ? VIEW.height / rect.height : 1;
    return { x: (event.clientX - rect.left) * sx, y: (event.clientY - rect.top) * sy };
  }

  window.addEventListener('keydown', (event) => {
    if (BLOCKED_DEFAULTS.has(event.code)) event.preventDefault();
    if (!event.repeat) presses.push(event.code);
    held.add(event.code);
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
  });
  window.addEventListener('blur', () => {
    held.clear();
    mouse.left = false;
    mouse.right = false;
  });
  canvas.addEventListener('mousemove', (event) => {
    const p = toCanvas(event);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.inside = true;
  });
  canvas.addEventListener('mouseleave', () => {
    mouse.inside = false;
    mouse.left = false;
    mouse.right = false;
  });
  canvas.addEventListener('mousedown', (event) => {
    event.preventDefault();
    const p = toCanvas(event);
    mouse.x = p.x;
    mouse.y = p.y;
    if (event.button === 0) mouse.left = true;
    if (event.button === 2) mouse.right = true;
    clicks.push({ x: p.x, y: p.y, button: event.button });
  });
  window.addEventListener('mouseup', (event) => {
    if (event.button === 0) mouse.left = false;
    if (event.button === 2) mouse.right = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  function drain() {
    const out = { presses: presses.slice(), clicks: clicks.slice() };
    presses.length = 0;
    clicks.length = 0;
    return out;
  }

  return { held, mouse, drain };
}
