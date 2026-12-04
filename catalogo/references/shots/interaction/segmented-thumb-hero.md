---
name: segmented-thumb-hero
in breve: lo spostamento del thumb di un controllo segmentato come protagonista in primo piano — un segmented control enorme a forma di capsula entra a molla in galleggiamento, un cursore a freccia con solo contorno entra da fuori quadro e preme, il thumb bianco scivola in 8f ease-out su un altro segmento, nell'istante dell'arrivo la nuova icona esce a spring e la vecchia si ritira
quando usarla: inquadratura di annuncio per funzioni di «cambio modalità / scelta tra due» (nella demo di video-shotcraft, stile Prompt→Film, Chat→Agent); modo di girare in cui una sola micro-interazione UI regge un'intera inquadratura in primo piano
durata: ~3.5s (demo 110f: ingresso 18f + cursore 24f + clic + scorrimento 8f + uscita dell'icona + hold)
energia: media (primo piano di una micro-interazione, raffinato e non travolgente)
---

## Intento
Quando il prodotto passa a una nuova modalità, il modo usuale di girare è sostituire l'intera interfaccia. Questa scheda fa il contrario: ingrandisce il segmented
control a 1080px di larghezza per un primo piano, e **proprio quegli 8 fotogrammi di spostamento del thumb sono la narrazione** —
«siamo passati da A a B». Nessun contesto di pagina, il controllo è il palcoscenico. La catena causale è completa: il cursore entra scivolando (qualcuno è arrivato) → pressione + ripple (è stata presa una decisione) → scorrimento del thumb (il mondo risponde)
→ esce la nuova icona (la nuova identità è stabilita). I quattro tempi sono tutti indispensabili: senza il cursore è la UI che si muove da sola,
senza l'uscita dell'icona il cambio non ha ricompensa.

## Cuore del movimento
- Primo piano del controllo di dimensione 1080×220, entra in galleggiamento a molla da 200px sotto
  (spring damping 14 / stiffness 120), l'ombra grande si riduce con l'assestamento (24→12px)
- Il cursore è una freccia enorme con solo contorno (130px, fondo bianco e contorno inchiostro): 24f Easing.out(cubic)
  scivola da fuori quadro in basso a destra fino sul segmento di destinazione; alla pressione scale 1→0.86→1 (3f giù, 4f di ritorno)
- **Il thumb dura esattamente 8f** Easing.out(cubic) (nella demo 52→60f) — riproduce la sensazione del video originale;
  questi 8f sono il battito cardiaco di tutta l'inquadratura, tutti i tempi prima e dopo lavorano per servirlo
- Nell'istante dell'arrivo partono nello stesso fotogramma due azioni: la nuova icona esce con spring(damping 10, stiffness 220)
  con overshoot; la vecchia icona collassa in 6f Easing.in e la width va a zero in sincronia così il testo rifluisce in modo naturale
- Ripple del clic: un sottile anello da 3px del colore d'accento si espande in 12f dal punto del clic (la punta del cursore) sfumando (Easing.out(quad))
  — il ripple conferma che la pressione c'è stata; un clic senza ripple si legge come cursore di passaggio

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| dimensione del controllo | 1080×220, thumb rientrato di 16px | Sotto 600px di larghezza non è più un primo piano e lo spostamento del thumb non trasmette peso |
| durata del thumb | 8f Easing.out(cubic) | >14f si legge come un video dimostrativo al rallentatore; <5f si legge come teletrasporto, lo «scivolare» sparisce |
| ingresso del cursore | 24f da fuori quadro, ease-out | linear o <14f si legge come cursore lanciato dentro; il punto di partenza deve stare fuori quadro |
| pressione | scale 0.86 + ripple 12f | Se il thumb scorre senza pressione la catena causale si spezza e si legge come riproduzione automatica |
| uscita dell'icona | spring damping 10/stiffness 220 | damping <8 rimbalza tre volte e ruba la scena al thumb; se la vecchia icona non si ritira il testo viene spinto fuori dal controllo |
| hold finale | nuovo stato fermo ≥30f | Se si stacca subito dopo il cambio, la «nuova modalità» non viene vista bene |

## Insidie note
- la demo è stata tarata su scale di grigio/materiali segnaposto — i parametri sono un punto di partenza per la taratura, non la versione definitiva per la produzione;
  al primo uso in produzione vanno ricontrollati con materiali reali
- Divisione dei compiti con cursor-flyover: quella scheda è il cursore che clicca
  e si avvicina dentro una pagina completa (con contesto), questa è il primo piano del controllo staccato dalla pagina senza sfondo — possono coesistere nello stesso video,
  ma lo stesso clic non va girato sia nella versione pagina sia in quella primo piano
- Il collasso dell'icona usa width a zero e non solo scale — con il solo scale resterebbe uno spazio vuoto, il testo non rifluirebbe,
  e dentro il controllo comparirebbe una «fessura fantasma» (nella demo width e scale sono guidati in sincronia)
- L'anello del ripple deve avere zIndex sopra il thumb e il centro bloccato sul punto del clic — se segue il thumb
  diventa la scia del thumb e la semantica si sbaglia
- Controlli con più di due segmenti (3+) da usare con cautela: lo scorrimento del thumb su più segmenti in 8f è troppo rapido per leggere la sosta,
  allungarlo rompe la sensazione — questa scheda è più naturale per la «scelta tra due»
- Sostituzione dei materiali in produzione: basta cambiare etichette e icone dei segmenti con i veri nomi delle funzioni, ma «l'icona del nuovo segmento con espressione»
  (nella demo il ciak sorridente) è metà del senso di ricompensa; icone solo wireframe lo attenuano parecchio

## Implementazione di riferimento
demos/interaction/segmented-thumb-hero/
(SegmentedThumbHero.tsx)
Video originale: perplexity-promo 2.3–5s
