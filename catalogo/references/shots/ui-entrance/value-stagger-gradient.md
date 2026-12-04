---
name: value-stagger-gradient
in breve: All'ingresso di 16 barre il delay è lo sfasamento nel tempo, e contemporaneamente altezza/tinta/spostamento/sfocatura, quattro proprietà, vengono stese ciascuna come gradiente di valori dalla prima all'ultima; nel secondo battito l'origine dello sfasamento passa al centro e l'ampiezza dell'impulso si ridistribuisce con il massimo al centro
quando usarla: inquadrature dimostrative di tecnica e di capacità parametriche; si può usare direttamente anche come ingresso di interfacce di dati/spettro/equalizzatore
durata: circa 5.0s (150f@30fps)
energia: medio-alta (il primo battito è una stesura continua, il secondo, l'impulso centrale, è un picco unico e chiaro)
---

## Intento
Lo stagger di solito serve solo a sfalsare il tempo. Quello che questa scheda vuole dire è che può sfalsare anche i **valori**: lo stesso indice decide sia
«quando si muove» sia «di quanto si muove». I due battiti sono un esperimento di confronto: nel primo l'origine è in prima posizione (il gradiente si stende
monotono da sinistra a destra), nel secondo l'origine passa al centro (il gradiente si stende in modo simmetrico rispetto all'asse). Lo spettatore non vede due animazioni,
ma la stessa ricetta con un parametro cambiato. Il sottotitolo di codice sullo schermo cambia in sincronia con la corrispondente chiamata stagger, dichiarando apertamente la cosa.

## Cuore del movimento
- Lo strumento centrale è una `staggerVal(i, n, a, b, ease)` di 8 righe: normalizza l'indice in `k = i/(n-1)`
  e poi `lerp(k, a, b)` — equivalente alla modalità valori di `stagger([a, b])` di anime.js, con ease opzionale per rendere il gradiente non lineare
- Gradienti statici (scritti nel setup, calcolati una volta sola): tinta `staggerVal(i,N,200,320)`,
  altezza massima `staggerVal(i,N,92,32)` — le 16 barre sono per natura una rampa dal blu al viola, dall'alto al basso
- Gradienti dinamici (a ogni fotogramma): quantità di spostamento `staggerVal(i,N,46,14)`, quantità di sfocatura `staggerVal(i,N,8,2)`
  — la prima barra deve percorrere 46px e sfocarsi di 8px, l'ultima solo 14px e 2px di sfocatura. **Nello stesso ingresso la corsa di ogni barra è diversa**
- Sfasamento temporale del primo battito: `d = i*0.02`, `e = seg(t, 0.06+d, 0.28+d, E.outCubic)` — a partire dalla prima,
  le 16 barre sono distribuite su una finestra di 0.3; `opacity = e`, `filter = blur((1-e)*b0)`,
  `translateY((1-e)*y0)` + altezza `hMax*e` (ancorata al fondo, cresce per height, gli angoli arrotondati non vengono schiacciati da scaleY), tutti e tre guidati dallo stesso e
- Cambio di origine del secondo battito: `distC = |i - 7.5| / 7.5` è la distanza normalizzata dal centro,
  `w = seg(t, 0.56 + distC*0.13, +0.18)` — le barre centrali si muovono per prime, l'onda si espande verso le estremità, ed è questo il `from:'center'`
- Anche l'ampiezza del secondo battito è un gradiente: `amp = lerp(1-distC, 0.06, 0.42)`, impulso del 42% per le barre centrali e solo 6% alle estremità;
  `pulse = sin(w*π)` è un impulso puro, sovrapposto contemporaneamente all'altezza `hMax*e*(1+pulse*amp)` e a
  `brightness(1+pulse*0.55)`
- Il sottotitolo di codice è una barra di codice colorata per sintassi, che a t≈0.52 cambia frase con uno scambio incrociato verticale di circa 5f (la frase vecchia sale e sfuma, la nuova subentra dal basso), da `scale: stagger([1, 0.35])  hue: stagger([200, 320])`
  a `pulse: stagger([.06, .42], { from: 'center' })` — cade esattamente tra i due battiti

## Parametri
| Parametro | Valore tipico | Come si sente |
|------|--------|----------|
| Numero di barre | N=16 (`left: 8+i*5.4%`, larghezza 3.4%) | 16 barre danno al gradiente abbastanza gradini; con <8 barre il gradiente si legge come «ogni barra è diversa» e non come una rampa, con >24 barre l'interasse va ricalcolato |
| Sfasamento temporale | `d = i*0.02` (≈3f/barra, totale 0.3) | 3f è una stesura continua; >0.05 diventa un appello barra per barra e si perde la «unitarietà» del gradiente |
| Corsa della singola barra | finestra 0.22 (≈33f, outCubic) | La corsa è 0.73 volte lo sfasamento totale → per la maggior parte del tempo una decina di barre si muovono insieme; con corsa < sfasamento totale diventa una barra dopo l'altra |
| Gradiente di altezza | `stagger([92, 32])`px | La differenza di 2.9 volte tra prima e ultima è una rampa chiara; con rapporto <1.5 il gradiente non si legge, >4 le barre finali sono così basse da non vedersi |
| Gradiente di tinta | `stagger([200, 320])` | Intervallo di 120° (dal blu al viola); con intervallo <40° la tinta è regalata, >200° torna al rosso e la rampa si legge come un anello |
| Gradiente di spostamento/sfocatura | `stagger([46,14])`px / `stagger([8,2])`px | Queste due sono la prova principale dello «stagger di valori» di questa scheda — se le si cambia in costanti, il movimento degrada subito in un normale ingresso con stagger |
| Origine del secondo battito | `from:'center'`, `distC*0.13` | 0.13 è il ritardo di propagazione dal centro all'estremità (≈4f); azzerandolo l'intera fila pulsa insieme e il parametro `from` non ha più senso |
| Gradiente dell'ampiezza dell'impulso | `lerp(1-distC, 0.06, 0.42)` | Centro 42% / estremità 6%, una differenza di 7 volte, la forma d'onda è evidente; dando ampiezza grande anche alle due estremità si legge come l'intera fila che si gonfia insieme e l'origine al centro non si vede |
| Impulso di luminosità | `brightness(1 + pulse*0.55)` | Il 55% di schiarimento rende leggibile l'impulso sul fondo scuro; a questo termine non è stato dato un gradiente (stessa ampiezza per tutte le barre), ed è voluto — troppi gradienti sovrapposti e lo spettatore non capisce chi sia il protagonista |

## Insidie note
- Il primo e il secondo battito sono consecutivi: l'ingresso dell'ultima barra finisce a `0.28+15*0.02 = 0.58`, mentre l'impulso della barra centrale parte a 0.56.
  Aumentare il numero di barre o aumentare lo sfasamento temporale fa invadere dall'ingresso il tratto dell'impulso e i due battiti si impastano in una cosa sola — aggiungendo barre bisogna spostare in avanti lo 0.56
- La finestra del secondo battito delle barre estreme è `0.69→0.87`, dopo di che fino a t=1 c'è circa 0.13 (20f) di completa immobilità. È il tempo dato
  allo spettatore per vedere bene il «gradiente dello stato finale», non è uno spazio vuoto
- Il denominatore `C=(N-1)/2` di `distC` con N=1 provoca una divisione per zero; in `staggerVal` è già protetto con `n<=1 ? 0`,
  ma `distC` no — portando le barre a 1 si ottiene NaN
- La posizione `left: 8+i*5.4%` e la larghezza `3.4%` sono tarate a mano per N=16 (il bordo destro dell'ultima barra è 8+15*5.4+3.4 = 92.4%).
  Cambiando il numero di barre vanno ricalcolate queste due percentuali, altrimenti le barre escono o si ammassano nella metà sinistra
- Il sottotitolo è una stringa di chiamata all'API di anime.js, in sostanza una **spiegazione di tecnica** e non un contenuto. Usandolo in un video finito
  o lo si sostituisce con un titolo dotato di significato, o lo si toglie — altrimenti lo spettatore legge codice
- I 16 piccoli punti in basso (`bottom:17%`, opacity .35) sono una decorazione statica, non partecipano ad alcuna animazione; il loro
  offset `left` di `+1.2%` è la quantità di centratura allineata a mano con la larghezza delle barre di 3.4%, cambiando la larghezza delle barre va cambiato insieme
- Fondo scuro (`#0a0b10`) + barre molto sature (85%/66%) + alone da 12px sono un insieme; nel tema chiaro sia l'alone sia
  l'impulso di brightness perdono efficacia, e per esprimere l'impulso bisogna passare a saturate o all'ombra

## Implementazione di riferimento
demos/ui-entrance/value-stagger-gradient/
(ValueStaggerGradient.tsx)
