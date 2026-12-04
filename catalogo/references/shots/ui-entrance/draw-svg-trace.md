---
name: draw-svg-trace
in breve: Cerchiatura a tratto che cresce: una linea d'inchiostro con punta corre una volta attorno al contorno di un elemento «disegnandolo»; nell'istante della chiusura un lampo nero passa il testimone e il contenuto compare in dissolvenza; lo stesso schema può tracciare una sottolineatura sotto un titolo
quando usarla: ingresso di una singola scheda/grafico/titolo chiamato per nome; tecnica a livello di elemento (il tracciamento di blueprint a pagina intera appartiene alla variante B di wall-reveal-moves)
durata: 132f (anteprima 10f + tracciamento 40f + lampo nero e passaggio di testimone 16f + sottolineatura 18f + hold 40f, circa 4.4s)
energia: media
tag: typography
---

## Intento
«Disegnare» è la metafora d'ingresso più naturale dell'estetica carta e inchiostro: l'elemento non vola dentro né sfuma dentro,
ma viene tracciato sul momento da una penna invisibile. Nella libreria la variante B di wall-reveal-moves offre già una versione a pagina intera
da blueprint (wireframe a schermo intero tracciato a segmenti + aree che si accendono); questa scheda ne è la **versione in primo piano a livello di elemento**:
una linea, un soggetto, una chiusura, con la punta visibile e la direzione leggibile, adatta al momento in cui si chiama per nome «ora parliamo di questo».
Il secondo uso è la crescita di una sottolineatura sotto un titolo: lo stesso schema in versione breve da 18f, per dare a una parola chiave
un tratto di enfasi disegnato a mano, di famiglia naturale con il token estetico del pennarello.

## Cuore del movimento
- **Senza misurare il perimetro**: per l'rect/path SVG si imposta `pathLength={1}`, strokeDasharray="1",
  dashoffset 1→0 (40f Easing.inOut(cubic)) — non serve getTotalLength
- **Punta della penna**: sullo stesso percorso si sovrappongono tre brevi dash via via più sottili (0.04/6.4px → 0.024/8px → 0.011/9.6px), dashoffset = lunghezza della punta − p,
  che per natura corrono davanti a tutto; si aggiunge poi una punta piena posizionata con precisione sulla lunghezza d'arco del rettangolo arrotondato (con ombra portata);
  senza punta sembra solo «il bordo che si allunga», con la punta sembra che «qualcuno stia disegnando»
- Anteprima: nei primi 0–12f crescono per prime ai quattro angoli le crocini di taglio (linee di registro di stampa, sfalsate di 2f), e sotto c'è uno strato di punti da carta da disegno nitido al centro e svanito ai bordi —
  già al fotogramma 1 c'è un'immagine, e lo spettatore sa subito che «qui verrà disegnato qualcosa»; alla chiusura i crocini di taglio schizzano verso l'esterno di 22px e svaniscono
- Lampo di chiusura: a 50–52f il tratto passa a nero puro + si ingrossa da 6 a 11px, a 52–58f ricade con out
  — su fondo bianco si scurisce e ingrossa, senza usare il glow (caso di riferimento)
- Passaggio di testimone: a 56–66f lo strato del tratto svanisce e il filo sottile proprio dell'elemento compare in dissolvenza; dal 50f l'inchiostro sale sul fondo della scheda e la scheda si solleva da terra (cresce l'ombra),
  il contenuto passa da sfocato a nitido dall'alto verso il basso con stagger di 3f + leggera salita, i grafici a barre crescono dalla linea di base con stagger di 1.5f — la chiusura vale «disegno finito», e il contenuto segue «colorandosi»
- Secondo uso: a 74–92f si traccia sotto la parola chiave «100%» una sottolineatura a pennarello vermiglio (percorso disegnato a mano con una leggera curvatura, la punta lo segue), che resta in scena una volta finita

## Parametri
| Parametro | Valore tipico | Come si sente |
|------|--------|----------|
| Velocità del tracciamento | un giro intero in 40f (10→50f, inOut cubic con partenza e arrivo «che respirano») | <28f non si legge come «sta disegnando», >60f si legge come caricamento |
| Linea principale / punta | linea principale 6px; punta in tre tratti via via più sottili, massimo 9.6px, punta piena r 7.5 | Una punta ≤ allo spessore della linea principale si perde nella linea principale |
| Lampo di chiusura | 2f di scatto al nero + ingrossamento fino a 11px, 6f di ritorno | Senza questo colpo, «disegno finito» non ha il punto fermo |
| Dimensione del soggetto | 1120×660, angoli arrotondati 28 (rx del tratto uguale) | Il soggetto occupa ~58% della larghezza dell'immagine, solo così il giro di tracciamento ha il peso di «ho disegnato una cosa grande»; l'rx del tratto deve essere uguale al raggio degli angoli della scheda |
| Versione sottolineatura | 18f out cubic crescita unidirezionale, 12px vermiglio, percorso con curvatura a mano di ±5px, resta in scena una volta finita | Da usare su una singola parola chiave; due o più linee in una schermata si leggono come linee decorative |
| Chiusura | dopo il completamento del passaggio di testimone hold di 40f (92→132f), resta solo uno zoom lentissimo dello 0.9% | R1 |

## Insidie note
- La demo è tarata su una scheda di rapporto di rendering video-shotcraft fatta a mano (look carta e inchiostro paper, «Cuts on the beat / 100%» + barre di energia per inquadratura + firma con wordmark del marchio): i parametri sono un punto di partenza per la taratura e non una versione definitiva di produzione,
  al primo uso reale vanno riverificati con il materiale vero
- Della stessa famiglia della variante B di wall-reveal-moves (tracciamento blueprint a pagina intera) e reciprocamente esclusiva: nello stesso video se ne sceglie una sola,
  usarle entrambe si legge come un annuncio ripetuto
- Il percorso del tratto deve coincidere con il vero contorno dell'elemento (stesso raggio rx degli angoli) — se la linea disegna
  angoli arrotondati da 14px e l'elemento li ha da 8px, nell'istante del passaggio di testimone la forma non coincide e si vede il difetto
- Sul materiale reale la dissolvenza del contenuto non deve anticipare la chiusura: se il contenuto esce prima che la linea sia finita,
  il nesso causale del «disegnare» si spezza
- Una chiamata per nome disegna un solo soggetto; più elementi nella stessa schermata che disegnano un giro a turno si leggono come un'animazione di caricamento

## Implementazione di riferimento
demos/ui-entrance/draw-svg-trace/
(DrawSvgTrace.tsx)
