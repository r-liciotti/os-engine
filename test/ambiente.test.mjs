import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { renderFotogrammi } from '../render/render.mjs';
import { decodificaPng } from '../render/png-media.mjs';
import { avviaAnteprima } from '../render/anteprima.mjs';
import { avviaChrome } from '../render/chrome.mjs';
import { attendi, processiAttivi } from './aiuto.mjs';

const SCENE = path.resolve('test/scene/Render.tsx');
const temporanea = (nome) => fs.mkdtempSync(path.join(os.tmpdir(), `os-engine-${nome}-`));
const cancella = (dir) => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });

// Rende i fotogrammi di una composizione di Render.tsx e restituisce i pixel centrali [r, g, b] del primo.
async function centro(composizione, fotogrammi, extra = {}) {
  const cartella = temporanea(`ambiente-${composizione}`);
  const pub = temporanea('ambiente-pub');
  try {
    const [png] = await renderFotogrammi({ ingresso: SCENE, composizione, fotogrammi, cartella, publicDir: pub, ...extra });
    const img = decodificaPng(fs.readFileSync(png));
    const o = (Math.floor(img.h / 2) * img.w + Math.floor(img.w / 2)) * img.canali;
    return [...img.px.subarray(o, o + 3)];
  } finally {
    cancella(cartella);
    cancella(pub);
  }
}
const vicino = (px, atteso) => px.every((v, i) => Math.abs(v - atteso[i]) <= 2);

test('delayRender: il fotogramma aspetta continueRender', async () => {
  const px = await centro('Ritardata', [0]);
  assert.ok(vicino(px, [0, 255, 0]), `pixel ${px}`);
});

test('delayRender mai chiuso: errore con etichetta e fotogramma', async () => {
  const cartella = temporanea('ambiente-mai');
  const pub = temporanea('ambiente-pub');
  try {
    const p = renderFotogrammi({ ingresso: SCENE, composizione: 'MaiContinuata', fotogrammi: [1], cartella, publicDir: pub, attesaS: 3 });
    await assert.rejects(p, (e) => {
      assert.equal(e.message, 'Fotogramma 1 di "MaiContinuata": delayRender non chiuso: etichetta-di-prova');
      return true;
    });
    assert.deepEqual(processiAttivi(path.join(os.tmpdir(), 'os-engine', 'profili', `${process.pid}-`)), []);
  } finally {
    cancella(cartella);
    cancella(pub);
  }
});

test('getRemotionEnvironment nel render', async () => {
  const px = await centro('Ambiente', [0]);
  assert.ok(vicino(px, [0, 0, 255]), `pixel ${px}`);
});

test('anteprima: delayRender non blocca e isStudio', async () => {
  for (const composizione of ['MaiContinuata', 'Ambiente']) {
    const anteprima = await avviaAnteprima({ ingresso: SCENE, composizione });
    let chrome = null;
    let ws = null;
    try {
      chrome = await avviaChrome({});
      const scheda = await (await fetch(`http://127.0.0.1:${chrome.porta}/json/new?about:blank`, { method: 'PUT' })).json();
      ws = new WebSocket(scheda.webSocketDebuggerUrl);
      await new Promise((ok) => ws.addEventListener('open', ok, { once: true }));
      let n = 0;
      const attese = new Map();
      ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); attese.get(m.id)?.(m); });
      const cdp = (method, params = {}) => new Promise((ok) => { const id = ++n; attese.set(id, ok); ws.send(JSON.stringify({ id, method, params })); });
      const valuta = async (expression) => {
        const m = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
        if (m.error || m.result.exceptionDetails) throw new Error(JSON.stringify(m.error ?? m.result.exceptionDetails));
        return m.result.result.value;
      };
      await cdp('Page.enable');
      await cdp('Page.navigate', { url: anteprima.url });
      const stato = await attendi(() => valuta('window.__errore ? "errore: " + window.__errore : window.__pronto === true ? "pronta" : ""').catch(() => ''), 30000, 100);
      assert.equal(stato, 'pronta');
      const t = Date.now();
      await valuta('window.__vai(0, 0)'); // non deve restare appeso al delayRender
      assert.ok(Date.now() - t < 2000, 'window.__vai bloccato dal delayRender');
      if (composizione === 'Ambiente') {
        const colore = await valuta('getComputedStyle(document.querySelector("#radice > div")).backgroundColor');
        assert.equal(colore, 'rgb(255, 255, 0)');
      }
    } finally {
      try { ws?.close(); } catch {}
      await chrome?.chiudi();
      await anteprima.chiudi();
    }
  }
});

test('import da os-engine', async () => {
  const px = await centro('ImportOsEngine', [0]);
  assert.ok(vicino(px, [255, 255, 255]), `pixel ${px}`);
});
