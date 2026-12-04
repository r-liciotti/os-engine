---
name: panel-grid-moves
in breve: ritmo a vignette — comic-panel-split: le vignette oblique da fumetto spaccano la scena in tre punti di ripresa dello stesso soggetto; dopo tre fermi immagine a colpi secchi, il bordo obliquo dell'ultima vignetta invade lo schermo e diventa un poster
quando usarla: usare la «vignetta» come metronomo: più punti di ripresa dello stesso soggetto in fermo immagine affiancati, aperti uno a uno a tempo; aggancio ai punti di battito
durata: 156f ≈5.2s (ripresa laterale a tutto schermo 20f + tre tagli di divisione con fermo immagine + invasione dello schermo + hold del poster)
energia: medio-alta
tag: ui-entrance
---

## Intento
La differenza con wall-reveal-moves è l'ancora di posizionamento di questa scheda: quella riguarda «come entra in scena l'intera parete» (rivelazione in un colpo solo), questa riguarda «come la vignetta fa da metronomo» — la divisione avviene sul battito, il cambio di vignetta è il colpo di tamburo. A è la composizione: la scena viene aperta a colpi secchi da tre fenditure oblique, lo stesso prodotto compare in fermo immagine con tre punti di ripresa insieme, dopo una pausa di un battito il bordo obliquo dell'ultima vignetta spazza e si mangia tutto lo schermo — il linguaggio dello split screen di Scott Pilgrim. Adatta al singolo prodotto da più angolazioni (demo: un obiettivo a focale fissa con inciso video-shotcraft, tre didascalie numerate «Shot 01 / 02 / 03», che dopo l'invasione dello schermo si assestano nel poster «Craft the shot.»).

## Scelta tra le varianti
| Variante | Come si fa | Quando usarla |
|----|------|------|
| A comic-panel-split | ripresa laterale a 3/4 a tutto schermo 20f → tre fenditure oblique a 12° una ogni 4f, aperte dall'alto verso il basso; la vignetta corrispondente rimbalza dentro con taglio netto (5f scale 1.07→1 + flash bianco); tre vignette = lo stesso soggetto in figura intera / dettaglio / macro; fermo immagine di 29f tenuto vivo dall'azione propria del soggetto; sull'ultima vignetta 2f di ritorno inverso + 14f di sweep che si mangia tutto lo schermo e forma il poster | più angolazioni dello stesso soggetto affiancate; passaggi dal gusto fumettistico |

## Parametri
| Parametro | Valore tipico | Come regolarlo |
|------|------|------|
| Fenditura obliqua di A | doppia linea SVG: bordo d'inchiostro + anima di carta color crema (larghezza totale 18px), angolo obliquo di 12°, ogni taglio disegnato dall'alto in basso in 3f | l'anima di carta della fenditura è il punto vitale del gusto fumetto; una fenditura dritta si legge come uno strumento di split screen |
| Mantenere vivo (A) | durante il fermo immagine il soggetto si muove da sé: l'anello di messa a fuoco ruota di 26°, le lamelle del diaframma si chiudono, la vignetta in figura intera spinge lentissima | se le tre vignette sono tutte statiche si leggono come un collage di screenshot; «l'obiettivo che lavora» ha più contenuto di una lenta spinta |
| Didascalia (A) | fondo crema + contorno inchiostro da 4px + ombra dura da 7px, entra con un timbro storto di −2° e rimbalzo, vive dentro la vignetta e viene coperta insieme a lei | è la seconda ancora del linguaggio fumettistico; se galleggia sopra la vignetta si tradisce |
| Chiusura | dopo che l'ultima riga di testo è stata rivelata, ~50f di hold del poster (resta solo una spinta lentissima dell'1.5%) | R1; il fotogramma di rimozione della maschera e il valore finale dell'invasione dello schermo vanno allineati pixel per pixel per evitare salti |

## Insidie note
- La demo è stata tarata su contenuto fittizio (obiettivo vettoriale): i parametri sono un punto di partenza, non la versione definitiva; al primo uso reale vanno riverificati con materiale vero
- Le tre vignette devono essere **punti di ripresa diversi dello stesso soggetto** — se si mettono tre contenuti diversi si legge come un'impaginazione bento e non come vignette di fumetto, e il senso si disperde
- Aggancio ai punti di battito, forte dipendenza dal suono: un colpo secco per vignetta, tre in tutto (sound-design §4.5); una divisione che non cade sul battito è solo un'animazione di layout
- Il soggetto va disegnato in vettoriale SVG (o con materiale ad alta risoluzione): i tre punti di ripresa arrivano a un ingrandimento massimo di 2.45x, e uno screenshot bitmap ingrandito risulta sfocato (Q2)
- Nello stesso video al massimo 1 passaggio a vignette — il linguaggio delle vignette è troppo riconoscibile, con due passaggi si scontrano

## Implementazione di riferimento
demos/rhythm/panel-grid-moves/
(ComicPanelSplit.tsx)
