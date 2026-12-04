---
name: page-waterfall-wall
in breve: Muro a cascata di pagine — screenshot di pagine reali tagliati in 3–4 colonne che scorrono all'infinito a velocità diverse e in direzioni opposte su una parete 3D inclinata all'indietro; parallasse + lenta spinta della camera danno la panoramica di «tanto contenuto che non finisce di scorrere»
quando usarla: sezioni sul volume di «molte pagine / molte funzioni / molti modelli»; stesura a metà di un montage o inquadratura sull'ampiezza del prodotto dopo l'intro
durata: 4–6s (corpo in loop infinito, la durata si taglia secondo le esigenze della sezione)
energia: media (tipo esposizione scorrevole)
---

## Intento
Panoramica scorrevole: far «vedere molte pagine che scorrono» a chi guarda in pochi secondi, con una lettura di volume e non di dettaglio.
Divisione dei compiti con outro-group-photo-launch: quella è una panoramica **a convergenza** (gli elementi volano attorno al
wordmark e si fermano in una foto di gruppo, significato «appartengono allo stesso prodotto»), questa scheda è una panoramica **scorrevole** (il contenuto
scorre di continuo senza fermarsi, significato «ce ne sono ancora molti che non ti ho mostrato»).
Divisione dei compiti con wall-reveal-moves: quella è l'**azione d'ingresso** dell'intero muro, questa scheda è lo **stato continuo** del muro,
si può far entrare il muro con quella scheda e poi passare il testimone a questa perché continui a scorrere.

## Cuore del movimento
- Componente lib `assets/lib/VerticalTicker.tsx`: il livello padre con perspective(1000px)
  rotateX(20°) scale(1.2) si inclina all'indietro formando il muro; ogni colonna ha [...items,...items] raddoppiati +
  progress con modulo translateY 0→-50% per un loop senza giunture; maschere sfumate in alto e in basso rifiniscono i bordi
- Velocità diverse e direzioni opposte sono il punto critico della parallasse: le durate del loop delle 3 colonne sono sfalsate (per esempio 12/9/14s), la colonna centrale in senso contrario —
  stessa velocità e stesso verso si leggono come un'unica grande immagine che scorre, solo velocità diverse e direzioni opposte fanno leggere «colonne indipendenti»
- La lenta spinta della camera è parassita sullo strato esterno (scale 1→1.06 lineare su tutta l'inquadratura), il muro cicla da sé,
  la camera va in una sola direzione, le due sorgenti di movimento hanno direzioni diverse e non si contrastano
- Materiale: ritagli di screenshot di pagine reali (dopo l'anonimizzazione Q1); tagli a livello di scheda sono meglio di lunghe immagini di pagina intera —
  con ritagli di pagina intera, durante lo scorrimento lo spettatore non fa in tempo a leggere, i blocchi scheda hanno un contorno completo e sono riconoscibili

## Parametri
| Parametro | Valore tipico | Come si sente |
|------|--------|----------|
| Numero di colonne | 3 (1080p) / 4 (ultra-wide) | Con 2 colonne non si legge un «muro», con 5 ogni colonna è troppo stretta e la texture si sfoca |
| Durata del loop | differenza tra colonne vicine ≥25% (12/9/14s) | Con una differenza di velocità troppo piccola la parallasse non si legge; con la colonna più veloce <7s comincia a leggersi come «schermo che si aggiorna a raffica» |
| Direzione | colonna centrale in senso contrario (-1,1,-1 o alternate) | Tutte nello stesso verso = un'unica grande immagine; le colonne in senso contrario sono la prova più forte di «colonne indipendenti» |
| Inclinazione/prospettiva | rotateX 20° / perspective 1000px | >25° il testo delle righe in alto viene schiacciato e sfocato dalla prospettiva (Q2); <12° non si legge l'inclinazione all'indietro della parete |
| scale | 1.2 di base + spinta lenta fino a ~1.26 | 1.2 è il valore di base che compensa la contrazione prospettica, sotto di esso gli angoli lasciano vedere il fondo; la demo mette ingrandimento e spinta lenta nel CSS zoom dello strato esterno (scala a livello di layout), così il testo dei ritagli non viene ingrandito e ammorbidito (Q2) |
| Altezza della maschera | 200px | Troppo bassa, le righe entrano ed escono bruscamente; troppo alta, nell'area visibile non restano 2 righe |
| Periodo del ciclo | lo spostamento di -50% deve essere esattamente uguale al periodo di una singola copia (altezza del contenuto + n·gap) | La lib lo garantisce con marginBottom; con un'implementazione propria che usa flex gap si avrebbe un salto di fotogramma pari a gap/2 |

## Insidie note
- **I parametri sono ispirati a un'implementazione esterna (remotion-3d-ticker), non sono una versione definitiva di produzione;
  al primo uso reale vanno riverificati con il materiale vero**
- L'altezza totale degli items di ogni colonna deve essere ≥ all'altezza utile del viewport (altrimenti nello stesso schermo si vede due volte lo stesso ritaglio, con il difetto);
  tra colonne non riutilizzare la stessa immagine, la stessa immagine che compare contemporaneamente in due colonne si legge come materiale povero
- Questa scheda è un'inquadratura di atmosfera/stesura e non un'inquadratura informativa: sui ritagli il testo deve solo «sembrare una pagina vera»
  senza essere letto fino in fondo; se si vuole far leggere un certo blocco, passare il testimone a spotlight-hero-card, trattamento a protagonista unico
- Deduplicazione P4: la convivenza con la foto di gruppo dell'outro nello stesso video non è un problema (una scorrevole e una a convergenza), ma nell'intero video
  il muro a cascata compare una volta sola, una seconda comparsa si legge come riempitivo per fare durata

## Implementazione di riferimento
assets/lib/VerticalTicker.tsx (componente centrale);
per la demo vedi demos/ui-entrance/page-waterfall-wall/ (PageWaterfallWall.tsx / VerticalTicker.tsx).
