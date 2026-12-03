# FFmpeg già pronto per Mac (3 dicembre 2026)

## Perché

Sul Mac `os-engine-strumenti` compilava FFmpeg dai sorgenti: servivano gli strumenti di Xcode (`xcode-select --install`, con la finestra di Apple) e `pkg-config` (solo con Homebrew), e su un Mac Intel ci volevano 10–25 minuti. Su un Mac «da cliente» (`PATH=/usr/bin:/bin`) si fermava con «pkg-config not found». Il prodotto 1.0 non deve mostrare finestre di sistema né chiedere installazioni a mano.

## Decisione

Fonte (approvata da Riccardo il 3/12): **compiliamo noi** in GitHub Actions, con la stessa ricetta di `render/costruisci-ffmpeg-mac.mjs` (LGPL-2.1-or-later, `--disable-gpl --disable-nonfree`, libvpx e LAME statiche, VideoToolbox), su `macos-15-intel` (x64) e `macos-15` (arm64), e alleghiamo gli archivi a un rilascio `ffmpeg-mac-<versione>` di os-engine insieme ai sorgenti. Build LGPL di terzi per Mac con libvpx e LAME non ne esistono con licenza e provenienza chiare: BtbN fa solo Windows e Linux, evermeet e simili sono GPL (x264).

Funzioni richieste (codice e test): encoder `h264_videotoolbox`, `libmp3lame`, `libvpx-vp9`, `aac`, `png`, `mjpeg`, `mpeg4`; decoder `libvpx-vp9` (alfa); filtri `scale`, `format`, `setparams`, `overlay`, `concat`, `ssim`, `drawbox`, `amix`, `adelay`, `apad`, `atrim`, `aresample`, `color`, `testsrc`, `sine`; bsf `h264_metadata`; `lavfi`; muxer/demuxer `concat`, `image2pipe`, mp4/mov, webm/matroska, mp3, wav, rawvideo, null. Sono le stesse della compilazione di prima; `sviluppo/pacchetto-ffmpeg-mac.mjs` le controlla una per una (`RICHIESTI`) prima di fare l'archivio.

## Com'è fatto

- `render/versioni-strumenti.json`: `ffmpegMacPronto` (versione, rilascio, URL e SHA-256 per `x64` e `arm64`); `ffmpegMac.macosMinimo` = `12.0`.
- `render/ffmpeg-mac.mjs`: `sceltaFfmpegMac` (scarica, oppure compila con `OS_ENGINE_FFMPEG_DAI_SORGENTI=1`; `OS_ENGINE_FFMPEG_MAC_URL` cambia l'URL ma non lo SHA-256) e `scaricaFfmpegMac` (download verificato, `/usr/bin/tar -xJf`, controllo di `bin/ffmpeg` e `bin/ffprobe`, `chmod 755`, sostituzione della cartella solo ad archivio buono).
- `render/strumenti.mjs` `scaricaVerificato`: errori leggibili per server irraggiungibile (con la causa: ECONNREFUSED, ENOTFOUND…), 404, download interrotto, SHA-256 diverso («corrotto o diverso da quello atteso»).
- `render/costruisci-ffmpeg-mac.mjs`: `MACOSX_DEPLOYMENT_TARGET` e controllo del `minos` dell'eseguibile. **Scoperta**: l'FFmpeg compilato fin qui su questo Mac richiedeva macOS **15.0** (la versione della macchina che compila), quindi un archivio senza questa correzione non sarebbe partito sui Mac dei clienti con macOS 12–14.
- `sviluppo/pacchetto-ffmpeg-mac.mjs`: compila, controlla funzioni e macOS minimo, scrive `SORGENTI.md` e crea `ffmpeg-<v>-macos-<arch>.tar.xz` (senza metadati del Mac) con il `.sha256`.
- `.github/workflows/ffmpeg-mac.yml` (solo a mano): compila le due architetture, prova l'archivio come un cliente (`env -i`, PATH con solo Node, `/usr/bin`, `/bin`) e poi `npm test`; con `-f rilascio=…` crea il rilascio (non «latest») con archivi, `.sha256` e sorgenti di FFmpeg, LAME e libvpx verificati.
- Test: `test/ffmpeg-mac.test.mjs` (8 test: scelta, coerenza del JSON, download ed estrazione con permessi e senza quarantena, SHA-256 diverso, 404, server irraggiungibile, archivio rotto o incompleto).

## Misure (Mac Intel di sviluppo, macOS 15, x64)

| Cosa | Valore |
|---|---|
| Compilazione dell'archivio (`pacchetto-ffmpeg-mac.mjs`) | 11,8 min (730 s) |
| Archivio `ffmpeg-9.0.3-macos-x64.tar.xz` | 18,0 MB |
| `ffmpeg` + `ffprobe` scompattati | 53,6 MB (cartella con licenze 55 MB) |
| macOS minimo di ffmpeg e ffprobe | 12.0 |
| SHA-256 della build locale (provvisorio, da sostituire con quello del workflow) | `a05ef7dc4805ed64302112dded1ba9df5e57d562302648217382df6696591dcf` |

### Prova «da cliente» (3/12)

Shell `env -i` con `PATH=/usr/local/Cellar/node/23.11.0/bin:/usr/bin:/bin` (solo la cartella di Node: niente `/usr/local/bin`, dove su questo Mac c'è `pkg-config`), `HOME` temporanea vuota, `DEVELOPER_DIR=/nonesiste` (qualsiasi uso degli strumenti di Xcode sarebbe fallito). `pkg-config` e `brew` assenti. os-engine installato da un `.tar.gz` di `git archive` del ramo (come l'archivio del tag di GitHub); archivio FFmpeg servito da un server locale con `OS_ENGINE_FFMPEG_MAC_URL` e lo SHA-256 fissato nel JSON.

| Passo | Tempo |
|---|---|
| `npm install` (os-engine, react, react-dom) | 32 s |
| `npx os-engine-strumenti` completo (Chrome, FFmpeg, suoni 80 MB, prova del PC ~90 s) | 103 s, «pronto.» |
| render di prova 1280×720, 90 fotogrammi, clip VP9 con alfa + audio MP3 | 12 s (fotogrammi 8,1 s) |

Esito: FFmpeg con `--disable-gpl --disable-nonfree`; nessun attributo `com.apple.quarantine` (c'è solo `com.apple.provenance`, che macOS 15 mette ai file creati dai processi e che Gatekeeper non blocca); prova del PC fatta (4 processi Chrome × 8 schede); `out.mp4` H.264 1280×720 yuv420p bt709 + AAC 48 kHz, 3,0 s, 236 KB; pixel della clip con alfa giallo (251,249,0) sopra lo sfondo rosso (226,4,19): libvpx-vp9 decodifica l'alfa.

Poi `npm test` nel repository con l'FFmpeg scaricato: 233 test, 224 passati, 0 falliti, 9 saltati (pesanti e solo Windows).

Nota a margine: l'archivio `git archive` del repository pesa 361 MB (riferimenti dei test, scene): è quello che la skill scarica dall'URL del tag. Da valutare a parte (non fa parte di questo lavoro).

## Da fare per pubblicare (serve il sì di Riccardo)

1. Push del ramo `ffmpeg-mac-pronto`.
2. `gh workflow run ffmpeg-mac.yml --ref ffmpeg-mac-pronto -f rilascio=ffmpeg-mac-9.0.3`: compila x64 e arm64, prova da cliente e `npm test` su entrambi, crea il rilascio `ffmpeg-mac-9.0.3` (non «latest») con gli archivi e i sorgenti. arm64 è verificato solo qui.
3. Copiare i due SHA-256 del rilascio in `ffmpegMacPronto.x64.sha256` e `ffmpegMacPronto.arm64.sha256` (sostituisce quello provvisorio della build locale), versione 0.4.0 in `package.json` e `package-lock.json`, commit.
4. Merge su `main` (la CI Windows gira al push), tag `v0.4.0` (la CI Mac gira sul tag e scarica l'archivio dal rilascio).
5. Nella skill videocorsi: URL del motore `…/archive/refs/tags/v0.4.0.tar.gz` in `skill/videocorsi/skill.json`.
