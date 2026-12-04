---
name: card-stack
in breve: Un gruppo di schede modello (demo: 9 schede) entra dal basso dello schermo una alla volta con spring, sempre più veloci, e si accumula in un'unica pila; quando tutte sono a posto, l'intera pila si apre in un unico gesto a ventaglio — ogni scheda ruotata di 6.5° e spostata di 138px in base al suo indice — e alla fine la scheda centrale viene estratta
quando usarla: sezioni di prodotto che devono comunicare «abbiamo un insieme di cose»; inquadratura di apertura per muri di schede, librerie di modelli, elenchi di soluzioni; può servire anche come battuta di carica prima di un logo
durata: circa 5.0s (150f@30fps)
energia: medio-alta (l'ingresso è una serie di piccole esplosioni continue, la fase di apertura si chiude in un unico movimento fluido d'insieme)
---

## Intento
Una pila di schede si raccoglie prima in un solo oggetto, poi si apre in un gruppo di oggetti: l'ordine è decisivo, prima il «tutto» e poi i «singoli». Al primo sguardo lo spettatore ricorda una pila con peso (il senso della quantità), solo al secondo vede che ogni scheda è diversa (la varietà). L'apertura è lasciata per ultima e compiuta in un unico gesto per non entrare in conflitto con il ritmo dell'ingresso.

## Cuore del movimento
(versione demo: lancio della libreria di modelli in porcellana bianca — la libreria di ricette di inquadrature di video-shotcraft, 9 schede 320×440 di inquadrature / modelli, coordinate native 1920×1080)
- Due livelli di movimento separati e sovrapposti: l'ingresso (lo spring di ogni scheda) e il ventaglio (un'unica progressione di apertura condivisa da tutte);
  il transform finale è `translate3d(tx, y, tz) rotate(rot)`, composto dalle componenti calcolate separatamente dai due livelli
- Ingresso: fotogramma di partenza `2 + stagger(i, 9, 40, EASE.out)`; la mappatura EASE.out rende gli intervalli prima ampi e poi sempre più stretti (bum — bum — bum-bum bum, sempre più veloce);
  ogni scheda usa `springAt(f, start, {damping:13, stiffness:150})`, con `y` che sale da 820px a 0 (la partenza è fuori dall'inquadratura), si assesta in ≈20f;
  durante il volo ha un'inclinazione alternata di ±9° che converge man mano che si posa, e un motion blur in base alla velocità verticale (≤10px)
- Peso: a ogni atterraggio (circa 6f dopo la partenza, quando supera il punto finale) l'intera pila viene schiacciata di 5px (inviluppo sin di 9f); una volta impilate
  le schede hanno uno sfasamento deterministico di ±3.2° / ±11px, come una pila messa insieme senza cura; prima dell'apertura, tra 62 e 72f, la pila si stringe del 2% (anticipazione)
- Ventaglio: `springAt(f, 68, {damping:20, stiffness:95})` è l'unico orologio dell'apertura (con un leggero overshoot = l'inerzia di un polso che apre le carte);
  stato finale `k = i-4`, `rot = k*6.5°`, `tx = k*138px`; `transform-origin: 50% 130%` porta l'asse di rotazione sotto il bordo inferiore della scheda:
  il perno del ventaglio è nella mano, le schede ruotano attorno al polso
- L'ordine di sovrapposizione = l'indice (`zIndex = i`, sinistra sopra destra, come una mano di carte aperta), e non cambia mai: nella pila la scheda in cima è l'ultima,
  e all'apertura la scheda in cima non salta
- Camera: nella fase di pila uno zoom lentissimo 1→1.06 dà peso alla «pila»; nello stesso intervallo dell'apertura (64→106f) si allontana fino a 0.88 per far entrare tutto il ventaglio;
  l'ombra di contatto a terra si allarga da 220 a 760 insieme al ventaglio
- Finale: la scheda centrale (copertina blu cobalto piena: marchio Jingke in versione negativa + «Launch», nome della scheda Launch film) viene estratta di 72px lungo il proprio asse (overshoot) + contorno blu cobalto di 3px + un'unica passata di luce (Q4);
  il titolo «Start from a shot recipe.» (88px) sale parola per parola, il sottotitolo segue, hold di 28f

## Parametri
| Parametro | Valore tipico | Come si sente |
|------|--------|----------|
| Numero di schede | N=9 (dispari, la scheda centrale occupa da sola il centro) | 9 schede × 6.5° = 52° di apertura totale è il limite confortevole; oltre 11 schede l'angolo per scheda scende a 4–5°, altrimenti le schede estreme escono dall'inquadratura |
| Stagger d'ingresso | intervallo di 40f, distribuzione EASE.out | Il «sempre più veloce» dà la sensazione di una serie; la distribuzione a passo uguale si legge come una chiamata scheda per scheda, sotto i 20f come un'unica massa che spunta insieme |
| Corsa d'ingresso | y 820→0, spring damping 13 | La partenza deve essere fuori dall'inquadratura; con damping <10 si rimbalza più di due volte e nel gruppo i tremolii si disturbano a vicenda |
| Schiacciamento all'atterraggio | 5px, sin 9f | Da qui nasce il «peso»; oltre 10px la pila sembra un trampolino |
| Spring dell'apertura | damping 20 / stiffness 95 | Un leggero overshoot dà il polso che apre le carte; con damping >26 non c'è overshoot e l'apertura è meccanica, con <16 il ventaglio oscilla avanti e indietro |
| Apertura del ventaglio | `k*6.5°`, spostamento `k*138px` | Angolo e spostamento vanno regolati in proporzione: aumentare solo l'angolo senza lo spostamento fa compenetrare le schede |
| Profondità | `tz = i*2`, perspective 1800px | Serve solo a suggerire la sovrapposizione; la profondità dipende soprattutto dall'ordine di sovrapposizione e dalle due ombre morbide |
| Asse di rotazione | `transform-origin: 50% 130%` | Il 130% decide quanto il «perno del ventaglio» è lontano dalla scheda; con 50% 50% si degrada subito in un'apertura a girandola |
| Estrazione della scheda | overshoot di 72px + contorno + passata di luce | Solo per la scheda centrale e una volta sola; con un'estrazione <40px non si percepisce la «scelta», oltre 120px la scheda litiga con il titolo |

## Insidie note
- Le due finestre temporali sono esattamente consecutive: l'ultima scheda parte a 42f e si posa a ≈62f, anticipazione a 62f, apertura a 68f.
  Aggiungere schede o aumentare lo stagger fa invadere la fase di apertura dall'ingresso, con il risultato torbido di «ruota mentre sta ancora volando»: aggiungendo schede bisogna
  spostare in avanti anche l'anticipazione e l'inizio dell'apertura
- Con un numero pari di schede `k` assume valori semi-interi (±0.5, ±1.5…), non c'è una scheda centrale e il finale «estrarre il protagonista» cade da un lato;
  la demo usa 9 schede. Se si adotta uno zIndex «il centro sopra i lati», attenzione al salto della scheda in cima nel passaggio da pila a ventaglio
- Le schede 320×440 sono centrate con `left = CX-CW/2, top = CY-CH/2`, e la posizione del perno del ventaglio cambia con CH; cambiando le dimensioni bisogna verificare di nuovo
  che le schede estreme restino nei margini di sicurezza (con camera a 0.88 l'angolo della scheda più esterna dista circa 100px dal bordo)
- La faccia delle schede è un segnaposto di copertine fatte a mano (immagine di copertina generata + titolo + metadati in mono); in produzione va sostituita con ritagli di pagine reali;
  le copertine usano solo toni chiari di blu cobalto / verde acqua / inchiostro, e solo la scheda centrale è blu cobalto pieno: anche nel materiale reale va lasciata una scheda «protagonista»
- Nello stesso intervallo dell'apertura (64→106f) la camera si allontana a 0.88 per tenere le schede estreme dentro l'inquadratura; per collegare l'inquadratura successiva si può tagliare dopo l'assestamento dell'estrazione (≈120f), senza lasciare il ventaglio fermo troppo a lungo

## Implementazione di riferimento
demos/ui-entrance/card-stack/
(CardStack.tsx)
