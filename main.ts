// Skyfall Isles — the hand-in program.
//
// It copies this repository's game/ and screenshots/ folder into the output folder the
// grader gives us (/output, or $MAKEFUN_OUTPUT_DIR locally), then asks make.fun's vendored
// dossier library to describe them in dossier.json. Standard library only, no network.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Before writing the dossier it checks the entry against the gate's caps, so a local run
// tells us about an oversized screenshot or a stray file before a submission does.

import {
  copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync,
  statSync, writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import {
  buildDossier, DossierError, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES,
  GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps,
} from './vendor/makefun-game.ts';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const OUTPUT = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: GAME_PATH_MAX_BYTES,
};

function fail(message: string): never {
  console.error(`skyfall-isles: ${message}`);
  process.exit(1);
}

/** Refuse what the scorer would refuse before buildDossier has to guess. */
function inspectEntry(): { shots: string[]; gameFiles: number; gameBytes: number } {
  const gameDir = join(ROOT, 'game');
  const shotsDir = join(ROOT, 'screenshots');
  if (!existsSync(join(gameDir, 'index.html'))) fail('game/index.html is missing');
  const indexBytes = statSync(join(gameDir, 'index.html')).size;
  if (indexBytes > INDEX_HTML_MAX_BYTES) fail(`game/index.html is ${indexBytes} bytes (max ${INDEX_HTML_MAX_BYTES})`);

  let gameFiles = 0;
  let gameBytes = 0;
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) {
        gameFiles += 1;
        walk(path);
      } else if (entry.isFile()) {
        gameFiles += 1;
        gameBytes += statSync(path).size;
      } else {
        fail(`game/ holds a link or special file: ${path.slice(gameDir.length + 1)}`);
      }
    }
  };
  walk(gameDir);
  if (gameFiles > CAPS.game_max_files!) fail(`game/ holds ${gameFiles} entries (max ${CAPS.game_max_files})`);
  if (gameBytes > CAPS.game_max_bytes!) fail(`game/ holds ${gameBytes} bytes (max ${CAPS.game_max_bytes})`);

  if (!existsSync(shotsDir)) fail('screenshots/ is missing');
  const shots = readdirSync(shotsDir)
    .filter((name) => !name.startsWith('.') && statSync(join(shotsDir, name)).isFile())
    .sort();
  if (shots.length < 3 || shots.length > DOSSIER_MAX_IMAGES) {
    fail(`screenshots/ holds ${shots.length} images (the gate wants 3 or 4)`);
  }
  for (const name of shots) {
    const size = statSync(join(shotsDir, name)).size;
    if (size > CAPS.screenshots!.max_bytes) fail(`screenshots/${name} is ${size} bytes (max ${CAPS.screenshots!.max_bytes})`);
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) fail(`screenshots/${name} has a name the gate refuses`);
  }
  return { shots, gameFiles, gameBytes };
}

function main(): void {
  const { shots, gameFiles, gameBytes } = inspectEntry();
  mkdirSync(OUTPUT, { recursive: true });

  // Copy fresh: a stale file from an earlier run must not sneak into this dossier.
  const staging = mkdtempSync(join(tmpdir(), 'skyfall-handin-'));
  const stagedGame = join(staging, 'game');
  const stagedShots = join(staging, 'screenshots');
  cpSync(join(ROOT, 'game'), stagedGame, { recursive: true });
  mkdirSync(stagedShots, { recursive: true });
  for (const name of shots) copyFileSync(join(ROOT, 'screenshots', name), join(stagedShots, name));

  const outGame = join(OUTPUT, 'game');
  const outShots = join(OUTPUT, 'screenshots');
  rmSync(outGame, { recursive: true, force: true });
  rmSync(outShots, { recursive: true, force: true });
  cpSync(stagedGame, outGame, { recursive: true });
  cpSync(stagedShots, outShots, { recursive: true });
  rmSync(staging, { recursive: true, force: true });

  try {
    const dossier = buildDossier(OUTPUT, CAPS);
    if (Buffer.byteLength(dossier, 'utf8') > DOSSIER_MAX_BYTES) fail('dossier.json is over its 1.5 MiB cap');
    writeFileSync(join(OUTPUT, 'dossier.json'), dossier);
    console.log(`skyfall-isles: wrote ${OUTPUT}/dossier.json (${Buffer.byteLength(dossier, 'utf8').toLocaleString('en-US')} bytes)`);
    console.log(`skyfall-isles: game/ ${gameFiles} files, ${gameBytes.toLocaleString('en-US')} bytes; screenshots: ${shots.join(', ')}`);
  } catch (error) {
    if (error instanceof DossierError) {
      console.error(`skyfall-isles: buildDossier refused the entry: ${error.message}`);
      process.exitCode = 1;
      return;
    }
    throw error;
  }
}

main();
