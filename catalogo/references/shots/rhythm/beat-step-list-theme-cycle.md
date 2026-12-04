---
name: beat-step-list-theme-cycle
in breve: metronomo a tre canali — su sfondo scuro, la lista di aggettivi sale di una riga a ogni battito, la capsula fissa al centro del viewport «afferra» la parola successiva e cambia colore, e il colore di fondo dell'intera scena cambia sullo stesso battito; riga, colore e scena sono bloccati sullo stesso punto di battito
quando usarla: passaggi del tipo «lo stesso prodotto con più caratteri/temi» (aggettivi a raffica come modern/playful/expressive); il passaggio più denso di ritmo di tutto il video; sezioni musicali a tempo
durata: preparazione 30f + 18f per battito × numero di battiti + hold finale; 4 battiti circa 4.7s (demo 140f)
energia: alta (un battito ogni 0.6s con i tre canali che saltano insieme, alta energia per densità)
tag: typography
---

## Intento
Cambiare il colore del tema una volta è una dimostrazione di funzione; cambiarlo ogni 0.6 secondi, tre volte di fila, con «riga selezionata + colore della capsula + colore di fondo dell'intera scena» che saltano insieme nello stesso fotogramma, diventa un metronomo. Con il più economico dei cambi di variabile si ottiene la massima densità ritmica del video. I punti vitali sono due: primo, **i tre canali devono essere bloccati sullo stesso punto di battito** — se un solo canale ritarda di mezzo battito, il «salto simultaneo» degrada in tre animazioni indipendenti; secondo, **il confine tra salto e scivolamento** — il salto occupa solo i primi 6f del battito, gli altri 12f restano del tutto fermi; il punto di battito deve «saltare» e non «scivolare», perché una lista che scorre a velocità costante è soltanto una lista.

## Cuore del movimento
- La capsula resta **ferma** sulla riga centrale del viewport, e la lista fa translateY a gradini a ogni battito — visivamente si legge come «la capsula salta alla riga successiva e afferra la parola nuova», ma in realtà si muove il mondo, non la capsula
- Durata del battito 18f (0.6s @30fps ≈ 100BPM), finestra di salto solo nei primi 6f del battito: `snap(t) = 1-(1-x)^3.2` (ease-out ripido), negli altri fotogrammi tutto fermo
- I tre canali sono pilotati dalla stessa sorgente: lo stesso tInBeat alimenta lo spostamento della lista, il cross-mix canale per canale rgb di capsula/colore di fondo e lo squash della capsula — un solo orologio, niente curve separate per ciascuno
- La tabella dei temi cambia a coppie a ogni battito (demo «Make it modern → playful → expressive → BOLD → yours.»: bianco osso/espresso scuro → arancio/prugna scuro → viola iris/indaco scuro → menta/verde petrolio scuro → giallo girasole/blu marino scuro); il colore della capsula e quello di fondo sono coppie chiaro-scuro abbinate, non colori casuali indipendenti; ogni tema porta anche un carattere per la parola selezionata (sans serif / arrotondato / serif corsivo / Futura tutto maiuscolo), che cambia sullo stesso battito — il cambio di aspetto si legge come «più caratteri» e non solo come cambio di colore
- Capsula = lente: fuori dalla capsula c'è la lista uniforme in bianco spento, dentro la capsula c'è una copia ritagliata della stessa lista (testo scuro + carattere del tema), e la parola cambia colore e carattere solo nell'istante in cui supera il bordo della capsula; la larghezza della capsula = larghezza misurata della parola selezionata + margini, interpolata con lo stesso tInBeat
- Squash all'atterraggio della capsula: verticale 1.14→0.96→1, orizzontale in controfase 0.97→1.01→1, completato nei primi 6f del battito; nell'istante della presa la capsula si illumina e un alone dello stesso colore cresce per un attimo (rientra con esponenziale in ~3f)
- Le parole non selezionate sfumano in base alla distanza in righe dal centro del viewport (la riga adiacente al 42% di bianco, ogni riga più lontana −15%, corpo leggermente ridotto, righe lontane sfocate); sopra e sotto un gradiente di colore di fondo sfuma il bordo del viewport — il colore del gradiente deve restare sincronizzato in tempo reale con bgColor, un colore scritto fisso si tradisce al cambio di scena
- Eco a livello di elemento (facoltativa): il contatore del tema in un angolo 03/05 e la riga di campioni di colore cambiano stato sullo stesso battito intero, senza aggiungere alcun impatto a tutta immagine
- Prima del via, 30f di quiete come preparazione — prima si lascia che lo spettatore capisca che «questa è una lista», poi si comincia a battere il tempo

## Parametri
| Parametro | Valore tipico | Come regolarlo |
|------|------|------|
| Durata del battito | 18f (BEAT_LEN, cambiarlo significa cambiare il BPM per adattarlo alla traccia) | <12f lo spettatore non fa in tempo a leggere la parola e vede solo lampi di colore; >26f il battito si disperde in una presentazione una voce per volta |
| Finestra di salto | primi 6f del battito, ease-out con esponente 3.2 | finestra >10f o curva dolce: il «salto» diventa «scivolamento» e il metronomo collassa in una lista che scorre |
| Numero di battiti | 3–4 battiti | con 5+ battiti lo spettatore si abitua al ritmo e comincia a distrarsi; con 1–2 non si regge l'identità di «metronomo» |
| Squash | verticale 1.14→0.96→1 / orizzontale in controfase 0.97→1.01→1 | senza, la capsula sembra una texture che cambia colore; >1.2 il rimbalzo ruba la scena al cambio di colore |
| Escursione dello sfondo | i colori di fondo di temi adiacenti devono avere la stessa luminosità e tinta diversa (tutti scuri) | un salto di luminosità (scuro→chiaro) si legge come uno sfarfallio dello schermo e non come un cambio di aspetto |
| Preparazione/chiusura | primi 30f fermi; dopo l'ultimo battito hold ≥30f | senza preparazione il primo battito si legge come un bug; se si taglia subito dopo l'ultimo battito manca la conferma del «fermarsi sul colore finale» |

## Insidie note
- La demo è stata tarata su materiale in scala di grigi / segnaposto: i parametri sono un punto di partenza, non la versione definitiva; al primo uso reale vanno riverificati con materiale vero
- Divisione dei compiti con theme-switch-moves: quella scheda è il rito del singolo cambio di aspetto (sweep di scena / increspatura, un cambio racconta una storia), questa scheda usa più cambi di aspetto consecutivi come battito — per parlare della «modalità scura» si usa quella scheda, per parlare della «varietà di caratteri/temi» si usa questa
- **Forte dipendenza dal suono**: i punti di battito si allineano ai colpi di tamburo (cambiare BEAT_LEN per adattarlo al BPM); nella versione muta il salto simultaneo dei tre canali si legge come un'interfaccia in crisi
- Lunghezza dell'elenco di parole ≥ numero di battiti + 2 — in fondo alla lista devono restare parole non selezionate a fare da cuscinetto; se l'ultimo battito si ferma sull'ultima riga della lista si vede che «sotto non c'è più niente»
- Non decidere lo stato selezionato con «inversione di colore a battito intero»: durante i 6f del salto la parola nuova è ancora sotto la capsula e diventa già nera, e si legge come una sbavatura. La demo usa la capsula-lente (copia ritagliata): colore e carattere del testo sono decisi dal confine geometrico, mentre il colore segue comunque la parte frazionaria di tInBeat
- La larghezza della capsula è scritta fissa in base alla larghezza misurata della parola selezionata (se si cambiano carattere o corpo va rimisurata), altrimenti il testo tocca il bordo o la capsula resta mezza vuota
- Per il carattere del tema si usa lo stack di sistema: Chrome non riconosce `ui-rounded`, l'arrotondato si ottiene con Arial Rounded MT Bold, e se il carattere manca si ripiega sul sans serif

## Implementazione di riferimento
demos/rhythm/beat-step-list-theme-cycle/
(BeatStepListThemeCycle.tsx)
Video originale: bear-app 22.3–24.6s
