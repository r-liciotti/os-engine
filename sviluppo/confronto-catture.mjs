#!/usr/bin/env node
// Stesso video con la cattura attuale (screenshot) e con quella nel canvas (cattura-canvas.mjs): tempi, peso, qualità.
// La qualità è l'SSIM di alcuni fotogrammi dei due MP4 finiti contro i PNG senza perdita del motore attuale.
// Uso: node sviluppo/confronto-catture.mjs <ingresso> <composizione> <cartella> [--props json] [--public-dir d] [--mbit N] [--fotogrammi 12]
// Poi confronta tra loro tutti i fotogrammi dei due video (tuttiIFotogrammi, vedi confronta-video.mjs): quelli in
// fotogrammiDiversi vanno guardati a occhio, può essere un difetto o solo compressione in una dissolvenza.
// In <cartella>: screenshot.mp4, canvas.mp4 e confronto.json. Funziona uguale su Mac e Windows. Nessun percorso nel JSON.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { ffmpeg } from '../render/ffmpeg.mjs';
import { renderFotogrammi, renderVideo } from '../render/render.mjs';
import { confrontaCartelle } from '../test/ssim.mjs';
import { confrontaVideo } from './confronta-video.mjs';

const { values: o, positionals } = parseArgs({
  allowPositionals: true,
  options: { props: { type: 'string', default: '{}' }, 'public-dir': { type: 'string' }, mbit: { type: 'string' }, fotogrammi: { type: 'string', default: '12' } },
});
const [ingresso, composizione, cartella] = positionals;
if (!cartella) {
  console.error('Uso: node sviluppo/confronto-catture.mjs <ingresso> <composizione> <cartella> [--props json] [--public-dir d] [--mbit N] [--fotogrammi 12]');
  process.exit(2);
}
const uscite = path.resolve(cartella);
fs.mkdirSync(uscite, { recursive: true });
const comuni = { ingresso, composizione, props: JSON.parse(o.props), ...(o['public-dir'] ? { publicDir: o['public-dir'] } : {}) };
const arrotonda = (n, c = 1) => Number(n.toFixed(c));

const esiti = {};
for (const cattura of ['screenshot', 'canvas']) {
  const uscita = path.join(uscite, `${cattura}.mp4`);
  const r = await renderVideo({ ...comuni, uscita, cattura, ...(o.mbit ? { mbit: Number(o.mbit) } : {}) });
  esiti[cattura] = {
    fotogrammi: r.fotogrammi, secondi: arrotonda(r.secondi), fps: arrotonda(r.fotogrammi / r.misure.fasi.fotogrammi),
    fasi: Object.fromEntries(Object.entries(r.misure.fasi).map(([k, v]) => [k, arrotonda(v)])),
    parallelo: `${r.parallelo.processi}x${r.parallelo.schede}`, grafica: r.grafica.nome, cattura: r.cattura, MB: arrotonda(fs.statSync(uscita).size / 1e6, 2),
  };
}

const quanti = Math.min(Number(o.fotogrammi), esiti.canvas.fotogrammi);
const fotogrammi = Array.from({ length: quanti }, (_, i) => Math.floor(((i + 0.5) * esiti.canvas.fotogrammi) / quanti));
const lavoro = fs.mkdtempSync(path.join(os.tmpdir(), 'os-engine-confronto-'));
try {
  const riferimento = path.join(lavoro, 'riferimento');
  await renderFotogrammi({ ...comuni, fotogrammi, cartella: riferimento });
  for (const cattura of Object.keys(esiti)) {
    const dir = path.join(lavoro, cattura);
    fs.mkdirSync(dir);
    ffmpeg(['-i', path.join(uscite, `${cattura}.mp4`), '-vf', `select=${fotogrammi.map((f) => `eq(n\\,${f})`).join('+')},scale=in_color_matrix=bt709:in_range=tv,format=rgb24`, '-fps_mode', 'passthrough', path.join(dir, 'x%d.png')]);
    fotogrammi.forEach((f, i) => fs.renameSync(path.join(dir, `x${i + 1}.png`), path.join(dir, `f${String(f).padStart(5, '0')}.png`)));
    const { medio, minimo, fotogrammaMinimo } = await confrontaCartelle(dir, riferimento);
    esiti[cattura].ssim = { medio: arrotonda(medio, 5), minimo: arrotonda(minimo, 5), fotogrammaMinimo };
  }
} finally {
  fs.rmSync(lavoro, { recursive: true, force: true });
}
const tuttiIFotogrammi = confrontaVideo(path.join(uscite, 'screenshot.mp4'), path.join(uscite, 'canvas.mp4'));

const fine = {
  computer: { cpu: os.cpus()[0].model.trim(), core: os.cpus().length, sistema: `${process.platform} ${os.release()}` },
  guadagnoFotogrammi: arrotonda(esiti.canvas.fps / esiti.screenshot.fps, 2),
  guadagnoTotale: arrotonda(esiti.screenshot.secondi / esiti.canvas.secondi, 2),
  tuttiIFotogrammi,
  ...esiti,
};
fs.writeFileSync(path.join(uscite, 'confronto.json'), `${JSON.stringify(fine, null, 2)}\n`);
console.log(JSON.stringify(fine, null, 2));
