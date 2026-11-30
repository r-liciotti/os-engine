import { test } from 'node:test';
import assert from 'node:assert/strict';
import { apriComposizione } from './aiuto.mjs';

test('Foglio cambia altezza con le props', async () => {
  const pagina = await apriComposizione({ ingresso: 'test/scene/Prova.tsx', composizione: 'Griglia', props: { n: 5 } });
  try {
    assert.deepEqual(await pagina.valuta('window.__info'), { width: 1920, height: 1620, durationInFrames: 30, fps: 30 });
    // la scena riceve le props unite ai defaultProps
    assert.equal(await pagina.valuta('window.__vai(0)'), 1);
    assert.equal(await pagina.valuta('document.querySelectorAll(".cella").length'), 5);
    // la pagina e lo screenshot hanno le dimensioni della composizione
    const png = await pagina.screenshot();
    assert.equal(png.readUInt32BE(16), 1920);
    assert.equal(png.readUInt32BE(20), 1620);
  } finally {
    await pagina.chiudi();
  }
});

test('Griglia senza props: defaultProps', async () => {
  const pagina = await apriComposizione({ ingresso: 'test/scene/Prova.tsx', composizione: 'Griglia' });
  try {
    assert.deepEqual(await pagina.valuta('window.__info'), { width: 1920, height: 540, durationInFrames: 30, fps: 30 });
    await pagina.valuta('window.__vai(0)');
    assert.equal(await pagina.valuta('document.querySelectorAll(".cella").length'), 2);
  } finally {
    await pagina.chiudi();
  }
});

test('__vai disegna il fotogramma richiesto', async () => {
  const pagina = await apriComposizione({ ingresso: 'test/scene/Prova.tsx', composizione: 'Font' });
  try {
    assert.deepEqual(await pagina.valuta('window.__info'), { width: 1280, height: 720, durationInFrames: 10, fps: 30 });
    assert.equal(await pagina.valuta('window.__vai(7, 1)'), 1);
    assert.equal(await pagina.valuta('document.getElementById("fotogramma").textContent'), '7');
  } finally {
    await pagina.chiudi();
  }
});

test('composizione inesistente: errore con il nome', async () => {
  await assert.rejects(apriComposizione({ ingresso: 'test/scene/Prova.tsx', composizione: 'NonEsiste' }), /NonEsiste/);
});
