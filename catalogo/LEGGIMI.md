# Catalogo di movimento di os-engine

Raccolta di **124 schede di movimento** (una per effetto: camera, tipografia, transizioni, ecc.) e delle **demo
in codice** che le realizzano. Viene da [video-shotcraft](https://github.com/Vincentwei1021/video-shotcraft)
di Wei Yihao (Apache 2.0): vedi `LICENSE` e `NOTICE`. Le demo sono riferimenti di movimento: si leggono,
si adattano e si copiano nelle scene di un corso; non vanno usate così come sono.

**Data della copia:** 2026-12-02, dalla versione di `~/.claude/skills/video-shotcraft` (cartella senza git).
**File di shotcraft modificato più di recente tra quelli copiati:** 2026-10-27.
**Traduzione in italiano:** 2026-12-04. Schede, guide, `demos/README.md` e i commenti delle demo erano in cinese e
sono stati tradotti; il codice delle demo non è cambiato, compresi i testi mostrati a schermo (alcuni restano in
cinese o giapponese). Convenzioni delle schede: testata con `name:`, `in breve:`, `quando usarla:`, `durata:`,
`energia:`, `tag:`; sezioni `Intento`, `Cuore del movimento`, `Parametri`, `Insidie note`,
`Implementazione di riferimento`. Il marchio delle demo (镜刻 nell'originale) è chiamato «Jingke».

## Struttura

```
LICENSE, NOTICE, LEGGIMI.md
references/shots/<categoria>/<nome>.md   le 124 schede (ATTRIBUTION.md: origine delle idee)
references/aesthetic-rules.md, final-review.md, sound-design.md, music-beat-sync.md
references/sequences/promo-energy-arc.md
demos/<categoria>/<nome>/*.tsx           il codice di riferimento di ogni scheda
demos/_fixtures/                         file comuni usati da molte demo (Look, Polish, Motion, ...)
demos/_textures/                         schermate di prova e live-layout.json
suoni.json                               elenco dei suoni (158, generato da sviluppo/elenco-suoni.mjs)
```

Dal codice: `import { elencoSchede, elencoDemo, percorsoCatalogo } from 'os-engine/catalogo'`.
Le demo importano da `os-engine`, che in questo repository e nei corsi si risolve su `tempo/index.tsx`.

## Cosa non c'è, e perché

- `demos/_legacy/` (68 file): versioni superate delle demo attuali.
- `template/` (spot «Ink Press»): uno spot di 36 s per un prodotto specifico, fatto con schede già tutte qui;
  contiene schermate di quel prodotto e copie di effetti sonori.
- `assets/lib/` (componenti di montaggio del template; alcuni richiedono `three`): non serve alle schede.
- `demos/ui-entrance/clipcard-looping`: demo senza scheda, importa `assets/lib/ClipCard`.
- Audio (`.mp3`, `.wav`): non stanno nel repository né nel pacchetto; vedi «Suoni».

**Percorsi che non esistono qui.** Una dozzina di schede cita `template/src/...` o `assets/lib/...`:
quei file non sono stati copiati. Il codice utile è nelle demo con lo stesso nome della scheda.

## Suoni

`suoni.json` elenca 158 suoni Mixkit: 144 effetti (`sfx/<categoria>/<nome>`, 15 categorie), 4 brani ritmati
(`bgm/<nome>`, con `bpm`) e 10 brani tranquilli (`musica/<id>`, con `tono`). I file non stanno nel repository:
`npx os-engine-strumenti` li scarica in `<cartella degli strumenti>/suoni/<id>.mp3` e ne controlla lo SHA-256. Dal
codice: `import { elencoSuoni, percorsoSuono, suonoPresente } from 'os-engine/suoni'`.

- **Scaricati e copie locali.** Ogni file scaricato dall'indirizzo annotato è identico byte per byte alla copia di
  shotcraft o di videocorsi: nessuna differenza da segnalare, si usa il file di Mixkit (gli effetti hanno
  l'indirizzo `-preview`, lo stesso delle copie).
- **Brani tagliati.** `musica/chillax` (primi 6,3 s) e `musica/voxscape` (primi 4,5 s) hanno `taglio.inizioS`: dopo il
  download FFmpeg toglie l'inizio senza ricodificare. Il file ha la stessa durata della copia di videocorsi (scarto
  0,000 s) ma non è identico byte per byte (i primi byte, l'intestazione del file, sono diversi). La `durata`
  e lo SHA-256 dell'elenco sono quelli del file scaricato (per i tagliati, durata dopo il taglio).
- **Indirizzi doppi.** Tre coppie di effetti puntano allo stesso indirizzo (due nomi per lo stesso suono in
  shotcraft): `impact-epic-trailer`/`impact-transition`, `air-zoom-vacuum`/`transition-soft`,
  `sweep-fast-small`/`swoosh-quick`. Restano entrambi per non cambiare gli `id` usati dalle schede.
- **Esclusi** (shotcraft non annota l'indirizzo, la licenza va verificata prima): 5 effetti (`sfx/text/keyboard`,
  `sfx/ui/pop`, `sfx/riser/riser-cine`, `sfx/light/sparkle`, `sfx/transition/whoosh-big`) e il brano
  `bgm-tech-house`. Senza `riser-cine` la categoria `riser` non ha nessun effetto nell'elenco.
- Rifare l'elenco: `node sviluppo/elenco-suoni.mjs [shotcraft/assets/audio] [videocorsi/.../assets/musica]`
  (serve la rete): riscrive `suoni.json` e stampa, per ogni suono, se coincide con la copia locale.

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
  (tabella dei tempi), altrimenti dalla riga «durata:» della scheda (nell'originale cinese «时长:», che si legge ancora), altrimenti 150; nel riepilogo hanno `durataStimata`.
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
Una copia nuova riporta anche **tutto il testo in cinese**: la traduzione del 2026-12-04 va rifatta (o riapplicata
solo ai file cambiati in shotcraft).

`npm run catalogo` (`sviluppo/verifica-catalogo.mjs`) esegue nel processo Node il codice di primo livello delle demo, per leggere le costanti `_DURATION`: è uno strumento di sviluppo per i file di questo repository, da non usare su codice di altri.
