import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { apriCache, chiavePezzo, controllaPezzi, tracceDelPezzo } from '../render/pezzi.mjs';

const tmp = (nome) => fs.mkdtempSync(path.join(os.tmpdir(), `os-engine-${nome}-`));

test('controllaPezzi: elenco valido', () => {
  assert.doesNotThrow(() =>
    controllaPezzi([{ da: 0, a: 50, impronta: 'a', nome: 'x' }, { da: 50, a: 150, impronta: 'b' }], 150),
  );
});

test('controllaPezzi: errori', () => {
  const ok = { da: 0, a: 50, impronta: 'a' };
  const casi = [
    [[]],
    [[{ ...ok, da: 0.5 }]],
    [[{ ...ok, a: 0 }]],
    [[{ da: 10, a: 50, impronta: 'a' }]],
    [[ok, { da: 60, a: 100, impronta: 'b' }]],
    [[ok, { da: 40, a: 100, impronta: 'b' }]],
    [[{ ...ok, impronta: '' }]],
    [[ok, { da: 50, a: 140, impronta: 'b' }], 150],
  ];
  for (const [pezzi, totale] of casi) assert.throws(() => controllaPezzi(pezzi, totale), { message: /^pezzi: / });
});

test('chiavePezzo: stabile e sensibile', () => {
  const base = { impronta: 'a', da: 0, a: 50 };
  const ctx = { scala: 1 };
  const k = chiavePezzo(base, ctx);
  assert.match(k, /^[0-9a-f]{64}$/);
  assert.equal(chiavePezzo({ ...base }, { scala: 1 }), k);
  assert.notEqual(chiavePezzo({ ...base, impronta: 'b' }, ctx), k);
  assert.notEqual(chiavePezzo({ ...base, da: 1 }, ctx), k);
  assert.notEqual(chiavePezzo({ ...base, a: 51 }, ctx), k);
  assert.notEqual(chiavePezzo(base, { scala: 2 }), k);
});

test('tracceDelPezzo: finestra e bordi', () => {
  const tracce = [-5, 0, 49, 50, 150].map((daFotogramma) => ({ daFotogramma }));
  const df = (t) => t.map((x) => x.daFotogramma);
  assert.deepEqual(df(tracceDelPezzo(tracce, { da: 0, a: 50 }, { primo: true, ultimo: false })), [-5, 0, 49]);
  assert.deepEqual(df(tracceDelPezzo(tracce, { da: 50, a: 150 }, { primo: false, ultimo: true })), [50, 150]);
});

test('apriCache: pezzo valido solo con video e tracce', async () => {
  const c = apriCache(path.join(tmp('pezzi'), 'cache'));
  try {
    const f = c.file('k');
    fs.writeFileSync(f.parziale, 'x');
    assert.equal(c.pezzo('k'), null);
    const t = { daFotogramma: 3 };
    await c.salva('k', [t]);
    assert.deepEqual(c.pezzo('k').tracce, [t]);
    assert.ok(fs.existsSync(c.pezzo('k').video));
    assert.ok(!fs.existsSync(f.parziale));
  } finally {
    c.chiudi();
  }
});

test('apriCache: cartella in uso', () => {
  const cartella = tmp('pezzi');
  fs.writeFileSync(path.join(cartella, '.blocco'), JSON.stringify({ pid: process.pid }));
  assert.throws(() => apriCache(cartella), /in uso da un altro render \(pid \d+\)/);
});

test('apriCache: blocco di un render morto', () => {
  const cartella = tmp('pezzi');
  const pid = spawnSync(process.execPath, ['-e', '']).pid;
  fs.writeFileSync(path.join(cartella, '.blocco'), JSON.stringify({ pid }));
  const c = apriCache(cartella);
  c.chiudi();
});

test('apriCache: pulizia', async () => {
  const cartella = tmp('pezzi');
  fs.writeFileSync(path.join(cartella, 'vecchio.parziale.mp4'), 'x');
  const c = apriCache(cartella);
  assert.ok(!fs.existsSync(path.join(cartella, 'vecchio.parziale.mp4')));
  for (const k of ['a', 'b']) {
    fs.writeFileSync(c.file(k).parziale, 'x');
    await c.salva(k, []);
  }
  c.pulisci(new Set(['a']));
  assert.deepEqual(fs.readdirSync(cartella).sort(), ['.blocco', 'a.json', 'a.mp4']);
  c.chiudi();
  assert.ok(!fs.existsSync(path.join(cartella, '.blocco')));
});

// Un file che non si riesce a cancellare (qui: cartella in sola lettura; su Windows: antivirus, file ancora aperto)
// non deve far fallire la pulizia dopo un render riuscito, né la chiusura.
test('apriCache: pulizia e chiusura non falliscono se un file non si cancella', {
  skip: (process.platform === 'win32' && 'permessi POSIX') || (process.getuid?.() === 0 && 'root ignora i permessi'),
}, async () => {
  const cartella = tmp('pezzi');
  const c = apriCache(cartella);
  fs.writeFileSync(c.file('vecchio').parziale, 'x');
  await c.salva('vecchio', []);
  fs.chmodSync(cartella, 0o555);
  try {
    assert.doesNotThrow(() => c.pulisci(new Set()));
    assert.doesNotThrow(() => c.chiudi());
    assert.ok(fs.existsSync(c.file('vecchio').video));
  } finally {
    fs.chmodSync(cartella, 0o755);
  }
});
