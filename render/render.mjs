#!/usr/bin/env node
// Render di una composizione: libreria (renderVideo, renderFotogrammi) e riga di comando (os-engine-render).
// Generalizza il prototipo prova-motore/render-veloce.mjs:
// - compila la pagina (compila.mjs) in una cartella temporanea del render;
// - N Chrome (processi) × M schede in tutto: ogni scheda prende il prossimo fotogramma libero da una coda comune;
// - mosso da otturatore: uno screenshot per campione e la loro media (PNG: png-media.mjs; JPEG: media-campioni.mjs);
// - fotogrammi PNG (renderFotogrammi, --frame): screenshot PNG senza perdita, i riferimenti dei test;
// - video: screenshot JPEG qualità 95 (circa un terzo del tempo del PNG), in ordine a FFmpeg (image2pipe, mjpeg)
//   che scrive <uscita senza estensione>.parziale<est>;
//   a fine render le tracce di window.__audio (raccolte da tutte le schede) si mixano nel file, che solo allora
//   prende il nome definitivo;
// - interruzione (SIGINT/SIGTERM) o errore: Chrome chiuso, FFmpeg fermato, parziali e cartella temporanea cancellati.
// - video per pezzi con cache (`pezzi` + `cache`, pezzi.mjs): il chiamante divide la composizione in pezzi [da, a)
//   contigui, ciascuno con un'impronta che risponde lui di cambiare quando cambiano i pixel del pezzo. La chiave in cache
//   è l'hash di impronta, da, a e di ciò che il motore sa da sé (contestoCache: versioni di motore, Chrome e FFmpeg,
//   sistema e sua versione, composizione, props, dimensioni, fps, durata, scala, argomenti dell'encoder). Si disegnano solo i pezzi mancanti, ognuno in
//   un MP4 senza audio con la codifica di sempre (<chiave>.parziale.mp4, rinominato dopo aver contato i fotogrammi) e un
//   .json con le tracce audio disegnate nei suoi fotogrammi; poi, controllato che tutti i pezzi abbiano i parametri del
//   flusso del primo (parametriFlusso), si uniscono senza ricodificare (concat, -c copy) e l'audio si mixa
//   come nel video intero. Un render alla volta per cartella (.blocco con il pid); dopo un render riuscito nella cache
//   restano solo i suoi pezzi. Chrome si avvia anche con tutti i pezzi in cache: servono durata e dimensioni.
// - cattura nel canvas (`cattura: 'canvas'`, cattura-canvas.mjs, in prova): le schede disegnano e codificano blocchi di 2 s
//   nella pagina, qui si accodano a FFmpeg che non ricodifica. Se non riesce il video si rifà con gli screenshot.
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  adattaAlCanvas, avviaChromeCanvas, codificaFedele, COLONNE, colonneVideo, COLORI, confrontaDisegni, dividiInBlocchi, espressionePrepara, fotogrammiDiControllo, intestazioni, livelloH264, miniatura, miniaturaVideo, modoCattura, quantizzatore, scartoColori, VERSIONE_DISEGNO, vieColori,
  paralleloCanvas, VERSIONE_MINIMA,
} from './cattura-canvas.mjs';
import { avviaChrome, pulisciOrfani } from './chrome.mjs';
import { compila } from './compila.mjs';
import { codificatoreH264, controllaMbit, ETICHETTE_BT709, ffmpeg, FILTRO_BT709, MBIT_MAC, percorsoFfmpeg, percorsoFfprobe, verificaLicenzaFfmpeg } from './ffmpeg.mjs';
import { mediaCampioni } from './media-campioni.mjs';
import { avviaConGrafica, chiamaDevTools, gradini, leggiNome, modoGrafica, schedeViste } from './grafica.mjs';
import { creaMedia } from './png-media.mjs';
import { improntaPc, scegliParallelo } from './parallelo.mjs';
import { ripulisciMessaggio, scriviRegistro } from './registro.mjs';
import { apriCache, chiavePezzo, controllaPezzi } from './pezzi.mjs';
import { controllaPriorita, eseguiConPriorita, processoVivo, rinomina, versioniStrumenti } from './strumenti.mjs';

const ATTESE_RAF = 1; // requestAnimationFrame da attendere dopo il disegno (come il prototipo)
const ATTESA_PAGINA_MIN_MS = 60000;
// Limite di ogni chiamata a Chrome (screenshot compreso): attesaS, altrimenti OS_ENGINE_ATTESA_S, altrimenti 300 s.
// Con più render in parallelo (gli agenti lo fanno) uno screenshot può restare in coda a lungo: 120 s non bastavano.
const ATTESA_PREDEFINITA_S = 300;

const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
// Scadenza che non tiene in vita il processo (per le attese con limite di tempo nella pulizia).
const scadenza = (ms) => new Promise((r) => setTimeout(r, ms).unref());

// ---------- Cartelle temporanee dei render: <tmp>/os-engine/render/<pid>-<n> ----------
const cartellaRender = () => path.join(os.tmpdir(), 'os-engine', 'render');
let contatore = 0;

// Prima il collegamento a public/: la cartella collegata (le risorse del corso) non si tocca mai. Se il collegamento
// c'è ma non si riesce a togliere, niente cancellazione ricorsiva (attraverserebbe la junction?): la cartella resta e
// la riprova il prossimo pulisciCartelleOrfane.
function cancellaCartella(dir) {
  try {
    fs.unlinkSync(path.join(dir, 'pagina', 'public'));
  } catch (e) {
    if (e.code !== 'ENOENT') return;
  }
  try {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  } catch {}
}

// Cartelle lasciate da render terminati senza pulizia (kill brusco): pid non più vivo.
function pulisciCartelleOrfane() {
  let nomi = [];
  try {
    nomi = fs.readdirSync(cartellaRender());
  } catch {}
  for (const nome of nomi) {
    const m = /^(\d+)-\d+$/.exec(nome);
    if (m && !processoVivo(Number(m[1]))) cancellaCartella(path.join(cartellaRender(), nome));
  }
}

function nuovaCartella() {
  fs.mkdirSync(cartellaRender(), { recursive: true });
  for (;;) {
    const dir = path.join(cartellaRender(), `${process.pid}-${++contatore}`);
    try {
      fs.mkdirSync(dir);
      return dir;
    } catch (e) {
      if (e.code !== 'EEXIST') throw e;
    }
  }
}

// ---------- Interruzione: SIGINT/SIGTERM fermano tutti i render in corso ----------
const attivi = new Set();
const SEGNALI = { SIGINT: 130, SIGTERM: 143 };

async function suSegnale(segnale) {
  // Se il programma che usa la libreria ha un suo gestore del segnale decide lui; altrimenti si esce come farebbe Node.
  const altriGestori = process.listenerCount(segnale) > 1;
  const render = [...attivi];
  for (const r of render) r.interrompi(Object.assign(new Error(`Render interrotto (${segnale})`), { interruzione: true }));
  // la pulizia vera (Chrome, FFmpeg, parziali) la fa il finally di ogni render
  await Promise.race([Promise.allSettled(render.map((r) => r.finito)), scadenza(15000)]);
  if (!altriGestori) process.exit(SEGNALI[segnale]);
}
const gestori = Object.fromEntries(Object.keys(SEGNALI).map((s) => [s, () => { suSegnale(s); }]));

function registra(render) {
  if (attivi.size === 0) for (const [s, g] of Object.entries(gestori)) process.on(s, g);
  attivi.add(render);
}

function deregistra(render) {
  attivi.delete(render);
  if (attivi.size === 0) for (const [s, g] of Object.entries(gestori)) process.off(s, g);
}

// ---------- DevTools ----------
async function connetti(urlWs, controllo) {
  const ws = new WebSocket(urlWs);
  await new Promise((r, j) => {
    ws.addEventListener('open', r, { once: true });
    ws.addEventListener('error', () => j(new Error(`DevTools non raggiungibile: ${urlWs}`)), { once: true });
  });
  let id = 0;
  const attese = new Map();
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    if (m.id && attese.has(m.id)) {
      attese.get(m.id)(m);
      attese.delete(m.id);
    }
    // la pagina è andata in crash: nessuna chiamata in corso avrà risposta (evento attivo solo con Inspector.enable)
    if (m.method === 'Inspector.targetCrashed') ws.close();
  });
  const chiusa = () => {
    for (const fn of attese.values()) fn({ error: { message: controllo.errore?.message ?? 'connessione con Chrome chiusa' } });
    attese.clear();
  };
  ws.addEventListener('close', chiusa);
  const cdp = (method, params = {}, ms = controllo.attesaMs) =>
    new Promise((r, j) => {
      if (controllo.errore) return j(controllo.errore);
      if (ws.readyState !== WebSocket.OPEN) return j(new Error('connessione con Chrome chiusa'));
      const n = ++id;
      const timer = setTimeout(() => {
        attese.delete(n);
        j(new Error(`${method}: nessuna risposta da Chrome in ${ms / 1000} s`));
      }, ms);
      attese.set(n, (m) => {
        clearTimeout(timer);
        if (controllo.errore) j(controllo.errore);
        else if (m.error) j(new Error(`${method}: ${m.error.message}`));
        else r(m.result);
      });
      ws.send(JSON.stringify({ id: n, method, params }));
    });
  const valuta = async (expr, ms) => {
    const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }, ms);
    if (r.exceptionDetails) {
      const d = r.exceptionDetails;
      throw new Error(d.exception?.description ?? d.exception?.value ?? d.text);
    }
    return r.result.value;
  };
  return { ws, cdp, valuta, chiudi: () => { try { ws.close(); } catch {} } };
}

// Nuova scheda con window.__RENDER = richiesta iniettato prima di ogni caricamento della pagina.
async function apriScheda(porta, controllo, richiesta) {
  const risposta = await fetch(`http://127.0.0.1:${porta}/json/new?about:blank`, { method: 'PUT' });
  const scheda = await risposta.json();
  return preparaScheda(await connetti(scheda.webSocketDebuggerUrl, controllo), controllo, richiesta);
}

// Come apriScheda, ma in una finestra sua: una scheda dietro un'altra della stessa finestra non si ridisegna, e la cattura
// nel canvas aspetta il ridisegno.
async function apriFinestra(porta, controllo, richiesta) {
  const { webSocketDebuggerUrl } = await (await fetch(`http://127.0.0.1:${porta}/json/version`)).json();
  const { targetId } = await chiamaDevTools(webSocketDebuggerUrl, 'Target.createTarget', { url: 'about:blank', newWindow: true, width: 1920, height: 1080 });
  const conn = await connetti(`ws://127.0.0.1:${porta}/devtools/page/${targetId}`, controllo);
  await conn.cdp('Inspector.enable');
  return preparaScheda(conn, controllo, richiesta);
}

async function preparaScheda(conn, controllo, richiesta) {
  controllo.connessioni.push(conn);
  await conn.cdp('Page.enable');
  await conn.cdp('Page.addScriptToEvaluateOnNewDocument', { source: `window.__RENDER = ${JSON.stringify(richiesta).replace(/</g, '\\u003c')};` });
  return conn;
}

// Carica la pagina nella scheda e attende window.__pronto (o window.__errore).
// Durante il caricamento la valutazione può fallire (pagina in navigazione) e si riprova; un render interrotto
// (controllo.errore) invece si ferma subito.
async function carica(conn, html, richiesta, controllo) {
  await conn.cdp('Page.navigate', { url: pathToFileURL(html).href });
  const attesaPagina = Math.max(ATTESA_PAGINA_MIN_MS, controllo.attesaMs);
  const fine = Date.now() + attesaPagina;
  for (;;) {
    if (controllo.errore) throw controllo.errore;
    const stato = await conn.valuta('window.__errore ? "errore" : window.__pronto === true ? "pronta" : ""').catch((e) => {
      if (controllo.errore) throw controllo.errore;
      return '';
    });
    if (stato === 'pronta') return;
    if (stato === 'errore') throw Object.assign(new Error(await conn.valuta('window.__errore')), { diScena: true });
    if (Date.now() > fine) throw new Error(`Pagina non pronta dopo ${attesaPagina / 1000} s: ${richiesta.composizione}`);
    await pausa(50);
  }
}

// ---------- Parametri ----------
function controllaNumero(nome, v, intero) {
  if (typeof v !== 'number' || !Number.isFinite(v) || v <= 0 || (intero && !Number.isInteger(v))) {
    throw new Error(`${nome} deve essere un numero ${intero ? 'intero ' : ''}maggiore di zero (valore: ${JSON.stringify(v)})`);
  }
}

// attesaS esplicito, altrimenti OS_ENGINE_ATTESA_S, altrimenti ATTESA_PREDEFINITA_S.
function attesaPredefinita() {
  const env = process.env.OS_ENGINE_ATTESA_S;
  if (env === undefined || env === '') return ATTESA_PREDEFINITA_S;
  const n = Number(env);
  if (!Number.isFinite(n) || n <= 0) throw new Error(`OS_ENGINE_ATTESA_S deve essere un numero di secondi maggiore di zero (valore: ${JSON.stringify(env)})`);
  return n;
}

// Schede e processi: quelli dati dal chiamante, altrimenti configurazione del PC o stima (parallelo.mjs); `fotogrammi`
// (renderFotogrammi): quanti fotogrammi servono.
// `grafica`: 'auto' o 'processore' (piani/2026-12-02-scheda-grafica-design.md §5.2), altrimenti OS_ENGINE_GRAFICA.
// `registro: false`: nessuna riga nel registro della macchina (la prova del PC scrive la sua).
function parametriComuni({ ingresso, composizione, props = {}, publicDir, scala = 1, schede, processi, attesaS, priorita = 'bassa', grafica, registro = true }, { fotogrammi } = {}) {
  if (!ingresso) throw new Error('ingresso mancante: il file delle scene che chiama registerRoot');
  if (!composizione || typeof composizione !== 'string') throw new Error('composizione mancante: l\'id di una <Composition>');
  if (props === null || typeof props !== 'object' || Array.isArray(props)) throw new Error('props deve essere un oggetto');
  controllaNumero('scala', scala, false);
  if (schede !== undefined) controllaNumero('schede', schede, true);
  if (processi !== undefined) controllaNumero('processi', processi, true);
  const parallelo = scegliParallelo({ schede, processi, fotogrammi });
  attesaS ??= attesaPredefinita();
  controllaNumero('attesaS', attesaS, false);
  controllaPriorita(priorita);
  const modo = modoGrafica(grafica ?? process.env.OS_ENGINE_GRAFICA);
  return {
    priorita,
    gradini: gradini({ modo }),
    // Registro solo fuori da node --test: i test non sporcano il registro dell'utente.
    registro: registro !== false && !process.env.NODE_TEST_CONTEXT,
    attesaMs: attesaS * 1000,
    ingresso: path.resolve(ingresso),
    composizione,
    props,
    publicDir: publicDir ? path.resolve(publicDir) : null,
    scala,
    schede: parallelo.schede,
    processi: parallelo.processi,
    parallelo,
  };
}

// ---------- Nucleo comune ----------
// Prepara il render (compilazione, Chrome, schede), poi esegue `lavoro(ctx)`. Tutto ciò che è stato aperto si chiude
// nel finally, anche dopo un errore o un'interruzione; `aPulizia` viene chiamata lì (es. cancellare i parziali).
// Qualità degli screenshot JPEG dei video: quella del drone confrontato a vista con il PNG (piani/2026-12-01-screenshot-jpeg-design.md).
const QUALITA_JPEG = 95;

// Sceglie come dare i colori all'encoder di Chrome (cattura-canvas.mjs): la prima via che li restituisce giusti.
async function provaColori(schede, disegno) {
  const scarti = {};
  for (const via of vieColori(disegno)) {
    const { h264, dichiarati } = await schede[0].valuta(`window.__canvas.provaColori(${JSON.stringify(via)})`);
    scarti[via] = scartoColori(Buffer.from(h264, 'base64'));
    if (scarti[via] > COLORI.limite) continue;
    await Promise.all(schede.map((s) => s.valuta(`window.__canvas.usaVia(${JSON.stringify(via)})`)));
    return { via, scarto: scarti[via], scarti, dichiarati };
  }
  throw Object.assign(new Error(`colori sbagliati nel video codificato da Chrome (${Object.entries(scarti).map(([v, n]) => `${v}: ${n}`).join(', ')})`), { provaProcessore: disegno === 'scheda' });
}

// `formato`: formato degli screenshot, 'png' (fotogrammi) o 'jpeg' (video).
// `tipo`: 'video' o 'fotogrammi', per il registro della macchina.
// `canvas`: cattura nel canvas; oggetto in cui si segna a che punto è ({ fase: 'cattura' | 'fatta' }) per chi deve decidere
// se rifare il video con gli screenshot. null: screenshot.
async function conRender(parametri, lavoro, aPulizia = () => {}, { formato = 'png', fotogrammi, tipo = 'fotogrammi', canvas = null, motivoRitorno = null } = {}) {
  const p = parametriComuni(parametri, { fotogrammi });
  if (canvas) {
    p.parallelo = paralleloCanvas(parametri, { coreLogici: os.cpus().length });
    p.schede = p.parallelo.schede;
    p.processi = p.parallelo.processi;
  }
  const cattura = { metodo: canvas ? 'canvas' : 'screenshot', ...(motivoRitorno ? { motivo: motivoRitorno } : {}) };
  const inizioRender = Date.now();
  let grafica = null;
  let viste = [];
  let esito = null;
  let erroreRender = null;
  let segnalaInterruzione;
  // interrotto: si risolve alla prima interruzione (errore o segnale), per svegliare chi aspetta.
  const controllo = { errore: null, connessioni: [], figli: new Set(), attesaMs: p.attesaMs, priorita: p.priorita, interrotto: new Promise((r) => { segnalaInterruzione = r; }) };
  let segnalaFine;
  const render = {
    finito: new Promise((r) => { segnalaFine = r; }),
    interrompi(errore) {
      if (controllo.errore) return;
      controllo.errore = errore;
      segnalaInterruzione();
      for (const figlio of controllo.figli) {
        try {
          figlio.kill('SIGKILL');
        } catch {}
      }
      for (const c of controllo.connessioni) c.chiudi();
    },
  };
  registra(render);
  // Tempi per fase e, per fotogramma, somme sulle schede (ms) di disegno, screenshot e media dei campioni (come il prototipo).
  const misure = { fasi: {}, disegnoMs: 0, screenshotMs: 0, mediaMs: 0 };
  let tFase = Date.now();
  const fase = (nome) => {
    misure.fasi[nome] = (Date.now() - tFase) / 1000;
    tFase = Date.now();
  };
  const chrome = [];
  let dir = null;
  try {
    await pulisciOrfani();
    pulisciCartelleOrfane();
    dir = nuovaCartella();
    const fermo = () => {
      if (controllo.errore) throw controllo.errore;
    };

    let publicDir = p.publicDir;
    if (!publicDir) {
      const vicino = path.join(process.cwd(), 'public');
      publicDir = fs.statSync(vicino, { throwIfNoEntry: false })?.isDirectory() ? vicino : path.join(dir, 'public-vuota');
      fs.mkdirSync(publicDir, { recursive: true });
    }
    const { html } = await compila({ ingresso: p.ingresso, publicDir, cartella: path.join(dir, 'pagina'), priorita: p.priorita });
    fermo();
    fase('compilazione');

    // Grafica a gradini (grafica.mjs): su Windows dedicata → integrata → processore, altrove come prima.
    if (canvas) canvas.fase = 'cattura';
    const avvio = await avviaConGrafica({ processi: p.processi, priorita: p.priorita, gradini: p.gradini, avvia: canvas ? avviaChromeCanvas : avviaChrome });
    chrome.push(...avvio.chrome);
    if (canvas) {
      cattura.chrome = (await (await fetch(`http://127.0.0.1:${chrome[0].porta}/json/version`)).json()).Browser;
      if (!adattaAlCanvas(cattura.chrome)) throw new Error(`${cattura.chrome}: per la cattura nel canvas serve la ${VERSIONE_MINIMA} o successiva`);
    }
    grafica = { ...avvio.grafica, cambiata: false };
    if (p.registro) viste = await schedeViste(chrome[0]);
    fermo();
    fase('avvio Chrome');

    const richiesta = { composizione: p.composizione, props: p.props };
    // La prima scheda legge le dimensioni; poi ogni scheda imposta le dimensioni e carica la pagina
    // (la prima la ricarica, così la scena si monta già alla dimensione giusta).
    const apri = canvas ? apriFinestra : apriScheda;
    const schede = await Promise.all(Array.from({ length: p.schede }, (_, i) => apri(chrome[i % chrome.length].porta, controllo, richiesta)));
    await carica(schede[0], html, richiesta, controllo);
    const info = await schede[0].valuta('window.__info');
    fermo();
    const caricaAlleDimensioni = async (s) => {
      await s.cdp('Emulation.setDeviceMetricsOverride', { width: info.width, height: info.height, deviceScaleFactor: p.scala, mobile: false });
      await carica(s, html, richiesta, controllo);
    };
    await Promise.all(schede.map(caricaAlleDimensioni));
    fermo();
    if (canvas) {
      cattura.fotografati = 0;
      cattura.disegno = grafica.tipo === 'scheda' ? canvas.disegno : 'processore';
      if (canvas.motivoDisegno) cattura.motivoDisegno = canvas.motivoDisegno;
      await Promise.all(schede.map((s) => s.valuta(espressionePrepara({ scala: p.scala, disegno: cattura.disegno, attese: ATTESE_RAF, colori: COLORI, provaGamma: process.env.OS_ENGINE_PROVA_GAMMA ?? null }))));
      // una sola scelta per tutte le schede: i blocchi si uniscono senza ricodificare
      const livello = livelloH264(Math.round(info.width * p.scala), Math.round(info.height * p.scala), info.fps);
      const scelta = await schede[0].valuta(`window.__canvas.scegliCodifica(${JSON.stringify({ livello, bitrate: Math.round(parametri.mbit * 1e6), quantizzatore: quantizzatore() })})`);
      await Promise.all(schede.map((s) => s.valuta(`window.__canvas.usaCodifica(${JSON.stringify(scelta)})`)));
      Object.assign(cattura, { codec: scelta.config.codec, encoder: scelta.config.hardwareAcceleration, ...(scelta.qp ? { qp: scelta.qp } : {}) });
      cattura.colori = await provaColori(schede, cattura.disegno);
      fermo();
    }
    fase('apertura schede');

    // Uno screenshot (PNG o JPEG) della composizione intera; con il mosso più screenshot mediati.
    const scatta = async (s, f) => {
      const { data } = await s.cdp('Page.captureScreenshot', {
        ...(formato === 'jpeg' ? { format: 'jpeg', quality: QUALITA_JPEG } : { format: 'png' }),
        optimizeForSpeed: true,
        clip: { x: 0, y: 0, width: info.width, height: info.height, scale: 1 },
      }).catch((e) => {
        throw controllo.errore ?? new Error(`Fotogramma ${f} di "${p.composizione}": ${e.message}`);
      });
      return Buffer.from(data, 'base64');
    };
    const conFotogramma = (s, f, espressione) =>
      s.valuta(espressione).catch(async (e) => {
        if (controllo.errore) throw controllo.errore;
        // Se la chiamata è scaduta con dei delayRender aperti, l'errore li nomina.
        const aperti = await s.valuta('window.__ritardiAperti?.() ?? []', 2000).catch(() => []);
        const causa = aperti.length ? `delayRender non chiuso: ${aperti.join(', ')}` : e.message;
        throw Object.assign(new Error(`Fotogramma ${f} di "${p.composizione}": ${causa}`), { diScena: aperti.length > 0 });
      });
    const vai = (s, f, campione, campioni) => conFotogramma(s, f, `window.__vai(${f}, ${ATTESE_RAF}, ${campione}${campioni ? `, ${campioni}` : ''})`);
    // Comando di window.__canvas su un fotogramma; un errore della scena arriva come dato (cattura-canvas.mjs).
    const nelCanvas = async (s, f, comando, ...altri) => {
      const r = await conFotogramma(s, f, `window.__canvas.${comando}(${[f, ...altri].map((v) => JSON.stringify(v)).join(', ')})`);
      if (r.erroreScena) throw Object.assign(new Error(`Fotogramma ${f} di "${p.composizione}": ${r.erroreScena}`), { diScena: true });
      if (r.soloProcessore) throw Object.assign(new Error(`fotogramma ${f}: ${r.soloProcessore}`), { provaProcessore: true });
      return r;
    };
    // Blocco [da, a) disegnato e codificato nella scheda: { dati (H.264 Annex B) }. suFotogramma(campioni) a ogni fotogramma.
    const blocco = async (s, { da, a }, suFotogramma) => {
      await s.valuta(`window.__canvas.apriBlocco(${da})`);
      for (let f = da; f < a; f++) {
        fermo();
        const { campioni, daFotografare } = await nelCanvas(s, f, 'fotogramma');
        for (let i = 0; daFotografare && i < campioni; i++) {
          const foto = await misura('screenshotMs', () => scatta(s, f));
          await nelCanvas(s, f, 'fotografia', i, campioni, foto.toString('base64'));
        }
        if (daFotografare) cattura.fotografati++;
        suFotogramma(campioni);
      }
      const r = await s.valuta('window.__canvas.chiudiBlocco()');
      if (r.quanti !== a - da) throw new Error(`Fotogrammi ${da}-${a - 1}: Chrome ne ha codificati ${r.quanti} invece di ${a - da}`);
      misure.disegnoMs += r.tempi.disegno;
      misure.screenshotMs += r.tempi.cattura;
      misure.mediaMs += r.tempi.media;
      misure.codificaMs = (misure.codificaMs ?? 0) + r.tempi.codifica;
      return Buffer.from(r.h264, 'base64');
    };
    // Disegna i fotogrammi `elenco` anche con lo screenshot, in una scheda normale dello stesso Chrome, e li confronta con
    // il canvas. Errore al primo che non corrisponde.
    // Screenshot (miniature) dei fotogrammi di controllo: servono anche a controllare il video codificato.
    const riferimenti = new Map();
    const dimensioni = { larghezza: info.width, altezza: info.height };
    const colonne = colonneVideo(info.width * p.scala);
    const MOSSI = 3; // un riferimento col mosso costa uno screenshot per campione: ne bastano pochi
    const controllaDisegno = async (elenco) => {
      if (!elenco.length) return;
      const normale = await apriFinestra(chrome[0].porta, controllo, richiesta);
      await caricaAlleDimensioni(normale);
      let mossi = 0;
      cattura.controllo = { fotogrammi: elenco.length, dettaglio: 0, zona: 0, mosso: false };
      for (const [i, f] of elenco.entries()) {
        fermo();
        const [{ jpeg, campioni, daFotografare }, foto] = await Promise.all([
          nelCanvas(schede[i % schede.length], f, 'immagine'),
          vai(normale, f, 0).then(() => scatta(normale, f)),
        ]);
        cattura.controllo.mosso ||= campioni > 1;
        const piccola = miniatura(foto, dimensioni);
        if (campioni === 1) riferimenti.set(f, colonne === COLONNE ? piccola : miniatura(foto, dimensioni, colonne));
        else if (mossi++ < MOSSI) riferimenti.set(f, miniatura(await fotogramma(normale, f, () => {}), dimensioni, colonne));
        if (daFotografare) continue;
        const { dettaglio, zona, uguali } = confrontaDisegni(miniatura(Buffer.from(jpeg, 'base64'), dimensioni), piccola);
        cattura.controllo.dettaglio = Math.max(cattura.controllo.dettaglio, dettaglio);
        cattura.controllo.zona = Math.max(cattura.controllo.zona, zona);
        // OS_ENGINE_CATTURA_PROVE: cartella in cui salvare le due immagini di un fotogramma rifiutato, per guardarle
        if (!uguali && process.env.OS_ENGINE_CATTURA_PROVE) {
          fs.mkdirSync(process.env.OS_ENGINE_CATTURA_PROVE, { recursive: true });
          const nome = path.join(process.env.OS_ENGINE_CATTURA_PROVE, `${p.composizione}-f${f}-${cattura.disegno}`);
          fs.writeFileSync(`${nome}-canvas.jpg`, Buffer.from(jpeg, 'base64'));
          fs.writeFileSync(`${nome}-screenshot.jpg`, foto);
        }
        if (!uguali) throw Object.assign(new Error(`fotogramma ${f} diverso tra canvas e screenshot (dettaglio ${dettaglio}, zona ${zona})`), { provaProcessore: cattura.disegno === 'scheda' });
      }
      normale.chiudi();
    };
    // Dopo la codifica: gli stessi fotogrammi, riletti dal video `file` che comincia dal fotogramma `da`, contro gli
    // screenshot. Il controllo del disegno non vede ciò che succede dopo: colori convertiti male, compressione eccessiva.
    const controllaVideo = async (file, da, a) => {
      const elenco = [...riferimenti.keys()].filter((f) => f >= da && f < a);
      const confronti = [];
      const lavora = async () => {
        while (elenco.length) {
          fermo();
          const f = elenco.shift();
          confronti.push({ f, ...confrontaDisegni(await miniaturaVideo(file, f - da, info.fps, dimensioni, colonne), riferimenti.get(f), colonne) });
        }
      };
      await Promise.all(Array.from({ length: 6 }, lavora));
      if (!confronti.length) return;
      const [dettaglio, zona] = ['dettaglio', 'zona'].map((k) => Math.max(...confronti.map((c) => c[k])));
      const prima = cattura.video ?? { fotogrammi: 0, dettaglio: 0, zona: 0 };
      cattura.video = { fotogrammi: prima.fotogrammi + confronti.length, dettaglio: Math.max(prima.dettaglio, dettaglio), zona: Math.max(prima.zona, zona) };
      if (codificaFedele(confronti)) return;
      const peggiore = confronti.reduce((x, y) => (y.zona + y.dettaglio > x.zona + x.dettaglio ? y : x));
      throw new Error(`video codificato diverso dagli screenshot (fotogramma ${peggiore.f}: dettaglio ${peggiore.dettaglio}, zona ${peggiore.zona})`);
    };
    const misura = async (chiave, fn) => {
      const a = performance.now();
      try {
        return await fn();
      } finally {
        misure[chiave] += performance.now() - a;
      }
    };
    const fotogramma = async (s, f, suCampione) => {
      const campioni = await misura('disegnoMs', () => vai(s, f, 0));
      let buf = await misura('screenshotMs', () => scatta(s, f));
      suCampione();
      if (campioni > 1 && formato === 'jpeg') {
        const raccolti = [buf];
        for (let i = 1; i < campioni; i++) {
          await misura('disegnoMs', () => vai(s, f, i, campioni));
          raccolti.push(await misura('screenshotMs', () => scatta(s, f)));
          suCampione();
        }
        buf = await misura('mediaMs', () => mediaCampioni(raccolti, { figli: controllo.figli, fermo, attesaMs: controllo.attesaMs, priorita: controllo.priorita })).catch((e) => {
          throw controllo.errore ?? new Error(`Fotogramma ${f} di "${p.composizione}": ${e.message}`);
        });
      } else if (campioni > 1) {
        const media = creaMedia();
        await misura('mediaMs', () => media.aggiungi(buf));
        for (let i = 1; i < campioni; i++) {
          await misura('disegnoMs', () => vai(s, f, i, campioni));
          const b = await misura('screenshotMs', () => scatta(s, f));
          await misura('mediaMs', () => media.aggiungi(b));
          suCampione();
        }
        buf = await misura('mediaMs', () => media.png());
      }
      return buf;
    };

    // Ogni scheda prende il prossimo fotogramma libero finché ce ne sono.
    const perOgniFotogramma = async (elenco, fn) => {
      let prossimo = 0;
      const lavora = async (s) => {
        while (prossimo < elenco.length) {
          fermo();
          const indice = prossimo++;
          await fn(s, elenco[indice], indice);
        }
      };
      try {
        await Promise.all(schede.map(lavora));
      } catch (e) {
        render.interrompi(controllo.errore ?? e); // ferma le altre schede
        throw controllo.errore;
      }
    };

    // Tracce audio registrate dalle scene in tutte le schede (window.__audio non si azzera mai), senza doppioni.
    const tracceAudio = async () => {
      const viste = new Map();
      for (const s of schede) {
        for (const t of (await s.valuta('window.__audio ?? []')) ?? []) viste.set(JSON.stringify([t.src, t.daFotogramma, t.startFrom]), t);
      }
      return [...viste.values()].sort((a, b) => a.daFotogramma - b.daFotogramma || a.src.localeCompare(b.src));
    };
    // Svuota window.__audio in tutte le schede: dopo, l'elenco contiene solo le tracce disegnate da lì in poi
    // (Audio si registra a ogni disegno). Per le tracce di un pezzo.
    const azzeraTracceAudio = () => Promise.all(schede.map((s) => s.valuta('window.__audio = []; true')));

    // Nella chiave dei pezzi: il nome della scheda solo se tutti i processi la usano, altrimenti 'processore'.
    const graficaCache = grafica.tipo === 'scheda' ? grafica.nome : 'processore';
    const risultato = await lavoro({ info, scala: p.scala, schede: p.schede, publicDir, dir, perOgniFotogramma, fotogramma, tracceAudio, azzeraTracceAudio, controllo, fermo, fase, misure, composizione: p.composizione, props: p.props, parallelo: p.parallelo, graficaCache, cattura, blocco, controllaDisegno, controllaVideo });
    // Una scheda che si blocca a metà fa tornare Chrome al processore: il render è giusto, lo si registra soltanto.
    try {
      const finale = await leggiNome(chrome[0]);
      if (finale !== grafica.nome) Object.assign(grafica, { cambiata: true, nomeFinale: finale });
    } catch {}
    const g = { gradino: grafica.gradino, nome: grafica.nome, tipo: grafica.tipo, cambiata: grafica.cambiata };
    esito = 'riuscito';
    if (Array.isArray(risultato)) {
      Object.defineProperty(risultato, 'grafica', { value: g, enumerable: false });
      return risultato;
    }
    return { ...risultato, grafica: g, cattura };
  } catch (e) {
    erroreRender = controllo.errore ?? e;
    throw erroreRender;
  } finally {
    for (const c of controllo.connessioni) c.chiudi();
    const uscite = [...controllo.figli].map((figlio) => {
      if (figlio.exitCode !== null || figlio.signalCode !== null) return null;
      const uscito = new Promise((r) => figlio.once('close', r));
      try {
        figlio.kill('SIGKILL');
      } catch {}
      return uscito;
    });
    // FFmpeg deve aver chiuso il parziale prima di cancellarlo (su Windows un file aperto non si cancella)
    await Promise.race([Promise.allSettled(uscite), scadenza(5000)]);
    const chiusure = await Promise.allSettled(chrome.map((c) => c.chiudi()));
    const profiliRimasti = chiusure.map((x) => x.value).filter(Boolean); // bloccati: il render non li aspetta
    try {
      aPulizia();
    } catch {}
    if (p.registro) {
      scriviRegistro({
        data: new Date().toISOString(),
        tipo,
        esito: esito ?? 'fallito',
        ...(esito ? {} : { errore: ripulisciMessaggio(erroreRender?.message ?? String(erroreRender), { lavoro: dir }) }),
        motore: leggiVersioneMotore(),
        ...improntaPc(),
        chrome: ripulisciMessaggio(improntaPc().chrome), // con OS_ENGINE_CHROME è un percorso
        schedeViste: viste,
        // se anche l'ultimo gradino non parte, i tentativi arrivano con l'errore (grafica.mjs)
        tentativi: grafica?.tentativi ?? erroreRender?.tentativi ?? [],
        grafica: grafica && { gradino: grafica.gradino, nome: grafica.nome, tipo: grafica.tipo, nomi: grafica.nomi, cambiata: grafica.cambiata, nomeFinale: grafica.nomeFinale ?? null },
        parallelo: p.parallelo,
        cattura: { ...cattura, ...(cattura.motivo ? { motivo: ripulisciMessaggio(cattura.motivo, { lavoro: dir }) } : {}) },
        fotogrammi: misure.disegnati ?? fotogrammi ?? null,
        secondi: (Date.now() - inizioRender) / 1000,
        fasi: misure.fasi,
        ...(profiliRimasti.length ? { profiliRimasti } : {}),
      });
    }
    if (dir) cancellaCartella(dir);
    deregistra(render);
    segnalaFine();
  }
}

// ---------- Avanzamento ----------
function creaAvanzamento(totale, suAvanzamento) {
  const stato = { fatti: 0, campioni: 0, inizio: Date.now() };
  const avvisa = () => {
    if (!suAvanzamento) return;
    const trascorso = (Date.now() - stato.inizio) / 1000;
    const restante = stato.fatti > 0 ? (trascorso / stato.fatti) * (totale - stato.fatti) : null; // stima sulla media finora
    suAvanzamento({
      fatti: stato.fatti,
      totale,
      percentuale: totale > 0 ? +((stato.fatti / totale) * 100).toFixed(1) : 100, // totale 0: tutti i pezzi in cache
      trascorsoS: +trascorso.toFixed(1),
      restanteS: restante == null ? null : +restante.toFixed(1),
      campioni: stato.campioni,
    });
  };
  return {
    campione: () => { stato.campioni++; },
    fatto: () => { stato.fatti++; avvisa(); },
    avvisa,
  };
}

const nomePng = (f) => `f${String(f).padStart(5, '0')}.png`;

// PNG dei fotogrammi richiesti in `cartella` (fNNNNN.png), con la media dei campioni se c'è il mosso.
// Restituisce i percorsi nell'ordine di `fotogrammi`.
export async function renderFotogrammi({ fotogrammi, cartella, suAvanzamento, ...parametri }) {
  if (!Array.isArray(fotogrammi) || fotogrammi.length === 0) throw new Error('fotogrammi deve essere un elenco non vuoto di numeri');
  for (const f of fotogrammi) if (!Number.isInteger(f) || f < 0) throw new Error(`fotogramma non valido: ${JSON.stringify(f)}`);
  if (!cartella) throw new Error('cartella mancante');
  cartella = path.resolve(cartella);
  const elenco = [...new Set(fotogrammi)];
  return conRender(parametri, async ({ info, perOgniFotogramma, fotogramma }) => {
    const fuori = elenco.filter((f) => f >= info.durationInFrames);
    if (fuori.length) throw new Error(`Fotogrammi fuori dalla composizione (0-${info.durationInFrames - 1}): ${fuori.join(', ')}`);
    fs.mkdirSync(cartella, { recursive: true });
    const avanz = creaAvanzamento(elenco.length, suAvanzamento);
    avanz.avvisa();
    await perOgniFotogramma(elenco, async (s, f) => {
      const buf = await fotogramma(s, f, avanz.campione);
      fs.writeFileSync(path.join(cartella, nomePng(f)), buf);
      avanz.fatto();
    });
    return fotogrammi.map((f) => path.join(cartella, nomePng(f)));
  }, undefined, { fotogrammi: elenco.length });
}

// Percorso del file di una traccia audio: 'public/<p>' è relativo a publicDir.
function fileAudio(src, publicDir) {
  const candidati = [];
  if (src.startsWith('public/')) {
    const relativo = src.slice('public/'.length);
    candidati.push(path.join(publicDir, ...relativo.split('/')));
    try {
      candidati.push(path.join(publicDir, ...decodeURIComponent(relativo).split('/')));
    } catch {}
  } else if (path.isAbsolute(src)) candidati.push(src);
  const trovato = candidati.find((c) => fs.statSync(c, { throwIfNoEntry: false })?.isFile());
  if (!trovato) throw new Error(`File audio non trovato: ${src}${candidati.length ? ` (cercato in ${candidati[0]})` : ''}`);
  return trovato;
}

// Filtro FFmpeg del mixaggio: ogni traccia parte a daFotogramma/fps secondi (adelay) dal punto startFrom/fps del
// file (atrim); un daFotogramma negativo (Sequence con from negativo) taglia di più l'inizio del file.
// amix senza normalizzazione (una traccia sola non si attenua); l'audio dura quanto il video (apad + atrim).
function filtroAudio(tracce, fps, durata) {
  const parti = tracce.map((t, i) => {
    const ritardo = Math.max(0, t.daFotogramma) / fps;
    const taglio = (t.startFrom + Math.max(0, -t.daFotogramma)) / fps;
    return `[${i + 1}:a]atrim=start=${taglio.toFixed(6)},asetpts=PTS-STARTPTS,aresample=48000,adelay=${Math.round(ritardo * 48000)}S:all=1[a${i}]`;
  });
  const ingressi = tracce.map((_, i) => `[a${i}]`).join('');
  const mix = tracce.length > 1 ? `${ingressi}amix=inputs=${tracce.length}:normalize=0:duration=longest[m]` : '[a0]anull[m]';
  return [...parti, mix, `[m]apad,atrim=end=${durata.toFixed(6)}[audio]`].join(';');
}

// Pacchetti (fotogrammi codificati) del flusso video di un file.
function contaPacchetti(file, priorita) {
  const out = eseguiConPriorita(priorita, execFileSync, percorsoFfprobe(), ['-v', 'error', '-select_streams', 'v:0', '-count_packets', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', file], {
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });
  return Number(out.toString().trim());
}

// Parametri del flusso video che il concat -c copy deve trovare uguali in tutti i pezzi: l'MP4 unito tiene i
// parametri (SPS/PPS, extradata) del primo pezzo, e un pezzo diverso (encoder software al posto di quello hardware,
// aggiornamento del sistema) darebbe un tratto di video rovinato con il numero di fotogrammi giusto.
const CAMPI_FLUSSO = ['codec_name', 'profile', 'level', 'width', 'height', 'pix_fmt', 'time_base', 'r_frame_rate', 'extradata_hash'];
function parametriFlusso(file, priorita) {
  const out = eseguiConPriorita(priorita, execFileSync, percorsoFfprobe(), ['-v', 'error', '-select_streams', 'v:0', '-show_data_hash', 'sha256',
    '-show_entries', `stream=${CAMPI_FLUSSO.join(',')}`, '-of', 'json', file], { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
  return JSON.parse(out.toString()).streams?.[0] ?? {};
}

// Riga del file di elenco del demuxer concat: tra apici singoli, un apice dentro il percorso diventa '\''.
const rigaConcat = (file) => `file '${file.replace(/'/g, "'\\''")}'\n`;

let versioneMotore;
const leggiVersioneMotore = () => (versioneMotore ??= JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version);

// Ciò che il motore sa da sé e che cambia pixel o codifica di un pezzo: entra nella chiave di ogni pezzo (chiavePezzo).
// `cattura`: solo con la cattura nel canvas (Chrome, codec ed encoder); con gli screenshot la chiave resta quella di prima.
export function contestoCache({ composizione, props, larghezza, altezza, fps, durata, scala, mbit, grafica, cattura }) {
  return {
    motore: leggiVersioneMotore(),
    strumenti: versioniStrumenti(),
    percorsi: { ffmpeg: process.env.OS_ENGINE_FFMPEG ?? null, chrome: process.env.OS_ENGINE_CHROME ?? null },
    sistema: process.platform,
    // un aggiornamento del sistema può cambiare l'encoder (VideoToolbox, Media Foundation): si rifà tutto una volta
    sistemaVersione: os.release(),
    arch: process.arch,
    composizione,
    props,
    larghezza,
    altezza,
    fps,
    // durata della composizione: barre di avanzamento e dissolvenze finali la usano in ogni fotogramma
    durata,
    scala,
    codifica: [...codificatoreH264(fps, { mbit }), FILTRO_BT709, ...ETICHETTE_BT709],
    // scheda o processore disegnano pixel leggermente diversi: un video non mescola pezzi delle due
    grafica,
    ...(cattura ? { cattura } : {}),
  };
}

// Video MP4 (H.264 del sistema operativo, yuv420p BT.709 con le etichette di colore, un fotogramma chiave ogni 2 s,
// indice moov all'inizio per la riproduzione progressiva sul web) della composizione, con l'audio delle scene se ce n'è.
// Scrive in <uscita senza estensione>.parziale<estensione> e rinomina solo a fine riuscita.
// `mbit`: bitrate del video sul Mac (predefinito 1 Mbit/s, adatto a slide e avatar; alzarlo per video con molto
// movimento continuo). Su Windows non conta: l'encoder lavora a qualità costante.
// `pezzi` e `cache` (insieme): video per pezzi con cache, vedi i commenti in testa al file.
// `cattura`: 'screenshot' (predefinita) o 'canvas' (in prova, cattura-canvas.mjs). Con 'canvas', se Chrome non è adatto, il
// controllo dei fotogrammi non torna (nemmeno col disegno al processore) o la cattura si rompe, il video si rifà da capo con gli screenshot e
// risultato.cattura.motivo dice perché. Un errore della scena, un'interruzione o un errore dopo la cattura restano errori.
// `secondi` del risultato: tutto il tempo aspettato da chi chiama, compresi un tentativo nel canvas non riuscito e la
// chiusura di Chrome. Le fasi in `misure` riguardano solo il tentativo riuscito.
export async function renderVideo(parametri) {
  const inizio = performance.now();
  const risultato = await renderVideoCatturato(parametri);
  return { ...risultato, secondi: (performance.now() - inizio) / 1000 };
}

async function renderVideoCatturato({ cattura, ...parametri }) {
  if (modoCattura(cattura) === 'screenshot') return renderVideoCon(parametri);
  const prova = async (disegno, motivoDisegno) => {
    const canvas = { fase: null, disegno, motivoDisegno };
    try {
      return await renderVideoCon(parametri, { canvas });
    } catch (e) {
      if (canvas.fase !== 'cattura' || e.diScena || e.interruzione) throw e;
      const motivo = e.message.split('\n')[0];
      if (disegno === 'scheda' && e.provaProcessore) return prova('processore', motivo);
      return renderVideoCon(parametri, { motivoRitorno: motivo });
    }
  };
  return prova('scheda');
}

async function renderVideoCon({ uscita, suAvanzamento, mbit = MBIT_MAC, pezzi, cache, ...parametri }, { canvas = null, motivoRitorno = null } = {}) {
  if (!uscita) throw new Error('uscita mancante: il file video da scrivere');
  controllaMbit(mbit);
  if ((pezzi == null) !== (cache == null)) throw new Error('pezzi e cache vanno dati insieme (o nessuno dei due)');
  uscita = path.resolve(uscita);
  const est = path.extname(uscita) || '.mp4';
  const radice = uscita.slice(0, uscita.length - path.extname(uscita).length);
  const parziale = `${radice}.parziale${est}`;
  const parzialeAudio = `${radice}.parziale-audio${est}`;
  let riuscito = false;
  // Pezzo in codifica nella cache: a render fallito o interrotto si cancella (un pezzo incompleto non resta mai).
  let pezzoInCorso = null;
  const cancellaParziali = () => {
    try {
      if (pezzoInCorso) fs.rmSync(pezzoInCorso, { force: true, maxRetries: 10, retryDelay: 100 });
    } catch {} // lo toglie comunque la prossima apertura della cache
    if (riuscito) return;
    for (const f of [parziale, parzialeAudio]) fs.rmSync(f, { force: true, maxRetries: 10, retryDelay: 100 });
  };
  // Pezzi e cache si controllano prima di compilare e di avviare Chrome (la durata della composizione si confronta dopo).
  let cartellaCache = null;
  if (pezzi != null) {
    controllaPezzi(pezzi);
    cartellaCache = apriCache(path.resolve(cache));
  }
  // Il blocco della cache si toglie sempre, anche se il render fallisce prima di partire.
  return conRender(
    { ...parametri, mbit },
    async ({ info, scala, schede, publicDir, dir, composizione, props, perOgniFotogramma, fotogramma, tracceAudio, azzeraTracceAudio, controllo, fermo, fase, misure, parallelo, graficaCache, cattura, blocco, controllaDisegno, controllaVideo }) => {
      const larghezza = Math.round(info.width * scala);
      const altezza = Math.round(info.height * scala);
      if (larghezza % 2 || altezza % 2) {
        throw new Error(`Dimensioni del video ${larghezza}×${altezza}: H.264 yuv420p richiede larghezza e altezza pari (cambia scala o dimensioni)`);
      }
      if (cartellaCache) controllaPezzi(pezzi, info.durationInFrames);
      verificaLicenzaFfmpeg();
      fs.mkdirSync(path.dirname(uscita), { recursive: true });

      let avanz;
      // Fotogrammi [da, a) della composizione, in ordine, in un video senza audio `file` (un FFmpeg per chiamata).
      // Con gli screenshot ogni voce è un fotogramma e FFmpeg codifica; nel canvas è un blocco già codificato da Chrome.
      const codificaFotogrammi = async (da, a, file) => {
        const elenco = canvas ? dividiInBlocchi(da, a, info.fps, { mosso: cattura.controllo?.mosso, schede }) : Array.from({ length: a - da }, (_, i) => da + i);
        const daCodificare = ['-f', 'image2pipe', '-framerate', String(info.fps), '-c:v', 'mjpeg', '-i', '-',
          '-vf', FILTRO_BT709, ...codificatoreH264(info.fps, { mbit }), ...ETICHETTE_BT709, '-pix_fmt', 'yuv420p'];
        // I tempi si scrivono dal numero del pacchetto (setts): in copia FFmpeg non li ricostruisce da un flusso H.264 grezzo
        // e a ogni confine di blocco li ammucchia (misura: 150 fotogrammi in 1,9 s invece di 5).
        const tempi = `setts=ts=N/(${info.fps}*TB):duration=1/(${info.fps}*TB)`;
        const codificati = ['-f', 'h264', '-framerate', String(info.fps), '-i', '-', '-c:v', 'copy',
          ...ETICHETTE_BT709.map((v, i) => (ETICHETTE_BT709[i - 1] === '-bsf:v' ? `${v},${tempi}` : v))];
        let primeIntestazioni = null;
        const disegna = async (s, voce) => {
          if (!canvas) {
            const buf = await fotogramma(s, voce, avanz.campione);
            fermo();
            return buf;
          }
          const dati = await blocco(s, voce, (campioni) => {
            for (let i = 0; i < campioni; i++) avanz.campione();
            avanz.fatto();
          });
          const queste = intestazioni(dati);
          primeIntestazioni ??= queste;
          if (queste !== primeIntestazioni) throw new Error(`Fotogrammi ${voce.da}-${voce.a - 1}: Chrome li ha codificati con parametri diversi dagli altri`);
          fermo();
          return dati;
        };
        const ff = eseguiConPriorita(
          controllo.priorita,
          spawn,
          percorsoFfmpeg(),
          ['-hide_banner', '-loglevel', 'error', '-y', ...(canvas ? codificati : daCodificare), '-movflags', '+faststart', file],
          { stdio: ['pipe', 'ignore', 'pipe'], windowsHide: true },
        );
        controllo.figli.add(ff);
        let stderr = '';
        ff.stderr.on('data', (d) => { stderr = (stderr + d).slice(-4000); });
        ff.stdin.on('error', () => {}); // EPIPE se FFmpeg esce prima: l'errore vero arriva da 'close'
        const chiuso = new Promise((r) => {
          ff.on('error', (e) => r({ errore: e }));
          ff.on('close', (codice, segnale) => r({ codice, segnale }));
        });
        let fineFotogrammi = false;
        chiuso.then(({ codice, errore }) => {
          if (errore || codice !== 0) {
            const motivo = errore ? errore.message : `codice ${codice}`;
            // durante i fotogrammi un'uscita di FFmpeg è sempre un errore: si fermano le schede
            if (!fineFotogrammi) {
              const e = new Error(`FFmpeg si è fermato durante il render (${motivo}):\n${stderr.trim()}`);
              for (const c of controllo.connessioni) c.chiudi();
              controllo.errore ??= e;
            }
          }
        });

        // Fotogrammi pronti in attesa di quelli prima (FFmpeg li vuole in ordine), per posizione nell'elenco. Al massimo
        // LIMITE fotogrammi avanti rispetto al prossimo da scrivere: se una scheda resta indietro su k (screenshot lento),
        // le altre si fermano invece di accumulare JPEG (0,1-1,5 MB l'uno a 1080p) per minuti. Nessun blocco possibile:
        // i fotogrammi prima di f sono già tutti assegnati ad altre schede.
        const LIMITE = 2 * schede + 2;
        const pronti = new Map();
        let daScrivere = 0;
        let segnalaAvanzamento;
        let avanzato = new Promise((r) => { segnalaAvanzamento = r; });
        const scriviInOrdine = () => {
          const prima = daScrivere;
          while (pronti.has(daScrivere)) {
            ff.stdin.write(pronti.get(daScrivere));
            pronti.delete(daScrivere);
            daScrivere++;
          }
          if (daScrivere !== prima) {
            segnalaAvanzamento();
            avanzato = new Promise((r) => { segnalaAvanzamento = r; });
          }
        };
        const attendiPosto = async (indice) => {
          while (indice - daScrivere >= LIMITE) {
            fermo();
            await Promise.race([avanzato, chiuso, controllo.interrotto]);
          }
        };
        // Se FFmpeg è indietro (stdin pieno) le schede aspettano prima di prendere un altro fotogramma:
        // un'unica attesa di 'drain' condivisa da tutte le schede (un ascoltatore solo, anche con molte schede).
        let drenaggio = null;
        const attendiFfmpeg = () => {
          if (!ff.stdin.writableNeedDrain) return null;
          drenaggio ??= Promise.race([new Promise((r) => ff.stdin.once('drain', r)), chiuso, controllo.interrotto]).finally(() => { drenaggio = null; });
          return drenaggio;
        };

        await perOgniFotogramma(elenco, async (s, voce, indice) => {
          await attendiPosto(indice);
          await attendiFfmpeg();
          fermo();
          pronti.set(indice, await disegna(s, voce));
          scriviInOrdine();
          if (!canvas) avanz.fatto();
        });
        fineFotogrammi = true;
        ff.stdin.end();
        const fine = await chiuso;
        controllo.figli.delete(ff);
        fermo();
        if (fine.errore || fine.codice !== 0) {
          throw new Error(`FFmpeg non ha scritto il video (${fine.errore?.message ?? `codice ${fine.codice}`}):\n${stderr.trim()}`);
        }
      };

      let tracce;
      let risultatoPezzi;
      if (!cartellaCache) {
        avanz = creaAvanzamento(info.durationInFrames, suAvanzamento);
        avanz.avvisa();
        if (canvas) {
          await controllaDisegno(fotogrammiDiControllo([{ da: 0, a: info.durationInFrames }], info.fps));
          fase('controllo');
        }
        await codificaFotogrammi(0, info.durationInFrames, parziale);
        if (canvas) await controllaVideo(parziale, 0, info.durationInFrames);
        misure.disegnati = info.durationInFrames;
        fase('fotogrammi');
        tracce = await tracceAudio();
      } else {
        const contesto = contestoCache({ composizione, props, larghezza, altezza, fps: info.fps, durata: info.durationInFrames, scala, mbit, grafica: graficaCache, ...(canvas ? { cattura: { versione: VERSIONE_DISEGNO, chrome: cattura.chrome, codec: cattura.codec, encoder: cattura.encoder, disegno: cattura.disegno, via: cattura.colori.via, qp: cattura.qp ?? null } } : {}) });
        const voci = pezzi.map((p) => {
          const chiave = chiavePezzo(p, contesto);
          return { da: p.da, a: p.a, chiave, salvato: cartellaCache.pezzo(chiave) };
        });
        const mancanti = voci.filter((v) => !v.salvato);
        // fotogrammi davvero disegnati: le misure per fotogramma (riga di comando) si dividono per questi
        misure.disegnati = mancanti.reduce((n, v) => n + v.a - v.da, 0);
        avanz = creaAvanzamento(misure.disegnati, suAvanzamento);
        avanz.avvisa();
        if (canvas) {
          await controllaDisegno(fotogrammiDiControllo(mancanti, info.fps));
          fase('controllo');
        }
        for (const v of mancanti) {
          const { parziale: filePezzo } = cartellaCache.file(v.chiave);
          pezzoInCorso = filePezzo;
          // Le tracce di un pezzo sono quelle disegnate nei suoi fotogrammi (non quelle che vi iniziano: un Audio può
          // iniziare in un pezzo e comparire solo in uno successivo). L'unione dei pezzi dà le stesse del render intero.
          await azzeraTracceAudio();
          await codificaFotogrammi(v.da, v.a, filePezzo);
          if (canvas) await controllaVideo(filePezzo, v.da, v.a);
          const n = contaPacchetti(filePezzo, controllo.priorita);
          if (n !== v.a - v.da) throw new Error(`Pezzo ${v.da}-${v.a}: FFmpeg ha scritto ${n} fotogrammi invece di ${v.a - v.da}`);
          const proprie = await tracceAudio();
          fermo();
          await cartellaCache.salva(v.chiave, proprie);
          pezzoInCorso = null;
          v.salvato = { video: cartellaCache.file(v.chiave).video, tracce: proprie };
        }
        fase('fotogrammi');

        // Unione senza ricodifica: ogni pezzo inizia con un fotogramma chiave e deve avere la stessa codifica del primo.
        const primo = parametriFlusso(voci[0].salvato.video, controllo.priorita);
        for (const [i, v] of voci.entries()) {
          if (i === 0) continue;
          const questo = parametriFlusso(v.salvato.video, controllo.priorita);
          const diversi = CAMPI_FLUSSO.filter((k) => String(questo[k]) !== String(primo[k]));
          if (diversi.length) {
            const nome = pezzi[i].nome ? ` (${pezzi[i].nome})` : '';
            throw new Error(
              `Pezzo ${v.da}-${v.a}${nome}: parametri del flusso video diversi dal primo pezzo, l'unione senza ricodifica ` +
                `darebbe un video rovinato (${diversi.map((k) => `${k} ${questo[k]} invece di ${primo[k]}`).join(', ')}). ` +
                `File: ${v.salvato.video}. Cancella la cartella della cache (${cartellaCache.cartella}) e rifai il render.`,
            );
          }
        }
        fermo();
        const elenco = path.join(dir, 'pezzi.txt');
        fs.writeFileSync(elenco, voci.map((v) => rigaConcat(v.salvato.video)).join(''));
        try {
          ffmpeg(['-f', 'concat', '-safe', '0', '-i', elenco, '-c', 'copy', '-movflags', '+faststart', parziale], { priorita: controllo.priorita });
        } catch (e) {
          throw new Error(`Unione dei pezzi non riuscita:\n${e.stderr?.toString().trim() || e.message}`, { cause: e });
        }
        fermo();
        const n = contaPacchetti(parziale, controllo.priorita);
        if (n !== info.durationInFrames) throw new Error(`Unione dei pezzi: ${n} fotogrammi invece di ${info.durationInFrames}`);

        // Tracce di tutti i pezzi, senza doppioni e nell'ordine di tracceAudio.
        const viste = new Map();
        for (const v of voci) for (const t of v.salvato.tracce) viste.set(JSON.stringify([t.src, t.daFotogramma, t.startFrom]), t);
        tracce = [...viste.values()].sort((a, b) => a.daFotogramma - b.daFotogramma || a.src.localeCompare(b.src));
        risultatoPezzi = { riusati: voci.length - mancanti.length, rifatti: mancanti.length, chiavi: new Set(voci.map((v) => v.chiave)) };
      }

      if (canvas) canvas.fase = 'fatta'; // da qui un errore non dipende dalla cattura: rifarla non servirebbe
      if (tracce.length) {
        const durata = info.durationInFrames / info.fps;
        const file = tracce.map((t) => fileAudio(t.src, publicDir));
        try {
          ffmpeg([
            '-i', parziale, ...file.flatMap((f) => ['-i', f]),
            '-filter_complex', filtroAudio(tracce, info.fps, durata),
            '-map', '0:v', '-map', '[audio]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', parzialeAudio,
          ], { priorita: controllo.priorita });
        } catch (e) {
          throw new Error(`Mixaggio dell'audio non riuscito:\n${e.stderr?.toString().trim() || e.message}`, { cause: e });
        }
        fermo();
        await rinomina(parzialeAudio, uscita);
        // il video è già al suo posto: se il parziale senza audio resta bloccato (Windows) non è un errore del render
        try {
          fs.rmSync(parziale, { force: true, maxRetries: 10, retryDelay: 100 });
        } catch {}
      } else {
        await rinomina(parziale, uscita);
      }
      fase('chiusura FFmpeg e audio');
      riuscito = true;
      const risultato = { fotogrammi: info.durationInFrames, misure, ...(canvas ? {} : { screenshot: 'jpeg' }), parallelo };
      if (!risultatoPezzi) return risultato;
      // Nella cache restano solo i pezzi di questo render; una pulizia non riuscita non è un errore del render.
      try {
        cartellaCache.pulisci(risultatoPezzi.chiavi);
      } catch {}
      return { ...risultato, pezzi: { riusati: risultatoPezzi.riusati, rifatti: risultatoPezzi.rifatti } };
    },
    cancellaParziali,
    { formato: 'jpeg', tipo: 'video', canvas, motivoRitorno },
  ).finally(() => cartellaCache?.chiudi());
}

// ---------- Riga di comando ----------
const USO =
  'Uso: os-engine-render <ingresso> <composizione> <uscita> [--props json] [--public-dir d] [--scala 0.5] ' +
  '[--frame a,b,c] [--schede N] [--processi N] [--attesa secondi] [--mbit N] [--priorita bassa|normale] [--cattura screenshot|canvas]\n' +
  '                 [--pezzi file.json --cache cartella] [--avanzamento json]\n' +
  '  con --frame, <uscita> è la cartella dei PNG fNNNNN.png\n' +
  '  --pezzi e --cache (insieme, solo per i video): file JSON con l\'elenco dei pezzi [{ "da", "a", "impronta" }] e cartella\n' +
  '    della cache; si rifanno solo i pezzi che non sono in cache e si uniscono senza ricodificare\n' +
  '  --attesa: limite di ogni chiamata a Chrome, screenshot compreso (predefinito OS_ENGINE_ATTESA_S, altrimenti 300)\n' +
  `  --mbit: bitrate del video sul Mac in Mbit/s (predefinito ${MBIT_MAC}; alzarlo per video con molto movimento; su Windows non conta)\n` +
  '  --cattura: canvas = nuovo metodo in prova, più veloce, solo per i video (usa il Google Chrome installato, 157 o successivo;\n' +
  '    se non riesce rifà il video con gli screenshot); predefinito OS_ENGINE_CATTURA, altrimenti screenshot\n' +
  '  --priorita: priorità di Chrome e FFmpeg (predefinita bassa: il PC resta usabile; normale su una macchina dedicata al render)';

function leggiArgomenti(argv) {
  const posizionali = [];
  const opzioni = {};
  const conValore = new Set(['--props', '--public-dir', '--scala', '--frame', '--schede', '--processi', '--attesa', '--mbit', '--priorita', '--pezzi', '--cache', '--avanzamento', '--cattura']);
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') return { aiuto: true };
    if (a.startsWith('--')) {
      const [nome, valoreUguale] = a.split(/=(.*)/s, 2);
      if (!conValore.has(nome)) throw new Error(`Opzione sconosciuta: ${nome}`);
      const valore = valoreUguale ?? argv[++i];
      if (valore === undefined) throw new Error(`Valore mancante per ${nome}`);
      opzioni[nome.slice(2)] = valore;
    } else posizionali.push(a);
  }
  if (posizionali.length !== 3) throw new Error(`Servono <ingresso> <composizione> <uscita> (ricevuti ${posizionali.length} argomenti)`);
  const numero = (nome) => {
    if (opzioni[nome] === undefined) return undefined;
    const n = Number(opzioni[nome]);
    if (!Number.isFinite(n)) throw new Error(`--${nome} deve essere un numero: ${opzioni[nome]}`);
    return n;
  };
  let props;
  if (opzioni.props !== undefined) {
    try {
      props = JSON.parse(opzioni.props);
    } catch (e) {
      throw new Error(`--props non è JSON valido: ${e.message}`);
    }
  }
  let pezzi;
  if (opzioni.pezzi !== undefined) {
    let testo;
    try {
      testo = fs.readFileSync(opzioni.pezzi, 'utf8');
    } catch (e) {
      throw new Error(`--pezzi: file non leggibile: ${e.message}`);
    }
    try {
      pezzi = JSON.parse(testo);
    } catch (e) {
      throw new Error(`--pezzi: ${opzioni.pezzi} non è JSON valido: ${e.message}`);
    }
    if (!Array.isArray(pezzi)) throw new Error(`--pezzi: ${opzioni.pezzi} deve contenere un elenco (array) di pezzi`);
  }
  if ((opzioni.pezzi === undefined) !== (opzioni.cache === undefined)) throw new Error('--pezzi e --cache vanno dati insieme');
  if (pezzi && opzioni.frame !== undefined) throw new Error('--pezzi e --cache valgono solo per i video, non con --frame');
  if (opzioni.priorita !== undefined) controllaPriorita(opzioni.priorita);
  if (opzioni.cattura !== undefined) modoCattura(opzioni.cattura);
  if (opzioni.avanzamento !== undefined && opzioni.avanzamento !== 'json') throw new Error(`--avanzamento accetta solo "json": ${opzioni.avanzamento}`);
  const frame = opzioni.frame?.split(',').map((v) => {
    const n = Number(v.trim());
    if (v.trim() === '' || !Number.isInteger(n) || n < 0) throw new Error(`--frame: fotogramma non valido "${v}"`);
    return n;
  });
  return {
    ingresso: posizionali[0],
    composizione: posizionali[1],
    uscita: posizionali[2],
    props,
    publicDir: opzioni['public-dir'],
    scala: numero('scala'),
    frame,
    schede: numero('schede'),
    processi: numero('processi'),
    attesaS: numero('attesa'),
    mbit: numero('mbit'),
    priorita: opzioni.priorita,
    cattura: opzioni.cattura,
    pezzi,
    cache: opzioni.cache,
    json: opzioni.avanzamento === 'json',
  };
}

const durataTesto = (s) =>
  s >= 3600 ? `${Math.floor(s / 3600)}h${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}m`
    : s >= 60 ? `${Math.floor(s / 60)}m${String(Math.round(s % 60)).padStart(2, '0')}s`
      : `${Math.round(s)}s`;

// Stampa dell'avanzamento come nel prototipo: righe JSON su stdout (al massimo ogni 500 ms), oppure su stderr una barra
// aggiornata (terminale, al massimo ogni 200 ms) o una riga ogni 5% (uscita non terminale).
function stampante(scena, json) {
  let ultimaStampa = 0;
  let ultimoPasso = -1;
  let ultimo = null;
  const stampa = (a, fine = false) => {
    ultimo = a;
    const ora = Date.now();
    if (json) {
      if (!fine && a.fatti < a.totale && ora - ultimaStampa < 500) return;
      ultimaStampa = ora;
      process.stdout.write(`${JSON.stringify({ tipo: 'avanzamento', scena, ...a })}\n`);
      return;
    }
    const testo =
      `${scena}: ${a.percentuale.toFixed(1).padStart(5)}%  ${a.fatti}/${a.totale} fotogrammi  trascorso ${durataTesto(a.trascorsoS)}  ` +
      `restante ${a.restanteS == null ? '—' : `~${durataTesto(a.restanteS)}`}${a.campioni > a.fatti ? `  (${a.campioni} screenshot col mosso)` : ''}`;
    if (process.stderr.isTTY) {
      if (!fine && a.fatti < a.totale && ora - ultimaStampa < 200) return;
      ultimaStampa = ora;
      const larghezza = 24;
      const pieni = Math.round((a.totale > 0 ? a.fatti / a.totale : 1) * larghezza);
      process.stderr.write(`\r[${'█'.repeat(pieni)}${'░'.repeat(larghezza - pieni)}] ${testo}\x1b[K${a.fatti === a.totale ? '\n' : ''}`);
    } else {
      const passo = Math.floor(a.percentuale / 5);
      if (passo === ultimoPasso) return;
      ultimoPasso = passo;
      process.stderr.write(`${testo}\n`);
    }
  };
  return { stampa, ultimo: () => ultimo };
}

// Riga del riepilogo sulla grafica (piani/2026-12-02-scheda-grafica-design.md §5.5).
const rigaGrafica = (g) =>
  `  grafica: ${g.nome ?? 'sconosciuta'} (${g.tipo}, gradino ${g.gradino})\n` +
  (g.cambiata ? '  la grafica è cambiata durante il render (tornata al processore?): vedi il registro dei render\n' : '');

// Riga del riepilogo sulla cattura: solo se si è chiesto il canvas.
const rigaCattura = (c) =>
  c.metodo === 'canvas' ? `  cattura: canvas, ${c.chrome} (${c.codec}, ${c.encoder}), disegno: ${c.disegno}${c.motivoDisegno ? ` (${c.motivoDisegno})` : ''}${c.colori.via === 'compensata' ? ', colori corretti sulla scheda' : ''}${c.fotografati ? `, ${c.fotografati} fotogrammi con lo screenshot (piani in 3D)` : ''}\n`
    : c.motivo ? `  cattura: tornato agli screenshot, il canvas non è riuscito: ${c.motivo}\n` : '';

const ORIGINI = { chiamante: 'scelti a mano', prova: 'prova del PC', stima: 'stima dai core', predefinito: 'predefiniti', canvas: 'predefiniti della cattura nel canvas' };

export async function rigaDiComando(argv = process.argv.slice(2)) {
  let a;
  try {
    a = leggiArgomenti(argv);
  } catch (e) {
    process.stderr.write(`${e.message}\n${USO}\n`);
    return 2;
  }
  if (a.aiuto) {
    process.stdout.write(`${USO}\n`);
    return 0;
  }
  const { stampa } = stampante(a.composizione, a.json);
  // Un gestore nostro dei segnali: la libreria ferma e pulisce il render, poi qui si esce con 130/143.
  let segnale = null;
  const gestoriRiga = Object.fromEntries(Object.keys(SEGNALI).map((s) => [s, () => { segnale ??= s; }]));
  for (const [s, g] of Object.entries(gestoriRiga)) process.on(s, g);
  const comuni = { ingresso: a.ingresso, composizione: a.composizione, props: a.props, publicDir: a.publicDir, scala: a.scala, schede: a.schede, processi: a.processi, attesaS: a.attesaS, priorita: a.priorita, suAvanzamento: (x) => stampa(x) };
  for (const k of Object.keys(comuni)) if (comuni[k] === undefined) delete comuni[k];
  try {
    if (a.frame) {
      const file = await renderFotogrammi({ ...comuni, fotogrammi: a.frame, cartella: a.uscita });
      if (a.json) process.stdout.write(`${JSON.stringify({ tipo: 'fine', scena: a.composizione, file })}\n`);
      else process.stderr.write(`${file.length} fotogrammi in ${path.resolve(a.uscita)}\n`);
    } else {
      const r = await renderVideo({ ...comuni, uscita: a.uscita, ...(a.mbit === undefined ? {} : { mbit: a.mbit }), ...(a.cattura === undefined ? {} : { cattura: a.cattura }), ...(a.pezzi ? { pezzi: a.pezzi, cache: a.cache } : {}) });
      if (a.json) process.stdout.write(`${JSON.stringify({ tipo: 'fine', scena: a.composizione, uscita: path.resolve(a.uscita), ...r })}\n`);
      else {
        const m = r.misure;
        // con i pezzi si disegnano solo quelli mancanti: le misure si dividono per i fotogrammi disegnati
        const disegnati = m.disegnati ?? r.fotogrammi;
        const perFotogramma = (ms) => (ms / disegnati).toFixed(0);
        const titolo = r.pezzi ? `per fotogramma disegnato (${disegnati} di ${r.fotogrammi})` : 'per fotogramma';
        const rigaMisure = disegnati
          ? `  ${titolo}, somma sulle schede (ms): disegno ${perFotogramma(m.disegnoMs)} · ${r.cattura.metodo === 'canvas' ? 'cattura' : 'screenshot'} ${perFotogramma(m.screenshotMs)}` +
            `${m.mediaMs ? ` · media campioni ${perFotogramma(m.mediaMs)}` : ''}${m.codificaMs ? ` · codifica in Chrome ${perFotogramma(m.codificaMs)}` : ''}\n`
          : '  nessun fotogramma disegnato: tutti i pezzi in cache\n';
        const { processi, schede, origine } = r.parallelo;
        process.stderr.write(
          `${a.composizione}: ${r.fotogrammi} fotogrammi in ${r.secondi.toFixed(1)} s → ${path.resolve(a.uscita)}\n` +
            `  parallelo: ${processi} ${processi === 1 ? 'processo' : 'processi'} Chrome × ${schede} schede (${ORIGINI[origine]})\n` +
            (origine === 'stima' ? '  configurazione del PC non ancora provata: esegui npx os-engine-strumenti\n' : '') +
            `  fasi (s): ${Object.entries(m.fasi).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(' · ')}\n` +
            rigaMisure +
            `${r.pezzi ? `  pezzi: ${r.pezzi.riusati} riusati dalla cache, ${r.pezzi.rifatti} rifatti\n` : ''}` +
            rigaCattura(r.cattura) +
            rigaGrafica(r.grafica) +
            (origine === 'prova' && r.parallelo.graficaProva && r.parallelo.graficaProva.nome !== r.grafica.nome
              ? `  la prova del PC è stata fatta con un'altra grafica (${r.parallelo.graficaProva.nome}): rifalla con npx os-engine-strumenti --prova\n`
              : ''),
        );
      }
    }
    return 0;
  } catch (e) {
    if (process.stderr.isTTY && !a.json) process.stderr.write('\n');
    process.stderr.write(`Errore: ${e.message}\n`);
    return segnale ? SEGNALI[segnale] : 1;
  } finally {
    for (const [s, g] of Object.entries(gestoriRiga)) process.off(s, g);
  }
}

// Eseguito direttamente (node render/render.mjs ... oppure il bin os-engine-render): riga di comando.
const principale = (() => {
  try {
    return Boolean(process.argv[1]) && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
})();
if (principale) process.exitCode = await rigaDiComando();
