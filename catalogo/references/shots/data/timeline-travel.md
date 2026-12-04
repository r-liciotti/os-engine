---
name: timeline-travel
in breve: Spostamento orizzontale sulla linea del tempo — la camera accelera lungo un asse graduato orizzontale superando le tacche delle versioni, a ogni tacca una scheda si alza con un rimbalzo e si ferma un attimo, sull'ultima tacca frenata brusca e avvicinamento
quando usarla: Sezioni di changelog / milestone / storia dello sviluppo (un altro modo di girare «abbiamo sempre rilasciato»); divisione dei compiti con scroll-brake-moves: quella scheda frena una lista verticale, questa è un viaggio orizzontale nel tempo
durata: 4–5s
energia: medio-alta (inquadratura a ritmo accelerazione→frenata brusca)
tag: camera
---

## Intento
Girare la storia delle versioni del prodotto come un viaggio lungo la linea del tempo (caso di riferimento: la sigla di apertura di «The Kingdom» (film del 2007)): la camera compie uno spostamento orizzontale a velocità variabile in tre tempi — partenza lenta → scatto → frenata brusca; le tacche v1.0/v2.0/v3.0 sfilano una dopo l'altra, e a ogni tacca superata la scheda corrispondente si alza dalla linea con un rimbalzo spring — la storia lampeggia fuori dalla finestra, ci si ferma di colpo su «oggi» e si avvicina. La velocità stessa dice «si sviluppa in fretta», la frenata brusca dice «ora è ciò che conta di più».

## Fasi del movimento
| Fase | Fotogrammi di riferimento | Contenuto |
|------|------|------|
| 1 Riposo | f0–12 | Asse vuoto + prima tacca ferma |
| 2 Accelerazione e passaggio | ~f12–100 | translateX del livello mondo con easing a tratti: partenza lenta → scatto → frenata brusca nell'ultimo 12% |
| 3 Comparsa delle schede | durante il passaggio | La scheda inizia a rimbalzare 6f prima che la camera spazzi la tacca (spring damping ~11, overshoot evidente), si alza con scaleY avendo il bordo inferiore come asse |
| 4 Arresto e avvicinamento | 10f dal fotogramma di arresto | scale 1→1.28 avvicinandosi all'ultima tacca (out cubic), poi immobilità ≥30f |

## Parametri
| Parametro | Valore tipico | Come si sente la regolazione |
|------|------|----------|
| Curva di velocità | punti di ingresso [0,0.15,0.88,1]→uscita [0,0.055,0.9,1] | Se il tratto centrale non è abbastanza veloce non c'è «senso di viaggio»; a velocità costante dall'inizio alla fine è una presentazione PowerPoint da quattro soldi |
| Tempismo del rimbalzo | inizia a rimbalzare 6f prima che la camera arrivi alla tacca, ricavato a ritroso con camXAt | Se rimbalza solo all'arrivo lo spettatore se l'è già perso; troppo in anticipo si legge come un'anticipazione |
| Densità delle tacche | 3–5 tacche principali + alcuni puntini di tacche secondarie | I puntini secondari sono il riferimento per la sensazione di velocità: tolti, non si sente più la rapidità |
| Avvicinamento all'arresto | 1→1.28 / 10f | Senza avvicinamento la frenata è solo «si è fermato», con l'avvicinamento è «siamo arrivati» |

## Insidie note
- La demo è stata tarata e approvata su materiale in scala di grigi/segnaposto: i parametri sono un punto di partenza per la taratura, non una versione definitiva per l'uso reale; al primo uso reale vanno riverificati con materiale vero
- Se nel tratto centrale lo scatto è così veloce da sfocare le schede, si può sovrapporre CameraMotionBlur (solo sul tratto veloce, caso di riferimento del giro #8)
- Il budget di immobilità dopo l'arresto va riservato in anticipo: nella prima versione della demo l'immobilità era di soli 25f, sotto lo standard, e si è dovuto anticipare il fotogramma di arresto — nel costruire la timeline si riservano prima ≥30f per la parte finale e poi si calcola a ritroso la corsa
- Ogni scheda che si alza è uno spazio informativo: nell'uso reale va uno screenshot vero di un highlight della versione / una frase, e la velocità di passaggio deve garantire che almeno le ultime due schede siano leggibili (stessa origine di Q6)
- Suono: a ogni comparsa di scheda un leggero tick, all'arresto un impact (stessa origine di S2)

## Implementazione di riferimento
demos/data/timeline-travel/
(TimelineTravel.tsx)
