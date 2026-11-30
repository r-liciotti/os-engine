import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { apriComposizione } from './aiuto.mjs';
import { ffmpeg } from '../render/ffmpeg.mjs';

const INGRESSO = 'test/scene/AudioVideo.tsx';

// Decodifica minima di un PNG a 8 bit RGB/RGBA non interlacciato (formato degli screenshot di Chrome).
function decodificaPng(buf) {
  let pos = 8, w = 0, canali = 0;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos), tipo = buf.toString('latin1', pos + 4, pos + 8), dati = buf.subarray(pos + 8, pos + 8 + len);
    if (tipo === 'IHDR') {
      w = dati.readUInt32BE(0);
      canali = dati[9] === 6 ? 4 : 3;
    } else if (tipo === 'IDAT') idat.push(dati);
    pos += 12 + len;
  }
  const grezzo = zlib.inflateSync(Buffer.concat(idat));
  const riga = w * canali;
  const h = grezzo.length / (riga + 1);
  const px = Buffer.alloc(riga * h);
  const paeth = (a, b, c) => {
    const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
    return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
  };
  for (let y = 0; y < h; y++) {
    const filtro = grezzo[y * (riga + 1)], src = y * (riga + 1) + 1, dst = y * riga;
    for (let x = 0; x < riga; x++) {
      const v = grezzo[src + x];
      const a = x >= canali ? px[dst + x - canali] : 0, b = y > 0 ? px[dst - riga + x] : 0, c = x >= canali && y > 0 ? px[dst - riga + x - canali] : 0;
      px[dst + x] = filtro === 0 ? v : filtro === 1 ? v + a : filtro === 2 ? v + b : filtro === 3 ? v + ((a + b) >> 1) : v + paeth(a, b, c);
    }
  }
  return { w, h, pixel: (x, y) => [...px.subarray(y * riga + x * canali, y * riga + x * canali + 3)] };
}

test('tracce audio registrate', async () => {
  const pagina = await apriComposizione({ ingresso: INGRESSO, composizione: 'Tracce' });
  try {
    await pagina.valuta('window.__vai(0)');
    assert.deepEqual(await pagina.valuta('window.__audio'), []);
    await pagina.valuta('window.__vai(45)');
    await pagina.valuta('window.__vai(46)');
    assert.deepEqual(await pagina.valuta('window.__audio'), [{ src: 'public/tono.wav', daFotogramma: 40, startFrom: 15 }]);
  } finally {
    await pagina.chiudi();
  }
});

test('video trasparente: lo sfondo si vede dove la clip è trasparente', async () => {
  const pub = fs.mkdtempSync(path.join(os.tmpdir(), 'os-engine-alfa-'));
  const pagina = await (async () => {
    // Riquadro rosso pieno 100×100 al centro di 200×200 trasparente, VP9 con alfa.
    ffmpeg([
      '-f', 'lavfi', '-i', 'color=c=black@0:s=200x200:r=30:d=1,format=rgba,drawbox=x=50:y=50:w=100:h=100:color=red@1:t=fill:replace=1',
      '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-auto-alt-ref', '0', path.join(pub, 'riquadro.webm'),
    ]);
    return apriComposizione({ ingresso: INGRESSO, composizione: 'Trasparente', publicDir: pub });
  })();
  try {
    await pagina.valuta('window.__vai(0)');
    const img = decodificaPng(await pagina.screenshot());
    const [r0, g0, b0] = img.pixel(10, 10);
    assert.ok(b0 > 230 && r0 < 25 && g0 < 25, `(10,10) doveva essere blu: ${[r0, g0, b0]}`);
    const [r, g, b] = img.pixel(100, 100);
    assert.ok(r > 200 && g < 60 && b < 60, `il centro doveva essere rosso: ${[r, g, b]}`);
    assert.ok(fs.existsSync(path.join(pub, 'riquadro.webm.frames-alfa', '00001.png')));
  } finally {
    await pagina.chiudi();
    fs.rmSync(pub, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  }
});
