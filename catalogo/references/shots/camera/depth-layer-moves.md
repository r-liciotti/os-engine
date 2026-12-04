---
name: depth-layer-moves
in breve: movimento di camera a profondità stratificata — binario con parallasse a più livelli: scorrimento orizzontale a gradiente di velocità su 3 strati che crea profondità, e quando il binario si ferma il protagonista si solleva
quando usarla: sezioni in cui uno screenshot piatto deve «avere spessore»: mazzo di card / elenco / pagina intera in scorrimento orizzontale
durata: 4–5.5s continui (demo 165f)
energia: media (di qualità, non di impatto)
---

## Intento
Traslare l'intera pagina è «guardare la pagina»; la profondità a strati è «essere dentro lo spazio della pagina». Il binario con parallasse aggiunge profondità allo scorrimento orizzontale (il principio della camera multipiano della Disney, la stessa resa del video di Linear).

## Cuore del movimento
- **Binario con parallasse (3 strati + strato di testo a 0x)**: lo stesso spostamento drive moltiplicato per un coefficiente per strato — sfondo con la pagina intera (0.35x + ingrandita di un gradino + blur 5px + desaturazione 0.7 + una velatura d'aria dello stesso colore densa in alto e leggera in basso, che si ritira a ambiente), strato intermedio con il mazzo di card reali (0.7x, strato principale di lettura, senza blur, due ombre morbide che cadono sul «piano del tavolo»), primo piano con blocchi fluttuanti (1.4x + blur 7px + ombra profonda e lontana + scia orizzontale in base alla velocità, che sfiorano la camera). La demo (MultiplaneReal) usa il beige caldo sand: il primo piano sono 5 capsule-etichetta ingrandite color terracotta / inchiostro (prese dalle etichette reali sulle card), e sopra al quadro è fissato uno strato di titolo immobile (0x: sopratitolo con logo video-shotcraft + wordmark, «Your page, in depth.» da 120px) — il testo sta fermo e il mondo si muove, e così la parallasse si legge ancora meglio
- Il binario ha un punto di arrivo: la quantità totale di drive è calcolata a ritroso in modo che «quando lo strato intermedio si ferma, card4 sia esattamente al centro dello schermo», in-out asimmetrico (bezier 0.45,0,0.18,1) di 130f; dopo l'arresto il protagonista si solleva (elevation 6→26, 1.035x, ~8f dopo la convergenza della posizione) + contorno terracotta + angolo «In focus», e il fotogramma finale è un poster; le coordinate del mondo delle capsule in primo piano sono disposte in modo che «all'arresto ne restino solo due, appoggiate sul bordo inferiore del quadro»
- Non si smonta l'impaginazione della pagina reale: la pagina intera è uno strato unico, gli elementi indipendenti sono ritagli che formano un altro strato — la relazione tra gli strati è «profondità di campo», non «pagina strappata»

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| Coefficienti di parallasse | 0.35 / 0.7 / 1.4 (+ strato di testo a 0x) | il gradiente deve essere ≥2 volte tra strati per essere distinguibile; strati ≤4 per non sovraccaricare |
| Ancore di livello | blur di sfondo e primo piano + desaturazione dello sfondo + velatura d'aria | senza ancore di blur/saturazione si legge come «adesivi che volano a caso» |
| Punto di arrivo del binario | drive ricavato a ritroso fino a centrare il protagonista | uno scorrimento a velocità costante senza arrivo si legge come uno screensaver; dopo l'arresto concedi un battito di sollevamento al protagonista |

## Insidie note
- Lo strato principale di lettura deve avere texture ad alta definizione e nessun blur — lo spettatore lo sta leggendo
- Un `filter: blur()` a schermo intero in tempo reale su un intero strato, variabile a ogni fotogramma, è costoso (misurato: il tempo di render può triplicare o più): il blur va messo sui piccoli elementi dentro lo strato, non sul contenitore dello strato che copre tutto il quadro
- La combinazione di parallasse e PageCam rot 3D (parallasse in ripresa obliqua) non è verificata: sul campo renderizza prima uno still per confermare
- I parametri sono stati calibrati su materiale segnaposto, non sono una versione definitiva da produzione reale: vanno riverificati al primo uso sul campo

## Implementazione di riferimento
demos/camera/depth-layer-moves/
(MultiplaneReal.tsx)
