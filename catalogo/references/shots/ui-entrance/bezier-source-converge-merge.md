---
name: bezier-source-converge-merge
in breve: Quattro nodi sorgente a sinistra, ciascuno con una sottile curva di Bézier verso lo stesso punto di convergenza a destra; le curve si disegnano (draw-on) da sinistra a destra con stagger, i nodi scivolano lungo la propria curva verso il punto di convergenza rimpicciolendo in tre fasi con accelerazione fino a sparire, un pacchetto di dati nel colore d'accento scorre lungo i percorsi per tutto il tempo e, a fusione completata, le curve vengono cancellate al contrario dall'estremo sinistro lasciando solo il marchio (demo: disco di porcellana bianca che regge il marchio Jingke di video-shotcraft)
quando usarla: inquadratura del meccanismo chiave «più sorgenti integrate / accesso unificato / convergenza dei dati»; sezioni esplicative di prodotti di integrazione, aggregazione o punto d'ingresso unico
durata: circa 5.6s (168f@30fps)
energia: media (inquadratura lunga e lenta, tenuta viva dallo scorrere dei pacchetti; il momento dell'assorbimento è l'unico piccolo picco)
---

## Intento
«Abbiamo unificato quattro sorgenti» è una frase astratta. Questo movimento la trasforma in un processo fisico visibile: prima si costruiscono quattro percorsi indipendenti (il draw-on vale «collegato»), poi i quattro nodi percorrono davvero la strada fino allo stesso punto e vengono risucchiati (rimpicciolire fino a 0 vale «assorbito»), infine i percorsi vengono cancellati e resta solo il marchio («ora ce n'è uno solo»). Ognuno dei tre atti ha un inizio e una fine chiari, e lo spettatore legge la causalità senza bisogno di voce narrante.

## Cuore del movimento
- Geometria dei percorsi: ogni `d = "M -22,y L 74,y C 186,y 214,120 332,120"`: l'inizio è fuori dall'inquadratura a -22,
  a 74 c'è la posizione di sosta del nodo sorgente, poi un tratto di Bézier cubica curva verso il punto di convergenza (332,120). Le quattro curve differiscono solo per la y iniziale
  (36/92/148/204), quindi hanno curvature diverse in modo naturale e angoli di ingresso diversi
- Il draw-on usa `stroke-dasharray = len` + `dashoffset = len*(1-draw)`, con `seg(t, 0.04+i*0.045,
  +0.17, E.outQuad)`: lo stagger di 0.045 fa sembrare le quattro linee collegate una dopo l'altra e non accese tutte insieme
- I nodi sono posizionati con `getPointAtLength`: x=74 è esattamente la fine del tratto rettilineo, quindi si tara direttamente la frazione del percorso
  `f0 = 96/len` (la vecchia scansione a 40 passi non era abbastanza precisa e i quattro nodi non si allineavano in colonna); a runtime `frac = f0 + (1-f0)*conv`, con `conv = seg(t, 0.34, 0.74, E.inOutCubic)`:
  i nodi camminano **lungo la curva reale**, non interpolano tra due punti
- Rimpicciolimento in tre fasi: con `conv < 0.75` da 44 a 15px (dimagrimento lento), con `conv ≥ 0.75` da 15 a 0px (si perde tutto
  nell'ultimo quarto di corsa). La velocità di variazione della dimensione nella seconda fase è più di 4 volte quella della prima: è questa l'accelerazione del «venire risucchiato»;
  la dimensione del testo segue con `size*0.26`, così l'etichetta non si stacca dal nodo
- Pacchetto di dati: `pkCycle = (seg(t, 0.1, 0.74, E.linear)*2) % 1` percorre due cicli interi, a ogni percorso si aggiunge
  uno sfasamento di `i*0.13`; l'opacità usa `1 - |cycle-0.5|*0.6` così il pacchetto è più luminoso a metà percorso e sfuma agli estremi,
  evitando di vederlo comparire dal nulla all'inizio
- Cancellazione: `erase = seg(t, 0.78, 0.9, E.outQuad)` porta il dashoffset a valori negativi (`-erase*len`),
  quindi il tratteggio si ritira dall'**inizio**, in direzione opposta al draw-on, e si legge come «il percorso si ritira»
- Marchio: con `seg(t, 0.16, 0.26)` appare in dissolvenza e passa da 0.7 a 1; nel momento dell'assorbimento (0.7→0.78 outBack con +12%,
  0.78→0.86 outQuad che torna indietro) fa un impulso di ricezione; alla fine il sottotitolo `endCap` appare in dissolvenza dopo 0.84

## Parametri
| Parametro | Valore tipico | Come si sente |
|------|--------|----------|
| Numero di sorgenti | 4 percorsi (y=36/92/148/204, passo 56) | 4 è il punto ideale: curvature ben diverse senza groviglio; oltre 6 le Bézier centrali quasi coincidono e gli angoli di ingresso non si distinguono |
| draw-on | inizio `0.04+i*0.045`, finestra 0.17, outQuad | Lo stagger di 0.045 vale circa 7f; azzerarlo fa leggere le quattro linee come un'unica pennellata e si perde il senso di «collegamento uno per uno» |
| Finestra di convergenza | 0.34→0.74 (inOutCubic) | Occupa il 40% del video ed è il passaggio principale; la partenza lenta dell'inOut è l'«avvio», la chiusura lenta è l'«arrivo»; con linear diventa subito un nastro trasportatore a velocità costante |
| Rimpicciolimento in tre fasi | 44→15px (primo 75%) → 0 (ultimo 25%) | Più il punto di flesso 0.75 è spostato in avanti, più l'assorbimento è brusco; portandolo a 0.5 diventa «rimpicciolire per tutto il tragitto» e il momento dell'assorbimento sparisce |
| Periodo dei pacchetti | 2 cicli interi (0.1→0.74, lineare) | Devono essere cicli interi, altrimenti nell'ultimo fotogramma il pacchetto resta a metà strada; con 4 cicli il flusso dati sembra frenetico e si sovrappone più facilmente ai nodi |
| Sfasamento dei pacchetti | `i*0.13` | Sfalsa i pacchetti dei quattro percorsi, evitando che si allineino in fila ed entrino insieme; con 0 si vedono i quattro pacchetti entrare in blocco, come una partenza |
| Cancellazione | 0.78→0.9, dashoffset negativo | Si completa in 12f; la cancellazione deve avvenire dopo la scomparsa di tutti i nodi (conv=0.74 termina, i nodi finiscono di sfumare prima di 0.92), altrimenti le linee spariscono prima e i nodi restano sospesi nel vuoto |
| Impulso del marchio | outBack +12% (0.7→0.78) → ritorno (0.78→0.86) | Il 12% è l'ordine di grandezza di «ricevuto»; oltre il 25% ruba l'attenzione alla convergenza stessa |

## Insidie note
- `getTotalLength` / `getPointAtLength` funzionano solo dopo che l'SVG è stato montato nel documento e il layout è completato;
  il codice usa un flag `ready` e lavora nel `prime()` del primo fotogramma. Portando il tutto in Remotion il primo fotogramma potrebbe non riuscire a ottenere la
  lunghezza (il fallback è `|| 380`). Il modo sicuro è calcolare dopo `useEffect`/layout, oppure precalcolare una tabella di costanti,
  altrimenti al primo fotogramma si vede un salto di posizione
- `f0` è tarato direttamente sulla lunghezza del tratto rettilineo, 96 (`96/len`). La vecchia versione usava una scansione lineare a 40 passi, con precisione di soli 1/40: la posizione di sosta dei nodi
  si discostava da 74 e i quattro nodi non si allineavano in colonna. Dopo ogni modifica del percorso (soprattutto della lunghezza del tratto rettilineo) questa taratura va aggiornata
- L'opacity dei nodi inizia a sfumare solo dopo `conv > 0.92`, ma conv arriva a 1 già a t=0.74, quindi i nodi spariscono
  quando la dimensione arriva a 0 e non per dissolvenza. È voluto (ciò che viene risucchiato non deve sfumare), ma se si sposta più avanti il
  punto di flesso delle tre fasi, si vedrà un nodo sparire di colpo mentre ha ancora una dimensione
- I nodi sono segnaposto circolari di porcellana bianca con icone lineari in scala di grigi (demo: quattro materiali, screenshot di pagina / scheda / codice / suono; la gradazione di grigio serve solo a distinguere i quattro percorsi); in produzione si possono sostituire con i logo reali delle sorgenti;
  il colore d'accento resta riservato a pacchetti e increspature, non colorare i nodi, altrimenti il protagonista visivo del punto di convergenza viene sottratto. Il marchio nel punto di convergenza va appoggiato su un
  disco opaco: il punto finale delle curve e i pacchetti cadono tutti al centro del punto di convergenza, e un marchio con apertura (come il mirino del marchio Jingke) messo direttamente sopra lascerebbe spuntare le estremità delle linee dalla fessura
- Il punto di convergenza (332,120), il viewport SVG 440×240 e `overflow:visible` sono un gruppo di coordinate legate. Per cambiare
  le proporzioni della tela bisogna rifare tutte le coordinate; l'inizio del percorso a -22 dipende da `overflow:visible` per mostrare il tratto fuori dall'inquadratura
- Il sottotitolo «From screenshot to showreel» (slogan di video-shotcraft) compare dopo 0.84: se si aggiunge una voce narrante, il punto di
  comparsa di questa frase va allineato alla parola pronunciata, non ai nodi dell'animazione

## Implementazione di riferimento
demos/ui-entrance/bezier-source-converge-merge/
(BezierSourceConvergeMerge.tsx)
