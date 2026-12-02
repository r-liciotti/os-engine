# Catalogo di animazioni e suoni in os-engine — piano di implementazione

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** os-engine contiene tutte le schede e le demo di video-shotcraft (verificate) e la libreria dei suoni; videocorsi non dipende più da video-shotcraft.

**Architettura:** in os-engine una cartella `catalogo/` (copia di shotcraft con le importazioni riscritte a `os-engine`), tre API in più in `tempo/`, un modulo `render/suoni.mjs` che scarica i suoni elencati in `catalogo/suoni.json` nella cartella degli strumenti, e due script di sviluppo (copia e verifica del catalogo). In videocorsi gli script dei suoni e le istruzioni degli agenti passano da `~/.claude/skills/video-shotcraft` a os-engine.

**Tech Stack:** Node ≥ 23.6 (ESM, `node --test`), React 19, esbuild, chrome-headless-shell, FFmpeg LGPL; nessuna dipendenza nuova.

**Spec:** `piani/2026-12-02-catalogo-design.md` (approvato). Leggerlo prima di ogni task.

## Global Constraints

- Lavoro su un ramo `catalogo` in os-engine e su un ramo `catalogo` in videocorsi; nessun merge, push o tag senza il sì di Riccardo.
- Sorgente della copia: `~/.claude/skills/video-shotcraft` com'è oggi (senza git). Mai modificare quella cartella.
- Nessun file audio (`.mp3`, `.wav`) dentro il repository di os-engine né nel pacchetto (`npm pack --dry-run`).
- Nessuna dipendenza nuova in `package.json` (niente `three`).
- Gli SSIM dei test esistenti non cambiano; le scene che importano `remotion` continuano a funzionare.
- Esclusi dal catalogo: `demos/_legacy/`, `template/`, `assets/lib/`, `demos/ui-entrance/clipcard-looping/`, e tutto ciò che non è in §7.1 del progetto.
- Licenza: `catalogo/LICENSE` (Apache 2.0 di shotcraft, identico), `catalogo/NOTICE` con «Copyright 2026 Wei Yihao», indirizzo `https://github.com/Vincentwei1021/video-shotcraft` e l'elenco delle modifiche.
- Mac e Windows: percorsi con `path.join`, `import()` solo con `pathToFileURL`, niente comandi di shell specifici di un sistema negli script.
- Versione finale di os-engine: `0.2.0`.

## Review Focus

1. **Demo che usa `staticFile` per le schermate** (`textures/live/…`): deve trovare i file nella verifica, e la verifica deve dire quale manca se no — test nel Task 3.
2. **Un `delayRender` mai chiuso**: il render si ferma entro `attesaS` con l'etichetta e il fotogramma nel messaggio, senza Chrome rimasti — test nel Task 1.
3. **Download di un suono che fallisce o cambia** (404, SHA-256 diverso): `os-engine-strumenti` finisce con un avviso che nomina il suono, non con un errore, e gli altri suoni ci sono — test nel Task 4.
4. **Corso esistente con `suoni.json` che usa i vecchi percorsi** (`sfx/transition/whoosh-fast.mp3`, `libreria:chillax`, `shotcraft:cat-walk`): il mix funziona senza shotcraft — test nel Task 6.
5. **Percorso del catalogo con spazi e accenti** (Windows: `Video corsi à`): `percorsoCatalogo()` e la verifica funzionano — test nel Task 2 con una copia in una cartella temporanea dal nome accentato.

---

## Mappa dei file

os-engine:
- `catalogo/` — la copia (generata dal Task 2, poi committata). `catalogo/LEGGIMI.md` scritto a mano.
- `sviluppo/copia-catalogo.mjs` — rifà la copia da shotcraft (riproducibile, non nel pacchetto).
- `sviluppo/verifica-catalogo.mjs` — verifica e foglio di controllo (non nel pacchetto); `npm run catalogo`.
- `render/catalogo.mjs` — `percorsoCatalogo()`, elenco di schede e demo (nel pacchetto, export `./catalogo`).
- `render/suoni.mjs` — elenco, download, percorso dei suoni (export `./suoni`).
- `tempo/ambiente.ts` — `getRemotionEnvironment`, `delayRender`, `continueRender`.
- Modificati: `tempo/index.tsx`, `render/pagina.tsx`, `render/render.mjs`, `render/compila.mjs`, `render/scarica-strumenti.mjs`, `tsconfig.json`, `package.json`, `LEGGIMI.md`, `LICENZE-TERZE-PARTI.md`.
- Test: `test/ambiente.test.mjs`, `test/catalogo.test.mjs`, `test/suoni.test.mjs`; scene in `test/scene/Render.tsx`.

videocorsi (`osGenVideocorsi/videocorsi`):
- `.claude/skills/videocorso-alpha/scripts/suoni.mjs`, `musica.mjs` (e chi usa `radiceShotcraft`/`catalogoShotcraft`).
- `.claude/skills/videocorso-alpha/{SKILL.md, references/brief-agente.md, references/storyboard.md, references/suoni.md, references/controllo.md}`, `ISTRUZIONI.md`, `NOTICE`, `package.json`, `tsconfig.json`.
- Tolto: `.claude/skills/videocorso-alpha/assets/musica/`.
- Test: `test-motore/suoni.test.mjs`, `test-motore/autonomia.test.mjs`.

---

### Task 1: API mancanti e alias `os-engine`

**Files:**
- Create: `tempo/ambiente.ts`
- Modify: `tempo/index.tsx` (riesporta), `render/pagina.tsx` (`__vai` aspetta i ritardi), `render/render.mjs` (`vai`: messaggio di errore con le etichette), `render/compila.mjs:116` (alias), `tsconfig.json` (`paths`)
- Test: `test/ambiente.test.mjs`, scene nuove in `test/scene/Render.tsx`

**Interfaces:**
- Produces: `getRemotionEnvironment(): { isRendering: boolean; isStudio: boolean; isPlayer: false; isReadOnlyStudio: false }` (render: `isRendering: true, isStudio: false`; anteprima, cioè `window.__anteprima`: l'opposto); `delayRender(etichetta?: string): number`; `continueRender(handle: number): void`; in pagina `window.__ritardiAperti(): string[]` (etichette aperte). Import `from 'os-engine'` risolto su `tempo/index.tsx` da esbuild e da tsc.

- [ ] **Step 1: scene di prova** in `test/scene/Render.tsx`, 200×100, 30 fps:
  - `Ritardata` (3 fotogrammi): `delayRender('misura')` nell'inizializzatore di `useState`, `setTimeout` 300 ms che imposta lo sfondo `#00ff00` e poi `continueRender`; prima è `#ff0000`.
  - `MaiContinuata` (3 fotogrammi): `delayRender('etichetta-di-prova')` senza `continueRender`.
  - `Ambiente` (1 fotogramma): sfondo `#0000ff` se `getRemotionEnvironment().isRendering`, altrimenti `#ffff00`.
  - `ImportOsEngine` (1 fotogramma): come `Bordo`, ma importa da `'os-engine'`.
- [ ] **Step 2: test** in `test/ambiente.test.mjs`:
  - `delayRender: il fotogramma aspetta continueRender` → `renderFotogrammi` di `Ritardata` [0]: pixel centrale `#00ff00` (entro 2 livelli).
  - `delayRender mai chiuso: errore con etichetta e fotogramma` → `renderFotogrammi` di `MaiContinuata` [1] con `attesaS: 3` rifiuta con `/etichetta-di-prova/` e `/Fotogramma 1/`; dopo, `processiAttivi` del profilo è vuoto.
  - `getRemotionEnvironment nel render` → `Ambiente` [0] blu.
  - `anteprima: delayRender non blocca e isStudio` → `avviaAnteprima` di `MaiContinuata`: `window.__vai(0, 0)` risolve entro 2 s; `Ambiente` in anteprima: pixel giallo (o `getRemotionEnvironment().isStudio === true` letto dalla pagina).
  - `import da os-engine` → `renderFotogrammi` di `ImportOsEngine` [0] riesce.
- [ ] **Step 3: verifica del rosso.** `node --test test/ambiente.test.mjs` → falliscono (export mancanti, alias mancante).
- [ ] **Step 4: implementazione.** Un registro dei ritardi in `tempo/ambiente.ts` (mappa handle → etichetta, più una promessa che si risolve quando la mappa è vuota). In `__vai`, dopo immagini e font e prima dei `requestAnimationFrame`, aspettare che i ritardi siano chiusi, solo se `!window.__anteprima`. Nel `vai` di `render.mjs`, se la chiamata scade, leggere `window.__ritardiAperti()` (con un limite breve) e scrivere `Fotogramma <f> di "<composizione>": delayRender non chiuso: <etichette>`. Alias `'os-engine': TEMPO` in `impacchetta`; `"os-engine": ["./tempo/index.tsx"]` in `tsconfig.json`.
- [ ] **Step 5: verde.** `node --test test/ambiente.test.mjs` passa; `npm test` e `npm run tsc` senza regressioni.
- [ ] **Step 6: commit** «tempo: getRemotionEnvironment, delayRender e continueRender; alias os-engine».

### Task 2: copia del catalogo

**Files:**
- Create: `sviluppo/copia-catalogo.mjs`, `render/catalogo.mjs`, `catalogo/` (generato), `catalogo/LEGGIMI.md`, `catalogo/NOTICE`
- Modify: `package.json` (`files` + `catalogo/`, export `./catalogo`), `LICENZE-TERZE-PARTI.md`
- Test: `test/catalogo.test.mjs`

**Interfaces:**
- Consumes: alias `os-engine` (Task 1).
- Produces: `copiaCatalogo({ sorgente: string, destinazione: string }): { schede: number, demo: number, esclusi: string[] }` (in `sviluppo/copia-catalogo.mjs`, anche da riga di comando: `node sviluppo/copia-catalogo.mjs [sorgente]`, predefinita `~/.claude/skills/video-shotcraft`); `percorsoCatalogo(): string` (cartella `catalogo/` del pacchetto); `elencoSchede(): { categoria: string, nome: string, file: string }[]`; `elencoDemo(): { categoria: string, nome: string, cartella: string }[]` (escluse le cartelle che iniziano con `_`).

- [ ] **Step 1: test** in `test/catalogo.test.mjs` (sul catalogo committato):
  - `catalogo: schede per categoria` → `elencoSchede()` conta camera 10, data 5, effects 15, interaction 11, opening 11, outro 6, rhythm 8, transition 15, typography 22, ui-entrance 21 (totale 124).
  - `catalogo: nessuna importazione da remotion` → nessun `.tsx` sotto `catalogo/demos` contiene `from 'remotion'`, `from "remotion"` o `@remotion/`.
  - `catalogo: importazioni relative risolte` → ogni import relativo dei `.tsx` punta a un file esistente (con le estensioni `.tsx`, `.ts`, `.json`).
  - `catalogo: esclusi assenti` → non esistono `demos/_legacy`, `demos/ui-entrance/clipcard-looping`, `template`, `assets`; esistono `LICENSE`, `NOTICE`, `LEGGIMI.md`, `references/shots/ATTRIBUTION.md`, `demos/_fixtures`, `demos/_textures/live-layout.json`.
  - `catalogo: nel pacchetto e senza audio` → l'output JSON di `npm pack --dry-run --json` contiene `catalogo/references/shots/typography/blur-slide.md` e nessun percorso che termina in `.mp3` o `.wav`.
  - `copiaCatalogo: cartella con spazi e accenti` → copia da una sorgente finta minima (due schede, una demo con `import { useCurrentFrame } from 'remotion'`, un `_legacy`) in `<tmp>/Video corsi à/catalogo`: conteggi giusti, import riscritto a `'os-engine'`, `_legacy` assente.
- [ ] **Step 2: rosso.** `node --test test/catalogo.test.mjs` → falliscono (moduli e cartella mancanti).
- [ ] **Step 3: `copiaCatalogo`.** Copia `LICENSE`, `references/shots/**` (con `ATTRIBUTION.md`), `references/{aesthetic-rules,final-review,sound-design,music-beat-sync}.md`, `references/sequences/promo-energy-arc.md`, `demos/**` tranne gli esclusi; nei `.tsx`/`.ts` copiati sostituisce le importazioni da `remotion` e `@remotion/motion-blur` con `os-engine` (unendo le due righe se servono entrambe). Svuota la destinazione prima, tranne `LEGGIMI.md` e `NOTICE` (scritti a mano).
- [ ] **Step 4: `render/catalogo.mjs`** e `package.json` (`files`, `exports["./catalogo"]`).
- [ ] **Step 5: copia vera.** `node sviluppo/copia-catalogo.mjs`; scrivere `catalogo/LEGGIMI.md` (cos'è; data della copia e data di modifica più recente dei file di shotcraft; struttura; esclusi con il motivo del progetto §7.1; i percorsi `template/…` e `assets/lib/…` citati da una dozzina di schede non esistono qui; caratteri del Mac nelle demo; come rifare la copia) e `catalogo/NOTICE`; riga in `LICENZE-TERZE-PARTI.md`.
- [ ] **Step 6: verde.** `node --test test/catalogo.test.mjs` passa; `du -sh catalogo` ≈ 6,5 MB (annotare il valore).
- [ ] **Step 7: commit** «Catalogo: schede e demo di video-shotcraft con importazioni da os-engine».

### Task 3: verifica del catalogo e correzioni

**Files:**
- Create: `sviluppo/verifica-catalogo.mjs`
- Modify: `package.json` (script `"catalogo": "node sviluppo/verifica-catalogo.mjs"`), demo del catalogo che non passano (minimo indispensabile, annotato in `catalogo/NOTICE`), `catalogo/LEGGIMI.md`
- Test: `test/catalogo.test.mjs`

**Interfaces:**
- Consumes: `elencoDemo()`, `percorsoCatalogo()` (Task 2); `renderFotogrammi` (render).
- Produces: `radiceCatalogo(demo: ReturnType<typeof elencoDemo>, cartella: string): { file: string, composizioni: { id: string, componente: string, file: string, durata: number, durataStimata: boolean }[] }` — scrive un `.tsx` che registra una `<Composition>` per ogni componente esportato con la sua costante `<NOME>_DURATION`, 1920×1080, 30 fps; per i file senza costante (oggi 6: `CrashImpactReal`, `CrashZoomReal`, `MultiplaneReal`, `FreezeAnnotateReal`, `WhipBrakeReal`, `VerticalTicker`) cerca la durata nella scheda o nel commento in testa al file, altrimenti 150, con `durataStimata: true`. `verificaCatalogo({ uscita: string, solo?: string[], schede?: number, processi?: number }): { esiti: { id, stato: 'ok'|'compilazione'|'errore'|'vuoto', messaggio? }[] }` — 3 fotogrammi (0, metà, ultimo) per composizione con `publicDir = catalogo/demos/_textures`, «vuoto» se tutti i pixel di un fotogramma differiscono dal primo per meno di 2 livelli; scrive `foglio.png` (miniature 384×216 con `categoria/nome`, una riga per demo con i 3 fotogrammi) e `riepilogo.json`.

- [ ] **Step 1: test** in `test/catalogo.test.mjs`:
  - `radiceCatalogo: tutte le demo registrate` → una composizione per ogni componente con durata; `durataStimata` vera solo per i 6 file sopra (o per quelli che la scheda non risolve).
  - `catalogo: tutte le demo compilano` → `compila` della radice completa riesce (un solo bundle).
  - `verificaCatalogo: tre demo` → `solo: ['typography/blur-slide', 'camera/crash-zoom-punch', 'typography/lead-word-zoom-assemble']`: tutti `ok` (la seconda usa le schermate, la terza `delayRender`).
  - `verificaCatalogo: schermata mancante` → con una copia della radice e `publicDir` vuota, `camera/crash-zoom-punch` ha stato `errore` e il messaggio nomina il file in `textures/live/`.
  - `verificaCatalogo completa` (solo con `OS_ENGINE_PESANTI`) → nessun esito diverso da `ok`.
- [ ] **Step 2: rosso.**
- [ ] **Step 3: implementazione** di `radiceCatalogo` e `verificaCatalogo` (composizione del foglio con FFmpeg del motore, `xstack` o `tile`; nessuna dipendenza nuova). Riga di comando: `npm run catalogo [-- --solo a/b,c/d] [--uscita dir]`, stampa una riga per demo e il conteggio finale.
- [ ] **Step 4: verifica completa sul Mac.** `npm run catalogo -- --uscita <tmp>`; per ogni demo non `ok`: correggerla nel minimo indispensabile (annotando file e motivo in `catalogo/NOTICE`) o toglierla con il motivo in `catalogo/LEGGIMI.md` e aggiornare i conteggi del Task 2 se è una scheda. Rifare finché il riepilogo è tutto `ok`.
- [ ] **Step 5: verde.** `npm test`, `npm run tsc`; `OS_ENGINE_PESANTI=1 node --test --test-name-pattern "verificaCatalogo completa" test/catalogo.test.mjs`.
- [ ] **Step 6: foglio a Riccardo.** Mandare `foglio.png` (diviso in più immagini se troppo grande) e la lista delle correzioni; aspettare il suo giudizio a vista prima del Task 5.
- [ ] **Step 7: commit** «Catalogo: verifica delle demo e foglio di controllo».

### Task 4: suoni

**Files:**
- Create: `render/suoni.mjs`, `sviluppo/elenco-suoni.mjs`, `catalogo/suoni.json` (generato, poi committato)
- Modify: `render/scarica-strumenti.mjs` (passo suoni dopo FFmpeg, prima della prova del PC), `package.json` (export `./suoni`)
- Test: `test/suoni.test.mjs`

**Interfaces:**
- Produces:
  - `catalogo/suoni.json`: `{ "versione": 1, "suoni": [{ "id", "tipo": "effetto"|"brano-ritmato"|"brano-tranquillo", "categoria"?, "titolo", "autore"?, "url", "licenza", "sha256", "durata", "bpm"?, "tono"?, "taglio"? }] }`. `id`: `sfx/<categoria>/<nome>` per gli effetti, `bgm/<nome>` per i brani ritmati, `musica/<id>` per i brani tranquilli (`<nome>` = nome del file senza estensione, `<id>` = `id` di `musica.json`). `taglio`: `{ "inizioS": number }` o assente.
  - `render/suoni.mjs`: `elencoSuoni(): Suono[]`; `cartellaSuoni(cartella = cartellaStrumenti()): string` (`<cartella>/suoni`); `percorsoSuono(id: string, cartella?): string` (lancia `Suono sconosciuto: <id>` o `Suono non scaricato: <id> (esegui: npx os-engine-strumenti)`); `suonoPresente(id, cartella?): boolean`; `scaricaSuoni({ cartella?, log?, scarica? = scaricaVerificato }): Promise<{ scaricati: number, presenti: number, mancanti: { id: string, errore: string }[] }>` — salta i file già presenti con lo SHA-256 giusto; applica `taglio` con FFmpeg dopo il download (file finale `<id>.mp3`, quello grezzo tolto); un errore su un suono non ferma gli altri.
  - `sviluppo/elenco-suoni.mjs`: `node sviluppo/elenco-suoni.mjs [shotcraft] [videocorsi]` rigenera `catalogo/suoni.json` dalle righe con indirizzo Mixkit di `assets/audio/ATTRIBUTION.md` di shotcraft e da `.claude/skills/videocorso-alpha/assets/musica/musica.json` di videocorsi; scarica ogni indirizzo, calcola SHA-256 e durata, e stampa per ogni suono se il file scaricato è identico alla copia locale (per i brani tagliati, indicati dalla `nota` di `musica.json`: scrive `taglio` e controlla che la durata del file tagliato e quella della copia locale differiscano meno di 0,1 s).

- [ ] **Step 1: test** in `test/suoni.test.mjs` (server HTTP locale come in `test/render.test.mjs`, elenco finto passato a `scaricaSuoni` tramite una cartella e un `scarica` sostituibile se serve):
  - `elencoSuoni: forma` → ogni voce ha `id`, `url` che inizia con `https://assets.mixkit.co/`, `sha256` di 64 caratteri esadecimali; `id` unici; almeno un `effetto`, un `brano-ritmato` e 10 `brano-tranquillo`.
  - `scaricaSuoni: scarica, salta i presenti, continua dopo un errore` → tre suoni finti, uno con 404 e uno con SHA-256 sbagliato: `scaricati: 1`, `mancanti` con i due `id` e il motivo; secondo giro: `presenti: 1`, nessun nuovo download.
  - `scaricaSuoni: taglio` → un brano finto di 3 s con `taglio.inizioS: 1` dà un file di 2 s (± 0,05).
  - `percorsoSuono: sconosciuto e non scaricato` → i due messaggi sopra.
  - `os-engine-strumenti: suoni mancanti non fanno fallire` → con `OS_ENGINE_STRUMENTI` su una cartella con Chrome e FFmpeg già presenti (o saltati come fa il test esistente con `CI=1`) e un server che dà 404: uscita 0 e riga `[strumenti] suoni non scaricati: …`.
- [ ] **Step 2: rosso.**
- [ ] **Step 3: implementazione** di `render/suoni.mjs` e del passo in `scarica-strumenti.mjs` (riga `[strumenti] suoni: N scaricati, M già presenti` e, se ci sono, `suoni non scaricati: id1, id2 …`).
- [ ] **Step 4: elenco vero.** `node sviluppo/elenco-suoni.mjs`; annotare nel `catalogo/LEGGIMI.md` i suoni il cui download non coincide con la copia locale e quale si usa; esclusi quelli senza indirizzo (6 effetti e `bgm-tech-house`).
- [ ] **Step 5: verde.** `npm test`; `npm run strumenti` sul Mac scarica tutti i suoni (annotare il numero e lo spazio occupato).
- [ ] **Step 6: commit** «Suoni: elenco nel catalogo, scaricati da os-engine-strumenti».

### Task 5: documentazione e versione 0.2.0

**Files:**
- Modify: `LEGGIMI.md` (sezioni «Catalogo di animazioni» e «Suoni»; API disponibile con `getRemotionEnvironment`, `delayRender`, `continueRender`; import da `os-engine`; `os-engine-strumenti` scarica anche i suoni), `package.json` (`"version": "0.2.0"`)

- [ ] **Step 1:** scrivere le sezioni; `npm test` e `npm run tsc`.
- [ ] **Step 2: commit** «Versione 0.2.0: catalogo di animazioni e suoni».
- [ ] **Step 3: chiedere a Riccardo** il permesso di unire `catalogo` in `main`, pushare e creare il tag `v0.2.0`; dopo il sì, controllare che la CI sia verde su Windows (e sul Mac per il tag). Il Task 6 parte solo dopo il tag.

### Task 6: videocorsi, suoni da os-engine

**Files:**
- Modify: `.claude/skills/videocorso-alpha/scripts/suoni.mjs`, `scripts/musica.mjs`, `scripts/monta-suoni.mjs` e gli altri che usano `radiceShotcraft`, `catalogoShotcraft` o `assets/musica`; `package.json` (`"os-engine": "github:r-liciotti/os-engine#v0.2.0"`, poi `npm install`)
- Delete: `.claude/skills/videocorso-alpha/assets/musica/`
- Test: `test-motore/suoni.test.mjs`

**Interfaces:**
- Consumes: `elencoSuoni`, `percorsoSuono`, `suonoPresente` da `os-engine/suoni` (Task 4).
- Produces: `idSuono(vecchio: string): string` in `scripts/suoni.mjs` — `sfx/<c>/<f>.mp3` → `sfx/<c>/<f>`, `bgm/<f>.mp3` → `bgm/<f>`, `libreria:<id>` → `musica/<id>`, `shotcraft:<nome>` → `bgm/<nome>`; un `id` nuovo resta com'è. Usata ovunque si legge un suono da `suoni.json` di un corso.

- [ ] **Step 1: test** in `test-motore/suoni.test.mjs`:
  - `idSuono: vecchi percorsi` → i quattro casi sopra e un `id` nuovo invariato.
  - `elenco della musica senza shotcraft` → con `HOME` e `VIDEO_SHOTCRAFT` su una cartella temporanea vuota, `node musica.mjs elenco` elenca i 10 brani tranquilli e i brani ritmati, con gli `id` nuovi.
  - `mix di un corso con vecchi percorsi senza shotcraft` → un corso di prova con `suoni.json` che usa `sfx/transition/whoosh-fast.mp3` e `libreria:chillax`, stesso `HOME` vuoto: il mix produce `public/audio/voce.wav` (salta se i suoni non sono scaricati, con il motivo).
- [ ] **Step 2: rosso.**
- [ ] **Step 3: implementazione.** Togliere `radiceShotcraft`, `catalogoShotcraft`, `righeConLicenza` e la lettura di `assets/musica/musica.json`; leggere tutto da `os-engine/suoni`; aggiornare i test esistenti che li usavano. Il comando `musica.mjs mixkit` resta (scarica un brano nuovo nel corso).
- [ ] **Step 4: verde.** `npm run test:motore`, `npm run tsc`.
- [ ] **Step 5: commit** «Suoni e musica da os-engine, senza video-shotcraft».

### Task 7: videocorsi, schede da os-engine e prova di autonomia

**Files:**
- Modify: `SKILL.md`, `references/brief-agente.md` (§ Movimento: schede in `node_modules/os-engine/catalogo/references/shots/<categoria>/<nome>.md`, codice in `node_modules/os-engine/catalogo/demos/<categoria>/<nome>/`; scene nuove con `import … from 'os-engine'`; le schermate delle demo non vanno nei corsi), `references/storyboard.md`, `references/suoni.md`, `references/controllo.md` (V4 e la riga d'origine), `ISTRUZIONI.md` (via il passo 5; `npx os-engine-strumenti` scarica anche i suoni), `NOTICE` (resta per `Polish.tsx`; le schede e i suoni sono in os-engine), `tsconfig.json` (tipi di `os-engine`)
- Test: `test-motore/autonomia.test.mjs`

- [ ] **Step 1: test** in `test-motore/autonomia.test.mjs`:
  - `nessun riferimento operativo a video-shotcraft` → nessun file sotto `.claude/skills/videocorso-alpha/` (tranne `LICENSE-video-shotcraft`), `src/`, `ISTRUZIONI.md` contiene `.claude/skills/video-shotcraft` o `VIDEO_SHOTCRAFT`.
  - `le schede citate dalla skill esistono` → ogni `<categoria>/<nome>` citato negli esempi di `storyboard.md` e `brief-agente.md` esiste in `node_modules/os-engine/catalogo/references/shots/`.
  - `una scena che importa da os-engine compila` → `compila` di una radice con una scena `import { useCurrentFrame, AbsoluteFill } from 'os-engine'`.
- [ ] **Step 2: rosso**, poi le modifiche ai documenti, poi **verde** (`npm run test:motore`, `npm run tsc`).
- [ ] **Step 3: prova di autonomia vera.** Con `HOME` su una cartella temporanea vuota (così gli script non vedono `~/.claude/skills/video-shotcraft`, che resta dov'è e non si tocca): creare con gli script della skill un corso breve di 2-3 scene senza voce HeyGen, con scene che seguono schede del catalogo, un effetto sonoro e un brano; mix e render in bozza. Riccardo guarda il video.
- [ ] **Step 4: commit** «Skill autonoma: schede e suoni da os-engine»; chiedere a Riccardo il permesso di unire e pushare.
