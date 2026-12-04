---
name: outline-word-fill
in breve: una parola vuota (contorno sottile grigio caldo, peso 500) si contrae da 3.2 volte con un movimento rapido-lento e si posiziona, poi un grande cerchio tratteggiato si riduce da 2.8 volte attorno alla parola ruotando lentamente su sé stesso, le linee tratteggiate orizzontali a sinistra e a destra si estendono dal bordo del quadro verso l'interno; il contorno prima si illumina appena, poi la parola piena bianco incandescente si accende con un taglio netto in un solo fotogramma, un lampo di bagliore e si ferma
quando usarla: il colpo di martello su un beneficio/slogan di una sola parola; l'inquadratura «chiodo» sui punti di battito; fotogramma di enfasi in un video di marchio su fondo scuro
durata: circa 3.0s (90f@30fps, un breve colpo singolo + 36f di assestamento)
energia: alta (contrazione di 3.2 volte + accensione istantanea, forte impatto in breve tempo)
---

## Intento
Per piantare una parola come un chiodo non serve una lenta dissolvenza in entrata ma **due assestamenti**: prima un'enorme parola vuota
si contrae rapidamente fino alla posizione (l'assestamento della dimensione), poi il contorno diventa pieno bianco in un solo fotogramma (l'assestamento della
materia). In mezzo, quel 1.5s di cerchio tratteggiato che si contrae e di linee tratteggiate orizzontali che si estendono è il processo di «puntamento» — il linguaggio
del disegno tecnico, perché l'accensione si legga come una «conferma». Il riempimento **deve essere istantaneo**: un riempimento a scansione lenta trasforma
il chiodo in una lenta animazione decorativa.

## Cuore del movimento
(la demo è calibrata in coordinate native 1920×1080 e numeri di fotogramma; look = ember nero caldo · arancio)
- Contrazione rapido-lenta della parola vuota: `scale = mix(3.2, 1, ramp(f, 2, 11, EASE.snappy))`, dissolvenza in entrata 2–8f —
  **la finestra di contrazione è di soli 11f**, così rapida da essere quasi un impatto; in base alla velocità di scala si applica una sfocatura istantanea (a riposo torna a zero)
- Parola a doppio strato: `outline` (`color:transparent` + `-webkit-text-stroke:2px` grigio caldo) e `solid`
  (bianco incandescente #fff5ee, opacity iniziale 0) sovrapposti, 220px / **peso 500** Helvetica Neue
  (peso medio, non l'800 del titolo — una parola vuota troppo grassa si impasta in un blocco)
- Grande cerchio tratteggiato (r=410, `dasharray 22 18`) + anello interno di 72 tacche (una tacca lunga ogni 30°, rotazione lenta inversa) + quattro tacche di registro:
  dissolvenza in entrata 8–18f, `scale 2.8 → 1` si contrae lentamente in 8–52f (EASE.out, **44f, la curva più lenta di tutto il video**); l'anello principale ruota di 0.22°/f,
  e nel momento dell'accensione si ferma di colpo («aggancio»), l'anello interno continua a ruotare lentamente perché nella fase di hold l'immagine continui a respirare
- Linee tratteggiate orizzontali a sinistra e a destra (`dasharray 14 12`): 28–46f si estendono dal bordo del quadro verso l'interno fino a 28px oltre il bordo del cerchio, con un punto a mirino all'estremità;
  sopra le linee letture mono «BEFORE 1 week» / «AFTER 4 hrs» — raccontano il «più veloce» come una coppia di dati prima/dopo (a mano una settimana contro un pomeriggio con video-shotcraft per uscire con il video)
- Preriscaldamento del contorno: 44–53f da grigio caldo → arancio-bianco luminoso con un po' di bagliore esterno, per dare al taglio netto un preludio di «carica»
- **Riempimento istantaneo**: al fotogramma 54 `lit = frame >= 54 ? 1 : 0`, le opacità di solid e outline cambiano con taglio netto, non esiste uno stato intermedio;
  nello stesso fotogramma il cerchio / le linee orizzontali si agganciano diventando arancioni, la lettura a destra diventa arancione
- Bagliore che dura un lampo: `flash = lit · (1 − ramp(f, 54, 8))`, due strati di text-shadow bianco 14px + arancio 60px, dopo 8f di decadimento
  resta solo un debolissimo alone arancione; un anello d'urto si espande dal bordo del cerchio di 160px e si dissolve in 14f (una sola volta); la luce principale della scena pulsa in sincrono una volta
- Assestamento: 56–70f dentro il cerchio salgono il sopra-titolo (piccolo logo video-shotcraft + marchio mono tutto minuscolo) / la riga secondaria (40px, "One prompt to a finished promo."), 70–90f hold, per tutto il tempo un avanzamento lentissimo 1→1.015

## Parametri
| Parametro | Valore tipico | Come si sente a regolarlo |
|------|--------|----------|
| contrazione | `scale 3.2 → 1`, finestra 11f, snappy | 3.2 volte è la quantità di «allontanarsi da davanti al viso»; <2 volte si legge come un normale scaling; finestra >20f diventa un lento zoom, l'impatto è perso del tutto |
| peso e corpo | 220px / **500**, occupa circa un terzo della larghezza del quadro | un 700+ su una parola vuota fa sì che il contorno sottile racchiuda un grande spazio vuoto, si legge come lettere a palloncino; 500 è il punto giusto per la parola vuota |
| contorno | 2px grigio caldo (138,118,104), prima dell'accensione preriscaldato a arancio-bianco luminoso | il contorno sottile è il linguaggio del «disegno tecnico»; >4px diventa scarabocchio; eliminando quel gradino di preriscaldamento il taglio netto sembra senza motivo |
| cerchio tratteggiato | r=410, `dash 22 18`, scale 2.8→1 (44f), rotazione 0.22°/f, si ferma all'accensione | la lenta contrazione di 44f è il «respiro» del video, e crea un contrasto di velocità con la contrazione di 11f della parola; comprimendo la finestra a 20f i due si scontrano |
| linee tratteggiate orizzontali | `dash 14 12`, 28–46f si estendono fino a 28px oltre il bordo del cerchio | il punto finale dell'estensione deve fermarsi fuori dal bordo del cerchio (senza entrare nel cerchio); estese a tutta la larghezza si leggono come un mirino a croce, esagerate |
| riempimento istantaneo | taglio netto al fotogramma 54 (giudicato per fotogramma, senza finestre di tempo normalizzate) | **questo passaggio è lo scopo dell'intera scheda**: qualsiasi forma di scansione lenta (>3f) declassa il chiodo a animazione decorativa |
| bagliore | bianco 14px + arancio 60px, decade in 8f; anello d'urto 14f | un lampo che dura un istante sembra «accendersi»; un bagliore continuo si legge come un font luminoso e la resa diventa subito scadente |
| durata | 90f (3.0s): hold 36f dopo l'accensione | <20f dopo l'accensione lo spettatore non fa in tempo a leggere la riga secondaria e le letture |

## Insidie note
- la demo è tarata su materiale in scala di grigi/segnaposto — i parametri sono un punto di partenza, non la versione
  definitiva; il primo uso reale va ricontrollato con il materiale vero
- **adatta solo a una singola parola breve (demo `Faster`, 6 lettere)**: il corpo 220 e il cerchio tratteggiato r=410 sono un gruppo di coordinate
  fisse, con una parola più lunga sfonda il cerchio e anche il punto finale dell'estensione delle linee orizzontali finisce sopra le lettere — passando a
  due parole o a quattro caratteri cinesi bisogna regolare insieme `SIZE` / `R` / punto finale dell'estensione, tre posti
- `-webkit-text-stroke` è una proprietà con prefisso, funziona solo in Chromium/WebKit; in Firefox
  lo strato outline è completamente trasparente (la parola compare all'improvviso solo al fotogramma di accensione). Remotion usa Chromium e non ci sono problemi
- il riempimento istantaneo deve avere un taglio netto per **fotogramma** (demo `frame >= POP`). Una versione iniziale usava una finestra di tempo normalizzata `seg(0.742, 0.762)`,
  e allungando il video quella finestra diventava una dissolvenza visibile di diversi fotogrammi — cambiando la durata si sposta solo il numero di fotogramma `POP`
- esclusivo per fondo scuro: fondo nero caldo + contorno sottile + bagliore sono tutto l'effetto; su fondo chiaro la parola vuota
  è quasi invisibile e serve una ripesatura completa
- il suono è fortemente dipendente: al fotogramma di accensione ci vuole un breve accento forte (metallo/interruttore/impatto a bassa frequenza),
  è metà della sensazione di «chiodo» di questa scheda, per la disciplina di abbinamento vedi sound-design.md; divisione dei compiti con
  word-relay-geometry: quella scheda è un relè di tre parole (questa scheda è il suo primo tratto reso indipendente + una
  versione potenziata), nello stesso video le due non si affiancano

## Implementazione di riferimento
demos/typography/outline-word-fill/
(OutlineWordFill.tsx)
