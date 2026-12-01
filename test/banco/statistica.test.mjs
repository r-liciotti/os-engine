import assert from 'node:assert/strict';
import test from 'node:test';
import { giudica, mediana, ordineGiri, rapporti, SOGLIA_LENTO, SOGLIA_VELOCE, verdetto } from '../../banco/statistica.mjs';

test('verdetto', () => {
  assert.equal(verdetto([0.83, 0.85, 0.88]), 'più veloce');
  assert.equal(verdetto([0.96, 1.01, 0.98]), 'non distinguibile'); // discordi
  assert.equal(verdetto([0.98, 0.98, 0.99]), 'non distinguibile'); // concordi ma sotto il 3%
  assert.equal(verdetto([0.97, 0.96, 0.97]), 'più veloce'); // mediana esattamente 0,97
  assert.equal(verdetto([1.05, 1.04, 1.1]), 'più lento');
  assert.equal(verdetto([1.03, 1.03, 1.02]), 'più lento'); // mediana esattamente 1,03
  assert.equal(verdetto([0.9]), 'più veloce'); // un giro solo: vale la stessa regola
  assert.equal(verdetto([1, 1, 1]), 'non distinguibile');
  assert.equal(SOGLIA_VELOCE, 0.97);
  assert.equal(SOGLIA_LENTO, 1.03);
});

test('mediana e rapporti', () => {
  assert.equal(mediana([3, 1, 2]), 2);
  assert.equal(mediana([4, 1, 2, 3]), 2.5);
  assert.deepEqual(rapporti([10, 20], [5, 30]), [0.5, 1.5]);
  assert.throws(() => rapporti([1], [1, 2]), /stessa lunghezza/);
  assert.throws(() => rapporti([], []), /nessun giro/);
});

test('ordineGiri alterna chi parte', () => {
  assert.deepEqual(ordineGiri(3), [['prima', 'dopo'], ['dopo', 'prima'], ['prima', 'dopo']]);
  assert.deepEqual(ordineGiri(1), [['prima', 'dopo']]);
});

test('giudica: verdetto sospeso se una versione varia tra i giri più dell\'effetto', () => {
  // prova A/A reale a macchina carica (2026-12-01): codice identico, verdetti spuri con la sola regola dei rapporti
  const icone = giudica([43.3, 40.9, 40.0], [39.0, 39.4, 38.0]);
  assert.equal(icone.verdetto, 'non distinguibile');
  assert.equal(icone.rumorosa, true);
  const drone = giudica([89.9, 65.4, 54.8], [106.7, 81.2, 62.5]);
  assert.equal(drone.verdetto, 'non distinguibile');
  assert.equal(drone.rumorosa, true);
  // effetto reale su macchina libera: variazione 1% contro effetto 19%
  const vero = giudica([22.3, 22.2, 22.4], [18.0, 18.1, 17.9]);
  assert.equal(vero.verdetto, 'più veloce');
  assert.equal(vero.rumorosa, false);
  // già non distinguibile: non si segnala come rumorosa
  const aa = giudica([3.6, 3.7, 3.5], [3.5, 3.6, 3.7]);
  assert.equal(aa.verdetto, 'non distinguibile');
  assert.equal(aa.rumorosa, false);
  assert.deepEqual(giudica([10], [8]), { rapporti: [0.8], verdetto: 'più veloce', rumorosa: false, variazione: 0 });
});
