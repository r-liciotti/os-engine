---
name: fracture
in breve: 5×5 tessere si ricompongono da uno stato frammentato 3D in un unico poster, anello dopo anello con un'onda dal centro; un beat di sosta con il testo illuminato, poi tutti i frammenti si allontanano dal centro ruotando sempre più veloci e escono dal quadro
quando usarla: prima inquadratura di apertura «dal caos alla forma», rivelazione di brand/poster; riprodotta al contrario o usando solo la seconda metà può fare da transizione dura
durata: circa 5.2s (156f@30fps; ricomposizione 0–2.6s · hold 1s · dispersione 1.5s)
energia: alta (alta ai due estremi, ferma nel mezzo; adatta ad appoggiare gli accenti forti del BGM all'inizio e alla fine)
---

## Intento
Si gira il «prodotto che prende forma» come un evento fisico: i frammenti tornano al loro posto dallo spazio tridimensionale, ciascuno con la propria rotazione, e lo spettatore vede un'immagine completa nascere dal disordine; dopo l'hold per leggere il testo, il tutto esplode fuori dal quadro e passa l'attenzione pulita all'inquadratura successiva. Entrata e uscita sono simmetriche: lo stesso materiale si può usare nei due versi.

## Cuore del movimento
- Le 25 tessere hanno ciascuna una posa iniziale pseudocasuale deterministica: spostamento ±450/±300/±490px (x/y/z) + rotazione ±180° sui tre assi, generata da `rand(seed)`, quindi riproducibile nel render
- L'ingresso è uno stagger a onda secondo la distanza di Manhattan: `delay = (|r-2|+|c-2|) * 0.045`, il centro si posiziona per primo e gli angoli per ultimi, ogni tessera dura 0.34 e segue `bezier(0.42,0,0.3,1)` (lunga decelerazione prima di assestarsi); dopo l'assestamento, ~10f di una piccola oscillazione smorzata di rotateX ≤2.5° = lo «scatto» di incastro nell'alloggiamento
- Le 25 tessere ritagliano **lo stesso poster** (ognuna prende la propria cella con un offset secondo la posizione), e solo a pezzi uniti si vede l'immagine completa; le tessere hanno luce/ombra in base all'orientamento (più sono di taglio rispetto alla camera, più sono scure)
- L'opacity sale rapidamente a 1 con `tin * 2.5`: già da lontano i frammenti sono quasi solidi, per evitare che una «sensazione di dissolvenza» diluisca quella fisica
- Sul poster sono stampati il sopratitolo INTRODUCING + il wordmark di video-shotcraft (logo + wordmark minuscolo), che viene ritagliato insieme alle tessere e si illumina a t=0.42–0.52 occupando lo sguardo durante l'hold; all'uscita non c'è una dissolvenza separata: testo e logo vengono strappati via insieme ai frammenti; durante l'hold l'intero poster si avvicina lentissimamente del 3%
- Uscita senza dissolvenza: ogni tessera vola fuori di 620–880px nella direzione che si allontana dal centro del quadro (calcolata con `atan2` + jitter ±0.8) con una rotazione aggiuntiva di ±150°, `inCubic` accelerato, uscendo dal quadro da corpo solido

## Parametri
| Parametro | Valore tipico | Come regolarlo |
|------|--------|----------|
| Griglia | 5×5, 380×230px, perspective 900px | Più tessere = onda più fine ma ogni tessera pesa meno; con persp <700 la prospettiva è esagerata e si tradisce facilmente |
| Dispersione iniziale | dx±450 / dy±300 / dz −210~+490 | Ampliare la dispersione rende l'apertura più caotica, ma il percorso di ricomposizione si allunga e va allargata di pari passo la finestra dei delay |
| Intervallo dell'onda | 0.045/anello (distanza di Manhattan) | >0.07 l'onda diventa un «appello anello per anello»; <0.03 tutte arrivano quasi insieme e l'onda si perde |
| Durata dell'ingresso | 0.34 per tessera (inOutCubic) | Accorciando si forma più «di scatto»; insieme all'intervallo dell'onda assicura che l'ultima tessera sia a posto entro ≤0.6 |
| Finestra di uscita | decollo a 0.70 + delay×0.5, durata 0.18 (inCubic) | **La finestra deve chiudersi prima di t≈0.97**: con 0.72+delay×0.7/0.26 le tessere d'angolo non uscivano del tutto e restavano ferme sul bordo del quadro per un secondo (caso di riferimento 2026-08-05) |
| Distanza di uscita | 620–880px (in allontanamento dal centro + jitter casuale) | Con distanza insufficiente restano residui sul bordo del quadro; per la tessera centrale la direzione è casuale (non c'è un «allontanarsi» da cui partire) |
| Colori del poster | `ACCENT_HUE=218` ricava l'intero poster (fondo scuro freddo + luce morbida in alto a sinistra + arco di orizzonte luminoso in basso) | Cambiando una sola costante di tinta cambia il colore di tutto; fughe di giunzione 0.5 px di design, più larghe tagliano via un tratto dalle lettere |

## Insidie note
- L'uscita si fa con lo spostamento fuori quadro e non con una dissolvenza di opacity: la dissolvenza si legge come «sparisce» e non come «vola via», e la fisicità va persa; modificando i parametri mantieni `opacity = min(1, tin*2.5)` senza alcun termine di uscita
- Tutte le quantità casuali devono passare da `rand(seed)` deterministico (equivalente al `random()` di Remotion): il casuale vero fa tremolare il render da una volta all'altra
- Il segmento di hold (t≈0.6–0.7) è l'unica finestra per leggere il testo; allungando il testo va allargato di pari passo l'intervallo tra la dissolvenza del label e il decollo della prima tessera, altrimenti le tessere si disperdono prima che il testo sia letto
- Il logo non deve attraversare le giunzioni: la giunzione taglia il logo lasciando una fessura sottile/un bordo residuo, che si legge come immagine rotta. La demo allinea il centro del wordmark al centro della tessera della riga 3 e fissa il corpo a 22 perché il logo cada interamente nella tessera della colonna 2; quando i frammenti si disperdono il logo vola via intero con una sola tessera; se cambi dimensione del logo o la griglia ricalcola di conseguenza
- Come transizione si consiglia di usare solo il tratto di dispersione t=0.7–1, riprodotto al contrario o in avanti per metà ciascuno; applicare sulle facce delle tessere il materiale dei due lati richiede una mappatura delle texture a parte

## Implementazione di riferimento
demos/opening/fracture/
(Fracture.tsx)
