You are on the same Windows PC as `piani/risultati-windows-gpu.md` (i9-11900H, 16 GB, NVIDIA RTX 3050 Ti Laptop + Intel UHD). The videocorsi project is in `%USERPROFILE%\Documents\Video corsi à\videocorsi`; the os-engine repository is the clone you used last time.

Goal: decide whether os-engine should use the graphics card on Windows. Last time, screenshots only, Chrome with `--enable-gpu --use-angle=d3d11 --ignore-gpu-blocklist` used the RTX and was ~1.7× faster than the software rendering Chrome uses by default (SwiftShader). Now measure:
1. the **full Elite render** with the RTX against software (the real number we are missing);
2. whether the RTX still starts **without** `--ignore-gpu-blocklist` and without `--use-angle=d3d11` (the engine will run on customers' PCs: we would rather respect Chrome's list of broken drivers);
3. the **integrated Intel UHD** alone, forced through the Windows graphics preference (customers' office PCs usually have only integrated graphics): speed and pixels;
4. the os-engine fidelity tests (SSIM against the Remotion references) with the RTX and with the Intel.

This is a **measurement**. Steps 1-5 apply a temporary patch to `render/render.mjs` that you **must undo** at the end and **never commit**; nothing else of os-engine or videocorsi changes. Work in PowerShell as the normal user. Total time: about 1.5-2 hours, mostly renders; do not use the PC in the meantime.

Before starting: laptop **on power**, Windows power mode «Best performance», other programs closed (**close your own Chrome too**, browsers, Teams; OneDrive sync paused). Write in the results the CPU load you see before step 1, and this output:

```
Get-CimInstance Win32_VideoController | Select-Object Name, DriverVersion, DriverDate | Format-Table -AutoSize
```

## 0. Branch, tools, temporary patch

In the os-engine clone:

```
git fetch origin
git checkout gpu-windows
git pull
git log --oneline -2          # expected: this prompt's commit, then 1239e7b Prova Windows: risultati ...
git status --short            # expected: nothing
npm ci
npm run strumenti -- --senza-prova
```

Save this script as `%TEMP%\patch-prova-gpu.mjs` (exactly as written):

```js
// Temporary measurement patch for render/render.mjs (NEVER commit it; undo with: git checkout -- render/render.mjs).
// - Chrome flags taken from the environment variable OS_ENGINE_PROVA_FLAG (space separated; empty or unset = none).
// - If OS_ENGINE_PROVA_LOG is set, one JSON line per render is appended to that file at the start and at the end of
//   the frames, with the WebGL renderer Chrome is really using (SwiftShader / Microsoft Basic Render Driver = software).
// Usage: node patch-prova-gpu.mjs <os-engine clone>\render\render.mjs
import fs from 'node:fs';

const file = process.argv[2];
let s = fs.readFileSync(file, 'utf8');
const replaceOnce = (from, to) => {
  if (s.split(from).length !== 2) throw new Error(`not found exactly once in ${file}: ${from}`);
  s = s.replace(from, () => to);
};
const WEBGL = "(() => { const g = document.createElement('canvas').getContext('webgl'); if (!g) return 'nessun WebGL'; " +
  "const d = g.getExtension('WEBGL_debug_renderer_info'); return d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER); })()";
const log = (when) => `if (process.env.OS_ENGINE_PROVA_LOG) fs.appendFileSync(process.env.OS_ENGINE_PROVA_LOG, ` +
  `JSON.stringify({ quando: '${when}', pid: process.pid, flag: process.env.OS_ENGINE_PROVA_FLAG ?? '', webgl: await schede[0].valuta(${JSON.stringify(WEBGL)}) }) + '\\n');`;

replaceOnce('chrome.push(avviaChrome({ priorita: p.priorita }))',
  "chrome.push(avviaChrome({ priorita: p.priorita, flagAggiuntivi: (process.env.OS_ENGINE_PROVA_FLAG ?? '').split(' ').filter(Boolean) }))");
replaceOnce("fase('apertura schede');", `fase('apertura schede'); ${log('inizio')}`);
replaceOnce('return await lavoro({', 'const esitoProva = await lavoro({');
replaceOnce('parallelo: p.parallelo });', `parallelo: p.parallelo }); ${log('fine')} return esitoProva;`);
fs.writeFileSync(file, s);
console.log(`patch applied to ${file}`);
```

Then apply it and check:

```
$m = (Get-Location).Path
node "$env:TEMP\patch-prova-gpu.mjs" "$m\render\render.mjs"
node --check "$m\render\render.mjs"
git diff --stat               # expected: render/render.mjs | 6 +++---
```

Also save as `%TEMP%\flag-gpu.mjs` the script of step 2 of `piani/prompt-prova-windows-gpu.md` (the ```js block, exactly as written there).

Variables used below (keep the same PowerShell window for the whole prompt; if you open a new one, set them again):

```
$m = '<os-engine clone>'
$v = Join-Path $env:USERPROFILE 'Documents\Video corsi à\videocorsi'
$pub = "$v\corsi\elite-aziende\public"
$ff = Join-Path $env:LOCALAPPDATA 'os-engine\ffmpeg\bin\ffmpeg.exe'
$HP = '--enable-gpu --use-angle=d3d11 --ignore-gpu-blocklist --force_high_performance_gpu'
```

Check that the Elite course is the active one: `src\attivo\dati.ts` in videocorsi must contain `elite-aziende`. If not, run `node .claude/skills/videocorso-alpha/scripts/attiva.mjs elite-aziende` in videocorsi.

## 1. Screenshots only, RTX (no FFmpeg)

Corso elite, frames 3000-3800, 5 configurations × 3 rounds, alternating:

```
$png = Join-Path $env:TEMP 'gpu-render-png'
$out = Join-Path $env:TEMP 'gpu-render-flag.txt'
Remove-Item $out -ErrorAction SilentlyContinue
$conf = [ordered]@{
  'base'             = @{ p = 3; s = 6; f = @() }
  'd3d11-hp'         = @{ p = 3; s = 6; f = @('--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--force_high_performance_gpu') }
  'd3d11-hp-noblock' = @{ p = 3; s = 6; f = @('--enable-gpu', '--use-angle=d3d11', '--force_high_performance_gpu') }
  'gpu-hp'           = @{ p = 3; s = 6; f = @('--enable-gpu', '--force_high_performance_gpu') }
  'd3d11-hp-4x8'     = @{ p = 4; s = 8; f = @('--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--force_high_performance_gpu') }
}
foreach ($giro in 1..3) {
  foreach ($nome in $conf.Keys) {
    $c = $conf[$nome]
    node "$env:TEMP\flag-gpu.mjs" --motore $m --ingresso "$v\src\index.ts" --public-dir $pub `
      --nome $nome --png $png --processi $c.p --schede $c.s -- @($c.f) | Tee-Object -Append $out
  }
}
```

Each line is JSON with `webgl`, `fps`, `cpuSecondi` and `cpuMsPerFotogramma`. If a configuration fails, write its error and go on. Then the pixels against `base`:

```
Get-ChildItem $png -Filter 'base-*.png' | ForEach-Object {
  $f = $_.Name -replace '^base-', ''
  foreach ($nome in 'd3d11-hp','d3d11-hp-noblock','gpu-hp','d3d11-hp-4x8') {
    $b = Join-Path $png "$nome-$f"
    if (Test-Path $b) { $r = & $ff -hide_banner -i $_.FullName -i $b -lavfi ssim -f null - 2>&1 | Select-String 'All:'; "$nome $f $r" }
  }
}
```

## 2. os-engine fidelity tests with the RTX

In the os-engine clone (paper, icone, drone against the Remotion references; a few minutes each):

```
Set-Location $m
$env:OS_ENGINE_PESANTI = '1'
$env:OS_ENGINE_PROVA_LOG = Join-Path $env:TEMP 'gpu-render-test-webgl.jsonl'
foreach ($c in ([ordered]@{ 'base' = ''; 'd3d11-hp' = $HP }).GetEnumerator()) {
  $env:OS_ENGINE_PROVA_FLAG = $c.Value
  $t = Join-Path $env:TEMP "gpu-render-test-$($c.Key).txt"
  node --test --test-concurrency=1 --test-name-pattern 'fedelt' test/render.test.mjs *> $t
  "== $($c.Key)"; Select-String -Path $t -Pattern 'SSIM .* minimo', '^# (pass|fail)', '^. (pass|fail)'
}
Remove-Item Env:OS_ENGINE_PESANTI, Env:OS_ENGINE_PROVA_FLAG -ErrorAction SilentlyContinue
```

A test that fails the threshold with the RTX is **data, not an error**: copy its SSIM lines and go on. Copy the `webgl` values of `gpu-render-test-webgl.jsonl` too (for `d3d11-hp` they must name the NVIDIA card).

## 3. Full Elite render: RTX against software

From videocorsi, with the patched clone. Order A B B A against heat and background noise. Each render takes 6-12 minutes.

```
Set-Location $v
$r = Join-Path $env:TEMP 'gpu-render-elite'
New-Item -ItemType Directory -Force $r | Out-Null
$env:OS_ENGINE_PROVA_LOG = Join-Path $r 'webgl.jsonl'
function Rendi($nome, $flag, $p, $s) {
  $env:OS_ENGINE_PROVA_FLAG = $flag
  node "$m\render\render.mjs" "$v\src\index.ts" Video "$r\elite-$nome.mp4" --public-dir $pub --processi $p --schede $s --avanzamento json |
    Select-Object -Last 1 | Tee-Object (Join-Path $r "fine-$nome.json")
}
Rendi 'base-1' '' 3 6
Rendi 'hp-1' $HP 3 6
Rendi 'hp-2' $HP 3 6
Rendi 'base-2' '' 3 6
```

Only if, in step 1, the median `fps` of `d3d11-hp-4x8` is at least 10% above the median of `d3d11-hp`, also:

```
Rendi 'hp-4x8' $HP 4 8
```

From each `fine-*.json` keep: `secondi`, `misure.fasi`, `parallelo`, and `misure.screenshotMs / misure.disegnati` (ms per screenshot). `webgl.jsonl` has one `inizio` and one `fine` line per render: for the `hp` renders both must name the NVIDIA card (if a `fine` line says SwiftShader, Chrome fell back to software during the render: write it in the results, it is important).

Then the pixels of the whole videos against `base-1` (`base-2` is the control: it shows how much two identical software renders differ):

```
Set-Location $r
foreach ($n in (Get-ChildItem -Filter 'elite-*.mp4' | Where-Object Name -ne 'elite-base-1.mp4' | ForEach-Object { $_.BaseName -replace '^elite-', '' })) {
  $riga = & $ff -hide_banner -i elite-base-1.mp4 -i "elite-$n.mp4" -lavfi "[0:v][1:v]ssim=stats_file=ssim-$n.txt" -f null - 2>&1 | Select-String 'All:'
  "$n $riga"
  Get-Content "ssim-$n.txt" | ForEach-Object {
    if ($_ -match 'n:(\d+).*All:([0-9.]+)') { [pscustomobject]@{ n = [int]$matches[1]; all = [double]::Parse($matches[2], [Globalization.CultureInfo]::InvariantCulture) } }
  } | Sort-Object all | Select-Object -First 5 | Format-Table -AutoSize
}
```

## 4. Integrated Intel UHD only

Tell Windows to give `chrome-headless-shell.exe` the power-saving GPU (the same as Settings › System › Display › Graphics › «Power saving»). It is a per-user, per-program preference and you restore it at the end of this step:

```
$exe = (Get-ChildItem (Join-Path $env:LOCALAPPDATA 'os-engine\chrome') -Recurse -Filter 'chrome-headless-shell.exe' | Select-Object -First 1).FullName
$k = 'HKCU:\Software\Microsoft\DirectX\UserGpuPreferences'
if (-not (Test-Path $k)) { New-Item $k | Out-Null }
$prima = (Get-ItemProperty $k -Name $exe -ErrorAction SilentlyContinue).$exe
"previous value: $prima"
New-ItemProperty $k -Name $exe -Value 'GpuPreference=1;' -PropertyType String -Force | Out-Null
```

Screenshots only, 3 configurations × 3 rounds (no `--force_high_performance_gpu` here: it would ask for the NVIDIA again):

```
$out = Join-Path $env:TEMP 'gpu-render-intel.txt'
Remove-Item $out -ErrorAction SilentlyContinue
$conf = [ordered]@{
  'base-i'       = @{ p = 3; s = 6; f = @() }
  'intel'        = @{ p = 3; s = 6; f = @('--enable-gpu', '--use-angle=d3d11') }
  'intel-ignore' = @{ p = 3; s = 6; f = @('--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist') }
}
foreach ($giro in 1..3) {
  foreach ($nome in $conf.Keys) {
    $c = $conf[$nome]
    node "$env:TEMP\flag-gpu.mjs" --motore $m --ingresso "$v\src\index.ts" --public-dir $pub `
      --nome $nome --png $png --processi $c.p --schede $c.s -- @($c.f) | Tee-Object -Append $out
  }
}
Get-ChildItem $png -Filter 'base-i-*.png' | ForEach-Object {
  $f = $_.Name -replace '^base-i-', ''
  foreach ($nome in 'intel','intel-ignore') {
    $b = Join-Path $png "$nome-$f"
    if (Test-Path $b) { $r2 = & $ff -hide_banner -i $_.FullName -i $b -lavfi ssim -f null - 2>&1 | Select-String 'All:'; "$nome $f $r2" }
  }
}
```

The `webgl` of `intel` and `intel-ignore` must name the Intel UHD. If it still names the NVIDIA, the preference did not work: write it, skip the rest of this step and go to the restore. If `intel` says SwiftShader and `intel-ignore` says Intel, Chrome's list of broken drivers excludes this Intel driver: write it.

Fidelity tests with the Intel (use `intel` if its `webgl` named the Intel, otherwise `intel-ignore`):

```
Set-Location $m
$env:OS_ENGINE_PESANTI = '1'
$env:OS_ENGINE_PROVA_LOG = Join-Path $env:TEMP 'gpu-render-test-webgl.jsonl'
$env:OS_ENGINE_PROVA_FLAG = '--enable-gpu --use-angle=d3d11'      # add ' --ignore-gpu-blocklist' if needed (see above)
$t = Join-Path $env:TEMP 'gpu-render-test-intel.txt'
node --test --test-concurrency=1 --test-name-pattern 'fedelt' test/render.test.mjs *> $t
Select-String -Path $t -Pattern 'SSIM .* minimo', '^# (pass|fail)', '^. (pass|fail)'
Remove-Item Env:OS_ENGINE_PESANTI, Env:OS_ENGINE_PROVA_FLAG -ErrorAction SilentlyContinue
```

Only if the best median `fps` between `intel` and `intel-ignore` is at least 10% above the median of `base-i`, one full render with the Intel and its SSIM against `base-1`:

```
Set-Location $v
$env:OS_ENGINE_PROVA_LOG = Join-Path $r 'webgl.jsonl'
Rendi 'intel' '--enable-gpu --use-angle=d3d11' 3 6         # same flags as the fidelity test above
Set-Location $r
$riga = & $ff -hide_banner -i elite-base-1.mp4 -i elite-intel.mp4 -lavfi "[0:v][1:v]ssim=stats_file=ssim-intel.txt" -f null - 2>&1 | Select-String 'All:'
"intel $riga"
```

Restore the graphics preference (always, also if something failed):

```
if ($prima) { Set-ItemProperty $k -Name $exe -Value $prima } else { Remove-ItemProperty $k -Name $exe }
(Get-ItemProperty $k -Name $exe -ErrorAction SilentlyContinue).$exe    # expected: the previous value, or nothing
```

## 5. Clean up

```
Remove-Item Env:OS_ENGINE_PROVA_LOG, Env:OS_ENGINE_PROVA_FLAG -ErrorAction SilentlyContinue
Set-Location $m
git checkout -- render/render.mjs
git status --short            # expected: nothing (except the results file, once written)
```

Delete `%TEMP%\gpu-render-elite`, `%TEMP%\gpu-render-png`, `%TEMP%\flag-gpu.mjs`, `%TEMP%\patch-prova-gpu.mjs` and the `%TEMP%\gpu-render-*.txt` / `.jsonl` files **after** copying into the results what is asked below.

## 6. Results

Write `piani/risultati-windows-gpu-render.md` in the os-engine clone, in Italian, with:
- CPU load before the start, power mode, programs open, the `Win32_VideoController` table;
- step 1: a table with one row per configuration: `webgl`, median `fps` of the 3 rounds, median `cpuMsPerFotogramma`, median CPU seconds of the `GPU` process; the single rounds; the SSIM lines;
- step 2: the SSIM lines (minimum and mean) of paper, icone and drone for `base` and `d3d11-hp`, pass/fail of each test, the `webgl` values;
- step 3: a table with one row per render (seconds, P × S, ms per screenshot, phases), the ratio of each `hp` render against the mean of `base-1` and `base-2`, the `webgl.jsonl` lines, the SSIM of each video against `base-1` (the `All:` line and the 5 worst frames);
- step 4: the same for the Intel (table, SSIM of the PNGs, fidelity tests, the render if done), and whether the preference really gave the Intel;
- any error, with the exact message.

Commit and push only that file, on the `gpu-windows` branch:

```
git add piani/risultati-windows-gpu-render.md
git commit -m "Prova Windows: render completo con la scheda grafica e grafica integrata"
git push origin gpu-windows
```
