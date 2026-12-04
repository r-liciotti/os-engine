---
name: title-demote-to-label
in breve: due varianti del titolo grande che viene retrocesso a etichetta di sezione — A: il titolo grande si rivela al centro, resta fermo per un battito e poi si riduce in modo continuo a 0.3x traslando nell'angolo in alto a sinistra e assestandosi come piccola etichetta di sezione, mentre sotto cresce l'area dei contenuti; B: stesso schema, ma all'ingresso entra e poi viene tolto un blocco di evidenziazione dello stato di selezione del testo
quando usarla: aperture di capitolo (il titolo fa prima da protagonista e poi cede il posto ai contenuti); passaggi di consegna tra sezioni in video tutorial/dimostrazioni di funzioni; la variante B per dare un'allusione di identità ai prodotti di «testo/editing»
durata: A ~3.7s (112f) / B ~4.5s (134f); la demo le manda in sequenza per 246f
energia: medio-bassa (tipo trasformazione di impaginazione, inquadratura d'atmosfera)
tag: transition
---

## Intento
Il destino ordinario del titolo di un capitolo è «compare → scompare → entrano i contenuti», e titolo e contenuti non si conoscono.
Questa scheda **retrocede il titolo senza farlo uscire di scena**: il grande testo centrale resta fermo per un battito a proclamare il tema, poi una sola interpolazione continua
lo riduce a 0.3x e lo fa volare nell'angolo in alto a sinistra, dove si assesta come etichetta di rubrica di questa sezione — è ancora sullo schermo,
solo che da protagonista è diventato una targhetta sulla porta. Lo spettatore ottiene gratis una memoria spaziale: quella parola grande di prima è la
piccola parola in alto a sinistra di adesso, ed è di quella che parla questa sezione. Lo scheletro dei contenuti inizia a
crescere mentre la retrocessione è in corso, il passaggio di consegna non ha vuoti.

## Cuore del movimento
- La retrocessione è **una sola interpolazione continua**, 26f in-out asimmetrico (bezier(0.6,0,0.18,1): partenza decisa, atterraggio morbidissimo):
  scale 1→0.22 (titolo 220px → etichetta ≈48px) + posizione (960,540)→(216,196) con la stessa curva — divisa in due tratti (prima si rimpicciolisce, poi si vola) si legge come due azioni
- transform-origin al centro a sinistra; la correzione di centraggio translate(-50%) torna a zero in sincrono con l'interpolazione
  (`translate(${-(1-dem)*50}%, -50%)`) — se non torna a zero il punto di arrivo sarebbe spostato di mezza larghezza
- Rivelazione all'ingresso: il titolo sale lettera per lettera da sotto la linea della maschera (rise, 16f/lettera, sfalsamento 1.6f), il punto vermiglione parte 10f dopo e spunta con overshoot;
  il sopra-titolo mono «CHAPTER 01» con la spaziatura tra le lettere che passa da larga a stretta. Dopo la rivelazione si deve restare fermi ≥18f prima di retrocedere (demo 20f, nel frattempo 1.5% di zoom-in lentissimo) —
  se si rimpicciolisce senza essersi fermati, il battito di proclamazione è mangiato. Il sopra-titolo svanisce 6f dopo la partenza, prima dell'atterraggio il prefisso dell'etichetta «01 /» viene cancellato da sinistra a subentrare
- Crescita sfalsata dei contenuti (la demo è la pagina del banco di storyboard di video-shotcraft, i titoli delle due sezioni prendono la frase breve del marchio «Frame.» «Craft.»;
  A = introduzione da 60px + tre schede (scheda di ricetta dell'inquadratura / recensione di utenti / battito del ritmo); B = sceneggiatura dello storyboard da 58px + selezione dentro la frase → linea di collegamento → nota a margine che abbina la scheda dell'inquadratura): ogni blocco viene svelato da sinistra con un ritaglio (larghezza 0.3→1, il testo non si schiaccia) + salita di 30px con dissolvenza,
  sfalsato prima fitto e poi rado; il punto di partenza della crescita è quando la retrocessione è a 12f, il titolo sta ancora volando e i contenuti già crescono — questa sovrapposizione è l'origine del «passaggio di consegna senza vuoti».
  La linea di separazione a tutta larghezza si disegna qualche fotogramma dopo, non lasciarla crescere nello stesso fotogramma sul percorso di volo del titolo
- Evidenziazione della selezione nella variante B: le due percentuali di bordo sinistro/larghezza vengono interpolate separatamente — all'ingresso la larghezza 0→100%
  (copre, 10f), alla rimozione il bordo sinistro 0→100% (si scosta da sinistra, 8f); la retrocessione inizia dopo che l'evidenziazione è stata tolta del tutto
- Il volo della retrocessione aggiunge motion blur direzionale in base alla differenza di posizione e velocità (a riposo 0); nella variante B la selezione usa il colore d'accento al 20% di trasparenza + un cursore di inserimento che segue il bordo destro
- Le due varianti in sequenza non lampeggiano più di bianco: condividono un unico palco, il contenuto A esce con ease-in salendo in 12f → il titolo grande B si rivela sul posto;
  prima della retrocessione di B l'etichetta di A sale di una riga, si riduce a 0.7, diventa grigia come «sezione precedente», e l'etichetta di B atterra nello stesso slot (il modo per non sovrapporre quando si usano più sezioni)
  (la demo esporta `TITLE_DEMOTE_TO_LABEL_DURATION` = 246f, look = paper)

## Parametri
| Parametro | Valore tipico | Come si sente a regolarlo |
|------|--------|----------|
| interpolazione di retrocessione | 26f in-out asimmetrico, scale→0.22 (si assesta a ≈48px) | <14f si legge come un titolo cacciato via; punto finale >0.45 l'etichetta è troppo grande e schiaccia i contenuti; etichetta <40px illeggibile |
| battito di fermo | ≥18f fermo dopo la rivelazione | tolto questo battito, il titolo scappa prima che lo spettatore abbia finito di leggerlo, e la retrocessione è fatta per niente |
| sfalsamento dei contenuti | prima fitto e poi rado, blocchi 18–22f, larghezza 0.3→1 | tutti che crescono insieme si legge come un refresh della pagina e non come «crescita» |
| punto di partenza della crescita | +12f dopo l'inizio della retrocessione | aspettare che il titolo sia completamente in posizione per far crescere lascia 8f di vuoto freddo |
| evidenziazione della selezione | ingresso 10f / hold 10f / rimozione 8f, colore d'accento al 20% di trasparenza | un hold dell'evidenziazione <5f si legge come un bug di lampeggio; se si retrocede senza togliere bene il blocco di colore, esso vola insieme ed è molto sporco |
| passaggio tra due sezioni | il vecchio contenuto esce con exit 12f salendo; la vecchia etichetta sale di una riga in 16f e diventa grigia | se la vecchia etichetta non cede il posto, e la nuova atterra sopra di essa = cimitero di etichette |

## Insidie note
- la demo è tarata su materiale in scala di grigi/segnaposto — i parametri sono un punto di partenza, non la versione
  definitiva; il primo uso reale va ricontrollato con il materiale vero
- divisione dei compiti con la tecnica di scena bloccata «titolo inchiodato nello spazio 3D che si deforma con la prospettiva della camera» (già ritirata)
  (tipo spaziale), questa scheda è una retrocessione continua di gerarchia nell'impaginazione 2D (tipo di impaginazione) — per «il titolo abita nello
  spazio del prodotto» usare quella scheda, per «il titolo diventa il nome della rubrica» usare questa, nello stesso video se ne sceglie una
- sul percorso della retrocessione nessun altro elemento deve muoversi — il volo del titolo è l'unico punto focale a tutto schermo, la crescita dello scheletro
  sotto il suo punto di atterraggio non ruba la scena (punti di partenza sfalsati), ma un popup/cursore che entra nello stesso fotogramma la ruba di sicuro
- con più sezioni in sequenza (una retrocessione per sezione) l'etichetta in alto a sinistra deve **andare a capo e non sovrapporsi**: la nuova etichetta atterra
  mentre la vecchia sale cedendo il posto, altrimenti dalla seconda sezione in poi l'angolo in alto a sinistra diventa un cimitero di etichette
- l'evidenziazione della selezione della variante B è un'allusione di prodotto del tipo «il testo può essere selezionato», per prodotti che non sono editor/documenti
  usarla è un'inutile semantica a vuoto, non aggiungerla solo perché è bella
- il testo del titolo ≤3 parole — dopo la retrocessione a 0.3x deve ancora fare da etichetta leggibile, una frase lunga una volta rimpicciolita è una linea grigia

## Implementazione di riferimento
demos/typography/title-demote-to-label/
(TitleDemoteToLabel.tsx)
Video originale: perplexity-promo 16–18.5s; la variante B deriva da framer text-selection-title
