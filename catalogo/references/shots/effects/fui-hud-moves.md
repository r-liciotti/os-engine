---
name: fui-hud-moves
in breve: aggancio del mirino FUI/HUD — reticle-lock-on: un'inquadratura formata da quattro angolari a L vola dentro dal fuori campo, rimbalza con overshoot e si aggancia al bersaglio
quando usarla: qualsiasi indicazione di un bersaglio tipo «guarda qui» (al posto della freccia o del cerchio rosso, senza congelare l'immagine)
durata: 2–3s (demo 90f)
energia: medio-alta (il fotogramma di aggancio è il punto d'impatto)
tag: ui-entrance
---

## Intento
Un motivo delle interfacce fittizie di fantascienza (Jarvis/Territory) che si può neutralizzare: la cattura in movimento.
Quattro angolari a L si lanciano dentro dal fuori campo, superano il bersaglio e rimbalzano, si agganciano con uno «scatto» ai quattro angoli dell'elemento bersaglio + fanno uscire un'etichetta
— divisione dei compiti con freeze-annotate: quella scheda congela l'immagine per annotare, questa indica il bersaglio mentre il flusso continua.

## Varianti
| Variante | Come si realizza | Quando usarla |
|----|------|------|
| A reticle-lock-on | i quattro angoli a L = la stessa coppia di rettangoli specchiata in quattro copie; l'ingresso in volo (10f out cubic) e la contrazione (2.2×→0.94×→1 con overshoot e rimbalzo) sono disaccoppiati; nel fotogramma di aggancio il bersaglio si illumina leggermente + l'etichetta esce con back | indicare un bersaglio; sincronizzare con il colpo forte dell'effetto sonoro |

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| Corsa d'ingresso | si lancia dentro da fuori campo per ≥1000px | con una corsa breve si legge come «compaiono gli angolari» e non come «si avventano» |
| Overshoot | la contrazione supera fino a 0.94× e poi rimbalza a 1 | senza overshoot non c'è la sensazione di aggancio con lo «scatto» |
| Fotogramma di aggancio | overlay bianco sul bersaglio con flash rapido 0.55→si ferma a 0.28 + l'etichetta compare nello stesso fotogramma | se l'illuminazione e l'etichetta sono in fotogrammi diversi, l'effetto si disperde |

## Insidie note
- La demo è stata tarata su materiale in scala di grigi/segnaposto — i parametri sono un punto di partenza della taratura e non la versione definitiva per la produzione,
  la prima volta in produzione vanno ricontrollati su materiale reale
- Al massimo 2 volte per video: usato di seguito si legge come template militare; i due bersagli agganciati devono essere diversi
- Suono: nel fotogramma di aggancio un «scatto» (un click meccanico e non un suono di UI da videogioco, entro i confini S1)

## Implementazione di riferimento
demos/effects/fui-hud-moves/
(ReticleLockOn.tsx)
