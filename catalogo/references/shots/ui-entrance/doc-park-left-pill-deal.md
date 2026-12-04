---
name: doc-park-left-pill-deal
in breve: Il documento non sfuma ma scivola a sinistra lasciando visibile solo circa il 35% della larghezza e rimpicciolendosi a 0.92; a destra, al ritmo della voce narrante, vengono distribuite lentamente tre pillole bianche con contorno (ingresso outBack), e dopo l'assestamento di ciascuna il sottotitolo sotto di essa si scurisce parola per parola e svanisce per intero prima dell'arrivo della successiva; il documento a sinistra scorre automaticamente in modo lentissimo per tutto il tempo, mantenendo l'impressione di «sta venendo letto»
quando usarla: sezioni guidate dalla voce narrante in cui «le conclusioni dell'analisi vengono date una per una»; inquadratura esplicativa chiave per prodotti di comprensione di documenti, motivazioni di raccomandazione, commenti di revisione
durata: circa 5.8s (174f@30fps)
energia: bassa (ritmo di distribuzione lento, nessun picco in tutto il video; la vivacità è mantenuta dallo scorrimento automatico)
---

## Intento
Le conclusioni vanno date una per una, perché lo spettatore le ricordi. Ma se il documento di origine sfuma, le conclusioni diventano castelli in aria: lo spettatore
non sa da dove vengano queste frasi. La soluzione di questa scheda è **lasciare la fonte nell'inquadratura**: il documento sta parcheggiato a sinistra con solo un lembo visibile, e continua a
scorrere lentamente (segno che «viene letto»), mentre ogni conclusione a destra nasce da questo documento. Il ritmo di distribuzione è volutamente lento,
per lasciare alla voce narrante il tempo di finire una frase.

## Cuore del movimento
- Il parcheggio (park) non è una dissolvenza: `seg(t, 0.06, 0.24, E.inOutCubic)` pilota
  `translateX(0→-55%) scale(1→0.92)`, e `transform-origin: 0% 50%` ancora lo scale al bordo sinistro,
  così il documento rimpicciolendo non esce dall'inquadratura a sinistra — alla fine resta visibile circa il 35% della larghezza
- Scorrimento automatico permanente: `translateY(-t * 120)` continuo a velocità costante (≈0.7px/f), il contenuto è più lungo del contenitore di almeno 140px.
  La vecchia scrittura `-(t*3 % 1) * 40` usava il modulo: con un contenuto non periodico, ogni 1/3 della durata la pagina saltava indietro di 40px, ben visibile a occhio nudo, ed è stata abbandonata
- Distribuzione lenta: le partenze delle tre pillole sono scritte a mano in `T0 = [0.26, 0.48, 0.70]`, con intervallo 0.22 (circa 38f / 1.27s),
  cioè la durata di una breve frase della voce narrante, non lo stagger abituale di una UI
- Ogni pillola ha due curve in parallelo: `o = seg(t, f, f+0.035, E.outQuad)` governa l'opacità (veloce, circa 6f),
  `b = seg(t, f, f+0.062, E.outBack)` governa `translateY(14→0) scale(0.94→1)` (lenta, circa 11f
  e con overshoot) — prima si vede, poi si assesta, dando un senso di «presa al volo» migliore di una curva unica
- Orchestrazione del sottotitolo in quattro tratti: partenza `cs = f+0.05` (circa 3 fotogrammi dopo l'assestamento della pillola), `show` compare in fretta con una finestra di 0.02,
  `inn`, lo scurimento parola per parola, è distribuito su `(ce-cs)*0.7`, `ce` è la partenza della scheda successiva meno 0.03 (per l'ultima ce=0.98),
  `out` sfuma in `ce-0.05→ce` — ogni sottotitolo è già sparito prima dell'ingresso della pillola successiva, e nell'immagine c'è sempre una sola frase
- Lo stato finale delle pillole è una lista statica (`top = 54 + k*48`); dopo che tutte e tre sono a posto restano in scena, e si leggono come
  «l'elenco delle conclusioni ha preso forma»
- Collegamento con la fonte: dopo l'assestamento di ogni pillola, la frase di riferimento nel documento viene evidenziata da sinistra a destra con l'evidenziatore (f+0.06→0.13),
  una sottile linea nel colore d'accento collega la fine della riga di quella frase al bordo sinistro della pillola (f+0.04→0.11 draw-on), e svanisce all'uscita del sottotitolo di quella frase

## Parametri
| Parametro | Valore tipico | Come si sente |
|------|--------|----------|
| Partenze della distribuzione | `T0 = [0.26, 0.48, 0.70]`, intervallo 0.22 (≈38f) | L'intervallo è la lunghezza della frase della voce narrante; se lo si comprime sotto 0.12 lo «scurimento parola per parola» del sottotitolo non fa in tempo a completarsi, e si legge come un sottotitolo che lampeggia e sparisce |
| Finestra di parcheggio | 0.06→0.24 (inOutCubic) | Deve concludersi prima della prima pillola (0.26); se si sovrappone si ottiene il pasticcio «il documento sta ancora scorrendo e le pillole sono già in distribuzione» |
| Ampiezza del parcheggio | `translateX -55%` + `scale 0.92`, visibile circa 35% | Se se ne mostra troppo poco (<25%) il documento diventa decorazione e perde il significato di «fonte»; se se ne mostra troppo a destra non c'è posto per pillole larghe 172px |
| Finestra di opacità della pillola | 0.035 (≈6f, outQuad) | È volutamente più corta della finestra di spostamento — prima la sostanza, poi la stabilità; con due finestre uguali si legge come una normale dissolvenza |
| Finestra di spostamento della pillola | 0.062 (≈11f, outBack), y 14→0, scale 0.94→1 | L'overshoot di outBack è la sensazione di «carta che cade sul tavolo»; con outCubic diventa un banale salire a galla |
| Ritardo del sottotitolo | `cs = f + 0.05` (≈9f) | Il sottotitolo parte solo dopo l'assestamento della pillola (0.062); se anticipato, il sottotitolo compare prima della conclusione |
| Corsa dello scurimento del sottotitolo | `(ce-cs)*0.7` | Occupa il 70% della durata visibile della frase, il restante 30% è tempo di lettura statica a pieno colore; portandolo a 1.0 il sottotitolo viene fatto sfumare appena finito di leggere |
| Scorrimento automatico | `-t × 120px` continuo a velocità costante | Su 5.8s sono circa 0.7px/f, una velocità da suggerimento di «sta leggendo»; oltre 3px/f ruba l'attenzione e diventa una dimostrazione di scorrimento |

## Insidie note
- Lo scorrimento automatico è uno spostamento continuo e non un ciclo a modulo (il modulo non salta indietro solo se il contenuto è esso stesso strettamente periodico); cambiando la durata o
  la corsa bisogna garantire che il contenuto del documento sia più lungo del contenitore di almeno l'intera corsa, altrimenti nell'ultimo tratto si scorre in uno spazio vuoto
- `ce = 0.98` del sottotitolo dell'ultima pillola significa che sfuma in 0.93→0.98 e nell'ultimo fotogramma restano solo le tre pillole senza sottotitolo. Se si vuole
  tenere l'ultima frase fino alla fine, portare `ce` dell'ultima a >1 e togliere l'out
- La posizione delle pillole è scritta a mano come `left:214px, top:54+k*48`, larghezza 172px, un gruppo di numeri accoppiato al documento dopo il parcheggio
  (visibile circa 87px) su una tela larga 480. Cambiando l'ampiezza del parcheggio del documento bisogna cambiare in parallelo PX, altrimenti i due si sovrappongono
- I testi delle tre pillole (nella demo sono tre schede di inquadratura raccomandate dal brief del video promozionale di video-shotcraft: Crash Zoom / Deck Deal / Logo Sting) e le tre frasi di sottotitolo sono solo indicativi, e la
  lunghezza dei sottotitoli influisce direttamente sulla velocità percepita dello «scurimento parola per parola» — dopo il passaggio ai testi reali bisogna ritarare la corsa di `inn` sulle nuove lunghezze delle frasi
- Il numero di pillole è scritto fisso a 3 (la lunghezza di `T0`). Con 4 il tempo non basta: la partenza dell'ultima supera 0.9 e il sottotitolo non
  riesce a concludersi; con 4 o più conviene accorciare le singole frasi invece di stiparle
- `ce` del sottotitolo dipende da `T0[k+1]`: cambiare la partenza di una qualsiasi scheda modifica a catena la durata visibile del sottotitolo della precedente — è
  un collegamento voluto (il sottotitolo riempie sempre fino a prima della scheda successiva), ma durante la taratura bisogna essere consapevoli che non sono parametri indipendenti

## Implementazione di riferimento
demos/ui-entrance/doc-park-left-pill-deal/
(DocParkLeftPillDeal.tsx)
