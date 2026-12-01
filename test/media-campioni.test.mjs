import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { ffmpeg, percorsoFfmpeg } from '../render/ffmpeg.mjs';
import { mediaCampioni } from '../render/media-campioni.mjs';

const L = 64;
const A = 36;
// JPEG L×A di un colore solo, fatto con l'FFmpeg del motore.
const jpeg = (colore) => ffmpeg(['-f', 'lavfi', '-i', `color=c=${colore}:s=${L}x${A}`, '-frames:v', '1', '-c:v', 'mjpeg', '-q:v', '2', '-f', 'image2pipe', '-']);
// Pixel grezzi rgb24 di un JPEG.
const rgb = (buf) =>
  execFileSync(percorsoFfmpeg(), ['-hide_banner', '-v', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-i', '-', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { input: buf, windowsHide: true });
const centro = (px) => {
  const i = ((A / 2) * L + L / 2) * 3;
  return [px[i], px[i + 1], px[i + 2]];
};
const vicino = (reale, atteso, tolleranza) =>
  assert.ok(reale.every((v, i) => Math.abs(v - atteso[i]) <= tolleranza), `${reale} lontano da ${atteso} più di ${tolleranza}`);

test('mediaCampioni: due colori → la loro media', async () => {
  const media = await mediaCampioni([jpeg('#C80000'), jpeg('#0000C8')]);
  vicino(centro(rgb(media)), [100, 0, 100], 6);
});

test('mediaCampioni: campioni uguali → stesso colore', async () => {
  const rosso = jpeg('#E30613');
  const media = await mediaCampioni([rosso, rosso, rosso, rosso]);
  vicino(centro(rgb(media)), [227, 6, 19], 4);
});

test('mediaCampioni: dimensione conservata', async () => {
  const media = await mediaCampioni([jpeg('white'), jpeg('black'), jpeg('white')]);
  assert.equal(rgb(media).length, L * A * 3);
});

test('mediaCampioni: campione rotto → errore', async () => {
  await assert.rejects(mediaCampioni([jpeg('white'), Buffer.from('non è un jpeg')]), /FFmpeg/);
});

test('mediaCampioni: render già interrotto → nessun FFmpeg avviato', async () => {
  const figli = new Set();
  const interruzione = new Error('Render interrotto (SIGINT)');
  const lavoro = mediaCampioni([jpeg('white'), jpeg('black')], {
    figli,
    fermo: () => {
      throw interruzione;
    },
  });
  assert.equal(figli.size, 0);
  await assert.rejects(lavoro, (e) => e === interruzione);
});

// Come render.interrompi: uccide i processi registrati in figli.
test('mediaCampioni: interruzione dal render → rifiuto e processo tolto', async () => {
  const figli = new Set();
  const lavoro = mediaCampioni([jpeg('white'), jpeg('black')], { figli });
  for (const figlio of figli) figlio.kill('SIGKILL');
  await assert.rejects(lavoro, /FFmpeg \(media del mosso\)/);
  assert.equal(figli.size, 0);
});

test('mediaCampioni: FFmpeg che non risponde in tempo → fermato con errore', async () => {
  const figli = new Set();
  await assert.rejects(mediaCampioni([jpeg('white'), jpeg('black')], { figli, attesaMs: 1 }), /nessuna risposta in 0[.,]001 s/);
  assert.equal(figli.size, 0);
});

test('mediaCampioni: processo registrato e tolto', async () => {
  const figli = new Set();
  const lavoro = mediaCampioni([jpeg('white'), jpeg('black')], { figli });
  assert.equal(figli.size, 1);
  await lavoro;
  assert.equal(figli.size, 0);
});
