import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { compila } from '../render/compila.mjs';
import { ffmpeg } from '../render/ffmpeg.mjs';

const RADICE = path.resolve(import.meta.dirname, '..');
const PROVA = path.join(RADICE, 'test', 'scene', 'Prova.tsx');
const tmp = (nome) => fs.mkdtempSync(path.join(os.tmpdir(), `os-engine-${nome}-`));

// Toglie il collegamento public/ prima di cancellare la cartella, così non si tocca mai la cartella collegata.
function pulisci(...cartelle) {
  for (const c of cartelle) {
    try {
      fs.unlinkSync(path.join(c, 'public'));
    } catch {}
    fs.rmSync(c, { recursive: true, force: true });
  }
}

// Mappa window.__VIDEO_FRAMES scritta in index.html.
function mappaVideo(html) {
  const m = /window\.__VIDEO_FRAMES=(\{.*?\})<\/script>/.exec(fs.readFileSync(html, 'utf8'));
  assert.ok(m, 'window.__VIDEO_FRAMES non trovato in index.html');
  return JSON.parse(m[1]);
}

test('chiavi dei video con barre normali', async () => {
  const pub = tmp('public');
  const cartella = tmp('pagina');
  try {
    fs.mkdirSync(path.join(pub, 'sotto'));
    // 6 fotogrammi a 30 fps (0,2 s), encoder nativo di FFmpeg (mpeg4): c'è nella build LGPL di Mac e di Windows.
    ffmpeg(['-f', 'lavfi', '-i', 'color=c=red:s=64x64:r=30:d=0.2', '-c:v', 'mpeg4', path.join(pub, 'sotto', 'clip.mp4')]);
    const { html } = await compila({ ingresso: PROVA, publicDir: pub, cartella });
    const mappa = mappaVideo(html);
    assert.deepEqual(Object.keys(mappa), ['public/sotto/clip.mp4']);
    assert.equal(mappa['public/sotto/clip.mp4'], 6);
    assert.ok(fs.existsSync(path.join(pub, 'sotto', 'clip.mp4.frames', '00001.jpg')));
    assert.ok(fs.existsSync(path.join(cartella, 'public', 'sotto', 'clip.mp4.frames', '00006.jpg')));
  } finally {
    pulisci(cartella, pub);
  }
});

test('collegamento senza amministratore', async () => {
  const pub = tmp('public');
  const base = tmp('pagina');
  const cartella = path.join(base, 'uscita'); // cartella di uscita ancora da creare
  try {
    fs.writeFileSync(path.join(pub, 'prova.txt'), 'contenuto di prova');
    const { html } = await compila({ ingresso: PROVA, publicDir: pub, cartella });
    assert.equal(html, path.join(cartella, 'index.html'));
    assert.equal(fs.readFileSync(path.join(cartella, 'public', 'prova.txt'), 'utf8'), 'contenuto di prova');
    // seconda compilazione nella stessa cartella: il collegamento si rifà senza errori
    await compila({ ingresso: PROVA, publicDir: pub, cartella });
    assert.equal(fs.readFileSync(path.join(cartella, 'public', 'prova.txt'), 'utf8'), 'contenuto di prova');
    assert.ok(fs.existsSync(path.join(cartella, 'bundle.js')));
    assert.ok(fs.existsSync(path.join(cartella, 'bundle.css')), 'CSS dei font non scritto');
    assert.match(fs.readFileSync(html, 'utf8'), /<link rel="stylesheet" href="bundle\.css">/);
  } finally {
    pulisci(cartella, pub, base);
  }
});

test('collegamento impossibile: errore', async () => {
  const pub = tmp('public');
  const cartella = tmp('pagina');
  try {
    // al posto del collegamento c'è una cartella vera con dentro un file: compila non la tocca e si ferma
    fs.mkdirSync(path.join(cartella, 'public'));
    fs.writeFileSync(path.join(cartella, 'public', 'mio.txt'), 'non cancellare');
    await assert.rejects(compila({ ingresso: PROVA, publicDir: pub, cartella }), /public/);
    assert.equal(fs.readFileSync(path.join(cartella, 'public', 'mio.txt'), 'utf8'), 'non cancellare');
  } finally {
    fs.rmSync(cartella, { recursive: true, force: true });
    fs.rmSync(pub, { recursive: true, force: true });
  }
});

test('public mancante: errore', async () => {
  const cartella = tmp('pagina');
  try {
    await assert.rejects(compila({ ingresso: PROVA, publicDir: path.join(cartella, 'non-esiste'), cartella }), /non-esiste/);
  } finally {
    fs.rmSync(cartella, { recursive: true, force: true });
  }
});
