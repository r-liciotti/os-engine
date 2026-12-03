// Grafica nel render (piani/2026-12-02-scheda-grafica-design.md §5.1, §5.4, §5.5): risultato, registro, errori.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { percorsoChrome } from '../render/chrome.mjs';
import { percorsoFfmpeg, percorsoFfprobe } from '../render/ffmpeg.mjs';
import { FILE_REGISTRO } from '../render/registro.mjs';
import { renderFotogrammi, renderVideo } from '../render/render.mjs';

const SCENE = path.resolve('test/scene/Render.tsx');
const RIGA_DI_COMANDO = path.resolve('render/render.mjs');
const temporanea = (nome) => fs.mkdtempSync(path.join(os.tmpdir(), `os-engine-${nome}-`));
const cancella = (dir) => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
const GRADINO_ATTESO = process.platform === 'win32' ? 'processore' : 'predefinita';
// Nome WebGL: una stringa, oppure null dove Chrome non ha WebGL (runner macOS della CI).
const nomeValido = (n) => n === null || (typeof n === 'string' && n.length > 0);

test('render sotto test: grafica col processore nel risultato', async () => {
  const dir = temporanea('grafica-video');
  try {
    const r = await renderVideo({ ingresso: SCENE, composizione: 'SenzaAudio', uscita: path.join(dir, 'v.mp4'), publicDir: dir });
    assert.equal(r.grafica.gradino, GRADINO_ATTESO);
    assert.equal(r.grafica.cambiata, false);
    assert.ok(nomeValido(r.grafica.nome), String(r.grafica.nome));
    assert.ok(['scheda', 'processore', 'misto'].includes(r.grafica.tipo));
    const png = await renderFotogrammi({ ingresso: SCENE, composizione: 'SenzaAudio', fotogrammi: [0, 1], cartella: path.join(dir, 'png'), publicDir: dir });
    assert.deepEqual(png, [path.join(dir, 'png', 'f00000.png'), path.join(dir, 'png', 'f00001.png')]);
    assert.equal(png.grafica.gradino, GRADINO_ATTESO);
  } finally {
    cancella(dir);
  }
});

test('render: opzione grafica sbagliata, errore chiaro', async () => {
  const dir = temporanea('grafica-errore');
  try {
    await assert.rejects(
      renderVideo({ ingresso: SCENE, composizione: 'SenzaAudio', uscita: path.join(dir, 'v.mp4'), publicDir: dir, grafica: 'nessuna' }),
      /accetta solo "auto" o "processore"/,
    );
  } finally {
    cancella(dir);
  }
});

// Riga di comando fuori da node --test, con la cartella degli strumenti (e quindi del registro) in `strumenti`.
function rigaDiComando(strumenti, dir, composizione) {
  const env = { ...process.env, OS_ENGINE_STRUMENTI: strumenti, OS_ENGINE_CHROME: percorsoChrome(), OS_ENGINE_FFMPEG: percorsoFfmpeg(), OS_ENGINE_FFPROBE: percorsoFfprobe() };
  delete env.NODE_TEST_CONTEXT;
  delete env.OS_ENGINE_GRAFICA;
  return spawnSync(process.execPath, [RIGA_DI_COMANDO, SCENE, composizione, path.join(dir, 'v.mp4'), '--public-dir', dir], { encoding: 'utf8', env });
}
const righe = (strumenti) => fs.readFileSync(path.join(strumenti, FILE_REGISTRO), 'utf8').split('\n').filter(Boolean).map((r) => JSON.parse(r));

test('riga di comando: riepilogo con la grafica e una riga nel registro, senza percorsi', () => {
  const strumenti = temporanea('grafica-strumenti');
  const dir = temporanea('grafica cartella à');
  try {
    const r = rigaDiComando(strumenti, dir, 'SenzaAudio');
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stderr, /\n {2}grafica: .+ \((scheda|processore|misto), gradino \w+\)\n/);
    const [riga, ...altre] = righe(strumenti);
    assert.equal(altre.length, 0);
    assert.equal(riga.tipo, 'video');
    assert.equal(riga.esito, 'riuscito');
    assert.equal(typeof riga.motore, 'string');
    for (const k of ['cpu', 'coreLogici', 'ramGB', 'sistema', 'sistemaVersione', 'arch', 'chrome']) assert.ok(k in riga, k);
    assert.ok(Array.isArray(riga.schedeViste));
    assert.ok(Array.isArray(riga.tentativi) && riga.tentativi.length >= 1);
    assert.ok(nomeValido(riga.grafica.nome), String(riga.grafica.nome));
    assert.equal(typeof riga.parallelo.processi, 'number');
    assert.equal(riga.fotogrammi, 60);
    assert.equal(typeof riga.secondi, 'number');
    assert.equal(typeof riga.fasi, 'object');
    const testo = JSON.stringify(riga);
    assert.ok(!testo.includes(dir) && !testo.includes('grafica cartella') && !testo.includes('SenzaAudio'), testo);
  } finally {
    cancella(strumenti);
    cancella(dir);
  }
});

test('riga di comando: render fallito scritto nel registro con l\'errore ripulito', () => {
  const strumenti = temporanea('grafica-strumenti');
  const dir = temporanea('grafica cartella à');
  try {
    const r = rigaDiComando(strumenti, dir, 'NonEsiste');
    assert.notEqual(r.status, 0);
    const [riga] = righe(strumenti);
    assert.equal(riga.esito, 'fallito');
    assert.equal(typeof riga.errore, 'string');
    assert.ok(riga.errore.length > 0);
    const testo = JSON.stringify(riga);
    assert.ok(!testo.includes(dir) && !testo.includes('grafica cartella') && !testo.includes(os.homedir()), testo);
  } finally {
    cancella(strumenti);
    cancella(dir);
  }
});

test('sotto test il registro dell\'utente non si tocca', async () => {
  const strumenti = temporanea('grafica-strumenti');
  const dir = temporanea('grafica-sotto-test');
  const prima = process.env.OS_ENGINE_STRUMENTI;
  process.env.OS_ENGINE_STRUMENTI = strumenti;
  try {
    await renderVideo({ ingresso: SCENE, composizione: 'SenzaAudio', uscita: path.join(dir, 'v.mp4'), publicDir: dir, processi: 1, schede: 1 }).catch(() => {});
    assert.equal(fs.existsSync(path.join(strumenti, FILE_REGISTRO)), false);
  } finally {
    if (prima === undefined) delete process.env.OS_ENGINE_STRUMENTI;
    else process.env.OS_ENGINE_STRUMENTI = prima;
    cancella(strumenti);
    cancella(dir);
  }
});
