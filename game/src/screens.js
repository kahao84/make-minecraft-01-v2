// The screens around play: title, how-to sheet, pause, victory and loss. Also the
// little pixel icons shared by the HUD. All drawn in canvas, no images.
import { BLOCKS, FONT, GEM_TOTAL, HOTBAR, LIVES, SERIF, TILE } from './config.js';

export const TITLE_PLAY = { x: 446, y: 388, w: 388, h: 66 };
export const TITLE_SEED = { x: 446, y: 472, w: 388, h: 50 };
export const TITLE_HOW = { x: 514, y: 548, w: 252, h: 38 };
export const HOW_CLOSE = { x: 906, y: 128, w: 104, h: 40 };
export const PAUSE_RESUME = { x: 410, y: 300, w: 460, h: 58 };
export const PAUSE_RESTART = { x: 410, y: 372, w: 460, h: 58 };
export const PAUSE_SOUND = { x: 410, y: 444, w: 460, h: 58 };
export const END_RESTART = { x: 490, y: 498, w: 300, h: 56 };

export function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function inRect(mouse, r) {
  return mouse.x >= r.x && mouse.x <= r.x + r.w && mouse.y >= r.y && mouse.y <= r.y + r.h;
}

export function roundRect(g, x, y, w, h, r = 10) {
  const radius = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + radius, y);
  g.arcTo(x + w, y, x + w, y + h, radius);
  g.arcTo(x + w, y + h, x, y + h, radius);
  g.arcTo(x, y + h, x, y, radius);
  g.arcTo(x, y, x + w, y, radius);
  g.closePath();
}

export function drawGemIcon(g, cx, cy, size, filled = true, pulse = 0) {
  g.save();
  g.translate(cx, cy);
  g.rotate(Math.PI / 4);
  if (filled) {
    g.shadowColor = 'rgba(120,255,236,0.8)';
    g.shadowBlur = 12 + pulse * 6;
    const grad = g.createLinearGradient(-size, -size, size, size);
    grad.addColorStop(0, '#d6fff8');
    grad.addColorStop(0.45, '#5ff0dc');
    grad.addColorStop(1, '#159a9d');
    g.fillStyle = grad;
  } else {
    g.fillStyle = 'rgba(180,225,235,0.12)';
  }
  g.fillRect(-size, -size, size * 2, size * 2);
  g.shadowBlur = 0;
  g.strokeStyle = filled ? 'rgba(230,255,255,0.9)' : 'rgba(160,200,215,0.35)';
  g.lineWidth = 1.5;
  g.strokeRect(-size, -size, size * 2, size * 2);
  if (filled) {
    g.fillStyle = 'rgba(255,255,255,0.7)';
    g.fillRect(-size * 0.5, -size * 0.6, size * 0.4, size * 0.4);
  }
  g.restore();
}

export function drawHeart(g, cx, cy, size, filled) {
  g.save();
  g.translate(cx, cy);
  g.beginPath();
  g.moveTo(0, size * 0.8);
  g.bezierCurveTo(-size * 1.25, -size * 0.1, -size * 0.55, -size * 1.05, 0, -size * 0.42);
  g.bezierCurveTo(size * 0.55, -size * 1.05, size * 1.25, -size * 0.1, 0, size * 0.8);
  g.closePath();
  if (filled) {
    g.shadowColor = 'rgba(255,120,120,0.7)';
    g.shadowBlur = 8;
    g.fillStyle = '#ff7b7b';
  } else {
    g.fillStyle = 'rgba(255,255,255,0.09)';
  }
  g.fill();
  g.shadowBlur = 0;
  g.strokeStyle = filled ? '#ffd0d0' : 'rgba(255,190,190,0.3)';
  g.lineWidth = 1.4;
  g.stroke();
  g.restore();
}

/** The gravity arrow: points the way things fall. */
export function drawGravityArrow(g, cx, cy, size, gravity, color = '#9feeff') {
  g.save();
  g.translate(cx, cy);
  g.fillStyle = color;
  g.shadowColor = color;
  g.shadowBlur = 10;
  g.beginPath();
  const s = size * (gravity > 0 ? 1 : -1);
  g.moveTo(0, s * 0.9);
  g.lineTo(-size * 0.55, s * 0.05);
  g.lineTo(-size * 0.2, s * 0.05);
  g.lineTo(-size * 0.2, -s * 0.8);
  g.lineTo(size * 0.2, -s * 0.8);
  g.lineTo(size * 0.2, s * 0.05);
  g.lineTo(size * 0.55, s * 0.05);
  g.closePath();
  g.fill();
  g.restore();
}

/** A compact, readable block icon for the hotbar and the how-to sheet. */
export function drawBlockIcon(g, id, x, y, size) {
  const b = BLOCKS[id];
  const unit = size / 4;
  g.save();
  if (id === 0 || !b) {
    g.restore();
    return;
  }
  if (id === 6) {
    drawGemIcon(g, x + size / 2, y + size / 2, size * 0.24, true, 0);
    g.restore();
    return;
  }
  if (id === 9) {
    g.shadowColor = 'rgba(255,196,90,0.75)';
    g.shadowBlur = size * 0.5;
    g.fillStyle = b.color;
    roundRect(g, x + size * 0.2, y + size * 0.2, size * 0.6, size * 0.6, size * 0.14);
    g.fill();
    g.shadowBlur = 0;
    g.fillStyle = '#fff7d8';
    g.fillRect(x + size * 0.4, y + size * 0.32, size * 0.2, size * 0.36);
    g.strokeStyle = b.dark;
    g.lineWidth = 2;
    g.strokeRect(x + size * 0.2, y + size * 0.2, size * 0.6, size * 0.6);
    g.restore();
    return;
  }
  if (id === 10) {
    g.fillStyle = b.color;
    g.strokeStyle = b.dark;
    g.lineWidth = 1.5;
    for (const [dx, dy, r] of [[0.32, 0.55, 0.2], [0.55, 0.42, 0.26], [0.72, 0.58, 0.18], [0.46, 0.66, 0.22]]) {
      g.beginPath();
      g.arc(x + size * dx, y + size * dy, size * r, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }
    g.restore();
    return;
  }
  if (id === 8) {
    g.fillStyle = 'rgba(61,148,221,0.8)';
    g.fillRect(x, y + size * 0.18, size, size * 0.72);
    g.fillStyle = 'rgba(160,225,255,0.75)';
    g.fillRect(x, y + size * 0.18, size, size * 0.12);
    g.strokeStyle = 'rgba(255,255,255,0.35)';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(x + size * 0.1, y + size * 0.55);
    g.quadraticCurveTo(x + size * 0.3, y + size * 0.45, x + size * 0.5, y + size * 0.55);
    g.quadraticCurveTo(x + size * 0.7, y + size * 0.65, x + size * 0.9, y + size * 0.55);
    g.stroke();
    g.restore();
    return;
  }
  if (id === 2) {
    g.fillStyle = b.color;
    g.fillRect(x, y, size, size);
    g.fillStyle = b.light;
    g.fillRect(x, y, size, unit * 0.55);
    g.fillStyle = b.dark;
    g.fillRect(x, y + size - unit * 0.5, size, unit * 0.5);
    g.fillStyle = 'rgba(255,255,255,0.22)';
    g.fillRect(x + unit * 0.5, y + unit * 1.2, unit, unit * 0.5);
    g.fillRect(x + unit * 2.1, y + unit * 2.3, unit * 0.9, unit * 0.45);
    g.strokeStyle = 'rgba(30,40,55,0.6)';
    g.lineWidth = 1;
    g.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1);
    g.restore();
    return;
  }
  if (id === 7) {
    g.fillStyle = b.color;
    g.fillRect(x, y, size, size);
    g.fillStyle = b.dark;
    for (let i = 0; i < 7; i += 1) g.fillRect(x + ((i * 37) % 100) / 100 * size, y + ((i * 61) % 100) / 100 * size, 2, 2);
    g.fillStyle = b.light;
    g.fillRect(x, y, size, unit * 0.35);
    g.restore();
    return;
  }
  g.fillStyle = b.color;
  g.fillRect(x, y, size, size);
  g.fillStyle = b.light;
  g.fillRect(x, y, size, unit * 0.5);
  g.fillRect(x, y, unit * 0.4, size);
  g.fillStyle = b.dark;
  g.fillRect(x, y + size - unit * 0.45, size, unit * 0.45);
  g.fillRect(x + size - unit * 0.4, y, unit * 0.4, size);
  if (id === 1) {
    g.fillStyle = '#8bd36d';
    g.fillRect(x, y, size, unit * 0.75);
  }
  if (id === 5) {
    g.fillStyle = '#9ff4ff';
    g.shadowColor = '#7feaff';
    g.shadowBlur = 8;
    g.fillRect(x + size * 0.25, y + size * 0.3, unit * 0.6, unit * 0.6);
    g.fillRect(x + size * 0.58, y + size * 0.55, unit * 0.5, unit * 0.5);
    g.shadowBlur = 0;
  }
  g.strokeStyle = 'rgba(20,30,45,0.45)';
  g.lineWidth = 1;
  g.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1);
  g.restore();
}

export function drawButton(g, rect, hovered, label, accent = '#8dfff0', sub = '') {
  const grd = g.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
  if (hovered) {
    grd.addColorStop(0, 'rgba(143,255,240,0.32)');
    grd.addColorStop(1, 'rgba(23,120,135,0.5)');
  } else {
    grd.addColorStop(0, 'rgba(255,255,255,0.13)');
    grd.addColorStop(1, 'rgba(10,30,48,0.55)');
  }
  roundRect(g, rect.x, rect.y, rect.w, rect.h, 10);
  g.fillStyle = grd;
  g.fill();
  g.strokeStyle = hovered ? '#c8fff8' : 'rgba(160,230,235,0.45)';
  g.lineWidth = hovered ? 2 : 1.4;
  g.stroke();
  g.fillStyle = '#f3feff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `bold 24px ${FONT}`;
  g.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + (sub ? -7 : 0));
  if (sub) {
    g.fillStyle = 'rgba(200,240,245,0.7)';
    g.font = `13px ${FONT}`;
    g.fillText(sub, rect.x + rect.w / 2, rect.y + rect.h / 2 + 17);
  }
  g.textBaseline = 'alphabetic';
}

function panel(g, x, y, w, h, accent = 'rgba(110,240,230,0.55)') {
  g.save();
  g.shadowColor = 'rgba(0,0,0,0.55)';
  g.shadowBlur = 32;
  roundRect(g, x, y, w, h, 18);
  const grd = g.createLinearGradient(x, y, x, y + h);
  grd.addColorStop(0, 'rgba(9,20,38,0.95)');
  grd.addColorStop(0.6, 'rgba(12,28,50,0.94)');
  grd.addColorStop(1, 'rgba(6,14,28,0.96)');
  g.fillStyle = grd;
  g.fill();
  g.shadowBlur = 0;
  g.strokeStyle = accent;
  g.lineWidth = 1.5;
  g.stroke();
  g.restore();
}

function dim(g, alpha, tint = '6,12,26') {
  g.fillStyle = `rgba(${tint},${alpha})`;
  g.fillRect(0, 0, 1280, 720);
}

export function drawTitle(g, game, mouse) {
  dim(g, 0.46, '3,8,20');
  const grd = g.createRadialGradient(640, 300, 80, 640, 300, 760);
  grd.addColorStop(0, 'rgba(28,88,116,0.14)');
  grd.addColorStop(1, 'rgba(2,8,20,0.62)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 1280, 720);

  g.textAlign = 'center';
  g.fillStyle = 'rgba(170,235,240,0.85)';
  g.font = `600 17px ${FONT}`;
  g.save();
  g.letterSpacing = '6px';
  g.fillText('A SKY-BOUND VOXEL SANDBOX', 640, 118);
  g.restore();

  g.save();
  g.shadowColor = 'rgba(100,240,235,0.55)';
  g.shadowBlur = 26;
  const grad = g.createLinearGradient(0, 150, 0, 300);
  grad.addColorStop(0, '#f4ffff');
  grad.addColorStop(0.55, '#a9f4ee');
  grad.addColorStop(1, '#4fc9c9');
  g.fillStyle = grad;
  g.font = `bold 96px ${SERIF}`;
  g.fillText('SKYFALL ISLES', 640, 250);
  g.restore();

  g.fillStyle = 'rgba(255,226,160,0.92)';
  g.font = `italic 22px ${SERIF}`;
  g.fillText('Six gems in the sky. Two gravities. One way home.', 640, 300);

  drawButton(g, TITLE_PLAY, inRect(mouse, TITLE_PLAY), 'PLAY');
  g.textAlign = 'center';
  g.fillStyle = 'rgba(215,248,255,0.92)';
  g.font = `600 15px ${FONT}`;
  g.fillText('WORLD SEED', TITLE_SEED.x, TITLE_SEED.y - 10);

  roundRect(g, TITLE_SEED.x, TITLE_SEED.y, TITLE_SEED.w, TITLE_SEED.h, 9);
  g.fillStyle = game.titleEditing ? 'rgba(120,255,240,0.16)' : 'rgba(255,255,255,0.07)';
  g.fill();
  g.strokeStyle = game.titleEditing ? '#8dfff0' : 'rgba(160,220,230,0.35)';
  g.lineWidth = game.titleEditing ? 2 : 1.2;
  g.stroke();
  g.textAlign = 'left';
  g.fillStyle = '#e9ffff';
  g.font = `20px ${FONT}`;
  const shown = game.titleSeed || 'random';
  g.fillText(shown, TITLE_SEED.x + 18, TITLE_SEED.y + 33);
  if (game.titleEditing && Math.floor(game.clock * 2) % 2 === 0) {
    const caret = TITLE_SEED.x + 20 + Math.min(340, g.measureText(shown).width);
    g.fillStyle = '#8dfff0';
    g.fillRect(caret, TITLE_SEED.y + 14, 2, 24);
  }
  g.textAlign = 'right';
  g.fillStyle = 'rgba(190,225,235,0.6)';
  g.font = `13px ${FONT}`;
  g.fillText('click to type · Enter to play', TITLE_SEED.x + TITLE_SEED.w - 14, TITLE_SEED.y + 32);

  g.textAlign = 'center';
  const howHover = inRect(mouse, TITLE_HOW);
  g.fillStyle = howHover ? '#cffff8' : 'rgba(170,235,240,0.8)';
  g.font = `${howHover ? 'bold ' : ''}17px ${FONT}`;
  g.fillText('HOW TO PLAY  ↗', TITLE_HOW.x + TITLE_HOW.w / 2, TITLE_HOW.y + 24);

  g.fillStyle = 'rgba(205,240,250,0.72)';
  g.font = `14px ${FONT}`;
  g.fillText('A / D  walk    W / SPACE  jump    HOLD LEFT MOUSE  mine    RIGHT MOUSE  place', 640, 622);
  g.fillText('1-9  pick block    Q  swap mine / place    M  mute    ESC / P  pause', 640, 646);
  g.fillStyle = 'rgba(160,205,220,0.48)';
  g.font = `12px ${FONT}`;
  g.fillText('best anchor time  ' + (game.best > 0 ? formatTime(game.best) : '— : —'), 640, 688);
}

export function drawHowTo(g, game, mouse) {
  dim(g, 0.6, '2,6,16');
  panel(g, 210, 96, 860, 526);
  g.textAlign = 'left';
  g.fillStyle = '#e8ffff';
  g.font = `bold 36px ${SERIF}`;
  g.fillText('How to cross a falling sky', 250, 158);
  g.fillStyle = 'rgba(160,225,232,0.8)';
  g.font = `15px ${FONT}`;
  g.fillText('The isles hang in two mirrored bands. So does gravity.', 250, 188);

  const rows = [
    ['GOAL', 'Mine all 6 sky-gems — three in the upper isles, three in the lower — then stand inside the Sky Anchor on the central island.'],
    ['THE TWIST', 'Every 40 seconds gravity flips, with a 5 second warning. When it flips you fall UP onto the undersides; sand and water follow, and your jump turns over with them.'],
    ['SURVIVE', 'Storm wisps drift the middle sky and cost a life on touch. Fall off the top while flipped, or the bottom while normal, and the void takes a life. Three lives.'],
    ['BUILD', 'Mine blocks to refill the hotbar. Place blocks against any face. Cloud blocks are bouncy; lanterns glow; water pours.'],
  ];
  let y = 226;
  for (const [tag, text] of rows) {
    g.fillStyle = 'rgba(141,255,240,0.95)';
    g.font = `bold 14px ${FONT}`;
    g.fillText(tag, 250, y);
    g.fillStyle = 'rgba(226,246,250,0.9)';
    g.font = `15px ${FONT}`;
    wrap(g, text, 360, y, 660, 21);
    y += 62;
  }

  g.fillStyle = 'rgba(255,224,150,0.95)';
  g.font = `bold 14px ${FONT}`;
  g.fillText('CONTROLS', 250, 536);
  g.fillStyle = 'rgba(215,240,248,0.88)';
  g.font = `14px ${FONT}`;
  g.fillText('A / D or arrows — walk       W / Up / Space — jump (follows gravity)', 250, 562);
  g.fillText('Hold left mouse — mine       Right mouse — place     Q — swap mine / place', 250, 586);
  g.fillText('1–9 — hotbar       M — mute       Esc / P — pause       R — restart from pause', 250, 610);

  drawButton(g, HOW_CLOSE, inRect(mouse, HOW_CLOSE), 'BACK', '#9feeff');
  g.textAlign = 'right';
  g.fillStyle = 'rgba(150,210,225,0.5)';
  g.font = `12px ${FONT}`;
  g.fillText('Skyfall Isles is an original game: its own blocks, art and synthesised sound.', 1030, 606);
}

function wrap(g, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let cursor = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (g.measureText(test).width > maxWidth) {
      g.fillText(line, x, cursor);
      line = word;
      cursor += lineHeight;
    } else line = test;
  }
  if (line) g.fillText(line, x, cursor);
}

export function drawHud(g, game, mouse) {
  const pulse = 0.5 + 0.5 * Math.sin(game.clock * 2.6);
  // — gems and lives —
  g.save();
  roundRect(g, 22, 18, 352, 106, 12);
  g.fillStyle = 'rgba(4,14,28,0.62)';
  g.fill();
  g.strokeStyle = 'rgba(120,225,230,0.28)';
  g.lineWidth = 1;
  g.stroke();

  g.fillStyle = 'rgba(170,235,240,0.88)';
  g.font = `bold 12px ${FONT}`;
  g.fillText('SKY-GEMS', 40, 42);
  for (let i = 0; i < GEM_TOTAL; i += 1) drawGemIcon(g, 50 + i * 28, 68, 8, i < game.gems, pulse);
  g.fillStyle = '#f4ffff';
  g.font = `bold 18px ${FONT}`;
  g.textAlign = 'right';
  g.fillText(`${game.gems}/${GEM_TOTAL}`, 354, 73);
  g.textAlign = 'left';

  for (let i = 0; i < LIVES; i += 1) drawHeart(g, 52 + i * 27, 108, 9, i < game.lives);
  g.fillStyle = 'rgba(205,238,245,0.8)';
  g.font = `14px ${FONT}`;
  g.fillText(`mined ${game.mined}`, 170, 108);
  g.fillText(`placed ${game.placed}`, 258, 108);
  g.restore();

  // — flip clock —
  const frac = Math.max(0, Math.min(1, game.flipClock / 40));
  const warn = game.flipClock <= 5;
  const cx = 640;
  g.save();
  roundRect(g, cx - 190, 20, 380, 46, 11);
  g.fillStyle = 'rgba(4,14,28,0.62)';
  g.fill();
  g.strokeStyle = warn ? `rgba(255,180,90,${0.5 + pulse * 0.5})` : 'rgba(120,225,230,0.28)';
  g.lineWidth = warn ? 2 : 1;
  g.stroke();
  g.fillStyle = 'rgba(170,235,240,0.8)';
  g.font = `bold 11px ${FONT}`;
  g.fillText('GRAVITY TURN', cx - 172, 38);
  g.textAlign = 'right';
  g.fillStyle = warn ? '#ffcf8a' : 'rgba(215,250,255,0.9)';
  g.font = `bold 13px ${FONT}`;
  g.fillText(warn ? `FLIP IN ${Math.max(1, Math.ceil(game.flipClock))}` : `${Math.ceil(game.flipClock)}s`, cx + 172, 38);
  g.textAlign = 'left';
  const barX = cx - 172;
  const barY = 47;
  const barW = 344;
  g.fillStyle = 'rgba(255,255,255,0.1)';
  roundRect(g, barX, barY, barW, 8, 4);
  g.fill();
  const fillW = Math.max(2, barW * frac);
  const grd = g.createLinearGradient(barX, 0, barX + barW, 0);
  grd.addColorStop(0, warn ? '#ffb04a' : '#54d8e6');
  grd.addColorStop(1, warn ? '#ffe3a6' : '#9dfff2');
  g.fillStyle = grd;
  roundRect(g, barX, barY, fillW, 8, 4);
  g.fill();
  g.restore();

  // — gravity, altitude, seed —
  g.save();
  roundRect(g, 1010, 18, 248, 106, 12);
  g.fillStyle = 'rgba(4,14,28,0.62)';
  g.fill();
  g.strokeStyle = 'rgba(120,225,230,0.28)';
  g.lineWidth = 1;
  g.stroke();
  g.fillStyle = 'rgba(170,235,240,0.85)';
  g.font = `bold 12px ${FONT}`;
  g.fillText('GRAVITY', 1030, 42);
  drawGravityArrow(g, 1050, 77, 12, game.gravity, game.gravity > 0 ? '#ffcf8a' : '#8dfff0');
  g.fillStyle = '#f2ffff';
  g.font = `bold 18px ${FONT}`;
  g.fillText(game.gravity > 0 ? 'DOWN' : 'UP', 1070, 84);
  const altitude = Math.max(0, Math.round((game.world.height - 8 - game.player.centre().y) * 9));
  g.textAlign = 'right';
  g.fillStyle = 'rgba(170,235,240,0.8)';
  g.font = `12px ${FONT}`;
  g.fillText('ALTITUDE', 1238, 42);
  g.fillStyle = '#f2ffff';
  g.font = `bold 17px ${FONT}`;
  g.fillText(`${altitude} m`, 1238, 62);
  g.fillStyle = 'rgba(150,200,215,0.7)';
  g.font = `11px ${FONT}`;
  g.fillText(`seed ${game.seed}`, 1238, 112);
  g.textAlign = 'left';
  g.restore();

  // — hotbar —
  const slotW = 56;
  const gap = 6;
  const total = 9 * slotW + 8 * gap;
  const hx = (1280 - total) / 2;
  const hy = 634;
  for (let i = 0; i < 9; i += 1) {
    const x = hx + i * (slotW + gap);
    const id = HOTBAR[i];
    const count = game.inventory[String(id)] ?? 0;
    const active = i === game.slot;
    roundRect(g, x, hy, slotW, 62, 9);
    g.fillStyle = active ? 'rgba(130,255,240,0.18)' : 'rgba(4,14,28,0.7)';
    g.fill();
    g.strokeStyle = active ? '#b8fff6' : 'rgba(130,190,210,0.28)';
    g.lineWidth = active ? 2 : 1;
    g.stroke();
    drawBlockIcon(g, id, x + 10, hy + 8, 36);
    g.fillStyle = 'rgba(230,250,255,0.9)';
    g.font = `bold 11px ${FONT}`;
    g.textAlign = 'left';
    g.fillText(String(i + 1), x + 6, hy + 57);
    g.textAlign = 'right';
    g.fillStyle = count > 0 ? '#f2ffff' : 'rgba(255,150,150,0.85)';
    g.font = `bold 13px ${FONT}`;
    g.fillText(String(count), x + slotW - 6, hy + 57);
  }
  g.textAlign = 'left';

  // — build / mine mode —
  roundRect(g, 22, 646, 142, 42, 9);
  g.fillStyle = 'rgba(4,14,28,0.7)';
  g.fill();
  g.strokeStyle = game.buildMode ? '#ffd58a' : 'rgba(130,190,210,0.35)';
  g.lineWidth = 1.2;
  g.stroke();
  g.fillStyle = game.buildMode ? '#ffe2a3' : '#bffcf4';
  g.font = `bold 13px ${FONT}`;
  g.fillText(game.buildMode ? 'PLACE MODE' : 'MINE MODE', 36, 672);
  g.fillStyle = 'rgba(170,215,225,0.6)';
  g.font = `11px ${FONT}`;
  g.fillText('Q to swap', 36, 686);

  // — messages —
  if (game.messageTimer > 0 && game.mode === 'play') {
    const alpha = Math.min(1, game.messageTimer * 2);
    g.save();
    g.globalAlpha = alpha;
    g.textAlign = 'center';
    g.font = `bold 20px ${FONT}`;
    const w = g.measureText(game.message).width + 48;
    roundRect(g, 640 - w / 2, 142, w, 46, 12);
    g.fillStyle = 'rgba(4,14,28,0.72)';
    g.fill();
    g.fillStyle = '#eaffff';
    g.fillText(game.message, 640, 173);
    g.restore();
  }

  // — flip warning frame —
  if (warn && game.mode === 'play') {
    const a = 0.25 + 0.3 * pulse;
    g.save();
    g.strokeStyle = `rgba(255,170,80,${a})`;
    g.lineWidth = 10;
    g.strokeRect(5, 5, 1270, 710);
    g.textAlign = 'center';
    g.shadowColor = 'rgba(255,150,60,0.8)';
    g.shadowBlur = 20 + pulse * 16;
    g.fillStyle = `rgba(255,224,170,${0.75 + pulse * 0.25})`;
    g.font = `bold 40px ${SERIF}`;
    g.fillText(`GRAVITY FLIP IN ${Math.max(1, Math.ceil(game.flipClock))}`, 640, 252);
    g.shadowBlur = 0;
    g.fillStyle = `rgba(255,190,120,${0.5 + pulse * 0.4})`;
    g.font = `bold 12px ${FONT}`;
    g.fillText('THE SKY IS ABOUT TO TURN OVER', 640, 278);
    g.restore();
  }

  // — anchor prompt (the flip warning owns the banner while it shows) —
  if (game.nearAnchorDistance() < 8.5 && !(warn && game.mode === 'play')) {
    g.save();
    g.textAlign = 'center';
    g.font = `bold 15px ${FONT}`;
    g.fillStyle = game.gems >= GEM_TOTAL ? '#b8ffe4' : 'rgba(200,225,235,0.75)';
    g.fillText(game.gems >= GEM_TOTAL ? 'THE SKY ANCHOR IS AWAKE — STEP INTO THE RING' : `THE ANCHOR SLEEPS · ${game.gems}/${GEM_TOTAL} GEMS`, 640, 206);
    g.restore();
  }
}

export function drawPause(g, game, mouse, muted) {
  drawHud(g, game, mouse);
  dim(g, 0.58, '3,8,20');
  panel(g, 380, 208, 520, 342);
  g.textAlign = 'center';
  g.fillStyle = '#eaffff';
  g.font = `bold 40px ${SERIF}`;
  g.fillText('Paused', 640, 266);
  g.fillStyle = 'rgba(170,230,238,0.75)';
  g.font = `14px ${FONT}`;
  g.fillText('The isles wait. Gravity does not.', 640, 292);
  drawButton(g, PAUSE_RESUME, inRect(mouse, PAUSE_RESUME), 'RESUME');
  drawButton(g, PAUSE_RESTART, inRect(mouse, PAUSE_RESTART), game.pauseConfirm ? 'CLICK AGAIN TO RESTART' : 'RESTART WORLD', '#ffcf8a');
  drawButton(g, PAUSE_SOUND, inRect(mouse, PAUSE_SOUND), muted ? 'SOUND: OFF' : 'SOUND: ON', '#9feeff');
  g.fillStyle = 'rgba(160,210,225,0.55)';
  g.font = `12px ${FONT}`;
  g.fillText('Esc / P resumes · R restarts after confirming', 640, 542);
}

export function drawWin(g, game, mouse) {
  drawHud(g, game, mouse);
  dim(g, 0.62, '2,16,22');
  panel(g, 360, 156, 560, 430, 'rgba(150,255,215,0.7)');
  const pulse = 0.5 + 0.5 * Math.sin(game.clock * 3);
  g.textAlign = 'center';
  g.save();
  g.shadowColor = 'rgba(120,255,220,0.7)';
  g.shadowBlur = 20 + pulse * 16;
  g.fillStyle = '#e9fff4';
  g.font = `bold 46px ${SERIF}`;
  g.fillText('ANCHOR LIT', 640, 220);
  g.restore();
  g.fillStyle = 'rgba(180,245,225,0.9)';
  g.font = `italic 19px ${SERIF}`;
  g.fillText('All six gems sing in the ring. The isles hold.', 640, 252);

  const stats = [
    ['TIME', formatTime(game.runTime)],
    ['GEMS', `${game.gems} / ${GEM_TOTAL}`],
    ['MINED', String(game.mined)],
    ['PLACED', String(game.placed)],
    ['DEATHS', String(game.deaths)],
    ['FLIPS', String(game.flips)],
  ];
  stats.forEach(([label, value], i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = 430 + col * 140;
    const y = 300 + row * 62;
    g.fillStyle = 'rgba(160,225,215,0.7)';
    g.font = `bold 11px ${FONT}`;
    g.fillText(label, x, y);
    g.fillStyle = '#f4ffff';
    g.font = `bold 24px ${FONT}`;
    g.fillText(value, x, y + 27);
  });
  drawButton(g, END_RESTART, inRect(mouse, END_RESTART), 'PLAY AGAIN');
  g.fillStyle = 'rgba(170,225,215,0.6)';
  g.font = `12px ${FONT}`;
  g.fillText('Space or Enter starts a fresh sky', 640, 580);
  g.textAlign = 'left';
}

export function drawLost(g, game, mouse) {
  drawHud(g, game, mouse);
  dim(g, 0.64, '14,4,14');
  panel(g, 370, 166, 540, 404, 'rgba(255,150,150,0.55)');
  g.textAlign = 'center';
  g.fillStyle = '#ffe6e6';
  g.font = `bold 44px ${SERIF}`;
  g.fillText('THE VOID TOOK YOU', 640, 230);
  g.fillStyle = 'rgba(255,205,205,0.82)';
  g.font = `italic 18px ${SERIF}`;
  g.fillText('The isles keep their gems a little longer.', 640, 262);

  const stats = [
    ['TIME', formatTime(game.runTime)],
    ['GEMS', `${game.gems} / ${GEM_TOTAL}`],
    ['MINED', String(game.mined)],
    ['PLACED', String(game.placed)],
  ];
  stats.forEach(([label, value], i) => {
    const x = 470 + (i % 2) * 170;
    const y = 318 + Math.floor(i / 2) * 66;
    g.fillStyle = 'rgba(255,200,200,0.65)';
    g.font = `bold 11px ${FONT}`;
    g.fillText(label, x, y);
    g.fillStyle = '#fff6f6';
    g.font = `bold 25px ${FONT}`;
    g.fillText(value, x, y + 28);
  });
  drawButton(g, END_RESTART, inRect(mouse, END_RESTART), 'TRY AGAIN', '#ffcf8a');
  g.fillStyle = 'rgba(255,210,210,0.6)';
  g.font = `12px ${FONT}`;
  g.fillText('Space or Enter starts a fresh sky', 640, 580);
  g.textAlign = 'left';
}

export const TILE_SIZE = TILE;
