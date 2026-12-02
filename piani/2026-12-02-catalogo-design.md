# Catalogo di animazioni e suoni in os-engine: videocorsi senza video-shotcraft

Data: 2026-12-02. Stato: approvato da Riccardo il 2026-12-02 («Approvo»).

## 1. Intento

Riccardo vuole che il suo sistema per i videocorsi sia **autonomo sia da Remotion sia dalla skill video-shotcraft**. Da Remotion lo è già nel motore (os-engine sostituisce Remotion; le scene importano ancora `remotion`, che il bundler reindirizza a `tempo/index.tsx`). Da video-shotcraft no: la skill `videocorso-alpha` di videocorsi funziona davvero bene solo se shotcraft è installato in `~/.claude/skills/video-shotcraft`, da cui prende:

- le **schede di movimento** (`references/shots/<categoria>/<nome>.md`, in cinese) che il piano indica per ogni scena e che gli agenti leggono (`references/brief-agente.md`, `references/storyboard.md`);
- il **codice di riferimento** delle schede (`demos/<categoria>/<nome>/*.tsx`), che gli agenti leggono per riscrivere il movimento nella scena;
- gli **effetti sonori** e i **brani ritmati** (`assets/audio/`), che `scripts/suoni.mjs` e `scripts/musica.mjs` leggono da lì, solo se in `assets/audio/ATTRIBUTION.md` c'è l'indirizzo Mixkit;
- le guide estetiche e di revisione, già adattate in `references/controllo.md` e `references/suoni.md`.

Decisione di Riccardo: **tutte le animazioni, così come sono, poi verificate**, e **animazioni e suoni dentro os-engine**. Dopo questo lavoro videocorsi dipende solo da os-engine.

## 2. Obiettivi

1. In os-engine c'è un catalogo con tutte le 124 schede attuali di shotcraft (10 categorie: camera 10, data 5, effects 15, interaction 11, opening 11, outro 6, rhythm 8, transition 15, typography 22, ui-entrance 21), il loro codice di riferimento e i file comuni che quel codice usa (`demos/_fixtures/`).
2. Ogni codice di riferimento del catalogo compila e si rende con os-engine; una verifica automatica lo dimostra e produce un foglio di controllo da guardare.
3. Il catalogo dei suoni (effetti, brani ritmati di shotcraft e brani tranquilli di videocorsi) è gestito da os-engine.
4. videocorsi non nomina più video-shotcraft da nessuna parte operativa: skill, istruzioni per gli agenti, script, `ISTRUZIONI.md`. Restano solo le attribuzioni dovute (`NOTICE`).
5. Il codice copiato importa da `os-engine`, non da `remotion`.

## 3. Non obiettivi

- Tradurre le schede in italiano o adattarle ai corsi (scelta di Riccardo: così come sono; gli agenti le leggono già in cinese).
- Restare allineati a shotcraft: è una copia ferma a oggi, con la data e la versione annotate. Le schede nuove di shotcraft non arrivano da sole.
- Il workbench, l'esportazione per CapCut (`jianying-export`), la pubblicazione, la galleria, `shot-polish`, i video dimostrativi: sono strumenti di shotcraft, non animazioni.
- Confrontare i pixel con Remotion: richiederebbe di reinstallare Remotion. Disegna lo stesso Chrome; la verifica è di funzionamento e a vista.
- Cambiare le scene dei corsi esistenti (`prova-alpha`, i corsi dei clienti): continuano a importare `remotion` e continuano a funzionare.

## 4. Anti-obiettivi (sarebbe un fallimento anche se funziona)

- **Suoni Mixkit pubblicati nel repository pubblico di os-engine.** La licenza Mixkit permette di usarli nei video ma non di ridistribuirli come raccolta: un repository pubblico con gli mp3 scaricabili lo è. Che shotcraft lo faccia non ci copre.
- Materiale dei clienti in os-engine (regola del repository, `LEGGIMI.md`).
- Render esistenti che cambiano: i test di fedeltà SSIM e i corsi già fatti devono dare gli stessi pixel di prima.
- Un render che fallisce perché un suono non si è scaricato, quando la scena non usa suoni.
- Un pacchetto npm che si porta dietro dipendenze nuove (per esempio `three`).

## 5. Vincoli

- **Licenze.** Codice e schede di shotcraft sono Apache 2.0 (© 2026 Wei Yihao): si possono pubblicare tenendo il testo della licenza e un `NOTICE` nella cartella del catalogo, con la nota che i file sono stati modificati (importazioni). `references/shots/ATTRIBUTION.md` di shotcraft (le schede riscrivono da zero tecniche viste in opere di terzi) va copiato com'è. os-engine resta `UNLICENSED`; il catalogo è un componente di terze parti e va in `LICENZE-TERZE-PARTI.md`.
- **Suoni.** Mixkit Sound Effects Free License / Mixkit Stock Music Free License. Si usano solo i suoni con indirizzo Mixkit annotato: oggi 6 effetti e 1 brano ritmato (`bgm-tech-house.mp3`) non lo hanno e restano fuori. Alcuni brani tranquilli di videocorsi sono stati tagliati (campo `nota` di `assets/musica/musica.json`, per esempio «tolti i primi …»).
- **Pacchetto.** videocorsi installa os-engine da GitHub (`github:r-liciotti/os-engine#vX`), quindi conta il campo `files` di `package.json`: il catalogo deve esserci, i suoni no.
- **API.** os-engine fornisce solo un sottoinsieme di Remotion (`LEGGIMI.md`, «API di Remotion disponibile»). Dei 189 file sorgente attivi di shotcraft, 185 usano solo quello. Fuori: `demos/typography/lead-word-zoom-assemble` (`delayRender`, `continueRender`, `getRemotionEnvironment`, per misurare la riga di testo prima di animarla); `template/src/aifl/live/SceneFlyIn.tsx` (`getRemotionEnvironment`); `assets/lib/FlatPanel.tsx` e `assets/lib/helpers/camera.tsx` (3D con `three` e `@react-three/fiber`, che nessuna demo attiva usa).
- **Le demo non hanno composizioni.** Ogni demo esporta un componente e una costante di durata (es. `BLUR_SLIDE_DURATION = 120`); non c'è un `registerRoot`. In os-engine `test/scene/shotcraft/radice.tsx` registra già tre demo (paper, icone, drone): è il modello.
- **Mac e Windows**, come tutto il motore (percorsi con spazi e accenti, `import()` con `pathToFileURL`).

## 6. Approcci considerati

1. **Catalogo in videocorsi** (privato): tutto in una cartella della skill. Pro: niente da pubblicare, suoni nel repository senza problemi di licenza. Contro: un'altra skill non lo riuserebbe.
2. **Repository privato a parte**, dipendenza come os-engine. Pro: riusabile, privato. Contro: un repository e un rilascio in più.
3. **Catalogo in os-engine** — **scelto da Riccardo.** Pro: chi ha il motore ha anche le animazioni e i suoni, per qualunque skill futura; un solo pezzo da tenere aggiornato oltre a videocorsi. Contro: os-engine è pubblico, quindi i suoni non possono stare nel repository (risolto al §7.4) e il pacchetto cresce di circa 6,5 MB.

## 7. Come si fa

### 7.1 Cosa si copia e dove

Cartella nuova `catalogo/` in os-engine, inclusa in `files`:

```
catalogo/
  LEGGIMI.md            che cos'è, da dove viene (shotcraft, data e versione della copia), come si usa
  LICENSE               Apache 2.0 di shotcraft, com'è
  NOTICE                attribuzione e «file modificati: importazioni da remotion a os-engine»
  ATTRIBUTION.md        references/shots/ATTRIBUTION.md di shotcraft, com'è
  references/shots/<categoria>/<nome>.md   le 124 schede, com'erano
  references/aesthetic-rules.md, final-review.md, sound-design.md, music-beat-sync.md,
  references/sequences/promo-energy-arc.md (le guide che videocorsi già cita o adatta)
  demos/<categoria>/<nome>/*.tsx           il codice di riferimento, com'era tranne le importazioni
  demos/_fixtures/*.tsx                    i file comuni delle demo
  demos/_textures/                         le schermate di prova e live-layout.json usate da ~14 demo
  suoni.json            elenco dei suoni (vedi 7.4)
```

**Nomi delle cartelle come in shotcraft** (`references/shots/`, `demos/`) *(scelta di Claude)*: le schede citano il codice con percorsi come `demos/<categoria>/<nome>/…`, e così restano giuste senza toccarle. Una dozzina di schede cita anche `template/…` o `assets/lib/…`, che non vengono copiati: `catalogo/LEGGIMI.md` lo dice.

**Le schermate di prova (`demos/_textures/`, circa 3,3 MB) entrano** *(scelta di Claude)*: senza, circa 14 demo non compilano (`live-layout.json` importato direttamente) o non trovano le immagini, e uscirebbero dal catalogo contro la decisione «tutte». Sono pagine finte di prodotto disegnate da shotcraft (Apache 2.0, nessun marchio di terzi né materiale dei clienti; una mostra il nome «video-shotcraft»). Le demo le caricano con `staticFile('textures/live/…')`: la verifica (7.5) usa `catalogo/demos/_textures/` come `publicDir`. I corsi non le usano: le demo sono riferimenti, e una scena di un corso che riprende una di queste schede usa schermate del cliente nel `public/` del corso (lo dice `brief-agente.md`). Il catalogo copiato pesa così circa 6,5 MB.

**Caratteri.** Le demo usano caratteri di sistema del Mac (SF Pro, Iowan Old Style, Avenir Next Condensed, Futura) e alcune misurano a mano larghezze e posizioni con SF Pro. Si lasciano così *(scelta di Claude)*: sono riferimenti di movimento, e le scene dei corsi usano i caratteri del marchio (`@fontsource` in videocorsi). Su Windows si vedono con caratteri sostitutivi e qualche demo può risultare disallineata: la verifica su Windows controlla solo compilazione e render, il foglio di controllo da guardare si fa sul Mac, e `catalogo/LEGGIMI.md` lo scrive. SF Pro e Iowan non si possono ridistribuire.

Si copia **la versione attuale** di shotcraft (`~/.claude/skills/video-shotcraft`, senza git: annotare in `catalogo/LEGGIMI.md` la data della copia e la data di modifica più recente dei file copiati).

Fuori, con il motivo scritto in `catalogo/LEGGIMI.md` *(scelte di Claude)*:

- `demos/_legacy/` (68 file): versioni superate delle demo attuali.
- Il template «Ink Press» (`template/`): uno spot di 36 s per un prodotto specifico, fatto con schede che sono già tutte nel catalogo; contiene schermate di quel prodotto e copie di effetti sonori; videocorsi non lo ha mai usato.
- `assets/lib/` (componenti di montaggio del template; `FlatPanel` e `helpers/camera` richiedono `three`): non serve alle schede.
- `demos/ui-entrance/clipcard-looping`: una demo senza scheda, che importa `assets/lib/ClipCard`.

### 7.2 Importazioni

Nel codice copiato `from 'remotion'` e `from '@remotion/motion-blur'` diventano `from 'os-engine'` (l'export `.` del pacchetto è già `tempo/index.tsx`). Le importazioni relative (`../../_fixtures/Look`) restano valide perché la struttura delle cartelle si conserva.

Dentro il repository di os-engine il nome `os-engine` deve risolversi su `tempo/index.tsx` anche per la verifica (7.5): il bundler in `render/compila.mjs` aggiunge `os-engine` agli alias che ha già per `remotion`. Le scene esistenti che importano `remotion` continuano a funzionare.

La skill di videocorsi, d'ora in poi, dice agli agenti di importare da `os-engine` nelle scene nuove *(scelta di Claude: coerente con l'autonomia da Remotion; le vecchie non si toccano)*. Per gli agenti nell'editor, `tsconfig.json` di videocorsi deve risolvere i tipi di `os-engine`.

### 7.3 API mancanti

Si aggiungono a `tempo/index.tsx`, con i nomi di Remotion, così il codice di riferimento funziona senza modifiche oltre alle importazioni:

- `getRemotionEnvironment()`: restituisce `{ isRendering, isStudio, isPlayer, isReadOnlyStudio }` coerenti con il motore (render: `isRendering: true`; anteprima: `isStudio: true`).
- `delayRender(etichetta?)` / `continueRender(handle)`: la pagina di render non considera pronto il fotogramma finché ci sono `delayRender` aperti; un handle mai chiuso fa fallire il render entro il limite `--attesa`, con un errore che nomina l'etichetta e il fotogramma. Nell'anteprima non bloccano nulla.

Il `LEGGIMI.md` di os-engine aggiorna l'elenco delle API disponibili.

### 7.4 Suoni: elenco nel catalogo, file scaricati come Chrome e FFmpeg

I suoni sono **di os-engine**, come ha deciso Riccardo, ma **non stanno nel repository** (anti-obiettivo §4). Si comportano come Chrome e FFmpeg: `os-engine-strumenti` li scarica nella cartella degli strumenti (`<cartellaStrumenti>/suoni/`) e il repository contiene solo l'elenco *(scelta di Claude per rispettare la licenza Mixkit; Riccardo può decidere diversamente)*.

`catalogo/suoni.json`, una voce per suono:

- `id` (stabile, per esempio `sfx/transition/whoosh-fast`), `tipo` (`effetto`, `brano-ritmato`, `brano-tranquillo`), `categoria` (le 16 di shotcraft per gli effetti), `titolo`, `autore` (brani), `url` Mixkit, `licenza`, `sha256` del file scaricato, `durata`; per i brani `bpm` (ritmati, da shotcraft) o `tono` (tranquilli, da `musica.json` di videocorsi); `taglio` se il file usato è una versione tagliata (vedi sotto).
- Entrano: tutti gli effetti e i brani ritmati di shotcraft con indirizzo Mixkit in `ATTRIBUTION.md`, e i 10 brani tranquilli di videocorsi (`assets/musica/musica.json`, che hanno già l'indirizzo) *(scelta di Claude: «suoni in os-engine» vale per tutta la libreria sonora, così videocorsi non ne tiene una sua)*.
- I file si scaricano dagli indirizzi annotati (controllo a campione del revisore del progetto: un effetto e un brano scaricati sono identici byte per byte alle copie locali). Chi costruisce verifica, per ogni suono, che il file scaricato sia identico a quello in shotcraft o in videocorsi; se Mixkit dà un file diverso (per esempio l'indirizzo `-preview` di qualità più bassa), annota quale si usa e perché, e lo SHA-256 è quello del file scaricato. Se un brano di videocorsi è stato tagliato, il taglio si rifà dopo il download con FFmpeg in modo deterministico (`taglio` dice come) e il risultato deve suonare come il file attuale.
- Un download fallito non fa fallire `os-engine-strumenti` (avviso con il nome dei suoni mancanti) e non tocca i render senza suoni. Un render o un mix che chiede un suono mancante si ferma con un errore chiaro che dice di eseguire `npx os-engine-strumenti`.
- Nuovo modulo `os-engine/suoni`: elenco dei suoni (da `suoni.json`), percorso locale di un suono per `id`, controllo di presenza.

### 7.5 Verifica del catalogo

Un comando di sviluppo (non nel pacchetto), per esempio `npm run catalogo`, *(nome e forma lasciati a chi costruisce)*:

1. genera una radice che registra una composizione per ogni demo (componente esportato e sua costante di durata, 1920×1080, 30 fps salvo indicazioni diverse nella demo), come fa `test/scene/shotcraft/radice.tsx`;
2. per ogni demo rende con `renderFotogrammi` tre fotogrammi (inizio, metà, fine);
3. segnala: non compila, errore durante il render, fotogramma vuoto (tinta unita);
4. produce un foglio di controllo (una miniatura per demo, con categoria e nome) e un riepilogo.

Le demo che falliscono si correggono nel minimo indispensabile (annotando la modifica nel `NOTICE`) oppure si tolgono dal catalogo con il motivo in `catalogo/LEGGIMI.md`. Il foglio va mandato a Riccardo, che lo guarda. Una prova automatica più leggera (per esempio compilazione di tutte le demo e render di un fotogramma di alcune) entra in `npm test`; la verifica completa entra nei test pesanti.

### 7.6 Modifiche a videocorsi

- `references/brief-agente.md`, `references/storyboard.md`, `SKILL.md`: schede e codice di riferimento da `node_modules/os-engine/catalogo/` (`references/shots/` e `demos/`); scene nuove con `import … from 'os-engine'`.
- `references/suoni.md`, `scripts/suoni.mjs`, `scripts/musica.mjs`, `scripts/monta-suoni.mjs` e quanto legge `assets/audio/` di shotcraft o `assets/musica/`: elenco e file da `os-engine/suoni`; gli `id` dei suoni nei `suoni.json` dei corsi esistenti continuano a funzionare *(come: lasciato a chi costruisce, per esempio una tabella di corrispondenza dal vecchio percorso al nuovo `id`)*.
- `assets/musica/`: si toglie dal repository dopo che la libreria è in os-engine.
- `ISTRUZIONI.md`: via il passo 5 (clonare shotcraft); `npx os-engine-strumenti` scarica anche i suoni.
- `NOTICE` e `LICENSE-video-shotcraft`: restano finché `src/motore/Polish.tsx` viene da shotcraft; il resto dell'attribuzione passa al catalogo di os-engine.
- `package.json`: os-engine alla nuova versione.
- I test di videocorsi (`test-motore/`) verificano che nessun file operativo citi `~/.claude/skills/video-shotcraft` e che un corso con effetti sonori si monti senza shotcraft installato.

### 7.7 Rilascio

os-engine **v0.2.0** (funzione nuova, pacchetto più grande); CI verde su Mac e Windows; poi videocorsi aggiornato e provato con shotcraft spostato altrove (cartella rinominata) per dimostrare l'autonomia: un corso nuovo dalla skill, con scene che usano schede del catalogo, effetti sonori e un brano.

## 8. Lasciato a chi costruisce

- Nome e forma del comando di verifica e del foglio di controllo.
- Come gestire le demo con dimensioni o fps diversi da 1920×1080 a 30 fps, se ce ne sono.
- Struttura esatta del modulo `os-engine/suoni` e della corrispondenza tra vecchi percorsi e nuovi `id`.
- Dove mettere i file dei suoni scaricati dentro la cartella degli strumenti e come aggiornarli quando cambia `suoni.json`.
- L'ordine dei lavori, purché os-engine sia rilasciato prima di cambiare videocorsi.
