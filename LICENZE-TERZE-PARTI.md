# Licenze di terze parti

Il pacchetto os-engine non contiene i programmi esterni che usa: Chrome e FFmpeg vengono scaricati sul computer dell'utente da `npx os-engine-strumenti`. Chrome e FFmpeg per Windows vengono dalle fonti ufficiali; **FFmpeg per Mac viene da un rilascio di questo repository** (`ffmpeg-mac-<versione>`): è l'unico componente di terze parti che os-engine compila e **ridistribuisce** (vedi sotto). FFmpeg (zip di Windows e archivi per Mac) si verifica con lo SHA-256 annotato in `render/versioni-strumenti.json`, come i sorgenti di FFmpeg, libvpx, LAME e nasm usati per compilarlo; Chrome si scarica in HTTPS dallo spazio di Chrome for Testing di Google con `@puppeteer/browsers`, senza un hash fissato (né `versioni-strumenti.json` né `@puppeteer/browsers` ne verificano uno). Finiscono nella cartella degli strumenti (`OS_ENGINE_STRUMENTI`, altrimenti `~/Library/Caches/os-engine` su Mac e `%LOCALAPPDATA%\os-engine` su Windows), mai nel repository né in `node_modules`.

## FFmpeg per Mac ridistribuito da os-engine

- **Cosa**: due archivi `ffmpeg-<versione>-macos-x64.tar.xz` e `ffmpeg-<versione>-macos-arm64.tar.xz`, allegati al rilascio `ffmpeg-mac-<versione>` di <https://github.com/r-liciotti/os-engine>. Ognuno contiene gli eseguibili `ffmpeg` e `ffprobe`, i testi delle licenze (`LICENSE.md`, `COPYING.LGPLv2.1`, `LICENSE-libvpx`, `PATENTS-libvpx`, `COPYING-lame`, `LICENSE-lame`) e `SORGENTI.md` con versioni, URL e SHA-256 dei sorgenti, opzioni di compilazione e l'esecuzione di GitHub Actions che l'ha prodotto.
- **Licenza**: FFmpeg **LGPL-2.1-or-later** (`--disable-gpl --disable-nonfree`, senza `--enable-version3`: nessun componente GPL, niente x264), con collegate staticamente libvpx (BSD-3-Clause più la concessione di brevetti di Google) e LAME (LGPL-2.0-or-later). FFmpeg e LAME sono **senza modifiche**.
- **Sorgente**: gli archivi ufficiali dei sorgenti, esattamente quelli compilati, sono allegati allo **stesso rilascio** (`sorgenti-ffmpeg-<versione>.tar.xz`, `sorgenti-lame-<versione>.tar.gz`, `sorgenti-libvpx-<versione>.tar.gz`), oltre che agli indirizzi ufficiali in tabella. La ricetta di compilazione (script e opzioni) è in questo repository: `render/costruisci-ffmpeg-mac.mjs`, `render/versioni-strumenti.json` (`ffmpegMac`), `sviluppo/pacchetto-ffmpeg-mac.mjs`, `.github/workflows/ffmpeg-mac.yml`. Chi lo riceve può ricompilarlo con `OS_ENGINE_FFMPEG_DAI_SORGENTI=1 npx os-engine-strumenti` o sostituirlo con un proprio FFmpeg (`OS_ENGINE_FFMPEG`, `OS_ENGINE_FFPROBE`): il motore usa eseguibili separati, non collega le librerie di FFmpeg.
- **Come si usa**: os-engine esegue `ffmpeg` e `ffprobe` come programmi separati (nessun collegamento a librerie nel codice del motore).

Lo stesso comando scarica anche i suoni elencati in `catalogo/suoni.json` (effetti e brani di [Mixkit](https://mixkit.co/)): in quel file ogni suono porta il proprio indirizzo, la licenza (Mixkit Sound Effects Free License per gli effetti, Mixkit Stock Music Free License per i brani) e lo SHA-256. I file `.mp3` si scaricano nella cartella degli strumenti (`suoni/`), non sono nel repository né in `node_modules` e os-engine non li ridistribuisce. Le condizioni d'uso restano quelle di Mixkit (<https://mixkit.co/license/>), da verificare prima di usarli in un prodotto.

## Programmi esterni

| Componente | Versione | Licenza | Dove si usa | Sorgente |
|---|---|---|---|---|
| Chrome for Testing, `chrome-headless-shell` | 149.0.7790.0 | Chromium: BSD-3-Clause, più le licenze dei componenti di terze parti elencate in `LICENSE.headless_shell` accanto all'eseguibile | Mac (x64, arm64), Windows x64 | <https://googlechromelabs.github.io/chrome-for-testing/>, <https://source.chromium.org/chromium> |
| FFmpeg (Mac) | 9.0.3 | **LGPL-2.1-or-later** (compilato con `--disable-gpl --disable-nonfree`, senza `--enable-version3`) | Mac (x64, arm64, da macOS 12), eseguibili separati `ffmpeg` e `ffprobe`; compilato e ridistribuito da os-engine (rilascio `ffmpeg-mac-9.0.3`) | <https://ffmpeg.org/releases/ffmpeg-9.0.3.tar.xz>, copia nel rilascio `ffmpeg-mac-9.0.3` |
| libvpx (Mac, collegata staticamente in FFmpeg) | 1.17.0 | BSD-3-Clause, più la concessione di brevetti di Google (`PATENTS`) | Mac, dentro FFmpeg (decoder `libvpx-vp9`) | <https://github.com/webmproject/libvpx/tree/v1.17.0> |
| LAME (Mac, collegata staticamente in FFmpeg) | 4.0 | LGPL-2.0-or-later (GNU Library General Public License v2) | Mac, dentro FFmpeg (encoder `libmp3lame`, MP3 della voce per HeyGen) | <https://downloads.sourceforge.net/project/lame/lame/4.0/lame-4.0.tar.gz>, <https://lame.sourceforge.io/> |
| nasm | 3.02 | BSD-2-Clause | Solo per compilare FFmpeg per Mac Intel (nel workflow o nel ripiego dai sorgenti): non è collegato né incluso negli archivi, né usato dal motore | <https://www.nasm.us/pub/nasm/releasebuilds/3.02/> |
| FFmpeg (Windows), build `-lgpl` di BtbN/FFmpeg-Builds | n9.0.2-39-g7adfbe40dc (rilascio `autobuild-2026-10-31-12-59`) | **LGPL-3.0-or-later** (compilato con `--enable-version3`, senza `--enable-gpl` né `--enable-nonfree`) | Windows x64, eseguibili separati `ffmpeg.exe` e `ffprobe.exe` | FFmpeg al commit `7adfbe40dc` (ramo 9.0), script di compilazione <https://github.com/BtbN/FFmpeg-Builds> |

Note:

- I testi delle licenze di FFmpeg restano accanto agli eseguibili: su Mac `LICENSE.md`, `COPYING.LGPLv2.1`, `LICENSE-libvpx`, `PATENTS-libvpx`, `COPYING-lame` e `LICENSE-lame` in `<cartella strumenti>/ffmpeg/`; su Windows `LICENSE.txt` dello zip in `<cartella strumenti>/ffmpeg/`.
- La build Windows di BtbN include staticamente altre librerie libere compatibili con la LGPL (tra le altre libaom, dav1d, libvpx, libopus, libwebp, libmp3lame, opencore-amr, openh264, freetype, harfbuzz, libass, libxml2, zlib): l'elenco completo è nella riga `configuration` di `ffmpeg -buildconf`. Il motore usa di questa build solo encoder e filtri nativi di FFmpeg, `h264_mf` (Media Foundation di Windows), `libvpx-vp9` e `libmp3lame` (LAME, LGPL).
- H.264: FFmpeg è senza x264. Il video lo codifica l'encoder del sistema operativo (`h264_videotoolbox` su Mac, `h264_mf` su Windows). La copertura dei brevetti H.264 tramite la licenza del sistema operativo va confermata da un legale prima della vendita (decisione D1 del piano).
- Chrome for Testing è un binario di Google: il file `ABOUT` accanto all'eseguibile rimanda ai Termini di servizio di Google Chrome. Va confermato da un legale prima della vendita che l'uso nel prodotto sia compatibile.
- `os-engine` controlla a ogni processo (`verificaLicenzaFfmpeg`) che l'FFmpeg usato non sia compilato con `--enable-gpl` o `--enable-nonfree` e rifiuta di usarlo altrimenti.

## Pacchetti npm

Dipendenze (installate con os-engine):

| Pacchetto | Versione | Licenza |
|---|---|---|
| `@puppeteer/browsers` | 3.3.0 | Apache-2.0 |
| `esbuild` (con `@esbuild/<sistema>`) | 0.28.1 | MIT |
| dipendenze indirette di `@puppeteer/browsers`: `yargs`, `modern-tar`, `cliui`, `y18n`, `yargs-parser`, `escalade`, `get-caller-file`, `string-width`, `strip-ansi`, `ansi-regex`, `ansi-styles`, `wrap-ansi`, `emoji-regex`, `get-east-asian-width` | (da `package-lock.json`) | MIT o ISC |

Catalogo (`catalogo/`, distribuito con il pacchetto): le schede di movimento e le demo di video-shotcraft di Wei Yihao (<https://github.com/Vincentwei1021/video-shotcraft>), licenza Apache-2.0 (testo in `catalogo/LICENSE`, attribuzione e modifiche in `catalogo/NOTICE`). Le demo sono copiate com'erano, salvo le importazioni da `remotion` e `@remotion/motion-blur` riscritte in `os-engine`. Includono schermate di prova disegnate da shotcraft (`catalogo/demos/_textures/`, stessa licenza). I caratteri di sistema del Mac usati dalle demo (SF Pro, Iowan Old Style e altri) non sono inclusi.

Materiale di test (nel repository, non installato con il pacchetto): le scene di `test/scene/shotcraft/` sono tre demo di video-shotcraft, licenza Apache-2.0 (testo in `test/scene/shotcraft/LICENSE`), usate solo dai test di fedeltà.

Solo per lo sviluppo e i test (non distribuite): `react` e `react-dom` 19.2.7 (MIT), `typescript` 6.0.3 (Apache-2.0), `@types/node`, `@types/react` e `@types/react-dom` (MIT), `@fontsource/inter` 5.3.0 (font Inter: OFL-1.1; usato solo dalla scena di prova `test/scene/Prova.tsx` per verificare i font locali senza rete).
