import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { avviaAnteprima } from '../render/anteprima.mjs';
import { avviaChrome } from '../render/chrome.mjs';
import { attendi } from './aiuto.mjs';

const PROVA = path.join(import.meta.dirname, 'scene', 'Prova.tsx');

// GET grezzo: il percorso arriva al server così com'è (fetch lo normalizzerebbe, togliendo i "..").
const richiesta = (url, percorso) =>
  new Promise((ok, no) => {
    const u = new URL(url);
    http.get({ host: u.hostname, port: u.port, path: percorso }, (r) => {
      r.resume();
      r.on('end', () => ok(r.statusCode));
    }).on('error', no);
  });

test('anteprima risponde', async () => {
  const pub = fs.mkdtempSync(path.join(os.tmpdir(), 'os-engine-anteprima-pub-'));
  fs.writeFileSync(path.join(pub, 'a.txt'), 'x');
  const cartelleTemp = () => new Set(fs.readdirSync(os.tmpdir()).filter((n) => n.startsWith('os-engine-anteprima-') && !n.endsWith('-pub-')));
  const prima = cartelleTemp();
  const anteprima = await avviaAnteprima({ ingresso: PROVA, composizione: 'Font', publicDir: pub });
  const mie = [...cartelleTemp()].filter((n) => !prima.has(n));
  assert.equal(mie.length, 1);
  const porta = new URL(anteprima.url).port;
  let chrome = null;
  let ws = null;
  try {
    assert.match(anteprima.url, /^http:\/\/127\.0\.0\.1:\d+\/?$/);
    const r = await fetch(anteprima.url);
    assert.equal(r.status, 200);
    assert.match(await r.text(), /id="radice"/);
    assert.equal((await fetch(new URL('public/a.txt', anteprima.url))).status, 200);
    assert.equal((await fetch(new URL('bundle.js', anteprima.url))).headers.get('content-type').split(';')[0], 'text/javascript');
    // niente fuori dalla cartella compilata
    for (const p of ['/../package.json', '/%2e%2e/package.json', '/public/../../package.json', '/..%5cpackage.json', '/%2e%2e%5c%2e%2e%5cpackage.json', '/nonesiste.js']) {
      const s = await richiesta(anteprima.url, p);
      assert.ok(s === 403 || s === 404, `${p} → ${s}`);
    }

    // un client che si ferma a metà di una risposta con Range non fa cadere il server
    await new Promise((ok) => {
      const rq = http.get({ host: '127.0.0.1', port: porta, path: '/bundle.js', headers: { range: 'bytes=0-' } }, (r) => {
        r.once('data', () => { r.destroy(); ok(); });
      });
      rq.on('error', () => {});
    });
    assert.equal((await fetch(new URL('bundle.js', anteprima.url))).status, 200);

    chrome = await avviaChrome({});
    const scheda = await (await fetch(`http://127.0.0.1:${chrome.porta}/json/new?about:blank`, { method: 'PUT' })).json();
    ws = new WebSocket(scheda.webSocketDebuggerUrl);
    await new Promise((ok) => ws.addEventListener('open', ok, { once: true }));
    let n = 0;
    const attese = new Map();
    ws.addEventListener('message', (e) => {
      const m = JSON.parse(e.data);
      attese.get(m.id)?.(m);
    });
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
    await valuta('window.__vai(10, 0)');
    const testo = await valuta('document.getElementById("fotogramma").textContent');
    assert.equal(testo, '10');
    // il lettore c'è e si muove: dopo un clic su Play il numero di fotogramma avanza
    assert.match(await valuta('document.getElementById("os-engine-lettore").textContent'), /fotogramma 1 \/ 10/);
    await valuta('[...document.querySelectorAll("#os-engine-lettore button")][2].click()');
    assert.match(await valuta('document.getElementById("os-engine-lettore").textContent'), /fotogramma 2 \/ 10/);
  } finally {
    try { ws?.close(); } catch {}
    await chrome?.chiudi();
    await anteprima.chiudi();
    try {
      assert.ok(fs.existsSync(path.join(pub, 'a.txt')), 'chiudi() non deve toccare publicDir');
      assert.ok(!fs.existsSync(path.join(os.tmpdir(), mie[0])), 'cartella temporanea rimasta');
      await assert.rejects(new Promise((ok, no) => { const c = net.connect(Number(porta), '127.0.0.1', () => { c.destroy(); ok(); }); c.on('error', no); }));
    } finally {
      fs.rmSync(pub, { recursive: true, force: true });
    }
  }
});

test('anteprima: props con "$" arrivano intatte in window.__RENDER', async () => {
  const props = { testo: "US$$ 5 $& $' $` $1" };
  const anteprima = await avviaAnteprima({ ingresso: PROVA, composizione: 'Font', props });
  try {
    const html = await (await fetch(anteprima.url)).text();
    const script = /<script>(window\.__RENDER=.*?)<\/script>/.exec(html)?.[1];
    assert.ok(script, 'script __RENDER non trovato');
    const finestra = {};
    vm.runInNewContext(script, { window: finestra });
    assert.equal(JSON.stringify(finestra.__RENDER), JSON.stringify({ composizione: 'Font', props }));
  } finally {
    await anteprima.chiudi();
  }
});
