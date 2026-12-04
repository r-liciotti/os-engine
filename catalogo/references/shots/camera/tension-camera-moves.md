---
name: tension-camera-moves
in breve: due varianti di camera emotiva — bullet-time (orbita a tempo congelato) e pull-back (allontanamento che isola); la camera «sente» al posto dello spettatore invece di «guardare»
quando usarla: linguaggio di camera per i punti emotivi (stupore/chiusura); complementare ai «grandi movimenti virtuosistici» di space-camera-moves — queste due varianti hanno un'azione piccola e un peso emotivo grande
durata: singola variante 5–6s (150–170f); in tutto il video ≤2 varianti (ciascuna ≤1 volta)
energia: A alta / B bassa, di chiusura
---

## Intento
Le tre varianti di space-camera-moves sono i virtuosismi di punta del «riprendere la pagina come un solido 3D»; queste due sono l'opposto — l'azione in sé è sobria, tutta la forza sta nella semantica emotiva: A dice «questo momento merita di fermare il tempo per guardarlo» (gli elementi in movimento vengono congelati, la camera gira intorno a esaminare); B dice «alla fine resta una cosa sola» (durante l'allontanamento i dintorni si spengono strato dopo strato, e un solo punto sospeso chiude l'intero video). Le due varianti occupano ciascuna una casella emotiva, e sono il vocabolario diretto, in fase di storyboard, per «cosa deve sentire lo spettatore in questa sezione».

## Scelta tra le 2 varianti
| Variante | Come si fa | Quando usarla |
|----|------|------|
| A bullet-time-freeze-orbit orbita congelata | il grafico, a metà crescita, viene congelato insieme alle scintille che schizzano dalla cima delle barre (le scintille restano sospese a mezz'aria con la scia conservata), la camera in una vera scena 3D spazza il pannello con rotateY di 52° e poi torna, il tempo riprende e il grafico finisce di crescere | il momento di incoronazione dei dati/grafici centrali; la casella del «vale la pena fermare il cronometro» |
| B pull-back-isolation allontanamento che isola | dal primo piano della card principale luminosa la camera si allontana, 8 card sorelle si spengono sfalsate per distanza, lo sfondo sprofonda nel nero, la card isolata resta sospesa al centro del buio | chiusura finale; il sipario di «l'intero video esiste solo per questo numero» |

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| A doppio orologio | l'animazione dei contenuti segue `eff` (integrale della rampa di velocità: frenata smooth 8f → congelamento 52f → ripartenza 8f), la camera segue f reale | punto decisivo: durante il congelamento il contenuto deve essere visibilmente del tutto fermo mentre la camera si muove — i due orologi fanno ciascuno il proprio mestiere; fermate e ripartenze brusche non danno la sensazione di velocità variabile del bullet time |
| A orbita | scena preserve-3d con perspective 1800 (pannello / scintille con profondità z / pavimento a griglia / parete di punti lontana): rotateY 0→-52° (26f smooth) → deriva lenta al vertice 12f → ritorno a 0 (22f swift), in sincronia rotateX alzato di 6°, avvicinamento di 160px | 50–55° è il limite inferiore per «girare di lato a guardare»; >70° il pannello diventa una lastra di carta e tradisce; senza oggetti di riferimento in profondità (pannello singolo + fondo uniforme) non si legge che sia la camera a girare |
| A movimento congelato | la lunghezza della scia delle scintille e il motion blur del contatore a scorrimento sono calcolati sulla velocità dell'orologio dei contenuti | durante il congelamento mantengono la forma «in movimento» — ciò che si congela è l'istante, non una natura morta |
| B allontanamento | scale 2.2→0.62 / 110f Easing.out(cubic), origin bloccato sul centro della card principale, impaginata con CSS zoom 2.2× e poi rimpicciolita | nei primi 20f la card principale riempie ancora il quadro, l'apertura è già un primo piano e non serve un hold aggiuntivo; il testo del primo piano ingrandito con transform sfoca (Q2) |
| B spegnimento | le card sorelle ordinate per distanza hypot, dal fotogramma 30 una ogni 8f, in 16f opacity→0 (EASE.out) + brightness→0.3 + sfocatura 5px + abbassamento 0.97; lo sfondo da 60–110f affonda in dissolvenza incrociata da un fondo di luce morbida chiara a un fondo profondo con tinta | spegnimento dal vicino al lontano = «il mondo si oscura verso l'esterno»; spegnimento in ordine sparso si legge come un guasto |
| B alone | due strati di box-shadow bianco freddo sulla card principale in dissolvenza in entrata 60–100f, il bordo superiore illuminato compare in sincronia | l'alone è la testimonianza visiva di «resta solo lei», funziona solo se sincronizzato con l'affondamento nel nero |
| Chiusura | a azioni concluse hold ≥30f (A lascia solo il respiro lentissimo della luce; B 110–150f vera immobilità) | R1; la variante B è il punto fermo dell'intero video, concedi alla fissità 40f+ e si può aggiungere una frase di chiusura nello spazio dello schermo |

## Insidie note
- La demo è stata calibrata e approvata su scala di grigi/materiale segnaposto — i parametri sono un punto di partenza per la regolazione, non una versione definitiva da produzione reale; al primo uso sul campo vanno riverificati con materiale reale
- La variante A, come speed-ramp-freeze/impact-feedback, è una manipolazione del tempo: non vanno sovrapposte nella stessa inquadratura (le rimappature dei fotogrammi si combattono); il congelamento di A è «mi fermo per mostrartelo» + camera in movimento, il fermo immagine di speed-ramp-freeze è «mi fermo per annotare» — si sceglie la semantica, non la somiglianza della forma
- La variante B messa in chiusura e seguita da outro-group-photo-launch si scontra (una chiude, l'altra apre): se ne sceglie una

## Implementazione di riferimento
demos/camera/tension-camera-moves/
(BulletTimeFreezeOrbit.tsx / PullBackIsolation.tsx)
