---
name: page-turn-transitions
in breve: transizione a massa di pagina intera — barn-door-split, sipario a battenti (la vecchia pagina si spacca in due metà e scivola via, la nuova le va incontro)
quando usarla: cambio pagina a livello di capitolo: il rito del «voltare pagina» tra due grandi segmenti che si danno il cambio; ripartizione dei ruoli con la famiglia shot-transitions (passaggio di testimone tra inquadrature) — quella è «la macchina aerea si sposta fin là», questa è «la pagina stessa è un oggetto fisico»
durata: variante singola 150f (stato precedente 30–40f + transizione 24–40f + follow-up e chiusura ≥70f), circa 5.0s
energia: medio-alta
---

## Intento
Le tre varianti di shot-transitions e transition-travel/hidden-cut trattano tutte la pagina come una «scena» — la camera si sposta tra le scene. Questa scheda tratta la pagina come un **oggetto fisico**: ha spessore, ha peso, si spacca. La metafora della massa ha un senso di rito più forte, adatto ai grandi cambi pagina a livello di capitolo (finita la funzione A → funzione B) e non ai piccoli passaggi di testimone a livello di inquadratura. Il sipario a battenti è «il vecchio cede il posto» — la vecchia pagina si squarcia al centro e scivola via, la nuova sale da sotto, suggerendo un rapporto di sostituzione, e si occupa solo del cambio tra vecchio e nuovo.

## Scelta tra le varianti
| Variante | Come si fa | Quando usarla |
|----|------|------|
| A barn-door-split | Due contenitori overflow da 960px della vecchia pagina, combacianti, scivolano contemporaneamente verso l'esterno fuori dall'immagine accelerando in ease-in (con motion blur orizzontale in base alla velocità); dalla fessura trapela la luce della nuova pagina — il filo interno da 10px delle porte è illuminato e la superficie delle porte vicino alla fessura è tinta di caldo dalla luce, e la nuova pagina porta un fascio di sovraesposizione che le va incontro con scale 1.08→1; la demo è la versione dello stesso impaginato come avvicendamento di versione di video-shotcraft: vecchia pagina grigio freddo «Shotcraft 3» → pagina di pubblicazione color brace «Shotcraft 4» (sopratitolo con il marchio di Shotcraft), con i dati che scorrono dal vecchio al nuovo valore (valori indicativi) | Avvicendamento tra vecchio e nuovo: prima e dopo un restyling, piano A→piano B, rilascio di una versione |

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| Anticipazione | prima dello spacco, una sottile linea luminosa (con bagliore) sulla giunzione centrale si traccia dal punto centrale verso l'alto e il basso (20–30f), e a 30–40f la fessura si apre in ease-in da 0 a 16px formando una fessura di luce | Aprendo direttamente, lo spettatore non vede dove sia il punto dello spacco; una linea lampeggiante a interruttore netto si legge come guasto di rendering |
| Scivolamento | ciascuna translateX ∓1000px / 24f, accelerazione bezier(0.42,0,0.8,0.25) | Lo scivolamento in ease-out è «spinto via», solo l'ease-in è «cedere il posto»; quart-in è troppo brusco e si legge come «si ferma → l'ultimo fotogramma scompare» |
| La nuova pagina viene incontro | scale 1.08→1 (snappy 36f, parte 2f dopo le porte), il fascio di sovraesposizione decade in ~30f mentre le porte si allontanano; vecchia e nuova pagina hanno lo stesso impaginato e le stesse posizioni | Se vecchia e nuova pagina hanno impaginati diversi, la «sostituzione» non si legge |
| Bordo di strappo | filo interno illuminato da 10px (chiaro→colore d'accento→scuro) + colorazione di luce (screen) di 620px della superficie delle porte vicino alla fessura, con le porte che non proiettano ombra sulla nuova pagina | Senza bordo le due metà si leggono come un normale wipe sinistra-destra; se le porte proiettano ombra nella fessura, la luce si grigeggia |
| Chiusura | dopo l'assestamento della nuova pagina, azioni di follow-up (scorrimento dei dati / spunte sulla lista) + hold ≥30f, con la camera che nell'hold si avvicina lentissimo dell'1.5–2% | R1 |

## Insidie note
- La demo è tarata su una pagina costruita a mano per l'inquadratura — i parametri sono un punto di partenza della taratura, non la versione definitiva sul campo; al primo uso reale vanno riverificati con materiale vero
- Regola «una giunzione, una variante» come in shot-transitions; la transizione a massa è più pesante del passaggio di testimone tra inquadrature, **al massimo 2 volte in tutto il video**, e due giunzioni di fila a massa si leggono come il cambio pagina di una presentazione PowerPoint
- Le due metà devono **combaciare senza fessure** (livello interno della metà destra translateX(−960px)) — se da ferme si vede la giunzione, si smaschera; con screenshot reali attenzione all'arrotondamento delle larghezze dispari
- Prima e dopo la transizione le due pagine devono avere entrambe ≥30f di fermo per l'impostazione/la chiusura — se entrambe le estremità si muovono, il senso di massa viene sommerso dal movimento

## Implementazione di riferimento
demos/transition/page-turn-transitions/
(BarnDoorSplit.tsx)
