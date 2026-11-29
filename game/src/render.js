// Drawing: the mirrored sky, the two island bands, every block type, the islander,
// storm wisps, particles, the Sky Anchor and the HUD. Screens layer on top.
import {
  AIR, BLOCKS, CLOUD, CLOUDSTONE, CLOUDWOOD, CRYSTAL, FONT, GEM, LANTERN, LEAVES,
  PLAYER, SAND, SKY_PHASES, SKYGRASS, SKY_SEED, TILE, VIEW, WATER, WORLD,
} from './config.js';
import { hash01, createRandom } from './random.js';
import {
  drawHud, drawHowTo, drawLost, drawPause, drawTitle, drawWin, roundRect,
  drawGemIcon, formatTime,
} from './screens.js';

const STARS = (() => {
  const random = createRandom(SKY_SEED);
  return Array.from({ length: 150 }, () => ({
    x: random() * VIEW.width,
    y: random() * 380,
    r: 0.5 + random() * 1.9,
    phase: random() * Math.PI * 2,
    depth: 0.2 + random() * 0.8,
  }));
})();

const CLOUDS = (() => {
  const random = createRandom(SKY_SEED ^ 0x2f6a1b);
  return Array.from({ length: 14 }, () => ({
    x: random() * (VIEW.width + 500),
    y: 40 + random() * 260,
    scale: 0.6 + random() * 1.3,
    speed: 3 + random() * 9,
    alpha: 0.1 + random() * 0.22,
  }));
})();

function hexToRgb(hex) {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixColor(a, b, t) {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  return `rgb(${Math.round(A[0] + (B[0] - A[0]) * t)},${Math.round(A[1] + (B[1] - A[1]) * t)},${Math.round(A[2] + (B[2] - A[2]) * t)})`;
}

function sampleSky(t) {
  let i = 0;
  while (i < SKY_PHASES.length - 2 && t > SKY_PHASES[i + 1].at) i += 1;
  const a = SKY_PHASES[i];
  const b = SKY_PHASES[i + 1];
  const k = Math.max(0, Math.min(1, (t - a.at) / (b.at - a.at || 1)));
  return {
    top: mixColor(a.top, b.top, k),
    mid: mixColor(a.mid, b.mid, k),
    low: mixColor(a.low, b.low, k),
    haze: mixColor(a.haze, b.haze, k),
    sun: mixColor(a.sun, b.sun, k),
    sunAlpha: a.sunAlpha + (b.sunAlpha - a.sunAlpha) * k,
    star: a.star + (b.star - a.star) * k,
  };
}

export function createRenderer(canvas) {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const g = canvas.getContext('2d');
  let mirror = null;

  function flipY(y) {
    return mirror > 0.5 ? VIEW.height - y : y;
  }

  function drawSky(game) {
    const sky = sampleSky(game.dayTime);
    const target = game.gravity > 0 ? 0 : 1;
    if (mirror === null) mirror = target;
    mirror += (target - mirror) * 0.06;
    if (Math.abs(target - mirror) < 0.002) mirror = target;

    const grd = g.createLinearGradient(0, 0, 0, VIEW.height);
    grd.addColorStop(0, sky.top);
    grd.addColorStop(0.52, sky.mid);
    grd.addColorStop(1, sky.low);
    g.fillStyle = grd;
    g.fillRect(0, 0, VIEW.width, VIEW.height);

    // Stars on the sky side. When gravity flips, they swing to the other side.
    g.save();
    const starAlpha = sky.star;
    for (const s of STARS) {
      const twinkle = 0.55 + 0.45 * Math.sin(game.clock * 1.7 + s.phase);
      const x = s.x + Math.sin(game.clock * 0.12 + s.phase) * 4;
      const y = flipY(s.y + (game.camera.y * 0.03));
      g.globalAlpha = starAlpha * twinkle * 0.9;
      g.fillStyle = '#e9f7ff';
      g.beginPath();
      g.arc(x, y, s.r, 0, Math.PI * 2);
      g.fill();
      if (s.r > 1.8) {
        g.globalAlpha = starAlpha * twinkle * 0.35;
        g.fillRect(x - s.r * 3, y - 0.5, s.r * 6, 1);
        g.fillRect(x - 0.5, y - s.r * 3, 1, s.r * 6);
      }
    }
    g.restore();

    // Sun / moon: a soft disc that crosses the sky and mirrors with gravity.
    const orbX = 140 + game.dayTime * 1000;
    const orbY = flipY(120 + Math.sin(game.dayTime * Math.PI * 2) * 45);
    g.save();
    g.globalAlpha = Math.min(1, sky.sunAlpha + 0.18);
    const glow = g.createRadialGradient(orbX, orbY, 4, orbX, orbY, 110);
    glow.addColorStop(0, sky.sun);
    glow.addColorStop(0.18, sky.sun);
    glow.addColorStop(0.5, 'rgba(255,225,170,0.16)');
    glow.addColorStop(1, 'rgba(255,225,170,0)');
    g.fillStyle = glow;
    g.fillRect(orbX - 120, orbY - 120, 240, 240);
    g.globalAlpha = 0.85;
    g.fillStyle = sky.sun;
    g.beginPath();
    g.arc(orbX, orbY, 24, 0, Math.PI * 2);
    g.fill();
    g.restore();

    // Distant cloud banks, top and bottom, cross-faded by the current gravity.
    drawCloudBank(game, sky, 1 - mirror, 0.28);
    drawCloudBank(game, sky, mirror, 0.28);

    // Horizon haze on the gravity side.
    g.save();
    const hazeY = mirror > 0.5 ? 0 : VIEW.height;
    const haze = g.createLinearGradient(0, hazeY === 0 ? 0 : VIEW.height - 180, 0, VIEW.height);
    if (mirror > 0.5) {
      haze.addColorStop(0, `rgba(160,220,240,${0.16 + 0.1 * mirror})`);
      haze.addColorStop(0.4, 'rgba(160,220,240,0)');
      g.fillStyle = haze;
      g.fillRect(0, 0, VIEW.width, 180);
    } else {
      haze.addColorStop(0, 'rgba(255,230,190,0)');
      haze.addColorStop(1, `rgba(255,230,190,${0.14 + 0.1 * (1 - mirror)})`);
      g.fillStyle = haze;
      g.fillRect(0, VIEW.height - 180, VIEW.width, 180);
    }
    g.restore();

    // Vignette.
    const vig = g.createRadialGradient(640, 360, 240, 640, 360, 760);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(2,6,16,0.42)');
    g.fillStyle = vig;
    g.fillRect(0, 0, VIEW.width, VIEW.height);
  }

  function drawCloudBank(game, sky, alpha, scale) {
    if (alpha <= 0.01) return;
    g.save();
    for (const c of CLOUDS) {
      const drift = (game.clock * c.speed + c.x) % (VIEW.width + 560);
      const x = drift - 280;
      const yBase = c.y * 2.2;
      const y = mirror > 0.5 ? VIEW.height - yBase : yBase + 210;
      g.globalAlpha = alpha * c.alpha * (0.8 + 0.2 * Math.sin(game.clock * 0.2 + c.x));
      g.fillStyle = '#eaf6ff';
      const s = c.scale * scale;
      g.beginPath();
      g.ellipse(x, y, 130 * s, 26 * s, 0, 0, Math.PI * 2);
      g.ellipse(x + 60 * s, y - 12 * s, 80 * s, 22 * s, 0, 0, Math.PI * 2);
      g.ellipse(x - 68 * s, y + 4 * s, 70 * s, 18 * s, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  }

  function blockShade(id, x, y) {
    return (hash01(x, y, id * 13 + 7) - 0.5) * 0.11;
  }

  function drawBlock(id, x, y, sx, sy) {
    const b = BLOCKS[id];
    const T = TILE;
    const shade = blockShade(id, x, y);
    if (id === WATER) {
      g.fillStyle = 'rgba(51,143,214,0.62)';
      g.fillRect(sx, sy, T, T);
      const top = Math.sin((x + y * 0.4 + gameClock * 1.6)) * 0.5 + 0.5;
      g.fillStyle = `rgba(150,225,255,${0.18 + top * 0.14})`;
      g.fillRect(sx, sy, T, 5);
      g.strokeStyle = 'rgba(200,245,255,0.28)';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(sx + 3, sy + 12 + top * 3);
      g.quadraticCurveTo(sx + T * 0.35, sy + 7 + top * 3, sx + T * 0.62, sy + 13 + top * 3);
      g.quadraticCurveTo(sx + T * 0.82, sy + 17 + top * 3, sx + T - 2, sy + 11 + top * 3);
      g.stroke();
      return;
    }
    if (id === GEM) {
      g.fillStyle = 'rgba(10,24,34,0.25)';
      g.fillRect(sx, sy, T, T);
      const pulse = 0.5 + 0.5 * Math.sin(gameClock * 2.4 + x * 0.8 + y * 0.5);
      g.save();
      g.translate(sx + T / 2, sy + T / 2);
      g.rotate(Math.PI / 4 + Math.sin(gameClock * 0.7) * 0.12);
      g.shadowColor = 'rgba(110,255,235,0.9)';
      g.shadowBlur = 14 + pulse * 12;
      const grad = g.createLinearGradient(-10, -10, 10, 10);
      grad.addColorStop(0, '#eafff9');
      grad.addColorStop(0.45, '#63f4de');
      grad.addColorStop(1, '#0f8e94');
      g.fillStyle = grad;
      g.fillRect(-9, -9, 18, 18);
      g.shadowBlur = 0;
      g.strokeStyle = 'rgba(235,255,255,0.9)';
      g.lineWidth = 1.4;
      g.strokeRect(-9, -9, 18, 18);
      g.fillStyle = 'rgba(255,255,255,0.85)';
      g.fillRect(-5, -6, 4, 4);
      g.restore();
      return;
    }
    if (id === CLOUD) {
      g.fillStyle = `rgba(238,246,255,${0.9 + shade})`;
      g.beginPath();
      g.arc(sx + T * 0.34, sy + T * 0.58, T * 0.3, 0, Math.PI * 2);
      g.arc(sx + T * 0.66, sy + T * 0.52, T * 0.3, 0, Math.PI * 2);
      g.arc(sx + T * 0.5, sy + T * 0.34, T * 0.28, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = 'rgba(185,210,235,0.5)';
      g.fillRect(sx + 3, sy + T - 6, T - 6, 3);
      return;
    }
    if (id === LANTERN) {
      g.fillStyle = '#4b3a2c';
      g.fillRect(sx + 2, sy + 2, T - 4, T - 4);
      g.fillStyle = '#7d5a35';
      g.fillRect(sx + 4, sy + 4, T - 8, T - 8);
      const glow = g.createRadialGradient(sx + T / 2, sy + T / 2, 1, sx + T / 2, sy + T / 2, T * 0.52);
      glow.addColorStop(0, '#fffbea');
      glow.addColorStop(0.35, '#ffd983');
      glow.addColorStop(0.7, '#e59a3f');
      glow.addColorStop(1, 'rgba(229,154,63,0)');
      g.fillStyle = glow;
      g.fillRect(sx, sy, T, T);
      g.strokeStyle = 'rgba(60,40,20,0.7)';
      g.lineWidth = 1;
      g.strokeRect(sx + 8, sy + 6, T - 16, T - 12);
      g.beginPath();
      g.moveTo(sx + T / 2, sy + 6);
      g.lineTo(sx + T / 2, sy + T - 6);
      g.stroke();
      return;
    }
    if (id === LEAVES) {
      const alpha = 0.88 + shade;
      g.fillStyle = `rgba(80,178,102,${alpha})`;
      g.fillRect(sx, sy, T, T);
      g.fillStyle = `rgba(150,225,140,${alpha})`;
      for (let i = 0; i < 4; i += 1) {
        const hx = hash01(x, y, i + 31);
        const hy = hash01(x, y, i + 71);
        g.beginPath();
        g.arc(sx + 5 + hx * (T - 10), sy + 5 + hy * (T - 10), 4 + hx * 3, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = 'rgba(38,104,60,0.35)';
      g.fillRect(sx, sy + T - 3, T, 3);
      return;
    }
    if (id === CLOUDWOOD) {
      g.fillStyle = b.color;
      g.fillRect(sx, sy, T, T);
      g.fillStyle = b.light;
      g.fillRect(sx + 3, sy, 4, T);
      g.fillStyle = b.dark;
      g.fillRect(sx + T - 7, sy, 5, T);
      g.strokeStyle = 'rgba(70,42,25,0.5)';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(sx + 10, sy + 5);
      g.quadraticCurveTo(sx + 15, sy + 14, sx + 11, sy + 26);
      g.stroke();
      g.fillStyle = 'rgba(255,220,170,0.18)';
      g.fillRect(sx + 3, sy + 2, T - 6, 3);
      return;
    }
    if (id === SAND) {
      g.fillStyle = b.color;
      g.fillRect(sx, sy, T, T);
      g.fillStyle = b.light;
      for (let i = 0; i < 8; i += 1) {
        const hx = hash01(x, y, i + 3);
        const hy = hash01(x, y, i + 51);
        g.fillRect(sx + 2 + hx * (T - 4), sy + 2 + hy * (T - 4), 1.5, 1.5);
      }
      g.fillStyle = 'rgba(120,95,55,0.16)';
      g.fillRect(sx, sy + T - 2, T, 2);
      return;
    }
    if (id === CRYSTAL) {
      g.fillStyle = '#77879a';
      g.fillRect(sx, sy, T, T);
      g.fillStyle = 'rgba(40,55,70,0.28)';
      g.fillRect(sx, sy, T, 2);
      const pulse = 0.4 + 0.6 * Math.abs(Math.sin(gameClock * 1.8 + x * 1.7 + y));
      g.save();
      g.globalAlpha = 0.6 + pulse * 0.4;
      g.fillStyle = '#a9f6ff';
      g.fillRect(sx + 7, sy + 9, 6, 6);
      g.fillRect(sx + 19, sy + 15, 5, 5);
      g.fillRect(sx + 12, sy + 22, 4, 4);
      g.restore();
      g.fillStyle = 'rgba(255,255,255,0.55)';
      g.fillRect(sx + 8, sy + 10, 2, 2);
      return;
    }
    if (id === SKYGRASS) {
      g.fillStyle = mixColor('#4b6d55', b.color, 0.82);
      g.fillRect(sx, sy, T, T);
      g.fillStyle = b.light;
      g.fillRect(sx, sy, T, 7);
      g.fillStyle = b.dark;
      g.fillRect(sx, sy + 7, T, 3);
      for (let i = 0; i < 5; i += 1) {
        const hx = hash01(x, y, i + 11);
        g.fillStyle = 'rgba(150,220,120,0.55)';
        g.fillRect(sx + 3 + hx * (T - 8), sy + 2, 1.6, 5 + hx * 4);
      }
      g.fillStyle = 'rgba(40,60,45,0.18)';
      g.fillRect(sx, sy + T - 4, T, 4);
      return;
    }
    // Cloudstone and anything else: a chunky stone tile with a lit top-left.
    g.fillStyle = b.color;
    g.fillRect(sx, sy, T, T);
    g.fillStyle = `rgba(255,255,255,${0.1 - shade})`;
    g.fillRect(sx, sy, T, 4);
    g.fillRect(sx, sy, 3, T);
    g.fillStyle = `rgba(20,32,46,${0.18 + shade})`;
    g.fillRect(sx, sy + T - 4, T, 4);
    g.fillRect(sx + T - 3, sy, 3, T);
    for (let i = 0; i < 3; i += 1) {
      const hx = hash01(x, y, i + 9);
      const hy = hash01(x, y, i + 27);
      g.fillStyle = `rgba(255,255,255,${0.05 + hx * 0.08})`;
      g.fillRect(sx + 4 + hx * (T - 10), sy + 4 + hy * (T - 10), 3 + hx * 4, 2);
    }
    g.strokeStyle = 'rgba(22,34,50,0.22)';
    g.lineWidth = 1;
    g.strokeRect(sx + 0.5, sy + 0.5, T - 1, T - 1);
  }

  let gameClock = 0;

  function drawWorld(game) {
    gameClock = game.clock;
    const shake = game.camera.shake;
    const sx = Math.sin(game.clock * 73) * shake;
    const sy = Math.cos(game.clock * 91) * shake;
    const camX = game.camera.x + sx;
    const camY = game.camera.y + sy;
    const x0 = Math.max(0, Math.floor(camX / TILE) - 1);
    const y0 = Math.max(0, Math.floor(camY / TILE) - 1);
    const x1 = Math.min(WORLD.width - 1, Math.ceil((camX + VIEW.width) / TILE) + 1);
    const y1 = Math.min(WORLD.height - 1, Math.ceil((camY + VIEW.height) / TILE) + 1);

    // Far floating silhouettes behind the island bands.
    g.save();
    g.globalAlpha = 0.2;
    g.fillStyle = '#0d2233';
    for (let i = 0; i < 5; i += 1) {
      const bx = ((i * 340 - game.camera.x * 0.2) % 1500 + 1500) % 1500 - 120;
      const by = 120 + ((i * 173) % 400);
      g.beginPath();
      g.ellipse(bx, by, 80 + i * 12, 16 + i * 3, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();

    g.save();
    g.translate(-Math.round(camX), -Math.round(camY));

    // Sunken shadow under every island edge, so the rock floats.
    g.save();
    g.globalAlpha = 0.2;
    for (const island of game.world.state.islands) {
      if (island.x1 < x0 - 4 || island.x0 > x1 + 4) continue;
      for (let local = 0; local < island.width; local += 1) {
        const x = island.x0 + local;
        if (x < x0 - 4 || x > x1 + 4) continue;
        const top = island.upper ? island.bottomAt[local] + 1 : island.topAt[local] - 1;
        if (top < y0 - 4 || top > y1 + 4) continue;
        g.fillStyle = '#061019';
        g.beginPath();
        g.ellipse(x * TILE + TILE / 2, top * TILE + (island.upper ? 8 : 10), TILE * 0.9, TILE * 0.4, 0, 0, Math.PI * 2);
        g.fill();
      }
    }
    g.restore();

    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const id = game.world.get(x, y);
        if (id === AIR) continue;
        drawBlock(id, x, y, x * TILE, y * TILE);
      }
    }

    drawIslandDecor(game, x0, x1, y0, y1);
    drawAnchor(game);
    drawWisps(game);
    drawAiming(game);
    drawPlayer(game);
    drawParticles(game);
    g.restore();
  }

  function drawIslandDecor(game, x0, x1, y0, y1) {
    for (const island of game.world.state.islands) {
      if (island.x1 < x0 - 3 || island.x0 > x1 + 3) continue;
      for (let local = 0; local < island.width; local += 1) {
        const x = island.x0 + local;
        if (x < x0 - 3 || x > x1 + 3) continue;
        const tuft = island.tufts?.[local % (island.tufts?.length || 1)] ?? 0.5;
        if (island.upper) {
          const bottom = island.bottomAt[local];
          if (bottom < y0 - 6 || bottom > y1 + 2) continue;
          if (tuft > 0.55) {
            const len = 2 + Math.floor(tuft * 4);
            g.strokeStyle = hash01(x, bottom, 4) > 0.5 ? 'rgba(55,110,90,0.75)' : 'rgba(70,125,105,0.6)';
            g.lineWidth = 1.6;
            g.beginPath();
            const bx = x * TILE + 8 + tuft * 16;
            g.moveTo(bx, bottom * TILE + TILE);
            for (let i = 1; i <= len; i += 1) {
              g.lineTo(bx + Math.sin(gameClock * 0.6 + i + x) * 2.4, bottom * TILE + TILE + i * 7);
            }
            g.stroke();
          }
        } else {
          const top = island.topAt[local];
          if (top < y0 - 2 || top > y1 + 4) continue;
          if (tuft > 0.4) {
            const bx = x * TILE + 6 + tuft * 18;
            g.strokeStyle = 'rgba(130,215,120,0.75)';
            g.lineWidth = 1.5;
            g.beginPath();
            g.moveTo(bx, top * TILE);
            g.lineTo(bx - 2 + tuft * 4, top * TILE - 5 - tuft * 5);
            g.moveTo(bx + 3, top * TILE);
            g.lineTo(bx + 5 + tuft * 3, top * TILE - 3 - tuft * 4);
            g.stroke();
          }
        }
      }
    }
  }

  function drawAnchor(game) {
    const a = game.world.state.anchor;
    if (!a) return;
    const ready = game.gems >= 6;
    const ax = a.x * TILE + TILE / 2;
    const ay = a.y * TILE;
    const pulse = 0.5 + 0.5 * Math.sin(game.clock * (ready ? 3 : 1.2));
    g.save();
    const beam = g.createLinearGradient(0, ay - 13 * TILE, 0, ay);
    beam.addColorStop(0, 'rgba(120,255,235,0)');
    beam.addColorStop(0.6, ready ? `rgba(120,255,235,${0.07 + pulse * 0.08})` : 'rgba(120,255,235,0.03)');
    beam.addColorStop(1, ready ? `rgba(190,255,245,${0.2 + pulse * 0.12})` : 'rgba(120,220,225,0.05)');
    g.fillStyle = beam;
    g.fillRect(ax - TILE * 0.9, ay - 13 * TILE, TILE * 1.8, 13 * TILE);
    g.restore();

    g.save();
    g.translate(ax, ay - 14);
    for (let i = 0; i < 3; i += 1) {
      const rad = TILE * (1.1 + i * 0.55);
      const angle = game.clock * (ready ? 0.9 : 0.28) + i * 2.1;
      g.strokeStyle = ready ? `rgba(150,255,240,${0.16 + pulse * 0.16})` : 'rgba(120,220,225,0.12)';
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(0, 0, rad, rad * 0.32, 0.18, 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = ready ? '#b9fff2' : 'rgba(180,235,235,0.5)';
      for (let k = 0; k < 4; k += 1) {
        const ang = angle + k * (Math.PI / 2);
        g.beginPath();
        g.arc(Math.cos(ang) * rad, Math.sin(ang) * rad * 0.32, 2.2, 0, Math.PI * 2);
        g.fill();
      }
    }
    g.restore();

    if (ready) {
      g.save();
      g.globalCompositeOperation = 'lighter';
      const glow = g.createRadialGradient(ax, ay - 14, 2, ax, ay - 14, TILE * 3.4);
      glow.addColorStop(0, `rgba(170,255,240,${0.26 + pulse * 0.16})`);
      glow.addColorStop(1, 'rgba(170,255,240,0)');
      g.fillStyle = glow;
      g.fillRect(ax - TILE * 3.5, ay - TILE * 3.5 - 14, TILE * 7, TILE * 7);
      g.restore();
    }
  }

  function drawWisps(game) {
    for (const wisp of game.wisps) {
      const y = wisp.baseY + Math.sin(wisp.phase) * wisp.bob;
      const x = wisp.x;
      const px = x * TILE;
      const py = y * TILE;
      g.save();
      g.globalCompositeOperation = 'lighter';
      const glow = g.createRadialGradient(px, py, 2, px, py, TILE * 2.4);
      glow.addColorStop(0, 'rgba(180,140,255,0.36)');
      glow.addColorStop(0.5, 'rgba(120,90,230,0.16)');
      glow.addColorStop(1, 'rgba(90,60,180,0)');
      g.fillStyle = glow;
      g.fillRect(px - TILE * 2.4, py - TILE * 2.4, TILE * 4.8, TILE * 4.8);
      g.restore();

      g.save();
      g.translate(px + Math.sin(game.clock * 1.4 + wisp.phase) * 5, py);
      g.fillStyle = 'rgba(64,40,110,0.82)';
      g.beginPath();
      g.ellipse(0, 0, 22, 16, 0, 0, Math.PI * 2);
      g.ellipse(-14, 5, 13, 11, -0.3, 0, Math.PI * 2);
      g.ellipse(14, 4, 13, 11, 0.3, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = 'rgba(200,160,255,0.55)';
      g.lineWidth = 1.4;
      g.beginPath();
      g.arc(0, 0, 22, 0.2, Math.PI - 0.2);
      g.stroke();
      g.fillStyle = '#e9dcff';
      g.beginPath();
      g.arc(-7, -2, 3.4, 0, Math.PI * 2);
      g.arc(7, -2, 3.4, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#5b3f9a';
      g.beginPath();
      g.arc(-7 + Math.sin(game.clock * 2) * 0.8, -2, 1.5, 0, Math.PI * 2);
      g.arc(7 + Math.sin(game.clock * 2) * 0.8, -2, 1.5, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.moveTo(-8, 7);
      g.quadraticCurveTo(0, 12, 8, 7);
      g.strokeStyle = 'rgba(220,180,255,0.5)';
      g.stroke();
      g.restore();
    }
  }

  function drawAiming(game) {
    if (game.mode !== 'play' || !game.target) return;
    const { x, y } = game.target;
    if (!game.player.reaches(x, y)) return;
    const px = x * TILE;
    const py = y * TILE;
    g.save();
    if (game.buildMode) {
      const id = game.currentBlock();
      g.globalAlpha = 0.35;
      g.fillStyle = BLOCKS[id].color;
      g.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      g.globalAlpha = 1;
    }
    g.strokeStyle = 'rgba(210,255,250,0.85)';
    g.lineWidth = 1.6;
    const c = 8;
    g.beginPath();
    g.moveTo(px + 2, py + 2 + c);
    g.lineTo(px + 2, py + 2);
    g.lineTo(px + 2 + c, py + 2);
    g.moveTo(px + TILE - 2 - c, py + 2);
    g.lineTo(px + TILE - 2, py + 2);
    g.lineTo(px + TILE - 2, py + 2 + c);
    g.moveTo(px + 2, py + TILE - 2 - c);
    g.lineTo(px + 2, py + TILE - 2);
    g.lineTo(px + 2 + c, py + TILE - 2);
    g.moveTo(px + TILE - 2 - c, py + TILE - 2);
    g.lineTo(px + TILE - 2, py + TILE - 2);
    g.lineTo(px + TILE - 2, py + TILE - 2 - c);
    g.stroke();
    if (game.mining) {
      const progress = Math.min(1, game.mining.progress);
      g.strokeStyle = `rgba(20,25,30,${0.35 + progress * 0.5})`;
      g.lineWidth = 1.4;
      const cracks = Math.ceil(progress * 7);
      for (let i = 0; i < cracks; i += 1) {
        const h1 = hash01(x, y, i + 3);
        const h2 = hash01(x, y, i + 41);
        g.beginPath();
        g.moveTo(px + TILE / 2, py + TILE / 2);
        const midX = px + TILE / 2 + (h1 - 0.5) * TILE * 0.7;
        const midY = py + TILE / 2 + (h2 - 0.5) * TILE * 0.7;
        g.lineTo(midX, midY);
        g.lineTo(midX + (h2 - 0.5) * 10, midY + (h1 - 0.5) * 10);
        g.stroke();
      }
    }
    g.restore();
  }

  function drawPlayer(game) {
    const b = game.player.body;
    if (game.respawn > 0) return;
    const px = (b.x + PLAYER.width / 2) * TILE;
    const py = (b.y + PLAYER.height / 2) * TILE;
    const moving = Math.abs(b.vx) > 0.5;
    const bob = moving && b.onGround ? Math.sin(game.clock * 13) * 1.6 : 0;
    const swing = moving ? Math.sin(game.clock * 13) * 5 : 0;
    let alpha = 1;
    if (game.invuln > 0) alpha = 0.5 + 0.5 * Math.abs(Math.sin(game.clock * 18));

    g.save();
    g.globalAlpha = alpha;
    // soft contact shadow, cast toward gravity
    if (b.onGround) {
      const foot = game.player.footCell();
      g.fillStyle = 'rgba(4,12,18,0.28)';
      g.beginPath();
      g.ellipse(px, (b.gravity > 0 ? foot.y : foot.y + 1) * TILE, 18, 5, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.translate(px, py + bob);
    g.scale(b.facing, b.gravity > 0 ? 1 : -1);

    const W = PLAYER.width * TILE;
    const H = PLAYER.height * TILE;

    // backpack
    g.fillStyle = '#c9773f';
    roundRect(g, -W / 2 - 6, -H * 0.3, 9, 24, 3);
    g.fill();
    g.fillStyle = '#8c4a25';
    g.fillRect(-W / 2 - 5, -H * 0.12, 7, 3);

    // legs
    g.strokeStyle = '#3c5876';
    g.lineWidth = 6;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-4, 6);
    g.lineTo(-4 + swing, H * 0.44);
    g.moveTo(4, 6);
    g.lineTo(4 - swing, H * 0.44);
    g.stroke();
    g.fillStyle = '#283b50';
    g.fillRect(-9 + swing, H * 0.44 - 2, 8, 4);
    g.fillRect(1 - swing, H * 0.44 - 2, 8, 4);

    // body
    g.fillStyle = '#f2e9d4';
    roundRect(g, -10, -H * 0.3, 20, H * 0.46, 6);
    g.fill();
    g.fillStyle = '#d9cdb4';
    g.fillRect(-10, -H * 0.3 + 12, 20, 3);
    // scarf
    g.fillStyle = '#48c8c0';
    g.fillRect(-9, -H * 0.32, 18, 6);
    g.beginPath();
    g.moveTo(-8, -H * 0.3);
    g.quadraticCurveTo(-18, -H * 0.26, -15 - Math.abs(b.vx), -H * 0.16);
    g.lineTo(-9, -H * 0.24);
    g.closePath();
    g.fill();

    // arms; the front one swings a pick while mining
    g.strokeStyle = '#f2e9d4';
    g.lineWidth = 5;
    if (game.mining) {
      const swingA = -0.8 + Math.sin(game.clock * 22) * 0.55;
      g.save();
      g.translate(6, -H * 0.2);
      g.rotate(swingA);
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(15, 4);
      g.stroke();
      g.strokeStyle = '#b8874a';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(15, 4);
      g.lineTo(23, -4);
      g.stroke();
      g.fillStyle = '#c8d2dc';
      g.fillRect(19, -10, 8, 7);
      g.restore();
    } else {
      g.beginPath();
      g.moveTo(7, -H * 0.22);
      g.lineTo(12, -H * 0.04);
      g.stroke();
    }
    g.strokeStyle = '#e3d6bc';
    g.beginPath();
    g.moveTo(-7, -H * 0.22);
    g.lineTo(-11, -H * 0.04);
    g.stroke();

    // helmet
    g.fillStyle = '#eaf6f7';
    g.beginPath();
    g.arc(0, -H * 0.39, 13, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#1f4f66';
    g.beginPath();
    g.arc(3, -H * 0.39, 9, -0.9, 1.25);
    g.lineTo(4, -H * 0.33);
    g.closePath();
    g.fill();
    g.fillStyle = 'rgba(160,240,255,0.65)';
    g.beginPath();
    g.arc(1, -H * 0.41, 4, -1.4, 0.2);
    g.fill();
    g.fillStyle = '#c8d6d8';
    g.fillRect(-12, -H * 0.35, 5, 3);
    g.restore();
  }

  function drawParticles(game) {
    g.save();
    for (const p of game.particles) {
      const life = p.life / p.max;
      g.globalAlpha = Math.max(0, Math.min(1, life));
      if (p.glow) {
        g.fillStyle = p.color;
        g.shadowColor = p.color;
        g.shadowBlur = 10;
      } else {
        g.fillStyle = p.color;
        g.shadowBlur = 0;
      }
      const size = p.size * TILE * (0.6 + life * 0.8);
      g.fillRect(p.x * TILE - size / 2, p.y * TILE - size / 2, size, size);
    }
    g.restore();
  }

  function draw(game, mouse) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    drawSky(game);
    drawWorld(game);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';

    switch (game.mode) {
      case 'title':
        drawTitle(g, game, mouse);
        if (game.titleHowTo) drawHowTo(g, game, mouse);
        break;
      case 'pause':
        drawPause(g, game, mouse, game.audioMuted);
        break;
      case 'won':
        drawWin(g, game, mouse);
        break;
      case 'lost':
        drawLost(g, game, mouse);
        break;
      default:
        drawHud(g, game, mouse);
    }

    if (game.flash > 0) {
      g.fillStyle = `rgba(190,255,250,${Math.min(0.35, game.flash * 0.5)})`;
      g.fillRect(0, 0, VIEW.width, VIEW.height);
    }
  }

  return { draw };
}

export { formatTime };
