// Cattura nel canvas (in prova, ramo nuova-cattura): Chrome disegna la scena dentro un <canvas> (HTML-in-Canvas,
// drawElementImage) e la codifica in H.264 nella pagina (WebCodecs); FFmpeg mette solo i pezzi di flusso nell'MP4.
// Sostituisce, nei video, lo screenshot di ogni fotogramma. Si accende con `cattura: 'canvas'`, --cattura canvas oppure
// OS_ENGINE_CATTURA=canvas; il predefinito resta 'screenshot'.
// - Chrome: serve la 157 o successiva (nella 149 del motore la funzione è incompleta e perde pezzi di scena). In prova si
//   usa il Google Chrome installato sul computer, con un profilo temporaneo, oppure OS_ENGINE_CHROME_CANVAS.
// - Lavoro per blocchi di 2 s: ogni blocco è un encoder nuovo e comincia con un fotogramma chiave, così le schede
//   lavorano in parallelo su blocchi diversi e i flussi si accodano in ordine senza ricodificare.
// - Controllo: prima del render alcuni fotogrammi si disegnano nei due modi (canvas e screenshot, stesso Chrome) e si
//   confrontano. Se il controllo o la cattura falliscono, renderVideo rifà il video con gli screenshot (render.mjs).
import fs from 'node:fs';
import path from 'node:path';
import { avviaChrome } from './chrome.mjs';
import { ffmpeg } from './ffmpeg.mjs';
import { PREDEFINITI } from './parallelo.mjs';

const METODI = ['screenshot', 'canvas'];
export const VERSIONE_MINIMA = 157;

// `valore`: opzione `cattura` del render o OS_ENGINE_CATTURA.
export function modoCattura(valore = process.env.OS_ENGINE_CATTURA) {
  if (valore === undefined || valore === null || valore === '') return 'screenshot';
  if (!METODI.includes(valore)) throw new Error(`cattura (o OS_ENGINE_CATTURA) accetta solo "screenshot" o "canvas": ${JSON.stringify(valore)}`);
  return valore;
}

// ---------- Chrome ----------
// OS_ENGINE_CHROME_CANVAS (anche se non esiste: l'errore lo dice), altrimenti il Google Chrome installato, altrimenti null.
export function percorsoChromeCanvas() {
  if (process.env.OS_ENGINE_CHROME_CANVAS) return process.env.OS_ENGINE_CHROME_CANVAS;
  const candidati = process.platform === 'win32'
    ? [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA].filter(Boolean).map((d) => path.join(d, 'Google', 'Chrome', 'Application', 'chrome.exe'))
    : ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
  return candidati.find((c) => fs.existsSync(c)) ?? null;
}

// `browser`: campo Browser di /json/version, es. 'Chrome/159.0.8154.113' o 'HeadlessChrome/149.0.7790.0'.
export const adattaAlCanvas = (browser) => Number(/Chrome\/(\d+)\./.exec(browser)?.[1] ?? 0) >= VERSIONE_MINIMA;

// Come avviaChrome, con il Chrome della cattura nel canvas: senza finestra e senza servizi in sottofondo.
const FLAG = ['--headless=new', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--disable-extensions', '--disable-default-apps'];
export async function avviaChromeCanvas({ flagAggiuntivi = [], ...opzioni } = {}) {
  const eseguibile = percorsoChromeCanvas();
  if (!eseguibile || !fs.existsSync(eseguibile)) {
    throw new Error(`Google Chrome non trovato${eseguibile ? ` in ${eseguibile}` : ''}: la cattura nel canvas usa quello installato (${VERSIONE_MINIMA} o successivo)`);
  }
  return avviaChrome({ ...opzioni, eseguibile, flagAggiuntivi: [...FLAG, ...flagAggiuntivi] });
}

// Schede e processi: quelli del chiamante, altrimenti 2 processi e una scheda ogni 2 core, al massimo 8 (misura sul Mac
// i9 a 16 core logici, 28/12/2026: 2×8 la più veloce). La prova del PC vale per gli screenshot, non per il canvas.
export function paralleloCanvas({ schede, processi } = {}, { coreLogici, sottoTest = Boolean(process.env.NODE_TEST_CONTEXT) }) {
  let r;
  if (schede != null || processi != null) r = { schede: schede ?? PREDEFINITI.schede, processi: processi ?? PREDEFINITI.processi, origine: 'chiamante' };
  else if (sottoTest) r = { ...PREDEFINITI, origine: 'predefinito' };
  else r = { processi: 2, schede: Math.max(2, Math.min(8, Math.floor(coreLogici / 2))), origine: 'canvas' };
  return { ...r, processi: Math.min(r.processi, r.schede) };
}

// ---------- Blocchi e codifica ----------
// Blocchi [da, a) di 2 s: la stessa distanza tra fotogrammi chiave della codifica con FFmpeg (codificatoreH264).
export function dividiInBlocchi(da, a, fps) {
  const passo = Math.max(1, Math.round(2 * fps));
  const blocchi = [];
  for (let x = da; x < a; x += passo) blocchi.push({ da: x, a: Math.min(a, x + passo) });
  return blocchi;
}

// Livello H.264 (due cifre esadecimali del codec, es. avc1.6400xx) più basso che regge dimensioni e fps:
// [livello, macroblocchi al secondo, macroblocchi per fotogramma] dalla tabella A-1 dello standard.
const LIVELLI = [['1f', 108000, 3600], ['28', 245760, 8192], ['2a', 522240, 8704], ['32', 589824, 22080], ['33', 983040, 36864], ['34', 2073600, 36864]];
export function livelloH264(larghezza, altezza, fps) {
  const mb = Math.ceil(larghezza / 16) * Math.ceil(altezza / 16);
  const livello = LIVELLI.find(([, alSecondo, perFotogramma]) => mb <= perFotogramma && mb * fps <= alSecondo);
  if (!livello) throw new Error(`Video troppo grande per H.264: ${larghezza}×${altezza} a ${fps} fps`);
  return livello[0];
}

// SPS e PPS (tipi 7 e 8) di un flusso Annex B, in esadecimale. L'MP4 tiene solo quelli del primo blocco: un blocco con
// parametri diversi (un'altra scheda passata all'encoder software) darebbe un tratto di video rovinato.
export function intestazioni(flusso) {
  const trovate = [];
  let inizio = -1;
  const chiudi = (fine) => {
    if (inizio < 0 || ![7, 8].includes(flusso[inizio] & 0x1f)) return;
    while (fine > inizio && flusso[fine - 1] === 0) fine--; // zeri del codice d'inizio successivo
    trovate.push(flusso.subarray(inizio, fine).toString('hex'));
  };
  for (let i = flusso.indexOf('000001', 0, 'hex'); i >= 0; i = flusso.indexOf('000001', i + 3, 'hex')) {
    chiudi(i);
    inizio = i + 3;
  }
  chiudi(flusso.length);
  return trovate.join(' ');
}

// ---------- Controllo dei fotogrammi ----------
const UNO_OGNI_S = 10;
const CONTROLLI = { minimo: 6, massimo: 120 };

// Fotogrammi da controllare, distribuiti sui tratti [da, a) da disegnare.
export function fotogrammiDiControllo(tratti, fps) {
  const totale = tratti.reduce((n, t) => n + t.a - t.da, 0);
  const quanti = Math.min(totale, CONTROLLI.massimo, Math.max(CONTROLLI.minimo, Math.ceil(totale / fps / UNO_OGNI_S)));
  return Array.from({ length: quanti }, (_, i) => {
    let k = Math.floor(((i + 0.5) * totale) / quanti);
    for (const t of tratti) {
      if (k < t.a - t.da) return t.da + k;
      k -= t.a - t.da;
    }
  });
}

// I due fotogrammi si confrontano rimpiccioliti a LATO colonne: ogni punto è la media di una zona (12×12 px a 1080p).
// Così un bordo spostato di una frazione di pixel sparisce nella media e un pezzo di scena mancante resta ben visibile;
// l'SSIM dell'intero fotogramma fa il contrario (un testo piccolo mancante lo sposta di pochi millesimi).
const LATO = 160;
export const SCARTO_AMMESSO = 24;
export function miniatura(jpeg, { larghezza, altezza }) {
  const righe = Math.max(1, Math.round((LATO * altezza) / larghezza));
  return ffmpeg(['-f', 'mjpeg', '-i', '-', '-frames:v', '1', '-vf', `scale=${LATO}:${righe}:flags=area,format=rgb24`, '-f', 'rawvideo', '-'], { ingresso: jpeg });
}

// Differenza massima (0-255) tra due immagini grezze della stessa dimensione.
export function scartoMassimo(a, b) {
  if (a.length !== b.length) throw new Error(`immagini di dimensioni diverse (${a.length} e ${b.length} byte)`);
  let massimo = 0;
  for (let i = 0; i < a.length; i++) massimo = Math.max(massimo, Math.abs(a[i] - b[i]));
  return massimo;
}

// ---------- Nella pagina ----------
// Funzione eseguita nella pagina (arriva a Chrome come testo: non può usare nulla di questo file).
// Sposta la scena dentro un canvas e crea window.__canvas, i comandi usati dal render.
/* global window, document, OffscreenCanvas, VideoEncoder, VideoFrame, performance */
function nellaPagina({ scala }) {
  const radice = document.getElementById('radice');
  const { width, height, fps } = window.__info;
  const w = Math.round(width * scala);
  const h = Math.round(height * scala);
  const canvas = document.createElement('canvas');
  if (!('requestPaint' in canvas)) throw new Error('questo Chrome non ha HTML-in-Canvas');
  canvas.setAttribute('content', 'drawable');
  canvas.width = w;
  canvas.height = h;
  canvas.style.cssText = `display:block;width:${width}px;height:${height}px`;
  radice.parentNode.insertBefore(canvas, radice);
  canvas.appendChild(radice);
  radice.setAttribute('drawable', '');
  const ctx = canvas.getContext('2d', { alpha: false });
  const dipingi = () => new Promise((ok, ko) => {
    canvas.onpaint = () => {
      canvas.onpaint = null;
      try {
        ctx.reset();
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawElementImage(radice, 0, 0);
        ok();
      } catch (e) {
        ko(e);
      }
    };
    canvas.requestPaint();
  });
  // Mosso: media dei campioni in virgola mobile. I pesi sommano esattamente a 255/255: globalAlpha si arrotonda a 1/255.
  const somma = new OffscreenCanvas(w, h);
  const sx = somma.getContext('2d', { alpha: false, colorType: 'float16' });
  const peso = (i, n) => (Math.round(((i + 1) * 255) / n) - Math.round((i * 255) / n)) / 255;
  const aggiungi = (i, n) => {
    if (i === 0) {
      sx.globalCompositeOperation = 'copy';
      sx.globalAlpha = 1;
      sx.fillStyle = '#000';
      sx.fillRect(0, 0, w, h);
      sx.globalCompositeOperation = 'lighter';
    }
    sx.globalAlpha = peso(i, n);
    sx.drawImage(canvas, 0, 0);
  };

  let config;
  let blocco;
  const ms = { disegno: 0, cattura: 0, media: 0, codifica: 0 };
  const misura = async (chiave, fn) => {
    const t = performance.now();
    try {
      return await fn();
    } finally {
      ms[chiave] += performance.now() - t;
    }
  };
  // Errore della scena (non della cattura): torna come dato, il render non deve riprovare con gli screenshot.
  class ErroreScena extends Error {}
  const vai = (f, campione, campioni) => misura('disegno', async () => {
    try {
      return await window.__vai(f, 0, campione, campioni);
    } catch (e) {
      throw new ErroreScena(e instanceof Error ? e.message : String(e));
    }
  });
  const conEsito = async (fn) => {
    try {
      return await fn();
    } catch (e) {
      if (e instanceof ErroreScena) return { erroreScena: e.message };
      throw e;
    }
  };

  window.__canvas = {
    // Prima configurazione accettata: encoder della scheda, poi quello che Chrome preferisce; profilo High, Main, Baseline.
    async scegliCodifica({ livello, bitrate }) {
      for (const hardwareAcceleration of ['prefer-hardware', 'no-preference']) {
        for (const profilo of ['6400', '4d00', '42e0']) {
          const c = { codec: `avc1.${profilo}${livello}`, width: w, height: h, bitrate, framerate: fps, avc: { format: 'annexb' }, latencyMode: 'quality', hardwareAcceleration };
          if ((await VideoEncoder.isConfigSupported(c)).supported) return c;
        }
      }
      throw new Error(`nessun encoder H.264 in Chrome per ${w}×${h} a ${fps} fps`);
    },
    usaCodifica(c) { config = c; },
    // Il primo campione del fotogramma, in JPEG base64, per il controllo.
    immagine: (f) => conEsito(async () => {
      await vai(f, 0);
      await dipingi();
      return { jpeg: canvas.toDataURL('image/jpeg', 0.95).split(',')[1] };
    }),
    apriBlocco(da) {
      const b = { da, pezzi: [], errore: null };
      b.encoder = new VideoEncoder({
        output: (pezzo) => {
          const dati = new Uint8Array(pezzo.byteLength);
          pezzo.copyTo(dati);
          b.pezzi.push(dati);
        },
        error: (e) => { b.errore = e; },
      });
      b.encoder.configure(config);
      blocco = b;
    },
    // Disegna e codifica il fotogramma f del blocco aperto; restituisce quanti campioni ha avuto.
    fotogramma: (f) => conEsito(async () => {
      const n = await vai(f, 0);
      await misura('cattura', dipingi);
      if (n > 1) {
        await misura('media', () => aggiungi(0, n));
        for (let i = 1; i < n; i++) {
          await vai(f, i, n);
          await misura('cattura', dipingi);
          await misura('media', () => aggiungi(i, n));
        }
      }
      await misura('codifica', async () => {
        const quadro = new VideoFrame(n > 1 ? somma : canvas, { timestamp: Math.round(((f - blocco.da) * 1e6) / fps), duration: Math.round(1e6 / fps) });
        while (blocco.encoder.encodeQueueSize > 4 && !blocco.errore) await new Promise((r) => setTimeout(r, 1));
        if (blocco.errore) throw blocco.errore;
        blocco.encoder.encode(quadro, { keyFrame: f === blocco.da });
        quadro.close();
      });
      return { campioni: n };
    }),
    // Flusso H.264 (Annex B) del blocco, in base64, e i tempi dall'ultima chiamata.
    async chiudiBlocco() {
      await misura('codifica', () => blocco.encoder.flush());
      blocco.encoder.close();
      if (blocco.errore) throw blocco.errore;
      let testo = '';
      for (const p of blocco.pezzi) for (let i = 0; i < p.length; i += 0x8000) testo += String.fromCharCode.apply(null, p.subarray(i, i + 0x8000));
      const tempi = { ...ms };
      for (const k of Object.keys(ms)) ms[k] = 0;
      return { h264: btoa(testo), quanti: blocco.pezzi.length, tempi };
    },
  };
}
export const espressionePrepara = (dati) => `(${nellaPagina.toString()})(${JSON.stringify(dati)})`;
