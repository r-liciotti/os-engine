---
name: slam-entrance-moves
in breve: ingresso ad alta energia con schianto, tre varianti — kanada-perspective-snap arresto in prospettiva alla Kanada, score-slam punteggio che si schianta, impact-burst-kit kit d'urto al punto di caduta (con ripercussione sulle card vicine)
quando usarla: ingresso a pugno pesante di una card protagonista/card KPI; impact-feedback si occupa del feedback dopo l'atterraggio, questa scheda si occupa dell'ingresso stesso come urto
energia: alta
durata: tratto di azione di una singola variante 6–22f + onda residua dell'urto ~16f + hold ≥45f (demo: A 120f / B 135f / C 140f)
tag: ui-entrance
---

## Intento
Il limite superiore della forza del vocabolario di ingressi nella libreria è sempre stato il «dare le carte» di deck-deal-flyin — veloce ma non pesante.
Questa scheda aggiunge il livello dello «schianto», in tre sapori: A è il senso di direzione — la card viene scagliata contro
l'inquadratura con una prospettiva esagerata da fisheye, e con uno «schiocco» rimbalza e si appiattisce, l'eleganza della scuola Kanada dell'anime; B è il senso di peso — la card KPI
si schianta davanti all'inquadratura a 2.6 volte la dimensione, il trio di anello+polvere+scossa dello schermo esplode nello stesso fotogramma, il peso del pop-up di un punteggio sportivo; C è il senso di trasmissione — sopra il trio di B,
quando il fronte dell'onda d'urto passa sulle card vicine a destra e sinistra, le spinge via in modo visibile e poi le fa rimbalzare indietro, «questo colpo ha scosso i vicini», una cosa sola che dice l'entità della forza.
La scelta della variante segue l'esigenza narrativa: per dire allo spettatore «sta arrivando» usa A, «è pesante» usa B, «ha fatto tremare
tutta la scena» usa C.

## Scelta tra le 3 varianti
| Variante | Come si realizza | Quando usarla |
|----|------|------|
| A kanada-perspective-snap | perspective 260→1800px + rotate3d 62°→0 + scale 1.8→1 lanciato dentro in 18f (la posa si assesta dopo lo spostamento), negli ultimi 5f overshoot +6° con spring che appiattisce + linee di concentrazione, la lunga ombra obliqua si raddrizza | apparizione elegante di una singola card; tono tendente all'anime/leggero |
| B score-slam | la card si schianta davanti all'inquadratura da scale 2.6/rotate 5° in sei fotogrammi con ease-in(quad), nel fotogramma d'atterraggio anello d'urto+scintille di frammenti+scossa dello schermo+flash bianco nello stesso fotogramma, i numeri del punteggio atterrano una seconda volta con 3/6f di ritardo | comparsa di numeri di peso come KPI/punteggi |
| C impact-burst-kit | la card principale si schianta dall'inquadratura nello slot vuoto della pagina + il trio di B + il fronte dell'onda d'urto calcolato con precisione secondo raggio-distanza passa sulle card vicine nel fotogramma giusto, le card vicine vengono spinte fuori di 34px + rotate ±3.5° e tornano indietro smorzate | «tutta la scena trema» quando nella pagina ci sono già dei vicini |

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| Lancio di A | 18f: translateX −1350→0 con EASE.snappy (arresto brusco), prospettiva/torsione/scala con una curva a chiusura tardiva bezier(.62,0,.3,1) 16f — la card arriva in posizione «contorcendosi» e si appiattisce solo negli ultimi fotogrammi; SpeedBlur orizzontale in base alla velocità x (0.2×velocità, ≤26px) + 7 linee di velocità dietro | sotto i 12f non si legge la distorsione fisheye, sopra i 24f si perde energia; se posa e spostamento chiudono con la stessa curva nello stesso momento, già pochi fotogrammi prima di arrivare è piatta e del senso di fisheye resta solo il primo fotogramma |
| Assestamento di A | rotateY 15–20f arriva a +6°, da 20f spring(damping 16) torna a 0 + scossa dello schermo di 8px per 2f + 48 linee di concentrazione che si ritirano verso l'esterno in 9f + l'ombra obliqua lunga si raddrizza; il testo nella card si assesta con 3f di ritardo (il titolo −10° skew si raddrizza) | lo «schiocco» sta nel rimbalzo dell'overshoot, non alla fine dello spostamento; linee di concentrazione oltre i 10f si leggono come sticker di effetti speciali |
| Schianto di B | 0–9f sospesa davanti all'inquadratura (2.75→2.6, sfocatura 10px, semitrasparente per vedere lo sfondo) → 9–15f ease-in(quad) si schianta fino a 0.965 → spring(damping 14) torna a 1 | l'atterraggio con ease-out è «appoggiare», solo con ease-in è «schiantare» |
| Trio di B | anello d'urto diametro 120→1500px/16f (nucleo bianco 9→1.5px + morbido bagliore dorato) + 14 frammenti poligonali di vetro/foglia d'oro che volano 280–580px (+16 scintille) + scossa dello schermo di 18px con decadimento esponenziale in 5f (prevalentemente verticale) + flash bianco di 2f | il progetto originale (720px/10px di polvere/8px di scossa) a tutti i livelli non era percepibile, nel render reale già ×1.5–2; anelli spessi nero pieno/polvere a quadratini neri si leggono come «sticker» |
| Punto vitale del disaccoppiamento di B | la «diffusione» di anello/polvere usa out-cubic, la «dissolvenza» usa il tempo in fotogrammi lineare | se si usa out-cubic per entrambe il tratto iniziale corre troppo e sparisce appena si è espanso |
| Fotogramma di ripercussione di C | il fronte attraversa il centro della card vicina, ricavato risolvendo la distanza (raggio dell'anello 100→1100/16f, distanza 514px ≈ 3f dopo il punto di caduta); inviluppo cos(t/2)·e^(−t/8), a 40f vincolato a 0; nell'istante dello spostamento scia orizzontale in base alla velocità | se la card vicina si muove nello stesso fotogramma della principale si legge come tremore dell'intera pagina, solo con 3f di ritardo è «investita di riflesso» |
| Accumulo sospeso di C | 0–16f la card principale è sospesa sopra lo slot vuoto: sollevata di 20px, scale 1.55→1.6 (smooth), l'ombra di contatto nello slot si fa più nitida con l'altezza, poi 16–22f ease-in(cubic) si schianta nello slot | un tratto sospeso completamente fermo si legge come «si è bloccato»; un'ampiezza di accumulo superiore a 30px diventa un'altra azione |
| Profondità di campo | quando B/C sono vicine all'inquadratura (scale grande) si dà una sfocatura in base all'altezza (B ≤10px, C ≤7px), nitidi all'atterraggio | un elemento vicino all'inquadratura che resta nitido, al contrario, non fa leggere «schiantato davanti all'inquadratura» |
| Chiusura | vera immobilità ≥45f dopo che tutte le onde residue sono tornate a zero | l'hold di un pugno pesante va dato al doppio del normale (come il caso di riferimento beat-cut A) |

## Insidie note
- La demo è tarata con i contenuti promozionali di video-shotcraft (A card di prima del film di lancio / B punteggio finale «Shotcraft vs Keyframes» / C card Launch film della pagina delle specifiche del video finito) — i parametri sono un punto di partenza della taratura e non la versione definitiva per la produzione,
  la prima volta in produzione vanno ricontrollati su materiale reale
- Su scena chiara (C) l'anello d'urto va accompagnato da un disco di pressione bianco come base, l'anello stesso in colore di accento saturo, su scena scura (A/B) nucleo bianco + bagliore colorato;
  un anello bianco su fondo chiaro / un anello nero su fondo scuro sono quasi invisibili
- Tutte e tre le varianti hanno la scossa dello schermo, nella famiglia delle scosse (impact-feedback) nella stessa inquadratura
  può esserci una sola fonte di scossa; anche tra le tre varianti, nella stessa inquadratura se ne può scegliere solo una
- Forte dipendenza dal suono: lo «schiocco» di A, il boom sonoro di B/C devono essere inchiodati nello stesso fotogramma (sound-design §4.5),
  senza suono il trio di B/C si legge come «la card ha le convulsioni»
- Nella variante C la card vicina deve essere già in scena e stabile da ≥15f prima di essere investita — se viene spinta mentre sta ancora entrando,
  la catena causale non si legge
- In tutto il video al massimo 2 schianti; da tre in su, se ognuno fa rumore è come se nessuno lo facesse (P4)

## Implementazione di riferimento
demos/effects/slam-entrance-moves/
(ImpactBurstKit.tsx / KanadaPerspectiveSnap.tsx / ScoreSlam.tsx)
