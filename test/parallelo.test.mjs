// Schede e processi del render: valori del chiamante, configurazione del PC, stima (piani/2026-12-02-processi-chrome-design.md §5.1, §5.3).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { percorsoChrome } from '../render/chrome.mjs';
import { percorsoFfmpeg, percorsoFfprobe } from '../render/ffmpeg.mjs';
import { configurazioneValida, FILE_CONFIGURAZIONE, improntaPc, leggiConfigurazione, scegliParallelo, scriviConfigurazione, stima, VERSIONE_PROVA } from '../render/parallelo.mjs';
import { renderVideo } from '../render/render.mjs';

const SCENE = path.resolve('test/scene/Render.tsx');
const RIGA_DI_COMANDO = path.resolve('render/render.mjs');
const temporanea = (nome) => fs.mkdtempSync(path.join(os.tmpdir(), `os-engine-${nome}-`));
const cancella = (dir) => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });

const IMPRONTA = { cpu: 'CPU di prova', coreLogici: 16, ramGB: 32, sistema: 'darwin', sistemaVersione: '24.6.0', arch: 'x64', chrome: '149.0.7790.0' };
const configurazione = (scelta, altro = {}) => ({
  versioneProva: VERSIONE_PROVA, impronta: IMPRONTA, esito: 'riuscita', completa: true, scelta, misure: [], data: '2026-12-02T10:00:00.000Z', ...altro,
});
const conPc = (conf, altro = {}) => ({ configurazione: conf, impronta: IMPRONTA, coreLogici: 16, sottoTest: false, ...altro });

test('stima', () => {
  assert.deepEqual(stima(2), { processi: 1, schede: 4 });
  assert.deepEqual(stima(4), { processi: 1, schede: 4 });
  assert.deepEqual(stima(8), { processi: 2, schede: 4 });
  assert.deepEqual(stima(16), { processi: 4, schede: 8 });
  assert.deepEqual(stima(64), { processi: 4, schede: 8 });
});

test('scegliParallelo: valori del chiamante', () => {
  const valida = configurazione({ processi: 3, schede: 6 });
  for (const opzioni of [conPc(valida), {}]) {
    assert.deepEqual(scegliParallelo({ schede: 2 }, opzioni), { processi: 1, schede: 2, origine: 'chiamante' });
    assert.deepEqual(scegliParallelo({ processi: 3 }, opzioni), { processi: 3, schede: 4, origine: 'chiamante' });
    assert.deepEqual(scegliParallelo({ processi: 6, schede: 4 }, opzioni), { processi: 4, schede: 4, origine: 'chiamante' });
  }
});

test('scegliParallelo: configurazione', () => {
  const scelta = { processi: 3, schede: 6 };
  const daStima = { ...stima(16), origine: 'stima' };
  assert.deepEqual(scegliParallelo({}, conPc(configurazione(scelta))), { ...scelta, origine: 'prova' });
  assert.deepEqual(scegliParallelo({}, conPc(configurazione(scelta, { completa: false }))), { ...scelta, origine: 'prova' });
  assert.deepEqual(scegliParallelo({}, conPc(configurazione(scelta, { impronta: { ...IMPRONTA, cpu: 'altra CPU' } }))), daStima);
  assert.deepEqual(scegliParallelo({}, conPc(configurazione(scelta, { versioneProva: 0 }))), daStima);
  assert.deepEqual(scegliParallelo({}, conPc(configurazione(undefined, { esito: 'fallita', errore: 'Chrome non parte' }))), daStima);
  assert.deepEqual(scegliParallelo({}, conPc(null)), daStima);
});

test('scegliParallelo: pochi fotogrammi', () => {
  const conf = conPc(configurazione({ processi: 4, schede: 8 }));
  assert.deepEqual(scegliParallelo({ fotogrammi: 3 }, conf), { processi: 3, schede: 3, origine: 'prova' });
  assert.deepEqual(scegliParallelo({ fotogrammi: 1 }, conf), { processi: 1, schede: 1, origine: 'prova' });
  assert.deepEqual(scegliParallelo({ fotogrammi: 2 }, conPc(null)), { processi: 2, schede: 2, origine: 'stima' });
});

test('scegliParallelo: sotto node --test', () => {
  assert.deepEqual(scegliParallelo({}), { processi: 1, schede: 4, origine: 'predefinito' });
  assert.deepEqual(scegliParallelo({ fotogrammi: 2 }), { processi: 1, schede: 4, origine: 'predefinito' });
});

test('leggiConfigurazione: file assenti o rovinati', () => {
  const dir = temporanea('configurazione');
  try {
    assert.equal(leggiConfigurazione(dir), null);
    const file = path.join(dir, FILE_CONFIGURAZIONE);
    for (const testo of ['{rotto', '[]', '"testo"', JSON.stringify(configurazione({ processi: 0, schede: 4 })), JSON.stringify(configurazione({ processi: 2 }))]) {
      fs.writeFileSync(file, testo);
      assert.equal(leggiConfigurazione(dir), null, testo);
    }
    const buona = configurazione({ processi: 2, schede: 4 });
    fs.writeFileSync(file, JSON.stringify(buona));
    assert.deepEqual(leggiConfigurazione(dir), buona);
    const { scelta: _, ...fallita } = configurazione(undefined, { esito: 'fallita', errore: 'x' });
    fs.writeFileSync(file, JSON.stringify(fallita));
    assert.deepEqual(leggiConfigurazione(dir), fallita);
  } finally {
    cancella(dir);
  }
});

test('scriviConfigurazione: atomica, nessun file temporaneo', () => {
  const dir = temporanea('configurazione');
  try {
    const conf = configurazione({ processi: 2, schede: 4 });
    const cartella = path.join(dir, 'strumenti');
    scriviConfigurazione(conf, cartella);
    assert.deepEqual(leggiConfigurazione(cartella), conf);
    scriviConfigurazione({ ...conf, completa: false }, cartella);
    assert.equal(leggiConfigurazione(cartella).completa, false);
    assert.deepEqual(fs.readdirSync(cartella), [FILE_CONFIGURAZIONE]);
  } finally {
    cancella(dir);
  }
});

test('improntaPc', () => {
  const i = improntaPc();
  assert.equal(i.coreLogici, os.cpus().length);
  assert.equal(i.sistema, process.platform);
  assert.equal(i.arch, process.arch);
  assert.equal(i.sistemaVersione, os.release());
  assert.equal(i.ramGB, Math.round(os.totalmem() / 2 ** 30));
  assert.equal(typeof i.cpu, 'string');
  assert.equal(typeof i.chrome, 'string');
});

// Riga di comando fuori da node --test (senza NODE_TEST_CONTEXT) con la cartella degli strumenti in `strumenti`.
function rigaDiComando(strumenti, altri) {
  const dir = temporanea('parallelo-cli');
  try {
    const env = { ...process.env, OS_ENGINE_STRUMENTI: strumenti, OS_ENGINE_CHROME: percorsoChrome(), OS_ENGINE_FFMPEG: percorsoFfmpeg(), OS_ENGINE_FFPROBE: percorsoFfprobe() };
    delete env.NODE_TEST_CONTEXT;
    return spawnSync(process.execPath, [RIGA_DI_COMANDO, SCENE, 'SenzaAudio', path.join(dir, 'v.mp4'), '--public-dir', dir, ...altri], { encoding: 'utf8', env });
  } finally {
    cancella(dir);
  }
}

test('riga di comando: configurazione della prova', () => {
  const strumenti = temporanea('strumenti');
  try {
    scriviConfigurazione({ ...configurazione({ processi: 2, schede: 2 }), impronta: { ...improntaPc(), chrome: percorsoChrome() } }, strumenti);
    const r = rigaDiComando(strumenti, ['--avanzamento', 'json']);
    assert.equal(r.status, 0, r.stderr);
    const fine = r.stdout.split('\n').filter(Boolean).map((x) => JSON.parse(x)).find((x) => x.tipo === 'fine');
    assert.deepEqual(fine.parallelo, { processi: 2, schede: 2, origine: 'prova' });
  } finally {
    cancella(strumenti);
  }
});

test('riga di comando: senza configurazione, stima e suggerimento', () => {
  const strumenti = temporanea('strumenti');
  try {
    const r = rigaDiComando(strumenti, []);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stderr, /stima/);
    assert.match(r.stderr, /npx os-engine-strumenti/);
  } finally {
    cancella(strumenti);
  }
});

test('libreria sotto node --test: predefiniti', async () => {
  const dir = temporanea('parallelo');
  try {
    const r = await renderVideo({ ingresso: SCENE, composizione: 'SenzaAudio', uscita: path.join(dir, 'v.mp4'), publicDir: dir });
    assert.deepEqual(r.parallelo, { processi: 1, schede: 4, origine: 'predefinito' });
  } finally {
    cancella(dir);
  }
});

test('versione 2 della prova: le configurazioni misurate senza grafica non valgono', () => {
  assert.equal(VERSIONE_PROVA, 2);
  assert.equal(configurazioneValida({ ...configurazione({ processi: 2, schede: 4 }), versioneProva: 1 }, IMPRONTA), false);
});

test('scegliParallelo: la grafica della prova, se salvata', () => {
  const g = { gradino: 'dedicata', nome: 'NVIDIA X', tipo: 'scheda' };
  const r = scegliParallelo({}, conPc(configurazione({ processi: 2, schede: 4 }, { grafica: g })));
  assert.deepEqual(r, { processi: 2, schede: 4, origine: 'prova', graficaProva: g });
});
