---
name: transition-travel
in breve: transizione di attraversamento — attraversamento della cavità della lettera: la forma delle lettere di un gigantesco titolo di capitolo è una finestra, e la camera si infila nei tratti della lettera compiendo il cambio scena
quando usarla: giunzione in cui tra le due inquadrature esiste una relazione spaziale a livello di «elemento/contenitore» (scheda di tecnica, da scegliere in modo complementare alle tre varianti di shot-transitions)
durata: n/a (scheda di tecnica; la demo è di 150f, tratto di spinta principale 52f, gli hold prima e dopo si contano a parte, con i fotogrammi ricavati dal budget delle inquadrature adiacenti)
energia: n/a (scheda di tecnica, non occupa un posto di energia)
tag: camera
---

## Intento
Le tre varianti di shot-transitions sono di tipo «passaggio di testimone» — l'inquadratura precedente si chiude, la successiva entra, e la giunzione copre l'istante del cambio pagina con flash bianco/fotogrammi sfocati/
finestra. Questa scheda è di tipo «attraversamento» — lo sfondo esiste nell'immagine in primo piano
come elemento reale (il foro della lettera), la camera con un unico movimento spaziale continuo vi si infila,
e lo spettatore segue dall'inizio alla fine lo stesso oggetto, senza un istante di passaggio di testimone. Criterio di scelta: se lo sfondo può essere «già presente in anticipo» nel primo piano → attraversamento; se le due scene hanno solo un rapporto di successione, senza annidamento spaziale → passaggio di testimone. La semantica dell'attraversamento della cavità della lettera è
«il titolo è la porta» (scheda-titolo di capitolo e transizione in uno).

## Tabella di scelta

| Variante | Come si fa | Giunzione adatta |
|----|------|----------|
| A attraversamento della cavità della lettera letterform-zoom | Le lettere del gigantesco titolo (foro scavato con SVG mask) lasciano trasparire la nuova pagina, l'avanzamento esponenziale attraversa il foro, e nell'istante in cui il foro riempie tutto lo schermo prende il comando, mentre i tratti residui vengono scagliati fuori dall'inquadratura | Titolo di capitolo→corpo; variante ad alta energia in sostituzione della scheda-titolo di capitolo paper-title-card |

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| A spinta principale attraverso la cavità | la mask SVG della copertura (fondo bianco + testo nero con peso 900) scava il foro, con transform-origin allineato al centro del tratto della lettera (il foro) — ancorare dentro la cavità e spingere fino in fondo fa riempire lo schermo alla copertura, non al foro (demo: centro del tratto verticale della I di «EDITS» a 560px 973,515, tratto verticale 107px×30 > larghezza dell'immagine; nella scelta della parola far cadere il tratto verticale della I vicino alla linea mediana dell'immagine, così il foro si apre dal centro esatto); scale=30^u, u 52f bezier(0.6,0,0.85,0.5) partenza lenta e chiusura ripida, prima della spinta 26–34f di rientro del 2% come preparazione | ZOOM_MAX si calibra su «il foro riempie l'immagine», più sottile è il tratto più il moltiplicatore è grande; il tratto di partenza lenta è lasciato allo spettatore perché veda bene che «nel foro c'è qualcosa» |
| A nel foro c'è qualcosa | la copertura è scura, il foro è luminoso: copertura nero caldo contro pagina di rilascio video-shotcraft con gradiente oro fuso, e anche le card nel foro sono fatte con superficie chiara (bianco latte satinato); un giro di contorno arancione sfocato sul bordo delle lettere disegnato solo nell'area della copertura (la luce che trapela dal foro) + bordo di taglio bianco caldo da 1.5px | Se nel foro ci sono blocchi scuri, quelle lettere si leggono come «lettere piene», e la suspense dell'attraversamento del foro va persa |
| A nel foro solo luce, non testo | durante l'hold della scheda-titolo i livelli di testo/card della pagina sono completamente nascosti, e nel foro trapela solo un gradiente caldo + forme di luce morbida (una macchia di luce bianco latte nella posizione della card, una pennellata rosso scuro nella posizione del titolo); a metà della spinta principale, 64–90f, il livello dei contenuti sfuma in ingresso da sfocato 18px a messo a fuoco (EASE.out), ed è già nitido quando prende il comando | Se nel foro si legge il titolo della pagina, i due livelli di testo leggibile si rubano la scena e il titolo si legge come «disordine» invece che come un traforo pulito |
| A uscita di scena e scie | per scale∈[14,26] opacity della copertura 1→0; da u>0.35 il blur atteso 0→20px (diviso per scale e scritto nel blur) + quattro livelli di scie residue della copertura semitrasparente di 0.8–3.2 fotogrammi prima sovrapposti a formare una coda di zoom radiale; nell'istante in cui prende il comando la brightness della pagina +12% con un lampo che ricade | Se il blur non è diviso per scale viene ingrandito in un muro sfocato; con due soli livelli di scie si legge come blocchi di colore semitrasparenti a bordo netto, solo con quattro si congiungono in una coda |
| A parallasse dello sfondo | la pagina avanza solo da 1 a 1.08 (0.7·u nel periodo della spinta principale, completata con quint-out dopo che ha preso il comando, con velocità continua nel punto di consegna) + deriva a sinistra di 28px in 0–100f; dopo che ha preso il comando, sulla card di rendering il conteggio delle inquadrature 0→12, le barre di durata si riempiono sfalsate e compare con rimbalzo l'etichetta DONE | Se lo sfondo non si muove, il foro mostra un'immagine morta; se lo sfondo avanza troppo va alla stessa velocità della copertura e la profondità sparisce |

## Insidie note
- Il punto d'ancoraggio della spinta va misurato sul fotogramma renderizzato (le coordinate del tratto verticale nella demo sono state misurate su un fotogramma fermo); cambiando font/parola/renderer la spaziatura
  è diversa e deriva — dopo il render guardare la direzione di spinta, e se il foro non è centrato regolare con finezza l'origin, senza fidarsi di un valore calcolato a mano con la larghezza dei caratteri in em;
  quando il tratto d'ancoraggio è troppo lontano dalla linea mediana dell'immagine (per esempio la I di «FILM» a x≈726), il foro si apre da un lato mentre dall'altro la copertura non si ritira per molto tempo: cambiare parola in modo che il tratto verticale sia centrato
- Quando la pagina di sfondo avanza fino a 1.08, intorno viene tagliato il 4%: i margini di sicurezza dell'impaginato vanno lasciati «dopo la spinta completa» (nella demo sinistra e destra 200/230, in alto 122)
- L'attraversamento della cavità della lettera non si sovrappone alle tre varianti di passaggio di testimone sulla stessa giunzione, una giunzione una variante; l'attraversamento ha già in sé alta energia,
  e avvolgerlo ancora con flash bianco/scossa dello schermo si legge come smascheramento (stessa regola di shot-transitions)

## Implementazione di riferimento
demos/transition/transition-travel/
(LetterformZoom.tsx)
