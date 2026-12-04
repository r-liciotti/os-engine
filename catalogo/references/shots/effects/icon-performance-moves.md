---
name: icon-performance-moves
in breve: performance dell'icona — attention-bounce, rimbalzo che chiede attenzione (l'icona salta più volte con altezza crescente + si schiaccia all'atterraggio + l'inquadratura ne è attratta)
quando usarla: segmenti con primo piano di un'icona a mezzo schermo; introduzione di una nuova funzione
durata: 156f (5.2s)
energia: introduzione che accumula tensione
tag: interaction
---

## Intento
Prima voce della categoria delle animazioni di icone nella libreria: l'icona è l'interprete ripreso da vicino
dall'inquadratura, non una micro-interazione nell'angolo della UI. attention-bounce è il linguaggio del Dock di macOS — l'icona
dell'app video-shotcraft nel Dock salta sul posto 4 volte, ogni volta più in alto (0.35→1.2 volte l'altezza dell'icona), a ogni atterraggio
si schiaccia (all'ultimo salto larghezza 1.2x altezza 0.8x) + schizzo a ondulazione, le icone vicine perdono gradualmente il fuoco, e al salto più alto l'inquadratura
si spinge leggermente verso l'icona dell'8% (ne è attratta); una volta assestata, si apre il pannello funzione «New in Shotcraft» — l'«attenzione dell'utente» viene
montata nella narrazione.

## Come si realizza
| Variante | Come si realizza | Quando usarla |
|----|------|------|
| A attention-bounce | rimbalzo balistico (durata ∝ √altezza) crescente + allungamento per la velocità in aria + schiacciamento di 2f all'atterraggio + schizzo a ondulazione, le icone vicine perdono il fuoco con rack focus, al salto di picco l'inquadratura fa zoom-in con scale 1.08, all'assestamento scatta l'etichetta d'angolo + il pannello si apre con spring | introdurre una nuova funzione: «guardami» → l'inquadratura la guarda → lei apre il pannello |

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| Dimensione dell'icona | 360–400px di altezza (primo piano a mezzo schermo; nella demo l'icona è 360) | una piccola icona nell'angolo che fa una performance non la vede nessuno — l'interprete deve occupare il posto centrale |
| Rimbalzi crescenti | 4 salti 0.35→0.6→0.85→1.2 volte l'altezza dell'icona, in aria 14/18/22/26f (∝ √altezza) | salti della stessa altezza si leggono come loading; solo quelli crescenti sono «chiamare sempre più forte»; se la durata non segue l'altezza si legge come assenza di peso |
| Schiacciamento all'atterraggio | contatto 2f, entità dello schiacciamento crescente 0.1→0.2 (ultimo salto larghezza 1.2x altezza 0.8x), nell'ultimo salto il coseno smorzato si stabilizza | senza squash non c'è peso |
| Zoom-in dell'inquadratura | ultimo salto 72–90f smooth spinge dell'8%; le vicine 30–96f sfocate fino a 7px, saturazione ridotta del 30% | il movimento dell'inquadratura mette in scena il punto di vista dello spettatore «attratto» |

## Insidie note
- La demo è stata tarata su materiale in scala di grigi/segnaposto — i parametri sono un punto di partenza della taratura e non la versione definitiva per la produzione,
  la prima volta in produzione vanno ricontrollati su materiale reale
- Nello stesso lotto bell-swing-alert (oscillazione della campanella) è stato scartato senza motivazione — le performance
  di icone con oscillazione appesa hanno una compatibilità dubbia; per nuove performance di icone preferisci il tipo con rimbalzo/esplosione
- La prima versione usciva dall'inquadratura (il punto più alto dell'ultimo salto sfondava), calcola in pixel l'altezza del rimbalzo e lo spazio libero sopra l'immagine
  (demo: terreno 960, icona 360, vertice dell'ultimo salto 168px, dopo lo zoom-in dell'8% circa 119px)
- Suono: a ogni atterraggio un «duk» con altezza crescente, all'apertura del pannello un leggero «ding»

## Implementazione di riferimento
demos/effects/icon-performance-moves/
(AttentionBounce.tsx)
