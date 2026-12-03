// Grafica del render su Windows: gradini dedicata → integrata → processore (piani/2026-12-02-scheda-grafica-design.md §5.1, §5.2).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { eProcessore, ESPRESSIONE_NOME, gradini, modoGrafica } from '../render/grafica.mjs';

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
