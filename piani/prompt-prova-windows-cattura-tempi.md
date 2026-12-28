You are on the same Windows PC as `piani/risultati-windows-cattura-colori.md` (i9-11900H, RTX 3050 Ti). Same os-engine clone, same videocorsi project.

Goal: (a) measure the true time of the canvas capture now that the engine no longer waits for locked Chrome profiles; (b) find what keeps those profiles locked. Do not change the engine: only measure and report. One measurement at a time, PC plugged in, other heavy programs closed. About 35 minutes.

What changed: a locked profile is waited for at most 2 seconds when Chrome closes, and at most 1 second in all before a render; the `secondi` printed by the engine is now the whole time, closing included; each line of `registro-render.jsonl` has `profiliRimasti` (error code, number of files left, first ten names) when a profile could not be deleted.

## 0. Branch

```
git fetch origin
git checkout nuova-cattura
git pull
npm ci
```

Use the normal temporary folder, not a new one per measurement.

## 1. Profiles left by the previous tests (read only)

List `$env:TEMP\os-engine\profili` (and the temporary folders used last time, if they still exist): how many profiles, how many files in each, total size, and when Windows was last restarted. Do not delete anything by hand.

## 2. Tests (about 4 minutes)

```
node --test test/cattura-canvas.test.mjs
node --test test/strumenti.test.mjs
```

All must pass. Copy in full any failure.

## 3. The Elite course, six renders (about 25 minutes)

Entry `src/index.ts`, composition `Video`, public folder `corsi/elite-aziende/public` of the videocorsi project. In exactly this order, with a 60 second pause between renders, so that temperature and other noise do not favour one method:

1. `node render/render.mjs <ingresso> Video <file.mp4> --public-dir <public> --cattura screenshot`
2. the same with `--cattura canvas --processi 1 --schede 8`
3. the same with `--cattura canvas --processi 2 --schede 8`
4. as 3
5. as 2
6. as 1

For each: total seconds measured from outside with `Measure-Command` or a stopwatch around the command, `secondi` printed by the engine (the two must agree within about 2 seconds), seconds of every phase, method really used and `motivo`, `profiliRimasti` from the registry. Keep the first screenshot video and the first canvas 1×8 video, then:

```
node sviluppo/confronta-video.mjs <screenshot.mp4> <canvas.mp4>
```

`diversi` must be 0.

## 4. Who locks the profiles

Right after a canvas render of the course that left a profile behind, on that profile and before restarting anything:

1. The exact Windows error when opening and when deleting one of the files left (`[System.IO.File]::Open(...)` and `[System.IO.File]::Delete(...)`, HResult and Win32 code). 5 is access denied, 32 is sharing violation; also say whether the file still appears in the folder listing after the delete.
2. `icacls` of the file and of its folder, and the file attributes.
3. Processes still alive that belong to that render: `Get-CimInstance Win32_Process` whose command line contains the profile path, or any `chrome.exe` whose parent process no longer exists. Report type (`--type=`) and start time. Do not stop them.
4. Whether the files can be deleted after 1, 5 and 10 minutes: by starting a one-frame render (`--frame 0`) of a small test scene, which tries to clean up by itself.

Do not download tools, do not change antivirus settings, do not run anything as administrator.

## 5. Results

Write `piani/risultati-windows-cattura-tempi.md` in Italian: first a short summary with the average true time of the three configurations and the gain, then the table of the six renders, then what you found about the locked profiles, separating what is proven from what is supposed. Do not commit videos, names or paths of private projects. Ask the user before committing and pushing.
