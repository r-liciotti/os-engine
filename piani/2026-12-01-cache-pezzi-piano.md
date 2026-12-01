# Render per pezzi con cache — piano di implementazione

> **Per chi esegue:** SOTTO-SKILL OBBLIGATORIA: superpowers:subagent-driven-development o superpowers:executing-plans, un task alla volta. I passi usano le caselle (`- [ ]`).

**Obiettivo:** `renderVideo` accetta pezzi con impronta e una cartella di cache, rifà solo i pezzi che non ha e li unisce senza ricodificare; videocorsi calcola le impronte dei pezzi di un corso e le passa al motore.

**Architettura:** un modulo nuovo `render/pezzi.mjs` (controllo dei pezzi, chiave, tracce audio per pezzo, cartella della cache con blocco e pulizia). In `renderVideo` la catena di oggi (FFmpeg, riordino a `LIMITE`, attesa di `drain`) diventa una funzione che codifica un elenco di fotogrammi in un file: senza pezzi la si usa una volta su tutto il video (comportamento di oggi), con i pezzi una volta per ogni pezzo mancante, uno dopo l'altro con le stesse schede, poi `concat -c copy` e l'audio di oggi. In videocorsi un modulo `pezzi.mjs` della skill divide il corso e calcola le impronte; `render.mjs` le passa.

**Tecnologie:** Node (≥ 23.6), `node:crypto` (SHA-256), FFmpeg LGPL del motore (demuxer `concat`, `ffprobe -count_packets`), Chrome headless shell via CDP.

**Progetto:** `piani/2026-12-01-cache-pezzi-design.md` (approvato).

## Vincoli globali

- Senza `pezzi` il render è identico a oggi (stessi argomenti di FFmpeg, stessi file, stesso risultato).
- Codifica invariata: `FILTRO_BT709`, `codificatoreH264(fps, { mbit })`, `ETICHETTE_BT709`, `-pix_fmt yuv420p`, `+faststart`.
- Un pezzo vale solo se completo: scritto con nome temporaneo e rinominato solo dopo la verifica del numero di fotogrammi. Nel dubbio un pezzo si rifà.
- Nessuna dipendenza npm nuova. Mac e Windows: stessi test verdi (CI Windows).
- videocorsi non è un repository git: lì niente commit, solo file e worklog.
- Commit nel motore come dai passi; push solo su richiesta di Riccardo.

## Punti da sorvegliare in revisione

1. **Giunzioni tra pezzi:** dopo `concat -c copy`, numero di fotogrammi uguale al totale, durata uguale a `totale / fps`, fotogramma chiave all'inizio di ogni pezzo, nessun salto di tempo (anche con `h264_mf` su Windows). Test nel Task 2.
2. **Audio con tutti i pezzi riusati:** il video ha la sua traccia anche se nessuna scena è stata disegnata in quel render. Test nel Task 2.
3. **Interruzione mentre si scrive un pezzo:** nessun pezzo incompleto in cache, il render dopo lo rifà. Test nel Task 2.
4. **Blocco rimasto da un render ucciso** (`kill -9`, crash): il render dopo non resta bloccato per sempre. Test nel Task 1.
5. **Impronta di videocorsi che dimentica un ingresso** (file di `src/`, file di aiuto in `scene/`, dati comuni): un pezzo vecchio passerebbe. Test nel Task 3.

---

### Task 1: Pezzi, chiave e cartella della cache

**File:**
- Crea: `render/pezzi.mjs`
- Modifica: `render/strumenti.mjs` (esporta `vivo(pid)`), `render/render.mjs` (usa quello di `strumenti.mjs`)
- Modifica: `test/strumenti.test.mjs` (test `FFmpeg LGPL`: anche il demuxer `concat`)
- Test: `test/pezzi.test.mjs`

**Interfacce:**
- Produce, da `render/pezzi.mjs`:
  - `controllaPezzi(pezzi, totale?)`: lancia `Error` con messaggio che inizia con `pezzi: ` se `pezzi` non è un array non vuoto; se un elemento non ha `da` e `a` interi con `0 ≤ da < a` o non ha `impronta` stringa non vuota; se il primo `da` non è 0; se `pezzi[i].da !== pezzi[i-1].a` (buco o sovrapposizione); se `totale` è dato e l'ultimo `a !== totale`. Altri campi (es. `nome`) ammessi.
  - `chiavePezzo({ impronta, da, a }, contesto): string` — SHA-256 esadecimale di `JSON.stringify({ v: 1, impronta, da, a, contesto })`.
  - `tracceDelPezzo(tracce, { da, a }, { primo, ultimo }): tracce` — le tracce con `daFotogramma` in `[da, a)`; in più quelle con `daFotogramma < da` se `primo`, e `≥ a` se `ultimo`.
  - `apriCache(cartella)` → `{ cartella, pezzo(chiave): { video, tracce } | null, file(chiave): { video, tracce, parziale }, salva(chiave, tracce), pulisci(usate: Set<string>), chiudi() }`.
    - Apertura: crea la cartella; blocco `.blocco` con `{ pid }`. Se c'è già un blocco con un pid vivo → `Error` «Cartella della cache in uso da un altro render (pid N): <cartella>»; se il pid non è vivo il blocco si sostituisce. Toglie i file `*.parziale.mp4` rimasti.
    - File di un pezzo: `<chiave>.mp4`, `<chiave>.json` (tracce audio), `<chiave>.parziale.mp4`.
    - `pezzo(chiave)` non è null solo se esistono sia `.mp4` sia `.json`; `tracce` è il contenuto del JSON.
    - `salva(chiave, tracce)`: scrive prima il JSON, poi rinomina `.parziale.mp4` in `.mp4` (con `rinomina` di `strumenti.mjs`).
    - `pulisci(usate)`: toglie `.mp4` e `.json` delle chiavi non in `usate`.
    - `chiudi()`: toglie `.blocco`.

- [ ] **Passo 1: test che falliscono** in `test/pezzi.test.mjs`:
  - `controllaPezzi: elenco valido` → non lancia con `[{ da: 0, a: 50, impronta: 'a', nome: 'x' }, { da: 50, a: 150, impronta: 'b' }]` e `totale` 150.
  - `controllaPezzi: errori` → `assert.throws(…, /^pezzi: /)` per: `[]`; `da` non intero; `a ≤ da`; primo `da` 10; buco (`a: 50` poi `da: 60`); sovrapposizione (`a: 50` poi `da: 40`); impronta `''`; ultimo `a` 140 con `totale` 150.
  - `chiavePezzo: stabile e sensibile` → stessa chiave per input uguali; chiave diversa cambiando `impronta`, `da`, `a` e `contesto.scala`; risultato di 64 caratteri esadecimali.
  - `tracceDelPezzo` → con tracce a `daFotogramma` −5, 0, 49, 50, 150 e pezzo `[0, 50)` primo: −5, 0, 49; pezzo `[50, 150)` ultimo: 50, 150.
  - `apriCache: pezzo valido solo con video e tracce` → dopo aver scritto solo il `.parziale.mp4`: `pezzo(k) === null`; dopo `salva(k, [t])`: `pezzo(k)` restituisce le tracce e il `.parziale.mp4` non c'è più.
  - `apriCache: cartella in uso` → un `.blocco` con `process.pid` → `assert.throws(() => apriCache(c), /in uso da un altro render \(pid \d+\)/)`.
  - `apriCache: blocco di un render morto` → `.blocco` con il pid di un processo già uscito (avviato con `spawnSync(process.execPath, ['-e', ''])`, `.pid`) → si apre.
  - `apriCache: pulizia` → con chiavi `a`, `b` salvate, `pulisci(new Set(['a']))` lascia solo i file di `a`; `*.parziale.mp4` rimasti da prima spariscono all'apertura; `chiudi()` toglie `.blocco`.
- [ ] **Passo 2:** nel test `FFmpeg LGPL` di `test/strumenti.test.mjs`: `-demuxers` contiene `concat`.
- [ ] **Passo 3: verifica del rosso.** `node --test test/pezzi.test.mjs` → fallisce (modulo mancante).
- [ ] **Passo 4:** scrivere `render/pezzi.mjs` come da interfaccia. Il controllo del pid vivo è lo stesso di `vivo(pid)` in `render.mjs`: spostarlo in `strumenti.mjs` ed esportarlo, usato da entrambi.
- [ ] **Passo 5: verifica del verde.** `node --test test/pezzi.test.mjs test/strumenti.test.mjs` → verde.
- [ ] **Passo 6: commit** «Pezzi del video: controllo, chiave e cartella della cache».

### Task 2: Video per pezzi nel motore

**File:**
- Modifica: `render/render.mjs` (`renderVideo`, riga di comando, commenti in testa)
- Modifica: `test/render.test.mjs`
- Modifica: `LEGGIMI.md` (sezione sui pezzi e sulla cache)

**Interfacce:**
- Usa: tutto `render/pezzi.mjs` (Task 1).
- Produce:
  - `renderVideo({ ..., pezzi, cache })`: `pezzi` senza `cache` o `cache` senza `pezzi` → `Error` «pezzi e cache vanno dati insieme». Con entrambi: `controllaPezzi(pezzi)` e `apriCache(path.resolve(cache))` **prima** di `conRender` (errori senza avviare Chrome); `chiudi()` sempre alla fine.
  - Risultato: in più `pezzi: { riusati, rifatti }` quando si usano i pezzi.
  - Riga di comando: `--pezzi <file.json>` (array di pezzi) e `--cache <cartella>`; nel testo d'uso.
- Chiave: `contesto = { motore: versione di package.json, strumenti: versioniStrumenti(), percorsi: { ffmpeg: OS_ENGINE_FFMPEG ?? null, chrome: OS_ENGINE_CHROME ?? null }, sistema: process.platform, arch: process.arch, composizione, props, larghezza, altezza, fps, scala, codifica: [...codificatoreH264(fps, { mbit }), FILTRO_BT709, ...ETICHETTE_BT709] }`. Si calcola dopo aver letto `info` dalla pagina: Chrome si avvia sempre, anche con tutti i pezzi in cache (servono durata e dimensioni della composizione; costo di qualche secondo).
- Codifica: la catena di oggi diventa `codificaFotogrammi(elenco, file)` dentro `renderVideo` (FFmpeg con gli argomenti di oggi su `file`, riordino per **indice nell'elenco**, `LIMITE`, `drain`, verifica dell'uscita di FFmpeg). Senza pezzi: `codificaFotogrammi(tutti, parziale)`. Con i pezzi: per ogni pezzo mancante, in ordine, `codificaFotogrammi([da…a-1], file(chiave).parziale)`, poi verifica con `ffprobe -count_packets` che i pacchetti siano `a - da` (altrimenti errore), poi `salva(chiave, tracceDelPezzo(await tracceAudio(), pezzo, …))`.
- Unione: file di elenco per il demuxer `concat` nella cartella temporanea del render (`file '<percorso>'`, apici singoli raddoppiati come `'\''`), `-f concat -safe 0 -i <elenco> -c copy -movflags +faststart <parziale>`; verifica che i pacchetti siano `durationInFrames`. Tracce: unione di quelle di tutti i pezzi, senza doppioni (chiave `[src, daFotogramma, startFrom]`, ordinate come `tracceAudio`). Poi l'audio e la rinomina di oggi. Dopo il successo `pulisci(chiavi usate)`.
- Avanzamento: `creaAvanzamento(somma dei fotogrammi da rendere, …)`.

- [ ] **Passo 1: test che falliscono** in `test/render.test.mjs`, su `MarchioAudio` (150 fotogrammi, 320×180, tono da `public/tono.wav`) con `P = [{ da: 0, a: 50, impronta: 'a' }, { da: 50, a: 100, impronta: 'b' }, { da: 100, a: 150, impronta: 'c' }]` e una cartella di cache temporanea; un aiuto `contaPacchetti(file)` (`ffprobe -count_packets`) e `chiavi(file)` (tempi dei fotogrammi chiave, `-skip_frame nokey`):
  - `pezzi: video come il render intero` → `r.pezzi` è `{ riusati: 0, rifatti: 3 }`; `controllaVideoMarchio` (etichette, colori, indice all'inizio) verde; 150 pacchetti; durata del video 5 s ± 0,05; fotogrammi chiave a 0, 50 e 100 (tra gli altri); audio presente e lungo 5 s ± 0,1.
  - `pezzi: secondo render riusa tutto, audio compreso` → stesso render due volte: `{ riusati: 3, rifatti: 0 }`, l'ultimo avanzamento ha `totale` 0, 150 pacchetti, audio lungo 5 s ± 0,1.
  - `pezzi: impronta cambiata → solo quel pezzo` → poi con `impronta: 'b2'` sul secondo: `{ riusati: 2, rifatti: 1 }`; nella cache esattamente 3 file `.mp4` e 3 `.json`.
  - `pezzi: errori prima di Chrome` → `pezzi` con un buco → rifiuto `/^pezzi: /`; `pezzi` senza `cache` → rifiuto `/vanno dati insieme/`; ultimo `a` 140 → rifiuto `/^pezzi: /`.
  - `pezzi: cache in uso` → `.blocco` con `process.pid` → rifiuto `/in uso da un altro render/`.
  - `pezzi: interruzione senza pezzi incompleti` (saltato su Windows come `interruzione`) → riga di comando con `--pezzi` e `--cache` su `MarchioAudio`, `--schede 1`, SIGINT dopo 2 righe di avanzamento; poi nella cache nessun `*.parziale*`, ogni `.mp4` ha il suo `.json` e 50 pacchetti; un render successivo riesce con 150 pacchetti e `riusati + rifatti === 3`.
  - I test esistenti restano invariati (in particolare tutti quelli di `renderVideo` senza pezzi).
- [ ] **Passo 2: verifica del rosso.** `node --test --test-name-pattern "^pezzi" test/render.test.mjs` → falliscono (nessun `r.pezzi`, nessun errore sui pezzi).
- [ ] **Passo 3: implementazione** come da interfacce; riga di comando: `--pezzi` legge il file JSON (errore chiaro se non è JSON o non è un array). Commenti in testa al file e LEGGIMI: cosa sono i pezzi, la chiave, la cache con il blocco e la pulizia, che il chiamante risponde dell'impronta.
- [ ] **Passo 4: verifica del verde.** `npm test` → verde (i saltati sono i pesanti). Poi `OS_ENGINE_PESANTI=1 npm run test:pesanti` → verde.
- [ ] **Passo 5: commit** «Video per pezzi con cache: rifà solo i pezzi nuovi e li unisce senza ricodificare».

### Task 3: Impronte dei pezzi in videocorsi

Cartella: `/Users/riccardo/Documents/Progetti/osSkill/osGenVideocorsi/videocorsi` (non è un repository git).

**File:**
- Crea: `.claude/skills/videocorso-alpha/scripts/pezzi.mjs`
- Modifica: `.claude/skills/videocorso-alpha/scripts/render.mjs`
- Test: `test-motore/pezzi.test.mjs`
- Modifica: la documentazione della skill dove descrive `render.mjs` (opzione `--senza-cache`, cartella della cache)

**Interfacce:**
- Produce: `pezziCorso({ radice, dir, piano, timeline }): Array<{ da, a, impronta, nome }>`.
  - Pezzi: `apertura` `[0, scene[0].da)`; per la scena `i` (`nome` = id) `[scene[i].da, scene[i+1].da)`; l'ultima `[da, da + durata)`; `chiusura` fino a `timeline.totale`.
  - Impronta = SHA-256 di `JSON.stringify({ v: 1, comune, vicine })`:
    - `comune`: hash (percorso relativo + contenuto) di tutti i file di `<radice>/src` tranne `src/attivo/`, di `<radice>/package-lock.json`, di tutti i file di `<dir>/public` tranne `<dir>/public/<timeline.audio>`, dei file di `<dir>/scene` **che non sono** `<id>.tsx` di una scena del piano (file di aiuto); `piano` senza `scene`; `timeline` senza `scene`.
    - `vicine`: per le posizioni `i-1`, `i`, `i+1` che esistono (l'apertura ha come vicina solo la prima scena, la chiusura solo l'ultima): `piano.scene[k]`, `timeline.scene[k]` e il contenuto di `<dir>/scene/<id>.tsx` (o `null` se manca).
  - Ruling già preso nel progetto: la cartella `scene/` entra nell'impronta comune **solo** per i file di aiuto; i file delle scene entrano solo nei pezzi vicini (altrimenti ogni ritocco rifarebbe tutto).
- `render.mjs`: senza `--senza-cache` passa `pezzi: pezziCorso(...)` e `cache: <dir>/out/<slug>[-bozza].pezzi`; con `--senza-cache` niente pezzi né cache. Messaggio finale con «pezzi riusati X/Y» quando `esito.pezzi` c'è.

- [ ] **Passo 1: test che falliscono** in `test-motore/pezzi.test.mjs`, su un corso finto in una cartella temporanea (radice con `src/motore/kit.ts`, `src/attivo/dati.ts`, `package-lock.json`; corso con `piano.json` e `timeline.json` di 3 scene, `scene/S01.tsx`…`S03.tsx`, `public/logo.png`, `public/audio/voce.wav`, `timeline.audio = 'audio/voce.wav'`):
  - `pezziCorso: copertura` → 5 pezzi (`apertura`, `S01`, `S02`, `S03`, `chiusura`), contigui da 0 a `totale`.
  - `pezziCorso: scena cambiata → lei e le vicine` → cambiando `S02.tsx` cambiano le impronte di `S01`, `S02`, `S03`, restano quelle di `apertura` e `chiusura`.
  - `pezziCorso: file comune → tutto` → cambiando `src/motore/kit.ts`, oppure `public/logo.png`, oppure un file di aiuto `scene/comune.tsx`, oppure `timeline.totale`, cambiano tutte e 5.
  - `pezziCorso: voce e attivo → niente` → cambiando `public/audio/voce.wav` o `src/attivo/dati.ts` non cambia nessuna impronta.
  - `pezziCorso: elite-aziende` (sola lettura, sul corso vero) → 23 pezzi contigui da 0 a 11511.
- [ ] **Passo 2: verifica del rosso.** `node --test test-motore/pezzi.test.mjs` → fallisce (modulo mancante).
- [ ] **Passo 3:** scrivere `pezzi.mjs`, poi le modifiche a `render.mjs` e alla documentazione della skill.
- [ ] **Passo 4: verifica del verde.** `npm run test:motore` → verde.

### Task 4: Misura sul corso vero e chiusura

Nessun codice nuovo. Il motore nuovo non è ancora installato in videocorsi (dipende dal tag `v0.1.3`): la misura usa la riga di comando di os-engine direttamente sul sorgente di videocorsi.

- [ ] **Passo 1: copia di prova.** Copiare `corsi/elite-aziende` in `corsi/prova-cache` (stessa struttura), `attiva('prova-cache')`, generare `pezzi.json` con `pezziCorso`.
- [ ] **Passo 2: tre render a macchina libera** (chiedere a Riccardo di chiudere i programmi), uno dopo l'altro, con `node <os-engine>/render/render.mjs <videocorsi>/src/index.ts Video <uscita> --public-dir corsi/prova-cache/public`:
  1. completo senza pezzi (riferimento);
  2. con `--pezzi pezzi.json --cache <cartella>` a cache vuota (atteso: tempo vicino al riferimento);
  3. dopo aver aggiunto un commento in fondo a 5 scene vicine (S07…S11) e rigenerato `pezzi.json`: atteso `rifatti` 7, `riusati` 16.
  Annotare i tempi; confrontare con SSIM il video 3 con il video 1 (stesso contenuto): atteso SSIM medio ≥ 0,99.
- [ ] **Passo 3: CI.** Push solo su richiesta di Riccardo; poi controllare che il job Windows sia verde (test dei pezzi, demuxer `concat`).
- [ ] **Passo 4: pulizia** di `corsi/prova-cache`, della sua uscita e della cache; `attiva('elite-aziende')` per lasciare videocorsi com'era.
- [ ] **Passo 5:** risultati nel worklog di os-engine e di videocorsi. Il rilascio di una nuova versione del motore e l'aggiornamento della dipendenza in videocorsi solo su richiesta di Riccardo.
