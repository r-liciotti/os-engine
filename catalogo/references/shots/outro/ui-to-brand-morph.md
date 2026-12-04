---
name: ui-to-brand-morph
in breve: dalla UI al marchio in due varianti — icon-flip-bloom: l'icona si ribalta sull'asse Y fino a diventare una linea verticale e da quella linea si apre nel marchio (il taglio ambra obliquo entra subito dopo) + wordmark che si assesta lettera per lettera; input-morph-assemble: il campo di input si restringe nel tratto verticale di un mirino, tre primitive atterrano negli slot di costruzione e compongono il marchio completo
quando usarla: chiusura del marchio / ultimo beat prima dell'outro; la dimostrazione visiva «la UI che usi ogni giorno è questo marchio»
durata: A ~4.3s (130f) / B ~5.6s (168f)
energia: medio-alta (tocco finale della chiusura, una trasformazione completa che dice tutto)
---

## Intento
Nella libreria delle chiusure del marchio ci sono già due strade: brand-ink-open è il disegno e la stampa in apertura, outro-group-photo-launch è gli elementi che si radunano per la foto di gruppo (si raccolgono ma non cambiano). Questa scheda aggiunge la terza:
**gli elementi della UI del prodotto si trasformano da soli nel simbolo del marchio** — la variante A è l'icona che fa una giravolta e diventa il logo
(scambio di entità nello stesso punto), la variante B è il campo di input, che ricorre per tutto il video, che dopo l'ultimo invio si raduna nel
marchio (atterraggio e assemblaggio di più elementi). Lo spettatore non vede «è comparso il logo», ma
«quella cosa che usavo era lui»: la catena causale stessa è la dimostrazione del marchio.

## Scelta tra le 2 varianti
| Variante | Come si fa | Quando usarla |
|----|------|------|
| A icon-flip-bloom | l'icona fa anticipation dondolando due volte→si schiaccia sull'asse Y con scaleX fino a una linea verticale (doppia scia + blur)→nel punto più sottile avviene lo scambio di entità, il marchio si apre dalla linea con uno spring con overshoot, il taglio ambra entra subito dopo lungo i 45°→il mark si sposta a sinistra per fare spazio, il wordmark si assesta lettera per lettera | prodotti con una sola icona; quando icona e logo hanno forme molto diverse e serve la magia del «ribalto che trasforma» |
| B input-morph-assemble | il cursore clicca invia→il testo vola via, l'inchiostro del marchio si allarga dal tasto di invio e riempie il campo di input→le cinque grandezze x/y/w/h/r con spring si raccolgono nel tratto verticale del mirino→tratto orizzontale superiore / inferiore / taglio ambra atterrano sfalsati da fuori quadro negli slot di costruzione tratteggiati e compongono il marchio→cedono spazio e compare il wordmark | video in cui il protagonista è una UI rettangolare come il campo di input/la card; logo scomponibile in una combinazione di primitive geometriche |

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| A anticipation | 12–34f inclinazione -12°/+14°/-18°→0°, inOut(sin), transformOrigin fissato al 78% in basso; l'ombra morbida a terra si sposta con l'inclinazione e si restringe nello schiacciamento | l'ampiezza deve crescere perché si legga come «carica»; un solo dondolio non fa leggere il movimento preparatorio |
| A schiacciamento | 34–46f Easing.in(cubic), scaleX 1→0.04; due strati di immagine residua opacity 0.22/0.14 + blur 6px in ritardo di 0.12/0.24 | l'ingresso in accelerazione è la chiave del «lancio»; un ribaltamento a velocità costante si legge come flip di una card. 0.04 è il punto più sottile, lo scambio di entità si fa in questo fotogramma |
| A apertura | dal fotogramma 46 spring(damping 11, stiffness 130) pilota il marchio scaleX 0.04→1 (con overshoot); dal 53 il taglio obliquo con spring(damping 16, stiffness 170) entra lungo i 45° (cutProgress 0→1) | solo se il marchio si apre da una linea verticale chiusa regge il «ribalto oltre il punto più sottile»; scalare direttamente tutto il marchio spezza la causalità. Il taglio in ritardo di 7f è il secondo beat; se compare insieme al mirino non si legge come «incisione» |
| A wordmark | mark 64–82f spostamento a sinistra di -471px per fare spazio (punto di partenza del wordmark mark+187, gruppo intero centrato); lettere sfalsate di 2.6f, 12f ciascuna: scale 1.9→1 + blur 14→0 (snappy), origine fissata alla linea di base; wordmark 112px font del marchio 700, +0.03em (altezza del marchio ≈ 2.1 volte il corpo) | rispetto al video originale: le lettere si assestano passando da grandi a piccole, sfocate quando sono grandi e nitide quando si assestano (scale+blur abbinati, assestamento lettera per lettera), non una spazzata orizzontale; con sfalsamento <2.4f il «da grande a piccolo» di ogni lettera non si legge bene |
| B feedback di invio | il cursore entra in 20f e preme scale 0.84 + il pulsante lampeggia di bianco per 6f; il testo vola via in alto a destra in 11f con ease-in in accelerazione (+760,-420) + rotate -9° + scia | il volo deve essere in accelerazione — un volo a velocità costante si legge come traslazione e non come «inviato» |
| B riempimento di colore | 28–40f l'inchiostro del marchio si allarga con clip-path circolare dalla posizione del tasto di invio e riempie il campo di input (colore pieno per tutto il tempo) | riempire con una sfumatura di opacity passa per uno stato semitrasparente grigiastro; il testo deve prima volare via e poi arriva il colore, altrimenti il testo scuro schiaccia l'inchiostro |
| B morph | dal fotogramma 30 spring(damping 15, stiffness 95), 1040×132 r34 → 89×330 angoli retti (tratto verticale del mirino, la barra orizzontale viene compressa direttamente in barra verticale), le cinque grandezze in sincronia, scia ≤3px in base alla velocità dello spring; l'ombra del campo di input si ritira con il morph | le cinque grandezze devono essere guidate dallo stesso spring, se interpolate separatamente a metà strada si sfasciano |
| B tre blocchi che cadono | tratto orizzontale superiore / inferiore / taglio ambra sfalsati di 14f a 58/72/86f, ciascuno con spring(damping 13) cade da fuori quadro -760px nello slot; 10f prima di cadere lo slot disegna lungo il contorno una cornice di costruzione tratteggiata (espansa di 10px), che sfuma 14f dopo l'assestamento; stiramento in base alla velocità / schiacciamento di rimbalzo (origine fissata in basso), in aria con ombra proiettata, appena assestato è piatto | lo sfalsamento è il ritmo del «radunarsi»; la caduta simultanea si legge come pioggia; senza l'anticipazione dello slot il punto di atterraggio si legge come casuale |
| B assestamento | dal fotogramma 108 il mark si sposta a sinistra in 20f per fare spazio e si riduce a 0.7 (per far posto al wordmark di 15 caratteri), la griglia di costruzione esce, il wordmark 110px sale dalla linea di base lettera per lettera (sfalsamento 1.5f), lo slogan parola per parola; dal 124 l'intero gruppo avanza lentissimamente del 2% | se dopo l'assestamento tutto resta immobile è un fermo immagine morto; il respiro di scale a ogni battito si legge facilmente come tremolio |

## Insidie note
- il logo di arrivo della demo è il marchio video-shotcraft «Jingke» (A: campo luminoso con luce morbida + taglio ambra; B: campo luminoso con griglia svizzera + linee di costruzione blu cobalto) —
  i parametri sono un punto di partenza della taratura, non una versione definitiva per l'uso reale; al primo uso reale vanno riverificati con il materiale vero
- Nella variante A lo scambio di entità deve avvenire nel fotogramma più sottile, con scaleX ≤0.05 — se si scambia prima lo spettatore vede due figure sovrapposte e il trucco magico salta
- Nella variante A il wordmark è stato cambiato in assestamento lettera per lettera con scale+blur, sfalsamento da 2.2 a 2.6f; con un wordmark più lungo l'intervallo si decide guardando il video a velocità normale, secondo il caso di riferimento della percepibilità
- La variante B scompone il marchio in quattro blocchi: tratto verticale (= campo di input) + tratto orizzontale superiore + tratto orizzontale inferiore + taglio obliquo — nell'uso reale sostituirli con la scomposizione in primitive del proprio logo, con 3–4 primitive come misura adatta, di più si legge come particelle e non come assemblaggio
- Nella variante B dove le primitive dello stesso colore si sovrappongono l'antialiasing si somma (la riga di pixel sul bordo è più scura) e nelle giunzioni compare un gradino di 1px; a pezzi allineati (108f) sostituire tratto verticale + tratti orizzontali superiore e inferiore con un unico percorso di mirino con la stessa geometria
- A metà trasformazione non sovrapporre altre animazioni: il morph stesso è tutta l'informazione
- Divisione dei compiti con outro-group-photo-launch: quella è gli elementi di tutto il video che arrivano in volo e circondano il wordmark per la foto di gruppo (si raccoglie), questa scheda è gli elementi della UI che diventano da soli il simbolo del marchio (si trasforma); per la chiusura dello stesso video se ne sceglie una
- Suono: A lo schiacciamento un «whoosh», l'apertura e l'assestamento un «tac»; B l'invio un send, ogni blocco che si posiziona un pop, la sezione del wordmark silenziosa

## Implementazione di riferimento
demos/outro/ui-to-brand-morph/
(IconFlipBloomLogo.tsx / InputMorphsIntoLogo.tsx)
Video originale: A perplexity-promo 88–91.5s / B slack-promo 40–41s

Stato di implementazione: entrambe le varianti hanno un'implementazione di riferimento e un video di esempio dinamico nella Gallery.
