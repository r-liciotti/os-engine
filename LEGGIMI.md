# os-engine

Motore autonomo di rendering video (tempo, render) per i videocorsi Overside. Sostituisce Remotion: i fotogrammi che produce vengono confrontati con riferimenti prodotti da Remotion tramite SSIM.

Repository pubblica, tutti i diritti riservati (`UNLICENSED`), senza alcun materiale dei clienti.

## Installazione

Richiede Node.js 23.6 o successivo (la CI usa Node 24).

```
npm install
npm run strumenti
```

Nei progetti che usano os-engine come dipendenza, al posto di `npm run strumenti` si esegue `npx os-engine-strumenti`.

## Strumenti esterni: Chrome e FFmpeg

`npm run strumenti` (`render/scarica-strumenti.mjs`) prepara i programmi esterni del motore nella cartella degli strumenti:

- `OS_ENGINE_STRUMENTI`, se impostata;
- altrimenti `~/Library/Caches/os-engine` su Mac e `%LOCALAPPDATA%\os-engine` su Windows.

Non finiscono mai nel repository né in `node_modules`. Rieseguire il comando non rifà nulla finché le versioni non cambiano.

- **Chrome**: `chrome-headless-shell` 149.0.7790.0 scaricato con `@puppeteer/browsers`, su Mac (Intel e Apple Silicon) e Windows x64.
- **FFmpeg LGPL** (mai GPL, mai `nonfree`, senza x264; l'H.264 lo fa l'encoder del sistema: `h264_videotoolbox` a 10 Mbit/s su Mac, `h264_mf` a qualità costante 95 su Windows, dove `-b:v` non ha effetto; in entrambi i casi un fotogramma chiave ogni 2 secondi, colori convertiti con la matrice BT.709 ed etichettati BT.709 nel file, indice `moov` all'inizio per la riproduzione progressiva sul web):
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
```

Il confronto tra cartelle di fotogrammi è in `test/ssim.mjs` (`confrontaCartelle`, `soglia`); i riferimenti sono in `test/riferimenti/` (vedi il suo LEGGIMI). `test/strumenti.test.mjs` verifica Chrome, FFmpeg LGPL, l'encoder H.264 e la pulizia dei Chrome orfani.

Licenze dei componenti esterni: `LICENZE-TERZE-PARTI.md`.

Il piano di lavoro è in `piani/2026-11-30-motore-autonomo.md`.
