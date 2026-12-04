---
name: basic-3d-scene
in breve: presentazione spaziale in stile impress.js — le card sono sparse nello spazio 3D con posizione/rotazione/scala diverse, la camera vola di tappa in tappa usando la posa inversa di ciascuna per allinearsi, e l'ultima tappa si allontana fino alla vista d'insieme OVERVIEW
quando usarla: racconto spazializzato di concetti/roadmap/metodi in tre passi; sostituisce le slide piatte con «un punto di vista spaziale nuovo a ogni passo»
durata: circa 7.5s (225f@30fps; quattro tappe, tre voli da 28/32/32f, ogni tappa si ferma ≥30f)
energia: media (ogni transizione ha la sua sorpresa spaziale, le soste sono calme per leggere la card)
---

## Intento
Trasformare il «cambio pagina» in un «viaggio nello spazio delle idee»: ogni card ha non solo una posizione ma anche un'orientazione (alla seconda tappa il mondo ruota a sinistra di 38°, alla terza l'intero quadro si corica di 90°), e quando la camera si allinea a una card anche il mondo dello spettatore ruota con lei — il cambiamento spaziale diventa di per sé il rito di «entrata in un nuovo capitolo».

## Cuore del movimento
- Formula in una riga: **camera = stepTransform.inverse()**. Per ogni tappa si scrive solo la posa della card (x/y/z/rx/ry/rz/s); la trasformazione della camera è l'inversa `scale(1/s) rotateZ(-rz) rotateY(-ry) rotateX(-rx) translate3d(-x,-y,-z)`, con l'ordine esattamente invertito
- La demo usa un fondale scuro graphite (quasi monocromatico + accenti champagne-oro) e le tre card capitolo di video-shotcraft Frame / Craft / Ship (la frase del marchio divisa in tre capitoli, con logo + wordmark a destra dell'intestazione della card): card da 1240×700 con **impaginazione nativa 1:1** (all'allineamento coincide con i pixel dello schermo, senza ingrandimento dalle coordinate di progetto, così il testo non sfoca), titolo da 156px + didascalia da 44px + numero di capitolo in carattere sottile da 560px tagliato dal bordo della card
- Le pose delle quattro tappe hanno ciascuna il proprio punto drammatico: STEP01 origine in vista frontale → STEP02 (1690,−260,−650) + ry−38° → STEP03 (2590,830,−850) + rz90° (il quadro si corica, la camera ruota con lui per raddrizzarlo) → OVERVIEW s=2.7 (la camera si allontana a 1/2.7); la posizione della tappa di insieme è ricavata a ritroso dalla composizione «tre card in alto a destra, in basso a sinistra lo spazio per la versione definitiva»
- Interpolazione dei voli in catena: tre voli a 36–64 / 96–128 / 158–190 (fotogrammi), bezier in-out asimmetrica (0.62,0,0.16,1); durante il volo tra una tappa e l'altra la camera si allontana in più del 30% (hop, inviluppo sin) così lo spettatore vede le altre card nello spazio; i voli hanno motion blur a campionamento temporale (otturatore 0.5f, sotto-fotogrammi 1–8 adattati allo spostamento della camera)
- Le soste non sono morte: dopo l'arrivo la camera si avvicina lentissima dell'1.5% (alla partenza successiva la stessa curva la riporta indietro), e la linea di avanzamento dorata sul fondo della card si completa per il segmento corrente; il titolo sale da sotto la linea lettera per lettera nei 8f prima dell'arrivo, e ogni card viene rivelata una sola volta
- Riferimenti spaziali: 70 particelle di polvere realmente 3D agganciate alle coordinate del mondo (ognuna con la sua z), tutto il parallasse viene dalla camera; il focus in entrata/uscita assegna in base alla «distanza di tappa» `d = |af − i|` un `opacity 0.22–1 + blur 0–7px`, e nel segmento di insieme tutti tornano a 0.85
- La versione definitiva OVERVIEW è agganciata alla posa della tappa di insieme (impaginata ingrandita di 2.7 volte, la camera la guarda a 1/2.7 = 1:1 sullo schermo): il sopratitolo è il logo video-shotcraft + wordmark, «Craft the shot.» in serif da 150px sale parola per parola, e nel tratto finale l'hold avvicina l'inquadratura dell'1.5%

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| Pose delle tappe | ogni tappa almeno una nuova dimensione di trasformazione | spostare solo x/y è una slide che scorre; la tappa rz (rotazione del quadro) è il momento memorabile, da usare una volta sola per video |
| Durata del volo | 28–32f | i segmenti con rotazione non devono durare meno di 28f: lo spettatore ha bisogno di tempo per capire che «il mondo sta ruotando» |
| Durata della sosta | ≥30f | tempo per leggere la card; se il testo nella card è molto, allunga la sosta anziché accorciare il volo |
| Allontanamento hop | 30% | 0 = scorre rasente alla card, lo spazio non si vede; >50% ogni segmento sembra una vista d'insieme |
| Scala OVERVIEW | s=2.7 | più il valore è grande, più la vista d'insieme è «dall'alto»; prima si fissa la composizione del poster di insieme, poi si ricavano a ritroso le coordinate del mondo delle tappe |
| Attenuazione del focus | opacity 0.22 minima + blur 7px al picco | il valore minimo non scenda sotto 0.2: le card sfocate devono restare «presenti», il nero puro fa perdere il senso dello spazio |
| perspective | 2600px | rapporto circa 3:1 con il massimo |z| (850); una z più profonda richiede di aumentare anche la persp, per evitare distorsioni |

## Insidie note
- L'ordine di rotazione dell'inversa (Z→Y→X, opposto al X→Y→Z della trasformazione diretta) non va alterato: con una rotazione su un solo asse l'errore non si vede, ma nelle tappe con rotazioni composte su più assi l'immagine si storce
- La posa della card viene usata in due punti, nel transform della card stessa e nella formula della camera: per aggiungere una tappa si modifica solo la tabella POSES, le due stringhe transform non si toccano
- Nella tappa rz90° il testo nella card si corica con lei e diventa leggibile solo dopo che la camera l'ha raddrizzata — è voluto (nell'istante del raddrizzamento scatta «ah, ho capito»), ma il testo di quella tappa deve essere breve
- Quando la versione definitiva è agganciata al mondo, durante l'ultimo volo appare inclinata: la comparsa va ritardata (dissolvenza in entrata dopo metà volo) e la rivelazione lettera per lettera comincia solo 6f prima dell'arrivo
- Dopo OVERVIEW non c'è ritorno, serve a chiudere un blocco; per tornare in loop a STEP01 si aggiunge in coda un segmento di fly back (cam che torna in lerp a POSES[0])

## Implementazione di riferimento
demos/camera/basic-3d-scene/
(Basic3DScene.tsx)
