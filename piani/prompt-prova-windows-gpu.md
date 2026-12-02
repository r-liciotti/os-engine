You are on the same Windows PC as the Task 10 test (i9-11900H, 16 GB, NVIDIA RTX 3050 Ti Laptop + Intel UHD). The videocorsi project is in `%USERPROFILE%\Documents\Video corsi à\videocorsi`; the os-engine repository is the clone you used for `piani/risultati-windows-task10.md`.

Goal: measure, on this PC, (1) the PC test of os-engine v0.1.4, (2) whether Chrome's GPU options make the screenshots cheaper, (3) the full Elite render with v0.1.4 against the old defaults. This is a **measurement**: do not change any code of os-engine or videocorsi, do not commit anything except the results file, work in PowerShell as the normal user.

Before starting: laptop **on power**, Windows power mode «Best performance», other programs closed (browsers, Teams, OneDrive sync paused). Write in the results the CPU load you see in Task Manager before step 1.

## 1. os-engine v0.1.4 and the PC test

In the os-engine clone:

```
git checkout main
git pull
git log --oneline -2          # expected: this prompt's commit, then 0b4a68a Versione 0.1.4 ...
npm ci
npm run strumenti -- --prova *> prova-pc.txt
Get-Content prova-pc.txt
Get-Content (Join-Path $env:LOCALAPPDATA 'os-engine\configurazione-pc.json')
```

Expected: one line per configuration measured (frames/s), then the choice with the reason; at most ~90 s. Keep the chosen `processi` × `schede`: call them P and S below.

## 2. Chrome GPU options (screenshots only, no FFmpeg)

Check that the Elite course is the active one: `src\attivo\dati.ts` in videocorsi must contain `elite-aziende`. If not, run `node .claude/skills/videocorso-alpha/scripts/attiva.mjs elite-aziende` in videocorsi.

Save this script as `%TEMP%\flag-gpu.mjs` (exactly as written):

```js
// Screenshot JPEG 95 (senza FFmpeg) con N Chrome × M schede: fotogrammi/s, tempo di CPU per tipo di processo di Chrome,
// renderer WebGL (per sapere se Chrome usa davvero la scheda grafica) e PNG di controllo.
// Uso: node flag-gpu.mjs --motore <clone os-engine> --ingresso <src/index.ts> --public-dir <dir> --nome <n> --png <dir>
//        [--composizione Video] [--da 3000] [--a 3800] [--processi 4] [--schede 8] [-- flag di Chrome...]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const argv = process.argv.slice(2);
const sep = argv.indexOf('--');
const flag = sep >= 0 ? argv.slice(sep + 1) : [];
const opz = {};
for (let i = 0; i < (sep >= 0 ? sep : argv.length); i += 2) opz[argv[i].replace(/^--/, '')] = argv[i + 1];
const richiesti = ['motore', 'ingresso', 'public-dir', 'nome', 'png'];
for (const r of richiesti) if (!opz[r]) { console.error(`manca --${r}`); process.exit(2); }
const composizione = opz.composizione ?? 'Video';
const DA = Number(opz.da ?? 3000), A = Number(opz.a ?? 3800);
const PROCESSI = Number(opz.processi ?? 4), SCHEDE = Number(opz.schede ?? 8);
const modulo = (nome) => import(pathToFileURL(path.join(opz.motore, 'render', nome)).href);
const { compila } = await modulo('compila.mjs');
const { avviaChrome, elencoProcessi } = await modulo('chrome.mjs');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'flag-gpu-'));
const { html } = await compila({ ingresso: path.resolve(opz.ingresso), publicDir: path.resolve(opz['public-dir']), cartella: path.join(dir, 'pagina') });
const chrome = await Promise.all(Array.from({ length: PROCESSI }, () => avviaChrome({ flagAggiuntivi: flag })));

async function scheda(porta) {
  const s = await (await fetch(`http://127.0.0.1:${porta}/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(s.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r, { once: true }));
  let id = 0;
  const attese = new Map();
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    if (m.id && attese.has(m.id)) { attese.get(m.id)(m); attese.delete(m.id); }
  });
  const cdp = (method, params = {}) => new Promise((r, j) => {
    const n = ++id;
    attese.set(n, (m) => (m.error ? j(new Error(method + ': ' + m.error.message)) : r(m.result)));
    ws.send(JSON.stringify({ id: n, method, params }));
  });
  const valuta = async (expression) => (await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result.value;
  await cdp('Page.enable');
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `window.__RENDER = ${JSON.stringify({ composizione, props: {} })};` });
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await cdp('Page.navigate', { url: pathToFileURL(html).href });
  for (;;) {
    const st = await valuta('window.__errore ? "e" : window.__pronto === true ? "ok" : ""').catch(() => '');
    if (st === 'ok') break;
    if (st === 'e') throw new Error(await valuta('window.__errore'));
    await new Promise((r) => setTimeout(r, 50));
  }
  return { cdp, valuta, ws };
}
const schede = await Promise.all(Array.from({ length: SCHEDE }, (_, i) => scheda(chrome[i % PROCESSI].porta)));
const info = await schede[0].valuta('window.__info');
const clip = { x: 0, y: 0, width: info.width, height: info.height, scale: 1 };
const scatta = (s, format) => s.cdp('Page.captureScreenshot', { format, ...(format === 'jpeg' ? { quality: 95 } : {}), optimizeForSpeed: true, clip });
const webgl = await schede[0].valuta(`(() => { const g = document.createElement('canvas').getContext('webgl');
  if (!g) return 'nessun WebGL'; const d = g.getExtension('WEBGL_debug_renderer_info');
  return d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER); })()`);

// riscaldamento
await Promise.all(schede.map(async (s, i) => { await s.valuta(`window.__vai(${Math.max(0, DA - 50 + i)}, 1, 0)`); await scatta(s, 'jpeg'); }));

const cpu = async () => {
  const somma = {};
  for (const c of chrome) for (const p of await elencoProcessi(c)) somma[p.type] = (somma[p.type] ?? 0) + p.cpuTime;
  return somma;
};
const prima = await cpu();
const t0 = performance.now();
let prossimo = DA;
await Promise.all(schede.map(async (s) => {
  for (;;) {
    const f = prossimo++;
    if (f >= A) return;
    await s.valuta(`window.__vai(${f}, 1, 0)`);
    await scatta(s, 'jpeg');
  }
}));
const secondi = (performance.now() - t0) / 1000;
const dopo = await cpu();
const cpuS = Object.fromEntries(Object.keys(dopo).filter((k) => dopo[k] - (prima[k] ?? 0) > 0.05).map((k) => [k, Math.round((dopo[k] - (prima[k] ?? 0)) * 10) / 10]));
const totale = Object.values(cpuS).reduce((a, b) => a + b, 0);

fs.mkdirSync(opz.png, { recursive: true });
const controllo = [DA + Math.floor((A - DA) / 8), DA + Math.floor((A - DA) / 2), A - Math.floor((A - DA) / 8)];
for (const f of controllo) {
  await schede[0].valuta(`window.__vai(${f}, 1, 0)`);
  const { data } = await scatta(schede[0], 'png');
  fs.writeFileSync(path.join(opz.png, `${opz.nome}-${f}.png`), Buffer.from(data, 'base64'));
}
console.log(JSON.stringify({
  nome: opz.nome, flag: flag.join(' '), parallelo: `${PROCESSI}x${SCHEDE}`, webgl,
  fps: Math.round(((A - DA) / secondi) * 10) / 10, secondi: Math.round(secondi * 10) / 10,
  cpuSecondi: cpuS, cpuMsPerFotogramma: Math.round((totale * 1000) / (A - DA)),
}));
for (const s of schede) s.ws.close();
await Promise.all(chrome.map((c) => c.chiudi()));
fs.rmSync(dir, { recursive: true, force: true });
process.exit(0);
```

Then run 5 configurations × 3 rounds, alternating (replace `<CLONE>` with the os-engine clone path, P and S with the values from step 1):

```
$m = '<CLONE>'
$v = Join-Path $env:USERPROFILE 'Documents\Video corsi à\videocorsi'
$png = Join-Path $env:TEMP 'flag-gpu-png'
$conf = [ordered]@{
  'base' = @()
  'disable-gpu' = @('--disable-gpu')
  'disable-gpu-compositing' = @('--disable-gpu-compositing')
  'd3d11' = @('--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist')
  'd3d11-hp' = @('--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--force_high_performance_gpu')
}
$out = Join-Path $env:TEMP 'flag-gpu.txt'
Remove-Item $out -ErrorAction SilentlyContinue
foreach ($giro in 1..3) {
  foreach ($nome in $conf.Keys) {
    node "$env:TEMP\flag-gpu.mjs" --motore $m --ingresso "$v\src\index.ts" --public-dir "$v\corsi\elite-aziende\public" `
      --nome $nome --png $png --processi P --schede S -- @($conf[$nome]) | Tee-Object -Append $out
  }
}
```

Each line is JSON with `webgl` (which renderer Chrome really uses: `SwiftShader` = software, otherwise the name of the graphics card), `fps`, `cpuSecondi` per Chrome process type and `cpuMsPerFotogramma`. If a configuration fails, write its error and go on with the others.

Then the fidelity of each configuration against `base` (PNG of the same frame), with the os-engine FFmpeg:

```
$ff = Join-Path $env:LOCALAPPDATA 'os-engine\ffmpeg\bin\ffmpeg.exe'
Get-ChildItem $png -Filter 'base-*.png' | ForEach-Object {
  $f = $_.Name -replace '^base-', ''
  foreach ($nome in 'disable-gpu','disable-gpu-compositing','d3d11','d3d11-hp') {
    $b = Join-Path $png "$nome-$f"
    if (Test-Path $b) { $r = & $ff -hide_banner -i $_.FullName -i $b -lavfi ssim -f null - 2>&1 | Select-String 'All:'; "$nome $f $r" }
  }
}
```

(If `ffmpeg.exe` is not there, find it under `%LOCALAPPDATA%\os-engine\ffmpeg\`.)

## 3. Full Elite render: v0.1.4 with the PC choice against the old defaults

From videocorsi, with the os-engine **clone** (not `node_modules`), so the engine is v0.1.4. The two renders take 10-15 min each; do not use the PC in the meantime.

```
$v = Join-Path $env:USERPROFILE 'Documents\Video corsi à\videocorsi'
Set-Location $v
$r = Join-Path $env:TEMP 'elite-prova'
New-Item -ItemType Directory -Force $r | Out-Null
node "$m\render\render.mjs" "$v\src\index.ts" Video "$r\elite-pc.mp4" --public-dir "$v\corsi\elite-aziende\public" --avanzamento json | Select-Object -Last 1 | Tee-Object (Join-Path $r 'fine-pc.json')
node "$m\render\render.mjs" "$v\src\index.ts" Video "$r\elite-1x4.mp4" --public-dir "$v\corsi\elite-aziende\public" --processi 1 --schede 4 --avanzamento json | Select-Object -Last 1 | Tee-Object (Join-Path $r 'fine-1x4.json')
```

From each `fine` line keep: `secondi`, `misure.fasi`, `parallelo`, and `misure.screenshotMs / misure.disegnati` (ms per screenshot). For reference, on 2026-12-01 the Elite render with os-engine v0.1.1 (PNG screenshots, 1 × 4) took 795.7 s on this PC.

Then delete `%TEMP%\elite-prova`, `%TEMP%\flag-gpu-png` and `%TEMP%\flag-gpu.mjs`.

## 4. Results

Write `piani/risultati-windows-gpu.md` in the os-engine clone, in Italian, with:
- CPU load before the start, power mode;
- step 1: the whole `prova-pc.txt` and the choice P × S;
- step 2: a table with one row per configuration: `webgl`, median `fps` of the 3 rounds, median `cpuMsPerFotogramma`, median CPU seconds of the `GPU` process; then the SSIM lines;
- step 3: a table with the two renders (seconds, P × S, ms per screenshot, phases) and the ratio against 795.7 s;
- any error, with the exact message.

Commit and push only that file, as before.
