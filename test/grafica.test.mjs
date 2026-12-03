// Grafica del render su Windows: gradini dedicata → integrata → processore (piani/2026-12-02-scheda-grafica-design.md §5.1, §5.2).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { avviaConGrafica, eProcessore, ESPRESSIONE_NOME, gradini, leggiNome, modoGrafica, schedeViste } from '../render/grafica.mjs';

test('modoGrafica: auto predefinito, processore sotto test, errori chiari', () => {
  assert.equal(modoGrafica(undefined, { sottoTest: false }), 'auto');
  assert.equal(modoGrafica('', { sottoTest: false }), 'auto');
  assert.equal(modoGrafica(undefined, { sottoTest: true }), 'processore');
  assert.equal(modoGrafica('auto', { sottoTest: true }), 'auto');
  assert.equal(modoGrafica('processore', { sottoTest: false }), 'processore');
  for (const v of ['Processore', 'gpu', ' processore ']) {
    assert.throws(() => modoGrafica(v, { sottoTest: false }), /OS_ENGINE_GRAFICA.*"auto".*"processore"/);
  }
});

test('gradini: solo Windows ha la scala, fuori un gradino senza flag', () => {
  assert.deepEqual(gradini({ modo: 'auto', piattaforma: 'win32' }).map((g) => g.nome), ['dedicata', 'integrata', 'processore']);
  assert.deepEqual(gradini({ modo: 'auto', piattaforma: 'win32' })[0].flag, ['--enable-gpu', '--use-angle=d3d11', '--force_high_performance_gpu']);
  assert.deepEqual(gradini({ modo: 'auto', piattaforma: 'win32' })[1].flag, ['--enable-gpu', '--use-angle=d3d11', '--force_low_power_gpu']);
  assert.deepEqual(gradini({ modo: 'auto', piattaforma: 'win32' })[2], { nome: 'processore', flag: [] });
  assert.deepEqual(gradini({ modo: 'processore', piattaforma: 'win32' }), [{ nome: 'processore', flag: [] }]);
  for (const piattaforma of ['darwin', 'linux']) {
    assert.deepEqual(gradini({ modo: 'auto', piattaforma }), [{ nome: 'predefinita', flag: [] }]);
    assert.deepEqual(gradini({ modo: 'processore', piattaforma }), [{ nome: 'predefinita', flag: [] }]);
  }
  assert.ok(!gradini({ modo: 'auto', piattaforma: 'win32' }).some((g) => g.flag.includes('--ignore-gpu-blocklist')));
});

test('eProcessore: SwiftShader o nessun nome', () => {
  assert.equal(eProcessore('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)'), true);
  assert.equal(eProcessore('swiftshader'), true);
  assert.equal(eProcessore(null), true);
  assert.equal(eProcessore(''), true);
  assert.equal(eProcessore('ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU (0x000025A0) Direct3D11 vs_5_0 ps_5_0, D3D11)'), false);
  assert.equal(eProcessore('ANGLE (Intel, Intel(R) UHD Graphics (0x00009A60) Direct3D11 vs_5_0 ps_5_0, D3D11)'), false);
});

test('ESPRESSIONE_NOME: senza WebGL restituisce null e non lancia', () => {
  const senzaWebgl = { createElement: () => ({ getContext: () => null }) };
  // eslint-disable-next-line no-new-func
  assert.equal(new Function('document', `return ${ESPRESSIONE_NOME}`)(senzaWebgl), null);
  const rotto = { createElement: () => { throw new Error('niente canvas'); } };
  // eslint-disable-next-line no-new-func
  assert.equal(new Function('document', `return ${ESPRESSIONE_NOME}`)(rotto), null);
});

// ---------- avviaConGrafica con Chrome finti ----------
const NVIDIA = 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU (0x000025A0) Direct3D11 vs_5_0 ps_5_0, D3D11)';
const INTEL = 'ANGLE (Intel, Intel(R) UHD Graphics (0x00009A60) Direct3D11 vs_5_0 ps_5_0, D3D11)';
const SWIFT = 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)';
const WINDOWS = gradini({ modo: 'auto', piattaforma: 'win32' });

// `nomi[gradino]`: nomi letti dai Chrome di quel gradino, in ordine; `errori[gradino]`: l'avvio numero n lancia.
function finti({ nomi = {}, erroriAvvio = {}, erroriLettura = {} } = {}) {
  const avviati = [];
  let id = 0;
  const avvia = async ({ flagAggiuntivi }) => {
    const gradino = WINDOWS.find((g) => g.flag.join(' ') === flagAggiuntivi.join(' '))?.nome ?? 'processore';
    const n = avviati.filter((c) => c.gradino === gradino).length;
    if (erroriAvvio[gradino]?.includes(n)) throw new Error(`Chrome non si è avviato (${gradino} ${n})`);
    const c = { id: id++, gradino, n, chiusure: 0, chiudi: async () => { c.chiusure++; } };
    avviati.push(c);
    return c;
  };
  const leggi = async (c) => {
    if (erroriLettura[c.gradino]) throw new Error('lettura fallita');
    return (nomi[c.gradino] ?? [])[c.n] ?? null;
  };
  return { avvia, leggi, avviati };
}

test('avviaConGrafica: scheda al primo gradino', async () => {
  const f = finti({ nomi: { dedicata: [NVIDIA, NVIDIA] } });
  const { chrome, grafica } = await avviaConGrafica({ processi: 2, priorita: 'bassa', gradini: WINDOWS, avvia: f.avvia, leggi: f.leggi });
  assert.equal(chrome.length, 2);
  assert.equal(grafica.gradino, 'dedicata');
  assert.equal(grafica.nome, NVIDIA);
  assert.equal(grafica.tipo, 'scheda');
  assert.deepEqual(grafica.nomi, [NVIDIA, NVIDIA]);
  assert.deepEqual(grafica.tentativi.map((t) => t.esito), ['usato']);
  assert.ok(f.avviati.every((c) => c.chiusure === 0));
});

test('avviaConGrafica: SwiftShader alla dedicata scende', async () => {
  const f = finti({ nomi: { dedicata: [SWIFT, SWIFT], integrata: [INTEL, INTEL] } });
  const { chrome, grafica } = await avviaConGrafica({ processi: 2, priorita: 'bassa', gradini: WINDOWS, avvia: f.avvia, leggi: f.leggi });
  assert.equal(grafica.gradino, 'integrata');
  assert.equal(grafica.nome, INTEL);
  assert.deepEqual(grafica.tentativi.map((t) => t.esito), ['processore', 'usato']);
  assert.equal(grafica.tentativi[0].nome, SWIFT);
  assert.ok(f.avviati.filter((c) => c.gradino === 'dedicata').every((c) => c.chiusure === 1));
  assert.ok(chrome.every((c) => c.gradino === 'integrata' && c.chiusure === 0));
});

test('avviaConGrafica: errore d\'avvio scende e non ferma', async () => {
  // dedicata: il Chrome di prova dà la scheda, poi il secondo avvio fallisce; integrata: fallisce quello di prova
  const f = finti({ nomi: { dedicata: [NVIDIA], processore: [SWIFT, SWIFT] }, erroriAvvio: { dedicata: [1], integrata: [0] } });
  const { chrome, grafica } = await avviaConGrafica({ processi: 2, priorita: 'bassa', gradini: WINDOWS, avvia: f.avvia, leggi: f.leggi });
  assert.equal(grafica.gradino, 'processore');
  assert.equal(grafica.tipo, 'processore');
  assert.deepEqual(grafica.tentativi.map((t) => t.esito), ['errore', 'errore', 'usato']);
  assert.match(grafica.tentativi[0].errore, /Chrome non si è avviato \(dedicata 1\)/);
  assert.ok(f.avviati.filter((c) => c.gradino !== 'processore').every((c) => c.chiusure === 1));
  assert.equal(chrome.length, 2);
});

test('avviaConGrafica: errore all\'ultimo gradino si propaga e chiude i partiti', async () => {
  const f = finti({ erroriAvvio: { processore: [1] } });
  await assert.rejects(
    avviaConGrafica({ processi: 2, priorita: 'bassa', gradini: gradini({ modo: 'processore', piattaforma: 'win32' }), avvia: f.avvia, leggi: f.leggi }),
    /Chrome non si è avviato \(processore 1\)/,
  );
  assert.ok(f.avviati.every((c) => c.chiusure === 1));
});

test('avviaConGrafica: misto', async () => {
  const f = finti({ nomi: { dedicata: [NVIDIA, SWIFT, NVIDIA] } });
  const { chrome, grafica } = await avviaConGrafica({ processi: 3, priorita: 'bassa', gradini: WINDOWS, avvia: f.avvia, leggi: f.leggi });
  assert.equal(grafica.tipo, 'misto');
  assert.equal(grafica.gradino, 'dedicata');
  assert.deepEqual(grafica.nomi, [NVIDIA, SWIFT, NVIDIA]);
  assert.equal(chrome.length, 3);
  assert.ok(f.avviati.every((c) => c.chiusure === 0));
});

test('avviaConGrafica: lettura fallita all\'ultimo gradino non ferma', async () => {
  const f = finti({ erroriLettura: { processore: true } });
  const { grafica } = await avviaConGrafica({ processi: 1, priorita: 'bassa', gradini: gradini({ modo: 'processore', piattaforma: 'win32' }), avvia: f.avvia, leggi: f.leggi });
  assert.equal(grafica.nome, null);
  assert.equal(grafica.tipo, 'processore');
  assert.deepEqual(grafica.tentativi.map((t) => t.esito), ['usato']);
});

test('avviaConGrafica: lettura fallita a un gradino intermedio scende', async () => {
  const f = finti({ nomi: { processore: [SWIFT] }, erroriLettura: { dedicata: true, integrata: true } });
  const { grafica } = await avviaConGrafica({ processi: 1, priorita: 'bassa', gradini: WINDOWS, avvia: f.avvia, leggi: f.leggi });
  assert.deepEqual(grafica.tentativi.map((t) => t.esito), ['errore', 'errore', 'usato']);
  assert.ok(f.avviati.filter((c) => c.gradino !== 'processore').every((c) => c.chiusure === 1));
});

test('avviaConGrafica con Chrome vero: nome letto, schede viste', async () => {
  const { chrome, grafica } = await avviaConGrafica({ processi: 1, priorita: 'normale', gradini: gradini({ modo: 'processore' }) });
  try {
    assert.equal(chrome.length, 1);
    // Il nome è null dove Chrome non ha WebGL (runner macOS della CI): allora il render conta come processore.
    if (grafica.nome === null) assert.equal(grafica.tipo, 'processore');
    else assert.ok(typeof grafica.nome === 'string' && grafica.nome.length > 0, String(grafica.nome));
    const viste = await schedeViste(chrome[0]);
    assert.ok(Array.isArray(viste));
    for (const s of viste) assert.deepEqual(Object.keys(s).sort(), ['driver', 'modello', 'produttore']);
    assert.equal(await leggiNome(chrome[0]), grafica.nome);
  } finally {
    await Promise.all(chrome.map((c) => c.chiudi()));
  }
});

// ---------- Correzioni della revisione finale ----------
test('avviaConGrafica: un solo Chrome di prova per gradino scartato', async () => {
  const f = finti({ nomi: { dedicata: [SWIFT], integrata: [SWIFT], processore: [SWIFT, SWIFT, SWIFT, SWIFT] } });
  const { chrome } = await avviaConGrafica({ processi: 4, priorita: 'bassa', gradini: WINDOWS, avvia: f.avvia, leggi: f.leggi });
  assert.equal(f.avviati.filter((c) => c.gradino === 'dedicata').length, 1);
  assert.equal(f.avviati.filter((c) => c.gradino === 'integrata').length, 1);
  assert.equal(chrome.length, 4);
});

test('avviaConGrafica: errori dei gradini senza percorsi della cartella utente', async () => {
  const percorso = path.join(os.homedir(), 'Mario Rossì', 'chrome-headless-shell.exe');
  const f = finti({ nomi: { processore: [SWIFT] }, erroriAvvio: { dedicata: [0], integrata: [0] } });
  const avvia = async (o) => {
    try {
      return await f.avvia(o);
    } catch (e) {
      throw new Error(`${e.message}: ${percorso}`);
    }
  };
  const { grafica } = await avviaConGrafica({ processi: 1, priorita: 'bassa', gradini: WINDOWS, avvia, leggi: f.leggi });
  for (const t of grafica.tentativi.filter((x) => x.errore)) {
    assert.ok(!t.errore.includes(os.homedir()) && !t.errore.includes('Mario'), t.errore);
    assert.match(t.errore, /chrome-headless-shell\.exe/);
  }
});

test('avviaConGrafica: se fallisce anche l\'ultimo gradino l\'errore porta i tentativi', async () => {
  const f = finti({ erroriAvvio: { dedicata: [0], integrata: [0], processore: [0] } });
  const e = await avviaConGrafica({ processi: 1, priorita: 'bassa', gradini: WINDOWS, avvia: f.avvia, leggi: f.leggi }).catch((x) => x);
  assert.ok(e instanceof Error);
  assert.deepEqual(e.tentativi.map((t) => t.esito), ['errore', 'errore', 'errore']);
});

test('leggiNome e schedeViste: un Chrome che non risponde non blocca', async () => {
  const server = http.createServer(() => {}); // accetta e non risponde mai
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const porta = server.address().port;
  try {
    const inizio = Date.now();
    await assert.rejects(leggiNome({ porta }, { limiteMs: 300 }));
    assert.deepEqual(await schedeViste({ porta }, { limiteMs: 300 }), []);
    assert.ok(Date.now() - inizio < 5000);
  } finally {
    server.closeAllConnections();
    server.close();
  }
});
