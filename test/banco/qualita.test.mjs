import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { avvisiQualita, fedeltaPng, fedeltaTraCartelle, fedeltaVideo } from '../../banco/qualita.mjs';
import { codificatoreH264, ETICHETTE_BT709, ffmpeg, FILTRO_BT709 } from '../../render/ffmpeg.mjs';

const RADICE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const RIFERIMENTI = path.join(RADICE, 'test', 'riferimenti');

test('fedeltaPng: i riferimenti contro se stessi danno 1', async () => {
  const r = await fedeltaPng(path.join(RIFERIMENTI, 'drone'), 'drone');
  assert.ok(r.medio > 0.99999 && r.minimo > 0.99999, JSON.stringify(r));
});

test('fedeltaTraCartelle: una cartella contro se stessa dà 1', async () => {
  const r = await fedeltaTraCartelle(path.join(RIFERIMENTI, 'drone'), path.join(RIFERIMENTI, 'drone'));
  assert.ok(r.medio > 0.99999, JSON.stringify(r));
});

test('fedeltaVideo su un MP4 fatto dai riferimenti di paper', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'banco-qualita-'));
  try {
    const mp4 = path.join(dir, 'paper.mp4');
    // come il test «qualità H.264»: su bianco, poi la conversione del render
    const suBianco = `[0]format=rgba,split[a][b];[a]drawbox=t=fill:c=white,format=rgb24[w];[w][b]overlay=format=rgb,${FILTRO_BT709}`;
    ffmpeg(['-framerate', '30', '-start_number', '0', '-i', path.join(RIFERIMENTI, 'paper', 'f%05d.png'), '-filter_complex', suBianco,
      ...codificatoreH264(30), ...ETICHETTE_BT709, '-pix_fmt', 'yuv420p', mp4]);
    const r = await fedeltaVideo(mp4, 'paper');
    assert.ok(r.medio >= 0.998, JSON.stringify(r));
    assert.equal(fs.readdirSync(dir).length, 1, 'nessuna cartella temporanea lasciata accanto al video');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('avvisiQualita', () => {
  assert.deepEqual(avvisiQualita({ scena: 'paper', prima: { medio: 0.999 }, dopo: { medio: 0.9986 } }), []);
  assert.match(avvisiQualita({ scena: 'paper', prima: { medio: 0.999 }, dopo: { medio: 0.9984 } })[0], /perdita di fedeltà/);
  assert.ok(avvisiQualita({ scena: 'drone', prima: { medio: 0.99 }, dopo: { medio: 0.5 } }).some((a) => /sotto la soglia/.test(a)));
  assert.deepEqual(avvisiQualita({ scena: 'drone', prima: { medio: 0.9999 }, dopo: { medio: 0.9999 } }), []);
});
