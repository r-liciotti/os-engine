---
name: scroll-brake-moves
in breve: Frenata brusca di una lunga lista, due varianti — changelog-scroll-brake versione base (scorrimento velocissimo con decelerazione esponenziale, arresto preciso e sollevamento dell'elemento bersaglio) e brake-reticle-lock versione combinata (nello stesso fotogramma della frenata il mirino si aggancia)
quando usarla: Sezioni di changelog / storico dei rilasci / liste lunghe: «abbiamo sempre rilasciato, ma oggi questa voce è la più grande»; usa B per dare più impatto al punto di arresto
durata: A 4–5s / B 5s
energia: alta in apertura, media in chiusura (contrasto di velocità)
tag: rhythm
---

## Intento
La grammatica video del changelog di Linear: il registro degli aggiornamenti di un intero anno diventa una lunga lista che scorre velocissima (sfocata in una banda di colore), poi una decelerazione esponenziale la frena con precisione sulla voce del rilascio attuale; quella voce si solleva dal piano e si illumina, le altre si attenuano — la densità dice «abbiamo sempre rilasciato», l'arresto brusco dice «oggi questa è la più grande».
B è una variante combinata: **nello stesso fotogramma** della frenata quattro angoli a L entrano dal fuori campo e si agganciano alla voce dove la lista si è fermata — il «bang» della frenata e lo «scatto» dell'aggancio si sovrappongono nello stesso fotogramma e vanno in risonanza (il punto cruciale della combinazione: il fotogramma in cui parte l'angolo = il primo fotogramma in cui la lista è ferma; se sono sfalsati degenera in due mosse giustapposte).

## Scelta tra le 2 varianti
| Variante | Come si fa | Quando usarla |
|----|------|------|
| A changelog-scroll-brake | translateY che spazza ~2400px (cubic-bezier(.45,0,.06,1): ~5f per arrivare a piena velocità, poi una lunga coda di decelerazione esponenziale, in tutto 50f); blur direzionale verticale guidato dalla differenza di spostamento tra fotogrammi (×0.32 con tetto a 30px, si azzera da solo quando si ferma); la riga dove si ferma ha scale 1.03 con sollevamento + ombra + contorno di 2px nel colore d'accento, le altre scendono a opacity 0.38 | Versione base per le sezioni changelog |
| B brake-reticle-lock | scorrimento in tre tratti: accelerazione sin-in → decelerazione brusca cubic-out con superamento di +30px → rimbalzo e assestamento; blur direzionale verticale = v×0.15 con tetto a 32px; gli angoli entrano da ±620/±320 fuori campo con Easing.back(2.4) e si agganciano, l'evidenziazione si completa entro 6f, l'etichetta compare con back(2.6) | Sezioni di highlight in cui il punto d'arresto richiede più impatto |

## Parametri
| Parametro | Valore tipico | Come si sente la regolazione |
|------|------|----------|
| Curva di decelerazione | A partenza rapida + lunga coda di decelerazione (bezier .45,0,.06,1); B aggiunge «superamento di 30px e rimbalzo» | Uno scorrimento a velocità costante si legge come un'insegna a scorrimento; il superamento e rimbalzo di B è la fonte del «bang» |
| Guida del blur | differenza di spostamento tra fotogrammi `|p(f)-p(f-1)|`×coefficiente | I keyframe di blur messi a mano non coincidono mai con la velocità; il metodo della differenza è deterministico per fotogramma (il pattern è diventato helper in assets/lib/helpers/motion.ts velocityAt) |
| Ritmo delle altezze di riga | tre livelli 72/94/116 alternati | Con righe tutte alte uguali la banda di colore ad alta velocità non ha ritmo |
| Posizione di arresto | la riga bersaglio si ferma esattamente al centro verticale dell'immagine | Un arresto fuori centro si legge come un incidente |
| B fotogramma di risonanza | fotogramma in cui parte l'angolo al montaggio = primo fotogramma in cui la lista si ferma (rigorosamente lo stesso) | È il punto cruciale della combinazione: con 2f o più di scarto si disfa |

## Insidie note
- La demo è stata tarata e approvata su materiale in scala di grigi/segnaposto: i parametri sono un punto di partenza per la taratura, non una versione definitiva per l'uso reale; al primo uso reale vanno riverificati con materiale vero
- Divisione dei compiti con timeline-travel: questa scheda frena una lista verticale fermandosi sull'«ultimo», quell'altra è un viaggio orizzontale sulla linea del tempo per guardare la «storia» — se si usano entrambe nello stesso video, una dopo l'altra e ciascuna al massimo 1 volta
- Nel tratto ad alta velocità il contenuto delle voci non deve essere testo vero leggibile: tanto si sfoca in una banda di colore, bastano blocchi grigi segnaposto; la voce dove ci si ferma deve avere contenuto vero di qualità da pubblicazione (Q10)
- Dopo l'arresto le altre righe scendono a 0.38: è un'azione di composizione, non portarle a 0 (il contesto sparirebbe)
- Suono: nel tratto veloce un riser a bassa frequenza come preparazione, alla frenata un impact; per B nel fotogramma d'aggancio si aggiunge uno «scatto» (stesso fotogramma dell'impact ma voce diversa)

## Implementazione di riferimento
demos/data/scroll-brake-moves/
(BrakeReticleLock.tsx / ChangelogScrollBrake.tsx)
