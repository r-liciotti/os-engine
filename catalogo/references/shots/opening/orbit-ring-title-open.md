---
name: orbit-ring-title-open
in breve: su un fondo scuro color grafite otto schede di contenuto scure 16:9, distribuite a 45° su un'ellisse 720×380, orbitano a velocità costante (il corpo della scheda non si inclina mai, la profondità è data solo da sin θ con scala ±12%, ordine z e scurimento/sfocatura in lontananza); mentre l'anello si apre, il contenuto delle schede resta congelato sul primo fotogramma e dopo f24 tutte e otto partono insieme; al centro un titolo a due livelli si sfoca-risolve lettera per lettera e scende fino ad assestarsi, e nell'istante in cui la parola chiave arriva, un blocco evidenziatore fluorescente la copre con un passaggio da sinistra e le lettere attraversate diventano inchiostro sul chiaro, poi emerge la riga secondaria in mono; opzionalmente nel finale l'intera riga sfuma sfocandosi, mentre l'anello continua a girare e passa il testimone all'inquadratura successiva
quando usarla: prima inquadratura di apertura = «questo prodotto ha un intero set di cose»; inquadratura di vetrina per libreria di materiali/libreria di template/matrice di funzioni/raccolta di casi; quando serve sostenere un'affermazione con immagini di prodotto in movimento reale, e non disporre screenshot in una griglia statica 3×3
durata: 150f (5s@30fps; dopo l'assestamento del blocco evidenziatore a f64, 2.9s di regime con giro e avvicinamento lentissimo; con HANDOFF_EXIT attivo l'uscita con passaggio di testimone parte a f118)
energia: media (l'unico movimento continuo è l'orbita a velocità costante, in tutto il video c'è un solo impatto: il passaggio del blocco evidenziatore)
tag: ui-entrance
---

## Intento
Un'apertura vuole dire «abbiamo un intero set di cose» e il modo più comune è disporre gli screenshot in una griglia — ma la griglia è ferma, lo spettatore
legge «un mucchio di immagini», non «un set di prodotti in movimento». Questa scheda trasforma l'esposizione in un **giro ad anello**: otto schede
orbitano a velocità costante lungo un'ellisse, c'è sempre una scheda che entra nel quadro e una che esce, l'immagine suggerisce da sola «c'è dell'altro», mentre il titolo
resta saldamente inchiodato al centro senza esserne disturbato.

Il compromesso chiave è che **il contenuto delle schede deve davvero essere in riproduzione**. Con screenshot statici sull'anello lo spettatore riconosce solo «un carosello»; con animazioni vere
dentro le schede lo stesso anello diventa subito «il prodotto al lavoro». Ma se otto schede partono insieme, otto animazioni si contendono la scena e nessuna si legge
— perciò nella fase di ingresso il contenuto delle schede viene **congelato sul primo fotogramma**, e solo dopo che l'anello si è aperto e il titolo è partito si avvia la riproduzione di tutte. L'attenzione
dello spettatore segue quindi quest'ordine: prima riconosce che è un giro di immagini di prodotto → legge il titolo → solo dopo nota che dentro le schede tutto si muove.

## Cuore del movimento
- **Posizionamento sull'anello**: `θ = -π/2 + i·2π/8 + t·0.3`, `x = 960 + cos θ·RX·ringScale`,
  `y = 540 + sin θ·RY·ringScale`. Un'ellisse con RY/RX ≈ 0.53 si legge come «un anello visto dall'alto»; un cerchio perfetto si legge come un piatto girevole.
  L'orbita ellittica stessa è disegnata come un filo sottilissimo in colore d'accento al 16% di trasparenza, tracciato con pathLength nell'ingresso 0–30f
- **Il corpo della scheda non si inclina mai**: la scheda cambia solo posizione seguendo θ, il suo transform è solo scala, senza alcuna rotazione.
  La profondità è affidata interamente a `depth = sin θ` (+1 = parte bassa del quadro, vicino; −1 = parte alta, lontano):
  `scale = 1 + 0.12·depth`, `zIndex = 10 + round(depth·5)`; in lontananza (depth<0) si sovrappone inoltre
  `blur(1.6·|depth|px)` + uno strato di scurimento (profondità di campo + prospettiva aerea), mentre in primo piano c'è un po' di luce dall'alto. Scala, ordine z e
  chiaroscuro devono essere guidati dallo stesso depth, altrimenti si ottiene «una scheda lontana che copre una vicina»
- **Ingresso dell'anello**: f0–24 `ringScale 0.62→1` (expo-out, nel primo terzo del tempo percorre l'80%), si apre dal centro;
  contemporaneamente le schede entrano in dissolvenza una per una, la scheda i parte da `2+1.5i` fotogrammi con dissolvenza di 11f e cresce da 0.9→1. Apertura e dissolvenza sovrapposte
  si leggono come «l'anello cresce», e non come «le schede incollate una a una»
- **Congelare il primo fotogramma e poi avviare**: il contenuto delle schede è avvolto in `<Freeze frame={max(0, frame - 24)}>`. Prima di f24
  tutte e otto le schede restano sul proprio fotogramma 0, da f24 entrano insieme nella normale linea temporale
- **Disaccoppiamento delle coordinate dentro la scheda**: il contenuto della scheda è disegnato a 960×540, all'esterno si riduce con `scale((CW·s)/960)` alla larghezza della scheda +
  `transform-origin: top left`. I componenti di contenuto non devono sapere di essere rimpiccioliti: nell'uso reale, sostituendoli con screenshot veri o con
  componenti di altre schede della libreria non si cambia una riga. Le schede di tratto usano `pathLength={1}` per il dash, e la lunghezza del path non influisce sul primo fotogramma
- **Titolo a due livelli con blur-slide lettera per lettera**: la riga superiore 64px in grigio secondario (parte da f10, sfalsamento 1f, 27f per lettera), la riga inferiore
  156px lettere grandi da protagonista (parte da f18, sfalsamento 2f, 32f per lettera — più pesante e più lenta). Ogni lettera ha due canali che partono insieme ma finiscono diversamente:
  la messa a fuoco dura l'intera durata della lettera (`blur (1-p)·fontSize/6`), la discesa occupa solo il primo terzo (`translateY (1-p)·fontSize·0.22`),
  ease quint-out. Prima si ferma lo spostamento e dopo la sfocatura: così la lettera ha la sensazione di «mettersi a fuoco anche dopo essersi assestata»
- **Passaggio del blocco evidenziatore + inversione**: `spring(frame-50, damping 20, stiffness 190)` guida `scaleX`
  (limite 1.03), `transform-origin: left center`, il blocco è più largo del testo di 0.14em a sinistra e a destra e sta sotto le lettere.
  Il testo si disegna in due strati: lo strato di testo bianco ritagliato a sinistra del fronte del blocco, lo strato di testo inchiostro (onAccent) ritagliato a destra del fronte;
  la posizione del fronte si converte nel box del testo con `(m·(W+0.28em) − 0.14em)/W` — dove passa, il testo si inverte, e si legge come «passato dall'evidenziatore»
- **Scrim del titolo**: sopra lo strato delle schede e sotto lo strato del testo si stende uno scrim radiale scuro, così le schede vicine che passano dietro il titolo vengono scurite
- **Hold**: da f40 a f150 tutto il quadro si avvicina del 2.5% in modo smooth, mentre l'anello continua a girare a velocità costante
- **Uscita (opzionale, HANDOFF_EXIT)**: da f118, per 10f, l'intera riga `opacity 1→0` + `blur 0→6.5px`,
  poi gira solo l'anello — si attiva quando nel video finito segue un crash-zoom / un taglio diretto attraverso una scena chiara; nella demo di una singola inquadratura ci si ferma sul poster completo
## Parametri
| Parametro | Valore tipico | Come regolarlo |
|------|--------|----------|
| Raggi dell'ellisse | RX=720 / RY=380 (scheda 400×225) | RY/RX≈0.53 è il punto ideale per un «anello visto dall'alto»; con rapporto →1 si legge come piatto circolare, →0.3 le schede si ammassano in una striscia sui bordi alto e basso |
| Numero di schede | 8 (intervallo angolare 45°) | 8 schede su questo raggio non si coprono a nessun angolo; con ≥10 schede RX/RY vanno aumentati insieme, altrimenti le schede vicine schiacciano il bordo |
| Velocità di orbita | 0.3 rad/s (in 5s circa 86°) | **Non accelerarla perché «sembra lenta»**: con >0.5 rad/s, le schede che attraversano il bordo del quadro danno una sensazione di strobo e rubano la scena |
| Ingresso dell'anello | f0–24, scale .62→1, expo-out | <15f sembra un popup; >30f quando il titolo parte l'anello sta ancora crescendo e le due cose si coprono a vicenda |
| Dissolvenza per scheda | scheda i da `2+1.5i` fotogrammi per 11f | Passo di 1.5f appena sufficiente a leggere «una dopo l'altra»; >3f l'ultima scheda arriva dopo il titolo |
| Fotogramma di avvio | PLAY_START=24f | Deve essere ≥ il fotogramma in cui l'anello ha finito di aprirsi; se anticipato, otto animazioni si contendono la scena già durante l'ingresso |
| Profondità | scala ±12%, sfocatura in lontananza ≤1.6px + scurimento | Con scala >15% le schede in alto si riducono a icone e l'anello si legge come un «tunnel prospettico»; con sfocatura >3px le schede lontane si leggono sporche |
| Titolo | riga superiore 64px/500 grigio + riga inferiore 156px/600 bianco | L'anello è sempre in movimento, la riga protagonista deve essere abbastanza grande e pesante da reggere; due righe con lo stesso corpo perdono la gerarchia |
| Ritmo lettera per lettera | riga superiore sfalsamento 1f/27f per lettera; riga inferiore sfalsamento 2f/32f per lettera | Lo sfalsamento di 1–2f dà la sensazione di «messa a fuoco d'insieme»; ≥3f si legge come macchina da scrivere lettera per lettera |
| Blocco evidenziatore | da f50, spring damping 20, verde-giallo fluorescente #c6f432 | Con damping <14 il bordo del blocco di colore rimbalza; su fondo scuro è l'unico blocco ad alta saturazione, non ne va dato un secondo |
| Riga secondaria | logo di video-shotcraft + wordmark minuscolo 30px + mono 26px «SHOT RECIPE CARDS» (spaziatura 0.2em), da f60 emerge in 16f | Il mono con spaziatura larga si legge come «nome in codice del prodotto»; con lo stesso font del titolo si legge come seconda riga di titolo; non scriverci numeri che invecchiano, come il numero di schede |
| Uscita (opzionale) | f118–128, blur 0→6.5px | L'intera riga si sfoca insieme; **un'uscita lettera per lettera si legge come un secondo ingresso** |
## Insidie note
- **La scheda non può inclinarsi seguendo θ**. Aggiungendo `rotate(θ)` alla scheda l'anello passa subito da «vetrina» a «montagne russe», e il testo
  dentro le schede si storce azzerando la leggibilità. La scheda cambia solo posizione, non angolo
- Il primo fotogramma del contenuto della scheda deve avere già uno scheletro statico (colore di fondo/bordo/etichetta/traccia su fondo scuro). Nella fase di congelamento si vede il fotogramma 0,
  e se l'animazione della scheda «si disegna dal nulla», nei 24f di ingresso si vedono otto schede vuote. Nella demo ogni scheda segnaposto è stata completata con
  una sparkline su fondo scuro / linee di bozza sbiadite / un prompt sempre presente, proprio perché il primo fotogramma non sia vuoto
- `zIndex` deve seguire depth. Se si fa solo la scala senza ordinare lo z, l'ordine del DOM fa sì che le schede dietro coprano quelle davanti,
  e l'effetto stereoscopico vicino-grande/lontano-piccolo salta all'istante
- Il blocco di colore del marker e il testo sono una coppia di livelli: blocco `zIndex:0` + testo `position:relative; zIndex:1`. Se manca
  il relative sul testo, il blocco copre il testo (nello stacking context gli elementi static vengono dopo quelli positioned)
- `white-space: nowrap` sul titolo è la premessa del blocco evidenziatore — l'espansione di 0.14em a sinistra e a destra del blocco e il ritaglio dell'inversione presuppongono che la
  locuzione evidenziata stia in un solo line box. Se va a capo, il blocco di colore si spezza su due righe in due tronconi. Se cambia il numero di lettere della parola evidenziata, va cambiata di pari passo la W nella conversione del fronte
- L'anello è uno strato di sfondo ma è sempre in movimento, perciò **non sovrapporgli un secondo elemento in movimento** (particelle, passaggio di luce, respiro
  del gradiente). C'è già un movimento continuo in scena, e un secondo impedisce di leggere la gerarchia
- Divisione dei compiti con `carousel-3d`: quella scheda è vero 3D (`rotateY + translateZ` + backface-hidden),
  le schede girano fino al retro dell'anello, adatte a una pura vetrina in loop senza giunzioni; questa scheda è una falsa profondità ellittica 2D, le schede sono sempre frontali verso lo spettatore,
  adatta all'apertura «anello di sfondo + titolo in primo piano». Se serve far voltare le carte si usa la prima, se serve un titolo che regga si usa questa
- Le otto schede della demo sono segnaposto DOM originali e generici (schede di prodotto scure + un unico colore d'accento fluorescente, ombra/chiaroscuro del bordo che variano con la profondità), senza alcuno screenshot di prodotto;
  nell'uso reale basta sostituire l'intero blocco con i tuoi componenti di schede o con screenshot reali di pagina, senza toccare una riga della grammatica dell'anello

## Implementazione di riferimento
demos/opening/orbit-ring-title-open/
(OrbitRingTitleOpen.tsx)
