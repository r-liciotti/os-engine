---
name: sakuga-timing-shift
in breve: «uno ogni tre» diventa «uno ogni uno» — l'elemento si muove prima a scatti a flipbook, un passo ogni 3 fotogrammi; nell'istante culminante passa a uno scatto fluido fotogramma per fotogramma; il brusco cambio di quantizzazione del frame rate è esso stesso lo spettacolo
quando usarla: spostamento enfatico di un singolo elemento (ingresso di una scheda, indicatore che taglia il traguardo); passaggi che richiedono il contrasto «artigianalità → esplosione culminante»
durata: 150f (5s)
energia: medio-alta
tag: ui-entrance
---

## Intento
Nella libreria la manipolazione della linea temporale ha già il fermo immagine e sblocco di speed-ramp-freeze e il fotogramma tenuto locale di hit-counter. Questa scheda è un'altra cosa — **ciò che cambia non è la velocità ma il frame rate stesso**: nel tratto a scatti il fotogramma pilota è q=floor(f/3)*3, l'elemento si muove solo un passo ogni 3 fotogrammi (flipbook a 10fps); dal fotogramma di passaggio si pilota con f originale, fotogramma per fotogramma, in uno scatto fluido. L'ottusità dell'«uno ogni tre» e la scorrevolezza dell'«uno ogni uno» tagliano l'una sull'altra nella stessa schermata: la messa in scena dei tempi dell'animazione giapponese (shooting on 3s / on 1s). Il tratto a scatti non dà un'impressione di rozzezza ma di artigianalità, e il punto di passaggio segna il culmine.

## Cuore del movimento
- Tratto a scatti: q = Math.floor(f/3)*3 come fotogramma pilota, posizione lineare X 140→1180, 16 disegni chiave, ≈69px per passo; la posa si congela con q: sin(q) rotate ±5° + schiacciamento/allungamento alternati (0.97/1.035) + un piccolo salto alto e uno basso (−18/−2px), ogni passo ha una sua forma
- Passaggio al f48: due fotogrammi di «impatto» (l'immagine si inverte in fondo inchiostro + linee di concentrazione centrate sulla scheda) come marcatore del culmine; poi si pilota in modo continuo con f originale, scatto a elevata velocità iniziale con Easing.out(poly(4)) che torna al centro + overshoot di 40px + rimbalzo di 6f, all'atterraggio schiacciamento scaleX 0.92 / scaleY 1.07
- Lo stiramento da movimento nel tratto di scatto è pilotato dalla velocità come differenza di posizione (picco scaleX ≈1.3 / scaleY 0.9), dietro di lui 9 linee di velocità coniche orizzontali color inchiostro, lunghezza ∝ velocità, **montate in modo condizionale** — quando la velocità è bassa vengono rimosse
- Tre annotazioni sincronizzate del cambio di tempo: etichetta d'angolo `"ON 3s / 3コマ打ち"` → `"ON 1s / 1コマ打ち"` (scritte a schermo in giapponese: «un disegno ogni tre fotogrammi» → «un disegno per fotogramma») (pop 1.25×, la sottolineatura disegnata a mano viene ritracciata ogni 4 fotogrammi, effetto bollente, congelata dopo f=108); in basso la «tabella di ripresa» (exposure sheet): nell'uno-ogni-tre il numero del disegno è scritto solo ogni 3 caselle, nelle caselle intermedie c'è una linea verticale (= si riusa il disegno precedente), nell'uno-ogni-uno ogni casella ha un numero — lo spettatore vede direttamente quanti disegni al secondo
- Immagine: paper look su carta da animazione (fori di registro, riquadro di sicurezza/croce a matita azzurro tenue), il soggetto è la scheda prodotto di video-shotcraft con linea d'inchiostro da 5px + ombra cel a bordo netto (30fps · every frame, crafted); dopo f74 nel tratto di hold, spinta lentissima del 2%

## Parametri
| Parametro | Valore tipico | Come regolarlo |
|------|------|------|
| Battuta | tratto a scatti floor(f/3) (uno ogni tre) | /2 lo scatto è insufficiente, da /4 in su si legge come un lettore bloccato |
| Spostamento per passo | ≈69px (corsa totale 1040 ÷ 15 passi, ricavato a ritroso) | <30px si legge come un blocco con fotogrammi persi e non come scatto — il punto vitale |
| Posa tra i passi | sin(q) rotate ±5° + schiacciamento/allungamento alternati + un piccolo salto alto e uno basso | uno scatto con solo spostamento e nessun cambio di posa sembra un bug e non un flipbook |
| Fotogramma di passaggio | f48 (scatti:scatto fluido ≈ 3:2) | il passaggio deve compiersi in un solo fotogramma, qualsiasi interpolazione rovina la sensazione di «cambio di tempo» |
| Easing dello scatto | Easing.out(poly(4)) + overshoot di 40px + rimbalzo di 6f | la velocità iniziale deve essere violenta, per il massimo contrasto con il tratto a scatti |
| Chiusura | dopo l'atterraggio hold di 70f (resta solo una spinta lentissima del 2%), l'effetto bollente dell'etichetta si congela a f108 | l'ebollizione residua rovina la vera immobilità (stessa famiglia del caso di riferimento della rimozione della maschera feTurbulence) |

## Insidie note
- La demo è stata tarata con carta da animazione fatta a mano + scheda cel: i parametri sono un punto di partenza, non la versione definitiva; al primo uso reale vanno riverificati con materiale vero
- Il fotogramma di impatto è un impatto a livello di tutta immagine (conteggio R4): in un'inquadratura si dà solo questa volta al punto di passaggio, e solo per 2f
- Caso di riferimento del manipolatore unico del tempo nella stessa inquadratura: è incompatibile con i fotogrammi tenuti di speed-ramp-freeze / hit-counter, in un'inquadratura solo uno può muovere l'asse del tempo
- Nel tratto a scatti ogni passo deve spostare ≥30px perché si legga lo «scatto» — gli scatti a micropassi si leggono come fotogrammi persi dal rendering, ed è il punto vitale di questa scheda; se il passo non basta, si accorcia la durata totale per avere passi più grandi
- Il punto di passaggio deve avere un'annotazione (etichetta d'angolo "ON 3s"→"ON 1s", caselle della tabella di ripresa oppure un colpo sonoro, sound-design §4.5) — senza annotazione lo spettatore percepisce solo «è diventato più veloce» e non legge il «cambio di tempo»

## Implementazione di riferimento
demos/rhythm/sakuga-timing-shift/
(SakugaTimingShift.tsx)
