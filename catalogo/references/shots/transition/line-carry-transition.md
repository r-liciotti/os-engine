---
name: line-carry-transition
in breve: transizione con passaggio di testimone di una linea e traslazione laterale — la barra di avanzamento della scena A si estende fuori dall'inquadratura, la camera segue la linea nella traslazione, e la linea in movimento svolta ad angolo disegnando il riquadro della card della scena B, senza alcun taglio
quando usarla: tra due scene con affinità grafica (barra di avanzamento → riquadro della card, sottolineatura → asse del grafico); posizione di transizione-firma di un video, il passaggio di testimone grafico dei titoli di testa di Prova a prendermi
durata: ~6.3s / 190f (barra di avanzamento che si riempie 36f + sprint fuori 10f + traslazione 56f + chiusura del riquadro 24f + poster dentro il riquadro 30f + fermo 24f)
energia: media
tag: camera
---

## Intento
Le tre grandi famiglie della libreria di transizioni (attraversamento / taglio nascosto / massa) rispondono tutte a «come cambia la scena»; la risposta di questa scheda è **non cambia affatto — una linea ti trascina fin là**. Quando la barra di avanzamento è piena, la sua estremità si allunga in una linea lunga che esce dal bordo della card, la camera segue la linea con una traslazione di 1920px entrando in un nuovo mondo, e la linea in movimento fa angoli retti disegnando il riquadro della card della scena B; il riquadro si chiude, il contenuto sfuma in ingresso, e dall'inizio alla fine l'occhio dello spettatore non ha mai lasciato questa linea. La continuità grafica è di per sé la transizione. Differenza dal match-cut: lì le forme ai due lati del punto di taglio si corrispondono — in fin dei conti è ancora un taglio; qui è un disegno continuo — **non c'è taglio**. L'identità della linea deve avere una logica narrativa (la barra di avanzamento «è arrivata in fondo» e quindi si estende), una linea senza motivo è solo decorazione.

## Cuore del movimento
- Il contenitore del mondo largo 3840 con translateX fa da camera, tra 56–112f si sposta di 1920px, smooth in-out (bezier .65,0,.35,1)
- Un'unica polilinea path scritta a mano (barra di avanzamento 648 + tratto di sprint + angolo retto + riquadro rettangolare 720×480, lunghezza totale 4944) con dasharray evolve per tutto il percorso, e la lunghezza drawn guidata a tratti
- **Punto decisivo: nel tratto di traslazione drawn = 1144 + cam, la crescita della linea e la camera alla stessa velocità** — la punta della penna è inchiodata a x≈1480 dell'immagine, spostata a destra, senza mai uscire dall'inquadratura né restare indietro; se perde velocità, lo spettatore che perde la linea perde la transizione
- **Velocità continua nei punti di consegna**: la barra di avanzamento con ease-out arriva a velocità zero → barra piena ferma 6f (lo stato diventa completato, compare con rimbalzo la spunta) →
  il tratto di sprint a velocità zero ai due estremi (swift) → la camera in-out parte a velocità zero → la chiusura del riquadro in-out a velocità zero riceve il punto di arrivo della camera
- La punta della penna è l'unico punto di colore d'accento di tutto il video (terracotta r=14 + alone), dopo la chiusura del riquadro si dissolve tra 136–142f e viene smontata condizionalmente (caso di riferimento di «togliere la maschera»)
- Durante la traslazione i contenuti del mondo (card, griglia di punti, cartellini) hanno un motion blur orizzontale in base alla velocità della camera (SpeedBlur, ≤16px), mentre linea e punta della penna restano sempre nitide fuori dal livello sfocato;
  dopo il passaggio della linea, sotto di essa crescono tacche da cartografia, per dare all'occhio un riferimento di velocità quando a metà traslazione nell'immagine c'è solo la linea
- Il titolo del cartellino di B è fuori dal riquadro e può salire prima o dopo l'arrivo della camera; il poster dentro il riquadro deve aspettare la chiusura del riquadro (da 136f) per crescere

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| Corpo della linea | linea continua color inchiostro da 8px, punta quadra + miter ad angolo retto | Troppo sottile si perde durante la traslazione; tratteggiata si legge come stato incompleto |
| Proporzioni della traslazione | 1920px / 56f (velocità media 34px/f) | Con una traslazione più lunga allungare la durata in proporzione, senza aumentare la velocità — con velocità di picco >80px/f la punta della penna comincia a perdersi |
| Posizione della punta della penna | x≈1480 dell'immagine (circa al 77%, spostata a destra) | Al centro si legge come «la linea insegue la camera»; a ridosso del bordo, a un tremolio esce dall'inquadratura |
| Angolo | svolta secca ad angolo retto, senza arrotondare | Un angolo morbido arrotondato perde il senso cartografico, e il sapore di Saul Bass sparisce |
| Chiusura del riquadro | il contenuto del riquadro esce dal fotogramma di chiusura in poi | Se il contenuto esce prima che il riquadro si chiuda, la suspense della linea va sprecata |
| Chiusura | dopo che il poster è cresciuto, ≥24f di vero fermo | Il punto d'inchiostro della punta va smontato condizionalmente, un residuo rovina il fermo |

## Insidie note
- La demo è una scena di rendering di video-shotcraft costruita a mano (carta beige + inchiostro + terracotta; A card di avanzamento del rendering di un video di pubblicazione → B poster di questo video) — i parametri sono un punto di partenza della taratura, non la versione definitiva sul campo; al primo uso reale vanno riverificati con materiale vero
- Rapporto con draw-svg-trace: quella è un'indicazione a tracciato a livello di elemento (la linea appartiene all'elemento), questa è un passaggio di testimone di linea a livello di scena (la linea appartiene alla camera) — possono coesistere nello stesso video, ma la semantica della linea deve essere coerente: o entrambe linee geometriche dure in ink 8px, o entrambe a mano libera; mescolarle si legge come due direzioni artistiche
- Al massimo 1 volta in tutto il video — è una transizione-firma, non una transizione ordinaria, e alla seconda comparsa la magia si smaschera
- Il punto di partenza deve essere il prolungamento naturale di un componente grafico già esistente (la barra di avanzamento che si riempie, la sottolineatura che finisce di essere disegnata); una linea che parte dal nulla si legge come uno screensaver
- Suono: un fruscio continuo di penna mentre la linea cresce, un leggero tocco alla chiusura del riquadro (sound-design §4.5)

## Implementazione di riferimento
demos/transition/line-carry-transition/
(LineCarryTransition.tsx)
