# sound-design — progettazione del suono

Fonte: esperienza sul campo di progettazione del suono nel video modello (`template/`). I criteri S1–S4 sono in `references/aesthetic-rules.md`.

Tutto il suono del video modello è gestito in un solo file (`template/src/aifl/Main.tsx`: la tabella di aggancio ai fotogrammi `SFX[]`), e i componenti di scena non contengono alcun codice audio: il suono è una risorsa a livello di timeline, non a livello di inquadratura.

## Indice

- Metodo
- Scelta della BGM
- Vocabolario SFX
- Tecniche di allineamento

---

## 1. Metodo

**Ordine: struttura dell'immagine sostanzialmente bloccata → prima si stende la BGM per fissare lo scheletro dell'energia → poi si agganciano gli SFX a ogni beat.**

1. **Prima la BGM, per fissare lo scheletro dell'energia.** Una BGM fa da base a tutto il video, e l'inviluppo del volume usa `interpolate` per le dissolvenze in apertura e in chiusura (nel video modello `[0, 30, TOTAL-50, TOTAL] → [0, 0.34, 0.34, 0]`, cioè 1s di fade in e 1,7s di fade out). Il volume della BGM va tenuto intorno a 0.34 per lasciare headroom agli SFX. La curva di energia del brano deve coincidere con quella della tabella dello storyboard (apertura bassa → spinta nella parte centrale → picco dell'outro), e i brani candidati vanno provati sotto il video finito: ascoltare il brano da solo non permette di giudicarne il carattere (S1). L'`<Audio>` della BGM si monta avvolto da un inputProp booleano (come `bgm`, default `true`), mentre gli SFX non sono toccati da questo interruttore: un video con BGM, nel render finale, consegna sempre due versioni del video finito, con la versione senza BGM resa dalla stessa timeline: `npx remotion render … --props=props-nobgm.json` (contenuto del file `{"bgm":false}`; la shell di Windows elimina le virgolette doppie del JSON inline, quindi passare da file è la via più sicura, mentre su macOS/Linux si può anche usare l'inline `--props='{"bgm":false}'`).
2. **Il vocabolario si sceglie per «genere di video», non per «evento» (S1).** Il vocabolario SFX di un video promozionale di prodotto = whoosh (movimento di camera) / impact (atterraggio) / riser (preparazione) / sparkle (effetto luminoso, cartella `light/`) / transition (transizione); sono vietati i **timbri** dei pacchetti sonori da videogioco (pluck/bloop di sintetizzatore, rimbalzi da cartone animato). Nella prima versione del video modello i suoni erano scelti secondo la semantica degli eventi UI (click/drop/confirmation), e l'utente ha emesso la condanna al primo ascolto: «suona troppo come un gioco».
   **Si vieta il timbro, non l'azione**: se nell'immagine c'è davvero un click / un interruttore / una rottura, bisogna dargli il suo foley (il video modello stesso usa `click-camera.mp3` con il volume più alto di tutto il video, 0.6); ma `sfx/ui/` va ascoltato file per file: contiene sia foley di veri interruttori sia suoni di feedback sintetici, e questi ultimi sono proprio la resa che questa voce esclude (tabella delle scelte in 3.3); `sfx/glass/` sono suoni di vera rottura di materiale. La domanda per distinguere è in aesthetic-rules S1.
3. **Gli SFX si agganciano fotogramma per fotogramma, con una tabella dichiarativa centralizzata (S2).** Gli SFX sono un array `{ from, src, volume }[]`, con un commento per ogni riga sull'azione a schermo corrispondente («hero card: whoosh up on the pop»), e nel render ogni riga è avvolta in un `<Sequence from={s.from}>`. Si evita di spargere effetti a sentimento.
4. **Oltre ai suoni generici, si lascia spazio a slot «su misura per l'immagine».** Una volta fissato il vocabolario, le azioni a schermo ben riconoscibili chiedono comunque un foley dedicato (la rivelazione con digitazione prende il suono di tastiera, la caduta settimana per settimana prende un pop): un whoosh generico non riesce a coprire queste azioni (S4).

Lezione sui tempi: nel video modello il lavoro audio è iniziato solo dopo circa 30 giri di modifiche all'immagine (negli ultimi giri di chiusura); una volta il cambio di BGM è stato mescolato nello stesso giro di modifiche del rifacimento dell'immagine, l'immagine ha continuato a cambiare e l'intera tabella SFX è stata buttata e riagganciata. **Il suono va sempre dopo il blocco dell'immagine** (S3), dettagli nella sezione 4.

---

## 2. Scelta della BGM

### Evoluzione: tre versioni (34 minuti)

| Versione | Brano | Fonte/licenza | Motivo della sostituzione |
|---|---|---|---|
| v1 | Kevin MacLeod – *Inspired* (base ambient di pianoforte dai toni caldi); nello stesso lotto è stato scaricato anche l'alternativa *Deliberate Thought*, mai usata | incompetech, CC-BY | L'utente: «cambia la BGM, con più senso del ritmo, più passione e allegria» — il pianoforte ambient non era abbastanza appassionato |
| v2 | Kevin MacLeod – *Life of Riley* (folk-pop allegro) | incompetech, CC-BY | L'utente: «questa musica e questi effetti suonano troppo come un gioco. Cercami un brano con kick forte e ritmo forte» — allegro ≠ carattere da video promozionale |
| v3 (versione definitiva) | Base di batteria tech-house di Mixkit (`bgm-tech-house.mp3`), volume portato a 0.34 | Mixkit license | Non è più stata cambiata, mantenuta fino al video finito |

Da v1 a v2 sono passati solo 22 minuti prima di una nuova bocciatura: segno che nella scelta del brano non si era mai ascoltato nel contesto del video finito. **I brani candidati vanno provati sotto il video finito prima di decidere** (voce di autoverifica di S1).

### Criteri di scelta (ricostruiti dalle parole dell'utente)

- **Kick forte, ritmo forte**, con preferenza per una base elettronica (tipo tech-house); «bello / allegro» non è un criterio.
- Il carattere di riferimento è «il tipico video promozionale di prodotto»: ascoltando solo la colonna sonora a occhi chiusi dovrebbe sembrare il trailer di un lancio di prodotto, non un gioco per cellulare (S1).
- La curva di energia deve reggere la struttura dell'intero video: una base di batteria stabile è adatta a sovrapporre livelli di SFX, mentre un brano con una melodia troppo invadente entra in conflitto con il foley.

### Elenco delle fonti con licenza gratuita

| Fonte | Licenza | Adatta a | Note |
|---|---|---|---|
| [Mixkit](https://mixkit.co/) | Mixkit License (uso commerciale gratuito, senza attribuzione) | BGM + SFX di tipo cinematografico (whoosh/impact/riser/sparkle) + foley di ogni genere | Fonte principale della BGM e degli SFX definitivi del video modello; dopo un download in blocco i metadata spesso vengono cancellati, **quindi si registrano titolo e URL già al momento del download**, altrimenti dopo non si riesce più a risalire alla fonte (`bgm-tech-house.mp3` del video modello non si riesce più a ricondurre brano per brano al catalogo Mixkit, e prima dell'uso commerciale va riverificato) |
| [incompetech](https://incompetech.com/) (Kevin MacLeod) | CC-BY 4.0 (con attribuzione) | BGM, catalogo ampio e filtrabile per emozione | Fonte di v1/v2 del video modello; attenzione all'obbligo di attribuzione della CC-BY |
| [Kenney](https://kenney.nl/assets) (pacchetti audio) | CC0 | Progetti di tipo videogioco | **Vietati nei video promozionali di prodotto** (S1) — nel video modello, dopo essere stati introdotti, sono stati cancellati in blocco; sono elencati qui solo come riferimento per l'archivio delle licenze |

---

## 3. Vocabolario SFX

### 3.0 Struttura delle cartelle e percorso per trovare i suoni

```
assets/audio/
  bgm/                5 brani  BGM di riserva (base di batteria tech-house + house/hip-hop)
  sfx/<categoria>/  149 file  divisi per scena/materiale in 16 categorie
```

**Per trovare un suono si decide prima la categoria, poi si sceglie il timbro**: si consulta la tabella qui sotto in base all'azione a schermo da accompagnare e si ascolta nella cartella corrispondente.

Corrispondenza tra le cinque parole del vocabolario S1 e le cartelle (**la cartella di `sparkle` si chiama `light/`, nella libreria non esiste una cartella `sparkle/`**):

| Vocabolario | whoosh | impact | riser | sparkle | transition |
|---|---|---|---|---|---|
| Cartella | `transition/` | `impact/` | `riser/` | **`light/`** | `transition/` |

whoosh e transition stanno insieme in `transition/` (il timbro dei movimenti di camera e quello delle transizioni si sovrappongono per natura); le altre 11 categorie sono lo **strato foley** al di fuori del vocabolario (lo slot «su misura per l'immagine» di S4).

| Categoria | Quantità | Cosa contiene | Quando si entra in questa cartella |
|---|---|---|---|
| `transition/` | 23 | whoosh / sweep / swoosh / vento | Movimenti di camera, cambi di scena, elementi che entrano o escono volando |
| `impact/` | 14 | impact / thud / stomp / bass hit | Punti di atterraggio, colpi forti, slam |
| `riser/` | 1 | preparazione in salita | Preparazione dell'energia prima del finale / di una grande inquadratura |
| `camera/` | 10 | otturatore, obiettivo, zoom | Effetto scatto fotografico, crash zoom, messa a fuoco, iris |
| `ui/` | 18 | click, interruttori, notifiche, pop | Feedback UI, cambio di tema, caduta di elementi in lista |
| `text/` | 13 | macchina da scrivere, tastiera, scrittura | Rivelazione con digitazione, tracciato di linee, sottolineature |
| `paper/` | 10 | carta, sfoglio, stampa | Transizioni a sfoglio, strappo, paper craft, riso |
| `film/` | 8 | proiettore, pellicola, nastro, vinile | Grammatica da trailer, sequenze di pellicola, riavvolgimento con cambio di velocità |
| `light/` | 10 | sparkle, effetti luminosi | Sweep luminoso, accensione, scintilla di coda |
| `data/` | 13 | glitch, corrente, dati | HUD, output in streaming, skeleton screen, guasti |
| `scifi/` | 5 | tecnologia, spazio, rumore di fondo | Movimenti di camera spaziali, rumore di fondo del sistema (campioni lunghi come base) |
| `mech/` | 8 | meccanica, industriale, serrature | Assemblaggio di componenti, blocco, deformazione |
| `glass/` | 4 | vetro, rottura | Transizioni a rottura, urto di taglio netto |
| `fluid/` | 5 | inchiostro, acqua, fluidi, particelle | Apertura con inchiostro, riempimento di particelle, bolle |
| `crowd/` | 3 | folla, applausi, respiro, battito | Chiusura con foto di gruppo, atmosfera da lancio, tensione |
| `counter/` | 4 | contatori, strumenti, orologi, conto alla rovescia | Numeri che scorrono, letture, timeline |

Durata / picco / punti di aggancio consigliati file per file sono in `assets/audio/AUDITION-2026-07-27.md`; licenze e URL in `assets/audio/ATTRIBUTION.md`.

Nota: le categorie sono **un indice per trovare i suoni, non un criterio per accompagnarli**. La scelta dei suoni segue comunque la disciplina del vocabolario per genere della sezione 2: i suoni di materiale come `glass/` `crowd/` `fluid/` sono lo slot «su misura per l'immagine» (S4), e per le transizioni generiche si preferiscono ancora `transition/` `impact/`.

### 3.1 Strato di base: i 14 effettivamente usati nel video modello

La tabella qui sotto è il lotto usato per la versione definitiva del video modello, e **la colonna «posizione di aggancio tipica» è l'unico dato sonoro con numeri di fotogramma reali in questo repo**: nel riutilizzarlo si prende il significato relativo, non il valore assoluto (30fps, 1085f in tutto il video). Le durate vengono da ffprobe. La colonna dei percorsi indica la posizione dopo la ristrutturazione.

| File | Cartella | Durata | Scena d'uso | Posizione di aggancio tipica (video modello) | Fonte e licenza |
|---|---|---|---|---|---|
| `bgm-tech-house.mp3` | `bgm/` | 288.7s | BGM di base di batteria per tutto il video, elettronica tech-house | Base per tutto il video, inviluppo di volume 0→0.34→0.34→0 | Mixkit (impossibile risalire brano per brano, riverificare prima dell'uso commerciale) |
| `transition-soft.mp3` | `sfx/transition/` | 1.27s | Transizione morbida: assestamento del brand, ingresso di scena | f12 / f277 / f475 / f623 / f779 (uno a ogni ingresso in una nuova scena) | Mixkit |
| `whoosh-fast.mp3` | `sfx/transition/` | 1.76s | Movimenti di camera rapidi, elementi in blocco che volano via | f78 brand→dashboard, f340/356 accelerazione della distribuzione di carte, f435 la griglia filtrata vola via | Mixkit |
| `whoosh-big.mp3` | `sfx/transition/` | 2.32s | Movimenti di camera ampi: rimbalzo verso l'alto, pull-back, ritorno | f127 la scheda hero salta su, f308 orbit pull-back, f388 swoosh di ritorno alla barra di ricerca | Mixkit |
| `sparkle.mp3` | `sfx/light/` | 4.55s | Reveal con effetto luminoso: fascio di scansione, lampo di chiusura | f141 fascio sulla scheda hero, f1005 lampo della rule finale | Mixkit |
| `transition-snap.mp3` | `sfx/transition/` | 0.57s | Snap breve di assestamento / ritorno nella posizione originale | f204 impact reseat della scheda hero | Mixkit |
| `swoosh-quick.mp3` | `sfx/transition/` | 0.78s | Suono unico per l'uscita delle schede di testo, lieve push della camera | f220/565/725/885 le quattro title card, f455 push-in dopo il click | Mixkit |
| `keyboard.mp3` | `sfx/text/` | 19.6s | Foley di digitazione reale su tastiera (campione lungo, da tagliare per segmento) | f401 digitazione nella casella di ricerca (tagliato a 24f), f781 pagina del report settimanale «si scrive da solo» (tagliato a 44f) | Mixkit |
| `click-camera.mp3` | `sfx/camera/` | 0.35s | Sensazione di conferma del click / otturatore (il più forte di tutto il video, vol 0.6) | f451 click sulla scheda per entrare nel dettaglio, f648 assestamento del contatore papers | Mixkit |
| `riser-cine.mp3` | `sfx/riser/` | 4.81s | Preparazione in salita di tipo cinematografico, ingresso nel finale | f945 inizio del tratto di assemblaggio della foto di gruppo dell'outro | Mixkit |
| `impact-cine.mp3` | **già cancellato dalla libreria** | 4.06s | Colpo di accento di tipo cinematografico (vol 0.55, picco SFX di tutto il video) | f980 atterraggio dello stamp del wordmark | Mixkit |
| `pop.mp3` | `sfx/ui/` | 0.48s | Pop breve per la caduta una a una delle voci di una lista | f840–865 sei pop in raffica sulla lista settimanale del report, uno ogni 5f, volume a gradini decrescenti 0.40→0.25 | **fonte da accertare** |
| `impact-transition.mp3` | `sfx/impact/` | 4.87s | **Risorsa morta: mai usata in tutto il video**, impact di riserva scaricato nello stesso lotto degli SFX definitivi | Nessuna | Mixkit (stesso lotto), non collegato |
| `typewriter.mp3` | **già cancellato dalla libreria** | 0.22s | **Risorsa morta: mai usata in tutto il video**. La rivelazione della pagina documento usa in realtà `keyboard.mp3` tagliato a 44f, mentre questo file è stato scaricato senza essere collegato | Nessuna | **fonte da accertare** |

Riepilogo: 12/14 suonano effettivamente nel video; 2 risorse morte (`impact-transition.mp3` resta nella libreria, `typewriter.mp3` è stato cancellato); `pop.mp3`, di fonte da accertare, è ancora nella libreria.

**Trattamento dei due file cancellati (selezione del 2026-07-27)**:

- `impact-cine.mp3` è stato cancellato da `assets/audio/`, ma **il video modello si renderizza normalmente**: Remotion legge una copia indipendente in `template/public/audio/` (`staticFile('audio/...')`), che c'è ancora, e `Main.tsx:86` non richiede modifiche. Quando un nuovo progetto vuole riprodurre la frase a tre beat dell'outro, si usa al suo posto `sfx/impact/impact-deep-whoosh.mp3`: è **identico byte per byte** all'originale `impact-cine.mp3` (md5 `ce27fd2f`, vedi 3.2), cioè lo stesso materiale Mixkit Cinematic whoosh deep impact.
- `typewriter.mp3` è stato cancellato (era comunque una risorsa morta, la rivelazione con digitazione usa in realtà `keyboard.mp3` tagliato per fotogrammi). Per un foley a colpo singolo si usa invece `sfx/text/typewriter-hit-single.mp3` o `typewriter-hit-hard.mp3`.

### 3.2 Stesso materiale con nomi diversi: 4 coppie di file identiche byte per byte

Il confronto md5 sull'intera libreria del 2026-07-27 ha scoperto che nello strato di base e nel primo lotto di ampliamento ci sono 4 coppie in cui **lo stesso materiale Mixkit è stato scaricato due volte e salvato con due nomi**:

| Coppia | In realtà è lo stesso materiale | Stato attuale |
|---|---|---|
| `transition/transition-soft` = `transition/air-zoom-vacuum` | Air zoom vacuum | Presenti entrambi |
| `transition/swoosh-quick` = `transition/sweep-fast-small` | Fast small sweep transition | Presenti entrambi |
| `impact/impact-transition` = `impact/impact-epic-trailer` | Movie trailer epic impact | Presenti entrambi |
| `impact/impact-cine` = `impact/impact-deep-whoosh` | Cinematic whoosh deep impact | `impact-cine` cancellato, resta `impact-deep-whoosh` |

**Queste coppie non si possono usare per l'«alternanza di due campioni» di 4.2**: i byte sono identici, e alternare equivale a non cambiare suono, quindi l'effetto mitragliatrice resta.
Per due campioni veri, si scelgono nella stessa categoria file dal timbro simile ma diversi (per esempio `text/typewriter-hit-hard` + `text/typewriter-hit-soft`).

Lezione: i nomi duplicati dello stesso materiale nella libreria sono la conseguenza inevitabile di «giudicare dal nome del file se ci sono duplicati dopo un download in blocco». **Quando si aggiungono nuovi effetti alla libreria si esegue prima una deduplicazione md5**, senza fidarsi dei nomi:
```bash
find assets/audio -name '*.mp3' -exec md5 -r {} \; | sort | awk '{print $1}' | uniq -d
```

Come sottoprodotto del confronto, sono stati recuperati gli URL originali di 7 file dello strato di base (vedi `ATTRIBUTION.md`), che in precedenza non si riusciva a rintracciare perché il download in blocco aveva perso i metadata.

### 3.3 La cartella `ui/` va ascoltata file per file, non approvata in blocco

`ui/` è l'unica categoria dell'intera libreria con una **resa interna spaccata**: contiene sia foley di oggetti reali sia suoni di feedback UI sintetici, e questi ultimi sono proprio ciò che S1 vuole escludere. Il modo più comodo è guardare il nome originale su Mixkit (`tone` / `bleep` / `alert` / `notification` sono segnali forti di suono sintetico):

| File | Nome originale su Mixkit | Resa |
|---|---|---|
| `switch-light` | Light switch sound | ✅ Vero interruttore della luce |
| `switch-tap` | On or off light switch tap | ✅ Vero interruttore della luce |
| `switch-click-quick` | Quick switch click | ✅ Vero interruttore |
| `pop` | (fonte da accertare) | ✅ Usato nella versione definitiva del video modello (sei pop in raffica sulla lista settimanale del report) |
| `hitech-touch-magnet` | Hi-tech touch with magnet | ⚠️ Resa magnetica, piuttosto sintetica ma con senso fisico, da decidere secondo il tono del video |
| `chime-crystal` | Crystal chime | ⚠️ Campanelli di cristallo, un suono di effetto luminoso/decorativo più che di feedback UI, si può usare anche come `light/` |
| `pop-electric` | Electric pop | ⚠️ Pop elettronico, utilizzabile nelle raffiche, un po' sintetico se singolo |
| `ui-select-click` | Select click | ⚠️ Click di interfaccia, più pulito dei seguenti |
| `ui-click-tone` | Cool interface click tone | ❌ tone sintetico |
| `ui-confirm-bleep` | High tech bleep confirmation | ❌ bleep sintetico |
| `ui-confirm-tone` | Confirmation tone | ❌ tone sintetico |
| `ui-tone-quick` | Digital quick tone | ❌ tone sintetico |
| `ui-success-soft` | Success software tone | ❌ tone sintetico (la semantica «success» è proprio quella bocciata nel caso di riferimento di S1) |
| `ui-notify-tech` | Technology notification | ❌ suono di notifica |
| `ui-message-pop` | Message pop alert | ❌ suono di notifica |
| `ui-popup-dry` | Dry pop up notification alert | ❌ suono di notifica |
| `ui-option-select` | Interface option select | ❌ suono sintetico di interfaccia |
| `ui-select-modern` | Modern technology select | ❌ suono sintetico di interfaccia |

Come si usano:
- ✅ Prima fascia: si possono usare direttamente come foley di azioni di interazione (l'interruttore di `theme-switch-moves`, il cambio di posizione di `segmented-thumb-hero`).
- ⚠️ Seconda fascia: **vanno provati nel contesto del video finito** prima di decidere, non ascoltati da soli.
- ❌ Terza fascia: per default non si usano nei video promozionali di prodotto. **Eccezione**: quando il video vuole deliberatamente la narrazione del «sistema che parla» (annunci HUD, ricevute di conferma dell'AI, dimostrazioni di errore), allora è una scelta di stile intenzionale — secondo il «come si usa» di aesthetic-rules, la violazione intenzionale di un criterio va scritta nel documento di spiegazione del progetto.

La stessa disciplina di ascolto file per file vale per `data/` e `scifi/` (dove i suoni sintetici sono naturalmente molti), solo che l'uso di quelle due categorie è già per natura la resa «digitale/tecnologica», e non rischia come `ui/` di essere scambiata per un foley generico di interazione.

## 4. Tecniche di allineamento

### 4.1 Metodo di aggancio ai fotogrammi

- **Registro centrale dichiarativo**: `SFX: { from, src, volume }[]`, con un commento per ogni riga sull'azione a schermo corrispondente; il livello di render scorre l'array e avvolge ogni riga in un `<Sequence from={s.from}>`. La tabella dei numeri di fotogramma e quella dello storyboard (`AIFL_SHOTS`) stanno nello stesso file per poterle confrontare (S2).
- **I campioni lunghi si troncano con Sequence, non si montano tagliando il file audio**: `keyboard.mp3` (materiale originale di 19.6s) riceve `durationInFrames` di 24f o 44f secondo il contesto; tutti gli altri usano uniformemente 90f, in modo che i materiali ≤3s si riproducano fino in fondo. La durata dell'audio è esattamente uguale a quella dell'azione a schermo (S4). **Nella libreria 21 file durano più di 5s e devono avere `durationInFrames` esplicito**: con il default di 90f continuerebbero a suonare dopo la fine dell'azione (vedi la tabella sotto).
- **Livelli di volume**: BGM a 0.34 come base, SFX nell'intervallo normale 0.2–0.6 — la conferma del click a 0.6 è il più forte, la coda della raffica di pop a 0.25 è il più leggero, e con il volume si esprime «quanto è importante questo beat» (lo 0.14 che compariva in passato veniva dalla raffica di pluck della v2, poi cancellata, e non fa parte dell'intervallo definitivo). **Ma la premessa dello 0.2–0.6 è che il picco del materiale sia vicino a 0dB**: `volume` è un coefficiente moltiplicativo, non un volume obiettivo, e i 7 file della libreria registrati piano (picco <-12dB) anche con 1.0 possono comunque essere coperti dalla BGM — la prima scelta è cambiare materiale o pre-normalizzare, e se necessario si può dare un guadagno >1 (Remotion lo supporta, ma l'anteprima lo limita a 1.0, quindi il picco va verificato sul prodotto renderizzato). Elenco e tre vie d'uscita qui sotto. Dopo l'aggancio si ascolta sul prodotto renderizzato, senza fidarsi solo dei numeri.

#### Campioni lunghi che richiedono un troncamento esplicito (>5s, 21 file)

| File | Durata | Uso |
|---|---|---|
| `scifi/scifi-computer-ambience` | 23.5s | Rumore di fondo, steso per un'intera inquadratura |
| `film/projector-spin-antique` | 21.7s | Rumore di fondo/loop, da tagliare per segmento |
| `text/keyboard` | 19.6s | Segmento di digitazione, nel video modello tagliato a 24f / 44f |
| `text/write-blackboard` | 13.9s | Segmento di tracciato di linee, da tagliare secondo la durata dei tratti |
| `mech/mech-robotic-futuristic` | 9.6s | Intero assemblaggio/deformazione |
| `camera/camera-autofocus` | 9.6s | Messa a fuoco, di solito si usano solo i primi 10–20f |
| `paper/paper-book-browse-fast` | 9.3s | Sfoglio continuo, da tagliare secondo il numero di pagine |
| `scifi/space-intro-futuristic` | 8.1s | Preparazione di apertura |
| `light/light-spell` | 8.0s | Intera accensione |
| `impact/impact-cine-big` | 7.9s | Atterraggio, con lunga coda di riverbero: tagliare la coda lo fa sembrare secco |
| `scifi/tech-hum-futuristic` | 6.0s | Rumore di fondo |
| `transition/wing-flutter` `swoosh-slow` `wind-pass-vibrate` | 5.0–5.7s | Movimenti di camera, da adattare alla durata del movimento |
| `paper/paper-wind-blow` | 5.5s | Intera dispersione dei fogli |
| `mech/metal-drop-scifi-small` | 5.5s | Assestamento, con coda |
| `light/light-aura` `light-transition-magic` | 5.1–5.5s | Coda dell'effetto luminoso |
| `impact/impact-movie-epic` | 5.1s | Atterraggio, con lunga coda |
| `data/power-up-electronic` | 5.0s | Intero avvio/accensione |
| `crowd/applause-rhythmic-loop` | 5.0s | Applausi in loop |

Criterio: i **rumori di fondo / loop** (ambience, hum, projector) si stendono per la durata dell'inquadratura; i **suoni di azione** si tagliano alla durata dell'azione; gli **impact con lunga coda di riverbero** (`impact-cine-big` `impact-movie-epic` `metal-drop-scifi-small`) lasciano decadere la coda in modo naturale, perché un taglio netto li fa sembrare secchi.

#### File registrati piano (picco <-12dB, 7 file)

**Prima va chiarita una cosa: `volume` è un coefficiente moltiplicativo, non un volume obiettivo.** `volume={1}` significa solo «riprodurre così com'è»: se il materiale è a -24.6dB, dopo 1.0 resta a -24.6dB. E il picco della BGM è vicino a 0dB e, steso a 0.34, sta intorno a -9.4dB, quindi anche portato al limite di 1.0 `data-load-os` resta 15dB sotto la BGM e **viene comunque coperto dalla base di batteria**. «Limitare il volume a 1.0» è un consiglio inefficace.

| File | Picco | Sotto la BGM (-9.4dB) di | Per superare la BGM (circa -6dB) serve |
|---|---|---|---|
| `data/data-load-os` | -24.6dB | -15.2dB | ~8.5x |
| `text/pencil-write-short` | -22.7dB | -13.3dB | ~6.8x |
| `text/write-fast` | -20.0dB | -10.6dB | ~5.0x |
| `transition/wing-flutter` | -17.9dB | -8.5dB | ~3.9x |
| `camera/ui-zoom-in` | -14.3dB | -4.9dB | ~2.6x |
| `counter/clock-knob-spin` | -14.0dB | -4.6dB | ~2.5x |
| `counter/clock-tick-single` | -13.9dB | -4.5dB | ~2.5x |

Tre vie d'uscita, in ordine di priorità:

1. **Cambiare materiale (prima scelta)**. Nella stessa categoria si cerca un sostituto con picco vicino a 0dB — `data/` ha altre 12 scelte, `counter/` 3, `text/` 12. Alzare il guadagno di un materiale leggero alza anche il rumore di fondo: cambiarlo con uno registrato bene è più comodo che salvarne uno.
2. **Pre-normalizzazione** (quando si vuole mantenere quel timbro). Si normalizza con ffmpeg prima di inserirlo in libreria, risolvendo tutto in una volta, e al momento dell'aggancio si può usare l'intervallo normale 0.2–0.6:
   ```bash
   ffmpeg -i in.mp3 -af "loudnorm=I=-16:TP=-1.5" out.mp3   # oppure -af "volume=8.5"
   ```
3. **Dare a `volume` un guadagno maggiore di 1**. Remotion **consente** `volume>1` e amplifica davvero — verificato in questo repo: `data-load-os` con `volume={4}` produce -12.7dB, con `{16}` produce -0.7dB (cioè 4x≈+12dB, 16x≈+24dB, in accordo con la conversione 20·log₁₀). Ho controllato il sorgente di Remotion: `validateMediaProps` blocca solo `volume<0`, non >1; il percorso Web Audio scrive il valore direttamente in `gainNode.gain`, senza limitarlo.
   Ci sono due premesse da conoscere:
   - **L'anteprima limita a 1.0**, perché `Math.min(volume, 1)` compare solo nel percorso di ripiego del tradizionale `<audio>.volume` (Safari / Web Audio disabilitato). Cioè **quello che si sente in anteprima può essere più debole del video finito**, e per giudicare ci si deve basare sul prodotto renderizzato.
   - **Alzare il guadagno alza anche il rumore di fondo e può causare clipping**. Dopo il render si controlla sempre il picco: se `max_volume` si avvicina a 0.0dB bisogna ridurre il guadagno o passare alla via 1/2:
     ```bash
     ffmpeg -hide_banner -i out.mp4 -af volumedetect -f null /dev/null 2>&1 | grep max_volume
     ```

Al contrario: la maggior parte dei file della libreria ha il picco vicino a 0dB, e dare 0.6 è già la grandezza del «beat più forte di tutto il video». Quando si aggiungono nuovi effetti alla libreria conviene annotare il picco:

```bash
ffmpeg -hide_banner -i <file>.mp3 -af volumedetect -f null /dev/null 2>&1 | grep max_volume
```

### 4.2 Cambio di tonalità e prevenzione dell'effetto mitragliatrice

**In questo repo è verificato che non c'è cambio di tonalità con playbackRate** (nell'intero repo del video modello `grep playbackRate` ha zero corrispondenze). Per evitare l'effetto mitragliatrice nelle raffiche di elementi dello stesso tipo si combinano tre mosse (S2), senza ricorrere al cambio di tonalità:

1. **Alternanza di due campioni**: nelle raffiche si usano due campioni simili a turno (nella raffica di 8 della distribuzione carte del video modello alternano pluck_002/pluck_001).
2. **Volume a gradini decrescenti**: decadimento lineare lungo la sequenza per dare un senso di distanza — nella versione definitiva i sei pop in raffica sono 0.40/0.37/0.34/0.31/0.28/0.25.
3. **Intervalli che seguono la curva di accelerazione dell'animazione**: gli intervalli della raffica si stringono seguendo il ritmo di accelerazione dell'immagine (8f→3f); quando diventa così fitta da impastarsi, **si fa sfumare deliberatamente il suono in un unico swoosh**, senza dare un suono a ciascuno — l'orecchio, come l'occhio, non distingue i singoli elementi quando si impastano.

Resa d'ascolto obiettivo: il tratto a raffica è un «ritmo che si riesce a contare», non una ripetizione meccanica (voce di autoverifica di S2).

### 4.3 riser→impact: la frase di chiusura dell'inquadratura

I tre beat fissi di una grande inquadratura (soprattutto l'outro):

```
riser-cine (inizio del tratto di assemblaggio/preparazione) → circa 35f dopo impact-deep-whoosh (atterraggio dello stamp del soggetto, picco di volume di tutto il video) → 25f dopo sparkle (effetto luminoso di coda)
```

Nel video modello f945→f980→f1005 è l'unica frase di tratto mai modificata dopo che la direzione sonora definitiva si era stabilita (nel video modello il file del beat centrale si chiamava `impact-cine.mp3`, già cancellato dalla libreria; il file equivalente nella libreria è `impact-deep-whoosh.mp3`, identico byte per byte, vedi 3.1) — il trio di preparazione dell'energia, punto di aggancio e coda è venuto bene al primo colpo. Altre piccole frasi riutilizzabili: cambio di scena = un colpo di `transition-soft`; uscita delle schede di testo = il suono unico `swoosh-quick`; conferma del click = `click-camera` (con il volume SFX più alto di tutto il video).

### 4.4 Lezione dalle rilavorazioni: il conto in ordine dei tre riagganciamenti

L'intera tabella SFX del video modello è stata riagganciata tre volte, di cui **due solo come costo collaterale di rilavorazioni dell'immagine** (S3):

| Volta | Origine | Natura |
|---|---|---|
| 1 | Direzione del timbro sbagliata (pacchetto da gioco→vocabolario cinematografico) | Rilavorazione del suono in sé, inevitabile |
| 2 | Cambio della timeline dell'immagine (lunghezza totale 1020→1085), traslazione di tutti i valori `from` della tabella | **Costo collaterale di aver agganciato il suono senza aver bloccato l'immagine** |
| 3 | Aggiunta di animazioni all'immagine del tratto del report settimanale, SFX di quel tratto riscritti | Come sopra (parziale) |

Resa in regola: **il suono si fa dopo il blocco dell'immagine; ogni modifica che cambia la durata / l'ordine delle inquadrature deve chiudersi con «riallineare l'intera tabella dei numeri di fotogramma SFX»** (S3). Controesempio: una volta il cambio di BGM e il rifacimento dell'immagine di deck-deal sono stati messi nello stesso commit, l'immagine è poi cambiata ancora e gli effetti sono stati agganciati inutilmente.

### 4.5 L'aggancio ai fotogrammi è sempre relativo all'inizio dell'inquadratura (shot), mai assoluto (regola rigida)

La tabella SFX del video modello aggancia **numeri di fotogramma assoluti**: un array in un solo file facilita la traslazione dell'intera tabella (il secondo riagganciamento è stato un solo diff), ma i fotogrammi assoluti significano riuso strutturale zero — se una qualsiasi inquadratura cambia durata, tutte le voci successive diventano invalide.

Come si fa: l'aggancio si scrive come `SHOTS.<shot>.from + offset` (scarto relativo all'inizio di quell'inquadratura; nei video a ritmo si scrive `beatF(n)`, vedi music-beat-sync.md). In questo modo, se i beat interni all'inquadratura non cambiano, modificare la durata di un'inquadratura precedente richiede di aggiornare un solo punto, la tabella dello storyboard, e gli SFX seguono automaticamente — la gran parte dei riagganciamenti si evita. Un nuovo progetto si scrive fin dall'inizio con l'aggancio relativo, senza mai scrivere numeri di fotogramma nudi.

### 4.6 Allineamento audio-video: due scarti da compensare (regola rigida)

L'intento di progetto è «il picco della sorgente audio cade sul fotogramma del beat target», ma dall'intento al video finito ci sono due scarti, che se non compensati si sommano — nelle misure di questo repo il colpo più forte è arrivato con 0,27s di ritardo, e si legge chiaramente come audio-video fuori sincrono; in un video a ritmo, uno scarto di 2–3 fotogrammi basta a far sì che lo spettatore non senta più «questo colpo segue la batteria», e un movimento di sync sul beat corretto viene letto come tremolio ingiustificato (caso di riferimento di S5). Formula unificata (calcolo in virgola mobile, arrotondamento all'ultimo passaggio):

```
Sequence.from = fotogramma del picco target − fotogrammi di ritardo del picco della sorgente − fotogrammi di scarto della traccia in uscita
```

**Scarto uno: scarto della traccia audio finale in uscita (da misurare per ogni pipeline di render).**
L'intera traccia audio del video renderizzato ha un ritardo fisso rispetto al video. La causa sta nella **catena di codifica / confezionamento in uscita**, non nel comportamento di `<Audio>` o di `Sequence.from`: il codificatore AAC ha un encoder priming (campioni di riscaldamento inseriti in testa), con un valore tipico a 48kHz di 2048 samples = 1.28f@30fps. In questo repo AiflPromo ha misurato un ritardo di 2032 samples per click e di 2066 samples per impact (≈1.27–1.29f), in linea con l'impronta del priming; inoltre la edit list della traccia audio del prodotto renderizzato (aifl-ref.mp4) (elst media time=0) non dichiara il ritaglio di quel padding iniziale, quindi dopo la decodifica si manifesta come scarto reale. Remotion segue ufficialmente un problema della stessa famiglia: remotion-dev/remotion#7099.

- **Si registra per pipeline, non per «video»**: lo scarto è determinato dai quattro elementi versione di Remotion + codec audio + sample rate + contenitore, e il valore misurato si archivia insieme ai quattro elementi; se i quattro elementi non cambiano si può riutilizzare, ma cambiandone uno qualsiasi va rimisurato. L'ordine di grandezza del priming varia con il codificatore (aac integrato di ffmpeg ≈1024, fdk-aac 2048, Apple ≈2112 samples), quindi non si può presupporre una costante.
- All'epoca di promo-ink è stato misurato **4f** (≈133ms/6400 samples), un ordine di grandezza ben oltre quello che il priming può spiegare, con causa non verificata — si conserva solo come dato di avvertimento che «una vecchia costante non si può trasportare da una pipeline all'altra», senza darne una spiegazione di meccanismo.

Metodo di misura (dopo il render; una volta misurato bene vale per tutta la pipeline):

```bash
ffmpeg -i out/promo.mp4 -vn -acodec pcm_s16le /tmp/render-audio.wav
```

Si prendono i **file originali** di 2–3 SFX netti e se ne fa la cross-correlazione normalizzata con la traccia audio renderizzata (basta `np.correlate` di numpy); la posizione del picco meno il numero di fotogramma di progetto è lo scarto; la misura è affidabile solo se i residui dei diversi probe sono coerenti, perché misurando un solo punto si può incappare nel ritardo di picco della sorgente stessa.

**Scarto due: ritardo di picco della sorgente audio stessa (da misurare file per file).**
In molti materiali il picco di energia non è all'inizio del file (attacco in crescendo, presa di fiato iniziale), e allineare all'inizio del file equivale ad arrivare in ritardo. Esempi misurati: brush-write 2f, paper-slide 10f, ink-char fino a 24f. La posizione del picco si individua con l'inviluppo di energia audio, e quando un nuovo effetto entra in libreria la si registra insieme a max_volume (vedi 4.1; è lo stesso principio di music-beat-sync §4, «i materiali si allineano sul picco interno, non sull'inizio del file»).

Implementazione a livello di render — lo schema `{ from, src, volume }` della tabella SFX di §4.1 resta invariato, e la scomposizione nei tre termini avviene nell'espressione di calcolo di `from` (la catena di verifica resta completa, senza mai modificare a mano i numeri di fotogramma uno per uno):

```tsx
// Misurato su questa pipeline: Remotion 4.x + AAC 48kHz mp4, 2026-08-23, cross-correlazione con due probe click/impact
const OUTPUT_AUDIO_OFFSET_F = 1.28;
const PEAK_F: Record<string, number> = { 'impact-deep-whoosh.mp3': 2 /* misurato file per file */ };
const sfxFrom = (targetPeakF: number, src: string) =>
  Math.max(0, Math.round(targetPeakF - (PEAK_F[src] ?? 0) - OUTPUT_AUDIO_OFFSET_F));
// Scrittura nella tabella: { from: sfxFrom(SHOTS.outro.from + 35, 'impact-deep-whoosh.mp3'), src: …, volume: 0.55 }
```

Due avvertenze sui limiti:
- **durationInFrames non si aumenta con lo scarto**: dopo che l'intera finestra è stata anticipata, inizio e fine si riallineano insieme all'orecchio; allungare la finestra di un effetto troncato (quelli che ritagliano un campione lungo con `durationInFrames` esplicito) farebbe riprodurre in più contenuto che andava tagliato.
- Il fallback `Math.max(0, …)` significa che i punti di aggancio entro circa i primi 2f del video non riescono a compensare tutto, e il residuo va annotato nella tabella di collaudo; i colpi forti in apertura è meglio non progettarli nei primi 2 fotogrammi.

Per la BGM vale lo stesso principio, ma la contabilità sta altrove: la costante della griglia musicale sorgente `SOURCE_BEAT0` resta il valore reale dell'analisi, senza toccarla, e lo scarto in uscita si imposta come costante a parte e partecipa alla conversione `beatT`, vedi music-beat-sync §5b — i due punti condividono lo stesso metodo di misura con cross-correlazione.

Collaudo: dopo la compensazione si rifà il render e si rilancia la cross-correlazione su 2–3 probe; un residuo ≤0.5f è accettabile.
