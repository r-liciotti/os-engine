# Catalogo di movimento di os-engine

Raccolta di **124 schede di movimento** (una per effetto: camera, tipografia, transizioni, ecc.) e delle **demo
in codice** che le realizzano. Viene da [video-shotcraft](https://github.com/Vincentwei1021/video-shotcraft)
di Wei Yihao (Apache 2.0): vedi `LICENSE` e `NOTICE`. Le demo sono riferimenti di movimento: si leggono,
si adattano e si copiano nelle scene di un corso; non vanno usate così come sono.

**Data della copia:** 2026-12-02, dalla versione di `~/.claude/skills/video-shotcraft` (cartella senza git).
**File di shotcraft modificato più di recente tra quelli copiati:** 2026-10-27.

## Struttura

```
LICENSE, NOTICE, LEGGIMI.md
references/shots/<categoria>/<nome>.md   le 124 schede (ATTRIBUTION.md: origine delle idee)
references/aesthetic-rules.md, final-review.md, sound-design.md, music-beat-sync.md
references/sequences/promo-energy-arc.md
demos/<categoria>/<nome>/*.tsx           il codice di riferimento di ogni scheda
demos/_fixtures/                         file comuni usati da molte demo (Look, Polish, Motion, ...)
demos/_textures/                         schermate di prova e live-layout.json
suoni.json                               elenco dei suoni (generato a parte)
```

Dal codice: `import { elencoSchede, elencoDemo, percorsoCatalogo } from 'os-engine/catalogo'`.
Le demo importano da `os-engine`, che in questo repository e nei corsi si risolve su `tempo/index.tsx`.

## Cosa non c'è, e perché

- `demos/_legacy/` (68 file): versioni superate delle demo attuali.
- `template/` (spot «Ink Press»): uno spot di 36 s per un prodotto specifico, fatto con schede già tutte qui;
  contiene schermate di quel prodotto e copie di effetti sonori.
- `assets/lib/` (componenti di montaggio del template; alcuni richiedono `three`): non serve alle schede.
- `demos/ui-entrance/clipcard-looping`: demo senza scheda, importa `assets/lib/ClipCard`.
- Audio (`.mp3`, `.wav`): non stanno nel repository né nel pacchetto.

**Percorsi che non esistono qui.** Una dozzina di schede cita `template/src/...` o `assets/lib/...`:
quei file non sono stati copiati. Il codice utile è nelle demo con lo stesso nome della scheda.

## Caratteri

Le demo usano caratteri di sistema del Mac (SF Pro, Iowan Old Style, Avenir Next Condensed, Futura) e alcune
misurano a mano larghezze e posizioni con SF Pro. Su Windows si vedono con caratteri sostitutivi e qualche demo
può risultare disallineata: sono riferimenti di movimento, e le scene dei corsi usano i caratteri del marchio.
SF Pro e Iowan non si possono ridistribuire.

## Verifica delle demo

```
npm run catalogo [-- --solo categoria/nome,categoria/nome] [--uscita cartella] [--processi n] [--schede n]
```

`sviluppo/verifica-catalogo.mjs` registra una composizione (1920×1080, 30 fps) per ogni componente esportato dalle
demo, con la durata della sua costante `<NOME>_DURATION`, ne rende tre fotogrammi (inizio, metà, fine) con le schermate
di `demos/_textures/` servite come `textures/live/` e scrive nella cartella di uscita `foglio.png` (una riga per
composizione: etichetta con categoria/nome, componente, stato e durata, poi le tre miniature 384×216; diviso anche in
`foglio-1.png`, `foglio-2.png`, … da 20 righe) e `riepilogo.json`. Stati: `ok`, `compilazione` (esbuild non compila
la demo), `errore` (errore durante il render: eccezione della scena, immagine mancante, `delayRender` non chiuso),
`vuoto` (tutti e tre i fotogrammi a tinta unita; un solo fotogramma vuoto è lecito, per esempio un inizio dal nero).
Il foglio da guardare si fa sul Mac (vedi «Caratteri»).

- Cinque demo non hanno la costante di durata (`CrashImpactReal`, `CrashZoomReal`, `MultiplaneReal`,
  `FreezeAnnotateReal`, `WhipBrakeReal`, che usano `<NOME>_DUR`): la durata si legge dal commento in testa al file
  (tabella dei tempi), altrimenti dalla riga «时长» della scheda, altrimenti 150; nel riepilogo hanno `durataStimata`.
- `ui-entrance/page-waterfall-wall/VerticalTicker.tsx` non ha una composizione: è un componente con props
  obbligatorie (`columns`) usato da `PageWaterfallWall`, che lo verifica.

## Come rifare la copia

```
node sviluppo/copia-catalogo.mjs [cartella-di-video-shotcraft]
```

La cartella predefinita è `~/.claude/skills/video-shotcraft`. Il comando svuota `catalogo/` (tranne
`LEGGIMI.md`, `NOTICE` e `suoni.json`) e copia di nuovo tutto, riscrivendo le importazioni.

**Attenzione: il catalogo è un'istantanea congelata.** Una copia nuova **sovrascrive qualsiasi correzione fatta
dopo alle demo**. Le demo corrette a mano sono elencate in `NOTICE` («Demo corrette dopo la copia»): dopo ogni
copia vanno riapplicate. Aggiornare `NOTICE` ogni volta che si corregge una demo.
