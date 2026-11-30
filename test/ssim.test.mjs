import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { confrontaCartelle, soglia, trovaFfmpeg } from './ssim.mjs';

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

test('soglia: valori per caso e errore su caso sconosciuto', () => {
  assert.equal(soglia('shotcraft'), 0.999);
  assert.equal(soglia('mosso'), 0.996);
  assert.equal(soglia('elite'), 0.995);
  assert.throws(() => soglia('inesistente'));
});
