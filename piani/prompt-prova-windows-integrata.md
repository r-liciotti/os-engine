You are on the same Windows PC as `piani/risultati-windows-gpu-render.md` (i9-11900H, 16 GB, NVIDIA RTX 3050 Ti Laptop + Intel UHD). The os-engine repository is the clone you used last time.

Goal: one question only. os-engine will choose the graphics on Windows in this order: dedicated card → integrated graphics → processor (`piani/2026-12-02-scheda-grafica-design.md`, branch `scheda-grafica`). For the second step it needs a Chrome flag that asks for the **integrated** GPU on a PC that also has a dedicated one, **without** touching the Windows graphics preference. Chromium has `--force_low_power_gpu`; we never tried it. Find out which GPU Chrome really uses with it.

This is a **measurement**: nothing of os-engine changes, nothing is committed except the results file. Work in PowerShell as the normal user. Time: about 5 minutes. Laptop on power, your own Chrome closed.

Write in the results this output:

```
Get-CimInstance Win32_VideoController | Select-Object Name, DriverVersion, DriverDate | Format-Table -AutoSize
```

Also check that there is **no** graphics preference for Chrome headless (the last test removed it):

```
$k = 'HKCU:\Software\Microsoft\DirectX\UserGpuPreferences'
Get-ItemProperty $k -ErrorAction SilentlyContinue | Format-List    # expected: no entry for chrome-headless-shell.exe
```

If there is one for `chrome-headless-shell.exe`, stop and write it in the results: the measurement would not mean anything.

## 1. Branch and tools

In the os-engine clone:

```
git fetch origin
git checkout gpu-windows
git pull
git status --short            # expected: nothing (prova-pc.txt from before is fine)
npm ci
npm run strumenti -- --senza-prova
```

## 2. Script

Save as `%TEMP%\nome-gpu.mjs` (exactly as written). It starts the engine's Chrome with the given flags, reads the WebGL renderer Chrome is really using and the GPUs Chrome sees, and closes Chrome.

```js
// Usage: node nome-gpu.mjs <os-engine clone> "<flags separated by spaces>"
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [clone, flag = ''] = process.argv.slice(2);
const { avviaChrome } = await import(pathToFileURL(path.join(clone, 'render', 'chrome.mjs')).href);
const ESPRESSIONE = "(() => { const g = document.createElement('canvas').getContext('webgl'); if (!g) return null; " +
  "const d = g.getExtension('WEBGL_debug_renderer_info'); return d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : null; })()";

const chiama = (url, method, params = {}) => new Promise((ok, ko) => {
  const ws = new WebSocket(url);
  const limite = setTimeout(() => { ws.close(); ko(new Error(`${method}: no answer in 10 s`)); }, 10000);
  ws.onopen = () => ws.send(JSON.stringify({ id: 1, method, params }));
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id !== 1) return;
    clearTimeout(limite);
    ws.close();
    m.error ? ko(new Error(m.error.message)) : ok(m.result);
  };
  ws.onerror = () => { clearTimeout(limite); ko(new Error('DevTools connection failed')); };
});

const c = await avviaChrome({ flagAggiuntivi: flag.split(' ').filter(Boolean) });
try {
  const versione = await (await fetch(`http://127.0.0.1:${c.porta}/json/version`)).json();
  const info = await chiama(versione.webSocketDebuggerUrl, 'SystemInfo.getInfo');
  const scheda = await (await fetch(`http://127.0.0.1:${c.porta}/json/new?about:blank`, { method: 'PUT' })).json();
  const r = await chiama(scheda.webSocketDebuggerUrl, 'Runtime.evaluate', { expression: ESPRESSIONE, returnByValue: true });
  console.log(JSON.stringify({
    flag,
    webgl: r.result.value,
    schede: (info.gpu?.devices ?? []).map((d) => ({ produttore: d.vendorString || d.vendorId, modello: d.deviceString || d.deviceId, driver: d.driverVersion, attiva: d.active ?? null })),
  }));
} finally {
  await c.chiudi();
}
```

## 3. Measure

```
$m = (Get-Location).Path
$out = Join-Path $env:TEMP 'nome-gpu.jsonl'
Remove-Item $out -ErrorAction SilentlyContinue
$gruppi = @(
  '--enable-gpu --use-angle=d3d11 --force_high_performance_gpu',
  '--enable-gpu --use-angle=d3d11 --force_low_power_gpu',
  '--enable-gpu --use-angle=d3d11'
)
foreach ($giro in 1..3) {
  foreach ($f in $gruppi) {
    node "$env:TEMP\nome-gpu.mjs" $m $f | Tee-Object -FilePath $out -Append
  }
}
```

Expected: 9 lines. For each, look at `webgl`: `NVIDIA …` = dedicated, `Intel …` = integrated, `SwiftShader` = processor. If a line is an error instead of JSON, copy the error exactly.

## 4. Results

Write `piani/risultati-windows-integrata.md` in the os-engine clone, in Italian, with:
- the `Win32_VideoController` table and the graphics-preference check;
- a table with one row per flag group and one column per round, with the GPU named in `webgl` (NVIDIA / Intel / SwiftShader);
- the `schede` list of one line (what Chrome sees, with `attiva`);
- the 9 lines of `%TEMP%\nome-gpu.jsonl` as they are;
- a one-line answer: **with `--force_low_power_gpu` Chrome uses the Intel in all 3 rounds: yes / no**;
- any error, with the exact message.

Delete `%TEMP%\nome-gpu.mjs` and `%TEMP%\nome-gpu.jsonl` after copying them into the results. Commit and push only that file, on the `gpu-windows` branch:

```
git add piani/risultati-windows-integrata.md
git commit -m "Prova Windows: opzione per la grafica integrata"
git push origin gpu-windows
```
