---
name: graze-face-tour
in breve: primo piano radente con forte inclinazione che percorre la superficie — la camera sfiora a bassa quota la superficie dell'interfaccia (albero della barra laterale / barra superiore / elenco come terreno); il testo della pagina all'inizio fluttua sopra l'interfaccia con un'ombra morbida della stessa forma, e col procedere della camera atterra sull'interfaccia uno dopo l'altro, accelerando
quando usarla: giro delle aree funzionali (l'interfaccia vista come paesaggio sorvolato); abbinata a fondale scuro + luce di bordo neon per sezioni sul «mondo interno» del prodotto; il contenuto dell'interfaccia entra area per area
durata: singolo tratto di 4–5s; più tratti possono fare da staffetta per allungare
energia: medio-alta (camera in avanzamento continuo + elementi che atterrano in sequenza, alta densità di informazione)
tag: ui-entrance
---

## Intento
Riprendere l'interfaccia come un terreno: un primo piano molto inclinato trasforma l'albero della barra laterale, la navigazione e le righe dell'elenco in un paesaggio che scorre, e la profondità di campo ridotta rafforza la sensazione di «aderenza alla superficie». Il cuore è **il testo che atterra dall'aria**: testo/componenti non compaiono in dissolvenza sul posto, ma fluttuano sopra l'interfaccia (sollevati sull'asse z 3D) e, mentre sono in aria, proiettano sull'interfaccia un'ombra morbida della stessa forma; col procedere della camera atterrano uno dopo l'altro accelerando, e l'ombra si riduce con l'altezza fino a sparire — lo spettatore vede l'interfaccia «completarsi da sola» al passaggio della camera. L'ombra è il punto percepibile decisivo: senza ombra, la fluttuazione si legge come un normale ingresso a spostamento; con l'ombra, la relazione spaziale è immediatamente credibile.

## Cuore del movimento
- Posizione della camera: CSS perspective + rotateX/rotateY a forte inclinazione (il piano è quasi visto di fianco), avanzamento continuo lungo un percorso sull'interfaccia; profondità di campo ridotta = blur crescente in lontananza
- Elementi fluttuanti: altezza iniziale H≈120–180px (sollevati lungo la normale alla superficie), discesa con easeFall in accelerazione + atterraggio morbido (nessun rimbalzo o rimbalzo minimo all'atterraggio)
- Ombra morbida della stessa forma: l'elemento viene riprodotto sul posto sfocato e scurito come ombra proiettata, e blur/offset/opacity cambiano tutti con l'altezza di fluttuazione corrente (alto = ombra grande, sfocata e leggera; a terra = ombra che coincide con il corpo e sparisce)
- Atterraggio sfalsato: i momenti di atterraggio degli elementi sono disposti secondo la direzione di avanzamento della camera (chi viene attraversato prima atterra prima), così l'interfaccia «si completa in sequenza» davanti alla camera
- Un'inquadratura lunga può essere divisa in tratti a staffetta: tra i tratti si usa una dissolvenza incrociata tra tratti adiacenti (caso di riferimento: se le finestre di trasparenza non si sovrappongono compare un fotogramma di lampo nero)

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| Altezza di fluttuazione | 120–180px | <80px né l'ombra né lo spostamento si leggono; >250px l'atterraggio è troppo pesante |
| Parametri dell'ombra | blur/offset/opacity convergono linearmente con l'altezza | un'ombra costante che non cambia con l'altezza dà l'effetto adesivo; a terra l'ombra deve azzerarsi |
| Atterraggio sfalsato | distribuzione normalizzata 0.2→0.85 secondo la direzione di avanzamento della camera | atterraggio nello stesso fotogramma si legge come un interruttore; atterraggio in ordine sparso come un bug; **sfalsato = inizi sfalsati ma cadute che si sovrappongono e procedono in parallelo**, l'attesa in serie (uno finisce di cadere prima che l'altro cominci) è stata bocciata |
| Curva di caduta | easeFall accelerazione + atterraggio morbido | una caduta in ease-out si legge come un palloncino che scende, il senso di gravità viene dall'accelerazione |
| Staffetta tra tratti | dissolvenza incrociata tra tratti adiacenti ≥8f | se le finestre di trasparenza non si sovrappongono si ha un lampo nero (caso di rifacimento: fotogramma nero puro a f100) |
| Profondità di campo | blur crescente in lontananza | tutto nitido si legge come uno scorrimento piatto, solo la profondità di campo ridotta dà la sensazione di «aderenza alla superficie» |

## Insidie note
- La demo è stata calibrata e approvata su scala di grigi/materiale segnaposto — i parametri sono un punto di partenza per la regolazione, non una versione definitiva da produzione reale; al primo uso sul campo vanno riverificati con materiale reale
- Gli elementi sospesi non devono finire inghiottiti dalla fascia di oscuramento ambientale: gli elementi in aria hanno bisogno di una luce che li segua / schiarimento di ~1.3x, altrimenti lo stato di fluttuazione non è percepibile e come se non fosse stato fatto
- Divisione dei compiti con space-camera-moves/tension-camera-moves: quelle due schede sono il linguaggio della camera in sé; questa scheda = la firma combinata della **posizione di camera radente alla superficie + atterraggio degli elementi**, se ne manca metà si usa una scheda di camera
- **Caso di riferimento sulla semantica del ritmo di atterraggio** (controesempio reciproco con neon-frame-orbit-drop): nell'inquadratura del giro = atterraggio sfalsato in parallelo; nell'inquadratura di ingresso collettivo tutti devono atterrare nello stesso fotogramma (la versione sfalsata di quella scheda è stata bocciata). Sbagliare grammatica viene bocciato da entrambe le parti
- Il video originale (clickup-30) è un'unica lunga inquadratura continua in salita; la riproduzione usa tre tratti a staffetta, con i cambi di tratto nascosti nella dissolvenza incrociata — se sul campo si volesse fare un vero piano sequenza unico, il costo di pianificazione del percorso sarebbe molto più alto

## Implementazione di riferimento
demos/camera/graze-face-tour/
(GrazeFaceTour.tsx)
Video originale: clickup-30.mp4
