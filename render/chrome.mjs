// Chrome del motore (chrome-headless-shell scaricato da npx os-engine-strumenti): avvio, chiusura e pulizia degli orfani.
// Ogni Chrome ha un profilo temporaneo <os.tmpdir()>/os-engine/profili/<pid del render>-<n>/ con dentro chrome.pid:
// se il render muore senza chiudere Chrome, il render successivo lo trova con pulisciOrfani().
import { Browser, computeExecutablePath } from '@puppeteer/browsers';
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { cartellaStrumenti, eseguiConPriorita, STRUMENTO_MANCANTE, versioniStrumenti } from './strumenti.mjs';

// Stessi flag del prototipo (prova-motore/render-veloce.mjs), più quelli che evitano richieste al primo avvio.
const FLAG = [
  '--window-size=1920,1080',
  '--hide-scrollbars',
  '--allow-file-access-from-files',
  '--force-color-profile=srgb',
  '--run-all-compositor-stages-before-draw',
  '--disable-background-timer-throttling',
  '--disable-renderer-backgrounding',
  '--disable-backgrounding-occluded-windows',
  '--no-first-run',
  '--no-default-browser-check',
  '--use-mock-keychain',
];

const ATTESA_AVVIO_MS = 30000;
const ATTESA_CHIUSURA_MS = 5000;

const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

export function percorsoChrome() {
  if (process.env.OS_ENGINE_CHROME) return process.env.OS_ENGINE_CHROME;
  const percorso = computeExecutablePath({
    browser: Browser.CHROMEHEADLESSSHELL,
    buildId: versioniStrumenti().chrome.buildId,
    cacheDir: path.join(cartellaStrumenti(), 'chrome'),
  });
  if (!fs.existsSync(percorso)) throw new Error(`Chrome non trovato in ${percorso}: ${STRUMENTO_MANCANTE}`);
  return percorso;
}

const cartellaProfili = () => path.join(os.tmpdir(), 'os-engine', 'profili');

// Vero se il processo esiste (EPERM: esiste ma è di un altro utente).
function vivo(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return e.code === 'EPERM';
  }
}

// Riga di comando di un processo, '' se non esiste. Serve a non terminare un processo estraneo
// che ha ricevuto lo stesso pid di un Chrome ormai chiuso.
export function rigaDiComando(pid) {
  try {
    if (process.platform === 'win32') {
      const powershell = path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
      return execFileSync(
        powershell,
        // Windows PowerShell 5.1 scrive nella codepage OEM: senza UTF-8 un percorso con accenti (utente "Niccolò")
        // arriva storpiato e il profilo non si riconosce più nella riga di comando.
        ['-NoProfile', '-NonInteractive', '-Command', `[Console]::OutputEncoding=[System.Text.Encoding]::UTF8; (Get-CimInstance Win32_Process -Filter "ProcessId=${Number(pid)}").CommandLine`],
        { encoding: 'utf8', windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] },
      );
    }
    // Senza una locale UTF-8 (LANG non impostata, come capita ai processi avviati da un'app) ps scrive gli accenti
    // come "M-C\240" e il profilo non si riconosce più.
    return execFileSync('/bin/ps', ['-ww', '-o', 'command=', '-p', String(pid)], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      env: { ...process.env, LC_ALL: 'en_US.UTF-8' },
    });
  } catch {
    return '';
  }
}

// Termina Chrome e i suoi processi figli e attende che il processo principale sia uscito.
async function termina(pid) {
  if (process.platform === 'win32') {
    const taskkill = path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'taskkill.exe');
    try {
      execFileSync(taskkill, ['/pid', String(pid), '/t', '/f'], { stdio: 'ignore', windowsHide: true });
    } catch {} // già uscito
  } else {
    try {
      process.kill(pid, 'SIGTERM');
    } catch {}
  }
  const fine = Date.now() + ATTESA_CHIUSURA_MS;
  while (vivo(pid) && Date.now() < fine) await pausa(50);
  if (vivo(pid)) {
    try {
      process.kill(pid, 'SIGKILL');
    } catch {}
    while (vivo(pid)) await pausa(50);
  }
}

// File ancora presenti in un profilo che non si è cancellato: servono a capire chi li blocca.
function restano(profilo) {
  try {
    const file = fs.readdirSync(profilo, { recursive: true, withFileTypes: true }).filter((x) => !x.isDirectory()).map((x) => path.relative(profilo, path.join(x.parentPath, x.name)));
    return { quanti: file.length, file: file.slice(0, 10) };
  } catch {
    return { quanti: null, file: [] };
  }
}

// Su Windows i file del profilo possono restare bloccati per un attimo dopo la chiusura di Chrome: si riprova fino a
// `fine` (Date.now()). Possono anche restarlo a lungo (28/12/2026: ogni render del corso nel canvas, causa ignota) e
// aspettare non serve: si lascia la cartella, che senza chrome.pid vivo toccherà al prossimo pulisciOrfani.
// Restituisce null, oppure { codice, quanti, file } di ciò che è rimasto (percorsi relativi al profilo: vanno nel registro).
const ATTESA_PROFILO_MS = 2000;
// Per tutti i profili orfani insieme, e solo se toccati nell'ultimo minuto: il loro Chrome può essere appena morto (su un PC
// lento non basta un secondo). Uno più vecchio ancora bloccato lo resterà: un tentativo e via.
const ATTESA_ORFANI_MS = 5000;
const ORFANO_RECENTE_MS = 60000;
async function cancellaProfilo(profilo, fine) {
  for (;;) {
    try {
      fs.rmSync(profilo, { recursive: true, force: true });
      return null;
    } catch (e) {
      if (Date.now() >= fine) return { codice: e.code ?? 'EIGNOTO', ...restano(profilo) };
    }
    await pausa(100);
  }
}

let contatore = 0;
function nuovoProfilo() {
  fs.mkdirSync(cartellaProfili(), { recursive: true });
  for (;;) {
    const profilo = path.join(cartellaProfili(), `${process.pid}-${++contatore}`);
    try {
      fs.mkdirSync(profilo);
      return profilo;
    } catch (e) {
      if (e.code !== 'EEXIST') throw e; // resto di un processo morto con lo stesso pid: si prova il numero dopo
    }
  }
}

// Pid del Chrome ancora attivo su un profilo di un render morto, altrimenti null.
function chromeAttivo(profilo) {
  let pid = null;
  try {
    pid = Number(fs.readFileSync(path.join(profilo, 'chrome.pid'), 'utf8')) || null;
  } catch {}
  return pid && vivo(pid) && rigaDiComando(pid).includes(profilo) ? pid : null;
}

// Profili che non si cancellano e si riusano: <os.tmpdir()>/os-engine/profili-canvas/<n>/, il primo libero. È occupato se
// <n>.pid contiene il pid di un render vivo. Su Windows, dopo un render lungo, la cartella Default del profilo del Chrome
// installato resta negata a tutti i programmi tranne Chrome (28/12/2026, forse l'antivirus): un profilo nuovo per render
// lascerebbe ogni volta circa 50 MB. I file che servono al motore sono nella radice del profilo, che resta libera.
async function profiloRiusato() {
  const cartella = path.join(os.tmpdir(), 'os-engine', 'profili-canvas');
  fs.mkdirSync(cartella, { recursive: true });
  for (let n = 1; ; n++) {
    const profilo = path.join(cartella, String(n));
    const segnaposto = `${profilo}.pid`;
    const prendi = () => {
      try {
        fs.writeFileSync(segnaposto, String(process.pid), { flag: 'wx' });
        return true;
      } catch (e) {
        if (e.code !== 'EEXIST') throw e;
        return false;
      }
    };
    if (!prendi()) {
      let padrone = 0;
      try {
        padrone = Number(fs.readFileSync(segnaposto, 'utf8'));
      } catch {}
      if (!padrone || vivo(padrone)) continue; // vuoto: un altro render lo sta scrivendo
      fs.rmSync(segnaposto, { force: true });
      if (!prendi()) continue;
    }
    fs.mkdirSync(profilo, { recursive: true });
    const orfano = chromeAttivo(profilo);
    if (orfano) await termina(orfano);
    fs.rmSync(path.join(profilo, 'DevToolsActivePort'), { force: true }); // la porta della volta prima
    return { profilo, libera: () => fs.rmSync(segnaposto, { force: true }) };
  }
}

// Porta scritta da Chrome in <profilo>/DevToolsActivePort (prima riga) quando è pronto a ricevere connessioni.
function leggiPorta(profilo) {
  try {
    const [porta, percorsoWs] = fs.readFileSync(path.join(profilo, 'DevToolsActivePort'), 'utf8').split('\n');
    const n = Number(porta);
    return Number.isInteger(n) && n > 0 && percorsoWs ? n : null;
  } catch {
    return null;
  }
}

const chromeAperti = new Set();
// Se il processo del render esce normalmente senza chiudere Chrome, lo si termina qui (solo codice sincrono).
process.on('exit', () => {
  for (const pid of chromeAperti) {
    try {
      process.kill(pid);
    } catch {}
  }
});

// `priorita`: 'normale' (predefinita: l'anteprima la usa una persona) o 'bassa' (render), vedi eseguiConPriorita.
// `eseguibile`: un altro Chrome al posto di quello del motore (cattura-canvas.mjs).
// `riusa`: profilo da tenere e riusare (profiloRiusato) invece di uno nuovo da cancellare alla chiusura.
export async function avviaChrome({ flagAggiuntivi = [], priorita = 'normale', eseguibile, riusa = false } = {}) {
  const chrome = eseguibile ?? percorsoChrome();
  const { profilo, libera } = riusa ? await profiloRiusato() : { profilo: nuovoProfilo(), libera: null };
  const log = fs.openSync(path.join(profilo, 'chrome.log'), 'w');
  let proc;
  try {
    proc = eseguiConPriorita(priorita, spawn, chrome, [`--user-data-dir=${profilo}`, '--remote-debugging-port=0', ...FLAG, ...flagAggiuntivi, 'about:blank'], {
      stdio: ['ignore', 'ignore', log],
      windowsHide: true,
    });
  } finally {
    fs.closeSync(log);
  }
  const uscita = new Promise((r) => proc.once('exit', r));
  let erroreAvvio = null;
  proc.once('error', (e) => { erroreAvvio = e; });
  if (proc.pid) {
    fs.writeFileSync(path.join(profilo, 'chrome.pid'), String(proc.pid));
    chromeAperti.add(proc.pid);
  }

  let chiusura = null;
  let guardia = null;
  // Restituisce ciò che resta del profilo se non si è potuto cancellare (cancellaProfilo), altrimenti null.
  const chiudi = () => {
    clearTimeout(guardia);
    guardia = null;
    chiusura ??= (async () => {
      if (proc.pid && proc.exitCode === null && proc.signalCode === null) {
        await termina(proc.pid);
        await uscita;
      }
      chromeAperti.delete(proc.pid);
      if (!libera) return cancellaProfilo(profilo, Date.now() + ATTESA_PROFILO_MS);
      libera();
      return null;
    })();
    return chiusura;
  };

  const fine = Date.now() + ATTESA_AVVIO_MS;
  let porta = leggiPorta(profilo);
  while (!porta) {
    const uscito = erroreAvvio || proc.exitCode !== null || proc.signalCode !== null;
    if (uscito || Date.now() > fine) {
      let dettagli = '';
      try {
        dettagli = fs.readFileSync(path.join(profilo, 'chrome.log'), 'utf8').slice(-2000);
      } catch {}
      await chiudi();
      const motivo = erroreAvvio ? erroreAvvio.message : uscito ? `uscito con ${proc.signalCode ?? `codice ${proc.exitCode}`}` : `nessuna porta dopo ${ATTESA_AVVIO_MS / 1000} s`;
      throw new Error(`Chrome non si è avviato (${motivo}): ${chrome}\n${dettagli}`);
    }
    await pausa(50);
    porta = leggiPorta(profilo);
  }
  const c = { porta, profilo, chiudi };
  // Su Windows il processo GPU di Chrome si porta da sé a «sopra il normale» appena parte (gpu_main.cc di Chromium),
  // quindi non eredita la priorità bassa: lo si abbassa qui. Una volta sola non basta: il processo GPU può partire dopo
  // (alla prima scheda) o ripartire, e allora restava «sopra il normale» per tutto il render (CI Windows, 3/12/2026:
  // `--type=gpu-process` a priorità normale o più alta in 3 esecuzioni su 4). Su Windows quindi una guardia ripete il
  // controllo finché Chrome è aperto: ogni GUARDIA_FITTA_MS nei primi GUARDIA_FITTA_VOLTE giri, poi ogni GUARDIA_MS.
  // Ogni giro è una richiesta DevTools (SystemInfo.getProcessInfo). Gli errori non fermano il render.
  if (priorita === 'bassa') {
    try {
      await abbassaGpu(c);
    } catch {}
    if (process.platform === 'win32') {
      let giri = 0;
      const prossimo = () => {
        guardia = setTimeout(async () => {
          try {
            await abbassaGpu(c);
          } catch {}
          giri++;
          if (guardia) prossimo();
        }, giri < GUARDIA_FITTA_VOLTE ? GUARDIA_FITTA_MS : GUARDIA_MS);
        guardia.unref();
      };
      prossimo();
    }
  }
  return c;
}

// Processi di un Chrome di avviaChrome: [{ type: 'browser' | 'renderer' | 'GPU' | …, id: pid, cpuTime }],
// dal protocollo DevTools (SystemInfo.getProcessInfo), senza ps né PowerShell.
export async function elencoProcessi({ porta, profilo }) {
  const percorsoWs = fs.readFileSync(path.join(profilo, 'DevToolsActivePort'), 'utf8').split('\n')[1].trim();
  const ws = new WebSocket(`ws://127.0.0.1:${porta}${percorsoWs}`);
  try {
    return await new Promise((ok, ko) => {
      const limite = setTimeout(() => ko(new Error('SystemInfo.getProcessInfo: nessuna risposta in 10 s')), 10000);
      ws.onopen = () => ws.send(JSON.stringify({ id: 1, method: 'SystemInfo.getProcessInfo' }));
      ws.onmessage = (e) => {
        const m = JSON.parse(e.data);
        if (m.id !== 1) return;
        clearTimeout(limite);
        if (m.error) ko(new Error(`SystemInfo.getProcessInfo: ${m.error.message}`));
        else ok(m.result.processInfo);
      };
      ws.onerror = () => {
        clearTimeout(limite);
        ko(new Error(`Connessione a DevTools non riuscita (porta ${porta})`));
      };
    });
  } finally {
    ws.close();
  }
}

const GUARDIA_FITTA_MS = 250;
const GUARDIA_FITTA_VOLTE = 20; // i primi 5 secondi
const GUARDIA_MS = 2000;

// Porta i processi GPU di un Chrome di avviaChrome a priorità bassa (mai più alta di com'è già).
export async function abbassaGpu(c) {
  const { PRIORITY_BELOW_NORMAL } = os.constants.priority;
  for (const p of await elencoProcessi(c)) {
    if (p.type === 'GPU' && os.getPriority(p.id) < PRIORITY_BELOW_NORMAL) os.setPriority(p.id, PRIORITY_BELOW_NORMAL);
  }
}

// Chiude i Chrome rimasti da render terminati senza chiuderli (pid del render non più vivo) e ne cancella il profilo.
// Non tocca i profili dei render ancora vivi, anche se appartengono ad altri processi.
// Restituisce quanti profili orfani ha chiuso.
export async function pulisciOrfani() {
  let nomi;
  try {
    nomi = fs.readdirSync(cartellaProfili());
  } catch {
    return 0;
  }
  let chiusi = 0;
  const fine = Date.now() + ATTESA_ORFANI_MS;
  for (const nome of nomi) {
    const m = /^(\d+)-\d+$/.exec(nome);
    if (!m || vivo(Number(m[1]))) continue;
    const profilo = path.join(cartellaProfili(), nome);
    const attivo = chromeAttivo(profilo);
    if (attivo) await termina(attivo);
    const toccato = fs.statSync(profilo, { throwIfNoEntry: false })?.mtimeMs ?? 0;
    const recente = attivo || Date.now() - toccato < ORFANO_RECENTE_MS;
    const rimasto = await cancellaProfilo(profilo, recente ? fine : 0);
    if (!rimasto || attivo) chiusi++;
  }
  return chiusi;
}
