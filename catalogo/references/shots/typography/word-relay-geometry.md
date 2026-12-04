---
name: word-relay-geometry
in breve: tre parole di beneficio, ognuna con una propria staffetta geometrica esclusiva — grande cerchio tratteggiato che ruota decelerando + corsa di un arco a cometa → tre cerchi a linea continua che crescono con trim uno dopo l'altro e poi si stringono incastrandosi → uno sheen metallico cromato che passa e un battito dopo si chiude in bianco puro; la vecchia parola si riduce a 0.86 e svanisce, la nuova si rivela da contorno → riempimento
quando usarla: dichiarazioni di beneficio in tre punti (più veloce/migliore/più forte); paragrafi sui valori del marchio; avanzamento del tratto centrale che richiede «una parola, un mondo»
durata: circa 6.0s (180f@30fps: tre tratti da ≈60f ciascuno, sovrapposizione di 6f tra i tratti)
energia: medio-alta (avanzamento in tre battiti + movimento geometrico continuo + particelle di sfondo, nessun fotogramma fermo)
---

## Intento
La dichiarazione di beneficio in tre punti è molto facile da trasformare in tre schede con tagli netti. L'approccio a staffetta dà a ogni parola una
**geometria che appartiene solo a lei**: il cerchio tratteggiato è «sta girando» (veloce), tre cerchi agganciati che si stringono sono «si incastrano a vicenda» (stretto / migliore),
la scansione di luce metallica è «il materiale è duro» (forte) — la geometria stessa argomenta al posto dell'aggettivo. La terza parola
ha ricevuto il trattamento di promozione (scansione di sheen + chiusura in bianco), perché è la conclusione. Il pulviscolo di sfondo, la luce di scena condivisa e le tre
barre di avanzamento in basso cuciono i tre battiti in uno spazio continuo, altrimenti restano tre schede.

## Cuore del movimento
(versione demo: scheda cinematografica su scena buia graphite, elenco di parole Faster / Tighter / Stronger, coordinate native 1920×1080)
- Tre tratti disposti per fotogramma: Faster 2→62, Tighter 56→122, Stronger 116→180; ogni tratto entra in 14f (snappy,
  `scale 1.06→1` + 10px di sfocatura che si toglie), esce in 10f (exit con ease-in forte, `scale 1→0.86` + 12px di sfocatura in uscita),
  la sovrapposizione di 6f nel passaggio è un passaggio di testimone e non un taglio netto; l'ultimo tratto non ha uscita, dopo la chiusura in bianco hold di 22f
- Ogni parola ha tre strati di testo (230px/800, font statico Helvetica Neue): lo strato `outline` con `-webkit-text-stroke:2px`
  + riempimento trasparente, lo strato `fill` bianco puro — **il contorno arriva per primo in posizione, il riempimento si rivela dopo**; i tre strati condividono `padding: 0.08em 0.1em 0.28em`,
  altrimenti mask / background-clip disegnano solo dentro il box, tagliando la discendente della g e il margine destro dell'ultima lettera, e scoprendo lo strato di contorno sottostante
- Il riempimento delle prime due parole è una cancellazione orizzontale `mask-image` con bordo morbido ±7% (dopo l'ingresso parte a 10f, 18f, swift), l'opacità dello strato di contorno
  scende in sincrono a 0.2 lasciando un po' di immagine fantasma
- Geometria di Faster: grande cerchio tratteggiato (r=400, `dash 10 16`) + anello esterno di 120 tacche (r=452, rotazione lenta inversa),
  all'ingresso in 22f cresce da 0.4 a 1 con snappy, mentre ruota 160° in più frenando decelerando (sensazione di volano), poi ruota lentamente a velocità costante senza mai fermarsi; un arco a cometa bianco
  sfumato a 16 segmenti corre lungo r=400 a 7.5°/fotogramma — il «veloce» si legge dalla differenza di velocità di rotazione tra i due strati + la cometa
- Geometria di Tighter: tre cerchi a linea continua (r=218) `pathLength=1` + crescita con trim di dashoffset, l'attacco gira attorno al centro di ciascun cerchio
  `rotate(-90 cx 0)`, ritardi 0/6/12f, 22f ciascuno (out), un puntino luminoso sulla punta si spegne quando è tutto cresciuto; da 92f la distanza tra i tre cerchi
  340→300 si stringe in 14f (swift), all'assestamento la linea dei cerchi si illumina una volta, nei quattro punti di intersezione si accendono punti luminosi a rivetto a rombo (spuntano con overshoot)
  — lo «stretto» è un movimento di chiusura visibile
- Stronger senza geometria: da 120f contorno → gradiente cromato verticale (cima luminosa — vita scura — fondo luminoso); 124→148f una
  stretta banda bianca con tono caldo champagne (`100deg`, `background-size:300%`) scansiona da sinistra a destra; 146→158f si chiude in bianco puro + un impulso di bagliore,
  la fascia di luce orizzontale ai piedi si apre con snappy da larghezza 0.2, la luce principale della scena si illumina nello stesso battito — il trattamento di promozione riservato alla parola della conclusione
- Sotto la parola una frase secondaria da 40px dà la prova di prodotto (rise sale parola per parola, nella demo sono tre frasi promozionali di video-shotcraft), in alto a sinistra il contatore mono «01 / 03»,
  in alto a destra il marchio Jingke + il marchio tutto minuscolo video-shotcraft, in basso tre barre di avanzamento (texture di livello label);
  la camera per tutto il tempo 1→1.025 con avanzamento lentissimo smooth (senza tremare)

## Parametri
| Parametro | Valore tipico | Come si sente a regolarlo |
|------|--------|----------|
| tre periodi | ≈60f ciascuno, sovrapposizione 6f | circa 2s per parola è il minimo per «leggere la parola + guardare la geometria»; sovrapposizione <3f si legge come taglio netto, >12f le due parole sullo schermo competono |
| finestra di ingresso/uscita | ingresso 14f snappy / uscita 10f exit | l'uscita più breve dell'ingresso è giusta (l'uscita deve essere decisa); un'uscita con curva out si legge come «non vuole andarsene» |
| outline→fill | 18f swift, bordo morbido ±7%, outline resta a 0.2 | lasciare un po' di contorno come immagine fantasma è l'origine della resa, portandolo a 0 il testo si appiattisce; finestra >30f la cancellazione è lenta come una barra di caricamento |
| cerchio tratteggiato | r=400, `dash 10 16`, scale 0.4→1, ruota 160° in più all'ingresso e frena | la frenata è la prima prova del «veloce»; con partenza di scale >0.7 non c'è il «crescere» |
| arco a cometa | 7.5°/fotogramma, 16 segmenti sfumati | almeno 8 volte più veloce dell'anello per leggere la «differenza di velocità»; con meno di 8 segmenti la coda si spezza in una linea tratteggiata |
| crescita con trim | ritardo 6f/cerchio, 22f ciascuno | la differenza di fase è la chiave dell'«agganciarsi uno dopo l'altro», una crescita simultanea si legge come tre cerchi indipendenti |
| chiusura | distanza 340→300 (14f swift) + rivetti nelle intersezioni | con una quantità di chiusura <20px non si vede il movimento; >60px i tre cerchi si ammassano in un grumo |
| scansione sheen | `100deg`, `background-size:300%`, 24f smooth | 300% garantisce che la banda bianca occupi solo un breve tratto della larghezza del testo (= riflesso metallico); lo strato cromato di base non si può togliere, altrimenti prima della scansione è un blocco di testo grigio |
| chiusura in bianco | 12f + impulso di bagliore + fascia di luce ai piedi | questo passaggio è l'unico trattamento di «conclusione» del video; eliminandolo le tre parole sono di pari livello e il terzo punto non ha un punto d'arrivo |
| corpo e colori | parola 230px/800, frase secondaria 40px, geometria `rgba(236,238,244,.42)`, scena buia graphite | la geometria più scura del testo di un gradino è la gerarchia, una geometria più luminosa del testo ruba la scena al protagonista |

## Insidie note
- la demo è tarata su materiale in scala di grigi/segnaposto — i parametri sono un punto di partenza, non la versione
  definitiva; il primo uso reale va ricontrollato con il materiale vero
- **le tre parole devono essere tre punti con la stessa sintassi (nella demo sono tutte parole comparative, 6–8 lettere)**:
  i periodi sono di uguale lunghezza, e quando la differenza di lunghezza delle parole è grande la geometria (raggi dei cerchi, distanze) sono coordinate fisse,
  una parola lunga sfonda il cerchio tratteggiato o schiaccia i cerchi agganciati — cambiando la lista di parole si regolano insieme r e la distanza di chiusura
- `-webkit-text-stroke` è una proprietà con prefisso: esiste solo in Chromium/WebKit, in Firefox lo strato di contorno
  è direttamente trasparente (la parola scompare). Il render di Remotion usa Chromium e non ci sono problemi, ma nell'ambiente di anteprima occorre fare attenzione
- la normalizzazione `pathLength=1` usata dal trim SVG su alcune versioni vecchie dei browser ha un supporto incompleto per `<circle>`,
  il risultato degradato è che il cerchio viene disegnato tutto in una volta (si perde la sensazione di crescita) — nel portare il codice verificare prima un fotogramma sul
  renderer di destinazione
- il trim in uscita è «trim in ingresso meno seg in uscita» con sottrazione diretta: se le due finestre sono troppo vicine
  (lunghezza del tratto <40f) si inizia a ritirare prima di aver finito di crescere, e del cerchio si disegna solo un breve tratto
- lo strato sheen e lo strato fill sono due DOM sovrapposti: il passaggio avviene con un incrocio di opacità, se la finestra `white`
  e la finestra `sh` vengono regolate con una sovrapposizione insufficiente, per 1–2 fotogrammi entrambi gli strati sono semitrasparenti (il testo diventa grigio)
- il trattamento di promozione della terza parola si può dare una volta sola: se tutte e tre le parole del video hanno lo sheen non c'è più senso di conclusione
  (spirito di deduplicazione delle tecniche P4); sul piano sonoro i tre ingressi sono tre punti ritmici, la chiusura in bianco della terza parola merita
  un accento forte a sé, per la disciplina di abbinamento vedi sound-design.md

## Implementazione di riferimento
demos/typography/word-relay-geometry/
(WordRelayGeometry.tsx)
