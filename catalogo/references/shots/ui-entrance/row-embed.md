---
name: row-embed
in breve: Le righe di contenuto scendono dall'alto come schede, si raddrizzano con rotateX e, nell'istante dell'incastro, sul bordo inferiore si accende una fessura nel colore d'accento
quando usarla: inquadrature di pagine di dettaglio/liste in cui «i dati strutturati crescono nella pagina»; ingresso in blocco di contenuti a livello di riga
durata: circa 2s (12–68f)
energia: media
---

## Intento
Le righe di una pagina di dettaglio non «vengono mostrate» ma «crescono dentro»: ogni riga scende dall'alto e si incastra perfettamente nel layout della pagina, e la fessura nel colore d'accento nell'istante dell'incastro è l'onomatopea visiva dello «scatto» di aggancio.

## Cuore del movimento
- Le righe entrano una per una dall'alto con un ritmo sempre più veloce (nel tratto finale si schiantano nello slot con velocità + motion blur verticale), rotateX si raddrizza dall'inclinazione, lo scale ha un lieve overshoot e poi un rimbalzo press
- La posizione della riga è prima coperta da una toppa del vero colore di fondo della pagina + un riquadro di slot tratteggiato leggerissimo come segnaposto, dopo l'atterraggio la toppa scompare e lascia trasparire la texture; l'ombra di contatto dello slot si stringe e si fa solida man mano che la riga si avvicina
- Nell'istante dell'incastro, sul bordo inferiore della riga una fessura da 2px nel colore d'accento si espande dal centro verso i lati e poi sfuma
- La camera contemporaneamente scende lentamente in panoramica e si avvicina leggermente, la pioggia di righe e il movimento di camera procedono in parallelo; l'inquadratura è sempre interamente riempita dalla pagina

## Parametri
| Parametro | Valore tipico | Come si sente |
|------|--------|----------|
| Ritmo | cue = 12/22/31/39/46 (intervallo in calo da 10 a 7), volo 12f, l'ultima riga atterra a 58f, la fessura nel colore d'accento si chiude a 66f ≤ budget dell'inquadratura di 68f | Prima calcolare «quando atterra l'ultima riga» e poi fissare l'intervallo dei cue — ritmo×numero di righe deve tornare con il budget (stessa aritmetica di base della scheda document-typewriter-reveal) |
| Posa di volo | `perspective(900px) translateY(−120·air) rotateX(16°·air)`, easing del progresso bezier(.5,0,.8,.75) (nel tratto finale c'è ancora velocità), scale 1.06→0.995 poi con press-bounce di 4f torna a 1 | Il raddrizzarsi di rotateX è la lettura chiave dell'«incastro»; una caduta puramente verticale si legge come un adesivo |
| Corpo in volo | backgroundImage presa dallo screenshot dell'intera pagina, backgroundPosition con offset negativo che ritaglia quella riga | Il ritaglio di texture non ridisegna il contenuto (Q1) — le righe ridisegnate hanno una differenza di rendering dei caratteri rispetto alla pagina visibile a occhio nudo |
| Toppa dello slot vuoto | la posizione della riga è prima coperta dalla toppa del vero colore di fondo della pagina #f9f6f1 (campionato pixel per pixel, se troppo bianco si legge come una lastra bianca intera) + riquadro di slot tratteggiato al 20%, dopo l'atterraggio scompare in 2f | Senza toppa la riga cotta nella texture traspare per prima e il volo diventa un «doppione» |
| Lampo di incastro | fessura da 2px nel colore d'accento sul bordo inferiore (estremità sfumate) che si espande dal centro verso i lati in 5f (Easing.out cubic), dissolvenza di 8f, con bagliore da 7px | La fessura solo sul bordo inferiore e solo un lampo; se lampeggiano tutti e quattro i lati si legge come un riquadro di selezione |
| Camera | cy 500→740, zoom 1.12→1.25, 68f di panoramica discendente con easing + leggero avvicinamento | Il movimento di camera in parallelo alla pioggia di righe crea la sensazione di «cresce mentre si guarda»; se la camera aspetta che le righe siano atterrate prima di muoversi, l'inquadratura si trascina; a entrambi gli estremi la pagina deve riempire l'inquadratura, se si vede oltre la cima/il fondo della pagina c'è una zona vuota morta |

## Suono
L'ingresso del tratto si aggancia a transition-soft (nel video modello agganciato a f475); l'atterraggio delle righe non ha un suono per ciascuna — con molte righe a intervalli regolari un pop per riga diventa una mitragliatrice, basta la fessura nel colore d'accento a fare da «onomatopea visiva» (autocontrollo negativo S2).

## Insidie note
- Il punto d'arrivo del volo deve essere il vero slot del layout della pagina, e l'atterraggio è subito incastro (Q9) — serve «volare dall'aria, incastrarsi nella dashboard»; restare sospesi sopra senza atterrare sembra finto
- Gli effetti di luce come la fessura nel colore d'accento devono essere ritagliati dentro il confine degli angoli arrotondati dell'elemento che li ospita (caso di riferimento Q4), la luce che sborda dagli angoli arrotondati è la tipica fonte di sensazione dozzinale

## Implementazione di riferimento
demos/ui-entrance/row-embed/RowEmbed.tsx (originale template/src/aifl/live/SceneDetail.tsx)
