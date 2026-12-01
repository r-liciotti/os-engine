# Render per pezzi con cache — progetto

Data: 2026-12-01. Passo 2 (render più veloce), strada B dell'analisi del 30/11. Tocca due repository: `os-engine` (motore) e `osGenVideocorsi/videocorsi` (script `render.mjs` della skill `videocorso-alpha`).

## 1. Perché

Quando Riccardo ritocca un corso, oggi il motore rifà tutto il video: per elite-aziende sono 11.511 fotogrammi (6 min 24 s, 21 scene), circa 25-30 minuti sul Mac anche se è cambiata una scena sola. Le modifiche possono essere piccole (una scena) o grandi (molte scene), e chi lancia il render non sa in anticipo quale delle due: la cache deve decidere da sola, senza che nessuno dichiari cosa è cambiato.

Caso d'uso indicato da Riccardo: rifare 5 scene vicine per renderle più chiare o spostare l'accento su un argomento, **cambiando solo immagini e animazioni; la voce resta uguale**, quindi durate e tempi delle scene non cambiano.

## 2. Obiettivi, non obiettivi, anti-obiettivi

**Obiettivi**
- Al secondo render di un corso, si rifanno solo i pezzi il cui contenuto può essere cambiato; gli altri si riusano dal render precedente. Esempio: 5 scene vicine cambiate → si rifanno circa 7 pezzi su 23, il resto si riusa.
- Nessuna dichiarazione a mano di cosa è cambiato.
- Mac e Windows, come il resto del motore.

**Non obiettivi**
- Modifiche che cambiano la durata di una scena (voce nuova, scena allungata): la barra di avanzamento del footer dipende dalla posizione nel video intero, quindi cambiano tutti i pezzi e si rifà tutto, come oggi. Accettato da Riccardo («la voce rimane uguale»).
- Nessuna cache per fotogramma, nessuna impronta calcolata dal motore guardando la pagina (approccio 2, scartato).
- Nessun cambiamento all'aspetto dei video di videocorsi.
- `--frame`, l'anteprima (`--studio`) e `renderFotogrammi` non cambiano.

**Anti-obiettivi**
- **Un pezzo vecchio riusato al posto di uno cambiato.** È il fallimento peggiore: un video sbagliato senza avvisi. Nel dubbio, un pezzo si rifà.
- Un video unito che si comporta diversamente da uno fatto tutto insieme: fotogrammi mancanti o doppi, salti di tempo, audio fuori sincrono, colori diversi.
- Un pezzo scritto a metà (render interrotto, errore) che poi viene riusato.
- Una cache che cresce senza limite sul disco.
- Il primo render (cache vuota) sensibilmente più lento di oggi.

## 3. Vincoli

- **Il motore è generico** (usato anche da altri progetti): non sa cosa sia una scena o un corso. Riceve dal chiamante i pezzi e le loro impronte.
- **Struttura di videocorsi** (`src/Video.tsx`, `src/motore/Cornice.tsx`): un'unica composizione `Video`; apertura (90 f), scene come `<Sequence from={da} durationInFrames={durata + TR}>` con `TR = 22` fotogrammi di transizione, chiusura (90 f). Nei primi 22 fotogrammi di una scena si vede ancora l'uscita della precedente, e il tipo di transizione di una scena dipende anche dalla successiva (`prossima`). Sopra tutto: `Logo`, `Footer` (numero «07 / 20», barra di avanzamento calcolata su `timeline.totale`, grana che dipende dal fotogramma globale) e, se c'è l'avatar, la colonna con il video avatar sincronizzato con la voce. La voce è una sola traccia `<Audio>` a livello della composizione.
- **Audio:** oggi il motore raccoglie le tracce da `window.__audio` delle schede che hanno disegnato i fotogrammi. Con la cache, le scene dei pezzi riusati non vengono disegnate: le loro tracce vanno ricordate.
- **FFmpeg LGPL del motore:** il demuxer `concat` è presente nella build del Mac (verificato); va controllato su Windows nei test degli strumenti.
- **Codifica invariata:** `FILTRO_BT709`, `codificatoreH264` (VideoToolbox 1 Mbit/s sul Mac, `h264_mf` qualità 95 su Windows), `ETICHETTE_BT709`, un fotogramma chiave ogni 2 s, `+faststart`.
- Nessuna dipendenza npm nuova. Node ≥ 23.6.

## 4. Approcci considerati

1. **Pezzi con impronta, calcolata dal chiamante** — *scelto da Riccardo.* videocorsi divide il video in pezzi (apertura, una scena per pezzo, chiusura) e per ognuno calcola un'impronta di tutto ciò da cui può dipendere. Il motore rifà solo i pezzi con un'impronta che non ha in cache, ognuno come un piccolo video, poi li unisce senza ricodificare e aggiunge l'audio. Guadagno pieno sui ritocchi a durata uguale; il rischio (un ingresso dimenticato nell'impronta) si riduce mettendoci più del necessario.
2. **Impronta per fotogramma, calcolata dal motore dalla pagina** — scartato: il disegno si paga sempre (guadagno 2-4× invece di ~20×), circa 3 GB di JPEG per corso, e ciò che non sta nella pagina (canvas, immagine cambiata con lo stesso nome) passerebbe vecchio senza avvisi.
3. **A mano** (`--rifai S07`) — scartato: la correttezza dipende da chi lancia il comando.

## 5. Cosa è deciso

### Motore (`os-engine`)

- **Interfaccia:** `renderVideo({ ..., pezzi, cache })`, solo per i video.
  - `pezzi`: elenco `{ da, a, impronta }` (fotogrammi `[da, a)` della composizione, `impronta` stringa del chiamante). Devono coprire `[0, durationInFrames)` senza buchi né sovrapposizioni, in ordine; altrimenti errore prima di avviare Chrome.
  - `cache`: cartella della cache. Senza `pezzi` il render è quello di oggi, identico.
  - Riga di comando: `--pezzi <file.json>` e `--cache <cartella>` *(scelta di Claude: un file perché un corso ha 23 pezzi)*.
- **Un render alla volta per cartella di cache:** se un altro render sta usando la stessa cartella, errore chiaro subito *(scelta di Claude: già oggi due render della stessa uscita si scontrano sul file `.parziale`; due render di uscite diverse, con cache diverse, restano possibili)*.
- **Chiave del pezzo** = hash di: impronta del chiamante, `da`, `a`, e di tutto ciò che il motore sa da sé e che cambia i pixel o la codifica: versione del motore, versioni di Chrome e FFmpeg, sistema operativo e architettura, composizione, `props`, larghezza, altezza, fps, `scala`, codificatore e suoi argomenti (`mbit`), `FILTRO_BT709`. Così il chiamante non può dimenticare questi ingressi. *(Scelta di Claude.)* *(Aggiornato: in più versione del sistema operativo e durata della composizione, vedi §7.)*
- **Pezzo in cache:** un file video senza audio (`<chiave>.mp4`), con la codifica di oggi e un fotogramma chiave sul primo fotogramma, più un file con le tracce audio viste in quel pezzo. Si scrive con un nome temporaneo e si rinomina solo a pezzo completo e verificato: un pezzo interrotto non è mai valido.
- **Render:** Chrome si avvia una volta sola per tutti i pezzi mancanti, non una per pezzo. Se tutti i pezzi sono in cache, Chrome si avvia comunque solo se serve (vedi audio) *(lasciato a chi costruisce come ottenerlo)*. *(Superato: Chrome si avvia sempre, vedi §7.)*
- **Unione:** i pezzi, riusati e nuovi, si uniscono in ordine senza ricodificare (demuxer `concat`, `-c copy`). Poi l'audio come oggi (`filtroAudio`, `-c:v copy`), `+faststart`, rinomina finale atomica come oggi.
- **Audio:** l'elenco finale delle tracce è l'unione delle tracce salvate con i pezzi riusati e di quelle viste nei pezzi rifatti, senza doppioni (stessa chiave di oggi: `src`, `daFotogramma`, `startFrom`). Una traccia si attribuisce al pezzo che contiene il suo `daFotogramma`. *(Superato: le tracce di un pezzo sono quelle disegnate nei suoi fotogrammi, vedi §7.)*
- **Avanzamento:** `suAvanzamento` conta solo i fotogrammi da rendere; il risultato di `renderVideo` dice quanti pezzi sono stati riusati e quanti rifatti.
- **Pulizia della cache:** dopo un render riuscito, nella cartella restano solo i pezzi usati da quel render *(scelta di Claude: una cartella di cache per file di uscita, così bozza e finale non si cancellano a vicenda)*. *(Aggiornato: la pulizia tocca solo i file con il nome dei pezzi, vedi §7.)*

### videocorsi (`render.mjs` della skill)

- **Pezzi:** apertura `[0, da di S01)`, una scena per pezzo `[da_i, da_{i+1})`, l'ultima fino all'inizio della chiusura, chiusura fino a `totale`. *(Superato: giunture a `da + TR`, vedi §7.)*
- **Impronta di un pezzo**, prudente:
  - i file della scena del pezzo **e delle scene prima e dopo** (transizioni in entrata e in uscita) *(scelta di Claude: includere anche la successiva costa un pezzo in più per ritocco e copre il tipo di transizione `prossima`)*;
  - le voci di `piano.json` e `timeline.json` di queste tre scene, compresi `da` e `durata`;
  - i campi comuni di `piano.json` e `timeline.json` (tutto tranne l'elenco delle scene: titolo, avatar, `totale`, `apertura`, `chiusura`, numero di scene…);
  - tutti i sorgenti di `src/` tranne `src/attivo/` (motore di videocorsi, `Video.tsx`, `Root.tsx`), `package-lock.json`;
  - il contenuto di `corsi/<slug>/public/` tranne la traccia della voce (che va nel mixaggio finale, non nei pixel); il video avatar resta dentro, perché compare in ogni fotogramma. Oggi `public/` contiene solo logo, voce e avatar e il brief degli agenti vieta di toccarlo: le immagini dei ritocchi sono disegnate nel codice della scena. Se in futuro arriveranno file per scena in `public/`, ogni file nuovo rifarà tutti i pezzi (prudente ma lento); allora servirà una convenzione come `public/scene/S07/` *(scelta di Claude: fuori da questo lavoro; mai indovinare i file usati leggendo le stringhe di `staticFile`)*.
  - Se una scena importa altri file del corso, conta l'intera cartella `scene/` del corso nell'impronta di ogni pezzo *(scelta di Claude: semplice e prudente; da rivedere se i ritocchi diventano lenti)*.
- **Cartella della cache:** accanto all'uscita, in `corsi/<slug>/out/`. *(Superato: una cartella dedicata, `out/<slug>[-bozza].pezzi`, vedi §7.)*
- **`--senza-cache`:** render completo senza leggere né scrivere la cache, per i casi dubbi.
- Il messaggio finale dice quanti pezzi sono stati riusati.

### Verifica

- Un video fatto con la cache **uguale** a uno fatto tutto insieme: stesso numero di fotogrammi, tempi continui senza salti, un fotogramma chiave all'inizio di ogni pezzo, colori del marchio entro 3 livelli, audio presente e lungo quanto il video, fedeltà (SSIM) del video unito contro quello intero sopra una soglia da fissare.
- Cambiando una scena di prova, si rifanno esattamente i pezzi attesi e il video nuovo mostra la modifica; senza cambiamenti, nessun pezzo si rifà.
- Render interrotto a metà: nessun pezzo incompleto in cache, il render successivo lo rifà.
- Suite normale e pesante su Mac; CI su Windows (unione con `h264_mf`, demuxer `concat`).
- Misura sul corso elite-aziende: render completo, poi ritocco di 5 scene vicine, con i tempi nel worklog.

## 6. Lasciato a chi costruisce

- **Se l'unione senza ricodifica dà problemi alle giunzioni** (fotogrammi doppi o mancanti, salti di tempo; in particolare con `h264_mf` su Windows): chi costruisce può cambiare solo il formato dei **pezzi intermedi** (opzioni dell'encoder come `-bf 0` o profilo fisso, contenitore MPEG-TS o H.264 grezzo), purché il video finale passi tutte le verifiche del punto 5 e la codifica del render senza pezzi resti quella di oggi; la scelta va annotata con il motivo. Se nessuna di queste strade funziona su Windows, ci si ferma e si torna da Riccardo.

- Come rendere più pezzi mancanti con le stesse schede (un FFmpeg per pezzo aperto, riordino per pezzo) tenendo la memoria limitata come oggi (`LIMITE`).
- Il formato del file delle tracce audio del pezzo e quello di `--pezzi`.
- L'algoritmo di hash (uno di `node:crypto`).
- Come ottenere le tracce audio se non c'è nessun pezzo da rendere.
- La soglia SSIM del confronto unito/intero.

## 7. Aggiornamento dopo l'implementazione

Cosa è cambiato rispetto ai punti 5 e 6 durante la costruzione e la revisione finale (2026-12-01). Il resto del documento resta com'era.

- **Giunture in videocorsi a `da + TR`.** I pezzi sono `[0, da_1 + TR)` per l'apertura, `[da_i + TR, da_{i+1} + TR)` per la scena `i`, `[fine delle scene + TR, totale)` per la chiusura (`TR = 22`, uguale a `src/Video.tsx`, lo controlla un test). Se così un pezzo resterebbe vuoto, si torna alle giunture a `da`. Perché: ogni pezzo è una codifica a sé che parte da un fotogramma chiave, e a 1 Mbit/s sul Mac i primi fotogrammi di un pezzo che parte dentro la transizione (movimento su tutto lo schermo) uscivano a blocchi. Misura su elite-aziende: SSIM fino a 0,968 con le giunture a `da`, minimo 0,998 alle giunture a `da + TR`, nessun fotogramma sotto 0,99. Il consiglio per tutti i chiamanti è in `LEGGIMI.md` del motore.
- **Tracce audio di un pezzo** = quelle disegnate nei suoi fotogrammi (prima di ogni pezzo mancante si azzera `window.__audio`), non quelle con `daFotogramma` nel pezzo: un `<Audio>` dentro una `Sequence` annidata con `from` negativo, o montato a condizione, si registra solo in un pezzo successivo e sarebbe sparito. L'unione delle tracce dei pezzi coincide con quella del render intero.
- **Chrome si avvia sempre**, anche con tutti i pezzi in cache: durata e dimensioni della composizione si leggono dalla pagina (qualche secondo).
- **Cartella della cache in videocorsi:** `corsi/<slug>/out/<slug>.pezzi` (finale) e `out/<slug>-bozza.pezzi` (bozza), dedicata, non `out/` stessa. Il motore apre e pulisce solo i file con il nome dei pezzi (chiave SHA-256 esadecimale più `.mp4`, `.json` o `.parziale.mp4`): un altro file nella cartella non si cancella mai.
- **Chiave del pezzo:** in più la versione del sistema operativo (`os.release()`: dopo un aggiornamento l'encoder può cambiare, si rifà tutto una volta) e la durata della composizione (`durationInFrames`).
- **Controllo prima dell'unione:** il motore confronta con ffprobe i parametri del flusso di tutti i pezzi (codec, profilo, livello, dimensioni, `pix_fmt`, base dei tempi, fps, hash di SPS/PPS); se un pezzo è diverso dal primo il render si ferma con un errore che lo nomina, invece di unire un video rovinato.
- **Blocco della cartella:** contiene anche l'istante dell'avvio del sistema; un blocco di un avvio precedente non vale più, anche se il suo pid è stato riusato da un altro processo dopo il riavvio.
- **Impronta in videocorsi:** in più il numero di scene (nel comune) e la posizione di ogni scena tra le vicine (footer «07 / 21», seme dello sfondo). Le vicine di un pezzo sono le scene la cui `Sequence` (`[da, da + durata + TR)`) tocca il pezzo; più la scena k+1 quando l'uscita di una di queste scene k (`[da_k + durata_k, da_k + durata_k + TR)`, l'unico tratto dove conta `prossima = tipo(k+1)`) cade nel pezzo, e la prima scena quando vi cade l'uscita dell'apertura (`[apertura, apertura + TR)`); più, per prudenza, la scena prima (e quella dopo) della scena del pezzo. Un ritocco di una scena rifà tre pezzi (la scena e le due vicine); il ritocco di 5 scene vicine su elite-aziende ne rifà 7 su 23. Se ne rifanno di più solo con scene più corte di `TR`: la loro uscita cade nel pezzo prima, che dipende così anche dalla scena due posti più in là. Da `public/` sono escluse le cartelle che il motore crea accanto ai video (`.frames`, `.frames-alfa` e i loro temporanei), e ovunque i file di sistema (`.DS_Store`, `Thumbs.db`, `._*`).
