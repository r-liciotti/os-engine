---
name: radial-wave
in breve: Una griglia di 17×9 punti si accende con stagger in base alla distanza euclidea dalla sorgente dell'onda, ogni punto fa overshoot di scale fino a 1.5 e poi torna allo stato sempre acceso; dopo che la prima onda ha finito di passare, una seconda onda di impulso blu brillante si richiude dal cerchio esterno verso il centro
quando usarla: il momento «il sistema si accende» nelle aperture di prodotto/marca; usata anche come inquadratura di apertura per narrazioni su griglie di dati, mappe di nodi, copertura
durata: circa 3.8s (114f@30fps)
energia: medio-alta (un'esplosione alla partenza, poi dopo il fronte d'onda resta una base sempre accesa a bassa energia)
---

## Intento
Il fatto statico «molti punti esistono contemporaneamente» viene riscritto come fatto dinamico «l'energia si diffonde da un'unica sorgente a tutti». Lo spettatore
non vede una griglia di punti, ma un'accensione: prima si illumina il centro, la luminosità si propaga come un'onda d'acqua e, al termine, l'intera griglia
resta nello stato sempre acceso — preparando il terreno per il contenuto che verrà dopo. La seconda onda, inversa, è una conferma: dice allo spettatore che questo sistema risponde.

## Cuore del movimento
- La griglia 17×9 ha 153 punti in tutto; i punti sono posizionati con percentuali (`left:(c+0.5)/COLS`), quindi cambiare il numero di righe e colonne non richiede di
  ricalcolare le coordinate; di ogni punto si memorizza in anticipo la distanza normalizzata `dist = hypot(c-cx, r-cy) / maxD` (maxD = hypot(8,4))
- Prima onda: `seg(t, dist*0.35, dist*0.35+0.18, E.outCubic)` — la partenza è ritardata linearmente dalla distanza (il cerchio più esterno
  è ritardato di 0.35), la corsa di un singolo punto è costante, 0.18; il fronte d'onda è uno «stagger delle partenze» e non una variazione di velocità
- Lo scale di ogni punto non è un semplice 0→1, ma `w1*(1+0.5*sin(w1*π))`: a metà corsa si gonfia fino a circa 1.5 e poi rientra a 1,
  l'inviluppo sinusoidale fa avvenire l'overshoot al centro della corsa e non all'assestamento
- Seconda onda: `seg(t, 0.62+(1-dist)*0.25, +0.15)` inverte il segno dello sfasamento (si muove prima il cerchio esterno), si prende
  `sin(w2*π)` come impulso puro, si sovrappone un incremento di scale di 0.8 e un incremento di opacità di 0.25, e a fine corsa non lascia stato
- Al picco dell'impulso (`pulse2 > 0.3`) si passa di netto a `#b9f2ff` con alone `0 0 12px #7fd8ff` — solo la seconda
  onda ha bagliore, la prima onda è per tutto il tempo del colore fisso `#6c8cff`, quindi le due onde non si confondono visivamente in un'unica cosa

## Parametri
| Parametro | Valore tipico | Come si sente |
|------|--------|----------|
| Dimensione della griglia | COLS=17 / ROWS=9 (153 punti) | Il numero di punti determina la «risoluzione» del fronte d'onda; con <8 colonne le fasce di distanza sono troppo grossolane e l'onda si legge come tre o quattro anelli concentrici che saltano |
| Coefficiente di velocità dell'onda | `dist*0.35` | Questo 0.35 è l'inverso della velocità dell'onda: più grande, più l'onda va lenta e la coda è lunga; con >0.5 il cerchio più esterno deve aspettare oltre metà video per accendersi |
| Corsa del singolo punto | 0.18 (≈21f) | Determina lo spessore del fronte d'onda; <0.1 il fronte è netto come una linea di scansione, >0.3 tutto il campo si accende quasi insieme e la sensazione di diffusione scompare |
| Ampiezza dell'overshoot | `1+0.5*sin(w1*π)` → picco 1.5 | Il coefficiente 0.5 è la quantità di «un rimbalzo»; togliendo il termine seno resta una piatta dissolvenza 0→1, con >0.8 i punti si mordono i bordi a vicenda |
| Seconda onda | partenza `0.62+(1-dist)*0.25`, finestra 0.15, ampiezza 0.8 | 0.62 è il respiro tra le due onde; anticipandolo sotto 0.5 si sovrappone alla coda della prima onda e si legge come un lampeggiamento confuso |
| Base sempre accesa | `opacity = 0.25 + w1*0.5 + pulse2*0.25` | 0.25 è la presenza dei punti non accesi; portandolo a 0 fuori dal fronte d'onda è tutto nero e non si riesce a comunicare la «scala» della griglia |
| Soglia di evidenziazione | `pulse2 > 0.3` cambio di colore + alone | Più la soglia è bassa, più è lungo il tratto di bagliore; è un cambio netto e non un gradiente, con la soglia vicina a 0 si vede un evidente salto on/off |

## Insidie note
- La sorgente dell'onda è scritta fissa al centro geometrico (`cx=(COLS-1)/2, cy=(ROWS-1)/2`). Per far partire l'onda da un angolo o da un certo «nodo»,
  bisogna cambiare insieme cx/cy e maxD, altrimenti la distanza normalizzata è >1 e la partenza del cerchio più esterno viene spinta oltre t=1 e non si accende mai
- L'ultimo fotogramma non è completamente fermo: la finestra della seconda onda del punto centrale (dist=0) è 0.87→1.02, a t=1 è arrivata solo all'87%,
  e `pulse2≈0.41` è ancora in evidenza. Per fare un loop o una chiusura pulita bisogna comprimere la partenza della seconda onda entro 0.85
- `width:10px` e `margin:-5px` del dot sono una coppia vincolata (centrato con margin negativo), cambiando il diametro del punto bisogna cambiare in parallelo il
  margin, altrimenti l'intera griglia si sposta in basso a destra di mezzo diametro
- I colori sono solo due livelli (colore fisso `#6c8cff` / picco `#b9f2ff`); per cambiare il colore di marca vanno cambiati questi due più il colore dell'alone, in tutto tre punti;
  lo sfondo `#0a0b10` è la premessa del bagliore, su fondo bianco questo impulso di luminosità è praticamente invisibile

## Implementazione di riferimento
demos/ui-entrance/radial-wave/
(RadialWave.tsx)
