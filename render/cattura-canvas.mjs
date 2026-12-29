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
//   I fotogrammi con facce girate o piani in profondità (3D del compositore) si prendono con uno screenshot e si codificano
//   insieme agli altri. Se nemmeno il disegno al processore va, o la cattura si rompe, renderVideo rifà il video con gli screenshot (render.mjs).
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import { avviaChrome } from './chrome.mjs';
import { ETICHETTE_BT709, ffmpeg, percorsoFfmpeg } from './ffmpeg.mjs';
import { PREDEFINITI } from './parallelo.mjs';

const METODI = ['screenshot', 'canvas'];
const QP_WINDOWS = 18; // sul corso Elite (Mac, 28/12/2026) SSIM 0,99958; 22: 0,99946; 26: 0,99923
export const VERSIONE_MINIMA = 157;
// Entra nella chiave della cache dei pezzi: si alza quando cambia ciò che questo modulo disegna (2: piani in 3D fotografati; 3: colori provati prima del render).
export const VERSIONE_DISEGNO = 3;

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
// Su Windows i profili di questo Chrome si riusano (perché: profiloRiusato in chrome.mjs); altrove sono nuovi a ogni render.
// OS_ENGINE_CANVAS_RIUSA: 1 o 0 per deciderlo a mano, nelle prove.
const riusaProfili = () => (process.env.OS_ENGINE_CANVAS_RIUSA ? process.env.OS_ENGINE_CANVAS_RIUSA === '1' : process.platform === 'win32');

export async function avviaChromeCanvas({ flagAggiuntivi = [], ...opzioni } = {}) {
  const eseguibile = percorsoChromeCanvas();
  if (!eseguibile || !fs.existsSync(eseguibile)) {
    throw new Error(`Google Chrome non trovato${eseguibile ? ` in ${eseguibile}` : ''}: la cattura nel canvas usa quello installato (${VERSIONE_MINIMA} o successivo)`);
  }
  return avviaChrome({ ...opzioni, eseguibile, riusa: riusaProfili(), flagAggiuntivi: [...FLAG, ...flagAggiuntivi] });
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
export const COLONNE = 160;
const PUNTI_ZONA = 4;
const AMMESSO = { dettaglio: 31, zona: 17 };
export function miniatura(jpeg, { larghezza, altezza }, colonne = COLONNE) {
  const righe = Math.max(1, Math.round((colonne * altezza) / larghezza));
  return ffmpeg(['-f', 'mjpeg', '-i', '-', '-frames:v', '1', '-vf', `scale=${colonne}:${righe}:flags=area,format=rgb24`, '-f', 'rawvideo', '-'], { ingresso: jpeg });
}

// Confronta due miniature: { dettaglio, zona, uguali }, differenze massime (0-255) tra i punti e tra le medie delle zone.
export function confrontaDisegni(a, b, colonne = COLONNE) {
  if (a.length !== b.length) throw new Error(`immagini di dimensioni diverse (${a.length} e ${b.length} byte)`);
  const righe = a.length / 3 / colonne;
  let dettaglio = 0;
  let zona = 0;
  for (let y0 = 0; y0 < righe; y0 += PUNTI_ZONA) {
    for (let x0 = 0; x0 < colonne; x0 += PUNTI_ZONA) {
      for (let canale = 0; canale < 3; canale++) {
        let somma = 0;
        let punti = 0;
        for (let y = y0; y < Math.min(righe, y0 + PUNTI_ZONA); y++) {
          for (let x = x0; x < x0 + PUNTI_ZONA; x++) {
            const i = (y * colonne + x) * 3 + canale;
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

// ---------- Controllo del video codificato ----------
// `confronti`: { dettaglio, zona } di ogni fotogramma controllato, video finito contro screenshot. Qui c'è anche la
// compressione, che in una dissolvenza arriva a 43 / 13 (promo, 28/12/2026): si tollera in pochi fotogrammi (uno su dieci,
// almeno uno). Un fotogramma oltre GRAVE invece è un difetto: attestato 125 / 12, gamma sbagliata su Windows 20 / 24.
const GRAVE = { dettaglio: 62, zona: 19 };
export function codificaFedele(confronti) {
  if (confronti.some((c) => c.dettaglio > GRAVE.dettaglio || c.zona > GRAVE.zona)) return false;
  const oltre = confronti.filter((c) => c.dettaglio > AMMESSO.dettaglio || c.zona > AMMESSO.zona).length;
  return oltre <= Math.max(1, Math.floor(confronti.length / 10));
}

// Prova dei colori: prima del render la pagina codifica queste tinte, a scacchi, e qui si rileggono dal flusso come farebbe
// un lettore (etichette del file comprese). `vie`: i modi di dare un fotogramma all'encoder, dal più veloce.
const TINTE = [[255, 255, 255], [240, 240, 240], [232, 232, 232], [128, 128, 128], [40, 40, 40], [20, 20, 20], [0, 0, 0], [227, 6, 19], [30, 60, 200], [30, 150, 50], [255, 212, 0], [91, 91, 214]];
const SCACCHI = { colonne: 4, righe: 3 };
export const COLORI = { tinte: TINTE, ...SCACCHI, limite: 6 };
export const vieColori = (disegno) => (disegno === 'scheda' ? ['diretta', 'compensata'] : ['propria']);

// Scarto massimo (0-255) tra le tinte e quelle rilette dal flusso H.264 della prova.
export function scartoColori(h264) {
  const etichettato = ffmpeg(['-f', 'h264', '-i', '-', '-c:v', 'copy', ...ETICHETTE_BT709, '-f', 'h264', '-'], { ingresso: h264 });
  const lato = 10; // punti per casella: si legge quello in mezzo, lontano dai bordi
  const px = ffmpeg(['-f', 'h264', '-i', '-', '-frames:v', '1', '-vf', `scale=${SCACCHI.colonne * lato}:${SCACCHI.righe * lato}:flags=area:in_color_matrix=bt709:in_range=tv,format=rgb24`, '-f', 'rawvideo', '-'], { ingresso: etichettato });
  let scarto = 0;
  TINTE.forEach((tinta, i) => {
    const x = (i % SCACCHI.colonne) * lato + lato / 2;
    const y = Math.floor(i / SCACCHI.colonne) * lato + lato / 2;
    tinta.forEach((v, c) => { scarto = Math.max(scarto, Math.abs(v - px[(y * SCACCHI.colonne * lato + x) * 3 + c])); });
  });
  return scarto;
}

// Colonne delle miniature per un video largo `larghezza`: punti di almeno 12 px, multipli di una zona. In un video piccolo
// punti più fitti misurerebbero la compressione dei bordi (4:2:0) o come li smussa la scheda, non i difetti: a 320 px, con
// punti da 2, un bordo in prospettiva di un pixel dava 32 su un PC Windows senza scheda (CI, 29/12/2026).
export const colonneConfronto = (larghezza) => Math.max(16, Math.min(COLONNE, PUNTI_ZONA * Math.floor(larghezza / (12 * PUNTI_ZONA))));

// Miniatura del fotogramma n di un MP4, confrontabile con quella di uno screenshot.
export async function miniaturaVideo(file, n, fps, { larghezza, altezza }, colonne = COLONNE) {
  const righe = Math.max(1, Math.round((colonne * altezza) / larghezza));
  const { stdout } = await promisify(execFile)(percorsoFfmpeg(), ['-hide_banner', '-v', 'error', '-ss', String(Math.max(0, (n - 0.5) / fps)), '-i', file, '-frames:v', '1',
    '-vf', `scale=${colonne}:${righe}:flags=area:in_color_matrix=bt709:in_range=tv,format=rgb24`, '-f', 'rawvideo', '-'], { encoding: 'buffer', maxBuffer: 2 ** 24, windowsHide: true });
  return stdout;
}

// Quantizzatore H.264 (QP: più basso, più fedele e pesante) oppure null per lavorare a bitrate. Su Windows il motore
// lavora già a qualità costante, e a bitrate i blocchi corti del mosso uscivano a un quinto di quello chiesto (28/12/2026).
export function quantizzatore(valore = process.env.OS_ENGINE_CANVAS_QP, sistema = process.platform) {
  if (valore === undefined || valore === '') return sistema === 'win32' ? QP_WINDOWS : null;
  const qp = Number(valore);
  if (!Number.isInteger(qp) || qp < 1 || qp > 51) throw new Error(`OS_ENGINE_CANVAS_QP accetta un intero da 1 a 51: ${JSON.stringify(valore)}`);
  return qp;
}

// ---------- Nella pagina ----------
// Funzione eseguita nella pagina (arriva a Chrome come testo: non può usare nulla di questo file).
// Sposta la scena dentro un canvas e crea window.__canvas, i comandi usati dal render.
/* global window, document, getComputedStyle, createImageBitmap, DOMMatrix, DOMPoint, VideoEncoder, VideoFrame, performance */
function nellaPagina({ scala, disegno, attese, colori, provaGamma }) {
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
  // Trasformazione in 3D: nella proprietà transform o in translate, rotate e scale.
  const e3D = (st) => st.transform.startsWith('matrix3d') || /\S\s+\S/.test(st.rotate) || /^\S+ \S+ \S+$/.test(st.translate) || /^\S+ \S+ \S+$/.test(st.scale);
  const inUnPiano3D = (e) => {
    for (; e && e !== radice; e = e.parentElement) if (e3D(getComputedStyle(e))) return true;
    return false;
  };
  const sfumaturaIn3D = () => [...radice.querySelectorAll('linearGradient, radialGradient')].some((g) => inUnPiano3D(g.closest('svg')));
  // Facce girate (backface-visibility: hidden) e ordine di profondità dei piani (preserve-3d) li risolve il compositore di
  // Chrome, che drawElementImage non usa: il canvas mostrerebbe il retro di una carta e i piani nell'ordine del documento
  // (corso Elite, scena S09, 28/12/2026). Il controllo a campione può non incontrarli, quindi si cercano in ogni fotogramma,
  // che si prende con uno screenshot (daFotografare). Gli altri effetti CSS provati quel giorno il canvas li disegna giusti.
  // L'eccezione, frequente (scena Drone): figli diretti tutti paralleli al loro contenitore e ognuno non più lontano del
  // precedente, visti da davanti. Lì l'ordine del documento è già quello di profondità. Ogni dubbio vale no.
  const sciolta = (st) => st.translate === 'none' && st.rotate === 'none' && st.scale === 'none' && ['0px', undefined].includes(st.transformOrigin.split(' ')[2]);
  const giaInOrdine = (e, st) => {
    const padre = e.parentElement;
    const stPadre = getComputedStyle(padre);
    if (stPadre.transformStyle === 'preserve-3d' || !sciolta(st)) return false;
    let z = 0;
    for (const figlio of e.children) {
      const s = getComputedStyle(figlio);
      if (s.transformStyle === 'preserve-3d' || !sciolta(s) || !['auto', '0'].includes(s.zIndex)) return false;
      const m = new DOMMatrix(s.transform);
      if (m.m13 || m.m23 || m.m14 || m.m24 || m.m34 || m.m43 < z) return false;
      z = m.m43;
    }
    // La camera nelle coordinate del contenitore: deve stare davanti al piano più vicino.
    const m = new DOMMatrix(st.transform);
    if (m.m14 || m.m24 || m.m34 || !m.is2D && Math.abs(m.m44 - 1) > 1e-6) return false;
    const inversa = m.inverse();
    if (stPadre.perspective === 'none') return inversa.m33 > 0.01;
    if (e.offsetParent !== padre) return false;
    const d = parseFloat(stPadre.perspective);
    const [px, py] = stPadre.perspectiveOrigin.split(' ').map(parseFloat);
    const [ox, oy] = st.transformOrigin.split(' ').map(parseFloat);
    const camera = inversa.transformPoint(new DOMPoint(px - padre.clientLeft - e.offsetLeft - ox, py - padre.clientTop - e.offsetTop - oy, d));
    return camera.z > z + d / 100;
  };
  const vuoleIlCompositore = () => {
    for (const e of radice.querySelectorAll('*:not(svg *)')) {
      const st = getComputedStyle(e);
      if (st.backfaceVisibility === 'hidden' && inUnPiano3D(e)) return true;
      if (st.transformStyle === 'preserve-3d' && [...e.children].some((figlio) => e3D(getComputedStyle(figlio))) && !giaInOrdine(e, st)) return true;
    }
    return false;
  };
  // Lo screenshot vuole la scena nella pagina, il disegno la vuole dentro il canvas.
  const inPagina = () => radice.parentNode !== canvas;
  const spostaInPagina = (si) => {
    if (si === inPagina()) return;
    if (si) canvas.before(radice);
    else canvas.appendChild(radice);
    canvas.style.display = si ? 'none' : 'block';
  };
  // Perché questo fotogramma non va disegnato con la scheda, o null. In uno screenshot le sfumature ci sono sempre.
  const soloProcessore = (campioni, fotografato) => (!conScheda ? null : campioni > 1 ? 'mosso' : !fotografato && sfumaturaIn3D() ? 'sfumatura SVG in un piano 3D' : null);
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
  const conversione = (piena) => {
    const [yr, yg, yb, y0] = piena ? [13933, 46871, 4732, 32768] : [11966, 40254, 4064, 1081344];
    const [ur, ug, vg, vb, m] = piena ? [-7509, -25259, -29763, -3005, 32768] : [-6596, -22188, -26145, -2639, 28784];
    return (p) => {
      let y = 0;
      for (let k = 0; y < w * h; k += 4) yuv[y++] = (yr * p[k] + yg * p[k + 1] + yb * p[k + 2] + y0) >> 16;
      let u = w * h;
      let v = u + larghezzaC * (h >> 1);
      const riga = w * 4;
      for (let r = 0; r < h; r += 2) {
        for (let k = r * riga; k < (r + 1) * riga; k += 8) {
          const R = p[k] + p[k + 4] + p[k + riga] + p[k + riga + 4];
          const G = p[k + 1] + p[k + 5] + p[k + riga + 1] + p[k + riga + 5];
          const B = p[k + 2] + p[k + 6] + p[k + riga + 2] + p[k + riga + 6];
          yuv[u++] = Math.min(255, (ur * R + ug * G + m * B + 33685504) >> 18);
          yuv[v++] = Math.min(255, (m * R + vg * G + vb * B + 33685504) >> 18);
        }
      }
      return yuv;
    };
  };
  const inYuv = conversione(false);
  const BT709 = { matrix: 'bt709', primaries: 'bt709', transfer: 'bt709', fullRange: false };

  const daYuv = (dati, tempi) => new VideoFrame(dati, { format: 'I420', codedWidth: w, codedHeight: h, colorSpace: BT709, ...tempi });

  // Fotogramma da un canvas della scheda: la conversione da RGB a YUV la fa Chrome. provaGamma (solo nei test) la fa
  // sbagliare come su Windows: valori a gamma piena in un video che dichiara quella limitata.
  const aGammaPiena = (c, tempi) => {
    const copia = new OffscreenCanvas(w, h).getContext('2d', { alpha: false, willReadFrequently: true });
    copia.drawImage(c, 0, 0);
    return daYuv(conversione(true)(copia.getImageData(0, 0, w, h).data), tempi);
  };
  const daCanvas = (c, tempi) => (provaGamma === 'piena' ? aGammaPiena(c, tempi) : new VideoFrame(c, tempi));
  let guasto = false; // 'piena-dopo': da quando i colori sono già stati provati sbaglia ogni via
  // Annulla in anticipo quell'errore, sulla scheda: colori tali che, convertiti a gamma piena, diano i valori giusti a
  // gamma limitata. Per ogni canale: 16 + 224/255·C − 5/255·Y, con Y la luminanza BT.709 (0-255).
  let compensatore;
  const compensa = (c) => {
    if (!compensatore) {
      const gl = new OffscreenCanvas(w, h).getContext('webgl2', { alpha: false, antialias: false });
      if (!gl) throw new Error('WebGL non disponibile');
      const programma = gl.createProgram();
      for (const [tipo, testo] of [
        [gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}'],
        [gl.FRAGMENT_SHADER, `#version 300 es\nprecision highp float;uniform sampler2D t;out vec4 o;void main(){vec3 c=texelFetch(t,ivec2(int(gl_FragCoord.x),${h - 1}-int(gl_FragCoord.y)),0).rgb;float y=dot(c,vec3(.2126,.7152,.0722));o=vec4((16.+224.*c-5.*y)/255.,1.);}`],
      ]) {
        const shader = gl.createShader(tipo);
        gl.shaderSource(shader, testo);
        gl.compileShader(shader);
        gl.attachShader(programma, shader);
      }
      gl.linkProgram(programma);
      if (!gl.getProgramParameter(programma, gl.LINK_STATUS)) throw new Error(`shader dei colori: ${gl.getProgramInfoLog(programma)}`);
      gl.useProgram(programma);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.viewport(0, 0, w, h);
      compensatore = gl;
    }
    const gl = compensatore;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return gl.canvas;
  };
  // Le vie (vieColori): 'diretta' e 'compensata' dalla scheda; 'propria' dai pixel in memoria, con inYuv.
  let via = conScheda ? 'diretta' : 'propria';
  const quadroDi = (c, dati, tempi, v = via) => {
    if (guasto) return aGammaPiena(c, tempi);
    return v === 'propria' ? daYuv(inYuv(dati), tempi) : daCanvas(v === 'compensata' ? compensa(c) : c, tempi);
  };

  let config;
  let qp = null;
  const comeCodificare = (keyFrame) => ({ keyFrame, ...(qp ? { avc: { quantizer: qp } } : {}) });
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
      return await window.__vai(f, inPagina() ? attese : 0, campione, campioni);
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

  // Codifica il fotogramma f del blocco aperto: `dati` sono i suoi pixel, o null se stanno nel canvas della scheda.
  const codifica = (f, dati) => misura('codifica', async () => {
    const tempi = { timestamp: Math.round(((f - blocco.da) * 1e6) / fps), duration: Math.round(1e6 / fps) };
    const quadro = quadroDi(canvas, dati, tempi);
    while (blocco.encoder.encodeQueueSize > 4 && !blocco.errore) await new Promise((r) => setTimeout(r, 1));
    if (blocco.errore) throw blocco.errore;
    blocco.encoder.encode(quadro, comeCodificare(f === blocco.da));
    quadro.close();
  });
  const troppi = (n) => { if (n > 257) throw new Error(`troppi campioni di mosso: ${n}`); };

  const inBase64 = (pezzi) => {
    let testo = '';
    for (const p of pezzi) for (let i = 0; i < p.length; i += 0x8000) testo += String.fromCharCode.apply(null, p.subarray(i, i + 0x8000));
    return btoa(testo);
  };

  window.__canvas = {
    // Prima configurazione accettata: encoder della scheda, poi quello che Chrome preferisce; profilo High, Main, Baseline.
    async scegliCodifica({ livello, bitrate, quantizzatore }) {
      for (const q of quantizzatore ? [quantizzatore, null] : [null]) {
        for (const hardwareAcceleration of ['prefer-hardware', 'no-preference']) {
          for (const profilo of ['6400', '4d00', '42e0']) {
            const c = { codec: `avc1.${profilo}${livello}`, width: w, height: h, framerate: fps, avc: { format: 'annexb' }, latencyMode: 'quality', hardwareAcceleration, ...(q ? { bitrateMode: 'quantizer' } : { bitrate }) };
            if ((await VideoEncoder.isConfigSupported(c)).supported) return { config: c, qp: q };
          }
        }
      }
      throw new Error(`nessun encoder H.264 in Chrome per ${w}×${h} a ${fps} fps`);
    },
    usaCodifica(scelta) { ({ config, qp } = scelta); },
    // Le tinte di `colori` codificate per la via `v`: { h264 (base64), dichiarati (spazio colore secondo Chrome) }.
    async provaColori(v) {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const x = c.getContext('2d', { alpha: false, willReadFrequently: !conScheda });
      colori.tinte.forEach((t, i) => {
        x.fillStyle = `rgb(${t.join()})`;
        x.fillRect((w / colori.colonne) * (i % colori.colonne), (h / colori.righe) * Math.floor(i / colori.colonne), Math.ceil(w / colori.colonne), Math.ceil(h / colori.righe));
      });
      const pezzi = [];
      let dichiarati = null;
      let errore = null;
      const encoder = new VideoEncoder({
        output: (pezzo, dati) => {
          const b = new Uint8Array(pezzo.byteLength);
          pezzo.copyTo(b);
          pezzi.push(b);
          const s = dati?.decoderConfig?.colorSpace;
          if (s) dichiarati ??= { matrix: s.matrix, primaries: s.primaries, transfer: s.transfer, fullRange: s.fullRange };
        },
        error: (e) => { errore = e; },
      });
      encoder.configure(config);
      const quadro = quadroDi(c, conScheda ? null : x.getImageData(0, 0, w, h).data, { timestamp: 0, duration: Math.round(1e6 / fps) }, v);
      encoder.encode(quadro, comeCodificare(true));
      quadro.close();
      await encoder.flush();
      encoder.close();
      if (errore) throw errore;
      return { h264: inBase64(pezzi), dichiarati };
    },
    usaVia(v) {
      via = v;
      guasto = provaGamma === 'piena-dopo';
    },
    // Il primo campione del fotogramma, in JPEG base64, per il controllo; e quanti campioni avrebbe. Senza JPEG se nel video
    // sarà uno screenshot: non c'è niente da confrontare.
    immagine: (f) => conEsito(async () => {
      spostaInPagina(false);
      const campioni = await vai(f, 0);
      const daFotografare = vuoleIlCompositore();
      const motivo = soloProcessore(campioni, daFotografare);
      if (motivo) return { soloProcessore: motivo };
      if (daFotografare) return { campioni, daFotografare };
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
    // Disegna e codifica il fotogramma f del blocco aperto; restituisce quanti campioni ha avuto. Con daFotografare la scena
    // è nella pagina, pronta per lo screenshot del primo campione: il render lo passa a `fotografia`, campione per campione.
    fotogramma: (f) => conEsito(async () => {
      const n = await vai(f, 0);
      const daFotografare = vuoleIlCompositore();
      const motivo = soloProcessore(n, daFotografare);
      if (motivo) return { soloProcessore: motivo };
      troppi(n);
      const perLoScreenshot = async () => {
        if (!inPagina()) {
          spostaInPagina(true);
          await vai(f, 0); // di nuovo, con le attese che servono a uno screenshot
        }
        return { campioni: n, daFotografare: true };
      };
      if (daFotografare) return perLoScreenshot();
      spostaInPagina(false);
      await misura('cattura', dipingi);
      let dati = null;
      if (n > 1) {
        await misura('media', () => aggiungi(0));
        for (let i = 1; i < n; i++) {
          await vai(f, i, n);
          if (vuoleIlCompositore()) return perLoScreenshot(); // il fotogramma ricomincia dal primo campione
          await misura('cattura', dipingi);
          await misura('media', () => aggiungi(i));
        }
        dati = await misura('media', () => media(n));
      } else if (!conScheda) dati = await misura('cattura', pixel);
      await codifica(f, dati);
      return { campioni: n };
    }),
    // Riceve lo screenshot (JPEG base64) del campione i di n del fotogramma f; prepara il campione dopo o, se era l'ultimo,
    // codifica il fotogramma.
    fotografia: (f, i, n, jpeg) => conEsito(async () => {
      await misura('cattura', async () => {
        const foto = await createImageBitmap(new Blob([Uint8Array.from(atob(jpeg), (c) => c.charCodeAt(0))], { type: 'image/jpeg' }));
        if (foto.width !== w || foto.height !== h) throw new Error(`screenshot di ${foto.width}×${foto.height} invece di ${w}×${h}`);
        ctx.reset();
        ctx.drawImage(foto, 0, 0);
        foto.close();
      });
      if (n > 1) await misura('media', () => aggiungi(i));
      if (i + 1 < n) await vai(f, i + 1, n);
      else await codifica(f, n > 1 ? await misura('media', () => media(n)) : conScheda ? null : await misura('cattura', pixel));
      return {};
    }),
    // Flusso H.264 (Annex B) del blocco, in base64, e i tempi dall'ultima chiamata.
    async chiudiBlocco() {
      await misura('codifica', () => blocco.encoder.flush());
      blocco.encoder.close();
      if (blocco.errore) throw blocco.errore;
      const tempi = { ...ms };
      for (const k of Object.keys(ms)) ms[k] = 0;
      return { h264: inBase64(blocco.pezzi), quanti: blocco.pezzi.length, tempi };
    },
  };
}
export const espressionePrepara = (dati) => `(${nellaPagina.toString()})(${JSON.stringify(dati)})`;
