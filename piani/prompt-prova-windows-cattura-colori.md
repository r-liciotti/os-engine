You are on the same Windows PC as `piani/risultati-windows-cattura.md` (i9-11900H, RTX 3050 Ti). Same os-engine clone, same videocorsi project.

Goal: verify that the colour fix of the canvas capture (branch `nuova-cattura`, section «Cattura nel canvas» of `LEGGIMI.md`) works here, and measure the speed again. Do not change the engine: only measure and report. One measurement at a time, PC plugged in, no other heavy program.

What changed: the engine now encodes twelve known colours before the render and reads them back (`cattura.colori`); if Chrome gets them wrong it corrects them on the graphics card (`via: compensata`); after encoding it compares sample frames of the finished video with screenshots (`cattura.video`) and goes back to screenshots if they differ; on Windows it encodes at constant quality (QP 18).

## 0. Branch

```
git fetch origin
git checkout nuova-cattura
git pull
npm ci
```

## 1. Tests (about 3 minutes)

```
node --test test/cattura-canvas.test.mjs
```

All must pass. Copy the output lines with the colours (`#E30613 → …`, `{"via":…}`): `dichiarati.fullRange` says whether Chrome itself declares the full range.

## 2. Short stretch, three qualities (about 3 minutes)

```
$env:OS_ENGINE_CATTURA_PROVE = "$env:TEMP\cattura2\prove"
foreach ($q in 18, 22, 26) { $env:OS_ENGINE_CANVAS_QP = $q; node sviluppo/confronto-catture.mjs test/scene/shotcraft/radice.tsx icone "$env:TEMP\cattura2\icone$q" }
Remove-Item Env:OS_ENGINE_CANVAS_QP
```

Report for each: `qp`, `encoder`, MB, SSIM, `tuttiIFotogrammi.diversi`, fps. If `cattura.qp` is missing, the encoder does not support constant quality here: say so.

## 3. Motion blur (about 2 minutes)

```
node sviluppo/confronto-catture.mjs test/scene/shotcraft/radice.tsx drone "$env:TEMP\cattura2\drone" --mbit 8
```

Last time it went back to screenshots at frame 43 (dettaglio 37, zona 4). If it happens again, open the two images saved in `$env:OS_ENGINE_CATTURA_PROVE`, put them side by side and say exactly what differs: missing piece, or only sharper lines and text.

## 4. The Elite course, once (about 8 minutes)

Entry `src/index.ts`, composition `Video`, public folder `corsi/elite-aziende/public` of the videocorsi project:

```
node sviluppo/confronto-catture.mjs <ingresso> Video "$env:TEMP\cattura2\corso" --public-dir <public>
```

`tuttiIFotogrammi.diversi` was 6218. Look at every frame it lists (first 40): a missing or extra piece is a defect, slightly smeared text inside a fade is only compression.

## 5. Parallelism (about 10 minutes)

Only if step 4 has no defects. The course with `node render/render.mjs <ingresso> Video <file.mp4> --public-dir <public> --cattura canvas`, once for each of `--processi 1 --schede 8`, `--processi 2 --schede 8`, `--processi 3 --schede 12`, `--processi 4 --schede 16`: total seconds and seconds of the `fotogrammi` phase.

## 6. Results

Write `piani/risultati-windows-cattura-colori.md` in Italian: a short summary first, then one table with before (first test) and after, `cattura.colori`, `cattura.video`, `disegno`, `motivo`, graphics card, and the parallelism table. Include each `confronto.json`. Open the two course videos for the user, who compares them by eye. Do not commit videos, names or paths of private projects. Ask the user before committing and pushing.
