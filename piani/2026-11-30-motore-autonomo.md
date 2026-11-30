# Motore video autonomo `os-engine` (senza Remotion, Mac e Windows) — piano di implementazione

> **Per chi esegue (persona o agente):** usare superpowers:subagent-driven-development (consigliato) oppure superpowers:executing-plans, un task alla volta. I passi usano le caselle (`- [ ]`) per segnare l'avanzamento.

**Obiettivo:** un motore video nostro (`os-engine`), funzionante su Mac e Windows, con cui la skill `videocorso-alpha` produce i corsi senza alcun pacchetto o binario di Remotion, così da non dipendere dalla sua licenza a pagamento e poterlo usare in prodotti venduti.

**Architettura:**
- Il motore vive nel repository `os-engine` (GitHub `r-liciotti/os-engine`) e il progetto `videocorsi` lo usa come dipendenza.
- Le scene restano invariate e continuano a importare `remotion`: esbuild e TypeScript (`paths`) reindirizzano `remotion` e `@remotion/motion-blur` su `os-engine/tempo`, che gira nel browser.
- `os-engine/render` è il lato Node: compila la pagina, pilota Chrome headless via DevTools Protocol, fa la media dei campioni del mosso e passa i fotogrammi a un FFmpeg LGPL.
- Chrome e FFmpeg li procura `os-engine` per il sistema in uso.
- Ogni push viene verificato su Mac e Windows con GitHub Actions.
- Si parte dal prototipo in `videocorsi/prova-motore/` (worklog del 27/11, attività 14–19, e del 30/11, attività 2–3).

**Tecnologie:** React 19.2.7, TypeScript 6.0.3, Node ≥ 23.6 in locale e Node 24 in CI (test `.ts` senza compilazione, con `node --test`), esbuild 0.28.1, @puppeteer/browsers 3.3.0, Chrome for Testing `chrome-headless-shell` 149.0.7790.0, FFmpeg LGPL con encoder H.264 di sistema, libvpx (BSD), font @fontsource (OFL-1.1), GitHub Actions.

**Specifica:** non esiste un documento separato. Valgono:
- le richieste dell'utente del 30/11/2026: motore nostro e gratuito; licenze usabili in un prodotto venduto; «dobbiamo prevedere che funzioni anche su Windows»; uso di GitHub con il repo `os-engine`;
- l'inventario delle dipendenze in `videocorsi/WORKLOG.md`, 2026-11-30, attività 5 e 8.

**Cartelle** (abbreviazioni usate nel piano):
- **E** = `/Users/riccardo/Documents/Progetti/osSkill/os-engine`: clone di `https://github.com/r-liciotti/os-engine.git`, oggi vuoto.
- **V** = `/Users/riccardo/Documents/Progetti/osSkill/osGenVideocorsi/videocorsi`.

## Decisioni prese (30/11/2026)

- **D0 — Versionamento.**
  - **E è su git e GitHub**: ramo `main`, un commit alla fine di ogni task con il push. L'approvazione di questo piano vale come via libera ai commit e ai push su `os-engine` per i task qui descritti.
  - **V resta senza git.** Il passo «Salvataggio» di un task su V consiste nel copiare le cartelle toccate in `../videocorsi-salvataggi/task-<N>/`, mantenendo i percorsi relativi, e nell'annotare la copia nel worklog.
- **D1 — FFmpeg LGPL, senza x264.**
  - FFmpeg va compilato senza `--enable-gpl` e senza `--enable-nonfree`. L'H.264 lo fa l'encoder del sistema operativo: `h264_videotoolbox` su Mac, `h264_mf` (Media Foundation) su Windows.
  - FFmpeg resta un eseguibile separato, distribuito con il testo della licenza LGPL e l'indicazione di dove si trova il suo sorgente.
  - Misura del 30/11 su Mac Intel: Paper SSIM 0,9995 con VideoToolbox a 10 Mbit/s contro 0,9993 con x264 crf 18; Drone 0,9936 contro 0,9925; file circa 2,5 volte più grandi.
  - Brevetti H.264: con gli encoder di Apple e Microsoft la licenza dei brevetti dovrebbe essere quella del sistema operativo. Prima della vendita va confermato da un legale.
- **D2 — Contenuto del repository.**
  - `os-engine` contiene solo il motore, il render, l'anteprima e i loro test, con le demo video-shotcraft (Apache 2.0) e scene sintetiche.
  - Il materiale dei clienti (corsi, loghi, audio, i fotogrammi del corso Elite) **non** va su GitHub: i test d'integrazione con i corsi restano in V.
  - `package.json` di E: `"private": true`, `"license": "UNLICENSED"` (proprietario), finché non si decide diversamente.

## Vincoli globali

- **Windows è un requisito, non una verifica finale.**
  - Ogni test di E deve passare su `macos-latest` e `windows-latest` in GitHub Actions, oltre che in locale su questo Mac Intel.
  - Un task è finito solo con il workflow verde su entrambi.
- Il codice gira uguale su Mac e Windows: solo Node, niente bash o Python. Inoltre:
  - URL dei file solo con `pathToFileURL`;
  - percorsi solo con `path.join`/`path.resolve`;
  - chiavi e URL interni sempre con `/`;
  - collegamenti alle cartelle con `'junction'`.
- Nessun file contiene codice copiato da Remotion. Si replica solo il comportamento osservabile, verificato con confronti sui fotogrammi.
- Le scene esistenti (`V/corsi/*/scene/*.tsx`, `V/src/motore/*`, le demo shotcraft) non si modificano per adattarle al motore. Fa eccezione solo `V/src/motore/font.ts` (Task 8).
- Licenze ammesse in ciò che si distribuisce:
  - MIT, ISC, BSD, 0BSD, Apache-2.0, OFL-1.1;
  - LGPL solo per FFmpeg come eseguibile separato;
  - niente GPL e niente `nonfree`.

  L'FFmpeg di sistema di questo Mac (GPL) si usa solo negli strumenti di test, mai da `render/`.
- Versioni fissate esatte (`--save-exact`): esbuild 0.28.1, @puppeteer/browsers 3.3.0, Chrome `chrome-headless-shell` 149.0.7790.0.
- Gli strumenti scaricati o compilati non stanno nel repository né in `node_modules`. Vanno in `cartellaStrumenti()`:
  - `process.env.OS_ENGINE_STRUMENTI`, se impostata;
  - altrimenti `~/Library/Caches/os-engine` su Mac e `%LOCALAPPDATA%\os-engine` su Windows.
- **Soglie di fedeltà** (SSIM fotogramma per fotogramma, sfondo bianco dietro i PNG trasparenti). I riferimenti sono prodotti da Remotion su Mac.

  | Caso | Mac | Windows |
  |---|---|---|
  | demo shotcraft senza mosso | ≥ 0,999 | da misurare |
  | DroneDiveLanding f0–f9 | ≥ 0,996 | da misurare |
  | corso Elite (test in V) | ≥ 0,995 | da misurare |

  La resa del testo di Windows (DirectWrite) è diversa da quella di macOS (CoreText). Per Windows la soglia di ogni caso è il minimo misurato alla prima esecuzione in CI (Task 6) meno 0,005, annotato in `E/test/riferimenti/LEGGIMI.md`, con un **minimo assoluto di 0,97**: sotto questo valore è un difetto da correggere, non una soglia. Ogni abbassamento si spiega nel worklog.
- Lingua: nomi di file, funzioni e messaggi in italiano.

## Punti di attenzione per la revisione

Sono i casi che i test dei singoli task non coprono per costruzione ma che è più probabile incontrare. Ognuno ha il suo test nel task indicato.

1. **Due render nello stesso momento.** Gli agenti della skill lanciano i controlli in parallelo. Ci si aspetta che riescano tutti. → Task 6, `due render in parallelo`.
2. **Render interrotto, soprattutto su Windows.** Su Windows un processo terminato non esegue i suoi gestori. Ci si aspetta che non restino Chrome orfani: si chiudono alla fine se possibile, altrimenti al render successivo. → Task 6, `interruzione` e `pulizia degli orfani`.
3. **Percorsi con spazi, accenti e utente senza permessi da amministratore** (es. `C:\Users\Mario Rossi\Corsi à`). Ci si aspetta che funzionino come gli altri. → Task 4 (`collegamento senza amministratore`) e Task 6 (`percorso con spazi e accenti`).
4. **Immagine mancante o rotta.** Ci si aspetta un errore che dica quale file, non un fotogramma con un buco. → Task 6, `immagine mancante`.
5. **Corso senza audio.** Ci si aspetta un MP4 valido con il solo video. → Task 6, `senza audio`.

---

## Struttura dei file

**E — `os-engine`**

| Percorso | Responsabilità |
|---|---|
| `package.json` | `name: os-engine`, `exports` (`./tempo`, `./render`, `./anteprima`, `./ffmpeg`, `./strumenti-test`), `bin` (`os-engine-render`, `os-engine-strumenti`), `peerDependencies` react/react-dom `^19.2.7`, script `test`, `tsc`, `strumenti`. |
| `.github/workflows/test.yml` | CI: matrice `macos-latest` e `windows-latest`. |
| `tempo/calcoli.ts` | Funzioni pure: `interpolate`, `Easing`, `bezier`, `spring`, `misuraMolla`. |
| `tempo/index.tsx` | API vista dalle scene: contesti, `Sequence`, `Freeze`, `AbsoluteFill`, `Img`, `staticFile`, `OffthreadVideo`/`Video`, `CameraMotionBlur`, `interpolateColors`, più la riesportazione di `calcoli.ts`, `composizioni.tsx` e `audio.tsx`. |
| `tempo/composizioni.tsx` | `Composition`, `registerRoot`, `leggiComposizioni()`. |
| `tempo/audio.tsx` | `Audio`: registra le tracce per il mixaggio. |
| `render/strumenti.mjs` | `cartellaStrumenti()`. |
| `render/chrome.mjs` | `percorsoChrome()`, `avviaChrome()`, `pulisciOrfani()`. |
| `render/ffmpeg.mjs` | `percorsoFfmpeg()`, `percorsoFfprobe()`, `verificaLicenzaFfmpeg()`, `codificatoreH264()`, `ffmpeg(args)`, `durataAudio(file)`. |
| `render/scarica-strumenti.mjs` | Scarica Chrome; su Windows scarica FFmpeg LGPL, su Mac lo compila. |
| `render/costruisci-ffmpeg-mac.mjs` | Compila libvpx e FFmpeg LGPL con VideoToolbox. |
| `render/compila.mjs` | esbuild: alias, font, estrazione dei fotogrammi video, `index.html`. |
| `render/pagina.tsx` | Pagina aperta da Chrome: composizione, `__vai`, `__info`, `__audio`. |
| `render/png-media.mjs` | Da `V/prova-motore/` senza modifiche. |
| `render/render.mjs` | Libreria (`renderVideo`, `renderFotogrammi`) e riga di comando. |
| `render/anteprima.mjs`, `render/lettore.tsx` | Anteprima con lettore (sostituisce Remotion Studio). |
| `test/ssim.mjs` | `confrontaCartelle`, `soglia(caso)`. |
| `test/aiuto.mjs` | `apriComposizione`, `processiAttivi`. |
| `test/riferimenti/{paper,icone,drone}/`, `LEGGIMI.md` | Fotogrammi Remotion salvati una volta. |
| `test/scene/shotcraft/` (+ `LICENSE`), `test/scene/*.tsx` | Demo di prova e composizioni sintetiche. |
| `LICENZE-TERZE-PARTI.md` | Chrome for Testing, FFmpeg LGPL (versione e sorgente), libvpx, React, esbuild, video-shotcraft. |

**V — `videocorsi`**

| Percorso | Responsabilità |
|---|---|
| `package.json` | dipendenza `os-engine` (`file:../../os-engine` durante lo sviluppo, tag GitHub dal Task 9), `@fontsource/*`, script `test:motore`. |
| `src/motore/font.ts` | Font locali (@fontsource). |
| `.claude/skills/videocorso-alpha/scripts/{_comune,render,fotogrammi}.mjs` | Chiamano `os-engine`. |
| `test-motore/*.test.mjs`, `test-motore/riferimenti/elite-aziende/` | Integrazione con la skill e fedeltà sul corso (materiale del cliente: solo in locale). |

---

### Task 0: Repository `os-engine` e riferimenti

Va fatto **prima** di togliere Remotion: i riferimenti si producono una volta sola.

**File:**
- E, crea:
  - `package.json`, `.gitignore` (`node_modules/`), `tsconfig.json` (come quello di V, `include`: `tempo`, `render`, `test`), `LEGGIMI.md` (cos'è, come si installa, `npm run strumenti`, `npm test`);
  - `test/ssim.mjs`, `test/ssim.test.mjs`, `test/riferimenti/{paper,icone,drone}/`, `test/riferimenti/LEGGIMI.md`;
  - `piani/2026-11-30-motore-autonomo.md` (copia di questo piano).
- V, crea: `test-motore/riferimenti/elite-aziende/` (PNG più `fotogrammi.json`).

**Interfacce:**
- Produce: `confrontaCartelle(nostra: string, riferimento: string): Promise<{ medio: number, minimo: number, fotogrammaMinimo: string }>`. Confronta i file con lo stesso nome con FFmpeg `ssim`, in parallelo e con sfondo bianco dietro i PNG, come `V/prova-motore/confronta.sh`. Sceglie FFmpeg in quest'ordine: `process.env.OS_ENGINE_FFMPEG_TEST`; poi `<cartellaStrumenti>/ffmpeg/bin/ffmpeg`, se esiste (dal Task 3); poi `ffmpeg` dal PATH (solo strumento di test, vedi vincoli). Se non ne trova nessuno, i test che lo usano si saltano con il messaggio `FFmpeg non trovato: esegui npm run strumenti` (succede in CI prima del Task 3).
- Produce: `soglia(caso: 'shotcraft' | 'mosso' | 'elite'): number`, che restituisce i valori della tabella delle soglie per `process.platform`.

- [ ] **Passo 1:** `git clone https://github.com/r-liciotti/os-engine.git` in `/Users/riccardo/Documents/Progetti/osSkill/os-engine`. Crea `package.json` e aggiungi le dipendenze con `npm i --save-exact esbuild@0.28.1 @puppeteer/browsers@3.3.0` e `npm i -D --save-exact react@19.2.7 react-dom@19.2.7 typescript@6.0.3 @types/react@19.2.17`. Script: `"test": "node --test test/"` e `"tsc": "tsc --noEmit"`.
- [ ] **Passo 2:** copia `V/prova-motore/rif-out/{paper,icone,drone}/element-*.png` in `E/test/riferimenti/<scena>/fNNNNN.png`, con lo stesso indice e 5 cifre.
- [ ] **Passo 3:** in V, con Remotion ancora installato, salva i riferimenti del corso senza perdita:
  - fotogrammi scelti con la regola di `fotogrammi.mjs`: per ogni scena di `corsi/elite-aziende/timeline.json`, inizio (`da + min(durata-1, voceDa+30)`) e fine (`da + durata - 4`), più sigla e chiusura; sono 44;
  - elenco in `V/test-motore/riferimenti/elite-aziende/fotogrammi.json`;
  - poi `node .claude/skills/videocorso-alpha/scripts/fotogrammi.mjs elite-aziende --frame <elenco> --singoli --tag riferimento` e copia dei `fNNNNN.png` nella stessa cartella.
- [ ] **Passo 4:** test `confronto di una cartella con se stessa`: `confrontaCartelle('test/riferimenti/paper', 'test/riferimenti/paper')` dà `minimo === 1`.
- [ ] **Passo 5:** `npm test`. Atteso: fallisce, perché `confrontaCartelle` non esiste ancora.
- [ ] **Passo 6:** implementa `test/ssim.mjs`, poi `npm test` passa.
- [ ] **Passo 7:** in `test/riferimenti/LEGGIMI.md` scrivi come e quando sono stati prodotti i riferimenti (Remotion 4.0.484 su Mac Intel, data) e che non si rigenerano.
- [ ] **Passo 8: Commit e push** di E: `git add -A && git commit -m "Repository os-engine: riferimenti e confronto SSIM" && git push -u origin main`. **Salvataggio** di V: `test-motore/`.

---

### Task 1: Motore del tempo in `tempo/`

**File:**
- E, crea: `tempo/calcoli.ts`, `tempo/index.tsx` (da `V/prova-motore/tempo/index.tsx`), `test/calcoli.test.ts`

**Interfacce:**
- Produce (da `tempo/calcoli.ts`):
  - `interpolate(x, input, output, opts?)`, `Easing`, `bezier(x1,y1,x2,y2)`;
  - `spring({ frame, fps, config?, from?, to?, delay?, durationInFrames? }): number`;
  - `misuraMolla({ fps, config?, soglia?: number }): number`: fotogrammi dopo cui la molla resta entro `soglia` (default 0,005) da 1.
- Produce (da `tempo/index.tsx`): tutte le esportazioni del prototipo, invariate, più la riesportazione di `calcoli.ts`.

- [ ] **Passo 1: test che falliscono** in `test/calcoli.test.ts`:
  - `interpolate a più segmenti`: `interpolate(15, [0,10,20], [0,100,0])` = 50.
  - `interpolate con clamp`: `interpolate(-5, [0,10], [0,1], { extrapolateLeft: 'clamp' })` = 0.
  - `interpolate con identity`: `interpolate(12, [0,10], [0,1], { extrapolateRight: 'identity' })` = 12.
  - `bezier come CSS ease`: `Easing.bezier(0.25,0.1,0.25,1)(0.5)` ≈ 0,8024 (±1e-3).
  - `molla a riposo`: `spring({ frame: 300, fps: 30 })` ≈ 1 (±1e-3).
  - `molla senza superamento`: con `overshootClamping: true`, nessun valore > 1 per frame 0..120.
  - `molla con durata`: con `D = 40`, `|1 - spring({ frame: D, fps: 30, durationInFrames: D })| < 0.005`. Inoltre `spring({ frame: D/2, fps: 30, durationInFrames: D })` è uguale a `spring({ frame: (D/2) * misuraMolla({ fps: 30 }) / D, fps: 30 })` (±1e-9).
- [ ] **Passo 2:** `npm test`. Atteso: fallisce, perché il modulo non esiste.
- [ ] **Passo 3:** sposta le funzioni pure dal prototipo in `calcoli.ts`, poi:
  - aggiungi `misuraMolla`: scansione dei fotogrammi finché la molla resta entro la soglia per 10 fotogrammi di fila;
  - aggiungi il ramo `durationInFrames` di `spring`: il tempo si scala di `misuraMolla(...) / durationInFrames`;
  - crea `tempo/index.tsx` dal prototipo, con le funzioni pure importate da `calcoli.ts`.
- [ ] **Passo 4:** `npm test` passa e `npm run tsc` dà zero errori.
- [ ] **Passo 5: Commit e push**: `"Motore del tempo: calcoli puri e spring con durationInFrames"`.

---

### Task 2: CI su GitHub Actions, Mac e Windows

Da qui in poi ogni task si chiude solo con il workflow verde su entrambi i sistemi.

**File:**
- E, crea: `.github/workflows/test.yml`

**Contenuto deciso:**
- Eventi: `push` su `main`, `pull_request`, `workflow_dispatch`.
- Matrice: `os: [macos-latest, windows-latest]`, `fail-fast: false`. Node 24 con `actions/setup-node`.
- Passi: `npm ci`, `npm run tsc`, `npm test`.
- `defaults.run.shell: bash`, che funziona anche su Windows con Git Bash.
- Gli strumenti in cache (`actions/cache`) sulla chiave `strumenti-${{ runner.os }}-${{ hashFiles('render/versioni-strumenti.json') }}`, attiva dal Task 3.
- I test pesanti (render completi, Drone) sono marcati con `{ skip: !process.env.OS_ENGINE_PESANTI }` e girano solo con `workflow_dispatch` e l'input `pesanti: true`: i minuti macOS valgono 10 volte e quelli Windows 2 volte nella quota di GitHub.

- [ ] **Passo 1:** crea il workflow, fai commit e push.
- [ ] **Passo 2:** controlla l'esito su `https://github.com/r-liciotti/os-engine/actions`, oppure con `gh run watch`, che richiede `gh`: oggi non è installato su questo Mac. Atteso: verde su `macos-latest` e `windows-latest`, con i test del Task 1.
- [ ] **Passo 3:** se Windows fallisce, correggi il codice, non il test, e ripeti.

---

### Task 3: Chrome e FFmpeg nostri, per Mac e Windows

**File:**
- E, crea:
  - `render/strumenti.mjs`, `render/chrome.mjs`, `render/ffmpeg.mjs`;
  - `render/scarica-strumenti.mjs`, `render/costruisci-ffmpeg-mac.mjs`;
  - `render/versioni-strumenti.json` (Chrome `149.0.7790.0`; versione e URL di FFmpeg LGPL per Windows; versioni di libvpx e FFmpeg per Mac);
  - `test/strumenti.test.mjs`, `LICENZE-TERZE-PARTI.md`.
- E, modifica: `package.json` (script `"strumenti"`, `bin` `os-engine-strumenti`), `.github/workflows/test.yml` (cache e `npm run strumenti` prima dei test).

**Interfacce:**
- Produce:
  - `cartellaStrumenti(): string`, come da vincoli globali.
  - `percorsoChrome(): string`: `process.env.OS_ENGINE_CHROME`, altrimenti `<cartellaStrumenti>/chrome/…/chrome-headless-shell[.exe]`. Se manca, errore con `esegui: npx os-engine-strumenti`.
  - `avviaChrome({ flagAggiuntivi?: string[] }): Promise<{ porta: number, profilo: string, chiudi(): Promise<void> }>`:
    - profilo temporaneo in `<os.tmpdir()>/os-engine/profili/<pid del render>-<n>/` e `--remote-debugging-port=0`;
    - la porta si legge da `DevToolsActivePort` nel profilo;
    - scrive `chrome.pid` nel profilo;
    - usa gli stessi flag del prototipo, compreso `--run-all-compositor-stages-before-draw`.
  - `pulisciOrfani(): Promise<number>`: per ogni profilo il cui `<pid del render>` non è più vivo, termina il Chrome di `chrome.pid` (`process.kill` su Mac, `taskkill /pid <n> /t /f` su Windows) e cancella il profilo. Restituisce quanti ne ha chiusi. Lo chiama ogni avvio di render.
  - `percorsoFfmpeg()`, `percorsoFfprobe()`: `OS_ENGINE_FFMPEG`/`OS_ENGINE_FFPROBE`, altrimenti `<cartellaStrumenti>/ffmpeg/bin/`. **Mai** dal PATH.
  - `verificaLicenzaFfmpeg(): void`: errore se `-buildconf` contiene `--enable-gpl` o `--enable-nonfree`. Si chiama una volta per processo, dentro `ffmpeg()`.
  - `codificatoreH264(): string[]`:
    - `darwin`: `['-c:v', 'h264_videotoolbox', '-b:v', '10M', '-allow_sw', '1']`;
    - `win32`: `['-c:v', 'h264_mf', '-b:v', '10M']`;
    - altri sistemi: errore.
  - `ffmpeg(args: string[]): Buffer`, `durataAudio(file): number`: stessa firma e stesso comportamento delle omonime in `V/.claude/skills/videocorso-alpha/scripts/_comune.mjs`.
- Download e compilazione:
  - Chrome: `install({ browser: 'chrome-headless-shell', buildId, cacheDir })` di @puppeteer/browsers, per Mac (x64 e arm64) e Windows x64.
  - FFmpeg su Windows: zip LGPL già pronto (variante `-lgpl` di BtbN/FFmpeg-Builds) alla versione di `versioni-strumenti.json`, con verifica dello SHA-256 lì annotato.
  - FFmpeg su Mac: `costruisci-ffmpeg-mac.mjs` compila dai sorgenti ufficiali libvpx e FFmpeg con `--disable-gpl --disable-nonfree --enable-videotoolbox --enable-libvpx --disable-doc`.
    - Su Mac Intel compila prima anche `nasm` (licenza BSD-2, sorgente ufficiale, versione in `versioni-strumenti.json`) in `<cartellaStrumenti>/nasm/` e lo passa a libvpx e FFmpeg: senza, le parti ottimizzate in assembly non si compilano.
    - Non si usa Homebrew: dal settembre 2026 non supporta più i Mac Intel e non fornisce versioni già compilate.
    - Su Apple Silicon `nasm` non serve.

- [ ] **Passo 1: test che falliscono:**
  - `Chrome nostro`: `percorsoChrome()` non contiene `.remotion` e `--version` contiene `149.0.7790.0`.
  - `porta libera`: due `avviaChrome` contemporanei danno porte diverse e tutte e due rispondono a `/json/version`.
  - `pulizia degli orfani`: avvia un processo Node figlio che chiama `avviaChrome` e poi resta in attesa. Termina il figlio in modo brusco (`kill('SIGKILL')`, che su Windows è TerminateProcess). `pulisciOrfani()` restituisce ≥ 1, e `processiAttivi(profilo)` (helper di test: `ps` su Mac, `Get-CimInstance Win32_Process` via PowerShell su Windows) è vuoto.
  - `FFmpeg LGPL`: `-buildconf` senza `--enable-gpl` né `--enable-nonfree`; `-encoders` contiene l'encoder di `codificatoreH264()` e `aac`; `-decoders` contiene `libvpx-vp9`.
  - `FFmpeg GPL rifiutato`: con `OS_ENGINE_FFMPEG` puntato all'FFmpeg di sistema di questo Mac (GPL), `ffmpeg(['-version'])` lancia un errore che contiene `GPL`. Solo in locale: in CI si salta se non c'è un FFmpeg GPL.
  - `qualità H.264`: codifica i PNG di `test/riferimenti/paper` con `codificatoreH264()` e confronta con i PNG. Atteso: SSIM medio ≥ 0,999; su Drone f0–f9 ≥ 0,99.
  - `durata audio`: un tono di 1,5 s dà 1,5 (±0,02).
- [ ] **Passo 2:** esegui. Atteso: fallisce.
- [ ] **Passo 3:** implementa. Poi `npm run strumenti` in background: su questo Mac Intel compila libvpx e FFmpeg in qualche minuto. Compila `LICENZE-TERZE-PARTI.md` con le versioni reali.
- [ ] **Passo 4:** i test passano in locale. Commit e push: `"Chrome e FFmpeg LGPL per Mac e Windows"`. Workflow verde su entrambi i sistemi.
- [ ] **Passo 5:** se `windows-latest` non ha `h264_mf` (Windows Server può non includere Media Foundation), aggiungi al workflow l'installazione della funzionalità `Server-Media-Foundation` (`Install-WindowsFeature`). Se non basta, annotalo in `LEGGIMI.md`: il test `qualità H.264` su Windows passa allora al Task 10, su un PC vero, e in CI si salta con un messaggio esplicito. Non si cambia encoder senza decisione dell'utente.

---

### Task 4: Composizioni, pagina, compilazione e font locali

**File:**
- E, crea:
  - `tempo/composizioni.tsx`, `render/pagina.tsx`, `render/compila.mjs`;
  - `test/aiuto.mjs` (aggiunge `apriComposizione`);
  - `test/scene/Prova.tsx`, `test/compila.test.mjs`, `test/composizioni.test.mjs`, `test/font.test.mjs`.
- E, modifica: `package.json` (dev: `@fontsource/inter` con `--save-exact`, solo per il test).

**Interfacce:**
- Produce: `registerRoot(Root)`, `Composition` (props `id, component, durationInFrames, fps, width, height, defaultProps?, calculateMetadata?`), `leggiComposizioni(): Promise<Map<string, Composizione>>`.
  - `Composizione = { id, component, durationInFrames, fps, width, height, props }`;
  - `calculateMetadata({ props, defaultProps })` è applicato con `props = { ...defaultProps, ...inputProps }`.
- Produce: `compila({ ingresso: string, publicDir: string, cartella: string }): Promise<{ html: string }>`.
  - esbuild con gli alias `remotion` e `@remotion/motion-blur` → `tempo/index.tsx`, risolti dalla posizione di `os-engine` (`import.meta.url`);
  - `loader: { '.woff2': 'file', '.woff': 'file' }` e CSS in uscita collegato da `index.html`;
  - collegamento a `public/` con `fs.symlinkSync(…, 'junction')`; se fallisce, errore;
  - estrazione dei fotogrammi dei video (JPEG; PNG con alfa se il file è usato con `transparent`, vedi Task 5) con chiavi sempre `/`.
- Produce: `window.__info: { durationInFrames, fps, width, height }`, `window.__vai(f, attese, campione, campioni): Promise<number>` (invariato rispetto al prototipo), `window.__RENDER = { composizione, props }` iniettato dal render.
- Produce (test): `apriComposizione({ ingresso, composizione, props?, publicDir, flagChrome? }): Promise<{ valuta(expr), screenshot(): Promise<Buffer>, chiudi() }>`.

- [ ] **Passo 1: test che falliscono:**
  - `chiavi dei video con barre normali`: con `publicDir` che contiene `sotto/clip.mp4`, la mappa in `index.html` ha la chiave `public/sotto/clip.mp4`.
  - `collegamento senza amministratore`: `compila` riesce e `public/` dentro `cartella` è leggibile. In CI su Windows gira con l'utente normale del runner.
  - `Foglio cambia altezza con le props`: `apriComposizione({ ingresso: 'test/scene/Prova.tsx', composizione: 'Griglia', props: { n: 5 } })` dà `__info` uguale a `{ width: 1920, height: 1620, durationInFrames: 30, fps: 30 }` (`540 * ceil(n/2)`).
  - `font locali senza rete`: una scena di prova importa `@fontsource/inter/700.css` e scrive un testo in Inter 700. Con `flagChrome: ['--host-resolver-rules=MAP * ~NOTFOUND']`, `document.fonts.check('700 40px "Inter"')` vale `true` e la larghezza del testo è diversa da quella con `Arial`.
- [ ] **Passo 2:** esegui. Atteso: falliscono.
- [ ] **Passo 3:** implementa `compila.mjs`, `composizioni.tsx`, `pagina.tsx` e `apriComposizione`.
- [ ] **Passo 4:** i test passano in locale. Commit e push: `"Composizioni, pagina di render e compilazione"`. Workflow verde su entrambi i sistemi.

---

### Task 5: Audio e video con trasparenza

**File:**
- E, crea: `tempo/audio.tsx`, `test/scene/AudioVideo.tsx`, `test/audio-video.test.mjs`
- E, modifica: `tempo/index.tsx` (`OffthreadVideo`: prop `transparent`; `Sequence`: contesto `InizioCtx`)

**Interfacce:**
- Produce: `Audio` (props `src, volume?, startFrom?`). Non disegna nulla e, quando è disegnato, aggiunge `{ src, daFotogramma, startFrom }` a `window.__audio`, senza doppioni.
  - `daFotogramma` è l'inizio, in fotogrammi globali, della `Sequence` che la contiene: ogni `Sequence` somma il proprio `from` in `InizioCtx`.
- Produce: con `transparent`, `OffthreadVideo` usa `<file>.frames-alfa/NNNNN.png` (estratti con `-c:v libvpx-vp9` in ingresso e `-pix_fmt rgba`).

- [ ] **Passo 1: test che falliscono** (con `apriComposizione`):
  - `tracce audio registrate`: con `<Sequence from={30}><Sequence from={10}><Audio src={staticFile('tono.wav')} startFrom={15} /></Sequence></Sequence>`, dopo `__vai(0)` `__audio` è vuoto. Dopo `__vai(45)` e `__vai(46)` vale `[{ src: 'public/tono.wav', daFotogramma: 40, startFrom: 15 }]`.
  - `video trasparente`: clip VP9 con alfa generata dal test (riquadro rosso pieno su fondo trasparente, 200×200, `-pix_fmt yuva420p`) sopra uno sfondo blu. Il pixel (10,10) del fotogramma 0 è blu, quello al centro del riquadro è rosso.
- [ ] **Passo 2:** esegui. Atteso: falliscono.
- [ ] **Passo 3:** implementa.
- [ ] **Passo 4:** i test passano in locale. Commit e push: `"Audio e video con trasparenza"`. Workflow verde su entrambi i sistemi.

---

### Task 6: Render come libreria e riga di comando

Generalizza `V/prova-motore/render-veloce.mjs`, compreso l'avanzamento già presente.

**File:**
- E, crea: `render/render.mjs`, `test/render.test.mjs`
- E, copia: `V/prova-motore/png-media.mjs` → `render/png-media.mjs`; le scene usate dai test (`paper`, `icone`, `drone` e le loro dipendenze `assets/lib`, `public/` necessari) → `test/scene/shotcraft/`, con `LICENSE` Apache 2.0.

**Interfacce:**
- Consuma: `avviaChrome`, `pulisciOrfani`, `percorsoFfmpeg`, `codificatoreH264` (Task 3); `compila` (Task 4); `__info`, `__vai`, `__audio`, `__RENDER` (Task 4 e 5); `creaMedia`.
- Produce: `renderVideo({ ingresso, composizione, props?, uscita, publicDir, scala?: number, schede?: number, processi?: number, suAvanzamento?: (a) => void }): Promise<{ fotogrammi, secondi }>`.
  - `a = { fatti, totale, percentuale, trascorsoS, restanteS, campioni }`;
  - scrive in `<uscita>.parziale.mp4` e rinomina solo a fine riuscita.
- Produce: `renderFotogrammi({ ingresso, composizione, props?, fotogrammi: number[], cartella, publicDir, scala? }): Promise<string[]>`: PNG `fNNNNN.png`, con la media dei campioni se c'è il mosso.
- Riga di comando (`bin` `os-engine-render`): `os-engine-render <ingresso> <composizione> <uscita> [--props json] [--public-dir d] [--scala 0.5] [--frame a,b,c] [--schede N] [--processi N] [--avanzamento json]`.

- [ ] **Passo 1: test che falliscono:**
  - `fedeltà paper e icone`: tutti i fotogrammi, confronto con `test/riferimenti/<scena>`. Atteso: minimo ≥ `soglia('shotcraft')`.
  - `fedeltà drone col mosso` (pesante): f0–f9, minimo ≥ `soglia('mosso')`.
  - `scala 0.5`: un PNG di `paper` con `scala: 0.5` è 960×540.
  - `due render in parallelo`: due `renderFotogrammi` contemporanei su scene diverse finiscono entrambi.
  - `immagine mancante`: `<Img src={staticFile('non-esiste.png')} />` fa rifiutare `renderFotogrammi` con un errore che contiene `non-esiste.png`.
  - `percorso con spazi e accenti`: `publicDir` e `cartella` in `os.tmpdir()/prova motore à/`, 3 fotogrammi.
  - `audio nel montaggio`: 60 fotogrammi con `<Audio src={staticFile('tono.wav')} />` (tono di 2 s). `ffprobe`: 2 flussi, audio `aac`, durata 2,0 s (±0,05).
  - `senza audio`: la stessa composizione senza `Audio` dà 1 solo flusso, quello video.
  - `interruzione` (solo Mac, dove i segnali esistono): `SIGINT` alla riga di comando su `paper` dopo 2 s. Codice d'uscita ≠ 0, nessun Chrome del suo profilo vivo, nessun file `uscita` e nessun `.parziale.mp4`.
  - Su Windows l'equivalente è `pulizia degli orfani` del Task 3, più questo: dopo un `kill` brusco della riga di comando, il render successivo parte e `pulisciOrfani` ha chiuso il Chrome rimasto.
- [ ] **Passo 2:** esegui. Atteso: falliscono.
- [ ] **Passo 3:** implementa a partire dal prototipo:
  - dimensioni da `__info` e `scala` (`Emulation.setDeviceMetricsOverride`, `clip`);
  - `pathToFileURL`;
  - `codificatoreH264()` con `-pix_fmt yuv420p`;
  - `onerror` delle immagini → rifiuto con `src`;
  - `SIGINT`/`SIGTERM` e `finally` → chiusura di Chrome e cancellazione del parziale;
  - `pulisciOrfani()` all'avvio;
  - mixaggio delle tracce `__audio` lette da ogni scheda a fine render: `adelay`, `atrim`, `amix`, `-c:a aac -b:a 192k`; senza tracce, niente audio.
- [ ] **Passo 4:** i test passano in locale. Commit e push: `"Render: libreria e riga di comando"`. Workflow verde, poi lancia `workflow_dispatch` con `pesanti: true`. Alla prima esecuzione su Windows annota le soglie misurate in `test/riferimenti/LEGGIMI.md` e in `soglia()`, come da vincoli, e nel worklog.
- [ ] **Passo 5:** riporta i tempi di paper, icone e drone di Mac Intel, `macos-latest` e `windows-latest` accanto a quelli del worklog (paper circa 2 s, drone circa 575 s su Mac Intel).

---

### Task 7: Anteprima al posto di Remotion Studio

**File:**
- E, crea: `render/anteprima.mjs`, `render/lettore.tsx`, `test/anteprima.test.mjs`
- E, modifica: `package.json` (`exports` `./anteprima`)

**Interfacce:**
- Produce: `avviaAnteprima({ ingresso, composizione, publicDir, porta?: number }): Promise<{ url: string, chiudi(): Promise<void> }>`, un server `node:http` solo su `127.0.0.1` (porta 0 se non indicata).
- Il lettore ha:
  - play/pausa, cursore, passo ±1 fotogramma, numero del fotogramma e tempo;
  - audio da `__audio` sincronizzato su `HTMLAudioElement.currentTime`;
  - riproduzione con `requestAnimationFrame` e salto dei fotogrammi se il disegno è lento;
  - il mosso a strati (modo anteprima di `CameraMotionBlur`).

- [ ] **Passo 1: test che fallisce** `anteprima risponde`: `avviaAnteprima` su `test/scene/Prova.tsx`, poi `GET url` dà 200 con `id="radice"`. In Chrome headless `__vai(10)` disegna un testo non vuoto.
- [ ] **Passo 2:** esegui. Atteso: fallisce.
- [ ] **Passo 3:** implementa.
- [ ] **Passo 4:** il test passa in locale. Commit e push: `"Anteprima con lettore"`. Workflow verde su entrambi i sistemi.

---

### Task 8: `videocorsi` usa `os-engine`

**File:**
- V, modifica:
  - `package.json`: `"os-engine": "file:../../os-engine"`, `@fontsource/{inter,montserrat,roboto,open-sans,poppins,source-sans-3,titillium-web,lato}` con `--save-exact`, script `"test:motore": "node --test test-motore/"`;
  - `tsconfig.json`: `"paths": { "remotion": ["./node_modules/os-engine/tempo/index.tsx"], "@remotion/motion-blur": ["./node_modules/os-engine/tempo/index.tsx"] }`;
  - `src/motore/font.ts`: stessa interfaccia (`FONT_DISPONIBILI`, `caricaFont(nome): string`), con i CSS @fontsource dei pesi già elencati e `load` vuota.
- V, modifica gli script della skill:
  - `_comune.mjs`: `ffmpeg` e `durataAudio` da `os-engine/ffmpeg`;
  - `render.mjs`: `renderVideo` con `composizione: 'Video'`, bozza = `scala: 0.5`, `--studio` → `avviaAnteprima`;
  - `fotogrammi.mjs`: `renderFotogrammi` su `Foglio` con `props: { frames, etichette }` e, con `--singoli`, su `Video`; `conBlocco` copre `attiva` più `compila`.
- V, crea: `test-motore/skill.test.mjs`

- [ ] **Passo 1: test che falliscono:**
  - `fogli di controllo`: `node .claude/skills/videocorso-alpha/scripts/fotogrammi.mjs elite-aziende --rapido --tag test-motore` termina con codice 0 e crea `corsi/elite-aziende/out/qa/test-motore/foglio-01.png` a 1920×1620.
  - `fedeltà del corso`: `renderFotogrammi` sui 44 fotogrammi di `test-motore/riferimenti/elite-aziende/fotogrammi.json`. Atteso: minimo ≥ `soglia('elite')`.
  - `nessun Remotion negli script`: negli script della skill non compaiono `@remotion/` né `npx remotion`.
- [ ] **Passo 2:** esegui. Atteso: falliscono.
- [ ] **Passo 3:** modifica i file.
- [ ] **Passo 4:** i test passano e `npm run tsc` dà zero errori. Poi render completo: `node …/render.mjs elite-aziende` (11511 fotogrammi, con l'audio); annota il tempo.
- [ ] **Passo 5:** l'utente guarda l'MP4 completo: è il primo corso prodotto con `os-engine`. Annota l'esito.
- [ ] **Passo 6: Salvataggio** di V.

---

### Task 9: Rimozione di Remotion e prima versione di `os-engine`

**File:**
- E: tag `v0.1.0`.
- V, modifica:
  - `package.json`: tolti `remotion`, `@remotion/bundler`, `@remotion/cli`, `@remotion/google-fonts`, `@remotion/renderer`; `os-engine` → `"github:r-liciotti/os-engine#v0.1.0"`;
  - `.claude/skills/videocorso-alpha/SKILL.md` (descrizione e riga 32: «montaggio con `os-engine`»; riga 181: anteprima al posto dello Studio);
  - `NOTICE`.
- V, sposta: `prova-motore/` → `../archivio/prova-motore-2026-11/`
- V, crea: `test-motore/autonomia.test.mjs`

- [ ] **Passo 1: test che fallisce** `progetto senza Remotion`:
  - `node_modules/remotion` e `node_modules/@remotion` non esistono;
  - `package-lock.json` non contiene `"node_modules/remotion"`;
  - le licenze delle dipendenze di produzione (`npm ls --omit=dev --all --json`, poi il `license` di ogni `package.json`) sono solo MIT, ISC, BSD-*, 0BSD, Apache-2.0, OFL-1.1 o `UNLICENSED` per `os-engine`.
- [ ] **Passo 2:** esegui. Atteso: fallisce.
- [ ] **Passo 3:** in E: `git tag v0.1.0 && git push --tags`. In V: togli le dipendenze, `rm -rf node_modules && npm ci`, `npx os-engine-strumenti`; aggiorna `SKILL.md` e `NOTICE`; sposta `prova-motore/`.
- [ ] **Passo 4:** in V `npm run tsc` dà zero errori e `npm run test:motore` passa per intero.
- [ ] **Passo 5:** con la rete disattivata, `node …/fotogrammi.mjs elite-aziende --rapido --tag offline` riesce.
- [ ] **Passo 6: Salvataggio** di V.

---

### Task 10: Prova su un PC Windows vero e su un Mac Apple Silicon

La CI copre i test automatici. Qui si prova il caso reale del cliente.

- [ ] **Passo 1:** su ciascuna macchina, con un utente **senza** permessi da amministratore e i progetti in una cartella con spazi (es. `C:\Users\Mario Rossi\Video corsi\`):
  - copia di V senza `node_modules`, poi `npm ci` (che scarica `os-engine` da GitHub) e `npx os-engine-strumenti`;
  - `npm run test:motore`. Atteso: tutto verde.
- [ ] **Passo 2:** render completo di `elite-aziende`.
  - Su Windows è la prima misura di `h264_mf` su un desktop: se `qualità H.264` è sotto soglia, prova bitrate più alti prima di proporre altro all'utente.
  - Controllo a occhio del testo (resa dei font di Windows).
- [ ] **Passo 3:** anteprima (`render.mjs elite-aziende --studio`): play, pausa, audio a tempo.
- [ ] **Passo 4:** annota tempi ed esiti nel worklog. Ogni differenza diventa un task di correzione nuovo in `os-engine`.

---

## Fuori da questo piano

- Render su AWS Lambda: serve alla velocità, non all'autonomia. Su Linux non c'è un encoder H.264 di sistema: con D1 serve valutare OpenH264 di Cisco (BSD) o un formato senza brevetti.
- Le scene col mosso costano fino a 12 screenshot per fotogramma (Drone: +11%). Ottimizzarle è un lavoro a parte.
- Pubblicazione di `os-engine` su un registro npm privato al posto del tag GitHub.
