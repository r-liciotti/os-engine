import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { apriCache, avvioSistema, chiavePezzo, controllaPezzi } from '../render/pezzi.mjs';
import { contestoCache } from '../render/render.mjs';

const tmp = (nome) => fs.mkdtempSync(path.join(os.tmpdir(), `os-engine-${nome}-`));
// Chiavi come quelle vere (chiavePezzo: SHA-256 in esadecimale).
const K = (c) => c.repeat(64);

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

test('apriCache: pezzo valido solo con video e tracce', async () => {
  const c = apriCache(path.join(tmp('pezzi'), 'cache'));
  try {
    const f = c.file(K('a'));
    fs.writeFileSync(f.parziale, 'x');
    assert.equal(c.pezzo(K('a')), null);
    const t = { daFotogramma: 3 };
    await c.salva(K('a'), [t]);
    assert.deepEqual(c.pezzo(K('a')).tracce, [t]);
    assert.ok(fs.existsSync(c.pezzo(K('a')).video));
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
  fs.writeFileSync(path.join(cartella, `${K('c')}.parziale.mp4`), 'x');
  const c = apriCache(cartella);
  assert.ok(!fs.existsSync(path.join(cartella, `${K('c')}.parziale.mp4`)));
  for (const k of [K('a'), K('b')]) {
    fs.writeFileSync(c.file(k).parziale, 'x');
    await c.salva(k, []);
  }
  c.pulisci(new Set([K('a')]));
  assert.deepEqual(fs.readdirSync(cartella).sort(), ['.blocco', `${K('a')}.json`, `${K('a')}.mp4`]);
  c.chiudi();
  assert.ok(!fs.existsSync(path.join(cartella, '.blocco')));
});

// La cache tocca solo i file con il nome dei suoi pezzi (chiave SHA-256 esadecimale): una cartella data per sbaglio
// (quella del video di uscita, ~/Video) non perde nulla.
test('apriCache: apertura e pulizia non toccano file non suoi', async () => {
  const cartella = tmp('pezzi');
  const estranei = ['video.mp4', 'note.json', 'altro.parziale.mp4', `${K('A')}.mp4`, `${K('a')}x.mp4`, `${K('a')}.mov`];
  for (const n of estranei) fs.writeFileSync(path.join(cartella, n), 'x');
  const c = apriCache(cartella);
  for (const n of estranei) assert.ok(fs.existsSync(path.join(cartella, n)), `${n} cancellato all'apertura`);
  fs.writeFileSync(c.file(K('b')).parziale, 'x');
  await c.salva(K('b'), []);
  c.pulisci(new Set());
  c.chiudi();
  assert.deepEqual(fs.readdirSync(cartella).sort(), [...estranei].sort());
});

test('apriCache: blocco di un avvio del sistema precedente (pid riusato dopo un riavvio)', () => {
  const cartella = tmp('pezzi');
  // pid vivo (questo processo), ma il blocco è di un avvio del sistema di un'ora prima
  fs.writeFileSync(path.join(cartella, '.blocco'), JSON.stringify({ pid: process.pid, avvio: avvioSistema() - 3600 }));
  const c = apriCache(cartella);
  assert.equal(JSON.parse(fs.readFileSync(path.join(cartella, '.blocco'), 'utf8')).avvio, avvioSistema());
  c.chiudi();
  // stesso avvio e pid vivo: in uso
  fs.writeFileSync(path.join(cartella, '.blocco'), JSON.stringify({ pid: process.pid, avvio: avvioSistema() }));
  assert.throws(() => apriCache(cartella), /in uso da un altro render \(pid \d+\)/);
});

test('contestoCache: durata della composizione e versione del sistema nella chiave', () => {
  const base = { composizione: 'X', props: {}, larghezza: 1920, altezza: 1080, fps: 30, durata: 150, scala: 1, mbit: 1 };
  const ctx = contestoCache(base);
  assert.equal(ctx.sistemaVersione, os.release());
  assert.equal(ctx.durata, 150);
  const p = { impronta: 'a', da: 0, a: 50 };
  assert.equal(chiavePezzo(p, contestoCache({ ...base })), chiavePezzo(p, ctx));
  assert.notEqual(chiavePezzo(p, contestoCache({ ...base, durata: 300 })), chiavePezzo(p, ctx));
  assert.notEqual(chiavePezzo(p, { ...ctx, sistemaVersione: 'altro' }), chiavePezzo(p, ctx));
});

test('contestoCache: la grafica entra nella chiave', () => {
  const base = { composizione: 'X', props: {}, larghezza: 1920, altezza: 1080, fps: 30, durata: 150, scala: 1, mbit: 1 };
  const p = { impronta: 'a', da: 0, a: 50 };
  const processore = contestoCache({ ...base, grafica: 'processore' });
  const scheda = contestoCache({ ...base, grafica: 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU)' });
  assert.equal(processore.grafica, 'processore');
  assert.notEqual(chiavePezzo(p, processore), chiavePezzo(p, scheda));
});

// Un file che non si riesce a cancellare (qui: cartella in sola lettura; su Windows: antivirus, file ancora aperto)
// non deve far fallire la pulizia dopo un render riuscito, né la chiusura.
test('apriCache: pulizia e chiusura non falliscono se un file non si cancella', {
  skip: (process.platform === 'win32' && 'permessi POSIX') || (process.getuid?.() === 0 && 'root ignora i permessi'),
}, async () => {
  const cartella = tmp('pezzi');
  const c = apriCache(cartella);
  fs.writeFileSync(c.file(K('d')).parziale, 'x');
  await c.salva(K('d'), []);
  fs.chmodSync(cartella, 0o555);
  try {
    assert.doesNotThrow(() => c.pulisci(new Set()));
    assert.doesNotThrow(() => c.chiudi());
    assert.ok(fs.existsSync(c.file(K('d')).video));
  } finally {
    fs.chmodSync(cartella, 0o755);
  }
});
