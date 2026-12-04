---
name: overhead-camera-moves
in breve: due varianti di ripresa dall'alto — tilt-reveal (rivelazione con raddrizzamento dell'inclinazione) e overhead-tabletop-drop (schieramento di card sul tavolo, scorrimento laterale e poi tuffo improvviso)
quando usarla: aperture/transizioni che raccontano con «l'angolo di inclinazione»: per l'establishing di una singola pagina usa A, per scegliere una tra più pagine in un giro usa B
durata: A 120f (4s) / B 140f (4.7s)
energia: A media / B medio-alta
tag: opening, transition
---

## Intento
Nella libreria la ripresa dall'alto è sempre mancata — crane-rise è un sollevamento con «traslazione + zoom» (l'angolo di inclinazione non cambia), e la variante C di space-camera, drone-dive, è una picchiata in discesa in un'unica inquadratura; queste due varianti fanno **raccontare all'angolo di inclinazione stesso**: A è rivelazione — l'intera pagina è distesa in rotateX e all'inizio si vede solo, sul bordo lontano, una stretta fascia prospettica luminosa (come il primo raggio di luce sulla linea dell'orizzonte), la camera «alza lo sguardo» e si raddrizza, e il contenuto entra nel campo visivo riga dopo riga, come se si scoprisse un disegno sul tavolo; B è scelta — tre card-pagina distese a formare uno schieramento sul tavolo, la camera in ripresa dall'alto scorre lateralmente e le sfiora una dopo l'altra (il tabletop di Wes Anderson), arrivata alla pagina bersaglio si tuffa di colpo e si raddrizza a schermo intero, «si fa il giro, e si sceglie questa». Scelta tra le varianti: apertura su una singola pagina usa A, transizione/apertura su più pagine usa B.

## Scelta tra le 2 varianti
| Variante | Come si fa | Quando usarla |
|----|------|------|
| A tilt-reveal | l'intera pagina ruota in rotateX 86° attorno alla cerniera del bordo inferiore, distesa a faccia in su, e si raddrizza in 40f (overshoot −2.2° e poi ritorno morbido); angolo/scala/posizione della cerniera/prospettiva/altezza del punto di vista condividono un unico avanzamento | apertura establishing; soggetto singolo |
| B overhead-tabletop-drop | lo schieramento di card è disteso a rotateX 62°, il tratto pan muove solo translateX in scorrimento laterale che sfiora le card, il tratto drop esegue in parallelo i tre canali angolo/scala/spostamento tuffandosi nella versione definitiva | scelta di una pagina dopo un giro su più pagine; adatta sia a transizione sia ad apertura |

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| A angolo dall'alto | rotateX 86° (f0–20 creep lentissimo fino a 83°) → −2.2° (f60, velocità azzerata) → 0° (f70), tratto principale EASE.swift in-out asimmetrico, ritorno dopo l'overshoot in smooth, transformOrigin 50% 100% (cerniera sul bordo inferiore) | la prima versione con −55° era troppo debole: a f0 si vede ancora mezza pagina, manca il suspense della «fascia stretta» (caso di riferimento da render reale); con il punto di vista sotto il piano della pagina si vede il retro (il testo nella fascia stretta è capovolto, caso di riferimento da render reale) — il punto di vista deve stare sopra la pagina; usare un out-cubic per ciascun tratto produce un salto di velocità alle giunture |
| A movimenti collegati | perspective 700→1500, y del punto di vista da 300px sopra la cerniera → centro del quadro; scale 2.5→0.84 (a regime si lascia un margine per vedere il palcoscenico), y della cerniera 600→935; la pozza di luce di sfondo e la polvere fluttuante scendono di 150px con parallasse inversa | se la perspective non è collegata, con l'angolo dall'alto iniziale non si ottiene la sensazione di «mostrare solo una fascia»; senza parallasse dello sfondo si legge come la pagina che ruota, non come la camera che si alza |
| A chiusura | camera a regime a f70; 38–82 la linea del grafico ad area viene tracciata, il punto luminoso di arrivo si accende a 80f; 70–120 avvicinamento lentissimo 1→1.018 | ampiezza dell'overshoot ≤3°, oltre si legge come una molla e non come una camera; 69f di immobilità totale sono troppi (> 1s di fotogrammi morti), nel hold serve un avvicinamento lentissimo |
| B tratto pan | 0–50f cambia solo translateX +760→−360 (smooth), angolo fermo; 50–58 sosta di 8f per la scelta (la bozza bersaglio si stacca di 16px dal tavolo, la sua luce zenitale si accende, le altre due si abbassano al 35%) | muovere l'angolo nel tratto pan = confondere due compiti (caso di riferimento: il pan fa il giro, il drop prende posizione); senza quel battito di scelta il tuffo si legge come casuale |
| B tratto drop | 58–86f tre canali in parallelo: rotateX 62→−1.6→0.5→0 (curva asimmetrica con partenza a velocità zero + ritorno smooth con overshoot), scale 1→2.04→2.0 (la partenza ha una preparazione di ritrazione di ~5%), translateX −360→0 | i tre canali devono procedere insieme; se si susseguono si leggono come due azioni; dopo che il pan si ferma, scattare direttamente con un out-cubic è un salto di velocità |
| B schieramento di card | card da 996×560 (rapporto esatto 16:9), la versione definitiva a scale 2.0 riempie esattamente lo schermo in vista frontale; ordine del transform translateX→rotateX→scale | con l'ordine sbagliato il pan produce una traiettoria ad arco |
| B pavimento | piano in grafite scuro + griglia sottilissima + per ogni bozza una pozza di luce zenitale/fascio volumetrico + etichetta stampata sotto la bozza (01 SHOTS…) | senza riferimento del pavimento, lo scorrimento laterale non lascia leggere che «la camera si muove»; il contrasto tavolo scuro/bozze bianche è il livello |
| B chiusura | camera a regime a f94; 98–118 dentro la pagina un blocco-inquadratura dorato scivola nello slot vuoto dello storyboard (un solo overshoot); 94–140 avvicinamento lentissimo 1→1.012 | 47f di immobilità completa dopo la versione definitiva sono troppo morti; dentro la pagina serve una piccola azione di chiusura |

## Insidie note
- La demo è stata calibrata e approvata su scala di grigi/materiale segnaposto — i parametri sono un punto di partenza per la regolazione, non una versione definitiva da produzione reale; al primo uso sul campo vanno riverificati con materiale reale
- Con prospettive ad ampio angolo le card devono avere backfaceVisibility hidden + translateZ(4px) come rete di sicurezza, altrimenti in alcuni fotogrammi compaiono errori di retro/profondità
- A e crane-rise-reveal nello stesso video: se ne sceglie una — sono entrambe rivelazioni d'apertura, e due «aperture di rivelazione» equivalgono a nessuna rivelazione
- Il blocco dell'angolo nel tratto pan di B è il punto decisivo (caso di riferimento sulla separazione dei compiti): il giro è il giro, il tuffo è il tuffo; se si mescolano, lo spettatore non capisce cosa vuole fare la camera
- Entrambe le varianti sono «grandi azioni di camera» e si escludono a vicenda con space-camera/crane-rise nella stessa sezione: una sezione può avere un solo operatore di camera

## Implementazione di riferimento
demos/camera/overhead-camera-moves/
(OverheadTabletopDrop.tsx / TiltReveal.tsx)
