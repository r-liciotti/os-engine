// Aiuti condivisi dai test (non fanno parte del motore).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { avviaChrome } from '../render/chrome.mjs';
import { compila } from '../render/compila.mjs';

// Processi la cui riga di comando contiene `testo` (es. la cartella di un profilo Chrome).
// Mac: `ps`; Windows: `Get-CimInstance Win32_Process` via PowerShell. Restituisce [{ pid, comando }].
export function processiAttivi(testo) {
  if (process.platform === 'win32') {
    const powershell = path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
    const cercato = testo.replaceAll("'", "''");
    const script =
      '[Console]::OutputEncoding=[System.Text.Encoding]::UTF8; ' + // PowerShell 5.1 scrive nella codepage OEM
      `Get-CimInstance Win32_Process | Where-Object { $_.ProcessId -ne $PID -and $_.CommandLine -and $_.CommandLine.Contains('${cercato}') } | ` +
      `ForEach-Object { "$($_.ProcessId)\`t$($_.CommandLine)" }`;
    const out = execFileSync(powershell, ['-NoProfile', '-NonInteractive', '-Command', script], { encoding: 'utf8', windowsHide: true });
    return righe(out);
  }
  const out = execFileSync('/bin/ps', ['-axww', '-o', 'pid=', '-o', 'command='], { encoding: 'utf8', env: { ...process.env, LC_ALL: 'en_US.UTF-8' } }); // accenti non codificati
  return out
    .split('\n')
    .map((r) => r.trim().match(/^(\d+)\s+(.*)$/))
    .filter((m) => m && m[2].includes(testo))
    .map((m) => ({ pid: Number(m[1]), comando: m[2] }));
}

// Il processo `pid` e tutti i suoi discendenti (i figli di Chrome non hanno il profilo nella riga di comando).
// Mac: `ps`; Windows: `Get-CimInstance Win32_Process`, con l'orario di avvio in ms per `discendenti`. Restituisce [{ pid, comando }].
export function alberoProcessi(pid) {
  let tutti;
  if (process.platform === 'win32') {
    const powershell = path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
    const script = '[Console]::OutputEncoding=[System.Text.Encoding]::UTF8; Get-CimInstance Win32_Process | ForEach-Object { "$($_.ProcessId)`t$($_.ParentProcessId)`t$(if ($_.CreationDate) { [long]($_.CreationDate.ToFileTimeUtc() / 10000) })`t$($_.CommandLine)" }';
    const out = execFileSync(powershell, ['-NoProfile', '-NonInteractive', '-Command', script], { encoding: 'utf8', windowsHide: true });
    tutti = out.split(/\r?\n/).filter(Boolean).map((r) => {
      const [p, pp, avvio, ...resto] = r.split('\t');
      return { pid: Number(p), ppid: Number(pp), avvio: avvio ? Number(avvio) : undefined, comando: resto.join('\t') };
    });
  } else {
    const out = execFileSync('/bin/ps', ['-axww', '-o', 'pid=', '-o', 'ppid=', '-o', 'command='], { encoding: 'utf8', env: { ...process.env, LC_ALL: 'en_US.UTF-8' } });
    tutti = out.split('\n').map((r) => r.trim().match(/^(\d+)\s+(\d+)\s+(.*)$/)).filter(Boolean).map((m) => ({ pid: Number(m[1]), ppid: Number(m[2]), comando: m[3] }));
  }
  return discendenti(tutti, pid).map(({ pid: p, comando }) => ({ pid: p, comando }));
}

// `pid` e i suoi discendenti in `tutti` ([{ pid, ppid, avvio?, comando }]). Su Windows il ParentProcessId di un processo
// il cui padre è uscito resta quello vecchio e il pid può essere stato riassegnato (per esempio a un processo di Chrome):
// se si conoscono gli orari di avvio, un processo è figlio solo se è nato dopo il padre.
export function discendenti(tutti, pid) {
  const avvio = new Map(tutti.map((p) => [p.pid, p.avvio]));
  const albero = new Set([pid]);
  const figlio = (p) => albero.has(p.ppid) && !albero.has(p.pid) && !(p.avvio < avvio.get(p.ppid));
  for (let cresciuto = true; cresciuto;) {
    cresciuto = false;
    for (const p of tutti) if (figlio(p)) { albero.add(p.pid); cresciuto = true; }
  }
  return tutti.filter((p) => albero.has(p.pid));
}

// Priorità di un processo: 'bassa' (Mac: nice ≥ 10; Windows: priorità di base ≤ 6, cioè «sotto il normale» o meno)
// oppure 'normale'. null se il processo non esiste più.
// Priorità grezza di un processo: classe base di Windows (Win32_Process.Priority: 4 inattiva, 6 sotto il normale,
// 8 normale, 10 sopra il normale, 13 alta) o nice del Mac. null se il processo non c'è più.
export function prioritaGrezza(pid) {
  try {
    if (process.platform === 'win32') {
      const powershell = path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
      const out = execFileSync(powershell, ['-NoProfile', '-NonInteractive', '-Command', `(Get-CimInstance Win32_Process -Filter "ProcessId=${Number(pid)}").Priority`], {
        encoding: 'utf8', windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'],
      }).trim();
      return out === '' ? null : Number(out);
    }
    const out = execFileSync('/bin/ps', ['-o', 'nice=', '-p', String(pid)], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    return out === '' ? null : Number(out);
  } catch {
    return null;
  }
}

// 'bassa' (Windows: sotto il normale o meno; Mac: nice 10 o più), 'normale' (tutto il resto), null se non c'è più.
export function prioritaProcesso(pid) {
  return etichettaPriorita(prioritaGrezza(pid));
}

// Da priorità grezza a 'bassa' / 'normale' / null.
export function etichettaPriorita(v) {
  if (v === null) return null;
  if (process.platform === 'win32') return v <= 6 ? 'bassa' : 'normale';
  return v >= 10 ? 'bassa' : 'normale';
}

function righe(out) {
  return out
    .split(/\r?\n/)
    .filter(Boolean)
    .map((r) => {
      const [pid, ...resto] = r.split('\t');
      return { pid: Number(pid), comando: resto.join('\t') };
    });
}

export const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

// Ripete `prova` finché restituisce un valore vero o scade il tempo; restituisce l'ultimo valore.
export async function attendi(prova, ms = 10000, passo = 200) {
  const fine = Date.now() + ms;
  let v = await prova();
  while (!v && Date.now() < fine) {
    await pausa(passo);
    v = await prova();
  }
  return v;
}

// Client DevTools minimo su una pagina (WebSocket globale di Node), come nel prototipo.
async function connetti(urlWs) {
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
  });
  const cdp = (method, params = {}) =>
    new Promise((r, j) => {
      const n = ++id;
      attese.set(n, (m) => (m.error ? j(new Error(`${method}: ${m.error.message}`)) : r(m.result)));
      ws.send(JSON.stringify({ id: n, method, params }));
    });
  return { ws, cdp };
}

// Compila `ingresso` in una cartella temporanea, apre la composizione in un Chrome nostro e porta la finestra
// alle dimensioni di window.__info. `chiudi()` chiude Chrome e cancella la cartella (va chiamata in finally).
export async function apriComposizione({ ingresso, composizione, props = {}, publicDir, flagChrome = [] }) {
  const temporanea = fs.mkdtempSync(path.join(os.tmpdir(), 'os-engine-pagina-'));
  const cartella = path.join(temporanea, 'pagina');
  let chrome = null;
  let ws = null;
  const chiudi = async () => {
    try {
      ws?.close();
    } catch {}
    await chrome?.chiudi();
    // prima il collegamento: la cartella collegata non si tocca; se non si riesce a toglierlo la cartella temporanea resta
    try {
      fs.unlinkSync(path.join(cartella, 'public'));
    } catch (e) {
      if (e.code !== 'ENOENT') return;
    }
    fs.rmSync(temporanea, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  };
  try {
    const pub = publicDir ?? path.join(temporanea, 'public-vuota');
    fs.mkdirSync(pub, { recursive: true });
    const { html } = await compila({ ingresso: path.resolve(ingresso), publicDir: pub, cartella });
    chrome = await avviaChrome({ flagAggiuntivi: flagChrome });
    const scheda = await (await fetch(`http://127.0.0.1:${chrome.porta}/json/new?about:blank`, { method: 'PUT' })).json();
    const conn = await connetti(scheda.webSocketDebuggerUrl);
    ws = conn.ws;
    const { cdp } = conn;
    const valuta = async (expr) => {
      const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(`${expr}: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
      return r.result.value;
    };
    await cdp('Page.enable');
    await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `window.__RENDER = ${JSON.stringify({ composizione, props })};` });
    await cdp('Page.navigate', { url: pathToFileURL(html).href });
    const stato = await attendi(() => valuta('window.__errore ? "errore" : window.__pronto === true ? "pronta" : ""').catch(() => ''), 30000, 50);
    if (stato !== 'pronta') throw new Error(stato === 'errore' ? await valuta('window.__errore') : `pagina non pronta dopo 30 s: ${composizione}`);
    const info = await valuta('window.__info');
    await cdp('Emulation.setDeviceMetricsOverride', { width: info.width, height: info.height, deviceScaleFactor: 1, mobile: false });
    const screenshot = async () => {
      const { data } = await cdp('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: info.width, height: info.height, scale: 1 } });
      return Buffer.from(data, 'base64');
    };
    return { valuta, screenshot, chiudi };
  } catch (e) {
    await chiudi();
    throw e;
  }
}
