---
name: scanline-annotate-focus
in breve: una linea di scansione passa a velocità costante dall'alto verso il basso su una pagina già esistente, e non appena supera il bordo inferiore di un blocco, quel blocco viene raccolto dalla cornice di inquadratura a quattro angoli con una spring che parte dall'esterno (un overshoot), poi compare un'etichetta macchina scritta carattere per carattere, e la riga di stato in alto conta in sincrono da 00/06 a 06/06
quando usarla: inquadratura di analisi «l'AI sta leggendo la tua pagina/il tuo brand»; presentazione dello smontaggio di un design system/linee guida di brand; segmento in cui il prodotto spiega le proprie capacità
durata: circa 5s (150f@30fps)
energia: media (meccanica e fredda, il ritmo è spinto dalla linea di scansione a velocità costante, le annotazioni sono i punti di battito)
---

## Intento
Rendere visibile come catena di causa ed effetto la cosa astratta dell'«analisi»: dove arriva la linea di scansione, quel blocco viene inquadrato e
nominato. Lo spettatore legge lo «sguardo della macchina», perciò la linea di scansione deve essere a velocità costante e l'annotazione deve rigorosamente seguire
il passaggio della linea — **prima si scansiona, poi scatta la cornice**; se l'ordine si confonde diventa un'animazione coreografata in anticipo.

## Cuore del movimento
- Due set di colori rigorosamente divisi nei compiti: il **colore di brand** (nella demo terracotta `#C4552D`) solo nel contenuto della pagina, il **colore macchina** (blu cobalto `#2B4FD8`)
  solo per linea di scansione / angolari / etichette / riga di stato — lo spettatore distingue a colpo d'occhio «la pagina stessa» dallo «sguardo della macchina»
- La pagina (nella demo il sito di video-shotcraft: marchio Jingke (incisione di inquadratura) + wordmark, H1, copertina del video di esempio, CTA, tavolozza) è montata in una finestra di browser 1560×840 (due strati di ombra morbida), la riga di stato sopra, fuori dalla finestra; per tutto il tempo un lentissimo push-in 1.000→1.035
- La linea di scansione da 6 a 80f **rigorosamente a velocità costante** percorre y nella finestra −20→860: nucleo luminoso da 3px + dietro una pennellata azzurra sfumata di 140px e un bagliore residuo a punti di 18px;
  ai due lati della cornice della finestra un indicatore triangolare per lato scorre con la linea, quello a sinistra legge la `Y 0412` corrente
- Il fotogramma di innesco si ricava dal bbox: `ft = frameAtY(y + h)` (il fotogramma in cui la linea di scansione supera il **bordo inferiore** del bbox), ordinati per bordo inferiore e poi vincolati
  a un intervallo minimo di 4f; misurati nella demo LOGO 19f · NAV 23f · H1 48f · CTA 68f · HERO 72f · PALETTE 77f
- Cornice di inquadratura: quattro angoli a L (terminazioni arrotondate da 3.5px) dall'espansione esterna di 76px si raccolgono sul bbox con `spring(damping 15, stiffness 210)`
  (un overshoot visibile, rientrano leggermente nel bbox e poi tornano); la lunghezza del braccio 40→26px si riduce di un livello con 3f di ritardo (segue); `ft+3→+6` lampo di messa a fuoco in blu cobalto dentro la cornice
  (riempimento 0.075 + contorno interno da 2px) `+6→+18` si spegne
- L'etichetta compare a `ft+5`: una piccola targhetta da strumento di design con fondo blu cobalto e testo bianco (alta 50, monospazio da 32px, categoria 750 in evidenza / dettaglio 500 · bianco al 78%),
  il testo viene scritto carattere per carattere a ~2.2 caratteri/fotogramma, la larghezza della targhetta cresce con la lunghezza del testo (il bordo destro è leggermente avanti) + cursore a blocco bianco, sale da 8px→0
- La riga di stato conta in tempo reale i segnali scattati `SIGNALS 0n / 06` + barra di avanzamento della scansione; 8f dopo l'ultimo blocco scattato passa a `BRAND READ` (cambia al colore macchina),
  poi ~60f di hold sono il poster completo

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| Linea di scansione | 74f a velocità costante, y nella finestra −20→860 | **easing zero**: con un ease si legge come «qualcuno trascina la barra di avanzamento»; sotto i 60f le etichette non fanno in tempo a essere scritte e si accalcano |
| Conversione dell'innesco | ft = SCAN0 + (y+h−Y0)/(Y1−Y0)·(SCAN1−SCAN0) | per cambiare la finestra di scansione si cambiano solo le quattro costanti SCAN0/SCAN1/Y0/Y1, gli inneschi seguono automaticamente |
| Intervallo minimo | prev + 4f | LOGO / NAV della stessa riga scattano nello stesso fotogramma; solo dopo il vincolo si leggono uno per uno |
| Raccolta della cornice di inquadratura | espansione esterna 76px → 0, spring damping 15 | espansione esterna in pixel e non scalatura proporzionale: bersagli grandi e piccoli hanno la stessa quantità di raccolta; con un'espansione <40px non si vede l'azione di «mettere a fuoco» |
| Angolari | lunghezza del braccio 40→26px, contorno 3.5px | se il braccio supera 1/3 del lato corto del bersaglio diventa una cornice intera e si perde il significato di «inquadratura» |
| Lampo di messa a fuoco | picco del riempimento 0.075 | oltre 0.12 su fondo chiaro diventa una scatola grigia, si legge come «evidenziazione di selezione» e non come conferma di messa a fuoco |
| Etichetta | parte da ft+5, ~2.2 caratteri/fotogramma, monospazio 32px | il ritardo di 5f è la causalità del «prima la cornice si stabilizza e poi si dà il nome»; disegnare la targhetta a larghezza piena in una volta e poi scrivere lascia vedere una barra blu vuota |
| Riga del conteggio | conteggio in tempo reale in base a fired, monospazio 30px | un conteggio con linea temporale fissa, cambiando un bbox non torna più; deve contare in tempo reale |

## Insidie note
- **Il momento di innesco della linea di scansione è strettamente legato al bbox del bersaglio**: cambiando il contenuto della pagina, `x/y/w/h` di targets vanno rimisurati,
  il bbox è misurato a mano (non misura automaticamente gli elementi), con un margine di circa 12–16px
- Posizionamento dell'etichetta a scelta tra quattro (`right / above / below / belowRight`), la larghezza si stima dal numero di caratteri monospazio `CHAR_W = 0.6em`;
  se le parole si allungano controlla prima che non schiaccino i moduli adiacenti o non escano dalla finestra — l'etichetta di un bersaglio largo come H1 va sopra, l'etichetta di un bersaglio in alto a destra va allineata a destra e messa sotto
- Su una pagina chiara la linea di scansione e gli angolari devono usare un colore macchina scuro e saturo; una linea con bagliore chiaro su fondo chiaro è quasi invisibile
- Divisione dei compiti con `scanline-assemble-flyin`: quella è «scansiona e assembla subito» (la pagina passa da vuota a piena),
  questa scheda è «scansiona e annota subito» (la pagina esiste già, si fa solo l'analisi)

## Implementazione di riferimento
demos/effects/scanline-annotate-focus/
(ScanlineAnnotateFocus.tsx)
