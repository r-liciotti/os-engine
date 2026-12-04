---
name: scanline-assemble-flyin
in breve: l'apertura della pagina è una tavola di blueprint con solo griglia e slot tratteggiati, una linea di scansione luminosa la attraversa dall'alto verso il basso; quando la linea arriva a ogni slot, il componente di quel punto entra in volo dal fuori campo, supera il bersaglio e si incastra, con scia direzionale sfocata e angolari di aggancio all'atterraggio — finita la scansione dell'intera pagina, l'assemblaggio è completato esattamente
quando usarla: aperture in cui «la pagina si genera da sola»; dimostrazione centrale di prodotti AI per la creazione di siti/impaginazione automatica; narrazione delle capacità dal vuoto al prodotto finito
durata: circa 5.2s (156f@30fps)
energia: medio-alta (la linea di scansione è stabile, ma ogni ingresso in volo di un componente è un punto esplosivo, con densità progressiva)
---

## Intento
Dare all'«atto di generare la pagina» un ordine di cantiere credibile: la linea di scansione è la barra di avanzamento dei lavori,
i componenti che entrano in volo dal fuori campo e si incastrano sono le azioni di cantiere. L'essenziale è che **nell'istante in cui finisce la scansione venga montato esattamente l'ultimo blocco**
— se la linea di scansione finisce in anticipo o i componenti si trascinano, il rapporto causale «la scansione guida l'assemblaggio» si disperde.

## Cuore del movimento
- Il fotogramma 1 è già il «disegno di cantiere» completo: griglia di blueprint a tutto schermo (linee sottili da 24px α.045 + linee principali da 120px α.085), cornice tratteggiata della tavola 1640×860
  con le quote di larghezza, lo slot tratteggiato di ogni componente (con una piccola etichetta tipo `H1 820×250`) — lo spettatore vede prima «cosa va montato e dove»
- La linea di scansione 8→92f **rigorosamente a velocità costante** percorre y della tavola −20→880: nucleo bianco + tre strati di bagliore blu elettrico, alle due estremità esce di 60px dalla tavola e sfuma;
  dietro la linea 180px di griglia sono illuminati, e **il colore di fondo della pagina viene «spazzolato» fuori** (la mask della superficie della tavola scende insieme alla linea di scansione)
- Il fotogramma di atterraggio si ricava dal bordo inferiore dello slot: `land = frameAtY(y + h)`, ordinati per bordo inferiore e poi vincolati a un intervallo minimo di 4f; il volo di 14f **parte in anticipo**,
  il componente e la linea di scansione arrivano in posizione contemporaneamente. Misurati nella demo NAV 19f · BADGE 29f · H1 55f · BODY 66f · MEDIA 75f · CTA 79f · STATS 88f
- I 7 componenti hanno ciascuno un punto di partenza fuori campo: la navigazione dall'alto (0,−260), badge / H1 / testo da sinistra (−620…−980), la card media da destra (+900,+80, 6°),
  CTA / riga dati dal basso (+420…+460); `EASE.overshoot` con overshoot ~8% e incastro, la rotazione ±2–7° torna a zero in sincrono
- Durante il movimento la velocità si ricava per differenze sul centro della posa, `SpeedBlur` trascina l'ombra lungo la direzione di volo (0.32× velocità, ≤18px), azzerata 4f dopo l'atterraggio
- Atterraggio: la linea tratteggiata dello slot scompare entro 4f; i quattro angoli a L blu elettrico (braccio da 22px) dall'espansione esterna di 20px si agganciano fino a 10px, `land+1→+4` si accendono, `+5→+14` rientrano;
  la navigazione a tutta larghezza non li ha
- Riga di stato `BLOCKS 0n / 07` + cronometro che scorre in tempo reale; dopo l'atterraggio dell'ultimo blocco passa a `✓ BUILT`, il cronometro si ferma, la griglia di blueprint scende al 30%,
  la card media (inquadratura di esempio della galassia) si accende di un livello, poi ~50f di hold

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| Linea di scansione | 84f a velocità costante, y della tavola −20→880 | l'istante di fine lavori deve essere un po' dopo l'atterraggio dell'ultimo blocco, solo così si legge «finita la scansione è finito l'assemblaggio» |
| Conversione dell'innesco | land = SCAN0 + (y+h−Y0)/(Y1−Y0)·(SCAN1−SCAN0) | per cambiare la finestra di scansione si cambiano solo le quattro costanti; la durata del volo FLIGHT è la quantità di partenza in anticipo, se la togli diventa «si muove solo dopo che la scansione è passata» |
| Intervallo minimo | prev + 4f | MEDIA / CTA, con bordi inferiori vicini, atterrerebbero insieme; solo dopo il vincolo c'è la densità del «un blocco alla volta» |
| Spostamento d'ingresso | 260–980px dal fuori campo, deciso in base alla direzione in cui si trova il componente | con uno spostamento sotto 200px si legge come «un tremolio e va a posto», non come venire da fuori campo |
| Rotazione d'ingresso | ±2–7° | oltre 12° si legge come «capovolgimento» e all'incastro non si assesta bene |
| Easing d'ingresso | EASE.overshoot, 14f | l'overshoot è la sensazione dell'«aderire per adsorbimento»; un ease-out puro diventa uno scivolamento |
| Scia sfocata | SpeedBlur direzionale 0.32× velocità, ≤18px, azzerato a posizione raggiunta | un blur isotropo si legge come fuori fuoco e non come velocità; se non lo azzeri resta uno strato di sfocatura permanente |
| Angolari di atterraggio | espansione esterna 20→10px, braccio 22px, 3f accesi / 9f che rientrano | l'angolare è il sostituto uditivo dell'«incastro»; un lampo di cornice con contorno completo si legge come cornice di debug, e 7 invii in blocco violano Q4 |

## Insidie note
- **Il momento di innesco è legato ai box degli slot in PLAN**: cambiando il template della pagina il box di ogni componente va rimisurato, altrimenti i componenti entrano in volo prima che arrivi la linea di scansione
- In `Fly` i componenti sono posizionati in assoluto con lo slot come origine; il layer degli angolari è un SVG interno al componente (overflow:visible),
  se il componente stesso ha `overflow:hidden` taglia gli angolari espansi verso l'esterno — il taglio della card media va messo nel layer interno
- Il «far uscire» il colore di fondo della pagina usa una mask linear-gradient della superficie della tavola (segue la y della linea di scansione), la griglia di blueprint è un altro layer;
  entrambi i layer seguono la linea di scansione, non mascherare anche la griglia, altrimenti sotto la linea di scansione diventa nero morto
- Condivide con `scanline-annotate-focus` la logica della «linea di scansione come causalità»; le due schede si possono concatenare (prima assemblaggio, poi analisi),
  ma la linea di scansione deve cambiare direzione o lasciare una pausa, altrimenti si legge come ripetizione
- Il contenuto della pagina è la landing page di video-shotcraft (navigazione con marchio Jingke (incisione di inquadratura) + wordmark, H1 «Shoot the / launch film.», card con inquadratura di esempio), il colore di accento (blu elettrico / ciano) è preso da LOOKS.midnight, per cambiare pelle basta cambiare L

## Implementazione di riferimento
demos/effects/scanline-assemble-flyin/
(ScanlineAssembleFlyin.tsx)
