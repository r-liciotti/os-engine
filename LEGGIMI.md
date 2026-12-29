# os-engine

Motore autonomo di rendering video (tempo, render) per i videocorsi Overside. Sostituisce Remotion: i fotogrammi che produce vengono confrontati con riferimenti prodotti da Remotion tramite SSIM.

Repository pubblica, tutti i diritti riservati (`UNLICENSED`), senza alcun materiale dei clienti.

## Installazione

Richiede Node.js 24 LTS (consigliato; la CI usa Node 24), minimo 23.6.

```
npm install
npm run strumenti
```

Nei progetti che usano os-engine come dipendenza, al posto di `npm run strumenti` si esegue `npx os-engine-strumenti`.

Per installarlo in un altro progetto senza git (e senza scaricare i circa 360 MB dell'archivio del tag, che contiene anche i riferimenti dei test) si usa il **pacchetto leggero** allegato a ogni rilascio `v<versione>`: `npm install https://github.com/r-liciotti/os-engine/releases/download/v<versione>/os-engine-<versione>.tgz` (circa 4 MB; è il risultato di `npm pack`, cioè solo i `files` di `package.json`). Lo pubblica il job `pacchetto` di `test.yml` sui tag `v*`, dopo i test su Mac e Windows; il test `test/pacchetto.test.mjs` controlla che contenga tutto ciò che serve a render e strumenti.

Alla fine lo strumento esegue anche la [prova del PC](#prova-del-pc) (al massimo circa 90 secondi), solo la prima volta e quando cambia qualcosa che conta: chi lo lancia da un agente con un tempo massimo per comando lo tenga sopra i 2 minuti.

## Uso

### Riga di comando

```
os-engine-render <ingresso> <composizione> <uscita> [--props json] [--public-dir d] [--scala 0.5]
                 [--frame a,b,c] [--schede N] [--processi N] [--attesa secondi] [--mbit N]
                 [--priorita bassa|normale] [--cattura screenshot|canvas] [--pezzi file.json --cache cartella] [--avanzamento json]
```

- `<ingresso>` è il file delle scene che chiama `registerRoot`, `<composizione>` l'`id` di una `<Composition>`.
- Senza `--frame` scrive il video MP4 `<uscita>`; con `--frame` `<uscita>` è la cartella dei PNG `fNNNNN.png`.
- Nel video gli screenshot di Chrome sono JPEG qualità 95, compresi i campioni del mosso (un FFmpeg per fotogramma ne fa la media): costano circa un terzo del PNG. Con `--frame` restano PNG senza perdita, perché sono i riferimenti dei test di fedeltà.
- `--public-dir`: la cartella delle risorse di `staticFile()`; se manca, `public/` della cartella corrente.
- `--schede` e `--processi`: schede di Chrome che disegnano in parallelo e processi Chrome su cui sono distribuite. Senza nessuno dei due si usano quelli della [configurazione del PC](#configurazione-del-pc), oppure una stima dai core; se se ne dà uno solo, l'altro vale 4 (schede) o 1 (processi), come prima.
- `--attesa`: limite, in secondi, di ogni chiamata a Chrome, screenshot compreso. Predefinito `OS_ENGINE_ATTESA_S`, altrimenti 300. Alzarlo se più render girano insieme su un computer lento.
- `--mbit`: bitrate del video sul Mac, in Mbit/s (predefinito 1). Basta per slide, testi e avatar (il corso elite dei videocorsi pesa come su Windows e si vede uguale a quello a 10 Mbit/s); per video con molto movimento continuo (riprese, movimenti di camera, particelle) alzarlo, per esempio a 6-10. Su Windows non conta: l'encoder lavora a qualità costante e si adatta da solo.
- `--priorita` (predefinita `bassa`): priorità dei processi del render (Chrome con i suoi processi figli, FFmpeg, ffprobe). Con `bassa` il render usa il PC quando è libero e chi ci lavora intanto ha la precedenza; a PC libero non costa nulla. Sul Mac i programmi partono attraverso `/usr/bin/nice` a nice 10 (valore assoluto: se chi lancia il render ha già un nice di 10 o più non si cambia nulla); su Windows a «sotto il normale» (il processo del render scende a quella priorità solo per l'istante dell'avvio, e i processi creati da Chrome la ereditano, tranne quello GPU, che si porta da sé a «sopra il normale» quando parte, anche se parte o riparte a render già avviato: il render lo riabbassa con un controllo ripetuto finché Chrome è aperto, ogni 250 ms nei primi 5 secondi e poi ogni 2 secondi). `normale` su una macchina dedicata solo al render: non abbassa nulla, i processi hanno la priorità di chi lancia il render.
- `--pezzi` e `--cache` (insieme, solo per i video): file JSON con l'elenco dei pezzi e cartella della cache; vedi [Video per pezzi con cache](#video-per-pezzi-con-cache).
- `--avanzamento json`: righe JSON su stdout (`{"tipo":"avanzamento",…}`, poi `{"tipo":"fine",…}`) al posto della barra su stderr.
- Codici d'uscita: 0 riuscito, 1 errore, 2 argomenti sbagliati, 130/143 interrotto (Ctrl+C / SIGTERM).

### Libreria

```js
import { renderVideo, renderFotogrammi } from 'os-engine/render';
import { avviaAnteprima } from 'os-engine/anteprima';

await renderVideo({ ingresso, composizione, uscita, props, publicDir, scala, schede, processi, attesaS, mbit, priorita, cattura, pezzi, cache, suAvanzamento });
await renderFotogrammi({ ingresso, composizione, fotogrammi: [0, 30], cartella, props, publicDir, scala, schede, processi, attesaS, priorita, suAvanzamento });
const { url, chiudi } = await avviaAnteprima({ ingresso, composizione, publicDir, props });
```

- Il risultato di `renderVideo` ha `parallelo: { processi, schede, origine }`: i valori usati e da dove vengono (`'chiamante'`, `'prova'` della configurazione del PC, `'stima'`, `'predefinito'` nei test). C'è anche nella riga `fine` di `--avanzamento json`; senza JSON la riga di comando lo stampa, e con la stima suggerisce `npx os-engine-strumenti`.
- `suAvanzamento({ fatti, totale, percentuale, trascorsoS, restanteS, campioni })` viene chiamata la prima volta solo dopo la compilazione e il caricamento della pagina, poi a ogni fotogramma.
- `attesaS` come `--attesa`, `mbit` (solo `renderVideo`) come `--mbit`, `priorita` come `--priorita` (`'bassa'` o `'normale'`).
- `avviaChrome({ priorita })` di `os-engine/chrome`, `ffmpeg(args, { priorita })` di `os-engine/ffmpeg` e `compila({ …, priorita })` di `os-engine/compila` (estrazione dei fotogrammi dei video di `public/`) hanno invece `'normale'` come predefinita (l'anteprima la usa una persona).
- `pezzi` e `cache` (solo `renderVideo`, insieme) come `--pezzi` e `--cache`; il risultato ha in più `pezzi: { riusati, rifatti }`.
- Altri moduli: `os-engine/strumenti`, `os-engine/chrome`, `os-engine/ffmpeg` (`ffmpeg()`, `durataAudio()`), `os-engine/compila`, `os-engine/strumenti-test` (confronto SSIM, solo per i test).

### File di uscita

Il video si scrive in `<nome>.parziale<est>` (per esempio `corso.parziale.mp4`) e, se ci sono tracce audio, in `<nome>.parziale-audio<est>`; prende il nome definitivo solo a fine render. Un render interrotto normalmente cancella i parziali; un kill brusco (processo terminato a forza) può lasciarli: si possono cancellare, e il render successivo con la stessa uscita li sovrascrive.

Il video è H.264 yuv420p con colori BT.709 (etichettati nel file), un fotogramma chiave ogni 2 secondi e l'indice `moov` all'inizio; l'audio è AAC 192 kbit/s.

### Video per pezzi con cache

Per rifare solo la parte di un video lungo che è cambiata (un corso con decine di scene, ritoccato una scena alla volta), il chiamante divide la composizione in **pezzi** e dà una **cartella di cache**:

```json
[{ "da": 0, "a": 450, "impronta": "…" }, { "da": 450, "a": 1200, "impronta": "…" }]
```

- Un pezzo sono i fotogrammi `[da, a)`. I pezzi vanno in ordine, dal fotogramma 0 alla fine della composizione, senza buchi né sovrapposizioni; altrimenti errore (`pezzi: …`) prima di disegnare un solo fotogramma.
- **L'impronta la decide il chiamante e ne risponde lui**: una stringa (di solito un hash) che cambia quando cambia qualunque cosa che modifica i pixel di quel pezzo (file della scena, dati, risorse, scene vicine se ci sono transizioni). Il motore non legge le scene: un'impronta che non cambia quando dovrebbe dà un video con il pezzo vecchio.
- **Chiave del pezzo** (nome del file in cache): hash SHA-256 di impronta, `da`, `a` e di tutto ciò che il motore sa da sé e che cambia pixel o codifica: versione di os-engine, versioni di Chrome e FFmpeg (`render/versioni-strumenti.json`), `OS_ENGINE_CHROME`/`OS_ENGINE_FFMPEG`, sistema operativo con la sua versione (`os.release()`: dopo un aggiornamento del sistema si rifà tutto una volta) e architettura, composizione, `props`, dimensioni, fps, durata della composizione (`durationInFrames`), `scala`, argomenti dell'encoder (`mbit` compreso) e filtro dei colori.
- **Render:** Chrome si avvia sempre (servono durata e dimensioni della composizione, anche con tutti i pezzi in cache: qualche secondo). Si disegnano solo i pezzi mancanti, ciascuno in un suo MP4 senza audio (stessa codifica del video intero, un fotogramma chiave all'inizio), più un `.json` con le tracce audio disegnate nei fotogrammi del pezzo (l'unione delle tracce di tutti i pezzi è quella del render intero, anche per un `<Audio>` che inizia in un pezzo e compare solo in uno successivo). Poi i pezzi si uniscono in ordine **senza ricodificare** (demuxer `concat` di FFmpeg, `-c copy`) e l'audio si mixa come per il video intero. Prima dell'unione il motore confronta con ffprobe i parametri del flusso di tutti i pezzi (codec, profilo, livello, dimensioni, `pix_fmt`, base dei tempi, fps, hash di SPS/PPS): se un pezzo è diverso dal primo (per esempio codificato dall'encoder software invece che da quello hardware) il render si ferma con un errore che nomina il pezzo, invece di dare un video rovinato; si cancella la cartella della cache e si rifà. `suAvanzamento` conta solo i fotogrammi da disegnare (con tutto in cache: `totale` 0, `percentuale` 100).
- **Dove mettere le giunture:** ogni pezzo è una codifica a sé che parte da un fotogramma chiave, quindi i primi fotogrammi dopo una giuntura costano più bit e, a bitrate basso, possono uscire a blocchi. Le giunture vanno su fotogrammi calmi: dopo una transizione, non dentro una transizione né su un taglio con movimento a tutto schermo. Se non si può, alzare `mbit`. Misura su un corso di videocorsi (Mac, 1 Mbit/s): con le giunture dentro la transizione SSIM fino a 0,968 nei primi fotogrammi (blocchi visibili sul testo); spostate subito dopo la transizione, minimo 0,998.
- **Cache:** `<chiave>.mp4` + `<chiave>.json` per pezzo. Un pezzo si scrive in `<chiave>.parziale.mp4` e si rinomina solo dopo aver controllato il numero dei fotogrammi: un pezzo interrotto non resta mai valido. Dopo un render riuscito nella cartella restano solo i pezzi di quel render: usare **una cartella di cache per file di uscita** (bozza e finale con cartelle diverse, o si cancellano i pezzi a vicenda). La cache tocca solo i file con il nome dei suoi pezzi (chiave esadecimale di 64 caratteri più `.mp4`, `.json` o `.parziale.mp4`): gli altri file nella cartella restano, ma la cartella va comunque dedicata alla cache. Un file che non si riesce a cancellare (Windows: antivirus, file aperto) resta lì, senza far fallire il render.
- **Un render alla volta per cartella:** il file `.blocco` con il pid del render; un secondo render sulla stessa cartella si ferma subito con «Cartella della cache in uso da un altro render». Un blocco lasciato da un processo morto si sostituisce da solo, e così un blocco di un avvio del sistema precedente (il blocco ha anche l'istante dell'avvio: dopo un riavvio il suo pid può essere di un altro processo).

### Configurazione del PC

Quante schede e quanti processi Chrome usare dipende dal PC (core, RAM, scheda grafica, encoder). Lo sceglie la prova del PC che `os-engine-strumenti` esegue una volta e salva in `configurazione-pc.json`, nella cartella degli strumenti. Vale per i render che non danno né `schede` né `processi`.

- **Valida** solo per la macchina e la situazione in cui è stata fatta: processore, numero di core, RAM, sistema operativo e sua versione, architettura e Chrome (o `OS_ENGINE_CHROME`), più la versione della prova. Se uno di questi cambia, al render si usa la stima e `os-engine-strumenti` rifà la prova.
- **Stima** senza prova: `processi = max(1, min(4, core logici / 4))`, `schede = max(4, 2 × processi)`. Su un PC da 4 thread dà 1 × 4, come i vecchi predefiniti; sul Mac i9 da 16 thread 4 × 8.
- Un file mancante, rovinato o di un'altra macchina non fa mai fallire il render: si usa la stima. Il file si scrive in modo atomico.
- Con `renderFotogrammi` le schede non superano i fotogrammi richiesti.
- **Test:** sotto `node --test` (variabile `NODE_TEST_CONTEXT`, che vale anche per i processi avviati dai test) né configurazione né stima: sempre 4 schede in 1 processo, perché i file di test girano in parallelo.

#### Prova del PC

`os-engine-strumenti` (`render/prova-pc.mjs`) rende una slide 1080p di prova (`render/prova-pc/radice.tsx`, senza file esterni) con diverse configurazioni, con la codifica vera del sistema e a priorità bassa, e misura i fotogrammi al secondo della sola fase di disegno e codifica.

- Prima **1 processo × 4 schede** (i vecchi predefiniti: riferimento e soglia minima); poi 2 schede per processo con 2, 3, 4, 6, 8 processi, fino a `core logici / 2` e `RAM in GB / 2`; si ferma appena un passo guadagna meno del 10%.
- Sceglie la configurazione **più piccola entro il 90% della più veloce**, mai più lenta di 1 × 4: un portatile sotto carico per minuti scalda e rallenta, cosa che una prova di un minuto non vede, e il PC deve restare usabile. Poi, con quei processi, prova 1 scheda per processo e la tiene solo se è più veloce di oltre il 3%.
- Dura al massimo circa 90 secondi (lo annuncia all'inizio) e stampa una riga per configurazione e la scelta con il motivo.
- Salva dopo ogni misura (`completa: false`): una prova interrotta lascia una scelta usabile e si rifà al prossimo `os-engine-strumenti`.
- Se fallisce anche 1 × 4 salva `esito: "fallita"`: i render usano la stima e lo strumento non la ritenta finché non cambia la macchina, salvo `--prova`. Lo strumento non fallisce mai per la prova.
- `npx os-engine-strumenti --prova` la rifà comunque; `--senza-prova`, o la variabile `CI` impostata (GitHub Actions), la salta.
- `npx os-engine-strumenti --senza-suoni` non scarica i [suoni](#suoni) (circa 80 MB): serve alla CI, che non li usa.

### Video nelle scene

Prima del render i fotogrammi di ogni video di `public/` si estraggono una volta, accanto al file: `<video>.frames/` (JPEG a 30 fps) e, per i video con canale alfa, `<video>.frames-alfa/` (PNG). Su un video avatar sono centinaia di MB: meglio tenere i progetti fuori da cartelle sincronizzate (OneDrive), che rallentano e bloccano i file.

### Audio

Ogni `<Audio src>` disegnato almeno una volta diventa una traccia del mixaggio finale, che parte dall'inizio della `Sequence` che lo contiene (`from`, anche negativo: taglia l'inizio del file) e da `startFrom` nel file.

- `volume` è ignorato: le tracce si mixano al volume originale, senza normalizzazione.
- La fine di una `Sequence` non taglia l'audio: la traccia suona fino alla fine del file (o del video).
- Tracce identiche (stesso `src`, inizio e `startFrom`) si mixano una volta sola.

### API di Remotion disponibile

Le scene importano da `remotion` (e `@remotion/motion-blur`), che il bundler reindirizza a `tempo/index.tsx`; le stesse API si importano anche da `os-engine` (per le demo del [catalogo](#catalogo-di-animazioni) e per le scene nuove). Esiste solo questo sottoinsieme:

`Composition`, `registerRoot`, `useCurrentFrame`, `useVideoConfig`, `Sequence`, `Freeze`, `AbsoluteFill`, `Img`, `staticFile`, `OffthreadVideo` (e `Video`, stesso componente), `Audio`, `interpolate`, `interpolateColors`, `spring`, `Easing`, `CameraMotionBlur` (da `@remotion/motion-blur`), `getRemotionEnvironment`, `delayRender`, `continueRender`. Il resto dell'API di Remotion (`Series`, `Loop`, `random`, …) non c'è e fa fallire la compilazione.

- `getRemotionEnvironment()` dice se si sta disegnando un render o l'anteprima.
- `delayRender(etichetta?)` / `continueRender(handle)`: la scena può chiedere al motore di aspettare (per esempio un font o un dato caricato). Nel render, un `delayRender` non chiuso fa fallire il fotogramma con `Fotogramma <f> di "<composizione>": delayRender non chiuso: <etichette>`; nell'anteprima non blocca nulla.

### Catalogo di animazioni

`catalogo/` contiene 124 schede di movimento (camera, tipografia, transizioni, …) con le demo in codice che le realizzano, tratte da [video-shotcraft](https://github.com/Vincentwei1021/video-shotcraft) (Apache 2.0: `catalogo/LICENSE` e `catalogo/NOTICE`; il resto del repository resta `UNLICENSED`). Le demo importano da `os-engine`; sono riferimenti da leggere e adattare, non da usare così come sono.

```js
import { percorsoCatalogo, elencoSchede, elencoDemo } from 'os-engine/catalogo';
```

Struttura, origine, cosa è stato escluso e come si aggiorna la copia: `catalogo/LEGGIMI.md`. Per i controlli di sviluppo: `npm run catalogo`.

### Suoni

`catalogo/suoni.json` elenca 158 suoni di Mixkit (144 effetti, 4 brani ritmati, 10 brani tranquilli). I file audio non sono nel repository (licenza Mixkit): `os-engine-strumenti` li scarica, circa 80 MB, nella cartella degli strumenti.

```js
import { elencoSuoni, cartellaSuoni, percorsoSuono, suonoPresente, scaricaSuoni } from 'os-engine/suoni';
```

- `elencoSuoni()` legge l'elenco; `cartellaSuoni()` e `percorsoSuono(id)` danno dove stanno i file, `suonoPresente(id)` dice se sono stati scaricati; `scaricaSuoni()` li scarica (è ciò che chiama `os-engine-strumenti`).
- Un download fallito dei suoni dà solo un avviso: Chrome, FFmpeg e il render non ne risentono.

### Variabili d'ambiente

- `OS_ENGINE_STRUMENTI`: cartella degli strumenti (vedi sotto). Su Windows le app impacchettate MSIX, come Claude desktop, vedono un'altra `%LOCALAPPDATA%`: se il render non trova Chrome o FFmpeg pur avendo eseguito `npx os-engine-strumenti`, eseguirlo nello stesso utente e terminale del render oppure impostare `OS_ENGINE_STRUMENTI` sulla stessa cartella.
- `OS_ENGINE_ATTESA_S`: limite predefinito delle chiamate a Chrome (vedi `--attesa`).
- `OS_ENGINE_CHROME`, `OS_ENGINE_FFMPEG`, `OS_ENGINE_FFPROBE`: altri eseguibili (vedi sotto).
- `OS_ENGINE_FFMPEG_MAC_URL`: indirizzo alternativo dell'archivio di FFmpeg per Mac (lo SHA-256 non cambia); `OS_ENGINE_FFMPEG_DAI_SORGENTI=1`: sul Mac compila FFmpeg dai sorgenti invece di scaricarlo (vedi sotto).

## Strumenti esterni: Chrome e FFmpeg

`npm run strumenti` (`render/scarica-strumenti.mjs`) prepara i programmi esterni del motore nella cartella degli strumenti:

- `OS_ENGINE_STRUMENTI`, se impostata;
- altrimenti `~/Library/Caches/os-engine` su Mac e `%LOCALAPPDATA%\os-engine` su Windows.

`os-engine-strumenti` scarica nella stessa cartella anche i [suoni](#suoni) (circa 80 MB; se il download fallisce avvisa e basta). Non finiscono mai nel repository né in `node_modules`. Rieseguire il comando non rifà Chrome e FFmpeg finché le versioni non cambiano; i suoni invece si ricontrollano a ogni esecuzione (SHA-256 di quelli già scaricati, nuovo tentativo per quelli mancanti); `--senza-suoni` li salta.

- **Chrome**: `chrome-headless-shell` 149.0.7790.0 scaricato con `@puppeteer/browsers`, su Mac (Intel e Apple Silicon) e Windows x64.
- **FFmpeg LGPL** (mai GPL, mai `nonfree`, senza x264; l'H.264 lo fa l'encoder del sistema: `h264_videotoolbox` a 1 Mbit/s su Mac (opzione `--mbit`; sui Mac Intel VideoToolbox non ha la qualità costante), `h264_mf` a qualità costante 95 su Windows, dove `-b:v` non ha effetto; in entrambi i casi un fotogramma chiave ogni 2 secondi, colori convertiti con la matrice BT.709 ed etichettati BT.709 nel file, indice `moov` all'inizio per la riproduzione progressiva sul web):
  - **Windows**: zip `-lgpl` già pronto di [BtbN/FFmpeg-Builds](https://github.com/BtbN/FFmpeg-Builds), verificato con lo SHA-256.
  - **Mac** (Intel x64 e Apple arm64): archivio `.tar.xz` già pronto (circa 19 MB) allegato al rilascio `ffmpeg-mac-<versione>` di questo repository, verificato con lo SHA-256 di `ffmpegMacPronto` e scompattato con `/usr/bin/tar` (`render/ffmpeg-mac.mjs`). Non servono gli strumenti di Xcode, pkg-config né Homebrew, e il Mac non mostra finestre: Node e `tar` non mettono l'attributo di quarantena, quindi Gatekeeper non interviene. L'archivio lo produce il workflow `ffmpeg-mac.yml` con la stessa ricetta del ripiego qui sotto (libvpx e LAME statiche, FFmpeg con VideoToolbox, da macOS 12.0). `OS_ENGINE_FFMPEG_MAC_URL` scarica l'archivio da un altro indirizzo (una copia), ma lo SHA-256 resta quello fissato nel file.
  - **Mac, ripiego dai sorgenti**: con `OS_ENGINE_FFMPEG_DAI_SORGENTI=1` FFmpeg si compila sul posto dai sorgenti ufficiali (`render/costruisci-ffmpeg-mac.mjs`; sui Mac Intel prima anche `nasm`). Servono gli strumenti da riga di comando di Xcode (`xcode-select --install`), non Homebrew. Su un Mac Intel richiede circa 10–25 minuti.

Versioni, URL, SHA-256 e opzioni di compilazione sono tutti in `render/versioni-strumenti.json`; la cache della CI dipende da quel file.

Variabili d'ambiente per usare altri eseguibili: `OS_ENGINE_CHROME`, `OS_ENGINE_FFMPEG`, `OS_ENGINE_FFPROBE`. Il motore non prende mai FFmpeg dal PATH e rifiuta un FFmpeg compilato con `--enable-gpl` o `--enable-nonfree`. Solo il confronto SSIM dei test (`test/ssim.mjs`) accetta anche `OS_ENGINE_FFMPEG_TEST` o `ffmpeg` dal PATH.

### Aggiornare FFmpeg per Windows

Si usa un rilascio di **fine mese** di BtbN (`autobuild-AAAA-MM-31-…` o l'ultimo giorno del mese): BtbN cancella gli autobuild giornalieri dopo circa due settimane ma conserva quelli di fine mese (a fine novembre 2026 c'erano ancora tutti quelli da dicembre 2024). Se l'URL non esiste più (il download dà 404) o si vuole aggiornare:

1. scegli un rilascio di fine mese in <https://github.com/BtbN/FFmpeg-Builds/releases> e, al suo interno, lo zip `ffmpeg-n<versione>-win64-lgpl-<ramo>.zip` (non `-gpl`, non `-shared`);
2. leggi lo SHA-256 dell'asset: `gh api repos/BtbN/FFmpeg-Builds/releases/tags/<tag> --jq '.assets[] | select(.name=="<zip>") | .digest'` (oppure scarica lo zip e calcolalo);
3. aggiorna `ffmpegWindows` (`versione`, `rilascio`, `url`, `sha256`) in `render/versioni-strumenti.json` e la riga di FFmpeg in `LICENZE-TERZE-PARTI.md`;
4. esegui i test su Windows (la CI lo fa): il test `FFmpeg LGPL` verifica che `-buildconf` non contenga `--enable-gpl` né `--enable-nonfree`.

### Aggiornare FFmpeg per Mac (archivio già pronto)

La ricetta è `ffmpegMac` di `render/versioni-strumenti.json` (versioni, URL e SHA-256 dei sorgenti di FFmpeg, libvpx, LAME e nasm, opzioni di configure, `macosMinimo`); `ffmpegMacPronto` dice dove sta l'archivio compilato e il suo SHA-256. Per cambiare versione o opzioni:

1. aggiorna `ffmpegMac` (lo SHA-256 di un sorgente si calcola con `shasum -a 256` sull'archivio scaricato) e prova il ripiego in locale: `OS_ENGINE_FFMPEG_DAI_SORGENTI=1 npm run strumenti` e `npm test`;
2. porta `ffmpegMacPronto.versione` e `rilascio` (`ffmpeg-mac-<versione>`, con un suffisso come `-2` se si ricompila la stessa versione) alla nuova versione, con gli URL corrispondenti; il test `versioni-strumenti.json: archivio pronto coerente` controlla che combacino;
3. fai il push del ramo e poi del tag del rilascio, che avvia il workflow `ffmpeg-mac.yml`: `git tag ffmpeg-mac-<versione> && git push origin ffmpeg-mac-<versione>` (con il workflow su `main` si può anche lanciare a mano: `gh workflow run ffmpeg-mac.yml --ref <ramo> -f rilascio=ffmpeg-mac-<versione>`). Compila su `macos-15-intel` e `macos-15` (arm64), controlla che FFmpeg abbia tutto ciò che il motore usa (`sviluppo/pacchetto-ffmpeg-mac.mjs`, elenco `RICHIESTI`) e che giri da macOS 12, lo prova come un cliente (shell senza Homebrew, poi `npm test`) e crea il rilascio con i due archivi, i loro `.sha256` e i sorgenti di FFmpeg, LAME e libvpx (non come «ultimo rilascio»);
4. copia i due SHA-256 (nelle note del rilascio o nei file `.sha256`) in `ffmpegMacPronto.x64.sha256` e `ffmpegMacPronto.arm64.sha256`, aggiorna `LICENZE-TERZE-PARTI.md` ed esegui `npm run strumenti` e `npm test`.

Lanciato a mano senza `-f rilascio=…` il workflow lascia gli archivi solo come artefatti dell'esecuzione, per provarli. In locale lo stesso archivio si fa con `node sviluppo/pacchetto-ffmpeg-mac.mjs --uscita dist` (servono gli strumenti di Xcode).

## Scheda grafica e registro dei render

Su Windows Chrome headless disegna col processore (SwiftShader) se non gli si chiede la scheda. Dalla 0.3.0 ogni render prova da solo, in quest'ordine, la **scheda dedicata**, la **grafica integrata** e infine il **processore**, e tiene il primo gradino in cui Chrome usa davvero una scheda (lo dice il nome WebGL letto dalla pagina). Nessuna misura di velocità: anche una scheda che non fa prima libera il processore. Mac e Linux restano come prima. Il progetto è in `piani/2026-12-02-scheda-grafica-design.md`.

- Il riepilogo del render ha una riga `grafica:` con il nome della grafica usata e il gradino; con `--avanzamento json` lo stesso dato è nel campo `grafica` dell'evento `fine`.
- Con la scheda i pixel sono quasi uguali ma non identici a quelli del processore: la grafica entra nella chiave della cache dei pezzi, così un video non mescola mai pezzi delle due. Dopo l'aggiornamento alla 0.3.0 i pezzi si rifanno una volta.
- `OS_ENGINE_GRAFICA=processore` (o l'opzione `grafica: 'processore'` di `renderVideo` e `renderFotogrammi`) obbliga a usare il processore, per esempio con un driver che dà problemi. Valori ammessi: `auto` (predefinito) e `processore`. Sotto `node --test` il predefinito è `processore`.
- La prova del PC (versione 2) misura processi e schede con la grafica dei render e la salva; se la grafica cambia (driver o scheda nuovi) il riepilogo suggerisce di rifarla con `npx os-engine-strumenti --prova`.
- **Registro dei render**: `registro-render.jsonl` nella cartella degli strumenti (`os-engine-strumenti` stampa dov'è), una riga per render con PC, schede viste da Chrome, gradini provati, grafica usata, processi e schede, tempi ed esito. Non contiene percorsi né nomi di corsi (gli errori sono ripuliti): è il file da farsi mandare da un cliente che ha problemi di render. `profiliRimasti` elenca i profili temporanei di Chrome che il sistema teneva bloccati: il render non li aspetta oltre 2 secondi e li cancella un render successivo. Tiene le ultime 200 righe.

## Stili non validi

Un fotogramma deve dipendere solo dal suo numero, non da quello disegnato prima nella stessa scheda. Chrome però ignora un
valore CSS non valido e tiene il precedente: con una sfocatura che per un attimo diventa negativa (succede con le curve che
superano l'arrivo) nel video compariva un lampo di un fotogramma. Dalla 0.5.1 `render/compila.mjs` corregge in fase di
compilazione la funzione di React che scrive gli stili (`setValueForStyles`): un valore non valido vale come assente. Se una
versione futura di React la cambia, la compilazione si ferma con un errore che lo dice.

## Cattura nel canvas (in prova)

Dalla versione 0.5.0. Un modo più veloce di produrre i video: Chrome disegna la scena in un `<canvas>`
(HTML-in-Canvas) e la codifica in H.264 nella pagina, senza uno screenshot per fotogramma; FFmpeg unisce i pezzi e mixa
l'audio. **Il metodo predefinito resta lo screenshot**: il nuovo si accende con `--cattura canvas`, con l'opzione
`cattura: 'canvas'` di `renderVideo` o con `OS_ENGINE_CATTURA=canvas`. Vale solo per i video, non per `--frame`.

- **Chrome:** serve la versione 157 o successiva. Durante la prova si usa il Google Chrome installato sul computer, senza
  finestra e con un profilo temporaneo; `OS_ENGINE_CHROME_CANVAS` ne indica un altro. Il Chrome 149 del motore non cambia.
- **Profili di Chrome:** su Windows si riusano sempre gli stessi (`<temp>/os-engine/profili-canvas/1`, `2`, …, uno per Chrome
  aperto): dopo un render lungo il sistema non permette di cancellarli, forse per l'antivirus. Si possono cancellare a mano, se ci
  si riesce, quando nessun render è in corso. `OS_ENGINE_CANVAS_RIUSA=0` torna a un profilo nuovo per render, `1` li riusa anche sul Mac.
- **Controllo:** prima del render alcuni fotogrammi (uno ogni 10 s, da 6 a 120) si disegnano nei due modi e si confrontano.
- **Disegno:** di norma alla scheda grafica. Passa da solo al processore se la scena ha il mosso o una sfumatura SVG in un
  piano 3D (con la scheda Chrome 159 può perderla), se manca la scheda o se il controllo trova una differenza.
- **Piani in 3D:** il canvas ignora `backface-visibility: hidden` e l'ordine di profondità di `preserve-3d` (una carta che si
  gira mostrerebbe il retro). Questi fotogrammi si riconoscono uno per uno e si prendono con uno screenshot, dentro lo stesso
  video; il riepilogo dice quanti sono. Non serve se i piani sono paralleli, già in ordine e visti da davanti.
- **Ritorno agli screenshot:** se Chrome non è adatto, se il controllo non torna o se la cattura si rompe, il video si rifà
  da capo col metodo attuale. Il riepilogo, `risultato.cattura` e il registro dei render dicono metodo e motivo.
- **Colori:** all'inizio si codificano dodici tinte note e si rileggono dal flusso. Se Chrome le sbaglia (su Windows usciva una
  gamma piena dichiarata limitata: grigi chiari bianchi) si correggono sulla scheda grafica, altrimenti si passa al disegno al
  processore, altrimenti agli screenshot. `risultato.cattura.colori` dice la via scelta e lo scarto.
- **Controllo del video codificato:** a fine codifica gli stessi fotogrammi di controllo si rileggono dal video e si confrontano
  con gli screenshot (`risultato.cattura.video`): se non tornano, il video si rifà col metodo attuale.
- **Qualità:** sul Mac conta `mbit`; su Windows si lavora a qualità costante (QP 18), come fa già il metodo attuale.
  `OS_ENGINE_CANVAS_QP` (1-51, più basso = più fedele) la cambia su entrambi.
- **Diagnosi:** con `OS_ENGINE_CATTURA_PROVE=<cartella>` un fotogramma rifiutato dal controllo lascia lì le due immagini.
- **Caratteri:** il testo senza un carattere preciso (nessun `fontFamily`, o i soli generici `serif` e `sans-serif`) può uscire diverso dal metodo
  attuale e dall'anteprima, perché i due Chrome hanno un predefinito diverso (sul Mac Times e Times New Roman). Il controllo non lo
  vede: confronta immagini dello stesso Chrome. Con un carattere indicato, di sistema o caricato, i due metodi coincidono.
- **Limiti noti:** il controllo è a campione e una riga di testo chiaro mancante può sfuggirgli. Il testo in prospettiva
  risulta un po' più nitido che negli screenshot.

Misure sul Mac i9-9980HK a 1080p, fase dei fotogrammi (28/12/2026): corso 54 → 90 fps, promo 50 → 110, avatar trasparente
46 → 106, mosso a 12 campioni 0,5 → 2,6. Video interi con l'audio: promo di 2 min 50 s 270 → 86 s, corso di 6 min 24 s
222 → 161 s. Su Windows
(i9-11900H, RTX 3050 Ti) corso 315 → 165 s, tempi veri medi di due render, 0 fotogrammi diversi su 11.511
(`piani/risultati-windows-cattura-tempi.md`). Lì il mosso torna agli screenshot e il promo è da misurare.

`node sviluppo/confronto-catture.mjs <ingresso> <composizione> <cartella>` rende lo stesso video nei due modi e scrive tempi,
peso e SSIM in `confronto.json`.

## Test

```
npm test
OS_ENGINE_PESANTI=1 npm run test:pesanti   # anche i render completi e il Drone col mosso, un file alla volta
```

In CI i test girano su Windows a ogni push su `main` e a ogni pull request; sul Mac solo sui tag di rilascio (`v*`) e sui lanci a mano, perché lo sviluppo avviene già sul Mac e i runner Mac di GitHub restano spesso in coda. Lancio a mano, su tutti e due i sistemi: `gh workflow run test.yml --ref main` (aggiungere `-f pesanti=true` per l'esecuzione pesante).

Il confronto tra cartelle di fotogrammi è in `test/ssim.mjs` (`confrontaCartelle`, `soglia`); i riferimenti sono in `test/riferimenti/` (vedi il suo LEGGIMI). `test/strumenti.test.mjs` verifica Chrome, FFmpeg LGPL, l'encoder H.264 e la pulizia dei Chrome orfani.

I test pesanti del banco (`test/banco/`) vanno eseguiti un file alla volta (`--test-concurrency=1`, come fa `test:pesanti`): preparano e cancellano le stesse copie di lavoro.

## Banco di prova (sviluppo)

Misura se una modifica rende il render più veloce o più lento, sullo stesso computer (Mac o PC), confrontando la cartella di lavoro attuale («dopo») con una versione git di riferimento («prima»). Non fa parte del pacchetto npm.

```
npm run banco -- --contro <tag|commit|ramo> [--giri N] [--processi N] [--schede N] [--predefiniti]
                 [--solo paper,icone,drone] [--corso <descrittore.json>]
npm run banco -- --pulisci
```

- `--contro` (obbligatorio): la versione di riferimento, per esempio `v0.1.3` o `main`. Il «dopo» è sempre la cartella attuale, con le modifiche non committate.
- `--giri` (predefinito 3): quante volte gira ciascuna versione per scena. Per confermare un effetto piccolo si alzano.
- `--processi`, `--schede`: valgono per tutte e due le versioni; servono a simulare un PC modesto (`--processi 1 --schede 2`). Senza, il banco usa `--schede 4 --processi 1` per entrambe.
- `--predefiniti`: il banco non passa né `--schede` né `--processi`, e ogni versione usa i suoi predefiniti (le versioni vecchie 4 × 1, quelle nuove la [configurazione del PC](#configurazione-del-pc) o la stima). Serve a misurare quello che vede chi usa il motore senza opzioni; non va con `--schede`/`--processi`. I valori usati dal «dopo» finiscono nel file dei risultati (`parallelo` di ogni giro).
- `--solo`: limita le scene, per prove veloci.
- `--corso`: aggiunge un caso reale esterno al motore (vedi sotto).
- `--pulisci`: rimuove le copie di lavoro delle versioni di riferimento.

**Come gira.** La versione di riferimento viene estratta in una copia di lavoro git nella cartella temporanea di sistema (`os-engine-banco/<commit>`) e installata con `npm ci`; la copia si riusa nei banchi successivi. Un giro di riscaldamento su paper viene scartato. Poi, per ogni scena, i giri si alternano (prima/dopo, poi dopo/prima) e ogni render è un processo a sé, cronometrato da fuori: il tempo comprende compilazione e avvio di Chrome. Le scene sono sempre quelle della cartella attuale, per tutte e due le versioni. Prima dei giri il banco stampa una stima della durata.

| Scena | Cosa rappresenta | Come si misura |
|---|---|---|
| paper | slide semplice (55 fotogrammi) | video completo |
| icone | testo e grafica (170 fotogrammi) | video completo |
| drone f0-9 | movimento e mosso | primi 10 fotogrammi, in PNG (`--frame`: il mosso nei video, in JPEG, non è misurato qui) |

**Come leggere il verdetto.** Per ogni giro si calcola il rapporto `dopo / prima` (sotto 1 = più veloce).

- **più veloce**: tutti i rapporti sotto 1 e mediana ≤ 0,97;
- **più lento**: tutti sopra 1 e mediana ≥ 1,03;
- **non distinguibile**: tutto il resto. Con 3 giri è severo di proposito: sotto il 3%, o con giri discordi, il banco non si pronuncia.
- **non distinguibile (rumore)**: i rapporti indicherebbero un verdetto, ma una delle due versioni varia tra i propri giri almeno quanto l'effetto misurato (tempo massimo / minimo − 1), quindi il rumore della macchina basta a spiegarlo. Il banco lo segnala con un avviso: chiudere gli altri programmi e ripetere.

Sotto la tabella ci sono la **fedeltà** (SSIM medio e minimo contro i riferimenti di `test/riferimenti/`, misurata sul primo giro), il **peso** degli MP4 e il tempo medio di uno screenshot. La fedeltà del video va letta solo come confronto prima/dopo: il video compresso sta sempre sotto le soglie dei test, pensate per i PNG. Il banco stampa un **AVVISO** se il «dopo» perde più di 0,0005 di SSIM medio, se il drone scende sotto la soglia della piattaforma, o se le due versioni codificano in modo diverso (per esempio contro la v0.1.2, che sul Mac usa 10 Mbit/s invece di 1): in quel caso tempo di codifica, peso e fedeltà ne risentono. Gli avvisi non cambiano il verdetto.

Tutti i dati, comprese le misure per fase di ogni giro e lo stato della macchina, finiscono in `banco/risultati/AAAA-MM-GG-HHMM-<sistema>-<architettura>.json` (ignorata da git).

Codici d'uscita: 0 finito (un render fallito compare come errore nella riga della sua scena, senza verdetto), 1 errore nella preparazione della versione di riferimento o opzione che una delle due versioni non ha, 2 opzioni sbagliate, 130/143 interrotto (Ctrl+C o SIGTERM: i giri completati vengono salvati segnati come interrotti, senza verdetti).

**Caso reale (`--corso`).** Un file JSON descrive una scena esterna, misurata in PNG sull'intervallo di fotogrammi indicato. I percorsi relativi partono dalla cartella del descrittore. Esempio per il tratto più pesante del corso elite (3:00-3:20):

```json
{
  "nome": "elite-20s",
  "ingresso": "/percorso/videocorsi/src/index.ts",
  "composizione": "Video",
  "publicDir": "/percorso/videocorsi/corsi/elite-aziende/public",
  "fotogrammi": [5400, 5999]
}
```

Il corso deve essere attivo in videocorsi (`src/attivo`), come per il render normale. Per questa scena non c'è riferimento: si confrontano i tempi e la fedeltà del «dopo» contro il «prima».

**Consigli.** Computer collegato alla corrente, altri programmi chiusi; la prova `--contro HEAD` senza modifiche (prima e dopo identici) deve dare «non distinguibile» ovunque ed è il modo per vedere quanto è rumorosa la macchina.

Licenze dei componenti esterni: `LICENZE-TERZE-PARTI.md`.

Il piano di lavoro è in `piani/2026-11-30-motore-autonomo.md`.
