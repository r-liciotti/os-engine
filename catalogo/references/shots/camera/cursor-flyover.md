---
name: cursor-flyover
in breve: dopo una vista dall'alto dell'intera pagina, la camera vola in successione su quattro aree funzionali con zoom-in in primo piano; un cursore SVG arriva un attimo prima a indicare, il clic lascia un'increspatura e fa reagire l'interfaccia; alla fine la camera torna alla vista dall'alto
quando usarla: giro delle funzioni di un prodotto a pagina singola — un'unica inquadratura porta lo spettatore a vedere le quattro aree funzionali, con il cursore come «dito della guida»
durata: circa 8.0s (240f@30fps; vista dall'alto 22f · quattro tappe da 44f ciascuna (volo 20f + sosta 24f) · ritorno 24f · hold 18f)
energia: media (crociera a intervalli regolari, il ritmo è scandito dalle increspature dei clic)
---

## Intento
Sostituisce la soluzione «quattro funzioni, quattro tagli di montaggio»: un'unica camera continua collega i quattro angoli in un percorso di visita, e il cursore è il delegato dell'attenzione dello spettatore — dove va e dove clicca, lì guarda lo spettatore. La continuità spaziale fa anche ricordare, di passaggio, le relazioni di posizione tra le funzioni.

## Cuore del movimento
- La demo usa un fondale chiaro porcelain (bianco freddo + blu cobalto); il banco di lavoro di video-shotcraft (barra superiore con logo + wordmark) è impaginato in modo nativo 1:1 su una tela del mondo da 2400×1500: la vista dall'alto con s=0.66 mostra l'insieme, il primo piano con s=1.3 (carattere da 32px del mondo → 42px a schermo, leggibile)
- La camera avanza a passi da tabella: CAMS[0] vista dall'alto → i centri dei quattro moduli (in alto a sinistra Frames rendered → in alto a destra Shot previews → in basso a destra Release flags → in basso a sinistra Top shots); i tre canali `x/y/s` sono interpolati con un in-out asimmetrico (bezier 0.55,0,0.18,1: partenza netta, arrivo molto morbido); durante il volo tra le tappe s si allontana in più di ~8% e poi torna (hop), e in base alla velocità sullo schermo si aggiunge un motion blur direzionale (SpeedBlur amount 0.09, tetto 8px)
- Formula di trasformazione `translate(960 − x·s, 540 − y·s) scale(s)` — x/y sono il «punto verso cui punta la camera» (px del mondo); modificando la tabella si cambia il percorso della visita
- **Il cursore è la mano, la camera è l'occhio**: il cursore parte per primo (swift 16f, con un leggero arco perpendicolare allo spostamento, curvatura nulla a inizio e fine), la camera parte 2f dopo e si assesta in 20f; il cursore «mira» per un battito sul bersaglio e poi preme (clickAt = partenza +22f); alla pressione in 3f si riduce a 0.84 e poi rimbalza con overshoot; il cursore è disegnato nello spazio dello schermo, quindi a schermo è sempre da 40px
- Ognuno dei quattro punti di arrivo mira a un controllo reale, e il clic produce subito una risposta dell'interfaccia: controllo segmentato 30D→90D (il cursore scorrevole si sposta + il numero grande col vecchio valore sale e il nuovo risale dal basso + 12 barre con spring sfalsati verso la nuova altezza) / tooltip di un punto dati che esce con overshoot + linea guida che cala / interruttore con scorrimento a spring + barra di avanzamento in scala di grigi 0→25% / riga di tabella colorata + barra di enfasi + spunta tracciata
- Ogni clic fa partire un'increspatura ad anello da 80px (18f, scale 0.3→1.5 con dissolvenza)
- Dopo la quarta tappa la camera torna in smooth 24f alla vista dall'alto, con i quattro stati nella stessa inquadratura (la «foto di gruppo» di «giro concluso»), e nella coda un avvicinamento lentissimo dell'1%

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| Ingrandimento del primo piano | s=1.3 (vista dall'alto 0.66) | impaginazione nativa nel mondo; l'ingrandimento si ricava a ritroso dalla regola «il testo da leggere deve essere ≥40px a schermo»; con >1.6 i moduli escono dal quadro |
| Ritmo dei passi | volo 20f / sosta 24f | la sosta serve a leggere la funzione; sotto i 15f diventa «uno sguardo di sfuggita» e non una «visita» |
| Anticipo del cursore | parte 2f prima, arriva 6f prima | 0 = il cursore è trascinato dalla camera (sembra una registrazione dello schermo); >10f lo spettatore guarda prima il cursore e poi cerca l'immagine |
| Increspatura del clic | 18f, scale 0.3→1.5 | l'increspatura è il metronomo: i quattro clic sono equidistanti (ogni 44f) — da abbinare a quattro SFX click di fila |
| Ordine del giro | in alto a sinistra→in alto a destra→in basso a destra→in basso a sinistra | cambiando le tabelle CAMS / TARGETS cambia il percorso; si visitano moduli adiacenti uno dopo l'altro, i salti in diagonale danno le vertigini |
| Ritorno finale | smooth 24f fino alla vista dall'alto | senza ritorno ci si ferma sull'ultimo modulo; il ritorno porta i quattro stati nella stessa inquadratura come un poster |

## Insidie note
- Con screenshot di prodotto reali, i punti di arrivo di TARGETS vanno rimarcati sul centro dei controlli nello screenshot; lo screenshot deve avere risoluzione nativa per un ingrandimento di primo piano ≥1.3 (Q2)
- Gli x/y della tabella della camera sono coordinate in px del mondo: se cambia il rapporto d'aspetto della tela del mondo (per esempio in verticale) l'intera tabella va rimarcata
- Cursore e camera sono già disaccoppiati (una tabella ciascuno), ma le differenze tra i fotogrammi di partenza/arrivo vanno modificate in coppia, altrimenti al momento del clic la camera è ancora in movimento e la risposta dell'interfaccia viene mangiata dal motion blur
- Non esagerare con il motion blur: in un'interfaccia chiara, se a fine hop la velocità è ancora alta, un amount > 0.12 si legge come «sfocato» anziché «in movimento»

## Implementazione di riferimento
demos/camera/cursor-flyover/
(CursorFlyover.tsx)
