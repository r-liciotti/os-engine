---
name: canvas-materialize-moves
in breve: il contenuto «si materializza sulla tela» in due varianti — panel-to-canvas, da riga a scheda (le righe della tabella di un pannello volano via lungo un arco e cambiano forma da un contenitore all'altro diventando schede sulla tela) e diagram-cascade, albero generato a cascata (dopo la digitazione del prompt i nodi spuntano livello per livello, le linee crescono prima dei nodi)
quando usarla: sequenze narrative di strumenti AI/collaborativi in cui «il risultato generato atterra sulla tela»; la variante A racconta «il contenuto esistente ha cambiato forma di esistenza», la variante B racconta «da una frase cresce una struttura»
durata: A ~5s (150f) / B ~6s (180f)
energia: media
tag: ui-entrance
---

## Intento
Nella libreria le narrazioni di generazione erano solo «scrittura carattere per carattere dentro una finestra» (document-typewriter-reveal, il documento che si scrive da solo) e «il grafico che prende vita» (chart-live-moves); mancava una scheda che governasse **il contenuto che esce dal contenitore e si materializza come nuova entità sulla tela aperta**. Questa scheda colma il vuoto: la tela è il palcoscenico, il generato è l'attore che sale in scena. Il punto vitale della variante A è la migrazione di forma da un contenitore all'altro — la stessa voce da «riga» diventa «scheda», con posizione/larghezza e altezza/raggio degli angoli/layout del contenuto interpolati in sincronia su un'unica spring, e lo spettatore legge «è lui che è volato lì e si è trasformato» e non «uno è stato cancellato e uno aggiunto»; il punto vitale della variante B è la temporizzazione a cascata — la linea tira fuori il nodo, un livello alimenta il successivo, il senso di struttura viene dalla successione e non dalla simultaneità.

## Scelta tra le 2 varianti
| Variante | Come si fa | Quando usarla |
|----|------|------|
| A panel-to-canvas, da riga a scheda | Il cursore spunta una per una le caselle → il pulsante viene premuto → le tre righe prima si sollevano e poi volano via con stagger lungo un arco lanciato verso l'alto; a metà volo la forma di riga e la forma di scheda si dissolvono in incrociato, l'atterraggio avviene con inclinazione e schiacciamento all'impatto; lo slot della riga nel pannello collassa in uno spazio vuoto tratteggiato | Importazione in blocco / caricamento sulla board con un clic: il contenuto passa da stato di lista a stato spaziale |
| B diagram-cascade, albero generato a cascata | Il prompt viene digitato carattere per carattere (a fine digitazione il contorno conferma, dopo l'invio il contorno con luce che scorre = in generazione) → dal fondo del prompt gocciola una linea che aggancia la radice (contorno sfumato protagonista) → 2 figli → 4 nipoti, tirati fuori dalla porta superiore livello per livello, le linee a gomito con testa di cometa vanno avanti di 10f; la camera si allontana dal primo piano del prompt per rivelare l'intero albero, ad albero completo l'intero albero fa un respiro | Strutture, mappe mentali, diagrammi ER generati da AI: da una frase cresce un albero |

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| A spunta | 14/24/34f una per volta (il cursore, con arco swift, le colpisce una per una), pop con spring(damping 11, stiffness 300) + tratto della spunta disegnato in 7f | La spunta è un «annuncio»: se si cancella, lo spettatore non sa chi sta per volare; spuntare tutte nello stesso fotogramma si legge come statico, già selezionato |
| A stagger del decollo | pulsante premuto a 52f, le tre righe si sollevano a 56/62/68f (4f: ingrandimento 2% + ombra più scura) e poi decollano (stagger 6f) | Volo simultaneo si legge come copia-incolla; uno stagger >12f fa sembrare l'ultima riga in ritardo; volare senza sollevarsi si legge come cancellazione |
| A interpolazione del volo | spring(damping 17, stiffness 95, mass 0.9); la posizione segue una bézier quadratica, punto medio sollevato di 220px; larghezza e altezza convergono 3f dopo | Un volo dritto si legge come traslazione e non come «versata fuori»; con punto medio sollevato <100px l'effetto d'arco sparisce; con dimensioni sincrone alla posizione manca il peso del «prima il padre, poi il figlio» |
| A migrazione di forma | riga 626×104 → scheda 486×300, raggio degli angoli 18→24, rowOp si spegne con us 0.08→0.4, cardOp si accende con 0.5→0.8 | Le due versioni di contenuto devono dissolversi in incrociato sfalsate — a metà percorso, vederle entrambe insieme smaschera il trucco |
| A inclinazione all'atterraggio | −2.5 / 1.8 / −1.2°, all'impatto 6f di schiacciamento scaleY 0.97 e rimbalzo | Tutte positive si leggono come impaginazione a griglia; >4° si legge come glitch sparso |
| A motion blur di velocità | SpeedBlur amount 0.32, max 14 (secondo la direzione della velocità sull'arco) | Solo nel tratto di volo; a assestamento avvenuto torna a zero |
| B digitazione | 0.95–1.2f per carattere irregolare, pausa di 1.7f sullo spazio; a fine digitazione il contorno della barra prompt vira al viola come conferma, +4f premuta del pulsante di invio | Digitazione a ritmo costante si legge come macchina; senza stato di conferma, tra «ho finito di scrivere» e «inizia la generazione» non c'è aggancio causale |
| B camera | in apertura ingrandimento 1.3× con il prompt centrato; dopo l'invio 72f smooth di allontanamento fino a 1.0 | Senza l'avvicinamento, nei primi 2s la metà bassa dell'immagine è vuota; l'allontanamento deve avvenire insieme alla cascata, l'albero cresce nello spazio che si libera mentre la camera «si ritrae» |
| B temporizzazione della cascata | radice = invio +14f, intervallo tra livelli 22f, stagger tra fratelli dello stesso livello 5f; nodi con spring(damping 14, stiffness 190), origine dello scale = punto medio del bordo superiore (tirato fuori dalla porta) | Intervallo tra livelli <12f si legge come tutto in una volta; fratelli nello stesso fotogramma si leggono come una copia; scale dal centro si legge come popup |
| B linea in anticipo | path SVG a gomito con archi di cerchio (porta inferiore del padre → linea mediana → porta superiore del figlio) tracciato in 16f ease-out, 10f prima del nodo figlio; la testa della linea è un puntino luminoso a cometa | «La linea tira fuori il nodo» è la fonte del senso di causalità; se la linea è in ritardo sul nodo diventa un ritocco a posteriori |
| B respiro finale | dal +22f dell'ultimo nodo, con origine al centro dell'albero scale 1→1.03→1 (smooth, 28f), l'aurora sullo sfondo si accende di un gradino in sincronia | Il respiro è il punto fermo dell'«albero completo»; >1.06 si legge come glitch di zoom |

## Insidie note
- la demo è stata tarata su scale di grigio/materiali segnaposto — i parametri sono un punto di partenza per la taratura, non la versione definitiva per la produzione;
  al primo uso in produzione vanno ricontrollati con materiali reali
- Divisione dei compiti con chart-live-moves: quella scheda tratta la vitalità del grafico di dati in sé (linee di flusso/matrici di punti/assi che esplodono), la variante B è il **processo di nascita** di un diagramma strutturale — grafico vivo ≠ grafico in generazione, non usare la variante B per recitare un grafico già esistente
- Variante A: lo slot della riga deve collassare in uno spazio vuoto tratteggiato — se dopo il volo la riga nella posizione originale è intatta, la «migrazione» degrada a «copia» e la semantica va persa del tutto
- Variante A: la finestra della dissolvenza incrociata (rowOp spento prima di u≈0.45, cardOp acceso dopo) è il punto vitale per evitare di smascherare il trucco;
  la spring ha overshoot, u può superare brevemente 1, quindi l'opacity dei contenuti va sempre limitata con clamp
- Variante B: l'origine del respiro deve essere il baricentro visivo dell'albero (nella demo 960,620) e non il centro dell'immagine,
  altrimenti si legge come uno zoom dell'intero schermo
- Variante B: la testa a cometa prende il punto dalla lunghezza d'arco del path: i gomiti usano archi SVG (comando A) e non bézier quadratiche, così la lunghezza si calcola analiticamente con precisione,
  e la testa della linea non si stacca dall'estremo del tratto disegnato

## Implementazione di riferimento
demos/interaction/canvas-materialize-moves/
(DiagramCascadeBuild.tsx / PanelToCanvasMaterialize.tsx)
Video originale: miro-promo 84–92s (variante A) / 104–116s (variante B)
