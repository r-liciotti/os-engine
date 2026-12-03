import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { confrontaCartelle, esclusione, fotogrammiConfrontabili, piattaforma, soglia, sogliaScheda, trovaFfmpeg } from './ssim.mjs';

const RADICE = path.resolve(import.meta.dirname, '..');
const paper = path.join(RADICE, 'test', 'riferimenti', 'paper');
const ffmpeg = await trovaFfmpeg();
const salta = ffmpeg ? false : 'FFmpeg non trovato: esegui npm run strumenti';

test('confronto di una cartella con se stessa', { skip: salta }, async () => {
  const r = await confrontaCartelle(paper, paper);
  assert.equal(r.minimo, 1);
  assert.equal(r.medio, 1);
  assert.match(r.fotogrammaMinimo, /^f\d{5}\.png$/);
});

test('cartelle con nomi diversi: errore che elenca i mancanti', { skip: salta }, async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'os-engine-ssim-'));
  try {
    fs.copyFileSync(path.join(paper, 'f00000.png'), path.join(tmp, 'f00000.png'));
    await assert.rejects(confrontaCartelle(tmp, paper), /f00001\.png/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

// Tabella attesa per piattaforma-architettura (null = non ancora misurata: soglia() dà errore).
const ATTESE = {
  'darwin-x64': { shotcraft: 0.999, mosso: 0.996, elite: 0.995 },
  'darwin-arm64': { shotcraft: 0.99239, mosso: 0.98936, elite: null },
  'win32-x64': { shotcraft: 0.98928, mosso: 0.98939, elite: 0.98878 },
};

test('soglia: valori per piattaforma ed errori', { skip: !ATTESE[piattaforma()] && `nessuna soglia per ${piattaforma()}` }, () => {
  for (const [caso, valore] of Object.entries(ATTESE[piattaforma()])) {
    if (valore === null) assert.throws(() => soglia(caso), new RegExp(`"${caso}" non ancora misurata su ${piattaforma()}`));
    else {
      assert.equal(soglia(caso), valore);
      assert.ok(valore >= 0.97, `${caso}: ${valore} sotto il pavimento 0,97`);
    }
  }
  assert.throws(() => soglia('inesistente'), /Caso di soglia sconosciuto/);
});

test('soglia: piattaforma senza misure → errore', async () => {
  const { execFileSync } = await import('node:child_process');
  const codice =
    "Object.defineProperty(process, 'arch', { value: 'mips' });" +
    "const { soglia } = await import('./test/ssim.mjs'); try { soglia('shotcraft'); console.log('nessun errore'); } catch (e) { console.log(e.message); }";
  const out = execFileSync(process.execPath, ['--input-type=module', '-e', codice], { cwd: RADICE, encoding: 'utf8' });
  assert.match(out, /Soglie SSIM non misurate per la piattaforma \w+-mips/);
});

test('esclusioni: solo icone su Windows, da f121', () => {
  const tutti = [0, 120, 121, 169];
  if (piattaforma() === 'win32-x64') {
    assert.equal(esclusione('icone').daFotogramma, 121);
    assert.deepEqual(fotogrammiConfrontabili('icone', tutti), [0, 120]);
  } else {
    assert.equal(esclusione('icone'), null);
    assert.deepEqual(fotogrammiConfrontabili('icone', tutti), tutti);
  }
  for (const scena of ['paper', 'drone']) assert.deepEqual(fotogrammiConfrontabili(scena, tutti), tutti);
});

test('sogliaScheda: null finché non misurata o fuori da Windows', () => {
  assert.equal(sogliaScheda('shotcraft', 'win32-x64'), null);
  assert.equal(sogliaScheda('mosso', 'win32-x64'), null);
  assert.equal(sogliaScheda('shotcraft', 'darwin-x64'), null);
  assert.throws(() => sogliaScheda('sconosciuto', 'win32-x64'), /Caso di soglia sconosciuto/);
});
