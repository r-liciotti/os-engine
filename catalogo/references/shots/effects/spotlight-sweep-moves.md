---
name: spotlight-sweep-moves
in breve: rivelazione con faro su scena scura, tre varianti — A passaggio sveglia-e-dorme (dove arriva la luce si accende, quando la luce se ne va si spegne), B bagliore lungo il bordo con panoramica orizzontale (luce viola che si infiltra lungo i bordi della UI + faro che si sposta a destra a velocità costante), C rivelazione a velocità costante dall'angolo (un faro radiale si espande a velocità costante dall'angolo e illumina l'intero schermo); presentazione di UI in cui «la luce è narrazione» in un nero totale
quando usarla: presentare uno per uno pannelli/aree funzionali della UI in un video di brand dai toni scuri; «accendere» l'interfaccia per farla entrare in scena in apertura su nero; transizioni di luce tra segmenti
durata: una singola variante 3.5–4.5s; A/B si possono concatenare in un tratto di giro d'orizzonte
energia: medio-bassa (sobria, misteriosa, il punto esplosivo è l'istante dell'«accensione»)
tag: ui-entrance, transition
---

## Intento
Nel nero lo spettatore vede solo ciò che la luce gli fa vedere — il faro è illuminazione ma anche movimento di camera e montaggio:
dove arriva la luce entra in scena, quando la luce se ne va c'è l'inchino finale. Le tre varianti condividono l'elemento d'identità della
«linea di luce viola con bagliore lungo il bordo» (la linea di luce corre lungo il bordo della UI/il logo/il bordo superiore, il bagliore deve essere luminoso e sfocato, è la luce che
«accarezza» l'interfaccia e non un'animazione di contorno). Il punto vitale è la **velocità costante**: lo spostamento/l'espansione del faro
è rigorosamente linear — un easing darebbe alla luce una «intenzione», solo la velocità costante si legge come il passaggio meccanico di un proiettore
(caso di riferimento della variante C: linear ma con raggio finale troppo grande = saturazione già nel primo 1/4, e la percezione non è comunque a velocità costante).

## Cuore del movimento
**A passaggio sveglia-e-dorme** (glow-wake-sleep-panel): la maschera di rivelazione radial segue la testa di luce da sinistra
a destra a velocità costante, fuori dall'area tutto nero; la linea di luce viola lungo il bordo superiore con tre strati di bagliore (blur26 largo e sfocato+
blur9 strato intermedio+nucleo luminoso+strato rosa sfasato) corre in sincrono con il passaggio della luce, quando passa sul logo boxShadow
disegna la luce, al bordo destro si accende un residuo verticale di luce; nel tratto finale la luce se ne va e il pannello affonda nell'oscurità — c'è il risveglio e c'è il sonno.
**B bagliore lungo il bordo con panoramica orizzontale** (slide-spotlight-pan): la linea di luce è ancorata al bordo del pannello (prima gira
intorno al bordo verticale dell'angolo in alto a sinistra, dopo l'angolo corre in orizzontale lungo il bordo superiore), l'alone viola si infiltra all'interno del bordo superiore della UI (la luce
filtra dal bordo nell'interfaccia); la testa del faro si sposta a destra a velocità costante rivelando, e il pannello nello stesso tempo scorre a sinistra a velocità costante = sensazione di panoramica della camera verso destra.
**C rivelazione a velocità costante dall'angolo** (corner-spotlight-reveal): il raggio del faro radiale nell'angolo in alto a sinistra
si espande rigorosamente in linear, ciò che è illuminato si rivela, ciò che non è illuminato affonda nel nero, alla fine tutto acceso (la luce è la transizione).

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| Spostamento/espansione del faro | linear per tutto il tempo, easing zero | **la velocità costante è il punto vitale** — easing zero per tutto il tempo; con un ease la luce si legge come dotata di intenzione soggettiva |
| Raggio finale di C | copre l'intero schermo esattamente alla fine del video (1300@1080p/100f) | raggio finale troppo grande = saturazione anticipata e falsa velocità costante: il campionamento della luminosità deve salire in modo uniforme per tutto il tempo (misurati 8/46/101/…/238) |
| Bagliore della linea lungo il bordo | 3–4 strati (blur26+blur9+nucleo luminoso+rosa sfasato) | con pochi strati si legge come contorno sottile; il bagliore deve essere abbastanza luminoso e sfocato per essere «luce» |
| Ancoraggio della linea di luce | rigorosamente aderente a bordo/bordo superiore/logo della UI | una linea di luce staccata dal bordo che fluttua = perde il significato di «accarezzare l'interfaccia» (caso di riferimento di rifacimento della variante A: persa la posizione la luce viola è finita sul bordo inferiore) |
| Maschera di rivelazione | gradiente radial con bordo duro leggermente sfocato (feather ~15%) | un bordo troppo duro sembra una maschera circolare; troppo sfocato e non c'è il confine tra «illuminato/non illuminato» |

## Insidie note
- La demo è stata tarata su materiale in scala di grigi/segnaposto — i parametri sono un punto di partenza della taratura e non la versione definitiva per la produzione,
  la prima volta in produzione vanno ricontrollati su materiale reale
- Divisione dei compiti con light-play-moves: quella è la scena di lucentezza su elementi/testo
  (sheen/respiro del bagliore); in questa scheda la luce è **movimento di camera e montaggio** (rivelazione/inchino finale/transizione),
  la luce decide cosa guarda lo spettatore
- Caso di riferimento di rifacimento delle tre varianti: il passaggio del faro deve accompagnarsi alla linea di luce lungo il bordo (la v1 aveva solo la maschera di rivelazione ed è stata tagliata con
  «modifica e poi guardiamo» — un faro nudo non ha identità, la luce viola lungo il bordo è la firma di questa tecnica)
- Nel video originale (clickup-30) la linea di luce all'angolo ha per un istante una dispersione cromatica arcobaleno, la demo non la fa; in produzione si può
  aggiungere un layer di dispersione di 1–2f nel fotogramma dell'angolo per dare qualità

## Implementazione di riferimento
demos/effects/spotlight-sweep-moves/
(CornerSpotlightReveal.tsx / GlowWakeSleepPanel.tsx / SlideSpotlightPan.tsx)
Video originale: clickup-30.mp4
