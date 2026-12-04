---
name: carousel-3d
in breve: 8 schede disposte ad anello che compie un giro completo su se stesso (base a velocità costante + un passo con sosta ogni 45°); ogni scheda ruota solo attorno all'asse Y lungo l'anello e fa da billboard rivolta verso l'esterno; due strati, fronte e retro, con la stessa texture nello stesso verso e backface-visibility:hidden garantiscono che in ogni momento la scheda sia dritta e mai capovolta; la scheda davanti si accende, il sottotitolo sotto l'anello cambia testo di conseguenza e la camera resta inchiodata per tutto il tempo a una leggera angolazione dall'alto
quando usarla: presentazione ciclica di portfolio, librerie di modelli, elenchi di integrazioni; riprese di sfondo o hero di landing page che richiedono un loop senza giunture
durata: circa 5.6s (168f@30fps)
energia: media (moto stazionario che può ripetersi all'infinito, con una sosta ogni 45° a dare il ritmo)
---

## Intento
Il modo più semplice di mostrare «un gruppo di cose» è disporle in fila e farle scorrere di lato, ma lo scorrimento laterale ha un inizio e una fine. L'anello no: è ciclico per natura e lo spettatore, per quanto guardi, non ha mai l'impressione che «sia finito». Quello che questa scheda risolve davvero è il punto in cui un carousel ad anello più facilmente si rompe: il retro delle schede. La soluzione è la texture doppia nello stesso verso, così guardando dall'interno o dall'esterno dell'anello si vede la stessa scheda dritta, e in un giro completo non c'è un solo fotogramma con testo speculare o capovolto.

## Cuore del movimento
(versione demo: galleria di ricette di inquadrature di video-shotcraft su fondo scuro grafite e lime acido, schede 340×460, raggio 700px, coordinate native 1920×1080)
- La formula di posizionamento sull'anello è una sola riga: `transform: rotateY(i*360/N) translateZ(RADIUS)`: prima si ruota al proprio
  azimut, poi si spinge del raggio lungo il nuovo asse Z. Questo passaggio ottiene insieme la disposizione e il billboard: la normale della scheda guarda per natura verso l'esterno;
  la scheda che arriva davanti viene spinta di altri 44px lungo la normale (solo traslazione, nessuna rotazione), e alla sosta si legge come «selezionata»
- La rotazione dell'intero anello è affidata al livello padre: `ring.transform = rotateY(-spin)`, mentre il transform della scheda contiene solo la componente di posizionamento.
  **La scheda non ruota mai attorno a X o Z**: è questa la garanzia fondamentale del «sempre dritta»
- L'angolo di rotazione non è a velocità costante pura: `turn = 0.5·f/168 + 0.5·stepPart(f)`, con `stepPart` che fa un passo ogni 21f (8f di sosta + 13f di cambio posizione smooth).
  La base costante fa camminare l'anello sempre (stato stazionario del loop), lo strato a passi dà ogni 45° una «spinta e sosta»; 8 passi × 21f = 168f sono esattamente un giro,
  a f=168 turn=1, e primo e ultimo fotogramma si raccordano pixel per pixel
- Texture doppia nello stesso verso: front e back usano **la stessa faccia della scheda**, al back si aggiunge `rotateY(180deg)`,
  e entrambi gli strati hanno `backface-visibility:hidden`. Così dall'esterno dell'anello si vede il front e dall'interno il back, con contenuto
  orientato allo stesso modo; con un solo strato, arrivata sul lato posteriore dell'anello si vedrebbe testo speculare
- Accensione della scheda davanti: `hl = smooth(1 - |azimut|/26°)`, pilota il contorno fluorescente, il colore grafico (interpolazione grafite → giallo-verde fluorescente) e la quantità di spinta in fuori;
  il sottotitolo sotto l'anello (numero in mono + nome a 72px) scorre verso l'alto nella finestra di ritaglio seguendo lo strato a passi, cambia testo e si ferma alla sosta
- La camera è fissa, non si muove per un solo fotogramma: `perspective: 2200px`, contenitore dell'anello `translateZ(-RADIUS) rotateX(-9deg)`;
  la scheda davanti cade a z=0 (rasterizzata alla dimensione nativa, il testo non si sfoca), e tutto il movimento viene dalla rotazione dell'anello: è una «galleria» e non un «otto volante»
- Pavimento: un disco riflettente di 2.7 volte il raggio + un anello di 96 tacche (che ruota insieme all'anello) steso con `rotateX(90deg)` ai piedi delle schede; sopra, un anello riflesso con il pavimento come specchio
  `scaleY(-1)` (strato foglia al 8% di opacità + mask con sfumatura; l'opacità non si può applicare al contenitore preserve-3d, altrimenti l'intero anello viene appiattito)
- Prospettiva atmosferica: in base all'azimut della scheda `(1-cos θ)/2` si sovrappone alla faccia uno strato di colore di fondo (70% nella posizione più arretrata), così il davanti e il dietro dell'anello si leggono a colpo d'occhio

## Parametri
| Parametro | Valore tipico | Come si sente |
|------|--------|----------|
| Numero di schede | N=8 (intervallo di azimut 45°) | 8 schede su un raggio di 700px non si coprono tra loro davanti e dietro; oltre 12 le schede si schiacciano i bordi e va aumentato RADIUS di pari passo |
| Raggio | RADIUS=700px (scheda 340×460) | Raggio/larghezza scheda ≈2 è il punto ideale di densità; sotto 1.5 volte le schede sul retro dell'anello spuntano dalle fessure della scheda frontale e l'immagine si confonde |
| Composizione della velocità | 50% costante + 50% a passi (21f/passo, sosta 8f) | Con una quota a passi >70% alla sosta l'anello quasi si ferma e il loop si legge come «scatto»; con <30% la sensazione di sosta sparisce e si torna alla velocità costante piatta |
| Numero di giri | 1 giro in tutto il video (8 passi) | Giri e passi devono essere interi per fare il loop; se non lo sono, l'ultimo fotogramma salta |
| Prospettiva | `perspective: 2200px` | Rispetto al raggio di 700 è una prospettiva piuttosto piatta; sotto 1200 le schede vicine si ingrandiscono in modo esagerato e si legge un effetto fisheye |
| Angolo della camera | `rotateX(-9deg)` | È solo uno «sguardo leggermente dall'alto», giusto per mostrare il disco del pavimento e l'anello di tacche; oltre -20° l'anello si schiaccia in un'ellisse |
| Finestra di accensione | azimut ±26° | Finestra troppo larga: due schede vicine mezze accese insieme e il protagonista non è chiaro; troppo stretta: durante il cambio l'intero anello è grigio |
| Riflesso | opacità 8%, sfumatura da 62% | Oltre il 15% il testo nel riflesso è leggibile e litiga con il sottotitolo sotto |

## Insidie note
- Il loop stazionario è una caratteristica di questa scheda ma anche un suo limite: **non ha inizio né fine**. Le soste a passi danno il ritmo, ma come inquadratura principale
  resta piuttosto piatta, e conviene usarla come strato di sfondo, materiale loop o sovrapposta a testo in primo piano / movimenti di camera
- A ogni fotogramma si reimposta il transform delle 8 schede (`rotateY(i*45) translateZ(RADIUS + 44·hl)`): la componente di rotazione è costante,
  cambia solo la spinta lungo la normale in base all'accensione. Questo rende esplicito nel codice che «la scheda non partecipa alla rotazione»; non applicare la spinta sopra la rotazione
- `backface-visibility:hidden` in alcuni WebKit richiede il prefisso `-webkit-` (nel codice è già scritto due volte).
  Se si dimentica il prefisso si vedono insieme i due strati face e il contenuto della scheda si impasta
- La faccia della scheda è un segnaposto fatto a mano di scheda ricetta di inquadratura (numero in mono + grafica generata + grande numero + nome); in produzione va sostituita con screenshot reali,
  **e front/back devono avere lo stesso contenuto**, altrimenti viene meno la premessa della texture doppia nello stesso verso
- Quando l'anello arriva sul retro, la scheda è il «fronte che dà le spalle allo spettatore» (si guarda lo strato back), quindi il contenuto è sempre leggibile, ma significa anche che
  non c'è spazio per una «rivelazione girando la scheda». Per girare le schede bisogna abbandonare la soluzione backface-hidden e costruirne un'altra
- Sfondo scuro con luce morbida + facce grafite + oscuramento da prospettiva atmosferica formano un insieme; passando a fondo bianco, sia lo strato di oscuramento sia il riflesso vanno ricalibrati
  (l'oscuramento va cambiato in una miscela verso il colore di sfondo, l'opacità del riflesso ridotta a circa il 5%)
- La «scheda corrente» del sottotitolo si ricava dal numero del passo dello strato a passi, non dall'azimut reale: durante la sosta la base costante fa avanzare l'anello di circa 8.6° in più,
  per cui è normale che la scheda frontale sia leggermente a sinistra; se si cambia la quota a passi, bisogna verificare che durante la sosta la finestra di accensione (±26°) copra ancora questa deriva

## Implementazione di riferimento
demos/ui-entrance/carousel-3d/
(Carousel3D.tsx)
