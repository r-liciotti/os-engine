---
name: print-texture-transitions
in breve: transizione con texture di stampa — ink-bleed-reveal, rivelazione a inchiostro che si infiltra (un bordo filamentoso si dilata e si mangia la vecchia scena)
quando usarla: giunzione di cambio scena in versione estetica carta e inchiostro; terza famiglia accanto alle tre varianti di passaggio di testimone e alla variante di attraversamento — la transizione di tipo «sviluppo del mezzo»
durata: 4–4.5s (tratto di dilatazione 55–80f + chiusura ferma ≥30f)
energia: media (comparsa graduale, senza battito d'impatto)
---

## Intento
Il linguaggio delle transizioni ha già il passaggio di testimone (le tre varianti di shot-transitions) e l'attraversamento (transition-travel), entrambi metafore spaziali/ottiche. Questa variante apre la terza famiglia: la **metafora del mezzo** — la nuova immagine non «arriva», viene «stampata/tinta» fuori, richiamando direttamente l'immaginario fisico dell'estetica carta e inchiostro della libreria: come una goccia d'inchiostro che cade sulla carta di riso, si dilata e si mangia la vecchia scena, organica, con il senso della scrittura. Ha un'affinità naturale con i video dal tono paper/ink, ed è un'altra scelta di giunzione «a famiglia del mezzo» oltre a light-leak-burn (perdita di luce in colore d'accento).

## Scelta tra le varianti
| Variante | Come si fa | Quando usarla |
|----|------|------|
| A ink-bleed-reveal rivelazione a inchiostro che si infiltra | La nuova pagina si dilata dal punto di caduta dell'inchiostro attraverso una maschera circolare organica dal bordo filamentoso, mangiandosi la vecchia scena a velocità irregolare | Sostituzione vecchia scena→nuova scena; tono di scrittura e di narrazione |

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| Bordo filamentoso | maschera SVG con cerchio bianco con `feTurbulence(fractalNoise, baseFrequency 0.02, octaves 3, seed fisso)` + `feDisplacementMap scale 60→160 che cresce per fotogramma` | il filter deforma solo la forma della maschera, mentre il contenuto resta sempre nitido; il seed va scritto fisso (determinismo) |
| Dilatazione | raggio [20,98f]→[0,1450px] Easing.out(quad), moltiplicato per una perturbazione di velocità irregolare `1+0.08·sin(0.32f)·env` (env decade fino a zero negli ultimi 20f) | Un cerchio che si espande a velocità costante si legge come un normale iris — la perturbazione è «il carattere dell'inchiostro» |
| Bordo d'inchiostro | due livelli di cerchi di maschera che anticipano la nuova scena di 20–42px: bordo esterno opacità 0.42 + sfumatura 3.2px, nucleo interno 0.86 + sfumatura 1px, e un altro giro più fuori di +110px con forte sfumatura come alone umido (0.12); a 14–22f cade prima una piccola goccia d'inchiostro | Senza il bordo d'inchiostro si legge come un normale wipe a iris; un bordo troppo largo e pieno si legge come un buco di carta bruciata |
| Sviluppo | la nuova scena dentro la maschera fa scale 1.035→1 (20–100f ease-out), tornando esattamente a 1 prima di togliere la maschera | Se non si rientra, al fotogramma in cui si toglie la maschera c'è un salto |
| Chiusura: togliere la maschera | a dilatazione completa (fotogramma ~100) si toglie la maschera SVG e si stende direttamente la nuova scena | feTurbulence ha un tremolio sub-pixel, e senza toglierla il finale non è mai davvero fermo (caso di riferimento del render reale di questo lotto) |
| Chiusura | dopo che la nuova scena è a posto, vero fermo ≥30f | R1 |

## Insidie note
- La demo è stata tarata su materiale in scala di grigi/segnaposto — i parametri sono un punto di partenza della taratura, non la versione definitiva sul campo; al primo uso reale vanno riverificati con materiale vero
- Regola «una giunzione, una variante» come in shot-transitions: la transizione-mezzo non si sovrappone a flash bianco/scossa dello schermo; questa variante e light-leak-burn della famiglia del mezzo nello stesso video sommano **al massimo 2 volte**, di più e il video si legge come una pubblicità di tipografia
- A metà dilatazione, il contenuto della vecchia scena traspare brevemente a frammenti attraverso i fori del rumore — si legge come texture di macchia d'inchiostro, un effetto organico accettabile, ma se la vecchia scena è un elemento molto riconoscibile come un volto/logo si legge come un guasto, da evitare
- È una transizione lenta (tratto di azione 55–80f), non usarla nei segmenti con ritmo serrato di colpi di seguito — lì usare la variante B whip-pan di shot-transitions

## Implementazione di riferimento
demos/transition/print-texture-transitions/
(InkBleedReveal.tsx)
