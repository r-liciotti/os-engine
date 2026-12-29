// Grafica dei render (piani/2026-12-02-scheda-grafica-design.md): su Windows Chrome headless disegna col processore
// (SwiftShader) se non gli si chiede la scheda. Ogni render prova i gradini in ordine, dedicata → integrata →
// processore, e tiene il primo in cui il nome WebGL letto da Chrome è una scheda. Nessuna misura di velocità: anche
// una scheda che non fa prima libera il processore. Mac e Linux restano come prima (un solo gradino senza flag).
// Mai --ignore-gpu-blocklist: la lista dei driver difettosi di Chrome protegge i PC dei clienti.

import { avviaChrome } from './chrome.mjs';
import { ripulisciMessaggio } from './registro.mjs';

const MODI = ['auto', 'processore'];

// `valore`: opzione `grafica` del render o OS_ENGINE_GRAFICA. Vuota o assente: 'auto', ma 'processore' sotto
// node --test (stessa regola di scegliParallelo), così i test danno lo stesso esito su ogni PC.
export function modoGrafica(valore = process.env.OS_ENGINE_GRAFICA, { sottoTest = Boolean(process.env.NODE_TEST_CONTEXT) } = {}) {
  if (valore === undefined || valore === null || valore === '') return sottoTest ? 'processore' : 'auto';
  if (!MODI.includes(valore)) {
    throw new Error(`OS_ENGINE_GRAFICA (o l'opzione grafica) accetta solo "auto" o "processore": ${JSON.stringify(valore)}`);
  }
  return valore;
}

const D3D11 = ['--enable-gpu', '--use-angle=d3d11'];

// Gradini da provare, in ordine; l'ultimo si tiene sempre.
export function gradini({ modo, piattaforma = process.platform }) {
  if (piattaforma !== 'win32') return [{ nome: 'predefinita', flag: [] }];
  const processore = { nome: 'processore', flag: [] };
  if (modo === 'processore') return [processore];
  return [
    { nome: 'dedicata', flag: [...D3D11, '--force_high_performance_gpu'] },
    { nome: 'integrata', flag: [...D3D11, '--force_low_power_gpu'] },
    processore,
  ];
}

// Il nome WebGL dice chi disegna: SwiftShader (o nessun nome) è il processore.
export const eProcessore = (nome) => !nome || /swiftshader/i.test(nome);

// Da valutare in una pagina: il nome WebGL (UNMASKED_RENDERER_WEBGL) o null. Non lancia mai.
export const ESPRESSIONE_NOME =
  "(() => { try { const g = document.createElement('canvas').getContext('webgl'); if (!g) return null; " +
  "const d = g.getExtension('WEBGL_debug_renderer_info'); return d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) || null : null; } " +
  'catch { return null; } })()';

// ---------- Chrome ----------
// Una chiamata del protocollo DevTools su `url` (WebSocket di Node), con limite di 10 s.
export function chiamaDevTools(url, method, params = {}) {
  return new Promise((ok, ko) => {
    const ws = new WebSocket(url);
    const fine = (f) => { clearTimeout(limite); try { ws.close(); } catch {} f(); };
    const limite = setTimeout(() => fine(() => ko(new Error(`${method}: nessuna risposta in 10 s`))), 10000);
    ws.onopen = () => ws.send(JSON.stringify({ id: 1, method, params }));
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.id !== 1) return;
      fine(() => (m.error ? ko(new Error(`${method}: ${m.error.message}`)) : ok(m.result)));
    };
    ws.onerror = () => fine(() => ko(new Error(`${method}: connessione a DevTools non riuscita`)));
  });
}

// Limite di ogni richiesta HTTP a Chrome (le chiamate DevTools hanno già il loro): un Chrome bloccato da un driver
// difettoso non deve fermare un gradino, né un render già finito alla rilettura del nome.
const LIMITE_MS = 10000;
const chiedi = (url, limiteMs, opzioni = {}) => fetch(url, { ...opzioni, signal: AbortSignal.timeout(limiteMs) });

// Nome WebGL letto in una scheda temporanea di un Chrome di avviaChrome; null se Chrome non lo dà.
export async function leggiNome({ porta }, { limiteMs = LIMITE_MS } = {}) {
  const base = `http://127.0.0.1:${porta}`;
  const scheda = await (await chiedi(`${base}/json/new?about:blank`, limiteMs, { method: 'PUT' })).json();
  try {
    const r = await chiamaDevTools(scheda.webSocketDebuggerUrl, 'Runtime.evaluate', { expression: ESPRESSIONE_NOME, returnByValue: true });
    return r.result?.value ?? null;
  } finally {
    try {
      await chiedi(`${base}/json/close/${scheda.id}`, limiteMs);
    } catch {}
  }
}

// Schede grafiche viste da Chrome (SystemInfo.getInfo): [{ produttore, modello, driver }]; [] se non disponibili.
export async function schedeViste({ porta }, { limiteMs = LIMITE_MS } = {}) {
  try {
    const versione = await (await chiedi(`http://127.0.0.1:${porta}/json/version`, limiteMs)).json();
    const info = await chiamaDevTools(versione.webSocketDebuggerUrl, 'SystemInfo.getInfo');
    return (info.gpu?.devices ?? []).map((d) => ({
      produttore: String(d.vendorString || d.vendorId || ''),
      modello: String(d.deviceString || d.deviceId || ''),
      driver: String(d.driverVersion || ''),
    }));
  } catch {
    return [];
  }
}

const chiudiTutti = (chrome) => Promise.allSettled(chrome.map((c) => c.chiudi()));
// Gli errori finiscono nel registro della macchina: senza percorsi (registro.mjs).
const messaggio = (e) => ripulisciMessaggio(e instanceof Error ? e.message : String(e));

// Avvia `processi` Chrome scendendo di gradino. A ogni gradino parte un solo Chrome di prova: se disegna col processore
// (e il gradino non è l'ultimo) si chiude e si scende; altrimenti partono gli altri con le stesse opzioni. Un errore
// d'avvio o di lettura a un gradino intermedio fa scendere, mai fallire il render; all'ultimo gradino un errore d'avvio
// si propaga (come prima, con i tentativi in `errore.tentativi`) e uno di lettura lascia il nome null.
// Restituisce { chrome, grafica: { gradino, nome, tipo: 'scheda' | 'processore' | 'misto', nomi, tentativi } }.
export async function avviaConGrafica({ processi, priorita, gradini: elenco, avvia = avviaChrome, leggi = leggiNome }) {
  const tentativi = [];
  for (const [i, g] of elenco.entries()) {
    const ultimo = i === elenco.length - 1;
    const chrome = [];
    const scendi = async (esito, dati) => {
      await chiudiTutti(chrome);
      tentativi.push({ gradino: g.nome, esito, ...dati });
    };
    const avviaN = async (n) => {
      const avviati = await Promise.allSettled(Array.from({ length: n }, () => avvia({ flagAggiuntivi: g.flag, priorita })));
      chrome.push(...avviati.filter((a) => a.status === 'fulfilled').map((a) => a.value));
      const fallito = avviati.find((a) => a.status === 'rejected');
      if (fallito) throw fallito.reason;
    };
    const leggiTutti = (lista) => Promise.all(lista.map((c) => (ultimo ? leggi(c).catch(() => null) : leggi(c))));
    try {
      await avviaN(1);
    } catch (e) {
      await scendi('errore', { errore: messaggio(e) });
      if (ultimo) throw Object.assign(e, { tentativi });
      continue;
    }
    let nomi;
    try {
      nomi = await leggiTutti(chrome);
    } catch (e) {
      await scendi('errore', { errore: messaggio(e) });
      continue;
    }
    const [nome] = nomi;
    if (!ultimo && eProcessore(nome)) {
      await scendi('processore', { nome });
      continue;
    }
    try {
      await avviaN(processi - 1);
      nomi.push(...(await leggiTutti(chrome.slice(1))));
    } catch (e) {
      await scendi('errore', { errore: messaggio(e) });
      if (ultimo) throw Object.assign(e, { tentativi });
      continue;
    }
    const tipo = eProcessore(nome) ? 'processore' : nomi.every((n) => !eProcessore(n)) ? 'scheda' : 'misto';
    tentativi.push({ gradino: g.nome, esito: 'usato', nome });
    return { chrome, grafica: { gradino: g.nome, nome, tipo, nomi, tentativi } };
  }
  throw new Error('avviaConGrafica: nessun gradino');
}
