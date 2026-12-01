import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { eseguiRender, fermaRender, pidInCorso, testoAiuto } from '../../banco/esegui.mjs';

const RADICE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SCENE = path.join(RADICE, 'test', 'scene', 'Render.tsx');
const UNO = ['--schede', '1', '--processi', '1'];
const base = (nome) => fs.mkdtempSync(path.join(os.tmpdir(), `banco à ${nome}-`));
const cancella = (dir) => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });

function vivo(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

test('testoAiuto: il testo d\'uso del render', () => {
  assert.match(testoAiuto(RADICE), /Uso: os-engine-render.*--frame/s);
});

test('render PNG: tempo, nessuna misura, nessun errore, percorso con spazi e accenti', async () => {
  const dir = base('png');
  try {
    const pub = path.join(dir, 'pub è');
    fs.mkdirSync(pub);
    const r = await eseguiRender({ motore: RADICE, ingresso: SCENE, composizione: 'SenzaAudio', uscita: path.join(dir, 'uscita ò'), frame: [0, 1], argomenti: UNO, publicDir: pub, env: {} });
    assert.equal(r.errore, null);
    assert.ok(r.secondi > 0);
    assert.equal(r.misure, null);
    assert.equal(r.fotogrammi, null);
    assert.ok(fs.existsSync(path.join(dir, 'uscita ò', 'f00001.png')));
  } finally {
    cancella(dir);
  }
});

test('render video: misure dalla riga fine', async () => {
  const dir = base('video');
  try {
    const pub = path.join(dir, 'pub');
    fs.mkdirSync(pub);
    const uscita = path.join(dir, 'video.mp4');
    const r = await eseguiRender({ motore: RADICE, ingresso: SCENE, composizione: 'SenzaAudio', uscita, frame: null, argomenti: UNO, publicDir: pub, env: {} });
    assert.equal(r.errore, null);
    assert.equal(typeof r.misure.fasi.fotogrammi, 'number');
    assert.equal(r.fotogrammi, 60); // SenzaAudio: 60 fotogrammi
    assert.ok(fs.statSync(uscita).size > 0);
  } finally {
    cancella(dir);
  }
});

test('scena che fallisce: errore nel risultato, nessuna eccezione', async () => {
  const dir = base('errore');
  try {
    const r = await eseguiRender({ motore: RADICE, ingresso: SCENE, composizione: 'Errore', uscita: path.join(dir, 'f'), frame: [2], argomenti: UNO, publicDir: dir, env: {} });
    assert.match(r.errore ?? '', /scena rotta al fotogramma 2/);
  } finally {
    cancella(dir);
  }
});

test('fermaRender: nessun Chrome della prova rimasto', { skip: !process.env.OS_ENGINE_PESANTI && 'test pesante' }, async () => {
  const dir = base('ferma');
  try {
    const promessa = eseguiRender({ motore: RADICE, ingresso: SCENE, composizione: 'ScreenshotLento', uscita: path.join(dir, 'f'), frame: [0, 1, 2], argomenti: UNO, publicDir: dir, env: {} });
    await new Promise((r) => setTimeout(r, 4000));
    const pid = pidInCorso();
    assert.ok(pid, 'render in corso atteso');
    await fermaRender();
    const r = await promessa;
    assert.ok(r.errore, 'un render fermato è un errore');
    assert.equal(pidInCorso(), null);
    const profili = path.join(os.tmpdir(), 'os-engine', 'profili');
    const rimasti = (fs.existsSync(profili) ? fs.readdirSync(profili) : []).filter((n) => n.startsWith(`${pid}-`)).filter((n) => {
      try {
        return vivo(Number(fs.readFileSync(path.join(profili, n, 'chrome.pid'), 'utf8')));
      } catch {
        return false;
      }
    });
    assert.deepEqual(rimasti, []);
  } finally {
    cancella(dir);
  }
});
