// Cattura nel canvas (in prova, ramo nuova-cattura): Chrome disegna la scena dentro un <canvas> (HTML-in-Canvas,
// drawElementImage) e la codifica in H.264 nella pagina (WebCodecs); FFmpeg mette solo i pezzi di flusso nell'MP4.
// Sostituisce, nei video, lo screenshot di ogni fotogramma. Si accende con `cattura: 'canvas'`, --cattura canvas oppure
// OS_ENGINE_CATTURA=canvas; il predefinito resta 'screenshot'.
// - Chrome: serve la 157 o successiva (nella 149 del motore la funzione è incompleta e perde pezzi di scena). In prova si
//   usa il Google Chrome installato sul computer, con un profilo temporaneo, oppure OS_ENGINE_CHROME_CANVAS.
// - Lavoro per blocchi di 2 s: ogni blocco è un encoder nuovo e comincia con un fotogramma chiave, così le schede
//   lavorano in parallelo su blocchi diversi e i flussi si accodano in ordine senza ricodificare.
// - Controllo: prima del render alcuni fotogrammi si disegnano nei due modi (canvas e screenshot, stesso Chrome) e si
//   confrontano. Si prova prima col disegno alla scheda grafica; se una scena non lo regge, col disegno al processore.
//   Se nemmeno quello va, o la cattura si rompe, renderVideo rifà il video con gli screenshot (render.mjs).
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
// Col mosso un fotogramma può costare secondi e i video sono corti: blocchi più piccoli (almeno due per scheda, mai sotto
// gli 8 fotogrammi), altrimenti lavorerebbero solo poche schede. Senza mosso no: ogni fotogramma chiave in più pesa.
export function dividiInBlocchi(da, a, fps, { mosso = false, schede = 1 } = {}) {
  const interi = Math.max(1, Math.round(2 * fps));
  const passo = mosso ? Math.min(interi, Math.max(8, Math.ceil((a - da) / (2 * schede)))) : interi;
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

// SPS e PPS (tipi 7 e 8) distinti di un flusso Annex B, in esadecimale (l'encoder li ripete a ogni fotogramma chiave). L'MP4 tiene solo quelli del primo blocco: un blocco con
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
  return [...new Set(trovate)].join(' ');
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

// I due fotogrammi si confrontano rimpiccioliti a COLONNE colonne (ogni punto è la media di 12×12 px a 1080p) e poi a
// zone di 4×4 punti (48×48 px). Il testo in prospettiva nel canvas è più nitido che nello screenshot: cambia i punti ma
// non le zone, dove le differenze si compensano. Misure sulla scena Drone (28/12/2026), dettaglio / zona:
// disegno giusto al massimo 26 / 12; riempimento a sfumatura mancante almeno 32 / 23; etichetta di 100×30 px mancante 37.
// Limite noto: una riga di testo grigio chiaro mancante (15 / 3) non si distingue dal testo più nitido.
const COLONNE = 160;
const PUNTI_ZONA = 4;
const AMMESSO = { dettaglio: 31, zona: 17 };
export function miniatura(jpeg, { larghezza, altezza }) {
  const righe = Math.max(1, Math.round((COLONNE * altezza) / larghezza));
  return ffmpeg(['-f', 'mjpeg', '-i', '-', '-frames:v', '1', '-vf', `scale=${COLONNE}:${righe}:flags=area,format=rgb24`, '-f', 'rawvideo', '-'], { ingresso: jpeg });
}

// Confronta due miniature: { dettaglio, zona, uguali }, differenze massime (0-255) tra i punti e tra le medie delle zone.
export function confrontaDisegni(a, b) {
  if (a.length !== b.length) throw new Error(`immagini di dimensioni diverse (${a.length} e ${b.length} byte)`);
  const righe = a.length / 3 / COLONNE;
  let dettaglio = 0;
  let zona = 0;
  for (let y0 = 0; y0 < righe; y0 += PUNTI_ZONA) {
    for (let x0 = 0; x0 < COLONNE; x0 += PUNTI_ZONA) {
      for (let canale = 0; canale < 3; canale++) {
        let somma = 0;
        let punti = 0;
        for (let y = y0; y < Math.min(righe, y0 + PUNTI_ZONA); y++) {
          for (let x = x0; x < x0 + PUNTI_ZONA; x++) {
            const i = (y * COLONNE + x) * 3 + canale;
            const d = a[i] - b[i];
            dettaglio = Math.max(dettaglio, Math.abs(d));
            somma += d;
            punti++;
          }
        }
        zona = Math.max(zona, Math.round(Math.abs(somma / punti)));
      }
    }
  }
  return { dettaglio, zona, uguali: dettaglio <= AMMESSO.dettaglio && zona <= AMMESSO.zona };
}

// ---------- Nella pagina ----------
// Funzione eseguita nella pagina (arriva a Chrome come testo: non può usare nulla di questo file).
// Sposta la scena dentro un canvas e crea window.__canvas, i comandi usati dal render.
/* global window, document, getComputedStyle, VideoEncoder, VideoFrame, performance */
function nellaPagina({ scala, disegno }) {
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
  // disegno 'scheda': veloce, ma con la scheda grafica (motore Graphite) Chrome 159 su Mac Intel perde i riempimenti a
  // sfumatura di alcuni tracciati SVG in prospettiva (scena Drone, 28/12/2026): quelle scene si riconoscono
  // (sfumaturaIn3D) e passano a 'processore', cioè willReadFrequently. Spegnere Graphite non è un'alternativa: sul Mac
  // spegne tutta la scheda, anche per la codifica del video.
  const conScheda = disegno === 'scheda';
  const ctx = canvas.getContext('2d', { alpha: false, willReadFrequently: !conScheda });
  const sfumaturaIn3D = () => [...radice.querySelectorAll('linearGradient, radialGradient')].some((g) => {
    for (let e = g.closest('svg'); e && e !== radice; e = e.parentElement) if (getComputedStyle(e).transform.startsWith('matrix3d')) return true;
    return false;
  });
  // Perché questo fotogramma non va disegnato con la scheda, o null.
  const soloProcessore = (campioni) => (!conScheda ? null : campioni > 1 ? 'mosso' : sfumaturaIn3D() ? 'sfumatura SVG in un piano 3D' : null);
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
  const pixel = () => ctx.getImageData(0, 0, w, h).data;
  // Mosso: media dei campioni con numeri interi (somma a 16 bit: fino a 257 campioni da 255).
  let somma = null;
  const aggiungi = (i) => {
    const dati = pixel();
    somma ??= new Uint16Array(dati.length);
    if (i === 0) somma.set(dati);
    else for (let k = 0; k < dati.length; k++) somma[k] += dati[k];
  };
  const media = (n) => {
    const meta = n >> 1;
    for (let k = 0; k < somma.length; k++) somma[k] = (somma[k] + meta) / n;
    return somma;
  };

  // Da RGB a YUV 4:2:0 BT.709 a gamma limitata, con coefficienti interi (per 65536). Lo si fa qui perché Chrome, per un
  // canvas nella memoria del processore, usa la matrice BT.601: il rosso #E30613 diventava 240,0,4 (28/12/2026).
  const larghezzaC = w >> 1;
  const yuv = new Uint8Array(w * h + 2 * larghezzaC * (h >> 1));
  const inYuv = (p) => {
    let y = 0;
    for (let k = 0; y < w * h; k += 4) yuv[y++] = (11966 * p[k] + 40254 * p[k + 1] + 4064 * p[k + 2] + 1081344) >> 16;
    let u = w * h;
    let v = u + larghezzaC * (h >> 1);
    const riga = w * 4;
    for (let r = 0; r < h; r += 2) {
      for (let k = r * riga; k < (r + 1) * riga; k += 8) {
        const R = p[k] + p[k + 4] + p[k + riga] + p[k + riga + 4];
        const G = p[k + 1] + p[k + 5] + p[k + riga + 1] + p[k + riga + 5];
        const B = p[k + 2] + p[k + 6] + p[k + riga + 2] + p[k + riga + 6];
        yuv[u++] = (-6596 * R - 22188 * G + 28784 * B + 33685504) >> 18;
        yuv[v++] = (28784 * R - 26145 * G - 2639 * B + 33685504) >> 18;
      }
    }
    return yuv;
  };
  const BT709 = { matrix: 'bt709', primaries: 'bt709', transfer: 'bt709', fullRange: false };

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
    // Il primo campione del fotogramma, in JPEG base64, per il controllo; e quanti campioni avrebbe.
    immagine: (f) => conEsito(async () => {
      const campioni = await vai(f, 0);
      const motivo = soloProcessore(campioni);
      if (motivo) return { soloProcessore: motivo };
      await dipingi();
      return { campioni, jpeg: canvas.toDataURL('image/jpeg', 0.95).split(',')[1] };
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
      const motivo = soloProcessore(n);
      if (motivo) return { soloProcessore: motivo };
      await misura('cattura', dipingi);
      let dati;
      if (n > 1) {
        if (n > 257) throw new Error(`troppi campioni di mosso: ${n}`);
        await misura('media', () => aggiungi(0));
        for (let i = 1; i < n; i++) {
          await vai(f, i, n);
          await misura('cattura', dipingi);
          await misura('media', () => aggiungi(i));
        }
        dati = await misura('media', () => media(n));
      } else if (!conScheda) dati = await misura('cattura', pixel);
      await misura('codifica', async () => {
        const tempi = { timestamp: Math.round(((f - blocco.da) * 1e6) / fps), duration: Math.round(1e6 / fps) };
        // dalla scheda la conversione in BT.709 di Chrome è giusta
        const quadro = conScheda ? new VideoFrame(canvas, tempi) : new VideoFrame(inYuv(dati), { format: 'I420', codedWidth: w, codedHeight: h, colorSpace: BT709, ...tempi });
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
