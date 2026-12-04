---
name: scan-bracket-sweep
in breve: un documento salta al centro, ai quattro angoli scendono parentesi di inquadratura a L, una fascia di luce di scansione con una scia sfumata passa avanti e indietro sul documento per 5 passate — il documento resta fermo per tutto il tempo, solo la luce lo legge
quando usarla: inquadratura di processo «sto analizzando/verificando questo contenuto»; dimostrazione delle capacità di prodotti per documenti; il tratto centrale della catena caricamento→analisi
durata: circa 5.0s (150f@30fps)
energia: medio-bassa (meccanica, sobria, tutto il ritmo sta nel respiro delle passate avanti e indietro)
---

## Intento
Far capire allo spettatore che «questa cosa viene letta riga per riga dalla macchina». Le parentesi di inquadratura prima racchiudono il bersaglio (annunciano l'oggetto
della verifica), poi la fascia di luce di scansione percorre avanti e indietro tutto il testo (annuncia il processo di verifica). Il punto vitale è che **il documento stesso resta completamente fermo**:
se anche il documento si muove, lo spettatore non distingue più tra «viene verificato» e «sta caricando».

## Cuore del movimento
- Il documento `seg(0→0.11, outCubic)` salta da scale 0.86 a 1, opacity con `dp*3`
  arriva a piena luminosità in anticipo, si posa prima dello zoom — prima «c'è», poi «è stabile»
- Le parentesi a L da 34px ai quattro angoli si posano una dopo l'altra con stagger `i*0.022`, ciascuna finisce in 0.055,
  entrano dall'esterno lungo la diagonale con uno spostamento di 8px (easing overshoot, circa 8% di leggero overshoot e poi si assestano)
- La finestra di scansione `t 0.17→0.95` è divisa rigorosamente in linear in 5 passate, dentro la passata `inOutSine`
  lenta alle due estremità e veloce nel mezzo, alla fine resta un 12% di pausa completa (`local=(raw-pi)/0.88`)
- La fascia di luce = nucleo luminoso indaco da 1.2px + morbido bagliore simmetrico da 10px + scia; la scia è lunga al massimo 82px, `SCAN .2→0`
  con multiply, la lunghezza si allunga e si accorcia con la velocità di scansione (nella pausa a fine passata si riduce a 0, nel cambio di direzione non salta); la direzione si
  inverte con `dir`: in discesa è appesa sopra la fascia, in salita sotto, il gradiente si inverte in sincrono
- Le righe della tabella che il nucleo luminoso attraversa si illuminano leggermente (fondo riga SCAN 9%, decadimento gaussiano) — la luce legge, il documento non si muove
- L'intera fascia è tagliata in un layer `overflow:hidden` con gli stessi angoli arrotondati da 10px del documento,
  `0.16→0.20` dissolvenza in entrata, `0.93→0.99` dissolvenza in uscita

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| Salto del documento | scale 0.86→1, t 0→0.11 outCubic | con un valore iniziale sotto 0.8 diventa «vola da lontano», il salto deve avere una piccola ampiezza per sembrare UI |
| Parentesi di inquadratura | lunghezza del braccio 34px, contorno a terminazione arrotondata 1.6px, espansione verso l'esterno −7px; stagger 0.022 / 0.055 ciascuna | se i quattro angoli compaiono insieme si leggono come una cornice statica; una differenza di 0.022 basta a far leggere «scendono una dopo l'altra» |
| Numero di passate | PASSES=5, finestra t 0.17→0.95 linear | 3 passate non bastano per leggere «avanti e indietro», con 7 o più in 5s ogni passata è troppo veloce |
| Easing dentro la passata | inOutSine + 12% di pausa finale | la pausa è il punto di respiro del «ho visto bene questa passata»; senza diventa un'oscillazione a velocità costante |
| Fascia di luce | nucleo da 1.2px + bagliore morbido + scia ≤82px SCAN .2→0 (multiply) | una linea troppo spessa (>4px) si legge come bordo di maschera e non come luce; una scia grigio-nera si legge come sporco |
| Direzione della scia | in discesa top:−tail / in salita top:0, il gradiente si inverte insieme; tail segue la velocità | invertirne solo uno → la scia va davanti al movimento e si legge come «la luce risucchia indietro»; una scia di lunghezza fissa al cambio di direzione salta in blocco dall'altra parte |
| Layer di taglio | stessi angoli da 10px del documento overflow:hidden | se esce dal documento è «scansionare l'immagine» e non «scansionare il documento» |

## Insidie note
- La fascia di luce deve essere tagliata dentro il bbox del documento, e con gli stessi angoli arrotondati del documento — se esce anche di poco si perde il significato di «scansionare
  questo documento»
- `top` della scia e la direzione del gradient sono due scritture indipendenti, cambiando la direzione della scansione vanno cambiate entrambe,
  dimenticarne una produce l'aspetto antifisico della «scia davanti»
- La lunghezza del braccio di 34px delle parentesi e l'espansione di −7px sono tarate sulle dimensioni di documento 300×178; con uno screenshot reale
  vanno ricalcolate sulle nuove dimensioni, se il braccio supera 1/4 del lato corto copre il contenuto
- Due variabili di colore: INK (parentesi + testo) e SCAN (nucleo luminoso + bagliore morbido + scia + illuminazione delle righe), per cambiare pelle si cambiano solo queste due

## Implementazione di riferimento
demos/effects/scan-bracket-sweep/
(ScanBracketSweep.tsx)
