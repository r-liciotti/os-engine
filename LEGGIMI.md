# os-engine

Motore autonomo di rendering video (tempo, render) per i videocorsi Overside. Sostituisce Remotion: i fotogrammi che produce vengono confrontati con riferimenti prodotti da Remotion tramite SSIM.

Repository pubblica, tutti i diritti riservati (`UNLICENSED`), senza alcun materiale dei clienti.

## Installazione

Richiede Node.js 23.6 o successivo (la CI usa Node 24).

```
npm install
npm run strumenti
```

`npm run strumenti` prepara gli strumenti esterni usati dal motore e dai test (browser, FFmpeg di test). Lo script sarà aggiunto dai task successivi del piano; finché non esiste, i test che hanno bisogno di FFmpeg usano `OS_ENGINE_FFMPEG_TEST` oppure `ffmpeg` dal PATH e, se non lo trovano, si saltano con il messaggio `FFmpeg non trovato: esegui npm run strumenti`.

## Test

```
npm test
```

Il confronto tra cartelle di fotogrammi è in `test/ssim.mjs` (`confrontaCartelle`, `soglia`); i riferimenti sono in `test/riferimenti/` (vedi il suo LEGGIMI).

Il piano di lavoro è in `piani/2026-11-30-motore-autonomo.md`.
