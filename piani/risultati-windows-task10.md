# Risultati prova Windows — Task 10

Prova del progetto **videocorsi** con il motore `os-engine` v0.1.1 su PC Windows, eseguita il 2026-12-01 seguendo `piani/prompt-prova-windows-task10.md`. Nessuna modifica al codice, nessun commit.

## 0. Contesto del PC

| Voce | Valore |
|---|---|
| Sistema | Microsoft Windows 11 Pro, 10.0.26300, 64 bit |
| CPU | 11th Gen Intel Core i9-11900H @ 2.50GHz — 8 core, 16 thread |
| RAM | 16 GB |
| Schede video | NVIDIA GeForce RTX 3050 Ti Laptop GPU (32.0.16.1060); Intel UHD Graphics (32.0.101.7088); Parsec Virtual Display Adapter (0.45.0.0) |
| Sessione amministratore | False (come atteso) |
| Node | v24.22.3 |
| Git | 2.38.0.windows.1 |
| Chiave SSH | `id_ed25519` assente, `id_rsa` presente |

Nota: è presente una chiave `id_rsa`, quindi questa prova **non** dimostra che il motore si scarichi senza alcuna chiave SSH. `npm ci` comunque non ha chiesto autenticazione.

## 1. Scompattazione

Zip `videocorsi-per-windows.zip` scaricato dalla release GitHub `prova-windows-videocorsi` (SHA256 `bef3634a5cb0e8b7c6acba6cc220066d184014b820f6eb5a82553ad165702069`, coincide con quello pubblicato). Scompattato con `Expand-Archive` in `%USERPROFILE%\Documents\Video corsi à\videocorsi` (percorso con spazi e accento): nessun problema.

## 2. Installazione

| Comando | Tempo | Esito |
|---|---|---|
| `npm ci` | 42,7 s | OK — 35 pacchetti aggiunti, 0 vulnerabilità, nessun errore SSH/autenticazione |
| `npx os-engine-strumenti` | 1,9 s | OK — nulla scaricato |

- Versione motore installata: **0.1.1** (attesa 0.1.1).
- Dimensione `node_modules\os-engine`: **0,1 MB** (atteso sotto 1 MB).
- `npm ci` ha stampato un avviso: `npm warn install-scripts 1 package has install scripts not yet covered by allowScripts: esbuild@0.28.1 (postinstall: node install.js)`. Lo script di postinstall di esbuild non è stato eseguito; nei passi successivi non ha causato errori.
- Output di `npx os-engine-strumenti`: Chrome headless shell 149.0.7790.0 (win64) già presente in `%LOCALAPPDATA%\os-engine\chrome\...`, «FFmpeg già pronto», «pronto.» — strumenti della prova precedente riusati.

## 3. Test automatici

- `npm run tsc`: **OK** (3 s, nessun errore).
- `npm run test:motore` (output in `test-motore.txt`), 8,2 s:

```
ℹ tests 6
ℹ suites 0
ℹ pass 4
ℹ fail 1
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 7495.9165
```

| Test | Esito |
|---|---|
| progetto senza Remotion | ✔ |
| regola delle licenze SPDX | ✔ |
| fogli di controllo | ✔ |
| **fedeltà del corso** | **✖ — errore diverso da quello atteso** |
| nessun Remotion negli script | ✔ |
| anteprima: Ctrl+C durante la compilazione rilascia il blocco | ﹣ saltato («su Windows non ci sono i segnali»), come atteso |

**Riga SSIM elite: non prodotta.** Il test «fedeltà del corso» si ferma dopo 83 ms, prima del render dei fotogrammi, con questo errore:

```
test at test-motore\skill.test.mjs:37:1
✖ fedeltà del corso (83.6356ms)
  Error [ERR_UNSUPPORTED_ESM_URL_SCHEME]: Only URLs with a scheme in: file, data, and node are supported by the default ESM loader. On Windows, absolute paths must be valid file:// URLs. Received protocol 'c:'
      at throwIfUnsupportedURLScheme (node:internal/modules/esm/load:193:11)
      at defaultLoadSync (node:internal/modules/esm/load:146:3)
      at #loadAndMaybeBlockOnLoaderThread (node:internal/modules/esm/loader:806:12)
      at #loadSync (node:internal/modules/esm/loader:838:53)
      at ModuleLoader.load (node:internal/modules/esm/loader:787:26)
      at ModuleLoader.loadAndTranslate (node:internal/modules/esm/loader:498:31)
      at #getOrCreateModuleJobAfterResolve (node:internal/modules/esm/loader:564:36)
      at afterResolve (node:internal/modules/esm/loader:611:52)
      at ModuleLoader.getOrCreateModuleJob (node:internal/modules/esm/loader:617:12)
      at node:internal/modules/esm/loader:636:32 {
    code: 'ERR_UNSUPPORTED_ESM_URL_SCHEME'
  }
```

Causa probabile (non corretta, come da istruzioni): in `test-motore/skill.test.mjs`, righe 40–41, gli script vengono importati con `import(path.join(SCRIPT, '_comune.mjs'))` e `import(path.join(SCRIPT, 'attiva.mjs'))`. Su Windows `path.join` produce `C:\...`, che il loader ESM di Node non accetta; serve `import(pathToFileURL(path.join(...)).href)`. È un problema del test del progetto, non del motore.

Nel file c'è anche un avviso Node `[DEP0190] DeprecationWarning: Passing args to a child process with shell option true…`, non bloccante.

## 4. Render completo del corso Elite

`node .claude/skills/videocorso-alpha/scripts/render.mjs elite-aziende`: **OK**, **795,7 s** (~13 min 16 s). Ultima riga: `Video pronto: corsi\elite-aziende\out\elite-aziende.mp4 (11511 fotogrammi in 795 s)`. Avanzamento regolare (~575 fotogrammi ogni 5%).

Output ffprobe:

```
stream|codec_name=h264|codec_type=video|width=1920|height=1080|color_space=bt709|color_transfer=bt709|color_primaries=bt709|r_frame_rate=30/1|nb_frames=11511
stream|codec_name=aac|codec_type=audio|r_frame_rate=0/0|nb_frames=17987
format|duration=383.700000|size=49954246
```

| Voce | Atteso | Misurato |
|---|---|---|
| Video | H.264 1920×1080, 30 fps | ✔ |
| Fotogrammi | 11511 | ✔ 11511 |
| Audio / durata | AAC, ~383,7 s | ✔ AAC, 383,7 s |
| Colori | bt709 | ✔ bt709 (spazio, primarie, trasferimento) |
| Keyframe | ~200 | 192 |
| Dimensione | 115 MB sul Mac | **47,6 MB** (49.954.246 byte) |

Il file su Windows è circa il 41% di quello del Mac (encoder `h264_mf` di sistema contro quello del Mac), senza differenze visibili secondo la verifica sotto.

Nota minore: la riga di avanzamento salvata con `Tee-Object` in PowerShell 5.1 mostra `Â·` al posto di `·` (codifica della console, non del motore).

### Verifica a vista (Riccardo)

Video aperto e controllato rispetto al Mac: **tutto ok** — testo nitido e nei font giusti, colori del brand corretti, voce sincronizzata con le slide.

## 5. Anteprima nel browser e blocco del corso

- `render.mjs elite-aziende --studio` lanciato da Riccardo in una finestra separata: play, pausa, avanzamento di un fotogramma e audio funzionano. **Chiusura con Ctrl+C immediata.**
- Controllo del blocco: `fotogrammi.mjs elite-aziende --rapido --tag prova-windows` è partito senza attendere alcun blocco ed è terminato in **8 s** (exit 0).
- Processi `chrome-headless-shell.exe` rimasti: **nessuno** (zero anche prima del comando).
- Fogli scritti in `corsi\elite-aziende\out\qa\prova-windows\`: `foglio-01.png` … `foglio-04.png`.

## Problemi trovati

1. **Test «fedeltà del corso» non eseguibile su Windows** — `ERR_UNSUPPORTED_ESM_URL_SCHEME` per `import()` di un percorso assoluto Windows in `test-motore/skill.test.mjs:40-41`. Di conseguenza **la prima misura SSIM elite per `win32-x64` non è stata ottenuta**. Correzione suggerita: usare `pathToFileURL(...).href`, poi rilanciare `npm run test:motore` per avere la riga SSIM.
2. **Script di postinstall di esbuild non eseguito** — avviso `allowScripts` di npm per `esbuild@0.28.1`. Nessun effetto visto in questa prova; da valutare se approvarlo nel progetto.
3. **Copertura della prova senza SSH incompleta** — sul PC è presente `id_rsa`, quindi non è dimostrato che il download del motore funzioni senza chiave.
4. **Video Windows molto più leggero del Mac** (47,6 MB contro 115 MB) — qualità visiva giudicata uguale; da tenere presente se si confrontano i file.

## Seconda esecuzione dei test

Eseguita seguendo `piani/prompt-prova-windows-task10-bis.md`. Zip della release riscaricato: SHA256 `E5AD5C1E3586FEFAF1E4D1D71C45FF7C81CFA24A1D980014E1150B502BCCFFD4`, coincide con l'atteso. Aggiornata solo la cartella `test-motore\` (ora `skill.test.mjs` usa `pathToFileURL`). Poi `npm run test:motore *> test-motore-bis.txt`: 15,8 s, exit 1.

Riepilogo:

```
ℹ tests 6
ℹ suites 0
ℹ pass 4
ℹ fail 1
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 14754.0855
```

| Test | Esito |
|---|---|
| progetto senza Remotion | ✔ |
| regola delle licenze SPDX | ✔ |
| fogli di controllo | ✔ |
| fedeltà del corso | ✖ — soglia `elite` non misurata su `win32-x64`, come atteso |
| nessun Remotion negli script | ✔ |
| anteprima: Ctrl+C durante la compilazione rilascia il blocco | ﹣ saltato («su Windows non ci sono i segnali»), come atteso |

**Riga SSIM (copiata esattamente):**

```
SSIM elite-aziende: minimo 0.99378 (f01559.png), medio 0.99808; peggiori: f01559.png 0.99378, f07085.png 0.99381, f11417.png 0.99398, f08574.png 0.99588, f06610.png 0.99606
```

Blocco d'errore dell'unico test ✖:

```
test at test-motore\skill.test.mjs:38:1
✖ fedeltà del corso (7023.0468ms)
  Error: Soglia SSIM "elite" non ancora misurata su win32-x64: si misura con i riferimenti del corso (Task 8)
      at soglia (file:///C:/Users/RiccardoLiciotti/Documents/Video%20corsi%20%C3%A0/videocorsi/node_modules/os-engine/test/ssim.mjs:122:45)
      at TestContext.<anonymous> (file:///C:/Users/RiccardoLiciotti/Documents/Video%20corsi%20%C3%A0/videocorsi/test-motore/skill.test.mjs:66:27)
      at process.processTicksAndRejections (node:internal/process/task_queues:104:5)
      at async Test.run (node:internal/test_runner/test:1409:7)
      at async Test.processPendingSubtests (node:internal/test_runner/test:974:7)
```

**DEP0190:** non compare più.

Esito: il problema 1 della prima esecuzione è risolto. La prima misura SSIM elite su Windows è disponibile: minimo 0,99378, medio 0,99808. Il test fallisce solo perché la soglia `win32-x64` non è ancora stata fissata nel motore.

## Terza esecuzione dei test (os-engine 0.1.2)

Eseguita seguendo `piani/prompt-prova-windows-task10-ter.md`. Zip della release riscaricato: SHA256 `6A721E14F3CC92175BBBE5F0B30EA2CFF78F8B6544008088DFBE28FE9C07894B`, coincide con l'atteso. Aggiornati `package.json`, `package-lock.json` e `test-motore\`. `npm ci` in 40,4 s, exit 0, stesso avviso `allowScripts` per esbuild. Motore installato: **0.1.2**. Poi `npm run test:motore *> test-motore-ter.txt`: 15,5 s, **exit 0**.

Riepilogo:

```
ℹ tests 6
ℹ suites 0
ℹ pass 5
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 14612.3516
```

Riga SSIM:

```
SSIM elite-aziende: minimo 0.99378 (f01559.png), medio 0.99808; peggiori: f01559.png 0.99378, f07085.png 0.99381, f11417.png 0.99398, f08574.png 0.99587, f06610.png 0.99606
```

Test ✖: **nessuno**. «fedeltà del corso» passa: il minimo 0,99378 è sopra la soglia 0,98878. Unico test saltato: «anteprima: Ctrl+C durante la compilazione rilascia il blocco», su Windows non ci sono i segnali.
