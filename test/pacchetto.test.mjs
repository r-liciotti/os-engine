// Pacchetto leggero (npm pack, allegato ai rilasci v* come os-engine-<versione>.tgz): contiene tutto ciò che serve a
// render e strumenti, e niente riferimenti dei test né file di sviluppo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const RADICE = path.resolve(import.meta.dirname, '..');
const MAX_MB = 15;

function contenuto() {
  // shell su Windows: npm è npm.cmd
  const r = spawnSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], { cwd: RADICE, encoding: 'utf8', shell: process.platform === 'win32' });
  assert.equal(r.status, 0, r.stderr);
  const [p] = JSON.parse(r.stdout);
  return { ...p, percorsi: new Set(p.files.map((f) => f.path)) };
}

test('pacchetto: file degli strumenti e del render, niente test né sviluppo, peso contenuto', () => {
  const p = contenuto();
  const pkg = JSON.parse(fs.readFileSync(path.join(RADICE, 'package.json'), 'utf8'));
  for (const f of [
    'package.json', 'LEGGIMI.md', 'LICENZE-TERZE-PARTI.md', 'test/ssim.mjs', 'catalogo/suoni.json',
    'render/versioni-strumenti.json', 'render/scarica-strumenti.mjs', 'render/ffmpeg-mac.mjs', 'render/costruisci-ffmpeg-mac.mjs',
    ...Object.values(pkg.bin), ...Object.values(pkg.exports).map((e) => e.replace(/^\.\//, '')),
  ]) assert.ok(p.percorsi.has(f), `manca nel pacchetto: ${f}`);
  // ogni file di render/ e tempo/ del repository (tranne i .d.ts) è nel pacchetto
  for (const dir of ['render', 'tempo']) {
    for (const f of fs.readdirSync(path.join(RADICE, dir), { recursive: true })) {
      const rel = `${dir}/${f.split(path.sep).join('/')}`;
      if (fs.statSync(path.join(RADICE, rel)).isFile()) assert.ok(p.percorsi.has(rel), `manca nel pacchetto: ${rel}`);
    }
  }
  const estranei = [...p.percorsi].filter((f) => /^(test\/(?!ssim\.mjs$)|sviluppo\/|banco\/|piani\/|\.github\/|dist\/)/.test(f));
  assert.deepEqual(estranei, []);
  assert.ok(p.size < MAX_MB * 1024 ** 2, `pacchetto di ${(p.size / 1024 ** 2).toFixed(1)} MB (massimo ${MAX_MB})`);
});

test('pacchetto: le importazioni relative dei file del motore puntano a file del pacchetto', () => {
  const p = contenuto();
  const mancanti = [];
  for (const f of p.percorsi) {
    if (!/\.(mjs|tsx?|js)$/.test(f)) continue;
    const testo = fs.readFileSync(path.join(RADICE, f), 'utf8');
    for (const [, spec] of testo.matchAll(/(?:from|import\()\s*['"](\.{1,2}\/[^'"]+)['"]/g)) {
      const dest = path.posix.normalize(path.posix.join(path.posix.dirname(f), spec));
      // come esbuild: anche senza estensione (le demo TypeScript del catalogo) o verso una cartella con index
      const candidati = ['', '.tsx', '.ts', '.mjs', '.js', '.json', '/index.tsx', '/index.ts'].map((e) => dest + e);
      if (!candidati.some((c) => p.percorsi.has(c))) mancanti.push(`${f} → ${spec}`);
    }
  }
  assert.deepEqual(mancanti, []);
});
