You are on the same Windows PC as `piani/risultati-windows-cattura-tempi.md` (i9-11900H, RTX 3050 Ti). Same os-engine clone, same videocorsi project.

Goal: verify that the canvas capture now reuses the same Chrome profiles instead of leaving new locked ones, and measure the promo, never measured here. Do not change the engine: only measure and report. One measurement at a time, PC plugged in, other heavy programs closed. About 25 minutes.

What changed: on Windows the Chrome used by the canvas capture keeps its profiles in `$env:TEMP\os-engine\profili-canvas\1`, `2`, … (one per open Chrome, with `<n>.pid` next to it while in use) and never deletes them. The `Default` folder of those profiles may become locked for every program except Chrome: the point of this test is whether Chrome itself still starts and works on it.

## 0. Branch

```
git fetch origin
git checkout nuova-cattura
git pull
npm ci
```

## 1. Before

Count the folders and the MB in `$env:TEMP\os-engine\profili`, `profili-bloccati` (if the user renamed it) and `profili-canvas`. Do not delete anything by hand.

## 2. Tests (about 4 minutes)

```
node --test test/cattura-canvas.test.mjs
node --test test/strumenti.test.mjs
```

All must pass. Copy in full any failure.

## 3. The Elite course, three times in a row (about 9 minutes)

Entry `src/index.ts`, composition `Video`, public folder `corsi/elite-aziende/public` of the videocorsi project:

```
node render/render.mjs <ingresso> Video <file.mp4> --public-dir <public> --cattura canvas
```

After each render report: `secondi`, seconds of `avvio Chrome` and `fotogrammi`, method really used and `motivo`, `profiliRimasti` from the registry, number of folders and MB in `profili-canvas` and in `profili`, and whether PowerShell can open `profili-canvas\1\Default\Preferences`.

Expected: the second and third render use the same two folders even if `Default` is locked, no new folder appears in `profili`, no `.pid` file is left, and the time stays around 165 s. If Chrome does not start on a locked profile the engine goes back to screenshots: copy `motivo` and the last 40 lines of `profili-canvas\1\chrome.log`, then run the render once more with `$env:OS_ENGINE_CANVAS_RIUSA = "0"` and remove the variable.

Compare the first and the third video: `node sviluppo/confronta-video.mjs <first.mp4> <third.mp4>`; `diversi` must be 0.

## 4. The promo (about 8 minutes)

Only if the promo project (composition `ElitePromo`) is on this PC; otherwise say it is missing and skip. In this order, 60 seconds apart: screenshot, canvas, canvas, screenshot. Same command with `--cattura screenshot` or `--cattura canvas`. Report the average seconds of each method and the gain, then compare one video of each method with `sviluppo/confronta-video.mjs` and look at the frames it lists: slightly smeared text inside a fade is only compression, a missing or extra piece is a defect.

## 5. Results

Write `piani/risultati-windows-cattura-profili.md` in Italian: a short summary first, then the tables, separating what is proven from what is supposed. Do not commit videos, names or paths of private projects. Ask the user before committing and pushing.
