---
name: autolayout-gap-dial
in breve: il dial della spaziatura guida il layout — una fila di blocchi link con contorno di selezione e quota dello spazio tra i blocchi; il numero del badge scatta un passo alla volta, i blocchi vengono spinti via in tempo reale dal parametro e poi rientrano al loro posto con un rimbalzo a molla; visualizzazione del «layout guidato da parametri»
quando usarla: inquadratura da punto di forza per prodotti di design tool e low-code, «cambi un numero e l'interfaccia lo segue»; linguaggio di categoria «confezionato con la semantica dei design tool»
durata: ~5s (150f: ingresso della selezione + ritrazione preparatoria 10f + allargamento 34f + pausa trattenuta (hold) 20f + rimbalzo a molla + hold di assestamento)
energia: media (tono razionale da strumento; la soddisfazione sta nella sincronia bloccata tra numero e spostamento)
---

## Intento
«Cambio il parametro, cambia la UI» è la promessa centrale di un design tool, ma di solito viene girata come un confronto prima/dopo («clic sul pannello → cambia il risultato»), con la causalità tagliata via dal montaggio. Questa scheda gira la causalità come un'unica inquadratura continua: il numero del badge della spaziatura scatta un passo alla volta, i blocchi link vengono spinti via **nello stesso fotogramma**, la linea di misura si allunga in tempo reale — il numero è le redini, il layout è il cavallo. Contorno di selezione + 8 maniglie + quota della spaziatura sono la lingua madre dei design tool: lo spettatore riconosce subito «sta regolando un parametro dentro lo strumento». Il ritorno usa di proposito una molla sottosmorzata con overshoot (si stringe più dell'inizio e poi si stabilizza), così «tornare al posto» diventa una chiusura elastica. Divisione dei compiti con type-and-filter: quella è la causalità di ricerca («digito contenuto → la lista converge»), questa è la causalità di parametro («giro un valore → la geometria si riordina»).

## Cuore del movimento
- **Un solo parametro, gap, governa tutto**: la posizione dei blocchi viene ricalcolata da gap (l'intera fila resta centrata), la larghezza della linea di misura = gap, il badge è fissato al centro della fessura, la grande lettura in alto e la scala del dial — tutti gli elementi derivano dallo stesso valore; la sincronia bloccata è tutta la forza persuasiva della scheda
- Curva del parametro: prima ritrazione preparatoria 12→6 (10f swift, «si tira indietro per poi scattare»); andata 6→104 in 34f swift (in-out asimmetrico: partenza un po' più rapida, arrivo molto morbido); pausa trattenuta (hold) 20f; ritorno spring(damping 9, stiffness 80, mass 1.1) con overshoot voluto sotto il valore di partenza prima di stabilizzarsi (tratto di overshoot compresso ×0.45: 104→circa 7 e poi di nuovo 12, gap non diventa mai negativo)
- La lettura è la protagonista: in alto un valore tabular a 196px in peso sottile + unità px + scala del dial di 760px (le tacche scorrono in orizzontale sotto l'ago dorato centrale in funzione di gap); durante la regolazione la lettura passa dal bianco all'oro di misura (con ~6f di calore residuo) e, una volta rilasciato e stabilizzato, sfuma di nuovo in bianco; il valore viene mostrato a passi di 2, e a ogni scatto una pulsazione di scale 1+0.06·|sin| × soglia di velocità
- I blocchi di navigazione hanno motion blur orizzontale in base alla propria velocità (velocità del blocco = (i−2)·dgap/dt, i blocchi esterni hanno la scia più lunga), a riposo vale 0
- Il contorno di selezione si richiude a molla da 26px all'esterno, le 8 maniglie compaiono con stagger di 1.2f, accanto al nome del livello compare in tempo reale la dimensione dell'intera fila; la quota della spaziatura = 2 linee di prolungamento tratteggiate + linea di misura con terminali + badge che segue, che salgono con stagger
- Arte della demo: fondo scuro graphite, semantica a due colori — bianco di selezione + oro di misura (nell'immagine solo il numero in regolazione è colorato); la camera si avvicina lentissima del 2.5% per tutta la durata

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| ampiezza di gap | 12→104px (video originale 20→24, la demo l'ha aumentata per decisione) | L'ampiezza del video originale è quasi impercettibile a occhio — caso di riferimento sulla percepibilità: se non si vede, aumenta fino a una versione estrema; in produzione almeno 4–5 volte la corsa |
| preparazione | 12→6, 10f swift | Prima si ritrae e poi si rilascia, per caricare l'azione principale; una ritrazione >30% si legge come tremolio del valore |
| durata dell'andata | 34f swift | Più veloce si legge come uno spasmo; oltre 60f il legame tra scatto del numero e spostamento si allenta |
| pausa trattenuta (hold) | 20f | Fa leggere con chiarezza il fotogramma «più largo»; <12f il picco non si legge |
| molla di ritorno | damping 9 → overshoot sotto il valore di partenza e poi stabilizzazione (tratto di overshoot ×0.45, il punto più stretto è circa 7px) | L'overshoot è la fonte della sensazione «rilascio e rimbalzo»; con damping ≥13 cade dritto, un peccato |
| passo del numero | passo 2 + pulsazione di scale 0.06 × soglia di velocità | A passi di 1 è troppo frammentato e si legge come un cronometro; il passo è la grana del «clic del dial» |
| motion blur | stdDeviation orizzontale = min(9, |velocità del blocco|×0.5) | Compare solo nel tratto di regolazione; se resta sempre acceso, il testo dei blocchi non si legge |
| geometria della quota | linee di prolungamento 58px, linea di misura fissata a +74px dal fondo del blocco, badge fissato al centro della fessura | La quota va ricalcolata in tempo reale con gap — qualsiasi ritardo in un punto smaschera il trucco |
| larghezza dei blocchi | disuguale (252/206/278/268/220, altezza 120) | Larghezze uguali si leggono come uno schema; solo larghezze disuguali sembrano una vera navigazione |

## Insidie note
- la demo è stata tarata su scale di grigio/materiali segnaposto — i parametri sono un punto di partenza per la taratura, non la versione definitiva per la produzione;
  al primo uso in produzione vanno ricontrollati con materiali reali
- Numero e spostamento devono avere la stessa origine e lo stesso fotogramma: il valore mostrato dal badge e le coordinate dei blocchi derivano dallo stesso gap; se animati separatamente, anche solo 1f di differenza manda in frantumi la fiducia nel «guidato da parametri»
- Nella demo la grande lettura in alto + la scala del dial hanno la stessa origine e lo stesso fotogramma del layout; in produzione, se nell'immagine c'è già un vero pannello dello strumento (la casella numerica dell'inspector), elimina la grande lettura, non dare il numero due volte
- Estensione della stessa famiglia: gap è una sola dimensione, radius/padding/rotation si possono cambiare con la stessa grammatica — ma una inquadratura muove un solo parametro, con due o più si legge come una regolazione caotica
- Contorno di selezione + maniglie sono un prestito della «semantica dei design tool» (lingua madre di figma/framer); da usare con cautela in video per un pubblico che non usa design tool: se la selezione non si capisce, restano solo blocchi che si spostano
- Suono: a ogni scatto del badge un tick leggerissimo (clic del dial), un pop quando il rimbalzo si assesta; la densità dei tick segue il passo del numero

## Implementazione di riferimento
demos/interaction/autolayout-gap-dial/
(AutolayoutGapDial.tsx)
Video originale: framer-ai 4.5–5.5s
