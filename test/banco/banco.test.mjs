import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { leggiDescrittore, misuraQualita, statoMacchina } from '../../banco/banco.mjs';
import { tabella } from '../../banco/uscita.mjs';

const RADICE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

test('leggiDescrittore', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'banco-corso-'));
  try {
    fs.writeFileSync(path.join(dir, 'scene.tsx'), '');
    const file = path.join(dir, 'corso.json');
    const scrivi = (o) => fs.writeFileSync(file, JSON.stringify(o));
    scrivi({ nome: 'elite-20s', ingresso: 'scene.tsx', composizione: 'Video', publicDir: 'pub', fotogrammi: [10, 12] });
    const d = leggiDescrittore(file);
    assert.equal(d.ingresso, path.join(dir, 'scene.tsx'));
    assert.equal(d.publicDir, path.join(dir, 'pub'));
    assert.deepEqual(d.fotogrammi, [10, 12]);
    scrivi({ nome: 'x', ingresso: 'scene.tsx', publicDir: 'pub', fotogrammi: [1, 2] });
    assert.throws(() => leggiDescrittore(file), /--corso: .*composizione/);
    scrivi({ nome: 'x', ingresso: 'scene.tsx', composizione: 'V', publicDir: 'pub', fotogrammi: [10, 5] });
    assert.throws(() => leggiDescrittore(file), /--corso: .*fotogrammi/);
    scrivi({ nome: 'x', ingresso: 'manca.tsx', composizione: 'V', publicDir: 'pub', fotogrammi: [1, 2] });
    assert.throws(() => leggiDescrittore(file), /--corso: .*manca\.tsx/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('statoMacchina', () => {
  const s = statoMacchina();
  assert.equal(typeof s.cpu, 'string');
  assert.ok(s.core > 0);
  assert.ok(Array.isArray(s.carico) || s.carico === 'non disponibile');
});

const giro = (secondi, errore = null) => ({ secondi, misure: null, fotogrammi: null, errore });
const finto = (altro = {}) => ({
  data: '2026-12-01T12:00:00.000Z',
  macchina: { inizio: { sistema: 'darwin-x64', cpu: 'Intel i9', core: 16 }, fine: null },
  giri: 3,
  prima: { ref: 'v0.1.3', breve: '96135bfd9a2f' },
  dopo: { commit: 'abc', modificati: 2 },
  avvisi: [],
  interrotto: false,
  scene: [
    { nome: 'paper', giri: [{ prima: giro(10), dopo: giro(8) }, { prima: giro(10), dopo: giro(8.5) }, { prima: giro(10), dopo: giro(9) }],
      rapporti: [0.8, 0.85, 0.9], verdetto: 'più veloce', errore: null, fedelta: null, peso: null, screenshot: null },
    { nome: 'icone', giri: [{ prima: giro(5, 'codice 1: Errore: rotto'), dopo: giro(5) }], rapporti: null, verdetto: null,
      errore: 'prima: codice 1: Errore: rotto', fedelta: null, peso: null, screenshot: null },
  ],
  ...altro,
});

test('tabella: scena in errore senza verdetto', () => {
  const t = tabella(finto());
  assert.match(t, /paper.*più veloce/);
  assert.match(t, /icone.*errore/);
  assert.doesNotMatch(t, /icone.*(più veloce|più lento|non distinguibile)/);
});

test('tabella: interrotto senza verdetti', () => {
  const t = tabella(finto({ interrotto: true }));
  assert.match(t, /interrotto/i);
  assert.doesNotMatch(t, /più veloce|più lento|non distinguibile/);
});

test('intestazione: file modificati', () => {
  assert.match(tabella(finto()), /2 file modificati/);
  assert.match(tabella(finto()), /v0\.1\.3/);
});

test('banco reale, un giro su paper contro HEAD', { skip: !process.env.OS_ENGINE_PESANTI && 'test pesante' }, () => {
  const risultati = path.join(RADICE, 'banco', 'risultati');
  const prima = new Set(fs.existsSync(risultati) ? fs.readdirSync(risultati) : []);
  const out = execFileSync(process.execPath, [path.join(RADICE, 'banco', 'banco.mjs'), '--contro', 'HEAD', '--giri', '1', '--solo', 'paper'], {
    cwd: RADICE,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  });
  assert.match(out, /paper.*(più veloce|più lento|non distinguibile)/);
  const nuovi = fs.readdirSync(risultati).filter((f) => !prima.has(f));
  assert.equal(nuovi.length, 1);
  const j = JSON.parse(fs.readFileSync(path.join(risultati, nuovi[0]), 'utf8'));
  assert.equal(j.scene[0].giri.length, 1);
  fs.rmSync(path.join(risultati, nuovi[0]));
});

test('misuraQualita: un errore nella fedeltà non fa cadere il banco', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'banco-qualita-'));
  try {
    const manca = { prima: path.join(dir, 'manca-prima.mp4'), dopo: path.join(dir, 'manca-dopo.mp4') };
    const q = await misuraQualita({ nome: 'paper', frame: null }, manca);
    assert.equal(q.fedelta.errore !== undefined, true);
    assert.equal(q.peso, null);
    assert.match(q.avvisi[0], /paper: fedeltà e peso non misurati/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('tabella: fedeltà non misurata e verdetto sospeso per rumore', () => {
  const f = finto();
  f.scene[0] = { ...f.scene[0], verdetto: 'non distinguibile', rumorosa: true, fedelta: { errore: 'ffmpeg: file mancante' } };
  const t = tabella(f);
  assert.match(t, /paper.*non distinguibile \(rumore\)/);
  assert.match(t, /fedeltà.*paper non misurata/);
});
