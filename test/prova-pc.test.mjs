// Prova del PC: regola di scelta, salita, limiti, salvataggio man mano (piani/2026-12-02-processi-chrome-design.md §5.2, §5.4).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { configurazioneValida, improntaPc, leggiConfigurazione, VERSIONE_PROVA } from '../render/parallelo.mjs';
import { eseguiProvaPc, provaDaFare, provaPc, provaSaltata, regolaScelta } from '../render/prova-pc.mjs';
import { FILE_REGISTRO } from '../render/registro.mjs';
import { renderFotogrammi } from '../render/render.mjs';
import { cartellaStrumenti } from '../render/strumenti.mjs';

const PESANTI = !process.env.OS_ENGINE_PESANTI;
const temporanea = (nome) => fs.mkdtempSync(path.join(os.tmpdir(), `os-engine-${nome}-`));
const cancella = (dir) => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
const m = (processi, schede, fps) => ({ processi, schede, fps });

// Misure finte da una tabella 'PxS' → fps; ogni misura dura `durata` secondi su un orologio finto.
function finta(tabella, { durata = 10, errore = null } = {}) {
  let t = 0;
  const misurate = [];
  return {
    misurate,
    ora: () => t,
    misura: async ({ processi, schede }) => {
      const chiave = `${processi}x${schede}`;
      misurate.push(chiave);
      t += durata;
      if (chiave === errore) throw new Error(`Chrome non parte (${chiave})`);
      if (!(chiave in tabella)) throw new Error(`misura non prevista: ${chiave}`);
      return { fps: tabella[chiave], secondi: durata };
    },
  };
}

test('regolaScelta', () => {
  assert.deepEqual(regolaScelta([m(1, 4, 2.0), m(2, 4, 3.0), m(3, 6, 3.6), m(4, 8, 3.8)]), { processi: 3, schede: 6 });
  assert.deepEqual(regolaScelta([m(1, 4, 2.0), m(2, 4, 1.9)]), { processi: 1, schede: 4 });
  // 1 × 4 entro il 90% della migliore: resta quella
  assert.deepEqual(regolaScelta([m(1, 4, 2.0), m(2, 4, 2.15)]), { processi: 1, schede: 4 });
});

const TABELLA = { '1x4': 2.0, '2x4': 3.0, '3x6': 3.6, '4x8': 3.8, '6x12': 4.5, '3x3': 3.65 };

test('provaPc: salita e stop sotto il 10%', async () => {
  const f = finta(TABELLA);
  const r = await provaPc({ misura: f.misura, ora: f.ora, coreLogici: 16, ramGB: 32, limiteS: 1000 });
  assert.deepEqual(f.misurate, ['1x4', '2x4', '3x6', '4x8', '3x3']);
  assert.deepEqual(r.scelta, { processi: 3, schede: 6 });
  assert.equal(r.esito, 'riuscita');
  assert.equal(r.completa, true);
  assert.deepEqual(r.misure.map((x) => `${x.processi}x${x.schede}`), ['1x4', '2x4', '3x6', '4x8', '3x3']);
});

test('provaPc: 1 scheda per processo più veloce', async () => {
  const f = finta({ ...TABELLA, '3x3': 3.8 });
  const r = await provaPc({ misura: f.misura, ora: f.ora, coreLogici: 16, ramGB: 32, limiteS: 1000 });
  assert.deepEqual(r.scelta, { processi: 3, schede: 3 });
});

test('provaPc: limite dei core e della RAM', async () => {
  for (const [coreLogici, ramGB] of [[4, 32], [16, 4]]) {
    const f = finta({ '1x4': 2.0, '2x4': 3.0, '2x2': 2.9 });
    const r = await provaPc({ misura: f.misura, ora: f.ora, coreLogici, ramGB, limiteS: 1000 });
    assert.deepEqual(f.misurate, ['1x4', '2x4', '2x2'], `core ${coreLogici}, RAM ${ramGB}`);
    assert.deepEqual(r.scelta, { processi: 2, schede: 4 });
  }
});

test('provaPc: tempo massimo', async () => {
  const f = finta(TABELLA);
  const r = await provaPc({ misura: f.misura, ora: f.ora, coreLogici: 16, ramGB: 32, limiteS: 30 });
  assert.ok(f.misurate.length <= 3, f.misurate.join(' '));
  assert.ok(f.ora() <= 30, `fine a ${f.ora()} s`);
  assert.equal(r.esito, 'riuscita');
  assert.equal(r.completa, true);
});

test('provaPc: errore a metà e all\'inizio', async () => {
  const meta = finta(TABELLA, { errore: '3x6' });
  const r = await provaPc({ misura: meta.misura, ora: meta.ora, coreLogici: 16, ramGB: 32, limiteS: 1000 });
  assert.equal(r.esito, 'riuscita');
  assert.deepEqual(r.scelta, { processi: 2, schede: 4 });
  assert.ok(!meta.misurate.includes('4x8'));

  const inizio = finta(TABELLA, { errore: '1x4' });
  const f = await provaPc({ misura: inizio.misura, ora: inizio.ora, coreLogici: 16, ramGB: 32, limiteS: 1000 });
  assert.equal(f.esito, 'fallita');
  assert.match(f.errore, /Chrome non parte \(1x4\)/);
  assert.equal(f.scelta, undefined);
  assert.deepEqual(inizio.misurate, ['1x4']);
});

test('provaPc: salvataggio man mano', async () => {
  const f = finta(TABELLA);
  const salvate = [];
  await provaPc({ misura: f.misura, ora: f.ora, coreLogici: 16, ramGB: 32, limiteS: 1000, suMisura: (x) => salvate.push(structuredClone(x)) });
  assert.equal(salvate.length, 5);
  assert.deepEqual(salvate[0].scelta, { processi: 1, schede: 4 });
  assert.deepEqual(salvate[0].misure, [m(1, 4, 2.0)]);
  assert.deepEqual(salvate[1].scelta, { processi: 2, schede: 4 });
  assert.equal(salvate[4].misure.length, 5);
});

test('provaDaFare', () => {
  const impronta = { cpu: 'x', coreLogici: 8 };
  const base = { versioneProva: VERSIONE_PROVA, impronta, esito: 'riuscita', completa: true, scelta: { processi: 2, schede: 4 }, misure: [] };
  assert.equal(provaDaFare(null, impronta), true);
  assert.equal(provaDaFare(base, impronta), false);
  assert.equal(provaDaFare({ ...base, completa: false }, impronta), true);
  assert.equal(provaDaFare({ ...base, esito: 'fallita', scelta: undefined }, impronta), false);
  assert.equal(provaDaFare(base, { ...impronta, coreLogici: 4 }), true);
  assert.equal(provaDaFare({ ...base, esito: 'fallita' }, { ...impronta, coreLogici: 4 }), true);
  assert.equal(provaDaFare(base, impronta, { forza: true }), true);
});

test('provaSaltata', () => {
  assert.match(provaSaltata({ argv: ['--senza-prova'], env: {} }), /--senza-prova/);
  assert.match(provaSaltata({ argv: [], env: { CI: 'true' } }), /CI/);
  assert.equal(provaSaltata({ argv: ['--prova'], env: {} }), null);
  assert.equal(provaSaltata({ argv: [], env: { CI: '' } }), null);
});

test('scena di prova', async () => {
  const cartella = temporanea('scena-prova');
  try {
    const file = await renderFotogrammi({
      ingresso: path.resolve('render/prova-pc/radice.tsx'), composizione: 'ProvaPc', props: { fotogrammi: 30 },
      fotogrammi: [0, 29], cartella, publicDir: cartella, scala: 0.25,
    });
    for (const f of file) assert.ok(fs.statSync(f).size > 1000, f);
  } finally {
    cancella(cartella);
  }
});

test('prova vera', { skip: PESANTI }, async () => {
  const cartella = temporanea('prova-vera');
  try {
    const inizio = Date.now();
    await eseguiProvaPc({ cartella, limiteS: 30, suRiga: () => {} });
    const secondi = (Date.now() - inizio) / 1000;
    const conf = leggiConfigurazione(cartella);
    assert.ok(configurazioneValida(conf, improntaPc()), JSON.stringify(conf));
    assert.equal(conf.esito, 'riuscita');
    assert.equal(conf.completa, true);
    assert.equal(conf.misure[0].processi, 1);
    assert.equal(conf.misure[0].schede, 4);
    assert.ok(conf.misure[0].fps > 0);
    assert.ok(secondi < 60, `prova durata ${secondi} s`);
  } finally {
    cancella(cartella);
  }
});

// Un Chrome appeso non deve bloccare la prova per i 300 s predefiniti di ogni chiamata (e farla uccidere prima di
// ogni salvataggio): i render della prova hanno un'attesa breve, a priorità bassa come i render veri.
test('eseguiProvaPc: attesa breve e priorità bassa nei render della prova', async () => {
  const cartella = temporanea('prova-attesa');
  const chiamate = [];
  const render = async (o) => {
    chiamate.push(o);
    return { misure: { fasi: { fotogrammi: o.props.fotogrammi / 10 } } };
  };
  try {
    const r = await eseguiProvaPc({ cartella, limiteS: 1000, suRiga: () => {}, render });
    assert.equal(r.esito, 'riuscita');
    // almeno riscaldamento e 1 × 4: la salita dipende dai core e dalla RAM di questa macchina (con 3 core non sale)
    assert.ok(chiamate.length >= 2, `render: ${chiamate.length}`);
    for (const o of chiamate) {
      assert.equal(o.attesaS, 30);
      assert.equal(o.priorita, 'bassa');
    }
  } finally {
    cancella(cartella);
  }
});

// os-engine-strumenti con CI impostata (GitHub Actions): niente prova del PC, configurazione non toccata, esito 0.
// Gli strumenti ci sono già (li usano gli altri test): lo script non scarica nulla.
test('os-engine-strumenti con CI: prova saltata', () => {
  const conf = path.join(cartellaStrumenti(), 'configurazione-pc.json');
  const prima = fs.statSync(conf, { throwIfNoEntry: false })?.mtimeMs ?? null;
  // elenco dei suoni vuoto: questo test non deve scaricare i suoni veri (80 MB)
  const senzaSuoni = path.join(os.tmpdir(), `os-engine-senza-suoni-${process.pid}.json`);
  fs.writeFileSync(senzaSuoni, JSON.stringify({ versione: 1, suoni: [] }));
  const env = { ...process.env, CI: '1', OS_ENGINE_SUONI_ELENCO: senzaSuoni };
  delete env.NODE_TEST_CONTEXT;
  const r = spawnSync(process.execPath, [path.resolve('render/scarica-strumenti.mjs')], { encoding: 'utf8', env, timeout: 120000, windowsHide: true });
  fs.rmSync(senzaSuoni, { force: true });
  const testo = `${r.stdout}${r.stderr}`;
  assert.equal(r.status, 0, testo);
  assert.match(r.stdout, /prova del PC saltata \(CI impostata\)/);
  assert.doesNotMatch(r.stdout, /prova del PC: circa/);
  assert.match(r.stdout, /pronto\./);
  assert.equal(fs.statSync(conf, { throwIfNoEntry: false })?.mtimeMs ?? null, prima);
});

// Prova del PC con la grafica (piani/2026-12-02-scheda-grafica-design.md §5.3, §5.4).
test('eseguiProvaPc: grafica salvata, registro con una sola riga di prova', async () => {
  const cartella = temporanea('prova-grafica');
  const chiamate = [];
  const grafica = { gradino: 'dedicata', nome: 'NVIDIA X', tipo: 'scheda', cambiata: false };
  const render = async (o) => {
    chiamate.push(o);
    return { misure: { fasi: { fotogrammi: o.props.fotogrammi / 10 } }, grafica };
  };
  try {
    await eseguiProvaPc({ cartella, limiteS: 1000, suRiga: () => {}, render });
    const conf = leggiConfigurazione(cartella);
    assert.deepEqual(conf.grafica, { gradino: 'dedicata', nome: 'NVIDIA X', tipo: 'scheda' });
    assert.ok(chiamate.length >= 2);
    for (const o of chiamate) assert.equal(o.registro, false);
    const righe = fs.readFileSync(path.join(cartella, FILE_REGISTRO), 'utf8').split('\n').filter(Boolean).map((x) => JSON.parse(x));
    assert.equal(righe.length, 1);
    assert.equal(righe[0].tipo, 'prova');
    assert.equal(righe[0].esito, 'riuscita');
    assert.deepEqual(righe[0].grafica, conf.grafica);
    assert.deepEqual(righe[0].scelta, conf.scelta);
  } finally {
    cancella(cartella);
  }
});
