# Più processi Chrome scelti dal PC — piano di implementazione

> **Per chi esegue:** SOTTO-SKILL OBBLIGATORIA: superpowers:subagent-driven-development o superpowers:executing-plans, un task alla volta. I passi usano le caselle (`- [ ]`).

**Obiettivo:** i render senza `schede`/`processi` usano la configurazione scelta da una prova del PC (eseguita da `os-engine-strumenti` e salvata), oppure una stima; Chrome e FFmpeg del render girano a priorità bassa.

**Architettura:** un modulo `render/parallelo.mjs` (impronta della macchina, lettura e scrittura atomica di `configurazione-pc.json`, stima, scelta dei valori) usato da `render.mjs` a ogni render; un modulo `render/prova-pc.mjs` con una scena sua (`render/prova-pc/radice.tsx`) che misura le configurazioni con `renderVideo` e salva man mano, chiamato da `scarica-strumenti.mjs`. La priorità bassa è un aiuto in `render/strumenti.mjs` usato da ogni avvio di Chrome, FFmpeg e ffprobe del render. Il banco ha `--predefiniti` per misurare il cambio dei predefiniti.

**Tecnologie:** Node ≥ 23.6 (`node:os` `getPriority`/`setPriority`, `node:test`), Chrome headless shell via CDP, FFmpeg LGPL del motore, `/usr/bin/nice`.

**Progetto:** `piani/2026-12-02-processi-chrome-design.md` (approvato il 2026-12-02). Chi esegue legge entrambi.

## Vincoli globali

- Un valore esplicito di `schede` o `processi` (anche uno solo) dà il comportamento di oggi: valori dati, gli altri a 4 e 1.
- Stima: `processi = max(1, min(4, floor(core logici / 4)))`, `schede = max(4, 2 × processi)`.
- Prova: prima 1 × 4; poi 2 schede per processo con `processi` 2, 3, 4, 6, 8 fino a `min(8, floor(core logici / 2), floor(RAM GB / 2))`; stop sotto il +10% sul passo precedente; scelta = la più piccola entro il 90% della più veloce, mai più lenta di 1 × 4; poi 1 scheda per processo se più veloce del 3%; al massimo 90 s.
- `configurazione-pc.json` nella cartella degli strumenti, `VERSIONE_PROVA = 1`, scrittura atomica. Un file mancante, rovinato o di un'altra impronta non dà mai un errore al render: si usa la stima.
- Sotto `node --test` (variabile `NODE_TEST_CONTEXT`, che il test runner imposta anche ai processi figli: verificato su Node 23.11) né configurazione né stima: 4 schede, 1 processo, origine `'predefinito'`.
- Priorità: `priorita: 'bassa' | 'normale'`, predefinita `'bassa'` nel render, `'normale'` in `avviaChrome` (anteprima). Mac: `/usr/bin/nice -n 10`; Windows: il processo Node scende a `PRIORITY_BELOW_NORMAL` solo durante l'avvio e torna alla priorità di prima.
- Nessuna dipendenza npm nuova. Mac e Windows. Codifica e disegno invariati.
- Commit come dai passi (approvati con il piano); push, CI sul remoto e merge solo su richiesta di Riccardo. Ogni task si registra in `WORKLOG.md` (non committato).

## Punti da sorvegliare in revisione

1. **Render che legge mentre `os-engine-strumenti` scrive la configurazione:** legge la vecchia o la nuova, mai un file a metà. Test nel Task 2 (scrittura atomica, nessun `.tmp` rimasto).
2. **Processo Node che chiama la libreria già a priorità bassa o «idle»** (Windows): l'avvio non lo riporta a normale. Test nel Task 1.
3. **`renderFotogrammi` di 1-3 fotogrammi con una configurazione 4 × 8:** non apre 4 Chrome e 8 schede per 1 fotogramma. Test nel Task 2.
4. **Prova interrotta a metà** (Ctrl+C, tempo massimo dell'agente): resta una scelta usabile con `completa: false` e il prossimo `os-engine-strumenti` la rifà. Test nel Task 3.
5. **Pulizia degli orfani e test che cercano i processi per riga di comando** nell'istante prima che `nice` si sostituisca col programma: il pid è lo stesso e la riga di `nice` contiene già il profilo. Coperto dai test esistenti «kill brusco» e «interruzione», che dopo il Task 1 girano a priorità bassa.

---

### Task 1: Priorità bassa di Chrome e FFmpeg

**File:**
- Modifica: `render/strumenti.mjs`, `render/chrome.mjs`, `render/ffmpeg.mjs`, `render/media-campioni.mjs`, `render/render.mjs`, `LEGGIMI.md`
- Modifica: `test/aiuto.mjs` (aiuto `prioritaProcesso`)
- Test: `test/priorita.test.mjs`

**Interfacce:**
- Produce: `eseguiConPriorita(priorita: 'bassa'|'normale', esegui: typeof spawn|typeof execFileSync, exe: string, args: string[], opzioni?: object)` in `strumenti.mjs` (restituisce ciò che restituisce `esegui`); `controllaPriorita(v)` (errore `priorita deve essere "bassa" o "normale"`); `avviaChrome({ flagAggiuntivi, priorita = 'normale' })`; `ffmpeg(args, { priorita = 'normale' } = {})`; `mediaCampioni(campioni, { figli, fermo, attesaMs, priorita = 'normale' })`; opzione `priorita` (predefinita `'bassa'`) di `renderVideo`/`renderFotogrammi`, riga di comando `--priorita bassa|normale`.
- Produce (test): `prioritaProcesso(pid): 'bassa'|'normale'` in `test/aiuto.mjs` (Mac: `ps -o nice= -p pid`, bassa se ≥ 10; Windows: `Win32_Process.Priority` ≤ 6).

- [ ] **Passo 1: test che falliscono** in `test/priorita.test.mjs`:
  - `avviaChrome priorità bassa: Chrome e i suoi processi` — `avviaChrome({ priorita: 'bassa' })`, apre una scheda (`PUT /json/new?about:blank`), attende 1 s; ogni processo di `processiAttivi(c.profilo)` (almeno 2) ha `prioritaProcesso` `'bassa'`.
  - `avviaChrome senza priorità: normale` — tutti `'normale'`.
  - `render a priorità bassa: Chrome e FFmpeg` — `renderVideo` di `Video60` (`test/scene/Render.tsx`, 120 fotogrammi) con `schede: 1`; nel primo `suAvanzamento` i processi del profilo e l'FFmpeg (`processiAttivi` con il percorso del `.parziale.mp4`, primo elemento della riga di comando che finisce con `ffmpeg`/`ffmpeg.exe` dopo l'exec) sono `'bassa'`.
  - `render con priorita normale` — stesso render con `priorita: 'normale'`: tutti `'normale'`.
  - `priorita non valida` — `renderVideo({ …, priorita: 'alta' })` rifiuta con `/priorita deve essere "bassa" o "normale"/` prima di avviare Chrome; riga di comando `--priorita alta` esce con 2.
  - `eseguiConPriorita: il processo Node torna alla priorità di prima` — prima e dopo `eseguiConPriorita('bassa', execFileSync, process.execPath, ['-e', ''])`, `os.getPriority()` è uguale; su Windows anche partendo da `os.constants.priority.PRIORITY_LOW` (impostata dal test e ripristinata nel `finally`): dopo resta `PRIORITY_LOW`.
- [ ] **Passo 2:** `node --test test/priorita.test.mjs` — falliscono (`eseguiConPriorita` non esiste, priorità normale).
- [ ] **Passo 3: `eseguiConPriorita` e `controllaPriorita`** in `render/strumenti.mjs`. Con `'normale'`: `esegui(exe, args, opzioni)`. Con `'bassa'` su sistema non Windows: `esegui('/usr/bin/nice', ['-n', '10', exe, ...args], opzioni)`. Su Windows: `prima = os.getPriority()`; se `prima < PRIORITY_BELOW_NORMAL` (valore più alto di priorità) `os.setPriority(PRIORITY_BELOW_NORMAL)`; `esegui(...)`; nel `finally` `os.setPriority(prima)` solo se era stata cambiata.
- [ ] **Passo 4: usi.** `chrome.mjs`: `avviaChrome` avvia con `eseguiConPriorita(priorita, spawn, chrome, …)` (pid, `chrome.pid`, chiusura invariati). `ffmpeg.mjs`: `ffmpeg(args, { priorita })`. `media-campioni.mjs`: `priorita` nelle opzioni. `render.mjs`: `parametriComuni` controlla e restituisce `priorita` (predefinita `'bassa'`); `conRender` la passa ad `avviaChrome`, al `controllo` e quindi alla codifica (`spawn` di FFmpeg in `codificaFotogrammi`), a `mediaCampioni`, a `ffmpeg()` (unione dei pezzi, mixaggio) e ai due `execFileSync` di ffprobe (`contaPacchetti`, `parametriFlusso`, che ricevono `priorita` come secondo argomento). Riga di comando: `--priorita` in `conValore`, in `USO`, valore passato com'è (il controllo lo fa la libreria).
- [ ] **Passo 5:** `node --test test/priorita.test.mjs` e poi `npm test` — tutti verdi sul Mac.
- [ ] **Passo 6: `LEGGIMI.md`:** `--priorita` nell'elenco delle opzioni e `priorita` nella libreria (cosa fa sui due sistemi, perché è il predefinito, quando metterla a `normale`: macchina dedicata al render).
- [ ] **Passo 7: commit** `Render a priorità bassa: Chrome e FFmpeg avviati con nice o sotto il normale` (file sopra).
- [ ] **Passo 8 (dopo la CI su Windows del Task 5, solo se `avviaChrome priorità bassa` fallisce lì):** in `avviaChrome`, con `'bassa'` su Windows, dopo l'avvio una sola chiamata PowerShell che imposta `BelowNormal` su tutti i processi la cui riga di comando contiene il profilo (stesso schema di `rigaDiComando`); se il test fallisce ancora, il test lo registra con `t.diagnostic` senza fallire su Windows e `LEGGIMI.md` scrive il limite. Commit `Priorità bassa su Windows: ripiego per i processi figli di Chrome`.

### Task 2: Configurazione del PC e scelta dei valori al render

**File:**
- Crea: `render/parallelo.mjs`
- Modifica: `render/render.mjs`, `LEGGIMI.md`
- Test: `test/parallelo.test.mjs`

**Interfacce:**
- Consuma: `cartellaStrumenti()`, `versioniStrumenti()`, `rinominaSync()` da `strumenti.mjs`; `percorsoChrome()` da `chrome.mjs` (solo nei test).
- Produce, in `render/parallelo.mjs`:
  - `VERSIONE_PROVA = 1`, `FILE_CONFIGURAZIONE = 'configurazione-pc.json'`, `PREDEFINITI = { schede: 4, processi: 1 }`;
  - `improntaPc(): { cpu, coreLogici, ramGB, sistema, sistemaVersione, arch, chrome }` (`chrome` = `OS_ENGINE_CHROME` se impostata, altrimenti `versioniStrumenti().chrome.buildId`; `ramGB` = `Math.round(os.totalmem() / 2**30)`);
  - `leggiConfigurazione(cartella = cartellaStrumenti()): object | null` (null se manca, non è JSON, non è un oggetto, o con `esito: 'riuscita'` non ha `scelta.processi`/`scelta.schede` interi ≥ 1);
  - `scriviConfigurazione(conf: object, cartella = cartellaStrumenti()): void` (file `configurazione-pc.json.<pid>.tmp`, poi `rinominaSync`; crea la cartella);
  - `configurazioneValida(conf, impronta = improntaPc()): boolean` (`versioneProva === VERSIONE_PROVA` e impronta uguale campo per campo);
  - `stima(coreLogici = os.cpus().length): { processi, schede }`;
  - `scegliParallelo({ schede, processi, fotogrammi }, { configurazione, impronta, coreLogici, sottoTest } = {}): { processi, schede, origine }` con `origine` `'chiamante' | 'prova' | 'stima' | 'predefinito'`; `configurazione` e `impronta` si leggono solo se servono (predefiniti: `leggiConfigurazione()`, `improntaPc()`), `sottoTest` predefinito `Boolean(process.env.NODE_TEST_CONTEXT)`; `processi` sempre limitato a `schede`; con `fotogrammi` e origine `'prova'`/`'stima'`, `schede` limitato a `fotogrammi`.
- Produce, in `render.mjs`: `renderVideo` restituisce in più `parallelo: { processi, schede, origine }` (anche nella riga `fine` di `--avanzamento json`).

- [ ] **Passo 1: test che falliscono** in `test/parallelo.test.mjs`:
  - `stima`: `stima(2)` → `{ processi: 1, schede: 4 }`; `stima(4)` → `{ 1, 4 }`; `stima(8)` → `{ 2, 4 }`; `stima(16)` → `{ 4, 8 }`; `stima(64)` → `{ 4, 8 }`.
  - `scegliParallelo: valori del chiamante` — `{ schede: 2 }` → `{ processi: 1, schede: 2, origine: 'chiamante' }`; `{ processi: 3 }` → `{ 3, 4, 'chiamante' }`; `{ processi: 6, schede: 4 }` → `{ 4, 4, 'chiamante' }`; anche con una configurazione valida nelle opzioni.
  - `scegliParallelo: configurazione` (con `sottoTest: false`, `impronta` e `configurazione` passate) — valida `scelta { 3, 6 }` → `{ 3, 6, 'prova' }`; `completa: false` → uguale; impronta con `cpu` diversa → stima con `'stima'`; `versioneProva: 0` → `'stima'`; `esito: 'fallita'` → `'stima'`; `configurazione: null` → `'stima'`.
  - `scegliParallelo: pochi fotogrammi` — scelta `{ 4, 8 }`, `fotogrammi: 3` → `{ 3, 3, 'prova' }`; `fotogrammi: 1` → `{ 1, 1, 'prova' }`.
  - `scegliParallelo: sotto node --test` — senza opzioni → `{ 1, 4, 'predefinito' }`.
  - `leggiConfigurazione` su una cartella temporanea: file assente, testo `{rotto`, `[]`, `esito 'riuscita'` con `scelta.processi: 0` → `null`; un file valido → oggetto uguale.
  - `scriviConfigurazione` — dopo la scrittura `leggiConfigurazione` dà lo stesso oggetto e nella cartella c'è solo `configurazione-pc.json`.
  - `riga di comando: configurazione della prova` — processo figlio `render.mjs` su `Accenti` (`test/scene/Render.tsx`) con `--avanzamento json`, env senza `NODE_TEST_CONTEXT`, `OS_ENGINE_STRUMENTI` = cartella temporanea, `OS_ENGINE_CHROME = percorsoChrome()`, `OS_ENGINE_FFMPEG = percorsoFfmpeg()`, `OS_ENGINE_FFPROBE = percorsoFfprobe()`, e nella cartella una configurazione valida per `{ ...improntaPc(), chrome: percorsoChrome() }` con `scelta { processi: 2, schede: 2 }` → riga `fine` con `parallelo` `{ processi: 2, schede: 2, origine: 'prova' }`.
  - `riga di comando: senza configurazione, stima e suggerimento` — stesso figlio senza file e senza `--avanzamento json` → stderr contiene `npx os-engine-strumenti`.
  - `libreria sotto node --test: predefiniti` — `renderVideo` di `Accenti` senza `schede`/`processi` → `parallelo` `{ processi: 1, schede: 4, origine: 'predefinito' }`.
- [ ] **Passo 2:** `node --test test/parallelo.test.mjs` — falliscono (modulo assente).
- [ ] **Passo 3: `render/parallelo.mjs`** con le funzioni sopra.
- [ ] **Passo 4: `render.mjs`.** `parametriComuni(parametri, { fotogrammi })` non ha più i predefiniti `schede = SCHEDE, processi = PROCESSI`: controlla i valori dati con `controllaNumero` (come oggi), poi `scegliParallelo` (per `renderFotogrammi` con `fotogrammi` = numero di fotogrammi distinti) e restituisce anche `origine`. `conRender` passa `parallelo` a `lavoro`; `renderVideo` lo mette nel risultato. Riga di comando, video senza JSON: una riga `  parallelo: N processi × M schede (prova del PC | stima | scelti a mano | predefiniti)`, e con `'stima'` la riga «configurazione del PC non ancora provata: esegui npx os-engine-strumenti». `SCHEDE`/`PROCESSI` di `render.mjs` sostituiti da `PREDEFINITI`.
- [ ] **Passo 5:** `node --test test/parallelo.test.mjs`, poi `npm test` — verdi (i test esistenti girano con i predefiniti di oggi).
- [ ] **Passo 6: `LEGGIMI.md`:** `--schede`/`--processi` (predefinito: configurazione del PC, altrimenti stima; un valore esplicito vince), `parallelo` nel risultato, sezione «Configurazione del PC» (file, impronta, stima, test sempre con 4 × 1).
- [ ] **Passo 7: commit** `Schede e processi dalla configurazione del PC, altrimenti stimati dai core`.

### Task 3: Prova del PC e os-engine-strumenti

**File:**
- Crea: `render/prova-pc.mjs`, `render/prova-pc/radice.tsx`
- Modifica: `render/scarica-strumenti.mjs`, `LEGGIMI.md`
- Test: `test/prova-pc.test.mjs`

**Interfacce:**
- Consuma: dal Task 2 `improntaPc`, `leggiConfigurazione`, `scriviConfigurazione`, `configurazioneValida`, `VERSIONE_PROVA`; `renderVideo` (con `processi`, `schede`, `priorita: 'bassa'`, risultato `misure.fasi.fotogrammi`).
- Produce, in `render/prova-pc.mjs`:
  - `LIMITE_PROVA_S = 90`;
  - `regolaScelta(misure: { processi, schede, fps }[]): { processi, schede }` — `misure[0]` è 1 × 4; candidate quelle con `fps ≥ 0,9 × max` e `fps ≥ misure[0].fps`; vince quella con meno processi, poi meno schede;
  - `provaPc({ misura, coreLogici, ramGB, limiteS = LIMITE_PROVA_S, ora = () => performance.now() / 1000, suMisura }): Promise<{ esito: 'riuscita'|'fallita', completa: true, scelta?, misure, errore? }>` — `misura({ processi, schede }) → Promise<{ fps, secondi }>`; prima di ogni configurazione dopo la prima la avvia solo se `trascorso + secondi della misura precedente ≤ limiteS`; dopo ogni misura riuscita chiama `suMisura({ misure, scelta })` con la scelta provvisoria; una `misura` che lancia ferma la salita (se è la prima: `esito 'fallita'` con `errore` = messaggio); il controllo con 1 scheda per processo solo se `scelta.processi > 1`, vince se `fps > 1,03 ×` quello della scelta;
  - `eseguiProvaPc({ cartella = cartellaStrumenti(), suRiga = console.log, limiteS }): Promise<object>` — configurazione scritta;
  - `provaDaFare(conf, impronta, { forza = false } = {}): boolean`;
  - `provaSaltata({ argv, env }): string | null` (motivo, oppure `null`).
- Scena: composizione `ProvaPc`, 1920 × 1080, 30 fps, `durationInFrames` da `props.fotogrammi` con `calculateMetadata`.

- [ ] **Passo 1: test che falliscono** in `test/prova-pc.test.mjs` (misure finte: una tabella `chiave 'PxS' → fps`, ogni misura 10 s su un orologio finto):
  - `regolaScelta` — `[1×4 2,0; 2×4 3,0; 3×6 3,6; 4×8 3,8]` → `{ 3, 6 }`; `[1×4 2,0; 2×4 1,9]` → `{ 1, 4 }`.
  - `provaPc: salita e stop sotto il 10%` — tabella `1×4 2,0; 2×4 3,0; 3×6 3,6; 4×8 3,8; 6×12 4,5; 3×3 3,65`, `coreLogici 16`, `ramGB 32` → misurate in ordine `1×4, 2×4, 3×6, 4×8, 3×3` (6×12 mai), scelta `{ 3, 6 }`, `esito 'riuscita'`, `completa true`.
  - `provaPc: 1 scheda per processo più veloce` — come sopra con `3×3 3,8` → scelta `{ 3, 3 }`.
  - `provaPc: limite dei core e della RAM` — `coreLogici 4` → nessuna configurazione oltre 2 processi; `ramGB 4` → idem.
  - `provaPc: tempo massimo` — `limiteS 30`, misure da 10 s → al massimo 3 misure, nessuna avviata oltre i 30 s.
  - `provaPc: errore a metà e all'inizio` — `misura` che lancia su 3×6 → scelta tra `1×4` e `2×4`, `esito 'riuscita'`; che lancia su 1×4 → `esito 'fallita'`, `errore` col messaggio, niente `scelta`.
  - `provaPc: salvataggio man mano` — `suMisura` chiamata dopo ogni misura riuscita, con `scelta` provvisoria (dopo la prima `{ 1, 4 }`).
  - `provaDaFare` — `null` → vero; valida `completa true` → falso; `completa false` → vero; `esito 'fallita'` stessa impronta → falso; impronta diversa → vero; `forza: true` → vero.
  - `provaSaltata` — `--senza-prova` → motivo; `env.CI = 'true'` → motivo; nessuno dei due → `null`.
  - `scena di prova` — `renderFotogrammi({ ingresso: render/prova-pc/radice.tsx, composizione: 'ProvaPc', props: { fotogrammi: 30 }, fotogrammi: [0, 29], scala: 0.25, … })` scrive 2 PNG.
  - `prova vera` (`skip` senza `OS_ENGINE_PESANTI`) — `eseguiProvaPc({ cartella: temporanea, limiteS: 30, suRiga: () => {} })` → `leggiConfigurazione(cartella)` valida, `esito 'riuscita'`, `completa true`, `misure[0]` 1 × 4 con `fps > 0`, durata < 60 s.
- [ ] **Passo 2:** `node --test test/prova-pc.test.mjs` — falliscono (modulo assente).
- [ ] **Passo 3: scena** `render/prova-pc/radice.tsx`: slide 1080p senza file esterni né font esterni né mosso (sfondo sfumato, titolo e due righe di testo che entrano con `interpolate`/`spring`, tre forme con `box-shadow` e una con `filter: blur`), contenuto che cambia a ogni fotogramma.
- [ ] **Passo 4: `render/prova-pc.mjs`.** `eseguiProvaPc`: riscaldamento 1 × 1 su 15 fotogrammi (scartato); poi `provaPc` con `misura` = `renderVideo` della scena in una cartella temporanea (`os.tmpdir()/os-engine/prova-pc-<pid>`, cancellata alla fine), `fotogrammi` = 90 per 1 × 4, poi `clamp(round(fps precedente × 6), 60, 900)`; `fps = fotogrammi / misure.fasi.fotogrammi`, `secondi` = durata intera del render. `suMisura` scrive `{ versioneProva, impronta, esito: 'riuscita', completa: false, scelta, misure, data }`; a fine prova la scrive con `completa: true`, o con `esito: 'fallita'` ed `errore`. `suRiga`: «prova del PC: circa 90 secondi» all'inizio, una riga per configurazione (`P × S: x,x fotogrammi/s (+n%)`), la scelta col motivo.
- [ ] **Passo 5: `scarica-strumenti.mjs`.** Dopo `verificaLicenzaFfmpeg()`: se `provaSaltata({ argv: process.argv.slice(2), env: process.env })` stampa il motivo; altrimenti, se `provaDaFare(leggiConfigurazione(), improntaPc(), { forza: argv.includes('--prova') })` esegue `eseguiProvaPc`, se no stampa «configurazione del PC già provata: P processi × S schede» (o «prova del PC fallita il …: riprova con --prova»). Un errore della prova si stampa e non cambia il codice d'uscita. Commento di testa aggiornato.
- [ ] **Passo 6:** `node --test test/prova-pc.test.mjs` e `npm test` verdi; `OS_ENGINE_PESANTI=1 node --test test/prova-pc.test.mjs` verde.
- [ ] **Passo 7: `LEGGIMI.md`:** sezione «Prova del PC» (cosa misura, regola di scelta, 90 s, `--prova`, `--senza-prova`, `CI`, salvataggio man mano, prova fallita), riga in «Installazione».
- [ ] **Passo 8: commit** `Prova del PC in os-engine-strumenti: processi e schede scelti e salvati`.

### Task 4: Banco con i predefiniti di ciascuna versione

**File:**
- Modifica: `banco/opzioni.mjs`, `banco/esegui.mjs`, `banco/banco.mjs`, `LEGGIMI.md`
- Test: `test/banco/opzioni.test.mjs`

**Interfacce:**
- Produce: `leggiOpzioni` restituisce `predefiniti: boolean`; `argomentiRender({ processi, schede, predefiniti }, supportatePrima, supportateDopo)` → `[]` con `predefiniti`; `eseguiRender` restituisce anche `parallelo` (dalla riga `fine`, `null` se assente).

- [ ] **Passo 1: test che falliscono:** `leggiOpzioni(['--contro', 'x', '--predefiniti']).predefiniti === true` (falso senza); `--predefiniti` con `--schede 2` o `--processi 2` → errore `/--predefiniti/`; `argomentiRender({ predefiniti: true, processi: null, schede: null }, s, s)` → `[]`.
- [ ] **Passo 2:** `node --test test/banco/opzioni.test.mjs` — falliscono.
- [ ] **Passo 3:** `--predefiniti` (senza valore) in `opzioni.mjs` e in `USO`; `eseguiRender` legge `parallelo`; `banco.mjs` lo salva nel giro del JSON dei risultati.
- [ ] **Passo 4:** `node --test test/banco/opzioni.test.mjs` e `npm test` verdi.
- [ ] **Passo 5: `LEGGIMI.md`** (sezione Banco: `--predefiniti`, quando usarlo).
- [ ] **Passo 6: commit** `Banco: --predefiniti per misurare i predefiniti di ciascuna versione`.

### Task 5: Verifica completa e misura sul Mac

Nessun codice nuovo salvo correzioni.

- [ ] **Passo 1:** `npm test` e `OS_ENGINE_PESANTI=1 npm run test:pesanti` verdi sul Mac (a parte il difetto noto «banco reale, un giro su paper contro HEAD», da rilanciare da solo).
- [ ] **Passo 2:** `npm run strumenti -- --prova` sul Mac (collegato alla corrente, altri programmi chiusi): durata ≤ 90 s, righe della prova e scelta nel worklog.
- [ ] **Passo 3: chiedere a Riccardo** il push del ramo e la CI a mano (`gh workflow run test.yml --ref processi-chrome -f pesanti=false`). Con il suo sì: CI verde su Mac e Windows; esito di `avviaChrome priorità bassa` su Windows; se fallisce, Task 1 Passo 8.
- [ ] **Passo 4: banco** sotto `caffeinate -dimsu`: `npm run banco -- --contro cache-pezzi --predefiniti --giri 3`, poi con `--corso` sul descrittore di elite (fotogrammi `[5400, 5999]`, `src/attivo` su elite-aziende in videocorsi). Atteso «più veloce» su icone e sul corso, nessun AVVISO di perdita di fedeltà.
- [ ] **Passo 5: render intero di elite-aziende** con la riga di comando del ramo (`node render/render.mjs <videocorsi>/src/index.ts Video <uscita> --public-dir <videocorsi>/corsi/elite-aziende/public`) sotto `caffeinate -dimsu`: tempo contro i 414,7 s del 01/12 (1 × 4), nessuno stop del Mac; SSIM contro il render del 01/12 come verifica di fedeltà; giudizio visivo a Riccardo.
- [ ] **Passo 6:** worklog con tutte le misure; consegna a Riccardo (nessun merge, nessun aggiornamento della dipendenza in videocorsi; segnalare la frase di `SKILL.md` su `os-engine-strumenti`).
