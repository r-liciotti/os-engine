#!/usr/bin/env node
// Confronta tutti i fotogrammi di due MP4 dello stesso video con la misura del controllo della cattura nel canvas
// (confrontaDisegni): `dettaglio` su punti di 12 px e `zona` su zone di 48 px (a 1080p). Servono entrambe: l'angolo nero
// dell'attestato (corso Elite, 28/12/2026) aveva zona 12, sotto la soglia, e dettaglio 125.
// Uso: node sviluppo/confronta-video.mjs <uno.mp4> <altro.mp4>
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { confrontaDisegni } from '../render/cattura-canvas.mjs';
import { ffmpeg, percorsoFfprobe } from '../render/ffmpeg.mjs';

const COLONNE = 160; // come le miniature di cattura-canvas.mjs
const TRATTO = 600; // fotogrammi decodificati per volta: la memoria non cresce con la durata

function misure(file) {
  const v = JSON.parse(execFileSync(percorsoFfprobe(), ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,r_frame_rate,nb_frames', '-of', 'json', file]).toString()).streams[0];
  const [n, d] = v.r_frame_rate.split('/').map(Number);
  return { fps: n / d, fotogrammi: Number(v.nb_frames), righe: Math.max(1, Math.round((COLONNE * v.height) / v.width)) };
}

export function confrontaVideo(uno, altro) {
  const [a, b] = [misure(uno), misure(altro)];
  const quanti = Math.min(a.fotogrammi, b.fotogrammi);
  const passo = COLONNE * a.righe * 3;
  const leggi = (file, da) => ffmpeg(['-ss', String(Math.max(0, (da - 0.5) / a.fps)), '-i', file, '-frames:v', String(Math.min(TRATTO, quanti - da)),
    '-vf', `scale=${COLONNE}:${a.righe}:flags=area:in_color_matrix=bt709:in_range=tv,format=rgb24`, '-fps_mode', 'passthrough', '-f', 'rawvideo', '-']);
  const scarti = [];
  for (let da = 0; da < quanti; da += TRATTO) {
    const [x, y] = [leggi(uno, da), leggi(altro, da)];
    if (x.length !== y.length || x.length !== Math.min(TRATTO, quanti - da) * passo) throw new Error(`fotogrammi non letti per intero da ${da}`);
    for (let i = 0; i * passo < x.length; i++) scarti.push({ f: da + i, ...confrontaDisegni(x.subarray(i * passo, (i + 1) * passo), y.subarray(i * passo, (i + 1) * passo)) });
  }
  const peggiori = (chiave) => [...scarti].sort((p, q) => q[chiave] - p[chiave]).slice(0, 8).map((s) => `f${s.f}: ${s[chiave]}`);
  return {
    confrontati: quanti, stessaDurata: a.fotogrammi === b.fotogrammi, diversi: scarti.filter((s) => !s.uguali).length,
    fotogrammiDiversi: scarti.filter((s) => !s.uguali).slice(0, 40).map((s) => s.f), dettaglio: peggiori('dettaglio'), zona: peggiori('zona'),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.length < 4) {
    console.error('Uso: node sviluppo/confronta-video.mjs <uno.mp4> <altro.mp4>');
    process.exit(2);
  }
  console.log(JSON.stringify(confrontaVideo(process.argv[2], process.argv[3]), null, 1));
}
