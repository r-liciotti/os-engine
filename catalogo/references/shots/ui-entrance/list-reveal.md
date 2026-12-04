---
name: list-reveal
in breve: Le 6 voci di un menu verticale entrano una dopo l'altra a intervalli di 10f, ciascuna con scale che «cerca il posto» e si assesta con un leggero overshoot di soft back, mentre l'intero contenitore della lista sale per tutto il tempo a velocità costante — l'ingresso voce per voce e la deriva d'insieme sono due livelli di movimento indipendenti
quando usarla: ingresso di navigazione/barra laterale/pannello impostazioni; qualsiasi tratto di UI in cui «l'interfaccia cresce da sola», adatto anche come base a bassa energia a introduzione della voce narrante
durata: circa 4s (120f@30fps)
energia: bassa (ritmo stabile, senza picchi; l'immagine è tenuta viva dalla deriva)
---

## Intento
La comparsa in dissolvenza voce per voce è il tipo di movimento che più facilmente viene rigido: ogni voce si muove e poi si ferma, e tra due voci l'immagine è del tutto immobile.
La soluzione di questa scheda è dare al contenitore uno strato di lenta deriva indipendente dall'ingresso voce per voce — localmente si «cerca il posto», nell'insieme si «respira».
Lo spettatore legge chiaramente ogni voce, e dall'inizio alla fine non c'è un solo fotogramma inchiodato.

## Cuore del movimento
- I due livelli di movimento sono completamente disaccoppiati: il contenitore `translateY(DRIFT/2 − DRIFT·f/(N−1))` dipende solo dal fotogramma globale ed è una deriva a velocità costante per tutto il video
  (demo: in coordinate 1920 in tutto 96px, da +48 a −48, ≈0.8px/f); ogni voce dipende solo dalla propria finestra locale, e nessuna interviene nel calcolo dell'altra
- Ingresso voce per voce: partenza `2 + i·10f`, finestra 24f; lo stagger di 10f è un gradino più lento dello stagger consueto delle UI — è l'intervallo del «fa in tempo a essere letto»,
  non quello dello «stendersi in fretta»; la finestra è 2.4 volte lo stagger → 2–3 voci vicine si muovono insieme, la coda è continua
- Il movimento di «ricerca del posto» è guidato dallo scale: `scale(0.82 → 1)` insieme a `translateY(44 → 0)` + sfocatura di messa a fuoco da 8px → 0,
  lo spettatore percepisce «dal vago al nitido, dal piccolo che cresce fino al posto» e non «che sale volando dal basso»
- Overshoot morbido `bezier(0.3, 1.18, 0.5, 1)` (~1.5%) — la quantità è minima, serve a trasformare il fotogramma dell'assestamento da «fermata» ad «aggancio»
- Follow-through: l'icona si assesta 2f dopo, la scorciatoia / il badge a destra 4f dopo; opacità `min(1, lin·2.2)`, con il 45% della corsa è già tutta piena
- La voce corrente (Home) è l'unico evidenziato di tutto il video: barra piena in bianco porcellana + una passata di luce dopo l'assestamento (Q4); le altre voci hanno superficie in grafite scura + filo sottile

## Parametri (la demo usa coordinate native 1920×1080)
| Parametro | Valore tipico | Come si sente |
|------|--------|----------|
| Numero di voci | 6 (Home…Sign out) | L'ultima voce parte a 52f e si assesta a 76f, in coda restano ~44f per la chiusura dello spettatore; con >8 voci bisogna comprimere lo stagger, altrimenti l'ultima voce mangia la chiusura |
| stagger | 10f/voce | 10f è il «lettura voce per voce possibile»; a 4f diventa una stesura unica (un'altra tecnica), sopra 16f il ritmo si disperde |
| Finestra della singola voce | 24f | La finestra è 2.4 volte lo stagger → le voci vicine si sovrappongono; se i due sono uguali diventa un raccordo duro voce per voce |
| scale iniziale | 0.82 | La scala «già riconoscibile come voce»; <0.5 si legge come un'uscita dal nulla e si confonde con le tecniche di tipo pop |
| Spostamento / sfocatura iniziali | 44px / 8px | Lo spostamento deve essere minore dell'interlinea (92px di altezza riga + 14px di spaziatura), altrimenti le voci si compenetrano |
| Overshoot | soft back ~1.5% | Deve essere così piccolo da essere quasi illeggibile; con spring o con più overshoot, 6 voci che tremano di seguito sembrano dozzinali |
| Deriva del contenitore | 96px a velocità costante per tutto il tempo (≈0.8px/f) | La quantità totale è 2 volte lo spostamento di una singola voce e la velocità è più lenta di un ordine di grandezza — si legge come «l'immagine respira»; quando la velocità si avvicina a quella dell'ingresso della singola voce i due livelli di movimento si confondono in uno |
| Pendenza dell'opacità | `min(1, lin·2.2)` | Portandola a 1 si vedono voci semitrasparenti sovrapposte allo sfondo, particolarmente sporche su fondo scuro |

## Insidie note
- La deriva del contenitore è a velocità costante e per tutta la durata, e l'ultimo fotogramma si ferma a −48px e non a 0 — questo movimento **non torna al punto di partenza nell'ultimo fotogramma**.
  Per riprodurlo in loop o per allineare la posizione con l'inquadratura successiva, bisogna sostituire la deriva con una curva di chiusura, o aggiungere nel tratto finale un lento rientro inverso
- Se cambia il numero di voci bisogna ricalcolare lo stagger: la partenza dell'ultima voce è `2 + (n−1)·10f`, più la finestra di 24f, e alla chiusura vanno lasciati ≥30f
- Le righe sono larghe 700px, le etichette `nowrap` — etichette in cinese o in inglese più lunghe urtano le scorciatoie a destra, cambiando i testi bisogna allargare di pari passo;
  l'altezza totale della lista è ~644px, prima di aggiungere voci calcolare se dopo la deriva la prima e l'ultima restano nella zona di sicurezza (nella demo l'intervallo di deriva è y 188–928)
- La direzione della deriva (verso l'alto) è la stessa dello spostamento delle singole voci (44px→0, anch'esso verso l'alto). È voluto (la sovrapposizione concorde è più fluida),
  ma le velocità dei due devono mantenere un ordine di grandezza di differenza, altrimenti si legge «salgono tutte insieme» e non due livelli
- Il titolo a destra entra solo quando la lista è a metà (46f): in apertura si dà alla lista un solo protagonista (Q5), altrimenti lo spettatore cerca avanti e indietro tra due punti
- Le icone sono icone lineari monocromatiche, solo la voce corrente ha l'evidenziazione piena e il badge non letto usa il colore di accento; su interfacce chiare contorni e ombre vanno ritarati

## Implementazione di riferimento
demos/ui-entrance/list-reveal/
(ListReveal.tsx: fondo scuro graphite, poster di barra laterale con lista a sinistra + titolo da 120px a destra)
