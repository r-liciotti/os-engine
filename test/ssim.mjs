// Strumento di test: confronto SSIM tra cartelle di fotogrammi PNG con FFmpeg.
// FFmpeg serve SOLO ai test (non fa parte del motore): vedi trovaFfmpeg per l'ordine di scelta.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const PARALLELISMO = 8;
// Entrambe le immagini vengono composte su bianco: così un PNG trasparente (riferimento o nostro) si confronta alla pari.
const SU_BIANCO = (i, o) => `[${i}]format=rgba,split[${o}x][${o}y];[${o}y]drawbox=t=fill:c=white[${o}w];[${o}w][${o}x]overlay[${o}]`;
const FILTRO = `${SU_BIANCO(0, 'n')};${SU_BIANCO(1, 'r')};[n][r]ssim`;

function cartellaStrumenti() {
  if (process.env.OS_ENGINE_STRUMENTI) return process.env.OS_ENGINE_STRUMENTI;
  if (process.platform === 'win32') {
    return path.join(process.env.LOCALAPPDATA ?? path.join(os.homedir(), 'AppData', 'Local'), 'os-engine');
  }
  return path.join(os.homedir(), 'Library', 'Caches', 'os-engine');
}

function funziona(eseguibile) {
  return new Promise((risolvi) => {
    const p = spawn(eseguibile, ['-version'], { stdio: 'ignore' });
    p.on('error', () => risolvi(false));
    p.on('close', (codice) => risolvi(codice === 0));
  });
}

// Ordine: OS_ENGINE_FFMPEG_TEST; <cartellaStrumenti>/ffmpeg/bin/ffmpeg[.exe]; ffmpeg dal PATH.
// Restituisce il percorso/comando, oppure null se non ce n'è nessuno.
export async function trovaFfmpeg() {
  const candidati = [];
  if (process.env.OS_ENGINE_FFMPEG_TEST) candidati.push(process.env.OS_ENGINE_FFMPEG_TEST);
  const scaricato = path.join(cartellaStrumenti(), 'ffmpeg', 'bin', process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg');
  if (fs.existsSync(scaricato)) candidati.push(scaricato);
  candidati.push('ffmpeg');
  for (const c of candidati) if (await funziona(c)) return c;
  return null;
}

function ssimDi(ffmpeg, nostro, riferimento) {
  return new Promise((risolvi, rifiuta) => {
    const args = ['-hide_banner', '-i', nostro, '-i', riferimento, '-lavfi', FILTRO, '-f', 'null', '-'];
    const p = spawn(ffmpeg, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let err = '';
    p.stderr.on('data', (d) => { err += d; });
    p.on('error', rifiuta);
    p.on('close', () => {
      const m = err.match(/All:([0-9.]+)/);
      if (!m) rifiuta(new Error(`SSIM non calcolato per ${path.basename(nostro)}:\n${err.slice(-500)}`));
      else risolvi(Number(m[1]));
    });
  });
}

const elencoPng = (cartella) => fs.readdirSync(cartella).filter((f) => f.endsWith('.png')).sort();

// Confronta i PNG con lo stesso nome presenti nelle due cartelle (sfondo bianco dietro ai PNG di riferimento).
// Se gli insiemi di nomi differiscono è un errore: un confronto che salta fotogrammi non vale nulla.
export async function confrontaCartelle(nostra, riferimento) {
  const ffmpeg = await trovaFfmpeg();
  if (!ffmpeg) throw new Error('FFmpeg non trovato: esegui npm run strumenti');
  const a = elencoPng(nostra);
  const b = elencoPng(riferimento);
  const solaA = a.filter((f) => !b.includes(f));
  const solaB = b.filter((f) => !a.includes(f));
  if (solaA.length || solaB.length) {
    throw new Error(
      `Le cartelle non contengono gli stessi fotogrammi.\n` +
      `Mancanti in ${riferimento}: ${solaA.join(', ') || 'nessuno'}\n` +
      `Mancanti in ${nostra}: ${solaB.join(', ') || 'nessuno'}`,
    );
  }
  if (!a.length) throw new Error(`Nessun PNG da confrontare in ${nostra}`);

  const valori = new Array(a.length);
  let prossimo = 0;
  const operaio = async () => {
    while (prossimo < a.length) {
      const i = prossimo++;
      valori[i] = await ssimDi(ffmpeg, path.join(nostra, a[i]), path.join(riferimento, a[i]));
    }
  };
  await Promise.all(Array.from({ length: Math.min(PARALLELISMO, a.length) }, operaio));

  let iMin = 0;
  valori.forEach((v, i) => { if (v < valori[iMin]) iMin = i; });
  return {
    medio: valori.reduce((s, v) => s + v, 0) / valori.length,
    minimo: valori[iMin],
    fotogrammaMinimo: a[iMin],
  };
}

// Soglie SSIM minime per tipo di caso, per piattaforma.
// win32: valori NON ancora misurati, per ora uguali a quelli darwin; si misurano nel Task 6
// (minimo assoluto accettabile: 0.97).
const SOGLIE = {
  darwin: { shotcraft: 0.999, mosso: 0.996, elite: 0.995 },
  win32: { shotcraft: 0.999, mosso: 0.996, elite: 0.995 },
};

export function soglia(caso) {
  const tabella = SOGLIE[process.platform] ?? SOGLIE.darwin;
  if (!(caso in tabella)) throw new Error(`Caso di soglia sconosciuto: ${caso}`);
  return tabella[caso];
}
