// Hearth & Ledger — hand-in program (Node 22, standard library only).
//
// The site is plain static files in app/ next to this file: index.html plus
// its stylesheet and ES modules, nothing fetched from the network. This
// program copies app/ and screenshots/ into the output directory and writes
// /output/dossier.json with the vendored make.fun dossier library, exactly
// as the gate rebuilds it. vendor/makefun-frontend.ts is the kit's copy,
// unchanged.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { closeSync, cpSync, existsSync, lstatSync, mkdirSync, openSync, readdirSync, readSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-frontend.ts';
import type { DossierCaps } from './vendor/makefun-frontend.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps, so a local run refuses exactly what the gate would:
// at most 4 screenshots of 256 KiB, at most 993 entries / 16 MiB in app/,
// and the dossier text capped at 160 KiB.
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

function isDir(path: string): boolean {
  try {
    return lstatSync(path).isDirectory();
  } catch {
    return false;
  }
}

function copyTree(src: string, dest: string): void {
  mkdirSync(dest, { recursive: true });
  cpSync(src, dest, { recursive: true });
}

function main(): number {
  mkdirSync(outDir, { recursive: true });
  copyTree(join(repoRoot, 'app'), join(outDir, 'app'));
  if (existsSync(join(repoRoot, 'screenshots'))) {
    copyTree(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'));
  }

  try {
    writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, CAPS));
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: no dossier.json written — the dossier library refuses this entry:\n${listRefusals(outDir)}\n(library's own words: ${err.message})`);
      return 1;
    }
    throw err;
  }
  return 0;
}

/**
 * Every refusal the dossier library would make of `dir`, one line each.
 * buildDossier stops at its first, so this walk reports them all at once.
 * It reads only directory listings and each screenshot's first 8 bytes.
 */
function listRefusals(dir: string): string {
  const found: string[] = [];
  const num = (v: number): string => v.toLocaleString('en-US');

  const appDir = join(dir, 'app');
  if (!isDir(appDir)) {
    found.push('dossier: app/ is missing or not a directory');
  } else {
    let entries = 0;
    let bytes = 0;
    let indexBytes: number | undefined;
    const stack = [''];
    while (stack.length > 0) {
      const rel = stack.pop()!;
      const here = rel === '' ? appDir : join(appDir, rel);
      let listing;
      try {
        listing = readdirSync(here, { withFileTypes: true });
      } catch {
        found.push(`dossier: app/${rel ? `${rel}/` : ''} cannot be read`);
        continue;
      }
      for (const e of listing) {
        const path = rel === '' ? e.name : `${rel}/${e.name}`;
        if (Buffer.byteLength(path) > 1000) found.push(`dossier cap: app/${path} is a path over 1,000 bytes`);
        entries++;
        const st = lstatSync(join(appDir, path));
        if (st.isDirectory()) stack.push(path);
        else if (st.isFile()) {
          bytes += st.size;
          if (path === 'index.html') indexBytes = st.size;
        } else {
          found.push(`dossier: app/${path} is a symbolic link or special file`);
        }
      }
    }
    if (entries > 993) found.push(`dossier cap: app/ has ${num(entries)} files and directories (max 993)`);
    if (bytes > 16777216) found.push(`dossier cap: app/'s files come to ${num(bytes)} bytes (max 16 MiB)`);
    if (indexBytes === undefined) found.push('dossier: app/index.html is missing');
    else if (indexBytes > 1048576) found.push(`dossier cap: app/index.html is ${num(indexBytes)} bytes (max 1 MiB)`);
  }

  const shotsDir = join(dir, 'screenshots');
  if (!isDir(shotsDir)) {
    found.push('dossier: screenshots/ is missing or not a directory');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image');
    if (shots.length > 4) found.push(`dossier cap: screenshots/ has ${shots.length} files (max 4)`);
    const pngHead = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        found.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      }
      const size = lstatSync(join(shotsDir, name)).size;
      if (size > 262144) found.push(`dossier cap: screenshots/${name} is ${num(size)} bytes (max 256 KiB)`);
      const head = Buffer.alloc(8);
      const fd = openSync(join(shotsDir, name), 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      const isPng = head.equals(pngHead);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
    }
  }

  return found.length === 0 ? '  (no refusal found by the walk)' : found.map((f) => `  ${f}`).join('\n');
}

process.exitCode = main();
