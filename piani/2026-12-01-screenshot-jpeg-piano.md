# Screenshot JPEG nei video — piano di implementazione

> **Per chi esegue:** SOTTO-SKILL OBBLIGATORIA: superpowers:subagent-driven-development o superpowers:executing-plans, un task alla volta. I passi usano le caselle (`- [ ]`).

**Obiettivo:** nei video del motore ogni screenshot di Chrome è JPEG qualità 95, compresi i campioni del mosso, per un render più veloce; i PNG di `--frame` non cambiano.

**Architettura:** `renderVideo` cattura in JPEG; i fotogrammi senza mosso vanno a FFmpeg finale così come escono da Chrome (`image2pipe -c:v mjpeg`); per i fotogrammi col mosso un FFmpeg avviato per quel fotogramma riceve tutti i campioni JPEG, ne fa la media (`tmix` a pesi uguali) e restituisce un JPEG. `renderFotogrammi` resta in PNG con la media di `png-media.mjs`.

**Tecnologie:** Node (≥ 23.6), Chrome headless shell via CDP, FFmpeg LGPL del motore (`mjpeg`, `tmix`).

**Progetto:** `piani/2026-12-01-screenshot-jpeg-design.md` (approvato).

## Vincoli globali

- Solo i video cambiano: `renderFotogrammi` / `--frame` producono gli stessi PNG di oggi.
- Screenshot JPEG: `format: 'jpeg'`, `quality: 95`, `optimizeForSpeed: true`, stesso ritaglio di oggi; costante nel codice, nessuna opzione.
- Nessuna dipendenza npm nuova.
- Mac e Windows: stessi test verdi; la CI su Windows è la verifica di Windows.
- Colori del marchio `#E30613` entro 3 livelli (test esistente `colori BT.709, fotogrammi chiave e indice all'inizio`).
- Codifica finale invariata: `FILTRO_BT709`, `codificatoreH264`, `ETICHETTE_BT709`.
- Decisione sul mosso (Riccardo): se il drone completo in video non è più veloce, il mosso torna in PNG; se lo è, resta in JPEG solo dopo che Riccardo ha guardato e approvato il video del drone fatto dal motore vero.

## Punti da sorvegliare in revisione

1. **Interruzione durante un video col mosso:** nessun FFmpeg dei fotogrammi rimasto acceso. Test nel Task 2.
2. **Video con `scala` diversa da 1:** dimensioni giuste anche con JPEG. Test nel Task 2.
3. **Un FFmpeg del fotogramma che fallisce** (campione rotto): il render si ferma con un messaggio che nomina il fotogramma, senza restare appeso. Test nel Task 1 (funzione) e nel Task 2 (render).
4. **FFmpeg senza `tmix` o senza `mjpeg`** (per esempio un FFmpeg per Windows diverso): errore chiaro nei test degli strumenti, non un video rotto. Test nel Task 1.
5. **Quattro schede che producono fotogrammi col mosso insieme:** nessun blocco con il riordino a `LIMITE`. Test nel Task 2 (scena col mosso a 4 schede) e drone completo nel Task 3.

---

### Task 1: Media dei campioni del mosso con FFmpeg

**File:**
- Crea: `render/media-campioni.mjs`
- Modifica: `test/strumenti.test.mjs` (test `FFmpeg LGPL`: anche `tmix`, decodificatore ed encoder `mjpeg`)
- Test: `test/media-campioni.test.mjs`

**Interfacce:**
- Usa: `percorsoFfmpeg()` da `render/ffmpeg.mjs`.
- Produce: `export function mediaCampioni(campioni: Buffer[], { figli?: Set<ChildProcess> } = {}): Promise<Buffer>` — JPEG medio di `campioni` (tutti JPEG della stessa dimensione, almeno 2). Avvia un FFmpeg (`-f image2pipe -c:v mjpeg -i -`, filtro `tmix=frames=N` con pesi uguali, tenuto solo l'ultimo fotogramma in uscita, cioè quello che mescola tutti gli N; uscita `-f image2pipe -c:v mjpeg -q:v 2 -`), scrive i campioni su stdin e chiude stdin. Se `figli` è dato, il processo ci entra finché è vivo (così il render lo uccide su errore o interruzione). Errore: `Error` con lo stderr di FFmpeg se esce con codice diverso da 0 o non produce nulla.

- [ ] **Passo 1: test che falliscono** in `test/media-campioni.test.mjs`. I JPEG di prova si fanno con FFmpeg del motore (`-f lavfi -i color=c=<colore>:s=64x36 -frames:v 1 -c:v mjpeg -q:v 2 -f image2pipe -`), il risultato si decodifica in `rgb24` con FFmpeg e si legge il pixel centrale.
  - `mediaCampioni: due colori → la loro media`: campioni `#C80000` e `#0000C8` → pixel centrale entro 6 livelli da `(100, 0, 100)`.
  - `mediaCampioni: campioni uguali → stesso colore`: 4 campioni `#E30613` → entro 4 livelli da `(227, 6, 19)`.
  - `mediaCampioni: dimensione conservata`: campioni 64×36 → uscita 64×36 (da `ffprobe` o dalla lunghezza dei byte `rgb24`).
  - `mediaCampioni: campione rotto → errore`: `[jpegValido, Buffer.from('non è un jpeg')]` → `assert.rejects(…, /FFmpeg/)`.
  - `mediaCampioni: processo registrato e tolto`: con `figli = new Set()`, durante la chiamata `figli.size === 1`, dopo `figli.size === 0`.
- [ ] **Passo 2:** nel test `FFmpeg LGPL` di `test/strumenti.test.mjs` aggiungere: `-filters` contiene `tmix`; `-decoders` e `-encoders` contengono `mjpeg`.
- [ ] **Passo 3: verifica del rosso.** `node --test test/media-campioni.test.mjs test/strumenti.test.mjs` → fallisce il primo file (modulo mancante); il secondo passa già sul Mac (normale: è una guardia per Windows).
- [ ] **Passo 4:** scrivere `mediaCampioni` in `render/media-campioni.mjs` come da interfaccia.
- [ ] **Passo 5: verifica del verde.** Stesso comando → tutto verde.
- [ ] **Passo 6: commit** «Media dei campioni del mosso in JPEG con FFmpeg».

### Task 2: Video con screenshot JPEG

**File:**
- Modifica: `render/render.mjs` (`conRender` / `fotogramma` / `scatta`, `renderVideo`, commenti in testa al file)
- Modifica: `test/scene/Render.tsx` (composizione `MarchioMosso`)
- Modifica: `test/render.test.mjs`
- Modifica: `LEGGIMI.md` (dove dice che i fotogrammi del video sono PNG; una riga sul JPEG 95 nei video e PNG con `--frame`)

**Interfacce:**
- Usa: `mediaCampioni` (Task 1).
- Produce: `renderVideo(...)` restituisce anche `screenshot: 'jpeg'`; `renderFotogrammi` invariato. Il formato si sceglie per render: `conRender(parametri, fn, { formato: 'jpeg' | 'png' })`, predefinito `'png'`; `fotogramma(s, f, suCampione)` in `'jpeg'` restituisce sempre un JPEG (diretto o da `mediaCampioni` con `controllo.figli`), in `'png'` il comportamento di oggi.

- [ ] **Passo 1: composizione di prova** in `test/scene/Render.tsx`: `MarchioMosso`, 320×180, 30 fps, 30 fotogrammi, sfondo `#E30613` dentro `<CameraMotionBlur samples={4}>` con un elemento che si muove (per esempio un quadrato `#E30613` traslato con il fotogramma), così i campioni sono più di 1 dal fotogramma 2 in poi e il colore resta uniforme.
- [ ] **Passo 2: test che falliscono** in `test/render.test.mjs`:
  - `video: screenshot JPEG`: `renderVideo` di `Marchio` → `r.screenshot === 'jpeg'`.
  - `video col mosso in JPEG: colori e campioni`: `renderVideo` di `MarchioMosso` con `schede: 4` → l'ultimo avanzamento ha `campioni > fotogrammi`; un fotogramma decodificato a metà video (`-ss 0.5`), BT.709 come nel test dei colori, è entro 3 livelli da `(227, 6, 19)` sul centro (stesso margine di 8 px del test esistente).
  - `video con scala 0.5`: `renderVideo` di `Marchio` con `scala: 0.5` → `ffprobe` dà 160×90.
  - `video col mosso: interruzione senza FFmpeg rimasti` (saltato su Windows come `interruzione`): stesso schema del test `interruzione` esistente su `MarchioMosso`; dopo il rifiuto, nessun processo `ffmpeg` con `tmix` nella riga di comando (`ps -Ao command`).
  - I test esistenti restano invariati, in particolare `colori BT.709, fotogrammi chiave e indice all'inizio` e `fotogrammi in attesa di scrittura limitati`.
- [ ] **Passo 3: verifica del rosso.** `node --test --test-name-pattern "JPEG|scala 0.5|mosso" test/render.test.mjs` → falliscono `video: screenshot JPEG` (manca `screenshot`); gli altri possono passare già oggi in PNG: annotarlo, servono come guardia.
- [ ] **Passo 4: implementazione** in `render/render.mjs`:
  - `scatta` riceve il formato del render: in `'jpeg'` aggiunge `quality: 95`.
  - `fotogramma` in `'jpeg'`: se `campioni > 1`, raccoglie i JPEG dei campioni e chiama `mediaCampioni(campioni, { figli: controllo.figli })` dentro `misura('mediaMs', …)`; un errore diventa `Fotogramma <f> di "<composizione>": <messaggio>`.
  - `renderVideo`: `conRender(..., { formato: 'jpeg' })`, FFmpeg finale con `-c:v mjpeg` al posto di `-c:v png`, `screenshot: 'jpeg'` nel risultato; commento sul limite di memoria aggiornato (JPEG invece di PNG).
  - Commenti in testa al file e LEGGIMI aggiornati.
- [ ] **Passo 5: verifica del verde.** `npm test` → tutto verde (i saltati sono i pesanti). Poi `OS_ENGINE_PESANTI=1 npm run test:pesanti` → verde.
- [ ] **Passo 6: commit** «Video: screenshot JPEG 95, media del mosso con FFmpeg».

### Task 3: Misure e giudizio sul mosso

Nessun codice nuovo, salvo il ripiego del passo 5. I risultati vanno nel worklog.

- [ ] **Passo 1: banco** a macchina libera (chiedere a Riccardo di chiudere i programmi): `npm run banco -- --contro v0.1.3`. Atteso: paper e icone «più veloce»; drone f0-9 «non distinguibile» (è in PNG); avviso di perdita di fedeltà sul video, atteso e accettato.
- [ ] **Passo 2: drone completo in video, prima e dopo**, uno dopo l'altro a macchina libera: v0.1.3 (dalla copia del banco in `os-engine-banco/<commit>`, oppure `git worktree`) e cartella attuale, stesso comando `node render/render.mjs test/scene/shotcraft/radice.tsx drone <uscita>.mp4 --public-dir <vuota>`, due volte ciascuno alternati (prima, dopo, dopo, prima). Annotare i tempi.
- [ ] **Passo 3: CI.** Push solo su richiesta di Riccardo; poi controllare che il job Windows sia verde (test `FFmpeg LGPL` con `tmix` e `mjpeg`, test dei video).
- [ ] **Passo 4: decisione.** Se il drone in video è più veloce in entrambe le coppie: mandare a Riccardo il video del drone fatto dal motore vero e aspettare il suo giudizio. Se lo approva, fine. Se il drone non è più veloce, o Riccardo non approva il mosso: passo 5.
- [ ] **Passo 5 (solo se serve): mosso in PNG.** In `fotogramma` con formato `'jpeg'`: se `campioni > 1`, i campioni si catturano in PNG, si mediano con `creaMedia()` come oggi, e il PNG medio passa da `mediaCampioni` per diventare JPEG (estendere `mediaCampioni` con l'opzione `{ codec: 'png' }` per l'ingresso e ammettere un solo campione in quel caso, test RED→GREEN in `test/media-campioni.test.mjs`: un PNG `#E30613` → JPEG entro 4 livelli). Ripetere il passo 2 e la suite. Commit «Video: mosso in PNG, JPEG solo senza mosso».
- [ ] **Passo 6: pulizia** delle copie (`npm run banco -- --pulisci`) e dei file temporanei.
