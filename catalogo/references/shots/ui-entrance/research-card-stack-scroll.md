---
name: research-card-stack-scroll
in breve: Schede scure di articoli scientifici, una ogni 12 fotogrammi, volano al centro lungo l'asse in basso a destra e si sovrappongono; all'atterraggio c'è 1 fotogramma di compressione, solo la scheda in cima è resa interamente nitida con titolo + autori + abstract, le schede sotto si sfocano e si scuriscono in misura crescente con la profondità di accumulo lasciando visibile solo la barra del titolo, e la griglia orizzontale di sfondo scende in sincronia come riferimento di velocità
quando usarla: per comunicare l'ordine di grandezza «ho letto una grande quantità di materiale / ho elaborato una massa di documenti»; inquadratura delle capacità per prodotti di ricerca, di retrieval, di elaborazione batch
durata: circa 4.8s (144f@30fps)
energia: medio-alta (frequenza alta a velocità costante, nessuna esplosione ma pressione continua)
---

## Intento
Quello che si vuole dire è la «quantità», ma dare 13 schede in un colpo solo si legge come un muro. Si trasforma in catena di montaggio: le schede entrano una alla volta, ognuna viene
letta (la scheda in cima è sempre quella resa con il testo completo), e una volta letta affonda nella pila e si sfoca. Lo spettatore percepisce un flusso
continuo di elaborazione, non una pila statica. La griglia di sfondo che scende alla stessa velocità è il riferimento di velocità — senza di essa l'accumulo si leggerebbe come
«le schede restano ferme dov'erano e si rimpiccioliscono».

## Cuore del movimento
- L'asse dei tempi usa i numeri di fotogramma reali e non il t normalizzato: internamente `F=144`, il tempo locale di ogni scheda è `e = t*144 - i*12`,
  tutta l'orchestrazione (ingresso, accumulo, profondità) è scritta fissa con l'unità di ritmo `PER=12` fotogrammi
- L'ingresso è un'azione breve di 6 fotogrammi: `seg(clamp((e+6)/6), 0, 1, E.outCubic)` — attenzione, la partenza è `e=-6`,
  cioè la scheda comincia a volare 6 fotogrammi prima che arrivi il suo ritmo, `translateY(-40→0)` + `scale(0.94→1)`
- Squash all'atterraggio: con `e ∈ [0, 1.6)` lo scale sull'asse y viene moltiplicato in più per 0.97, schiacciando solo per 1.6 fotogrammi — così breve da non leggersi come
  deformazione, ma solo come «è stata battuta a fondo»
- Deriva di accumulo: dopo l'atterraggio `drift = e/12*30`, a ogni battuta 30px in basso e `XOFF=9`px a destra, formando un asse leggermente
  inclinato verso il basso a destra; l'esistenza dell'asse fa sì che le 13 schede non siano impilate in modo concentrico ma formino un mucchio con spessore
- Decadimento di profondità: `depth = min(1, drift/(30*3))` — decade fino in fondo entro tre battute, `blur(depth*4)` +
  `brightness(1-depth*0.25)`; più in basso `(drift-30*3.2)/(30*1.6)` porta l'opacity a 0 per il recupero
- Un solo fuoco: `focus = floor(f/12)`, solo la scheda con `i === focus` mostra il body (riga degli autori + 4 barre scheletro dell'abstract),
  le altre schede hanno il body direttamente a `opacity:0` e lasciano solo il titolo — «quella che si sta leggendo» è sempre una sola
- Griglia di sfondo: `translateY((f/12*30*S) % 24)`, la quantità di spostamento è derivata dallo stesso `GAP=30` del drift delle schede,
  quindi griglia e pila di schede hanno esattamente la stessa velocità; il modulo 24px la fa ciclare senza giunture

## Parametri
| Parametro | Valore tipico | Come si sente |
|------|--------|----------|
| Ritmo | PER=12 fotogrammi/scheda, 13 schede | 12f è il limite inferiore del «serrato ma leggibile»; <8f il titolo non fa in tempo a essere letto, >20f il senso di quantità crolla e diventa una presentazione scheda per scheda |
| Corsa d'ingresso | 6 fotogrammi (outCubic), anticipo -6 fotogrammi | La corsa è solo metà del ritmo → ogni scheda è già assestata prima dell'arrivo della successiva; con corsa ≥ PER due schede volano insieme |
| Spostamento/scala d'ingresso | `translateY(-40→0)`, `scale 0.94→1` | 40px rispetto all'altezza scheda di 96px è un'ampiezza piccola — la scheda «cade dentro» e non «vola dentro»; la differenza di scala è solo 0.06, di più si legge come popup |
| Compressione all'atterraggio | 1.6 fotogrammi, asse y ×0.97 | 3% è la quantità appena percepibile; >6% o durata >3f si vede una deformazione gommosa |
| Asse di accumulo | a ogni battuta y+30px, x+9px | Il rapporto 9/30 decide l'inclinazione dell'asse; azzerando x si diventa una sovrapposizione concentrica direttamente sotto e lo spessore scompare |
| Decadimento di profondità | `depth = drift/90`, blur 0→4px, brightness 1→0.75 | Decade completamente entro 90px (3 battute) → nell'immagine ci sono sempre circa 3 schede «semi-nitide»; allungando la distanza di decadimento il mucchio di schede sfocate in basso diventa troppo spesso e l'immagine si sporca |
| Finestra di recupero | dissolvenza da `drift > 96px`, a 0 entro 48px | Recuperare troppo presto fa vedere le schede sparire in mezzo all'immagine; troppo tardi sono in scena tutte e 13 e salgono sia il DOM sia il costo del blur |
| Sistema di coordinate del contenuto | logico 420×250, nel complesso `scale(min(W/420, H/250))` | Tutti i valori in pixel sono scritti nel sistema logico, cambiando le dimensioni della tela non serve rifare la disposizione; la scheda 296×96 e il corpo 9.5px sono valori logici |

## Insidie note
- Numero di schede e ritmo sono legati: `13 schede × 12 fotogrammi = 156 fotogrammi > F=144`, le ultime due a t=1 sono ancora in ingresso,
  e l'ultimo fotogramma non è statico e pulito. Per un finale in fermo immagine, portare il numero di schede entro `F/PER - 1` (con ritmo di 12 fotogrammi ≤11 schede)
- `focus = floor(f/12)` può superare il limite superiore del numero di schede (con f=144 focus=12, che è esattamente l'ultima scheda) — aggiungendo schede
  o cambiando il ritmo bisogna verificare che focus non punti a lungo a un indice inesistente, altrimenti si ha «nessuna scheda è nitida»
- Tutte le costanti di tempo sono scritte fisse sull'ipotesi dei 144 fotogrammi (`F=144`, `fr=f/F`). Cambiando la durata bisogna cambiare insieme F,
  altrimenti il ritmo si dilata con la durata e si perde la compattezza dei 12 fotogrammi
- I titoli sono 13 segnaposto di titoli di articoli dall'aspetto realistico, i numeri `preprint:24xx` sono generati dall'indice, in produzione vanno sostituiti con i titoli
  dei documenti reali del progetto; le larghezze delle barre scheletro dell'abstract generate da `rand(i*5+k)` sono pseudocasuali deterministiche, non sostituirle con Math.random
- Schede scure (sfondo `INK` + contorno `#2A2A2A`) sovrapposte a un fondo chiaro `#FAFAFA` sono la premessa di questo contrasto; se il colore delle schede
  si schiarisce, il decadimento di profondità `brightness(0.75)` quasi non si vede e bisogna passare a un decadimento con opacity o in scala di grigi

## Implementazione di riferimento
demos/ui-entrance/research-card-stack-scroll/
(ResearchCardStackScroll.tsx)
