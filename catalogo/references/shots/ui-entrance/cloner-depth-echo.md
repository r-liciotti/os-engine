---
name: cloner-depth-echo
in breve: Colonna di cloni: la scheda principale «fotocopia» all'istante 7 sosia semitrasparenti che si allineano in profondità in diagonale formando una fila, si fermano un battito e poi tutti accelerano e vengono risucchiati nell'originale, unendosi con un rimbalzo
quando usarla: punti di forza come «più copie / multi-tenant / senso di scala / elaborazione in blocco»; un'unica inquadratura che dice «uno = molti»
durata: 138f (circa 4.6s)
energia: media (tipo esposizione-e-chiusura)
---

## Intento
Traduzione in UI del linguaggio Cloner di Spline/C4D: una scheda principale «fa clic» e fotocopia 7 cloni
disposti a distanza uguale all'indietro lungo l'asse Z (intervallo 250px, opacità da 100% a 28% in calo, più sono lontani più resta solo il contorno),
che compaiono con stagger a formare una colonna; si resta fermi ~32f perché lo spettatore riesca a contare «ce ne sono tanti»; poi tutti accelerano con ease-in e vengono risucchiati
nell'originale fino a unirsi, e nell'istante dell'unione l'originale rimbalza a 1.06x chiudendo il movimento. La demo concretizza «uno = molti» in un punto di forza preciso:
una scheda di rendering video-shotcraft (launch-film) × 8 inquadrature; al momento dell'unione gli 8 slot di inquadratura sul fondo della scheda si accendono insieme e il titolo cade con «One prompt. / Eight shots.». La divisione dei compiti con il parallasse di depth-layer-moves
(contenuti diversi su strati) è: questo è un array di echi a distanza uguale dello **stesso contenuto**, e il significato è la scala,
non lo spazio.

## Parametri
| Parametro | Valore tipico | Come si sente |
|------|--------|----------|
| Disposizione in profondità | vera prospettiva 3D perspective 1500, punto di fuga in alto a sinistra (360,120); translateZ dei cloni = −250·idx, più dx=−58·idx / dy=−6·idx | **Il punto critico**: con solo translateZ e il punto di fuga al centro i cloni sono tutti coperti dall'originale (non percepibili); spostando il punto di fuga in un angolo dell'immagine, l'arretramento stesso dispone la colonna verso quell'angolo |
| Numero di cloni / intervallo | 7 / 250px | Meno di 5 non si legge come «fila», più di 9 la coda si impasta in una macchia |
| Decadimento | opacità da 100% a 28% lineare; il riempimento sbiadisce e resta solo il contorno nel colore d'accento; più sono lontani, in aggiunta, una sfocatura di profondità da 0 a 1.6px | Più lontano = più pallido, «solo contorno» = prova di profondità; i cloni conservano solo barra superiore + linea spezzata + numero dell'inquadratura, non ripetere le grandi cifre (si accumulano in un groviglio illeggibile) |
| Apertura / risucchio | spring con stagger di 2.2f ciascuno (damping 15, un leggero overshoot); risucchio con ease-in forte di 10f sincrono per tutti, con scia di motion blur secondo la velocità in profondità | L'apertura deve essere sfalsata (effetto fotocopia), il risucchio sincrono (effetto chiusura): il ritmo asimmetrico è voluto |
| Sosta | 32f, durante i quali la camera si avvicina lentissimo del 2% + la colonna ha una lieve deriva di parallasse | Una sosta troppo breve non permette di contare «ce ne sono tanti», completamente fermo diventa un fotogramma morto |
| Unione | impulso singolo sin della scheda principale a 1.06x + un lampo di contorno nel colore d'accento (decadimento 14f); nello stesso fotogramma gli slot di inquadratura si accendono tutti e il contatore rimbalza | Un risucchio senza rimbalzo si legge come dissolvenza; il rimbalzo = prova di massa |
| Conteggio | in basso a sinistra 260px «×N», a ogni clone che spunta scorre di una cifra (5f, la cifra uscente sale e sfuma + sfocatura verticale secondo la velocità) | Il conteggio trasforma la «scala» da immagine a numero; la cifra che scorre non va ritagliata con overflow, altrimenti il glow viene tagliato a riquadro |

## Insidie note
- La demo è tarata su una scheda di rendering video-shotcraft fatta a mano (fondo scuro lime): i parametri sono un punto di partenza per la taratura e non una versione definitiva di produzione,
  al primo uso reale vanno riverificati con il materiale vero
- I cloni vanno renderizzati da dietro in avanti per avere le occlusioni corrette; con opacità ≤0.005 vengono smontati
- Le altre due voci dello stesso lotto di canali 3D (piatto spesso girevole scartato, corridoio da rivedere): sono presentazioni pure
  e la compatibilità con i movimenti di camera 3D è dubbia; questa scheda supera il muro grazie all'azione narrativa «apertura-risucchio»,
  nell'uso reale non va degradata a una semplice esposizione statica della colonna
- Suono: l'apertura è una serie di sottili «clic» sfalsati, il risucchio un whoosh ascendente, l'unione un «tonf» pieno

## Implementazione di riferimento
demos/ui-entrance/cloner-depth-echo/
(ClonerDepthEcho.tsx)
