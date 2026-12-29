You are on a Windows PC with the os-engine repository cloned and a real video project available.

Goal: measure the new canvas capture (branch `nuova-cattura`, section «Cattura nel canvas» of `LEGGIMI.md`) against the current screenshot capture. Do not change the engine: only measure and report. The current method stays the default.

## 0. Branch and tools

```
git fetch origin
git checkout nuova-cattura
git pull
npm ci
npm run strumenti -- --senza-suoni
(Get-Item "$env:ProgramFiles\Google\Chrome\Application\chrome.exe").VersionInfo.ProductVersion
```

Chrome must be 157 or later. If it is older or missing, stop and ask the user to update it: do not install anything yourself.

## 1. Tests

```
node --test test/cattura-canvas.test.mjs
```

Every test must pass. Copy the whole output. The 3D test (`facce nascoste e piani in 3D`), the colour test (`#E30613 → …`) and the frame order test matter most: on Windows the encoder and the colour conversion are different from the Mac.

## 2. Motion blur scene (in the repository)

```
node sviluppo/confronto-catture.mjs test/scene/Render.tsx DroneDa60 "$env:TEMP\cattura\drone" --public-dir test/scene --mbit 8 --fotogrammi 3
```

Only 6 frames: it checks fidelity, its speed means nothing. `cattura.disegno` must be `processore` and `cattura.fotografati` 6. For the speed with motion blur use `test/scene/shotcraft/radice.tsx drone` in the same way (several minutes with the current method).

## 3. A real course and a real promo

For each one, with the PC idle and one at a time, using the entry file, composition and public folder of the project:

```
node sviluppo/confronto-catture.mjs <ingresso> <composizione> "$env:TEMP\cattura\<nome>" --public-dir <public>
```

The Elite course is in the videocorsi project: entry `src/index.ts`, composition `Video`, public folder `corsi/elite-aziende/public`; check first that `src/attivo/` points to that course. It is 11,511 frames and took about 10 minutes with the old method on this PC in December. Do not install or change anything in the project: the script runs from this clone.

After each comparison read `tuttiIFotogrammi` in the output: it compares every frame of the two videos. For each frame in `fotogrammiDiversi` extract it from both MP4s, put them side by side and look: a missing or extra piece is a defect, slightly smeared text inside a fade is only compression. On the Mac the course had 0 different frames and the promo 10, all in two fades.

If the video is longer than about 3 minutes tell the user how long it may take before starting. Repeat the course once more: the two `guadagnoFotogrammi` must be close.

## 4. Results

Mac results to compare with (i9-9980HK, whole videos with audio): course 222 → 160 s, promo 270 → 83 s, 514 course frames taken with a screenshot (3D scenes).

Write `piani/risultati-windows-cattura.md` with, for each video, `confronto.json` (it holds no paths) and a table: fps before and after, total seconds, MB, SSIM, `cattura.fotografati`, `tuttiIFotogrammi.diversi`, `cattura.disegno`, `motivoDisegno`, `motivo`. Say which graphics card was used by each method. Then open `screenshot.mp4` and `canvas.mp4` of each video for the user, who compares them by eye. Do not commit video files, names or paths of private projects. Ask the user before pushing.
