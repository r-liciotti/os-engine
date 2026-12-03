// Strumento di test: confronto SSIM tra cartelle di fotogrammi PNG con FFmpeg.
// FFmpeg serve SOLO ai test (non fa parte del motore): vedi trovaFfmpeg per l'ordine di scelta.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { cartellaStrumenti, eseguibile } from '../render/strumenti.mjs';

const PARALLELISMO = 8;
// Entrambe le immagini vengono composte su bianco: così un PNG trasparente (riferimento o nostro) si confronta alla pari.
const SU_BIANCO = (i, o) => `[${i}]format=rgba,split[${o}x][${o}y];[${o}y]drawbox=t=fill:c=white[${o}w];[${o}w][${o}x]overlay[${o}]`;
const FILTRO = `${SU_BIANCO(0, 'n')};${SU_BIANCO(1, 'r')};[n][r]ssim`;

function funziona(comando) {
  return new Promise((risolvi) => {
    const p = spawn(comando, ['-version'], { stdio: 'ignore' });
    p.on('error', () => risolvi(false));
    p.on('close', (codice) => risolvi(codice === 0));
  });
}

// Ordine: OS_ENGINE_FFMPEG_TEST; <cartellaStrumenti>/ffmpeg/bin/ffmpeg[.exe]; ffmpeg dal PATH.
// Restituisce il percorso/comando, oppure null se non ce n'è nessuno.
export async function trovaFfmpeg() {
  const candidati = [];
  if (process.env.OS_ENGINE_FFMPEG_TEST) candidati.push(process.env.OS_ENGINE_FFMPEG_TEST);
  const scaricato = path.join(cartellaStrumenti(), 'ffmpeg', 'bin', eseguibile('ffmpeg'));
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
    valori: Object.fromEntries(a.map((nome, i) => [nome, valori[i]])), // SSIM di ogni fotogramma, per nome del file
  };
}

// Soglie SSIM minime per caso, per piattaforma-architettura (vedi test/riferimenti/LEGGIMI.md).
// - darwin-x64: valori del piano. È la macchina su cui Remotion ha prodotto i riferimenti.
// - darwin-arm64 (macos-latest) e win32-x64 (windows-latest): minimo misurato nell'esecuzione pesante della CI
//   meno 0,005, arrotondato per difetto a 5 decimali, mai sotto 0,97 (sotto è un difetto da correggere, non una soglia).
// - elite: i riferimenti stanno nel progetto dei videocorsi, qui non si misura. Fuori da darwin-x64 si misura su una
//   macchina vera con il progetto (Task 10), con la stessa regola (minimo − 0,005); finché manca, soglia('elite') dà
//   errore invece di usare in silenzio il valore del Mac.
const NON_MISURATA = null;
const SOGLIE = {
  'darwin-x64': { shotcraft: 0.999, mosso: 0.996, elite: 0.995 },
  // run 46411756602: paper 0,99938, icone 0,99739, drone f0-f9 0,99436
  'darwin-arm64': { shotcraft: 0.99239, mosso: 0.98936, elite: NON_MISURATA },
  // run 46411756602: paper 0,99428, drone f0-f9 0,99439; run 46415244885: icone f0-f120 (vedi ESCLUSIONI) 0,99952.
  // shotcraft = min(0,99428, 0,99952) − 0,005
  // elite: PC Windows 11 vero (i9-11900H), os-engine 0.1.1, 44 fotogrammi: minimo 0,99378 (f01559), medio 0,99808
  'win32-x64': { shotcraft: 0.98928, mosso: 0.98939, elite: 0.98878 },
};

// Fotogrammi dei riferimenti esclusi dal confronto, per piattaforma e scena.
// win32-x64, icone: da f121 compaiono il marchio (Avenir Next) e poi il titolo a 132 px (-apple-system / SF Pro Display),
// font che esistono solo sul Mac dove sono stati fatti i riferimenti; su Windows Chrome usa Arial e le lettere sono
// diverse (SSIM fino a 0,967). Il motore non c'entra: si confrontano solo f0-f120. Misura (run 46415244885):
// f0-f120 tutti ≥ 0,99952 (f120 = 1,00000), da f121 0,99893 e poi giù fino a 0,96688 (f142).
const ESCLUSIONI = {
  'win32-x64': {
    icone: { daFotogramma: 121, motivo: 'testo in font di sistema Mac (Avenir Next, SF Pro Display) sostituiti da Arial su Windows' },
  },
};

export const piattaforma = () => `${process.platform}-${process.arch}`;

export function soglia(caso) {
  const p = piattaforma();
  const tabella = SOGLIE[p];
  if (!tabella) throw new Error(`Soglie SSIM non misurate per la piattaforma ${p} (misurate: ${Object.keys(SOGLIE).join(', ')})`);
  if (!(caso in tabella)) throw new Error(`Caso di soglia sconosciuto: ${caso}`);
  if (tabella[caso] === NON_MISURATA) throw new Error(`Soglia SSIM "${caso}" non ancora misurata su ${p}: si misura con i riferimenti del corso (Task 8)`);
  return tabella[caso];
}

// Soglie dei render con la scheda grafica (piani/2026-12-02-scheda-grafica-design.md §5.6): i pixel della scheda sono
// leggermente diversi da quelli del processore, su cui sono misurate le SOGLIE. Si misurano sul PC Windows di prova con
// NVIDIA e Intel (piani/prompt-prova-windows-scheda-soglie.md): minimo dei due − 0,005, come shotcraft qui sopra.
// Il 02/12, prima del motore con la grafica: icone senza f121+ 0,98690 (NVIDIA) e 0,98667 (Intel), drone 0,98618 e 0,98621.
const SOGLIE_SCHEDA = {
  // piani/risultati-windows-scheda-soglie.md (03/12, os-engine 0.3.0, i9-11900H): NVIDIA RTX 3050 Ti paper 0,992897,
  // icone f0-f120 0,986899, drone f0-f9 0,986185; Intel UHD paper 0,992899, icone 0,986672, drone 0,986210.
  // shotcraft = 0,986672 − 0,005; mosso = 0,986185 − 0,005 (arrotondate per difetto a 5 decimali).
  'win32-x64': { shotcraft: 0.98167, mosso: 0.98118 },
};
const CASI_SCHEDA = ['shotcraft', 'mosso'];

// Soglia con la scheda grafica, oppure null se non misurata (il test con la scheda salta, non fallisce).
export function sogliaScheda(caso, p = piattaforma()) {
  if (!CASI_SCHEDA.includes(caso)) throw new Error(`Caso di soglia sconosciuto: ${caso}`);
  return SOGLIE_SCHEDA[p]?.[caso] ?? null;
}

// Esclusione dei fotogrammi di una scena sulla piattaforma corrente: { daFotogramma, motivo } oppure null.
export function esclusione(scena) {
  return ESCLUSIONI[piattaforma()]?.[scena] ?? null;
}

// Dei fotogrammi dati, quelli da confrontare con i riferimenti sulla piattaforma corrente.
export function fotogrammiConfrontabili(scena, fotogrammi) {
  const e = esclusione(scena);
  return e ? fotogrammi.filter((f) => f < e.daFotogramma) : fotogrammi;
}
