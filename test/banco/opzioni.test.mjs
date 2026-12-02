import assert from 'node:assert/strict';
import test from 'node:test';
import { argomentiRender, leggiOpzioni, opzioniSupportate } from '../../banco/opzioni.mjs';

test('leggiOpzioni', () => {
  const base = leggiOpzioni(['--contro', 'v0.1.3']);
  assert.equal(base.contro, 'v0.1.3');
  assert.equal(base.giri, 3);
  assert.equal(base.processi, null);
  assert.equal(base.schede, null);
  assert.equal(base.solo, null);
  assert.equal(base.corso, null);
  assert.deepEqual(leggiOpzioni(['--contro=v0.1.3', '--solo', 'paper,drone']).solo, ['paper', 'drone']);
  assert.deepEqual(leggiOpzioni(['--contro', 'x', '--giri', '5', '--processi', '2', '--schede=3']).giri, 5);
  assert.equal(leggiOpzioni(['--contro', 'x', '--corso', 'c.json']).corso, 'c.json');
  assert.throws(() => leggiOpzioni([]), /--contro/);
  assert.equal(leggiOpzioni(['--pulisci']).pulisci, true);
  assert.equal(leggiOpzioni(['-h']).aiuto, true);
  assert.throws(() => leggiOpzioni(['--contro', 'x', '--giri', '0']), /--giri/);
  assert.throws(() => leggiOpzioni(['--contro', 'x', '--processi', '1.5']), /--processi/);
  assert.throws(() => leggiOpzioni(['--contro', 'x', '--solo', 'paper,boh']), /--solo.*boh/);
  assert.throws(() => leggiOpzioni(['--contro', 'x', '--sconosciuta']), /Opzione sconosciuta: --sconosciuta/);
  assert.throws(() => leggiOpzioni(['--contro']), /Valore mancante per --contro/);
});

test('opzioniSupportate e argomentiRender', () => {
  const vecchio = 'Uso: os-engine-render <ingresso> <composizione> <uscita> [--props json] [--frame a,b,c] [--schede N] [--processi N] [--avanzamento json]';
  const s = opzioniSupportate(vecchio);
  assert.ok(s.has('--schede') && s.has('--frame') && !s.has('--mbit'));
  assert.deepEqual(argomentiRender({ processi: null, schede: null }, s, s), ['--schede', '4', '--processi', '1']);
  assert.deepEqual(argomentiRender({ processi: 2, schede: 3 }, s, s), ['--schede', '3', '--processi', '2']);
  assert.throws(() => argomentiRender({ processi: 1, schede: 1 }, new Set(['--schede']), s), /--processi.*prima/);
});

test('--predefiniti: nessun valore di schede e processi a nessuna versione', () => {
  assert.equal(leggiOpzioni(['--contro', 'x', '--predefiniti']).predefiniti, true);
  assert.equal(leggiOpzioni(['--contro', 'x']).predefiniti, false);
  assert.throws(() => leggiOpzioni(['--contro', 'x', '--predefiniti', '--schede', '2']), /--predefiniti/);
  assert.throws(() => leggiOpzioni(['--contro', 'x', '--processi=2', '--predefiniti']), /--predefiniti/);
  const s = opzioniSupportate('[--schede N] [--processi N]');
  assert.deepEqual(argomentiRender({ predefiniti: true, processi: null, schede: null }, s, s), []);
  assert.deepEqual(argomentiRender({ predefiniti: true, processi: null, schede: null }, new Set(), new Set()), []);
});
