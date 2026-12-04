---
name: dataviz-landscape-open
in breve: apertura con paesaggio di fasci di linee affluenti su fondo scuro — più linee di flusso confluiscono in un tronco principale, etichette con ID inventati galleggiano sulle linee, la camera sorvola lentamente con forte profondità di campo
quando usarla: apertura astratta di livello brand (metafora dell'«universo dei dati»), seguita da un segmento di prodotto su fondo chiaro o da un wordmark; divisione dei compiti con glow-flyline-moves: quella scheda è la narrazione con linee di collegamento tra schede dentro un segmento, questa è il paesaggio a tutto quadro dedicato all'apertura
durata: 5–8s (segmento di atmosfera iniziale, al massimo 1 volta per video; demo 180f)
energia: parte bassa e sale piano (posizione di partenza, lascia margine alla crescita successiva)
tag: data, camera
---

## Intento
Categoria di apertura di livello brand attestata dall'apertura del video di rilascio di Linear Releases: il mondo dei dati dietro al prodotto
diventa un **paesaggio su fondo scuro** — fasci di linee di flusso confluiscono dal fondo del quadro in un unico tronco principale (la metafora
«innumerevoli workflow che diventano un prodotto»); il realismo nasce da tre cose: ① etichette con ID fittizi di issue/task
che galleggiano sulle linee (la demo usa i numeri di inquadratura di video-shotcraft + il nome del movimento di camera: ogni linea di flusso è un'inquadratura, tutte insieme formano un video finito) (lo spettatore riconosce «è il tipo di cosa che vedo ogni giorno»); ②
forte profondità di campo — in primo piano grandi sagome sfocate
che scorrono, a media distanza etichette nitide e leggibili, sullo sfondo una dissolvenza: tre strati di profondità fanno leggere l'SVG piatto come spazio; ③
la camera sorvola a bassa velocità, uniforme e stabile: è un segmento di atmosfera, non di sfoggio, e la sensazione di velocità è lasciata
alle inquadrature successive.
Base di legittimità dell'UI fatta a mano: scena non da replicare (questa schermata non esiste sulla pagina), quindi secondo la versione rivista del principio
fondamentale 1 si applica la soglia di qualità + chiarezza espressiva.

## Fasi del movimento
| Fase | Intervallo di fotogrammi (@30fps di riferimento, demo 180f) | Contenuto |
|------|------|------|
| 1 Crescita | f0–70 | Il tronco principale si disegna (draw-on) da vicino a lontano verso il punto di fuga (36f out-cubic, punto luminoso sulla punta del tratto); le linee di flusso crescono dai due lati da fuori quadro, sfalsate di 4–6f, e confluiscono in tangenza |
| 2 Sorvolo | f0–180 | La camera avanza a bassa quota lungo il corso d'acqua + lento spostamento laterale (a cavallo con la fase di crescita); le etichette si alzano in modo irregolare e sfalsato tra f44–96, e sulle linee ormai cresciute impulsi luminosi scorrono verso il punto di confluenza |
| 3 Passaggio di testimone | f104–180 | Le etichette smettono di aumentare; nel punto di fuga si accende un alone in colore d'accento, nel cielo cade una riga di titolo grande; la camera decelera con bezier e si ferma dolcemente, hold ≥30f |

## Parametri
| Parametro | Valore tipico | Come regolarlo |
|------|--------|----------|
| Numero di linee | 8–14 linee di flusso confluiscono in 1 tronco (demo 11, di cui 1 di primo piano che sfiora la camera) | Oltre ~16 si legge come screensaver/template tech; il tronco principale deve essere uno solo (il principio del protagonista unico, in versione paesaggio) |
| Proiezione del paesaggio | Le linee sono disegnate su un vero piano orizzontale in prospettiva: proiezione stenopeica `sx = 960 + F·(X−camX)/Z'`, `sy = orizzonte + F·camH/Z'`, F 1100, altezza della camera 220, orizzonte a 0.39 dell'altezza del quadro | Con un SVG piatto che trasla lateralmente la parallasse a tre strati va aggiustata a mano; con la proiezione vera vicino-grande/lontano-piccolo, parallasse e convergenza vengono gratis |
| Topologia di confluenza | Le linee di flusso confluiscono nel tronco con bezier in tangenza (tangente nel punto di innesto = tangente del tronco); la direzione del tronco fa cadere il punto di fuga nel terzo destro del quadro | Un incrocio perpendicolare si legge come schema elettrico, non come rete idrica; un punto di fuga centrato dà una composizione rigida |
| Profondità di campo | Strati a segmenti secondo la profondità proiettata: Z' <~1000 nello strato sfocato (blur 11px, spessore ×1.3), media distanza nitida, da Z' >2600 nebbia e schiarimento; spessore = spessore nel mondo·F/Z' | Senza sfocare il primo piano si legge come un wireframe; senza nebbia in lontananza sull'orizzonte tutto si ammassa in un grumo luminoso |
| Sorvolo della camera | Avanzamento di 950 unità di mondo / 180f, bezier(0.3,0.3,0.55,1): già in volo dall'apertura, nel finale decelera e si ferma dolcemente; con spostamento laterale lento −140→110 | Se troppo veloce diventa una ripresa d'inseguimento (compito di crash-zoom); con la sola spinta in avanti e senza movimento laterale lo sfasamento vicino-lontano è debole |
| Disegno dei segmenti | Ogni linea viene campionata a distanze uguali sulla lunghezza d'arco e disegnata segmento per segmento (spessore/opacità per segmento), **end cap butt** | Con end cap round, su una linea semitrasparente ogni giunzione sovrappone un cerchietto e l'intera linea si legge come una collana di perline |
| Senso di flusso | A crescita finita, impulsi luminosi dal picco stretto derivano lentamente lungo la linea verso il punto di confluenza e si vedono solo a media e lunga distanza (un tratto vicino sullo schermo è lunghissimo, e la luce segmento per segmento si leggerebbe a gradini) | Se dopo la crescita non resta alcun elemento in movimento, la seconda metà degenera in un «sorvolo di una mappa dei percorsi» invece che in un «flusso di dati» |
| Etichette | 5–9 a media distanza (demo 6): puntina quadrata in colore d'accento piantata sulla linea + breve asta + capsula con ID in monospace, scalate in prospettiva con 1500/Z' (limitato a 0.7–1.7); le lontane si disegnano prima, le vicine dopo | **L'altezza dell'asta nel mondo deve essere molto inferiore all'altezza della camera** — se l'asta è alta quanto la camera, tutte le etichette si proiettano sull'orizzonte e si ammassano in fila; le posizioni vanno verificate proiettandole fotogramma per fotogramma, perché non si sovrappongano né all'inizio né alla fine |
| Ritmo di crescita | Il tronco principale per primo, 30–40f out-cubic, le linee di flusso sfalsate di 3–6f ciascuna | Se tutte crescono sullo stesso fotogramma si legge come un'animazione di loading |
| Chiusura | ≥15f prima del fotogramma del passaggio di testimone le etichette smettono di aumentare, la camera decelera senza frenata brusca; il titolo (sopratitolo + due righe da 108px) sale parola per parola | In un segmento di atmosfera una frenata brusca è un singhiozzo visibile (stessa origine del caso di riferimento sulla convergenza di glow-orb) |

## Insidie note
- Fonte d'ispirazione: apertura di Linear Releases (giro di evoluzione #3, breakdown #7), campione singolo
  — i parametri sono dati come intervalli e non come dogmi; al primo uso reale vanno riverificati con materiale vero
- Non usarla insieme a glow-flyline-moves in segmenti adiacenti: entrambe le schede sono «linee luminose su fondo scuro»,
  e se compaiono una dietro l'altra sembra che il video conosca un solo trucco; se vanno usate entrambe nello stesso video, tra le due si interpongono ≥2 inquadrature su fondo chiaro
- Il costo dell'entrata e uscita dal fondo scuro è lo stesso della scheda glow: per raccordare con un segmento di prodotto su fondo chiaro si usa una famiglia di tagli nascosti di shot-transitions,
  senza un taglio secco tra scuro e chiaro
- Linee bianche pure a piena luminosità si impastano in una ragnatela — la luminosità va differenziata per strati (vedi tabella dei parametri), lo strato di media distanza è il protagonista;
  al tronco e alle linee di flusso si dà un lieve bagliore (soft glow) di 1–2px per ottenere l'atmosfera di «linee luminose»; senza alcun bagliore si leggono come un wireframe (nei limiti del permesso sull'effetto di luce puntuale di Q4)
- Il corpo delle etichette deve essere ≥18px equivalenti nel formato di destinazione, altrimenti il «leggibile» diventa rumore decorativo (stessa origine di Q6)
- Suono: si stende un riser/rumore di fondo di pad a bassa frequenza; le etichette che compaiono non ricevono un punto sonoro ciascuna (in batch, non suono per suono,
  stessa origine di S2); sul fotogramma del passaggio di testimone un solo whoosh/impact, affidato all'inquadratura successiva

## Implementazione di riferimento
demos/opening/dataviz-landscape-open/
(DatavizLandscapeOpen.tsx)
