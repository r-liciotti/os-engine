You are on the same Windows PC as `piani/risultati-windows-gpu-render.md` (i9-11900H, 16 GB, NVIDIA RTX 3050 Ti Laptop + Intel UHD). The videocorsi project is in `%USERPROFILE%\Documents\Video corsi à\videocorsi`; the os-engine repository is the clone you used last time.

Goal: verify os-engine 0.3.0 (branch `scheda-grafica`), which on Windows uses the graphics card by itself (dedicated → integrated → processor, `piani/2026-12-02-scheda-grafica-design.md`), and measure the SSIM thresholds of the new fidelity test with the card. Nothing of os-engine changes: you only write a results file. Work in PowerShell as the normal user. Time: about 40 minutes. Laptop on power, «Best performance», your own Chrome closed.

## 0. Branch and tools

```
git fetch origin
git checkout scheda-grafica
git pull
git status --short            # expected: nothing (prova-pc.txt from before is fine)
npm ci
npm run strumenti -- --prova
```

Copy into the results the whole output of `npm run strumenti -- --prova`: it must print `registro dei render: …\registro-render.jsonl` and redo the PC test (version 2).

## 1. Fidelity thresholds with the NVIDIA

The new test skips while its thresholds are not measured, so run the same comparison by hand with the real renders:

```
$env:OS_ENGINE_PESANTI = '1'
node --test --test-concurrency=1 --test-name-pattern 'fedelt' test/render.test.mjs 2>&1 | Tee-Object "$env:TEMP\soglie-processore.txt"
```

Expected: `fedeltà paper e icone` and `fedeltà drone col mosso` pass (they use the processor), `fedeltà con la scheda grafica` is skipped with «soglie della scheda non ancora misurate». Then measure with the card, by forcing the soglie lookup off — save as `%TEMP%\misura-scheda.mjs` (exactly as written):

```js
// Usage: node misura-scheda.mjs <os-engine clone>
// Renders paper, icone (f0-f120) and drone (f0-f9) with grafica 'auto' and prints the SSIM minimum against the references.
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { pathToFileURL } from 'node:url';

const clone = process.argv[2];
const importa = (f) => import(pathToFileURL(path.join(clone, f)).href);
const { renderFotogrammi } = await importa('render/render.mjs');
const { confrontaCartelle } = await importa('test/ssim.mjs');
const shotcraft = path.join(clone, 'test', 'scene', 'shotcraft', 'radice.tsx');
const riferimenti = path.join(clone, 'test', 'riferimenti');
const casi = [['paper', null], ['icone', 121], ['drone', 10]];
for (const [scena, fino] of casi) {
  const tutti = fs.readdirSync(path.join(riferimenti, scena)).filter((f) => f.endsWith('.png')).length;
  const fotogrammi = [...Array(fino ?? tutti).keys()];
  const lavoro = fs.mkdtempSync(path.join(os.tmpdir(), `scheda-${scena}-`));
  const rif = path.join(lavoro, 'rif');
  fs.mkdirSync(rif);
  for (const f of fotogrammi) {
    const nome = `f${String(f).padStart(5, '0')}.png`;
    fs.copyFileSync(path.join(riferimenti, scena, nome), path.join(rif, nome));
  }
  const png = await renderFotogrammi({ ingresso: shotcraft, composizione: scena, fotogrammi, cartella: path.join(lavoro, 'out'), publicDir: lavoro, grafica: 'auto' });
  const r = await confrontaCartelle(path.join(lavoro, 'out'), rif);
  console.log(JSON.stringify({ scena, fotogrammi: fotogrammi.length, grafica: png.grafica.nome, tipo: png.grafica.tipo, minimo: r.minimo, fotogrammaMinimo: r.fotogrammaMinimo, medio: r.medio }));
  fs.rmSync(lavoro, { recursive: true, force: true });
}
```

```
Remove-Item Env:NODE_TEST_CONTEXT -ErrorAction SilentlyContinue
node "$env:TEMP\misura-scheda.mjs" (Get-Location).Path | Tee-Object "$env:TEMP\soglie-nvidia.txt"
```

Expected: 3 JSON lines, `tipo` `scheda`, `grafica` naming the NVIDIA.

## 2. The same with the Intel only

Force the Intel with the Windows graphics preference (as in the test of 02/12), measure, and **always** restore it:

```
$k = 'HKCU:\Software\Microsoft\DirectX\UserGpuPreferences'
$exe = (Get-ChildItem (Join-Path $env:LOCALAPPDATA 'os-engine\chrome') -Recurse -Filter chrome-headless-shell.exe | Select-Object -First 1).FullName
if (-not (Test-Path $k)) { New-Item $k -Force | Out-Null }
$prima = (Get-ItemProperty $k -Name $exe -ErrorAction SilentlyContinue).$exe
Set-ItemProperty $k -Name $exe -Value 'GpuPreference=1;'
try {
  node "$env:TEMP\misura-scheda.mjs" (Get-Location).Path | Tee-Object "$env:TEMP\soglie-intel.txt"
} finally {
  if ($prima) { Set-ItemProperty $k -Name $exe -Value $prima } else { Remove-ItemProperty $k -Name $exe }
}
(Get-ItemProperty $k -Name $exe -ErrorAction SilentlyContinue).$exe    # expected: the previous value, or nothing
```

Expected: `grafica` naming the Intel. If it still names the NVIDIA, write it: the Intel numbers are then missing.

Thresholds to propose: `shotcraft` = min(paper, icone) over NVIDIA and Intel − 0.005; `mosso` = drone min over NVIDIA and Intel − 0.005.

## 3. Full Elite render: automatic graphics and forced processor

```
$v = Join-Path $env:USERPROFILE 'Documents\Video corsi à\videocorsi'
Set-Location $v
Remove-Item Env:OS_ENGINE_GRAFICA -ErrorAction SilentlyContinue
npm install "<os-engine clone>"     # the videocorsi project uses the clone on this branch for this test
```

Run the Elite render the way the videocorsi skill does (the same command used for `piani/risultati-windows-gpu-render.md`, without any `OS_ENGINE_PROVA_FLAG` patch), once as it is and once with `$env:OS_ENGINE_GRAFICA = 'processore'`. For each: seconds, the `grafica:` line and the `parallelo:` line of the summary. Then restore videocorsi:

```
Remove-Item Env:OS_ENGINE_GRAFICA -ErrorAction SilentlyContinue
git checkout -- package.json package-lock.json
npm ci
```

Expected: about 280-320 s with the NVIDIA in the `grafica:` line; about 390-450 s with `SwiftShader` and `gradino processore`.

Copy the last 3 lines of `%LOCALAPPDATA%\os-engine\registro-render.jsonl` into the results, and check by eye that they contain no folder path and no course name.

## 4. Results

Write `piani/risultati-windows-scheda-soglie.md` in the os-engine clone, in Italian, with: the output of step 0; the fidelity test lines of step 1 (processor); the JSON lines of NVIDIA and Intel; the proposed thresholds with the computation; the two Elite renders (seconds, `grafica:` and `parallelo:` lines); the 3 registry lines and the result of the check; any error with the exact message.

Delete `%TEMP%\misura-scheda.mjs` and `%TEMP%\soglie-*.txt` after copying them into the results. Commit and push only that file, on the `scheda-grafica` branch:

```
git add piani/risultati-windows-scheda-soglie.md
git commit -m "Prova Windows: soglie della scheda grafica e render di elite con la 0.3.0"
git push origin scheda-grafica
```
