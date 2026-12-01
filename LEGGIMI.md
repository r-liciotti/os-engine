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

## Uso

### Riga di comando

```
os-engine-render <ingresso> <composizione> <uscita> [--props json] [--public-dir d] [--scala 0.5]
                 [--frame a,b,c] [--schede N] [--processi N] [--attesa secondi] [--mbit N] [--avanzamento json]
```

- `<ingresso>` è il file delle scene che chiama `registerRoot`, `<composizione>` l'`id` di una `<Composition>`.
- Senza `--frame` scrive il video MP4 `<uscita>`; con `--frame` `<uscita>` è la cartella dei PNG `fNNNNN.png`.
- `--public-dir`: la cartella delle risorse di `staticFile()`; se manca, `public/` della cartella corrente.
- `--schede` (predefinito 4) e `--processi` (predefinito 1): schede di Chrome che disegnano in parallelo e processi Chrome su cui sono distribuite.
- `--attesa`: limite, in secondi, di ogni chiamata a Chrome, screenshot compreso. Predefinito `OS_ENGINE_ATTESA_S`, altrimenti 300. Alzarlo se più render girano insieme su un computer lento.
- `--mbit`: bitrate del video sul Mac, in Mbit/s (predefinito 1). Basta per slide, testi e avatar (il corso elite dei videocorsi pesa come su Windows e si vede uguale a quello a 10 Mbit/s); per video con molto movimento continuo (riprese, movimenti di camera, particelle) alzarlo, per esempio a 6-10. Su Windows non conta: l'encoder lavora a qualità costante e si adatta da solo.
- `--avanzamento json`: righe JSON su stdout (`{"tipo":"avanzamento",…}`, poi `{"tipo":"fine",…}`) al posto della barra su stderr.
- Codici d'uscita: 0 riuscito, 1 errore, 2 argomenti sbagliati, 130/143 interrotto (Ctrl+C / SIGTERM).

### Libreria

```js
import { renderVideo, renderFotogrammi } from 'os-engine/render';
import { avviaAnteprima } from 'os-engine/anteprima';

await renderVideo({ ingresso, composizione, uscita, props, publicDir, scala, schede, processi, attesaS, mbit, suAvanzamento });
await renderFotogrammi({ ingresso, composizione, fotogrammi: [0, 30], cartella, props, publicDir, scala, schede, processi, attesaS, suAvanzamento });
const { url, chiudi } = await avviaAnteprima({ ingresso, composizione, publicDir, props });
```

- `suAvanzamento({ fatti, totale, percentuale, trascorsoS, restanteS, campioni })` viene chiamata la prima volta solo dopo la compilazione e il caricamento della pagina, poi a ogni fotogramma.
- `attesaS` come `--attesa`, `mbit` (solo `renderVideo`) come `--mbit`.
- Altri moduli: `os-engine/strumenti`, `os-engine/chrome`, `os-engine/ffmpeg` (`ffmpeg()`, `durataAudio()`), `os-engine/compila`, `os-engine/strumenti-test` (confronto SSIM, solo per i test).

### File di uscita

Il video si scrive in `<nome>.parziale<est>` (per esempio `corso.parziale.mp4`) e, se ci sono tracce audio, in `<nome>.parziale-audio<est>`; prende il nome definitivo solo a fine render. Un render interrotto normalmente cancella i parziali; un kill brusco (processo terminato a forza) può lasciarli: si possono cancellare, e il render successivo con la stessa uscita li sovrascrive.

Il video è H.264 yuv420p con colori BT.709 (etichettati nel file), un fotogramma chiave ogni 2 secondi e l'indice `moov` all'inizio; l'audio è AAC 192 kbit/s.

### Video nelle scene

Prima del render i fotogrammi di ogni video di `public/` si estraggono una volta, accanto al file: `<video>.frames/` (JPEG a 30 fps) e, per i video con canale alfa, `<video>.frames-alfa/` (PNG). Su un video avatar sono centinaia di MB: meglio tenere i progetti fuori da cartelle sincronizzate (OneDrive), che rallentano e bloccano i file.

### Audio

Ogni `<Audio src>` disegnato almeno una volta diventa una traccia del mixaggio finale, che parte dall'inizio della `Sequence` che lo contiene (`from`, anche negativo: taglia l'inizio del file) e da `startFrom` nel file.

- `volume` è ignorato: le tracce si mixano al volume originale, senza normalizzazione.
- La fine di una `Sequence` non taglia l'audio: la traccia suona fino alla fine del file (o del video).
- Tracce identiche (stesso `src`, inizio e `startFrom`) si mixano una volta sola.

### API di Remotion disponibile

Le scene importano da `remotion` (e `@remotion/motion-blur`), che il bundler reindirizza a `tempo/index.tsx`. Esiste solo questo sottoinsieme:

`Composition`, `registerRoot`, `useCurrentFrame`, `useVideoConfig`, `Sequence`, `Freeze`, `AbsoluteFill`, `Img`, `staticFile`, `OffthreadVideo` (e `Video`, stesso componente), `Audio`, `interpolate`, `interpolateColors`, `spring`, `Easing`, `CameraMotionBlur` (da `@remotion/motion-blur`). Il resto dell'API di Remotion (`Series`, `Loop`, `random`, `delayRender`, …) non c'è e fa fallire la compilazione.

### Variabili d'ambiente

- `OS_ENGINE_STRUMENTI`: cartella degli strumenti (vedi sotto). Su Windows le app impacchettate MSIX, come Claude desktop, vedono un'altra `%LOCALAPPDATA%`: se il render non trova Chrome o FFmpeg pur avendo eseguito `npx os-engine-strumenti`, eseguirlo nello stesso utente e terminale del render oppure impostare `OS_ENGINE_STRUMENTI` sulla stessa cartella.
- `OS_ENGINE_ATTESA_S`: limite predefinito delle chiamate a Chrome (vedi `--attesa`).
- `OS_ENGINE_CHROME`, `OS_ENGINE_FFMPEG`, `OS_ENGINE_FFPROBE`: altri eseguibili (vedi sotto).

## Strumenti esterni: Chrome e FFmpeg

`npm run strumenti` (`render/scarica-strumenti.mjs`) prepara i programmi esterni del motore nella cartella degli strumenti:

- `OS_ENGINE_STRUMENTI`, se impostata;
- altrimenti `~/Library/Caches/os-engine` su Mac e `%LOCALAPPDATA%\os-engine` su Windows.

Non finiscono mai nel repository né in `node_modules`. Rieseguire il comando non rifà nulla finché le versioni non cambiano.

- **Chrome**: `chrome-headless-shell` 149.0.7790.0 scaricato con `@puppeteer/browsers`, su Mac (Intel e Apple Silicon) e Windows x64.
- **FFmpeg LGPL** (mai GPL, mai `nonfree`, senza x264; l'H.264 lo fa l'encoder del sistema: `h264_videotoolbox` a 1 Mbit/s su Mac (opzione `--mbit`; sui Mac Intel VideoToolbox non ha la qualità costante), `h264_mf` a qualità costante 95 su Windows, dove `-b:v` non ha effetto; in entrambi i casi un fotogramma chiave ogni 2 secondi, colori convertiti con la matrice BT.709 ed etichettati BT.709 nel file, indice `moov` all'inizio per la riproduzione progressiva sul web):
  - **Windows**: zip `-lgpl` già pronto di [BtbN/FFmpeg-Builds](https://github.com/BtbN/FFmpeg-Builds), verificato con lo SHA-256.
  - **Mac**: compilato dai sorgenti ufficiali (`render/costruisci-ffmpeg-mac.mjs`): libvpx e LAME (encoder MP3) statiche e FFmpeg con VideoToolbox; sui Mac Intel prima anche `nasm`. Servono gli strumenti da riga di comando di Xcode (`xcode-select --install`), non Homebrew. Su un Mac Intel richiede circa 20–25 minuti, una volta sola.

Versioni, URL, SHA-256 e opzioni di compilazione sono tutti in `render/versioni-strumenti.json`; la cache della CI dipende da quel file.

Variabili d'ambiente per usare altri eseguibili: `OS_ENGINE_CHROME`, `OS_ENGINE_FFMPEG`, `OS_ENGINE_FFPROBE`. Il motore non prende mai FFmpeg dal PATH e rifiuta un FFmpeg compilato con `--enable-gpl` o `--enable-nonfree`. Solo il confronto SSIM dei test (`test/ssim.mjs`) accetta anche `OS_ENGINE_FFMPEG_TEST` o `ffmpeg` dal PATH.

### Aggiornare FFmpeg per Windows

Si usa un rilascio di **fine mese** di BtbN (`autobuild-AAAA-MM-31-…` o l'ultimo giorno del mese): BtbN cancella gli autobuild giornalieri dopo circa due settimane ma conserva quelli di fine mese (a fine novembre 2026 c'erano ancora tutti quelli da dicembre 2024). Se l'URL non esiste più (il download dà 404) o si vuole aggiornare:

1. scegli un rilascio di fine mese in <https://github.com/BtbN/FFmpeg-Builds/releases> e, al suo interno, lo zip `ffmpeg-n<versione>-win64-lgpl-<ramo>.zip` (non `-gpl`, non `-shared`);
2. leggi lo SHA-256 dell'asset: `gh api repos/BtbN/FFmpeg-Builds/releases/tags/<tag> --jq '.assets[] | select(.name=="<zip>") | .digest'` (oppure scarica lo zip e calcolalo);
3. aggiorna `ffmpegWindows` (`versione`, `rilascio`, `url`, `sha256`) in `render/versioni-strumenti.json` e la riga di FFmpeg in `LICENZE-TERZE-PARTI.md`;
4. esegui i test su Windows (la CI lo fa): il test `FFmpeg LGPL` verifica che `-buildconf` non contenga `--enable-gpl` né `--enable-nonfree`.

### Aggiornare FFmpeg, libvpx, LAME o nasm per Mac

Aggiorna `versione`, `url` e `sha256` in `ffmpegMac` di `render/versioni-strumenti.json` (lo SHA-256 si calcola con `shasum -a 256` sull'archivio scaricato), poi `npm run strumenti` e `npm test`.

## Test

```
npm test
OS_ENGINE_PESANTI=1 npm run test:pesanti   # anche i render completi e il Drone col mosso, un file alla volta
```

In CI: `gh workflow run test.yml --ref main -f pesanti=true` per l'esecuzione pesante.

Il confronto tra cartelle di fotogrammi è in `test/ssim.mjs` (`confrontaCartelle`, `soglia`); i riferimenti sono in `test/riferimenti/` (vedi il suo LEGGIMI). `test/strumenti.test.mjs` verifica Chrome, FFmpeg LGPL, l'encoder H.264 e la pulizia dei Chrome orfani.

Licenze dei componenti esterni: `LICENZE-TERZE-PARTI.md`.

Il piano di lavoro è in `piani/2026-11-30-motore-autonomo.md`.
