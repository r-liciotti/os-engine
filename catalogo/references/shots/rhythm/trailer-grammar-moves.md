---
name: trailer-grammar-moves
in breve: prima variante della grammatica del trailer — trailer-bumper, gancio di montaggio rapido in apertura: tre inquadrature da 9f in montaggio rapido + un battito di silenzio a schermo nero, poi si apre con il titolo
quando usarla: gancio di apertura di un trailer (cold open): prima del film si infilano le tre inquadrature più accattivanti, poi un battito di silenzio e l'apertura vera e propria
durata: A ~4.7s (140f)
energia: A alta
tag: opening, transition
---

## Intento
Le schede di ritmo della libreria si occupano ciascuna di un tratto: beat-cut gestisce la disposizione dei punti di taglio, rhythm-interrupt gestisce le interruzioni. Questa scheda gestisce i **momenti strutturali del trailer** — non come si muove una singola inquadratura, ma come si collegano le articolazioni dell'intero video: A è il gancio di apertura — 0.9 secondi prima del film in cui si infilano le tre inquadrature più accattivanti in montaggio rapido + un battito di silenzio a schermo nero e poi l'apertura, il «trailer» del trailer.

## Scelta tra le varianti
| Variante | Come si fa | Quando usarla |
|----|------|------|
| A trailer-bumper | tre inquadrature con tagli netti di uguale durata 9f (0/9/18), dentro ciascuna una micro spinta scale 1→1.04 per tenerla viva; 27–33f di silenzio a nero puro, dal 33f il titolo in dissolvenza in entrata per 16f + leggero sollevamento di 44px con out-cubic (nella demo il titolo è il wordmark di video-shotcraft + il tagline del marchio) | gancio prima dell'apertura del film; cold open |

## Parametri
| Parametro | Valore tipico | Come regolarlo |
|------|------|------|
| Montaggio rapido (A) | tre inquadrature di uguale durata 9f, zero transizioni; nella terza inquadratura, a fuoco, la scheda Top pages della colonna centrale ingrandita 2.2x in primissimo piano (zoom CSS, il testo non sfoca) | il senso del battito viene dall'uguale durata; le tre composizioni devono essere nettamente diverse |
| Micro spinta (A) | dentro ogni inquadratura scale 1→1.04 lineare | tre fermi immagine di fila si leggono come una presentazione — è il punto vitale |
| Nero (A) | 27–33f di nero puro #000 con un div vuoto, 6f | mettere qualunque cosa nel nero rovina il «battito di silenzio» |
| Chiusura | A fermo 77f (≥40f) | dopo che la spaziatura delle lettere si è raccolta (63f) l'intera immagine si congela, vera immobilità |

## Insidie note
- La demo è stata tarata su materiale in scala di grigi / segnaposto: i parametri sono un punto di partenza, non la versione definitiva; al primo uso reale vanno riverificati con materiale vero
- Il nero di A deve essere nero puro senza niente dentro (stessa famiglia del caso di riferimento drop-blackout) — il nero è una pausa per respirare, non un'altra scheda di testo
- I tre tagli di A: un colpo secco a ogni taglio, e nel nero il suono è del tutto assente (sound-design §4.5)

## Implementazione di riferimento
demos/rhythm/trailer-grammar-moves/
(TrailerBumper.tsx)
