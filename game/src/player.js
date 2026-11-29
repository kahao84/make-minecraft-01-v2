// The islander: a small box that walks, jumps and falls through the block grid.
// Every acceleration is multiplied by the current gravity sign, so the same controls
// work when the sky turns over and the ground is above your head.
import { BLOCKS, CLOUD, PLAYER } from './config.js';

export function createPlayer(world) {
  const body = { x: 0, y: 0, vx: 0, vy: 0, onGround: false, facing: 1, gravity: 1, stepUp: 0 };

  function spawn(x, y, gravity = 1) {
    body.x = x;
    body.y = y;
    body.vx = 0;
    body.vy = 0;
    body.onGround = false;
    body.gravity = gravity;
  }

  function blocked(x, y) {
    const x0 = Math.floor(x);
    const x1 = Math.floor(x + PLAYER.width - 1e-4);
    const y0 = Math.floor(y);
    const y1 = Math.floor(y + PLAYER.height - 1e-4);
    for (let cy = y0; cy <= y1; cy += 1) {
      for (let cx = x0; cx <= x1; cx += 1) if (world.solid(cx, cy)) return true;
    }
    return false;
  }

  /** Walk one axis in small substeps so a long fall never tunnels through a cloud. */
  function moveAxis(dx, dy) {
    const distance = Math.max(Math.abs(dx), Math.abs(dy));
    const steps = Math.max(1, Math.ceil(distance / 0.28));
    const sx = dx / steps;
    const sy = dy / steps;
    for (let i = 0; i < steps; i += 1) {
      if (dx !== 0) {
        if (!blocked(body.x + sx, body.y)) body.x += sx;
        else {
          if (body.onGround && tryStep(dx)) {
            // stepped onto the ledge; keep walking
          } else {
            body.vx = 0;
            break;
          }
        }
      }
      if (dy !== 0) {
        const nextY = body.y + sy;
        if (!blocked(body.x, nextY)) {
          body.y = nextY;
        } else {
          const g = body.gravity;
          const landCell = g > 0 ? Math.floor(nextY + PLAYER.height + 0.02) : Math.floor(nextY - 0.02);
          const id = world.get(Math.floor(body.x + PLAYER.width / 2), landCell);
          const impact = Math.abs(body.vy);
          if (g > 0 && sy > 0) body.y = landCell - PLAYER.height - 0.001;
          else if (g < 0 && sy < 0) body.y = landCell + 1 + 0.001;
          if (((g > 0 && sy > 0) || (g < 0 && sy < 0))) {
            body.onGround = true;
            if (id === CLOUD && impact > 5) {
              body.vy = -g * Math.max(5, impact * BLOCKS[CLOUD].bounce);
              body.y -= g * 0.02;
              body.onGround = false;
              return { landed: false, bounced: true, impact };
            }
            body.vy = 0;
            return { landed: true, bounced: false, impact, block: id };
          }
          body.vy = 0;
          return { landed: false, bounced: false, impact };
        }
      }
    }
    return { landed: false, bounced: false, impact: 0 };
  }

  /** A one-tile step up (away from gravity) when a walk runs into a low ledge. */
  function tryStep(dx) {
    const away = -body.gravity;
    const lift = 1.02;
    const nx = body.x + Math.sign(dx) * 0.06;
    const ny = body.y + away * lift;
    if (blocked(nx, ny)) return false;
    if (blocked(nx, ny + away * 0.05)) return false;
    body.x = nx;
    body.y = ny;
    body.stepUp = 0.12;
    return true;
  }

  /**
   * One simulation step. `move` is -1, 0 or 1; `jump` is a fresh press.
   * Returns what the world did to the body this step.
   */
  function update(dt, move, jump, gravity) {
    body.gravity = gravity;
    body.stepUp = Math.max(0, body.stepUp - dt);
    body.vx = move * PLAYER.speed;
    if (move !== 0) body.facing = move;
    if (jump && body.onGround) {
      body.vy = -gravity * PLAYER.jump;
      body.onGround = false;
    }
    body.vy += gravity * PLAYER.gravity * dt;
    body.vy = Math.max(-PLAYER.maxFall, Math.min(PLAYER.maxFall, body.vy));

    const result = moveAxis(body.vx * dt, body.vy * dt);
    if (!blocked(body.x, body.y)) {
      if (result.landed) result.landed = true;
    } else {
      // A block settled into the body: nudge it out in the direction of gravity.
      body.y += gravity * 0.2;
    }
    return result;
  }

  /** Is the cell within the islander's arms? */
  function reaches(cx, cy) {
    const mx = body.x + PLAYER.width / 2;
    const my = body.y + PLAYER.height / 2;
    return Math.hypot(cx + 0.5 - mx, cy + 0.5 - my) <= PLAYER.reach;
  }

  /** Does the cell overlap the body? Used to refuse placing a block inside yourself. */
  function overlaps(cx, cy) {
    return cx + 1 > body.x && cx < body.x + PLAYER.width && cy + 1 > body.y && cy < body.y + PLAYER.height;
  }

  function centre() {
    return { x: body.x + PLAYER.width / 2, y: body.y + PLAYER.height / 2 };
  }

  /** The cell the islander's feet rest against, in the gravity direction. */
  function footCell() {
    const g = body.gravity;
    const y = g > 0 ? Math.floor(body.y + PLAYER.height + 0.03) : Math.floor(body.y - 0.03);
    return { x: Math.floor(body.x + PLAYER.width / 2), y };
  }

  return { body, spawn, update, reaches, overlaps, centre, footCell, blocked };
}
