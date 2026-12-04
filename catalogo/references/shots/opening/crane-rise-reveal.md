---
name: crane-rise-reveal
in breve: rivelazione con braccio di gru che sale — l'apertura inchioda su un primo piano di una riga di dati, la camera sale lungo l'asse Y decelerando e poi arretra, le righe affluiscono finché l'intera dashboard riempie tutto il quadro
quando usarla: apertura di ambientazione «dal dettaglio al quadro d'insieme»; è l'inverso di drone-dive-landing (dal globale al singolo punto in picchiata)
durata: 5.5s (165f: hold sul primo piano 24f + salita 102f + assestamento/coda/quiete 39f)
energia: medio-alta (movimento continuo in un'unica direzione, nessun beat d'impatto)
tag: camera, data
---

## Intento
Per l'apertura di ambientazione la libreria ha già drone-dive-landing: dalla visuale a volo d'uccello ci si schianta su un primo piano dell'hero, «dal globale al fuoco». Questa scheda ne è l'immagine speculare: «dal fuoco al globale». Prima si inchioda su una riga di dati reali,
così lo spettatore capisce bene «che cos'è»; poi un braccio di gru sale e arretra, file su file di contenuti affluiscono nel quadro
e alla fine l'intero prodotto riempie la scena: «questa riga che hai visto è solo una casella di tutta questa parete».
Adatta alle aperture che puntano sulla mole del prodotto e sulla ricchezza dei contenuti; le due schede non si usano nello stesso video: se ne sceglie una sola direzione.

## Cuore del movimento
- Il transform-origin è fisso in alto a sinistra, con la formula collegata `translate = centro dello schermo − punto mirato×scale`;
  il punto mirato che si sposta da (tratto sinistro della riga inseguita) a (centro della pagina) e lo scale 3.0→1.0 **condividono lo stesso
  progresso con ease asimmetrico bezier(0.2,0,0.25,1)**: una sola p = una camera, una sola manovra (come il caso di riferimento della variante C)
- La curva di decelerazione (veloce all'inizio, lenta alla fine) dà la sensazione del «braccio di gru»: partenza decisa, arresto dolce in cima; si parte da velocità zero e il picco arriva al 19%
  (≈2.3× la velocità media), senza saltare dall'hold alla velocità massima; durante l'hold la camera prima «prende fiato» avvicinandosi dell'1.5% come preparazione
- Messa a fuoco: durante l'hold sul primo piano solo la riga inseguita è nitida (fondo blu cobalto + punto di inseguimento che «respira» a inizio riga), le altre righe sono abbassate al 38%
  e tornano al 100% circa 26f dopo il sollevamento: prima si lascia vedere bene «questa singola inquadratura», poi tutto il resto
- Lavaggio di luce riga per riga: quando il bordo superiore dell'area visibile della camera `visTop = fy − 540/s` supera per la prima volta il bordo alto di una riga,
  su quella riga passa un lavaggio di luce in colore d'accento dall'inizio alla fine della riga (parte in 3f, ricade in 18f dopo 6f, con un bordino di 1px in colore d'accento):
  è ciò che rende leggibile l'«affluire»; i fotogrammi di innesco sono risolti uno per uno e restano rigorosamente sincronizzati con il movimento di camera
- Senso di mole: il KPI in testata (fotogrammi renderizzati oggi) conta da 0 a 48,210 insieme alla salita (expo-out, chiude sullo stesso fotogramma della camera); l'ombra della finestra passa da vicina
  a un'altezza di «sospensione» man mano che si allarga, e la griglia a punti del palco scorre piano con parallasse 0.35: alla fine la finestra si legge come un oggetto reale sul palco
- Coda: dopo l'assestamento la capsula di stato della riga inseguita passa da «Rendering» a «Rendered» (spring damping 16 + tratto del segno di spunta + barra di avanzamento che si completa),
  il solo piccolo evento nel segmento di hold
- Su fondo bianco «schiarire» non si vede, **scurire/colorare invece si percepisce** (caso di riferimento: un brightness che schiarisce su una scheda bianca equivale a non aver fatto nulla)

## Parametri
| Parametro | Valore tipico | Come regolarlo |
|------|--------|----------|
| Primo piano di partenza | scale 3.0, puntato sul tratto sinistro della riga inseguita (numero dell'inquadratura / testo grande a 63px della transizione; il bordo inferiore dell'inquadratura si ferma sopra il bordo basso della finestra, senza mostrare l'esterno) | hold ≥20f perché «questa è una riga di dati» sia leggibile prima di decollare |
| Salita | 102f bezier(0.2,0,0.25,1), scale 3.0→1.0 | sotto gli 80f il lavaggio delle righe non tiene il passo; sopra i 130f il tratto centrale si trascina |
| Messa a fuoco | righe non inseguite 38% → 100%, 26f dopo il sollevamento | senza abbassare la luminosità nel primo piano ogni riga ha lo stesso peso e lo spettatore non sa quale guardare |
| Lavaggio delle righe | si innesca al superamento della linea, il colore d'accento attraversa la riga dall'inizio + bordino sottile, ~24f | un lavaggio che non segue la camera (innesco a intervalli fissi) tradisce subito il trucco |
| Chiusura | a pieno quadro non si aggiunge altra spinta, l'hold resta vivo con il cambio di stato, quiete ≥30f | R1; il fotogramma a pieno quadro è la composizione standard |

## Insidie note
- La demo è stata messa a punto su una finestra di prodotto inventata, fatta a mano (la coda di render di video-shotcraft) con dati fittizi:
  i parametri sono un punto di partenza, non una versione definitiva per l'uso reale; al primo uso reale vanno riverificati con materiale vero
- Il primo piano di partenza = una riga di contenuto ingrandita 3.2 volte e fissata a lungo: il materiale reale deve prima passare
  per la tecnica di rasterizzazione ad alta risoluzione del criterio estetico Q2; uno screenshot a bassa risoluzione sfoca già nell'apertura
- La rapida salita può essere avvolta in CameraMotionBlur (parametri nella riga motion blur di deck-deal-flyin),
  ma solo la prima metà veloce: avvolgere il tratto lento in cima ammorbidisce il testo (caso di riferimento del giro #8);
  gli overlay semitrasparenti del lavaggio di luce non vanno messi dentro CameraMotionBlur (il campionamento multiplo sovrapposto produce artefatti a strisce verticali): tienili su un livello a parte con la stessa camera
- Non si usa nello stesso video di drone-dive-landing (una sale e una scende, sono specchi l'una dell'altra e lo spettatore le legge come lo stesso trucco);
  tilt-reveal, il più vicino a crane per significato, non è ancora in libreria: non confonderli nei nomi

## Implementazione di riferimento
demos/opening/crane-rise-reveal/
(CraneRiseReveal.tsx)
