---
name: card-flip-reveal
in breve: rivelazione delle card funzione con rotazione 3D — la card ruota di 180° sull'asse Y; la UI frontale, nel punto in cui il bordo laterale è più sottile, viene sfiorata da una luce che si sposta con l'angolo, e sul retro compare il grande numero della conclusione; le card della fila vengono spazzate una dopo l'altra, sfalsate nel tempo
quando usarla: narrazione a coppie «funzione → risultato»: una fila di card funzione che si girano una a una mostrando la propria metrica/conclusione; scheda di transizione a livello di elemento
durata: in tutto 150f (~5s, hold incluso); singola card 4f di preparazione + 16f di rotazione + ~10f di assestamento a molla, tre card sfalsate di 12f
energia: medio-alta
tag: data
---

## Intento
Nella libreria esiste già, tra le schede «a rotazione», la persiana di wipe-transitions (le lamelle si girano una a una, e racconta il cambio pagina). Questa scheda è la **rotazione semantica**: i due lati di una card sono una coppia causa-effetto — il fronte è l'interfaccia della funzione, il retro è il numero conclusivo che essa produce. Il gesto di girarsi è di per sé la risposta a «e quindi?», la grammatica standard delle sezioni bento di Apple. Le card, sfalsate di 10f, spazzano la fila una dopo l'altra: tre card e tre numeri con un proprio ritmo si leggono come un «annuncio continuo dei risultati».

## Cuore del movimento
- perspective 1600px + transformStyle preserve-3d; le due facce hanno ciascuna backfaceVisibility hidden, e il retro è pre-ruotato di rotateY(180°)
- Rotazione in tre tempi: 4f di preparazione (inclinazione all'indietro in senso opposto −10°, ease-out) → 16f con bezier(0.55,0,0.3,1) che accelera fino a 194° (overshoot di 14°) → molla fisica (damping 15) che ricade a 180°; durante la rotazione translateZ solleva la card di 60px (inviluppo sin)
- **Luce**: le facce sono colorate in base all'angolo di deviazione dal fronte (`(1−|cos θ|)` scurisce, faccia scura 0.55 / faccia chiara 0.4); nell'intervallo 56°→124° del bordo laterale una stretta banda di luce si sposta con l'angolo da sinistra a destra della card, con un inviluppo triangolare dell'intensità che raggiunge il picco a 90° (l'istante più sottile) — solo se l'highlight è legato all'angolo si legge come «luce che scorre su una superficie che ruota»; è illuminazione fisica, non un effetto glint aggiuntivo
- **Fronte e retro in opposizione di fase**: nella demo il fronte è una card funzione scura (campo scuro graphite), il retro è una card conclusione bianco porcellana — girarsi = dal buio al chiaro, e a rotazione finita delle tre card l'immagine passa da una fila di card scure a una fila di poster bianchi con numeri; il numero da 158px sul retro, nell'assestarsi, si ricompone da 1.08 a 1, l'etichetta della conclusione sale con 4f di ritardo, e la barra di confronto «prima / dopo l'uso» sopra si accorcia dopo l'assestamento
- Spazio: le card stanno su un pavimento a specchio scuro, e ciascuna ha un riflesso verticale specchiato che ruota in sincrono (maschera con dissolvenza al 26%, opacity 0.22); l'ombra a terra si allarga e restringe seguendo la larghezza della proiezione |cos θ|
- Sfalsamento di delay 12f per card; dopo che tutte si sono girate, vero fermo ≥40f (nella demo dopo 72f un hold di 78f), e la camera si avvicina lentissimo per tutta la durata da 1 a 1.03

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| Durata della rotazione | 4f di preparazione + 16f di rotazione + ~10f di molla | <14f non si vede l'istante del bordo laterale; >28f si legge come rotazione lenta; eliminare la preparazione si legge come se la card fosse stata colpita e non «girata» |
| Overshoot | 194°→180° (14°), spring damping 15 | Senza overshoot l'assestamento si legge come arresto brusco; con damping <12 il rimbalzo avviene due volte e si legge come gelatina |
| Luce | faccia scurita ≤0.55 + banda stretta sul bordo laterale con picco @90° | Un picco non allineato a 90° si legge come errore di texture; solo scia di luce senza scurimento della faccia si legge come una striscia bianca incollata |
| Sfalsamento | 12f per card, ≤4 card | Girandole tutte insieme si legge come un muro intero che si gira, e il ritmo card per card dell'«annuncio continuo dei risultati» sparisce |
| Contenuto del retro | numero grande (ordine di 150–170px) + una riga di etichetta + al massimo un gruppo di barre di confronto | Se si riempie il retro con una UI completa non si riesce a leggere — dopo la rotazione c'è un solo battito di attenzione; sopra i 160px i numeri larghi come «−41%» sporgono dal bordo della card |
| Chiusura | l'ultima card, assestata, in vero fermo ≥40f | R1 |

## Insidie note
- La demo è stata tarata su materiale in scala di grigi/segnaposto — i parametri sono un punto di partenza della taratura, non la versione definitiva sul campo; al primo uso reale vanno riverificati con materiale vero
- Le due facce devono essere semanticamente in coppia (interfaccia → il suo risultato); se compare un contenuto non correlato, girare la card è solo un cambio immagine appariscente
- Con screenshot reali sul fronte, attenzione al costo di rendering del backface; da tre card in su, dividere in Sequence
- Posizione candidata per il suono: a ogni card, sul fotogramma in cui la rotazione si ferma, un leggero «clac» (sound-design §4.5); tre clac di fila raddoppiano il senso del ritmo

## Implementazione di riferimento
demos/transition/card-flip-reveal/
(CardFlipReveal.tsx)
