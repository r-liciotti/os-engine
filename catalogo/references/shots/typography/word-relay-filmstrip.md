---
name: word-relay-filmstrip
in breve: la colonna sinistra di schede di pagina di altezza uguale a bianco e nero alternati scorre a passi (la scheda a fuoco tutta luminosa, le schede vicine sfocate e scurite), a destra la grande parola serif si passa il testimone sul posto (sostantivo costante + verbo che ruota) — si scorre di una posizione solo nell'istante del cambio di parola, con il centro verticale del blocco di parola allineato con precisione al punto medio della scheda di pagina corrente
quando usarla: paragrafi di enumerazione del tipo «un soggetto × molte capacità» (Shotcraft frames/builds/ships…); presentazione di portfolio/flusso di casi; giro di più scenari di un prodotto
durata: ogni periodo di parola ~1.5–2s × 3–4 parole; demo 180f (6s)
energia: medio-bassa (atmosfera da redazione, il ritmo dipende dal «clic» del cambio di parola)
tag: ui-entrance
---

## Intento
A sinistra c'è la prova (la pellicola di screenshot delle pagine), a destra la tesi (la grande parola): a ogni cambio di verbo
la pellicola avanza di una posizione dando una nuova prova — testo e immagine si fanno note l'uno all'altra. Il punto vitale è il **passo a passo**:
la colonna sinistra di norma è completamente ferma, e scorre di una posizione solo nell'istante del cambio di parola (scorrere = l'azione meccanica del cambiare prova),
uno scorrimento continuo fa della colonna sinistra una decorazione di sfondo e il cambio di parola perde il «clic». Il secondo punto vitale è
l'**allineamento**: il centro verticale del blocco della grande parola deve essere allineato con precisione (a livello di pixel) al punto medio della scheda di pagina corrente,
se è storto crolla l'«rigore da redazione» di tutta l'impaginazione.

## Cuore del movimento
- Palco: scena buia graphite quasi monocromatica + tocchi dorati; colonna sinistra: schede di pagina di altezza uguale (940×530, passo 105) disposte in verticale,
  bianco e nero (chiaro e scuro) forzatamente alternati per mostrare il passo dello scorrimento; nella finestra del cambio di parola, in 18f di in-out asimmetrico (EASE.swift) si scorre esattamente l'altezza di una scheda,
  il resto del tempo spostamento zero, nel tratto rapido si somma motion blur verticale
- Profondità di campo: in base alla distanza dal punto a fuoco `dist = |cima della scheda - 275| / 635`, le schede vicine vengono scurite di `0.68·dist`, ridotte a 0.94, sfocate ≤3px —
  durante il passo la nuova prova «mette a fuoco» entrando
- Lato destro: font serif (tipo Didot, 140px) su due righe — il sostantivo del soggetto «Shotcraft» in tondo con inchiostro secondario costante, il verbo in corsivo bianco passa il testimone sul posto:
  la vecchia parola 10f di ingrigimento → dal punto di cambio 8f ease-in sale uscendo dal bordo superiore della maschera (esce prima), la nuova parola dal punto di cambio +7f sale lettera per lettera dal bordo inferiore della maschera
  (sfalsamento 1.2f, il punto dorato arriva per ultimo, entra dopo), prima esce e poi entra, non sono ammesse immagini doppie (caso di riferimento: nella v2 è stata scoperta l'immagine doppia «resebuilds»)
- Linea guida dorata: dal bordo destro della scheda a fuoco punta alla linea centrale del blocco di parola y=540, dal cambio di parola si ritira in 6f, dal punto di cambio +10f si ridisegna in 16f;
  sopra il blocco di parola il numero mono 01/03, sotto la nota di prova da 32px passano il testimone in sincrono con il verbo
- Allineamento: ognuna delle due righe del blocco di parola ha un line box da 154px, `top = 540 - 154`, il centro dell'altezza totale = cima della scheda corrente + altezza della scheda/2 = y540@1080p
  (preciso al pixel unitario)
- Scorrimento e cambio di parola in sincrono: punto di partenza dello scorrimento = la vecchia parola inizia a ingrigire, punto finale dello scorrimento = la nuova parola si è assestata

## Parametri
| Parametro | Valore tipico | Come si sente a regolarlo |
|------|--------|----------|
| schede di pagina | altezza uguale (530px@1080p), bianco e nero alternati, larghe circa mezzo schermo | altezze diverse/stessa gamma di colore non fanno leggere il passo; schede troppo strette perdono il peso della «prova» |
| periodo della parola | ~45–60f/parola | <40f non si fa in tempo a leggere la parola e la pellicola non si vede bene; il periodo della parola non deve essere uniforme |
| finestra di scorrimento | ~16–18f in-out asimmetrico, esattamente l'altezza di una scheda | uno scorrimento continuo = violazione del punto vitale; scorrere troppo/troppo poco si legge come un guasto meccanico |
| passaggio di testimone tra parole | dopo l'ingrigimento della vecchia parola 8f di uscita → dal punto di cambio +7f la nuova parola sale lettera per lettera (16f/lettera, sfalsamento 1.2f) | un incrocio nello stesso fotogramma produce di sicuro un'immagine doppia; un intervallo >10f si legge come un frammento mancante |
| allineamento verticale | centro del blocco di parola = punto medio della scheda corrente (a livello di pixel) | parere puntuale dell'utente «l'altezza del testo e il punto medio della pagina al centro devono essere allineati»; una differenza >8px si percepisce |
| carattere | serif tipo Didot, verbo in corsivo bianco / sostantivo in tondo con inchiostro secondario | un sans-serif perde l'atmosfera da «redazione»; il verbo deve essere più luminoso del sostantivo, perché è quello che cambia |
| sfocatura delle schede vicine | scurite di 0.68·dist, ridotte del 6%, sfocate ≤3px | senza scurirle le schede vicine competono con quella a fuoco; sfocatura >5px non si riconosce più che sono pagine |

## Insidie note
- la demo è tarata su materiale in scala di grigi/segnaposto — i parametri sono un punto di partenza, non la versione
  definitiva; il primo uso reale va ricontrollato con il materiale vero
- divisione dei compiti con text-column-converge: quella è la scena di rivelazione con il confronto destra-sinistra che si chiude;
  questa scheda è un flusso verticale di prove + passaggio di testimone sul posto, senza chiusura e senza rivelazione
- divisione dei compiti con pill-slot-cycle: quella è la rotazione di un elemento UI a capsula in uno slot;
  questa scheda è un sistema di corrispondenza testo-immagine a livello di impaginazione
- materiale per l'uso reale: le schede di pagina dovrebbero usare screenshot veri (la demo usa pagine finte fatte a mano — sceneggiatura dello storyboard / pipeline di render / revisione PR del video finito, ogni verbo si ferma
  sulla scheda di prova corrispondente, il divario residuo è noto); la luminosità degli screenshot va graduata a mano per garantire la leggibilità dell'alternanza

## Implementazione di riferimento
demos/typography/word-relay-filmstrip/
(WordRelayFilmstrip.tsx)
Video originale: perplexity-promo.mp4 ≈76–90s
