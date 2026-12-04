---
name: product-card-progressive-assemble
in breve: La scheda di dettaglio si costruisce da sola come se i campi venissero afferrati uno a uno — un «cursore di riempimento» salta in anticipo da una cella all'altra; immagine → titolo → pill di categoria compaiono a turno con pop → dopo la comparsa il prezzo originale viene barrato e declassato, il nuovo prezzo nel colore d'accento salta fuori con spring → il testo si rivela riga per riga con blocchi di evidenziazione che passano da sinistra a destra → i campioni di colore si accendono → il pulsante si riempie; l'intera scheda avanza per tutto il tempo con uno scale lentissimo
quando usarla: dimostrazione delle capacità su pagine di dettaglio di prodotti/voci; inquadratura principale di narrazioni di tipo «estrazione strutturata», «compilazione automatica», «i dati crescono da soli»
durata: circa 5.7s (172f@30fps)
energia: media (tanti piccoli eventi continui e fitti, nessuna esplosione singola; il senso di avanzamento è mantenuto dalla spinta in avanti)
---

## Intento
Una scheda di dettaglio che compare direttamente in dissolvenza fa vedere allo spettatore solo «c'è una scheda». L'assestamento campo per campo trasforma invece la scheda in un **modulo che sta venendo compilato**:
ogni campo va al suo posto e l'attenzione dello spettatore viene condotta lungo la struttura informativa della scheda — dov'è l'immagine, dov'è il titolo,
dov'è il prezzo, dove sono i punti salienti del testo. Il declassamento del prezzo con barratura è l'unico evento semantico di tutto il video (non «compare» ma «cambia»),
e per questo è collocato nel punto più visibile del tratto centrale.

## Cuore del movimento
(demo: look porcellana bianca, coordinate native 1920; la scheda di dettaglio 1520×840 occupa il 79% della larghezza, il prodotto è video-shotcraft stesso: nell'immagine da studio c'è il marchio, il titolo è Shotcraft, i punti di forza e i campioni di colore sono suoi)
- La tabella dei tempi dei campi usa direttamente i numeri di fotogramma a 30fps: arrivo del cursore immagine 8 / titolo 20 / pill 30 / prezzo 42 / testo 76 / campioni di colore 96 / pulsante 114,
  i campi iniziano ad assestarsi 2f dopo l'arrivo del cursore; all'interno dello stesso gruppo l'intervallo è 3f (pill, righe di testo, campioni di colore), tra gruppi diversi 10–20f — la fittezza degli intervalli è il raggruppamento delle informazioni
- Cursore di riempimento: riquadro con contorno blu cobalto di 2.5px + alone tenue esterno di 6px + una piccola etichetta AUTOFILL, tra due riquadri di campo vicini usa un in-out asimmetrico
  (`cubic-bezier(.4,0,.2,1)`, 6f) interpolando insieme posizione e larghezza/altezza; alla fine si ritira nel pulsante (ease-in con dissolvenza di 8f). È l'unico effetto di luce di tutto il video
- Slot a scheletro: prima dell'assestamento del campo nello slot c'è una barra scheletro grigio chiaro, che all'assestamento sfuma con il progresso — «il modulo viene compilato» e non «gli elementi compaiono»
- Due tipi di assestamento: `rise` (salita di 10–26px + dissolvenza da sfocatura 6px→0, expo-out 14f) per immagine/titolo/prezzo/testo; `pop`
  (molla fisica damping 13, scale 0.4→1 con un overshoot visibile) per pill e campioni di colore; i piccoli con pop, i grandi con rise
- Declassamento del prezzo a f62 ($449 completamente assestato e poi hold di 18f): nella stessa finestra di 6f «scale 1→0.46 + diventa grigio + barratura da 9px che passa da sinistra»,
  da f63 il nuovo prezzo blu cobalto Free (Apache-2.0 open source) con molla (damping 14) si ridimensiona da 1.18 a 1, il chip OPEN SOURCE scivola dentro a f69
- Evidenziazione a pennarello: blocco di fondo blu cobalto al 16% `scaleX 0→1` (origin a sinistra), partenze a f86 / f90 di 6f ciascuna — più veloce dell'assestamento del campo, si legge come «la penna passa»
- Pulsante: il colore di fondo nero inchiostro dal f116 per 12f si riempie da sinistra a destra, il testo compare in dissolvenza a f122
- Respiro dell'intera scheda: `scale 1→1.035` (in-out asimmetrico) distribuito su 0–132f; ingresso 0–14f scale .96→1 + salita di 30px; negli ultimi 40f resta fermo in fermo immagine

## Parametri
| Parametro | Valore tipico | Come si sente |
|------|--------|----------|
| Tabella dei tempi dei campi | cursore 8/20/30/42/76/96/114, assestamento +2f | Intervallo di 3 fotogrammi tra campi dello stesso tipo, 10–20 fotogrammi tra tipi diversi; rendere tutto a intervalli uguali si legge come un appello meccanico |
| Salto del cursore | 6f, swift in-out, forma del riquadro che si deforma in sincronia | <4f si legge come un'apparizione improvvisa; >10f il cursore si trascina dietro il campo, e «afferrare in anticipo» diventa «selezionare a posteriori» |
| Corsa del singolo campo | 14f expo-out | Se la corsa è molto più grande dell'intervallo nel gruppo → più campi dello stesso gruppo si muovono insieme, e l'immagine è un «fiotto» e non un «punto» |
| Spostamento rise | 10–26px (secondo il corpo del testo) | I titoli grandi con spostamento grande, i caratteri piccoli con spostamento piccolo; >40px si scontra con il senso di direzione della spinta in avanti dell'intera scheda |
| pop | molla damping 13, 0.4→1 | Pill e campioni di colore sono piccoli e l'overshoot non urta i vicini, usare il pop su elementi grandi sembrerebbe dozzinale |
| Punto del declassamento del prezzo | f62 (hold di 18f dopo l'assestamento del prezzo) | Bisogna lasciare il tempo di «vedere bene prima il prezzo originale»; se appiccicato all'assestamento si legge come un prezzo scontato da sempre |
| spring del nuovo prezzo | damping 14, 1.18→1 | L'unico evento di ingrandimento con rimbalzo di tutto il video; abbassando lo smorzamento trema due volte e ruba l'attenzione all'azione di barratura accanto |
| Passaggio dell'evidenziazione | 6f, `scaleX` da sinistra | 5–6f è la velocità di un pennarello; >12f si legge come un gradiente di colore di sfondo e non come una sottolineatura |
| Spinta in avanti dell'intera scheda | `scale 1→1.035`, 0–132f | Distribuita su 4.4s è puro respiro; >8% la scheda urta il bordo dell'inquadratura |

## Insidie note
- I riquadri dei campi (punti di atterraggio del cursore) sono coordinate assolute scritte a mano: dopo aver cambiato il corpo del testo o i testi bisogna cambiare in parallelo i box della tabella `F`, altrimenti il cursore non inquadra più il campo
- L'ultimo campo si assesta a ~f128, dopo di che per ~1.3s c'è solo una lentissima spinta in avanti — è il tempo dato allo spettatore per leggere tutta la scheda, non tagliarlo come se fosse un bug
- Le tre righe di testo hanno `white-space: nowrap` scritto fisso, senza andare a capo (34px, larghezza riga ≤ 700px). Con testi più lunghi o in cinese escono dal bordo della scheda,
  in produzione bisogna ritarare corpo del testo e lunghezza delle righe
- Il nuovo prezzo e il chip dello sconto sono posizionati in modo assoluto (x stimata sulla larghezza di cifre in grassetto da 112px), se cambia il numero di cifre del prezzo vanno ridisposti, altrimenti il chip copre il testo
- Il contenuto è il modo di compilare di esempio di video-shotcraft ($449 barrato→Free, testi dei punti di forza, campioni di colore nei quattro colori del marchio; $449 è solo un prezzo originale indicativo), la parte riutilizzabile è la struttura dei campi stessa.
  Dopo il passaggio a dati di prodotto reali il numero dei campi spesso cambia, e la tabella dei tempi va rifatta secondo i nuovi raggruppamenti dei campi
- La partenza dell'evidenziazione (f86/90) è 8–9f dopo l'inizio dell'assestamento della riga (f78/81); cambiando il tempo di assestamento della riga bisogna cambiare in parallelo l'evidenziazione, altrimenti «l'evidenziazione arriva prima e il testo dopo»
- `BLUE` (blu cobalto) è l'unica fonte di tinta di tutta la scheda (cursore + nuovo prezzo + chip + evidenziazione), per cambiare il colore di marca basta cambiare l'accent del look; tutto il resto è in colori neutri

## Implementazione di riferimento
demos/ui-entrance/product-card-progressive-assemble/
(ProductCardProgressiveAssemble.tsx)
