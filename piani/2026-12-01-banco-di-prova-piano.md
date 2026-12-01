# Banco di prova per la velocità del render — piano di implementazione

> **Per gli agenti che eseguono:** SOTTO-SKILL RICHIESTA: superpowers:subagent-driven-development (consigliata) oppure superpowers:executing-plans, un task alla volta. I passi usano le caselle (`- [ ]`) per il tracciamento.

**Obiettivo:** un comando `npm run banco -- --contro <ref>` che confronta la velocità del render della cartella di lavoro con una versione di riferimento, alternando le due nella stessa sessione, e dà un verdetto per scena insieme a peso e fedeltà.

**Architettura:** moduli piccoli in `banco/`: statistica pura, lettura delle opzioni, preparazione della versione di riferimento (copia di lavoro git), esecuzione di un render come processo figlio, misura della qualità, e il comando che li orchestra. Ogni render passa dalla riga di comando del motore della versione che si misura (`<motore>/render/render.mjs … --avanzamento json`); le scene sono sempre quelle della cartella attuale.

**Tecnologie:** Node (ESM `.mjs`, `node:test`), git (`worktree`), FFmpeg e Chrome del motore, `test/ssim.mjs` per l'SSIM.

**Progetto:** `piani/2026-12-01-banco-di-prova-design.md` (approvato il 2026-12-01). Chi esegue legge sia il progetto sia questo piano.

## Vincoli globali

- Node `>=23.6` (`engines` di `package.json`); nessuna dipendenza nuova.
- Testi, nomi, messaggi e commenti in italiano, come nel resto del repository.
- Il codice del banco sta in `banco/` e **non** entra nel pacchetto npm: `files` di `package.json` non cambia.
- `banco/risultati/` è ignorata da git.
- Funziona su Mac e Windows, anche con percorsi con spazi e accenti; nessuna shell (`spawn`/`execFile` con array di argomenti; l'unica eccezione è `taskkill` su Windows, chiamato con `execFile`).
- Il banco non modifica il comportamento del motore e non ne cambia il codice.
- Verdetto: «più veloce» se tutti i rapporti `dopo/prima` < 1 **e** mediana ≤ 0,97; «più lento» se tutti > 1 **e** mediana ≥ 1,03; altrimenti «non distinguibile».
- Avviso di fedeltà: il «dopo» perde più di 0,0005 di SSIM medio rispetto al «prima»; per il drone, anche se scende sotto `soglia('mosso')`.
- Predefiniti: `--giri 3`; scene `paper`, `icone` (video completo), `drone` (fotogrammi 0-9 in PNG). Durata obiettivo 7-8 minuti, mai oltre 10 con le scene predefinite.
- Le copie di lavoro git stanno in `<os.tmpdir()>/os-engine-banco/<commit di 12 caratteri>/` e si riusano.

## Punti da sorvegliare in revisione

Casi che il progetto implica ma che nessun test di base esercita; ognuno ha il suo test nel task indicato.

1. **Percorsi con spazi e accenti** (il PC Windows usa `Video corsi à`): ingresso, cartella di uscita e copia di lavoro devono funzionare. Test nel Task 4.
2. **Riferimento inesistente** (`--contro v9.9.9`): errore chiaro **prima** di qualsiasi render o `npm ci`. Test nel Task 3.
3. **Una versione fallisce su una scena** (per esempio una scena che usa un'API assente nel riferimento): quella scena va in errore con il messaggio del render, le altre continuano, niente verdetto per lei. Test nel Task 6.
4. **Ctrl+C a metà**: nessun Chrome rimasto, JSON con i giri completati e `interrotto: true`, nessun verdetto stampato. Test nel Task 4 (uccisione dell'albero) e nel Task 6 (stato «interrotto»).
5. **Cartella di lavoro con modifiche non committate e `--contro HEAD`**: il «dopo» include le modifiche, e l'intestazione dice quanti file sono modificati. Con cartella pulita, `--contro HEAD` è una prova A/A che deve dare «non distinguibile». Test nel Task 6; prova A/A reale nel Task 7.

---

### Task 1: Statistica e verdetto

**File:**
- Crea: `banco/statistica.mjs`
- Test: `test/banco/statistica.test.mjs`

**Interfacce:**
- Produce: `mediana(numeri: number[]) → number`; `rapporti(prima: number[], dopo: number[]) → number[]` (stessa lunghezza, `dopo[i]/prima[i]`; errore se lunghezze diverse o vuote); `verdetto(rapporti: number[]) → 'più veloce' | 'più lento' | 'non distinguibile'`; `ordineGiri(giri: number) → Array<['prima','dopo'] | ['dopo','prima']>` (giro 1: prima, dopo; giro 2: dopo, prima; e così via alternando). Costanti esportate `SOGLIA_VELOCE = 0.97`, `SOGLIA_LENTO = 1.03`.

- [ ] **Passo 1: test che falliscono**

```js
test('verdetto', () => {
  assert.equal(verdetto([0.83, 0.85, 0.88]), 'più veloce');
  assert.equal(verdetto([0.96, 1.01, 0.98]), 'non distinguibile'); // discordi
  assert.equal(verdetto([0.98, 0.98, 0.99]), 'non distinguibile'); // concordi ma sotto il 3%
  assert.equal(verdetto([0.97, 0.96, 0.97]), 'più veloce');        // mediana esattamente 0,97
  assert.equal(verdetto([1.05, 1.04, 1.10]), 'più lento');
  assert.equal(verdetto([1.03, 1.03, 1.02]), 'più lento');         // mediana esattamente 1,03
  assert.equal(verdetto([0.9]), 'più veloce');                     // un giro solo: vale la stessa regola
});
test('mediana e rapporti', () => {
  assert.equal(mediana([3, 1, 2]), 2);
  assert.equal(mediana([4, 1, 2, 3]), 2.5);
  assert.deepEqual(rapporti([10, 20], [5, 30]), [0.5, 1.5]);
  assert.throws(() => rapporti([1], [1, 2]), /stessa lunghezza/);
  assert.throws(() => rapporti([], []), /nessun giro/);
});
test('ordineGiri alterna chi parte', () => {
  assert.deepEqual(ordineGiri(3), [['prima', 'dopo'], ['dopo', 'prima'], ['prima', 'dopo']]);
});
```

- [ ] **Passo 2:** `node --test test/banco/statistica.test.mjs` → FAIL (modulo assente).
- [ ] **Passo 3:** implementare le funzioni in `banco/statistica.mjs`.
- [ ] **Passo 4:** stesso comando → PASS.
- [ ] **Passo 5:** commit «Banco: statistica e verdetto».

---

### Task 2: Opzioni del banco e opzioni del render

**File:**
- Crea: `banco/opzioni.mjs`
- Test: `test/banco/opzioni.test.mjs`

**Interfacce:**
- Produce:
  - `leggiOpzioni(argv: string[]) → { contro: string|null, giri: number, processi: number|null, schede: number|null, solo: string[]|null, corso: string|null, pulisci: boolean, aiuto: boolean }`. `--contro` è obbligatorio tranne con `--pulisci` o `--aiuto`/`-h`. `--giri` intero ≥ 1 (predefinito 3); `--processi`/`--schede` interi ≥ 1; `--solo` lista separata da virgole, valori ammessi `paper`, `icone`, `drone`. Errori con messaggio `--<nome> …`. Accetta anche la forma `--nome=valore`.
  - `opzioniSupportate(testoAiuto: string) → Set<string>`: le opzioni `--xxx` presenti nel testo d'uso del render (`node render/render.mjs --help`).
  - `argomentiRender({ processi, schede }, supportatePrima: Set, supportateDopo: Set) → string[]`: `['--schede', String(schede), '--processi', String(processi)]`, con i valori dati o, se mancano, i predefiniti attuali del motore (schede 4, processi 1, presi da `PREDEFINITI_RENDER` di questo modulo). Errore se un'opzione da passare manca in una delle due versioni.

- [ ] **Passo 1: test che falliscono**

```js
test('leggiOpzioni', () => {
  assert.deepEqual(leggiOpzioni(['--contro', 'v0.1.3']).giri, 3);
  assert.deepEqual(leggiOpzioni(['--contro=v0.1.3', '--solo', 'paper,drone']).solo, ['paper', 'drone']);
  assert.throws(() => leggiOpzioni([]), /--contro/);
  assert.equal(leggiOpzioni(['--pulisci']).pulisci, true);
  assert.throws(() => leggiOpzioni(['--contro', 'x', '--giri', '0']), /--giri/);
  assert.throws(() => leggiOpzioni(['--contro', 'x', '--solo', 'paper,boh']), /--solo.*boh/);
  assert.throws(() => leggiOpzioni(['--contro', 'x', '--sconosciuta']), /Opzione sconosciuta: --sconosciuta/);
});
test('opzioniSupportate e argomentiRender', () => {
  const vecchio = 'Uso: os-engine-render <ingresso> <composizione> <uscita> [--props json] [--frame a,b,c] [--schede N] [--processi N] [--avanzamento json]';
  const s = opzioniSupportate(vecchio);
  assert.ok(s.has('--schede') && s.has('--frame') && !s.has('--mbit'));
  assert.deepEqual(argomentiRender({ processi: null, schede: null }, s, s), ['--schede', '4', '--processi', '1']);
  assert.deepEqual(argomentiRender({ processi: 2, schede: 3 }, s, s), ['--schede', '3', '--processi', '2']);
  assert.throws(() => argomentiRender({ processi: 1, schede: 1 }, new Set(['--schede']), s), /--processi.*prima/);
});
```

- [ ] **Passo 2:** `node --test test/banco/opzioni.test.mjs` → FAIL.
- [ ] **Passo 3:** implementare in `banco/opzioni.mjs`.
- [ ] **Passo 4:** → PASS.
- [ ] **Passo 5:** commit «Banco: opzioni».

---

### Task 3: Versione di riferimento (copia di lavoro git)

**File:**
- Crea: `banco/riferimento.mjs`
- Test: `test/banco/riferimento.test.mjs`

**Interfacce:**
- Produce:
  - `risolviRiferimento(ref: string, radice: string) → { commit: string, breve: string }` con `git rev-parse --verify <ref>^{commit}`; errore `Riferimento git sconosciuto: <ref>` se fallisce. Non tocca il disco.
  - `preparaRiferimento(ref: string, radice: string, { log }) → Promise<{ cartella: string, commit: string, breve: string, env: Record<string,string> }>`: crea (o riusa) la copia in `<os.tmpdir()>/os-engine-banco/<breve>/` con `git worktree add --detach`; `npm ci` se manca `node_modules` (stampa con `log` cosa sta facendo, perché può richiedere un minuto). Strumenti: se `render/versioni-strumenti.json` della copia è identico byte per byte a quello attuale, `env = {}`; altrimenti `env = { OS_ENGINE_STRUMENTI: <cartella copia>/.strumenti }`, preparati una volta con `node render/scarica-strumenti.mjs` della copia e quell'env.
  - `pulisciRiferimenti(radice: string) → Promise<number>`: `git worktree remove --force` di ogni copia sotto `os-engine-banco/`, poi `git worktree prune`; restituisce quante ne ha tolte.
  - `statoCartella(radice: string) → { commit: string, modificati: number }` da `git status --porcelain` (conta le righe).

- [ ] **Passo 1: test che falliscono**

```js
test('riferimento inesistente: errore prima di toccare il disco', () => {
  assert.throws(() => risolviRiferimento('v9.9.9-inesistente', RADICE), /Riferimento git sconosciuto: v9\.9\.9-inesistente/);
  assert.ok(!fs.existsSync(path.join(os.tmpdir(), 'os-engine-banco', 'v9.9.9-inesistente')));
});
test('risolviRiferimento e statoCartella', () => {
  const r = risolviRiferimento('HEAD', RADICE);
  assert.match(r.commit, /^[0-9a-f]{40}$/);
  assert.equal(r.breve, r.commit.slice(0, 12));
  assert.ok(Number.isInteger(statoCartella(RADICE).modificati));
});
// lento (npm ci): solo con OS_ENGINE_PESANTI=1
test('prepara, riusa e pulisce una copia di HEAD', { skip: !process.env.OS_ENGINE_PESANTI && 'test pesante' }, async () => {
  const a = await preparaRiferimento('HEAD', RADICE, { log: () => {} });
  assert.ok(fs.existsSync(path.join(a.cartella, 'render', 'render.mjs')));
  assert.ok(fs.existsSync(path.join(a.cartella, 'node_modules')));
  assert.deepEqual(a.env, {});
  const b = await preparaRiferimento('HEAD', RADICE, { log: () => {} });
  assert.equal(b.cartella, a.cartella);
  assert.ok((await pulisciRiferimenti(RADICE)) >= 1);
  assert.ok(!fs.existsSync(a.cartella));
});
```

- [ ] **Passo 2:** `node --test test/banco/riferimento.test.mjs` → FAIL.
- [ ] **Passo 3:** implementare in `banco/riferimento.mjs` (`execFileSync('git', [...], { cwd: radice })`; su Windows `npm` si avvia come `npm.cmd`).
- [ ] **Passo 4:** `node --test test/banco/riferimento.test.mjs` → PASS; poi `OS_ENGINE_PESANTI=1 node --test test/banco/riferimento.test.mjs` → PASS.
- [ ] **Passo 5:** commit «Banco: versione di riferimento in una copia di lavoro git».

---

### Task 4: Un render come processo figlio

**File:**
- Crea: `banco/esegui.mjs`
- Test: `test/banco/esegui.test.mjs`

**Interfacce:**
- Consuma: niente dai task precedenti.
- Produce:
  - `testoAiuto(motore: string) → string`: stdout di `node <motore>/render/render.mjs --help`.
  - `eseguiRender({ motore, ingresso, composizione, uscita, frame, argomenti, publicDir, env }) → Promise<{ secondi: number, misure: object|null, errore: string|null }>`. `frame` è un array di interi o `null`; con `frame` l'`uscita` è una cartella, senza è un file `.mp4`. `argomenti` sono quelli di `argomentiRender`. Avvia `node <motore>/render/render.mjs <ingresso> <composizione> <uscita> [--frame …] --public-dir <publicDir> --avanzamento json …argomenti` con `env: { ...process.env, ...env }`. `secondi` è il tempo da prima dello `spawn` all'evento `close` (`performance.now()`). `misure` è il campo `misure` dell'ultima riga JSON `{"tipo":"fine"}` di stdout, se c'è. Con codice d'uscita ≠ 0, `errore` contiene le ultime righe di stderr. Non rifiuta mai: l'errore sta nel risultato.
  - `fermaRender() → Promise<void>`: ferma il render in corso, se c'è. Su Mac `child.kill('SIGTERM')` e attesa di `close` (massimo 15 s, poi `SIGKILL`); su Windows `execFile('taskkill', ['/T', '/F', '/PID', String(pid)])`. In entrambi i casi poi `pulisciOrfani()` di `render/chrome.mjs` della cartella attuale.

- [ ] **Passo 1: test che falliscono**

```js
const SCENE = path.resolve('test/scene/Render.tsx');
test('render PNG: tempo, nessuna misura, nessun errore, percorso con spazi e accenti', async () => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'banco à b-'));
  try {
    const pub = path.join(base, 'pub è'); fs.mkdirSync(pub);
    const r = await eseguiRender({ motore: RADICE, ingresso: SCENE, composizione: 'Accenti', uscita: path.join(base, 'uscita ò'),
      frame: [0, 1], argomenti: ['--schede', '1', '--processi', '1'], publicDir: pub, env: {} });
    assert.equal(r.errore, null);
    assert.ok(r.secondi > 0);
    assert.equal(r.misure, null);
    assert.ok(fs.existsSync(path.join(base, 'uscita ò', 'f00001.png')));
  } finally { fs.rmSync(base, { recursive: true, force: true }); }
});
test('render video: misure dalla riga fine', async () => { /* composizione 'SenzaAudio' in .mp4: r.misure.fasi è un oggetto con 'fotogrammi' */ });
test('scena che fallisce: errore nel risultato, nessuna eccezione', async () => { /* composizione 'Errore': r.errore non nullo */ });
test('fermaRender: nessun Chrome della prova rimasto', { skip: !process.env.OS_ENGINE_PESANTI && 'test pesante' }, async () => {
  /* avvia 'ScreenshotLento' senza await, attende 2 s, fermaRender(), poi: il risultato ha errore,
     e nessun processo chrome-headless-shell con la cartella profilo della prova (stesso controllo dei test di chrome) */
});
```

- [ ] **Passo 2:** `node --test test/banco/esegui.test.mjs` → FAIL.
- [ ] **Passo 3:** implementare in `banco/esegui.mjs`; un solo render in corso alla volta, tenuto in una variabile del modulo per `fermaRender`.
- [ ] **Passo 4:** → PASS (e con `OS_ENGINE_PESANTI=1` anche l'ultimo).
- [ ] **Passo 5:** commit «Banco: render come processo figlio, con arresto pulito su Mac e Windows».

---

### Task 5: Qualità e peso

**File:**
- Crea: `banco/qualita.mjs`
- Test: `test/banco/qualita.test.mjs`

**Interfacce:**
- Consuma: `confrontaCartelle`, `fotogrammiConfrontabili`, `soglia` da `test/ssim.mjs`; `ffmpeg` da `render/ffmpeg.mjs` (cartella attuale).
- Produce:
  - `fedeltaVideo(mp4: string, scena: string) → Promise<{ medio, minimo }>`: decodifica in PNG `f%05d.png` da 0 (come il test «qualità H.264»), tiene i fotogrammi `fotogrammiConfrontabili(scena, …)` e confronta con i riferimenti di `test/riferimenti/<scena>` copiati nella stessa selezione in una cartella temporanea.
  - `fedeltaPng(cartella: string, scena: string) → Promise<{ medio, minimo }>`: come sopra, senza decodifica.
  - `fedeltaTraCartelle(a: string, b: string) → Promise<{ medio, minimo }>`: per `--corso`, PNG del «dopo» contro PNG del «prima».
  - `avvisiQualita({ scena, prima, dopo }) → string[]`: `perdita di fedeltà: …` se `prima.medio - dopo.medio > 0.0005`; per `drone`, anche `sotto la soglia …` se `dopo.medio < soglia('mosso')`.
  - Le cartelle temporanee si cancellano sempre (`finally`).

- [ ] **Passo 1: test che falliscono**

```js
test('fedeltaPng: i riferimenti contro se stessi danno 1', async () => {
  const r = await fedeltaPng(path.join(RIFERIMENTI, 'drone'), 'drone');
  assert.ok(r.medio > 0.99999 && r.minimo > 0.99999);
});
test('fedeltaVideo su un MP4 fatto dai riferimenti di paper', async () => {
  /* codifica i PNG di test/riferimenti/paper con codificatoreH264(30) e FILTRO_BT709 come il test «qualità H.264»,
     poi fedeltaVideo(mp4, 'paper'): medio ≥ 0.998 */
});
test('avvisiQualita', () => {
  assert.deepEqual(avvisiQualita({ scena: 'paper', prima: { medio: 0.9990 }, dopo: { medio: 0.9986 } }), []);
  assert.match(avvisiQualita({ scena: 'paper', prima: { medio: 0.9990 }, dopo: { medio: 0.9984 } })[0], /perdita di fedeltà/);
  assert.ok(avvisiQualita({ scena: 'drone', prima: { medio: 0.99 }, dopo: { medio: 0.5 } }).some((a) => /sotto la soglia/.test(a)));
});
```

- [ ] **Passo 2:** `node --test test/banco/qualita.test.mjs` → FAIL.
- [ ] **Passo 3:** implementare in `banco/qualita.mjs`.
- [ ] **Passo 4:** → PASS.
- [ ] **Passo 5:** commit «Banco: fedeltà e avvisi».

---

### Task 6: Il comando `banco`

**File:**
- Crea: `banco/banco.mjs` (comando e orchestrazione), `banco/uscita.mjs` (tabella e JSON)
- Modifica: `package.json` (script `"banco": "node banco/banco.mjs"`), `.gitignore` (`banco/risultati/`)
- Test: `test/banco/banco.test.mjs`

**Interfacce:**
- Consuma: tutto quanto sopra.
- Produce:
  - `leggiDescrittore(file: string) → { nome, ingresso, publicDir, composizione, fotogrammi: [da, a] }`: percorsi risolti rispetto alla cartella del file; errore `--corso: …` se manca un campo, se `da > a` o se `ingresso` non esiste.
  - `SCENE_PREDEFINITE`: `[{ nome: 'paper', composizione: 'paper', video: true }, { nome: 'icone', composizione: 'icone', video: true }, { nome: 'drone f0-9', composizione: 'drone', frame: [0..9] }]`, tutte con `ingresso = test/scene/shotcraft/radice.tsx` della cartella attuale e una cartella `public` vuota temporanea.
  - `statoMacchina() → { sistema, cpu, core, memoriaLiberaGB, carico: number[]|'non disponibile', alimentazione: string }` (carico da `os.loadavg()` solo fuori da Windows; alimentazione da `pmset -g batt` sul Mac, altrimenti «non disponibile»).
  - `avvisiCodifica(motorePrima, motoreDopo) → Promise<string[]>`: in un processo figlio per versione, importa `render/ffmpeg.mjs` e chiama `codificatoreH264(30)`; se gli argomenti sono diversi, `codifica diversa: prima <…>, dopo <…>`; se in una versione la funzione non accetta `fps` o manca, `codifica non confrontabile con <versione>`.
  - `tabella(risultato) → string` e `salvaJson(risultato, radice) → string` (percorso `banco/risultati/AAAA-MM-GG-HHMM-<process.platform>-<process.arch>.json`).
- Flusso di `principale(argv)`: `leggiOpzioni` → con `--pulisci` solo `pulisciRiferimenti` e uscita → `risolviRiferimento` → `preparaRiferimento` → `opzioniSupportate` delle due versioni e `argomentiRender` → `avvisiCodifica` → riscaldamento (paper, una volta per versione, scartato; stampa la stima della durata = (secondi prima + secondi dopo del riscaldamento) × somma dei pesi delle scene × giri, con peso 1 per paper, 7 per icone e 2 per drone; con `--corso`, peso 3 per ogni 100 fotogrammi) → per ogni scena e ogni giro di `ordineGiri`, `eseguiRender` per le due versioni in quell'ordine → fedeltà sul primo giro di ciascuna versione → peso degli MP4 → `rapporti` e `verdetto` per scena (solo se tutte e due le versioni hanno tutti i giri senza errore) → `tabella`, `salvaJson`. `statoMacchina()` si registra all'inizio e alla fine, ed entrambi vanno nel JSON. Il JSON contiene ogni giro con `secondi`, `misure` (o `null`) ed `errore`. La tabella ha una riga di dettaglio con lo screenshot per fotogramma (`misure.screenshotMs / fotogrammi`, mediana dei giri) per le scene video di entrambe le versioni. Intestazione: sistema, cpu, giri, «prima: <ref> (<breve>)», «dopo: cartella attuale (<n> file modificati)», avvisi.
  - SIGINT/SIGTERM: `fermaRender()`, `interrotto: true` nel risultato, `salvaJson`, nessun verdetto, codice d'uscita 130/143.
  - Codici d'uscita: 0 riuscito (anche con scene in errore, che la tabella mostra), 1 errore di preparazione, 2 opzioni sbagliate.

- [ ] **Passo 1: test che falliscono**

```js
test('leggiDescrittore', () => { /* JSON valido in una cartella temporanea → percorsi assoluti; manca 'composizione' → /--corso: .*composizione/; fotogrammi [10, 5] → /--corso: .*fotogrammi/ */ });
test('tabella: scena in errore senza verdetto, interrotto senza verdetti', () => {
  /* risultato finto con paper ok (rapporti [0.8, 0.85, 0.9]) e icone con errore 'prima: Errore: …':
     la tabella contiene 'più veloce' per paper e 'errore' per icone; con interrotto: true nessuna riga contiene 'più veloce' */
});
test('intestazione: file modificati', () => { /* risultato finto con modificati: 2 → la tabella contiene '2 file modificati' */ });
test('banco reale, un giro su paper contro HEAD', { skip: !process.env.OS_ENGINE_PESANTI && 'test pesante' }, () => {
  /* execFileSync(node, ['banco/banco.mjs', '--contro', 'HEAD', '--giri', '1', '--solo', 'paper']) → uscita 0,
     stdout contiene 'paper' e uno dei tre verdetti; esiste un nuovo file in banco/risultati/ con giri.length === 1 */
});
```

- [ ] **Passo 2:** `node --test test/banco/banco.test.mjs` → FAIL.
- [ ] **Passo 3:** implementare `banco/banco.mjs` e `banco/uscita.mjs`; script in `package.json`; riga in `.gitignore`.
- [ ] **Passo 4:** `npm test` → tutti verdi; `OS_ENGINE_PESANTI=1 node --test test/banco/` → verdi.
- [ ] **Passo 5:** commit «Banco: comando npm run banco».

---

### Task 7: Documentazione e prima misura vera

**File:**
- Modifica: `LEGGIMI.md` (sezione «Banco di prova (sviluppo)»: uso, opzioni, come leggere il verdetto, esempio di descrittore `--corso` per il corso elite, `--pulisci`)

- [ ] **Passo 1:** scrivere la sezione del LEGGIMI.
- [ ] **Passo 2: prova A/A sul Mac.** Cartella pulita, `npm run banco -- --contro HEAD`. Atteso: tutte le scene «non distinguibile»; nessun avviso di fedeltà; durata totale annotata. Se una scena dà un verdetto, la regola o il riscaldamento non bastano: fermarsi e riportarlo, senza toccare le soglie.
- [ ] **Passo 3: misura contro la versione precedente.** `npm run banco -- --contro v0.1.2`. Atteso: avviso «codifica diversa» (10 Mbit/s contro 1 Mbit/s), peso di paper e icone più basso nel «dopo»; tempi annotati.
- [ ] **Passo 4: durata.** Se le scene predefinite superano i 10 minuti, applicare quanto previsto dal progetto (icone ridotto a f0-f120 in PNG) e ripetere il passo 2.
- [ ] **Passo 5:** `npm run banco -- --pulisci` → copie rimosse; `git worktree list` mostra solo la cartella principale.
- [ ] **Passo 6:** commit «Banco: documentazione». I risultati delle prove (tabelle e durate) vanno nel worklog, non nel repository.
