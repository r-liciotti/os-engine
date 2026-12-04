---
name: marker-underline-title
in breve: dopo che il grande titolo si è assestato, sotto la parola chiave una sottolineatura a pennarello viene tracciata rapidamente da sinistra a destra — tratto a larghezza variabile, bordi ruvidi, leggermente inclinata verso l'alto a seguire l'andamento del corsivo, aderente alla base delle lettere
quando usarla: enfatizzare una singola parola chiave nel titolo (new/free/AI…); tono di marchio con sensazione di scritto a mano/umana; enfasi in forma di annotazione sul testo del corpo
durata: il tratto parte 4~8f dopo l'assestamento del titolo, la sottolineatura dura 8–12f, in tutto 1–1.5s
energia: bassa (un solo tratto che dà il tocco finale, senza rubare la scena al titolo)
---

## Intento
In un titolo in caratteri da stampa compare all'improvviso un tratto di pennarello disegnato a mano: il contrasto di materiale
tira fuori una parola dall'impaginazione — come una persona che con una penna cerchia il punto importante su un poster. Tre punti vitali: **veloce**
(8–12f in un solo gesto, più lento si legge come una barra di caricamento), **vicina** (aderente alla base delle lettere, se è lontana
si legge come una linea di separazione e non come un'enfasi), **segue l'andamento** (la sottolineatura di una parola in corsivo deve essere
bassa a sinistra e alta a destra, leggermente inclinata verso l'alto — disegnare l'inclinazione al contrario è l'errore più facile da fare e si vede subito che è finto, per il caso di riferimento vedi le Insidie note).

## Cuore del movimento
- Tracciamento di un path SVG (strokeDashoffset o finestra di ritaglio), da sinistra a destra in 8–12f,
  ease-out con una leggera chiusura (partenza veloce e fine un po' più lenta = la forza della mano)
- Forma del pennino: il path ha larghezza variabile (più largo al centro), bordi ruvidi (leggera perturbazione di rumore/texture di pennello
  ruvido), inizio e fine un po' più sottili = attacco e stacco del tratto
- Posizione: aderente alla base delle lettere (scostamento bottom ≈ -0.1em), l'asse centrale leggermente inclinato verso l'alto a seguire l'andamento del corsivo
- Tempismo: il tratto parte +4~8f dopo il completo assestamento del titolo — la sottolineatura è «l'enfasi dopo aver letto il titolo»,
  se si muove insieme al titolo gli ruba la scena
- Resa visiva (demo): il tratto passa per un filtro deterministico a pennello asciutto — spostamento feTurbulence a bassa frequenza (1.8px) per i bordi ruvidi,
  soglia di rumore ad alta frequenza allungato nella direzione del tratto per le sottili zone scoperte; inchiostro di tono caldo quasi nero in multiply sulla superficie della carta
- La demo esporta `MARKER_UNDERLINE_TITLE_DURATION = 75`: le due righe del titolo si assestano sfalsate di 22f → f32–42 sottolineatura → fermo 33f

## Parametri
| Parametro | Valore tipico | Come si sente a regolarlo |
|------|--------|----------|
| durata della sottolineatura | 10f (ritmo misurato sul video originale; la versione da 14f è stata giudicata un po' lenta) | >14f si legge come una barra di avanzamento; <6f non si vede la direzione del tratto |
| distanza dalla base | ≈-0.1em (da -40 portato a -20@1080p per aderire all'andamento) | lontana si legge come una linea di separazione; se tocca le discendenti sotto la base diventa di nuovo disordinata |
| inclinazione | bassa a sinistra, alta a destra, leggermente verso l'alto (segue il corsivo) | **disegnata al contrario (alta a sinistra, bassa a destra) si vede subito che è finta** — caso di riferimento di rifacimento |
| larghezza del tratto | centro ~0.12em, inizio e fine ~0.6x | a larghezza uniforme si legge come una linea da macchina; una differenza >2x si legge come calligrafia |
| ruvidità | leggero rumore sui bordi | troppo ruvida si legge come un glitch; completamente liscia si legge come un border CSS |

## Insidie note
- la demo è tarata su materiale in scala di grigi/segnaposto — i parametri sono un punto di partenza, non la versione
  definitiva; il primo uso reale va ricontrollato con il materiale vero
- si sovrappone al territorio di draw-svg-trace (tenute volutamente come due schede): quella è il tracciamento
  SVG generico (icone/illustrazioni/qualsiasi disegno al tratto); questa scheda si occupa solo della resa a pennarello per l'**enfasi del testo**
  (larghezza variabile + ruvidità + segue l'andamento), per il tracciamento di grafiche usare quella
- caso di riferimento dell'inclinazione: la v1 alta a sinistra e bassa a destra è stata scoperta nella fase di confronto — l'inclinazione della sottolineatura deve seguire l'andamento del carattere,
  per un carattere dritto invece un leggero tremito orizzontale
- divario residuo: nel video originale (notion-ai) la grana delle zone scoperte della punta è più minuta e frammentata, nell'uso reale si può aggiungere
  una grana di pennello più fine

## Implementazione di riferimento
demos/typography/marker-underline-title/
(MarkerUnderlineTitle.tsx)
Video originale: notion-ai.mp4
