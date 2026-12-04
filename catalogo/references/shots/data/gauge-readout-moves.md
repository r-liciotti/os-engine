---
name: gauge-readout-moves
in breve: Letture a strumento, due varianti — needle-sweep-selftest, ago che spazza l'arco intero (all'accensione l'ago scatta a fondo scala lungo tutto l'arco e poi ricade sul valore vero) e tape-scroll-fixed-pointer, nastro che scorre con indice fisso (l'indice non si muove, il nastro graduato gli scorre davanti con scatto finale e frenata)
quando usarla: Rituale d'apertura di una dashboard / rivelazione di indicatori di prestazione; A per l'effetto «accensione» con più quadranti, B per un singolo indicatore con un grande salto
durata: A 140f (4.7s) / B 150f (5s)
energia: medio-alta (rituale meccanico)
---

## Intento
Trasformare il «dire un valore» in un gesto fisico dello strumento. A è l'autodiagnosi all'accensione di un'auto: tre quadranti affiancati in una scheda, gli aghi scattano con un «zac» a fondo scala lungo tutto l'arco (270°), le tacche spazzate si accendono una dopo l'altra, poi gli aghi ricadono a molla e si fermano sul valore reale; i quadranti sono sfalsati nel tempo a formare un'onda, e nello stesso fotogramma in cui si fermano compare sotto il quadrante il valore — prima si accende la scala, poi si dice il numero, con un tono di giuramento d'apertura;
B usa la grammatica dell'indicatore di velocità di un aereo — una finestra di lettura + un indice inchiodato alla linea centrale del quadro, mentre il nastro graduato, alto quanto l'intera immagine, scorre per intero dietro la finestra: prima sale lento spingendo contro il vecchio limite superiore, dopo l'upgrade scatta (picco ~100px/f) e alla fine una frenata spring riporta il nastro con un rimbalzo in overshoot; «il mondo si muove, l'ago no», e la grandezza del valore diventa una distanza di spostamento visibile.

## Scelta tra le 2 varianti
| Variante | Come si fa | Quando usarla |
|----|------|------|
| A needle-sweep-selftest | si accendono superficie e anello esterno → andata dell'ago 12f ease-out fino a fondo scala (le tacche spazzate si accendono una dopo l'altra, ricaduta entro 24f) → ritorno a molla con overshoot di ~8° che oscilla e si ferma sul valore vero; tre quadranti sfalsati di 4f; nello stesso fotogramma dell'arresto il valore sotto il quadrante compare con overshoot e il nome dell'indicatore appare in dissolvenza; quando tutti sono fermi, una capsula di autodiagnosi Running self-test… → Ready to render | Apertura di dashboard / rituale di sistema pronto |
| B tape-scroll-fixed-pointer | translate del nastro graduato a tutta altezza: salita lenta contro la linea del vecchio limite superiore → la linea del limite si spezza → richiamo preparatorio 5 → scatto 22f (picco ~100px/f, motion blur verticale) → frenata spring con overshoot e rimbalzo fino alla posizione finale, il bug del nuovo limite superiore si ferma sull'indice; la lettura nella finestra si aggiorna in sincrono | Singolo indicatore con un grande salto (prestazioni raddoppiate / quota aumentata) |

## Parametri
| Parametro | Valore tipico | Come si sente la regolazione |
|------|------|----------|
| A ampiezza dello scatto | fondo scala 270°, ritorno appena raggiunto il massimo | Scattare solo fino al valore vero = nessun senso di rituale di autodiagnosi; il fondo scala e poi la ricaduta è il «prima si accende la scala»; le tacche spazzate all'andata (zona rossa inclusa) si accendono in sequenza |
| A overshoot | oscillazione di ~8° nella ricaduta (smorzamento della molla ricavato dalla corsa) | Senza overshoot si legge come un orologio digitale; l'overshoot è la massa di un ago meccanico |
| A scaglionamento | 4f per quadrante (sinistra→centro→destra) | Lo scatto simultaneo si legge come copia-incolla; lo scaglionamento forma un'onda |
| B velocità dello scatto | 5px per unità, picco ~100px/f (tratto del grande salto) | Troppo lento si legge come salita a velocità costante e «il mondo si muove» non regge; più il nastro è lungo e più serve il motion blur verticale |
| B frenata | overshoot spring (supera la posizione e rimbalza fino a fermarsi) | Il rimbalzo della proposta originale del vocabolario è la fonte del «bang»; fermarsi di colpo sarebbe un peccato |
| Immobilità vera | dopo la posizione finale ≥30f completamente bloccati (A: l'ultimo quadrante si ferma a ~66f, B: 110f con costante bloccata) | Per gli strumenti a lancetta il difetto peggiore è la deriva in coda |

## Insidie note
- La demo è stata tarata e approvata su materiale in scala di grigi/segnaposto: i parametri sono un punto di partenza per la taratura, non una versione definitiva per l'uso reale; al primo uso reale vanno riverificati con materiale vero
- Il ring-close-overfill (chiusura dell'anello con eccesso) dello stesso lotto è stato ritoccato e riesaminato senza note: la categoria dei progressi ad anello è da rifare, non va aggiunta in fretta come terza variante
- Il quadrante di A è un SVG disegnato a mano (tacche ad arco + ago); nell'uso reale con una vera dashboard conviene cercare prima un primo piano di un componente gauge già presente nella pagina, e costruirne uno solo se non c'è
- Suono: A lo scatto dell'ago con un «zac» + un «tac» all'arresto (uno per ciascun quadrante sfalsato); B nel tratto di scatto un suono di scorrimento a bassa frequenza, alla frenata un «bang» sordo

## Implementazione di riferimento
demos/data/gauge-readout-moves/
(NeedleSweepSelftest.tsx / TapeScrollFixedPointer.tsx)
