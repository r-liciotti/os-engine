# Scheda grafica nei render su Windows — piano di implementazione

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** su Windows ogni render usa da solo la grafica migliore che Chrome riesce a prendere (dedicata → integrata → processore), lo dice nel riepilogo e lo scrive in un registro della macchina da mandare all'assistenza.

**Architecture:** un modulo nuovo `render/grafica.mjs` decide i gradini e avvia i processi Chrome scendendo di gradino finché il nome WebGL letto non è una scheda; `render/registro.mjs` scrive il registro. `conRender` in `render/render.mjs` usa il primo al posto del ciclo di `avviaChrome`, mette la grafica nella chiave della cache e nel risultato, e scrive il registro nel `finally`. La prova del PC passa alla versione 2 e salva la grafica.

**Tech Stack:** Node.js (solo moduli di base, nessuna dipendenza nuova), protocollo DevTools di Chrome (già usato), `node:test`.

**Spec:** `piani/2026-12-02-scheda-grafica-design.md` (approvato da Riccardo il 2026-12-02). Misure: `piani/risultati-windows-gpu.md`, `piani/risultati-windows-gpu-render.md` (ramo `gpu-windows`, `c3a702f`).

## Global Constraints

- Gradini solo con `process.platform === 'win32'`; Mac e Linux avviano Chrome con gli stessi flag di oggi (`FLAG` di `render/chrome.mjs`), nessun flag in più.
- Flag del gradino `dedicata`: `--enable-gpu --use-angle=d3d11 --force_high_performance_gpu`. Flag del gradino `integrata`: `--enable-gpu --use-angle=d3d11 --force_low_power_gpu`. Gradino `processore`: nessun flag. Mai `--ignore-gpu-blocklist`.
- Un nome WebGL che contiene `SwiftShader` (senza distinguere maiuscole), oppure nessun nome, vuol dire processore.
- `OS_ENGINE_GRAFICA`: valori ammessi `auto` (predefinito, anche se vuota o assente) e `processore`; ogni altro valore è un errore che elenca i due ammessi. Opzione `grafica` di `renderVideo`/`renderFotogrammi` con gli stessi valori, ha la precedenza sulla variabile.
- Sotto `node --test` (`NODE_TEST_CONTEXT`) il predefinito è `processore`; un test chiede la scheda passando `grafica: 'auto'`.
- La grafica non fa mai fallire un render che col processore riuscirebbe: un errore a un gradino fa scendere al successivo; solo un errore al gradino `processore` (o all'unico gradino fuori da Windows) ferma il render, come oggi.
- Registro: `<cartellaStrumenti()>/registro-render.jsonl`, una riga JSON per render; al massimo 200 righe, taglio solo oltre 400; niente percorsi, nomi di corsi o di composizioni; un errore di scrittura non fa mai fallire nulla.
- `VERSIONE_PROVA` = 2.
- Commenti, messaggi e nomi in italiano, come il resto del motore. Commit in italiano che finiscono con `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Lavoro sul ramo `scheda-grafica`; niente push, merge o tag senza il sì di Riccardo.
- Versione del pacchetto alla fine: `0.3.0` (la chiave della cache cambia per tutti).

## Review Focus

1. Chrome che non parte o si chiude subito al gradino `dedicata` (driver difettoso): il render deve finire col processore, e il registro dire perché è sceso.
2. `OS_ENGINE_GRAFICA` scritta male (`Processore`, `gpu`, ` processore `): errore chiaro con i valori ammessi, non un'ipotesi silenziosa.
3. Cartella degli strumenti in sola lettura, o registro con righe rovinate o vuote: il render non se ne accorge; il taglio salta le righe rovinate senza fermarsi.
4. Messaggi d'errore con percorsi Windows e Mac con spazi e accenti (`C:\Users\Mario Rossì\Video corsi\…`, `/Users/mario/Video corsi à/…`): nel registro non resta nessun pezzo del percorso tranne il nome del file.
5. Cache di pezzi fatta con la 0.2.0: con la 0.3.0 i pezzi si rifanno tutti una volta, mai mescolati; e una cache fatta con la scheda non viene riusata col processore (e viceversa).

---

### Task 1: Prompt della prova Windows del 03/12 (opzione per l'integrata)

**Files:**
- Create: `piani/prompt-prova-windows-integrata.md`

**Interfaces:**
- Produces: il file che Riccardo lancia sul PC Windows; l'esito decide il Task 8.

- [ ] **Step 1: Scrivere il prompt**, nello stile di `piani/prompt-prova-windows-gpu-render.md` (sul ramo `gpu-windows`: leggerlo con `git show origin/gpu-windows:piani/prompt-prova-windows-gpu-render.md`). Deve far misurare, sul PC con RTX e Intel, con lo script delle prove precedenti (`flag-gpu.mjs`, che legge `UNMASKED_RENDERER_WEBGL`), il nome WebGL con questi gruppi di flag, 3 giri ciascuno, senza toccare la preferenza grafica di Windows:
  - `--enable-gpu --use-angle=d3d11 --force_high_performance_gpu` (atteso: NVIDIA)
  - `--enable-gpu --use-angle=d3d11 --force_low_power_gpu` (la domanda: Intel?)
  - `--enable-gpu --use-angle=d3d11` (riferimento)
  e scrivere i risultati in `piani/risultati-windows-integrata.md`, con commit e push sul ramo `gpu-windows`. Nessuna modifica al codice del motore.

- [ ] **Step 2: Commit**

```bash
git add piani/prompt-prova-windows-integrata.md
git commit -m "Prova Windows: prompt per l'opzione della grafica integrata"
```

### Task 2: Gradini e nome della grafica (`render/grafica.mjs`, parte pura)

**Files:**
- Create: `render/grafica.mjs`
- Test: `test/grafica.test.mjs`

**Interfaces:**
- Produces:
  - `modoGrafica(valore = process.env.OS_ENGINE_GRAFICA, { sottoTest = Boolean(process.env.NODE_TEST_CONTEXT) } = {}) → 'auto' | 'processore'`
  - `gradini({ modo, piattaforma = process.platform }) → Array<{ nome: 'dedicata' | 'integrata' | 'processore' | 'predefinita', flag: string[] }>`
  - `eProcessore(nome: string | null) → boolean`
  - `ESPRESSIONE_NOME: string` — espressione JS da valutare in una pagina, restituisce il nome WebGL o `null`

- [ ] **Step 1: Test che falliscono** in `test/grafica.test.mjs`:

```js
test('modoGrafica: auto predefinito, processore sotto test, errori chiari', () => {
  assert.equal(modoGrafica(undefined, { sottoTest: false }), 'auto');
  assert.equal(modoGrafica('', { sottoTest: false }), 'auto');
  assert.equal(modoGrafica(undefined, { sottoTest: true }), 'processore');
  assert.equal(modoGrafica('auto', { sottoTest: true }), 'auto');
  assert.equal(modoGrafica('processore', { sottoTest: false }), 'processore');
  for (const v of ['Processore', 'gpu', ' processore ']) {
    assert.throws(() => modoGrafica(v, { sottoTest: false }), /OS_ENGINE_GRAFICA.*"auto".*"processore"/);
  }
});

test('gradini: solo Windows ha la scala, fuori un gradino senza flag', () => {
  assert.deepEqual(gradini({ modo: 'auto', piattaforma: 'win32' }).map((g) => g.nome), ['dedicata', 'integrata', 'processore']);
  assert.deepEqual(gradini({ modo: 'auto', piattaforma: 'win32' })[0].flag, ['--enable-gpu', '--use-angle=d3d11', '--force_high_performance_gpu']);
  assert.deepEqual(gradini({ modo: 'auto', piattaforma: 'win32' })[1].flag, ['--enable-gpu', '--use-angle=d3d11', '--force_low_power_gpu']);
  assert.deepEqual(gradini({ modo: 'processore', piattaforma: 'win32' }), [{ nome: 'processore', flag: [] }]);
  for (const piattaforma of ['darwin', 'linux']) {
    assert.deepEqual(gradini({ modo: 'auto', piattaforma }), [{ nome: 'predefinita', flag: [] }]);
  }
  assert.ok(!gradini({ modo: 'auto', piattaforma: 'win32' }).some((g) => g.flag.includes('--ignore-gpu-blocklist')));
});

test('eProcessore: SwiftShader o nessun nome', () => {
  assert.equal(eProcessore('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)'), true);
  assert.equal(eProcessore('swiftshader'), true);
  assert.equal(eProcessore(null), true);
  assert.equal(eProcessore('ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU (0x000025A0) Direct3D11 vs_5_0 ps_5_0, D3D11)'), false);
  assert.equal(eProcessore('ANGLE (Intel, Intel(R) UHD Graphics (0x00009A60) Direct3D11 vs_5_0 ps_5_0, D3D11)'), false);
});
```

- [ ] **Step 2:** `node --test test/grafica.test.mjs` → FAIL (modulo mancante).
- [ ] **Step 3: Implementare** le quattro esportazioni. `ESPRESSIONE_NOME` crea un canvas, prende `webgl` (o `null`), l'estensione `WEBGL_debug_renderer_info` e restituisce `getParameter(UNMASKED_RENDERER_WEBGL)`, oppure `null` se manca qualcosa; non lancia mai.
- [ ] **Step 4:** `node --test test/grafica.test.mjs` → PASS.
- [ ] **Step 5: Commit** `Grafica: gradini, modo e riconoscimento del processore`.

### Task 3: Avvio di Chrome con i gradini (`render/grafica.mjs`, parte con Chrome)

**Files:**
- Modify: `render/grafica.mjs`
- Modify: `render/chrome.mjs` (esportare un aiuto per valutare un'espressione in una scheda temporanea, se serve; `elencoProcessi` resta com'è)
- Test: `test/grafica.test.mjs`

**Interfaces:**
- Consumes: `avviaChrome({ flagAggiuntivi, priorita })` → `{ porta, profilo, chiudi }` (`render/chrome.mjs`); dal Task 2 `gradini`, `eProcessore`, `ESPRESSIONE_NOME`.
- Produces:
  - `leggiNome(c) → Promise<string | null>`: apre una scheda con `PUT /json/new?about:blank`, valuta `ESPRESSIONE_NOME` via DevTools, chiude la scheda (`/json/close/<id>`).
  - `schedeViste(c) → Promise<Array<{ produttore: string, modello: string, driver: string }>>`: da `SystemInfo.getInfo` (campo `gpu.devices`: `vendorString`/`vendorId`, `deviceString`/`deviceId`, `driverVersion`); `[]` se non disponibile, mai un errore.
  - `avviaConGrafica({ processi, priorita, gradini, avvia = avviaChrome, leggi = leggiNome }) → Promise<{ chrome: Chrome[], grafica: Grafica }>` dove
    `Grafica = { gradino, nome, tipo: 'scheda' | 'processore' | 'misto', nomi: (string|null)[], tentativi: Array<{ gradino, esito: 'usato' | 'processore' | 'errore', nome?, errore? }> }`.

Regole (dal progetto §5.1 e §5.8):
- per ogni gradino in ordine: avvia `processi` Chrome con i flag del gradino e legge il nome di ognuno;
- un avvio o una lettura fallita a un gradino che non è l'ultimo → si chiudono quelli aperti, tentativo `errore`, gradino dopo;
- il primo nome è processore e il gradino non è l'ultimo → si chiudono tutti, tentativo `processore`, gradino dopo;
- altrimenti si tiene: `tipo` `scheda` se tutti i nomi sono schede, `processore` se il primo è processore (ultimo gradino), `misto` se il primo è una scheda e un altro no;
- all'ultimo gradino un errore d'avvio si propaga (come oggi); un errore di lettura del nome no: nome `null`.

- [ ] **Step 1: Test che falliscono**, con `avvia` e `leggi` finti (un Chrome finto è `{ id, chiudi }` che conta le chiusure):
  - `scheda al primo gradino`: nomi NVIDIA → `gradino 'dedicata'`, `tipo 'scheda'`, un tentativo `usato`, nessuna chiusura.
  - `SwiftShader alla dedicata scende`: primo gradino SwiftShader, secondo Intel → `gradino 'integrata'`, tentativi `['processore', 'usato']`, i Chrome del primo gradino chiusi tutti.
  - `errore d'avvio scende e non ferma`: `avvia` lancia ai primi due gradini → `gradino 'processore'`, tentativi `['errore', 'errore', 'usato']` con il messaggio in `errore`, e i Chrome partiti prima dell'errore chiusi.
  - `errore all'ultimo gradino si propaga`: con `gradini({ modo: 'processore', piattaforma: 'win32' })` e `avvia` che lancia → rejects con lo stesso errore.
  - `misto`: processi 3, nomi `[NVIDIA, SwiftShader, NVIDIA]` → `tipo 'misto'`, `nomi` con i tre valori, nessuna chiusura.
  - `lettura fallita all'ultimo gradino`: `leggi` lancia → `nome null`, `tipo 'processore'`, render non fermato.
  - **Vero Chrome** (senza finti, sulla piattaforma della macchina): `avviaConGrafica({ processi: 1, priorita: 'normale', gradini: gradini({ modo: 'processore' }) })` → un Chrome, `grafica.nome` stringa non vuota, poi `chiudi()`; `schedeViste` restituisce un array.
- [ ] **Step 2:** `node --test test/grafica.test.mjs` → FAIL.
- [ ] **Step 3: Implementare** `leggiNome`, `schedeViste`, `avviaConGrafica`. Le connessioni DevTools come `elencoProcessi` in `render/chrome.mjs` (WebSocket di Node, limite di 10 s).
- [ ] **Step 4:** `node --test test/grafica.test.mjs` → PASS.
- [ ] **Step 5: Commit** `Grafica: avvio di Chrome scendendo di gradino`.

### Task 4: Registro della macchina (`render/registro.mjs`)

**Files:**
- Create: `render/registro.mjs`
- Test: `test/registro.test.mjs`

**Interfaces:**
- Produces:
  - `FILE_REGISTRO = 'registro-render.jsonl'`
  - `ripulisciMessaggio(testo: string, { casa = os.homedir(), lavoro = null } = {}) → string`
  - `scriviRegistro(riga: object, { cartella = cartellaStrumenti(), massimo = 200, taglio = 400 } = {}) → void` — aggiunge `JSON.stringify(riga) + '\n'` con una sola `appendFileSync`; se il file supera `taglio` righe lo riscrive con le ultime `massimo` (file temporaneo e `rinominaSync` di `render/strumenti.mjs`, come `scriviConfigurazione`); non lancia mai.

- [ ] **Step 1: Test che falliscono**:
  - `ripulisciMessaggio`: `casa` → `~`; `lavoro` → `<cartella>`; ogni altro percorso assoluto ridotto al nome del file. Casi (asserire che nell'uscita non c'è `Mario`, `Rossì`, `Video corsi`, `mario` e che il nome del file resta):
    - `'Chrome non si è avviato: C:\\Users\\Mario Rossì\\AppData\\Local\\os-engine\\chrome\\chrome-headless-shell.exe'` con `casa: 'C:\\Users\\Mario Rossì'` → contiene `~` e `chrome-headless-shell.exe`
    - `'FFmpeg: /Users/mario/Video corsi à/out/corso.parziale.mp4: Permission denied'` con `casa: '/Users/mario'` → contiene `corso.parziale.mp4` e `Permission denied`
    - `'pagina D:\\Lavori\\Cliente Uno\\scene\\S01.tsx'` senza `casa` corrispondente → contiene `S01.tsx`, non `Cliente Uno`
  - `scriviRegistro`: cartella temporanea; 3 scritture → 3 righe JSON valide nell'ordine; con `massimo: 5, taglio: 8`, 9 scritture → il file ha 5 righe, le ultime; una riga rovinata scritta a mano nel file non ferma il taglio (viene tolta o tenuta, ma nessuna eccezione); cartella inesistente su un percorso non creabile (un file al posto della cartella) → nessuna eccezione.
- [ ] **Step 2:** `node --test test/registro.test.mjs` → FAIL.
- [ ] **Step 3: Implementare.** Il riconoscimento dei percorsi copre lettere di unità Windows (`X:\…`), percorsi UNC (`\\server\…`) e percorsi Unix (`/…`), con spazi e lettere accentate dentro i nomi di cartella; il nome del file è l'ultimo pezzo che contiene un punto.
- [ ] **Step 4:** `node --test test/registro.test.mjs` → PASS.
- [ ] **Step 5: Commit** `Registro della macchina: righe JSON senza percorsi, tenuto corto`.

### Task 5: Render con la grafica: avvio, cache, risultato, riepilogo, registro

**Files:**
- Modify: `render/render.mjs` (`parametriComuni`, `conRender`, `contestoCache`, `renderVideo`, `renderFotogrammi`, riepilogo della riga di comando)
- Test: `test/render.test.mjs`, `test/pezzi.test.mjs`

**Interfaces:**
- Consumes: `modoGrafica`, `gradini`, `avviaConGrafica`, `leggiNome`, `schedeViste` (Task 2-3); `scriviRegistro`, `ripulisciMessaggio` (Task 4); `improntaPc` (`render/parallelo.mjs`).
- Produces:
  - opzione `grafica?: 'auto' | 'processore'` di `renderVideo` e `renderFotogrammi` (convalidata con `modoGrafica`).
  - opzione interna `registro?: false` (la prova del PC la usa per non scrivere una riga per misura).
  - risultato di `renderVideo` e `renderFotogrammi` con `grafica: { gradino, nome, tipo, cambiata: boolean }`.
  - `contestoCache({ …, grafica })` con il campo `grafica`: `nome` se `tipo === 'scheda'`, altrimenti `'processore'`.

- [ ] **Step 1: Test che falliscono**:
  - `contestoCache` con `grafica: 'processore'` e con `grafica: 'NVIDIA …'` → oggetti diversi (in `test/pezzi.test.mjs`, accanto ai test della chiave).
  - Render vero breve (una scena di `test/scene`, pochi fotogrammi) sotto `node --test` → `r.grafica.gradino` è `'processore'` su Windows e `'predefinita'` altrove, `r.grafica.cambiata === false`, `typeof r.grafica.nome === 'string'`.
  - Render vero con `grafica: 'nessuna'` → rejects con il messaggio di `modoGrafica`.
  - Render vero con `OS_ENGINE_STRUMENTI` su una cartella temporanea e `registro` non disattivato **fuori** da `NODE_TEST_CONTEXT` (processo figlio senza la variabile, come fa già `test/prova-pc.test.mjs`) → una riga in `registro-render.jsonl` con: `tipo 'video'`, `esito 'riuscito'`, `motore`, campi di `improntaPc()`, `schedeViste` (array), `tentativi`, `grafica`, `parallelo`, `fotogrammi`, `secondi`, `fasi`; e la riga, come testo, non contiene il percorso della cartella temporanea né il nome della composizione.
  - Render vero che fallisce (composizione inesistente) nello stesso modo → riga con `esito 'fallito'` ed `errore` ripulito.
  - Sotto `node --test` senza `OS_ENGINE_STRUMENTI` dedicato nessuna riga viene scritta nel registro vero (regola: si scrive solo fuori da `NODE_TEST_CONTEXT`, o se il chiamante passa una cartella del registro — scelta di chi costruisce, purché i test non sporchino il registro dell'utente).
- [ ] **Step 2:** `node --test test/render.test.mjs test/pezzi.test.mjs` → i nuovi FAIL.
- [ ] **Step 3: Implementare.**
  - `parametriComuni` calcola `modo = modoGrafica(opzione ?? process.env.OS_ENGINE_GRAFICA)` e la lista `gradini({ modo })`.
  - In `conRender`, al posto del ciclo `for (let i = 0; i < p.processi; i++) chrome.push(avviaChrome(...))`: `avviaConGrafica({ processi: p.processi, priorita: p.priorita, gradini })`; la fase si chiama ancora `avvio Chrome`. Il contesto passato a `lavoro` riceve `grafica`.
  - Dopo `lavoro`, prima di chiudere Chrome: `leggiNome(chrome[0])` (errore → nome invariato); `cambiata` se diverso dal nome iniziale.
  - `renderVideo` passa `grafica` a `contestoCache`.
  - Il `finally` di `conRender` scrive la riga del registro (`tipo` `'video'` o `'fotogrammi'`), riuscita o fallita, con `schedeViste` letto una volta all'avvio dal primo Chrome; un errore qui non cambia l'esito del render.
  - Riepilogo della riga di comando: una riga `  grafica: <nome> (<scheda | processore | misto>, gradino <gradino>)`, più `  la grafica è cambiata durante il render: <nome finale>` se `cambiata`. Con `--avanzamento json` il campo arriva già dall'evento `fine` (che espande il risultato).
- [ ] **Step 4:** `npm test` → PASS (tutto, non solo i nuovi).
- [ ] **Step 5: Commit** `Render: grafica scelta a gradini, nella chiave della cache, nel riepilogo e nel registro`.

### Task 6: Prova del PC con la grafica

**Files:**
- Modify: `render/parallelo.mjs` (`VERSIONE_PROVA`), `render/prova-pc.mjs` (`eseguiProvaPc`), `render/render.mjs` (avviso di grafica diversa), `render/scarica-strumenti.mjs` (percorso del registro)
- Test: `test/parallelo.test.mjs`, `test/prova-pc.test.mjs`

**Interfaces:**
- Consumes: risultato di `renderVideo` con `grafica` (Task 5), `scriviRegistro` (Task 4).
- Produces: `configurazione-pc.json` con `grafica: { gradino, nome, tipo }`; `scegliParallelo` restituisce anche `graficaProva` (la `grafica` salvata, o `null`).

- [ ] **Step 1: Test che falliscono**:
  - `VERSIONE_PROVA === 2`; una configurazione salvata con `versioneProva: 1` non è valida (`configurazioneValida` → false).
  - `eseguiProvaPc` con `render` finto che restituisce `grafica: { gradino: 'dedicata', nome: 'NVIDIA X', tipo: 'scheda', cambiata: false }` → la configurazione salvata ha `grafica` con quei tre campi; il `render` finto riceve `registro: false` in ogni chiamata; nel registro (cartella temporanea) una sola riga con `tipo 'prova'`, `esito`, `scelta`, `grafica`.
  - `scegliParallelo` con una configurazione valida che ha `grafica` → la restituisce in `graficaProva`.
- [ ] **Step 2:** `node --test test/parallelo.test.mjs test/prova-pc.test.mjs` → i nuovi FAIL.
- [ ] **Step 3: Implementare.** Nel riepilogo della riga di comando di `os-engine-render`, se `parallelo.origine === 'prova'` e `graficaProva.nome !== grafica.nome`: riga `  la prova del PC è stata fatta con un'altra grafica (<nome della prova>): rifalla con npx os-engine-strumenti --prova`. `os-engine-strumenti` stampa `[strumenti] registro dei render: <percorso>` dopo la riga della cartella.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5: Commit** `Prova del PC: versione 2, misurata e salvata con la grafica`.

### Task 7: Test di fedeltà con la scheda, documentazione, versione

**Files:**
- Modify: `test/ssim.mjs` (soglie della scheda), `test/render.test.mjs` (test nuovo), `LEGGIMI.md`, `package.json`, `package-lock.json`
- Create: `piani/prompt-prova-windows-scheda-soglie.md`

**Interfaces:**
- Consumes: opzione `grafica: 'auto'` (Task 5); `fedelta(t, scena, fotogrammi, caso)` di `test/render.test.mjs`.
- Produces: `sogliaScheda(caso) → number` in `test/ssim.mjs`, con tabella `SOGLIE_SCHEDA = { 'win32-x64': { shotcraft: NON_MISURATA, mosso: NON_MISURATA } }`.

- [ ] **Step 1: Test** `fedeltà con la scheda grafica` in `test/render.test.mjs`, `{ skip }` se non pesanti o non Windows. Fa un render di prova con `grafica: 'auto'`; se `grafica.tipo !== 'scheda'` salta dicendo `nessuna scheda grafica su questo PC (<nome>)` (la CI di GitHub). Poi confronta paper, icone (con le stesse esclusioni) e drone come `fedelta`, ma con `grafica: 'auto'` e `sogliaScheda`. Con una soglia `NON_MISURATA` il test salta dicendo `soglie della scheda non ancora misurate: piani/prompt-prova-windows-scheda-soglie.md` (non fallisce).
- [ ] **Step 2:** Sul Mac `OS_ENGINE_PESANTI=1 node --test --test-name-pattern 'scheda grafica' test/render.test.mjs` → skip con il motivo «non Windows».
- [ ] **Step 3: Prompt** `piani/prompt-prova-windows-scheda-soglie.md`: sul PC Windows di Riccardo, dal ramo `scheda-grafica`, eseguire il test nuovo con NVIDIA e poi con la sola Intel (preferenza grafica di Windows `GpuPreference=1;` per `chrome-headless-shell.exe`, rimessa com'era alla fine), registrare i minimi SSIM e scriverli in `piani/risultati-windows-scheda-soglie.md`; regola delle soglie: minimo dei due meno 0,005 (lo stesso margine di `shotcraft` nei commenti di `SOGLIE`). Poi un render completo di elite senza variabili e uno con `OS_ENGINE_GRAFICA=processore`, riportando la riga `grafica` del riepilogo, i secondi e l'ultima riga di `registro-render.jsonl` (progetto §5.7). Commit e push sul ramo `scheda-grafica`.
- [ ] **Step 4: Documentazione** in `LEGGIMI.md`: una sezione breve «Scheda grafica» (cosa fa su Windows, l'ordine dei gradini, `OS_ENGINE_GRAFICA=processore`, dove sta il registro e che si può mandare all'assistenza senza dati personali, prova del PC da rifare dopo l'aggiornamento). Versione `0.3.0` in `package.json` e `package-lock.json` (`npm version 0.3.0 --no-git-tag-version`).
- [ ] **Step 5:** `npm test` → PASS.
- [ ] **Step 6: Commit** `Versione 0.3.0: test di fedeltà con la scheda, documentazione e prompt delle soglie`.

### Task 8 (dopo le prove su Windows di Riccardo): esito dell'integrata e soglie

Si esegue solo quando sul ramo `gpu-windows` c'è `piani/risultati-windows-integrata.md` (Task 1) e sul ramo `scheda-grafica` c'è `piani/risultati-windows-scheda-soglie.md` (Task 7).

**Files:**
- Modify: `render/grafica.mjs`, `test/grafica.test.mjs`, `test/ssim.mjs`, `piani/2026-12-02-scheda-grafica-design.md` (§3, una riga con l'esito)

- [ ] **Step 1:** Se con `--force_low_power_gpu` il nome **non** è Intel in tutti i giri: togliere il gradino `integrata` da `gradini` e dal test (la lista Windows diventa `['dedicata', 'processore']`). Se è Intel: nessuna modifica al codice.
- [ ] **Step 2:** Scrivere in `SOGLIE_SCHEDA['win32-x64']` i valori misurati, con un commento che cita il file dei risultati, come le righe di `SOGLIE`.
- [ ] **Step 3:** `npm test` → PASS.
- [ ] **Step 4: Commit** `Scheda grafica: esito dell'integrata e soglie misurate su Windows`.
