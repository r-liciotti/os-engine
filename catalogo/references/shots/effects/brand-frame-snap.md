---
name: brand-frame-snap
in breve: grammatica della cornice a colore di brand — una spessa cornice a tinta unita cresce prima del contenuto e avvolge l'intero schermo, la finestra della registrazione schermo cade dentro la cornice; al cambio di modalità l'intera cornice cambia colore di scatto nello stesso fotogramma e il layout nella finestra cambia nello stesso fotogramma: un solo borderColor svolge tre compiti, navigazione tra capitoli, indicazione di stato ed esposizione del brand
quando usarla: livello di confezionamento di tutto il video per prodotti a due modalità/due capitoli (blu = modalità A, verde = modalità B, codifica a colori); incorniciare con il brand materiale reale di registrazione schermo
durata: singolo cambio di colore ~4.7s (140f); la cornice stessa può restare in scena per tutto il video
energia: media (alta nell'istante del cambio di colore, per il resto è un livello di confezionamento tranquillo)
tag: transition
---

## Intento
Una registrazione schermo stesa a tutto schermo non ha presenza di brand, e aggiungere una filigrana
con il logo fa economico. Questa scheda «incornicia» la registrazione con una
spessa cornice a colore di brand: la cornice **compare prima del contenuto** (prima si
erige la cornice e poi si mette il quadro, per solennità), e da lì il colore della cornice diventa la codifica
semantica dell'intero video — nella demo blu cobalto = Design, rosso-arancio =
Dev Mode (nel video originale era blu/verde; l'essenziale è il contrasto di tinta + la differenza di luminosità). Al cambio di capitolo l'intera cornice cambia colore di scatto in un solo fotogramma, senza sfumatura: il cambio di colore netto è l'equivalente visivo
del suono di «cambio marcia»; il layout nella finestra passa da A a B nello stesso fotogramma, l'etichetta d'angolo e il badge cambiano testo in sincrono, e tre risonanze nello stesso fotogramma
fissano il «cambio di modalità». Divisione dei compiti con theme-switch-moves: quella cambia
la pelle del corpo della UI (con un bordo di scorrimento), questa cambia la «cornice», cioè il livello di confezionamento (stesso fotogramma, senza bordo);
il significato è cambio di modalità/capitolo, non cambio di tema.

## Cuore del movimento
- La cornice è fatta di 4 bande piene (non con la proprietà border), spessore 0→60px, cresce con snappy in 19f
  (già al fotogramma 2 si vede la cornice); l'apertura ha angoli arrotondati da 22px (gli angoli sono completati con blocchi di colore), sulle bande si sovrappone
  un sottile smalto chiaro in alto e scuro in basso; il cambio di colore = cambiare background nello stesso fotogramma, fotogramma deterministico
- La finestra del prodotto (1560×864, layout in pixel nativi) con spring(damping 15, stiffness 115)
  cade dal basso di 660px + inclinazione in avanti di 18°→0 + scale 0.88→1 dentro la cornice (parte dal fotogramma 10, a
  metà della crescita della cornice); durante la caduta si applica motion blur verticale in base alla velocità, l'ombra si stringe da 70 a 22 con l'altezza
- Motivazione: il cursore scivola ad arco per 56–80f verso l'interruttore Design | Dev della barra del titolo, a 80 preme, a 84 rilascia = fotogramma del cambio di colore
- Nel fotogramma del cambio di colore accadono quattro cose nello stesso fotogramma: la cornice cambia colore + il layout nella finestra passa da A a B di scatto (colonna destra: ispettore chiaro → pannello CSS scuro,
  colonna sinistra: livelli → token, riquadro di selezione blu → annotazione arancio) + l'etichetta d'angolo sulle bande cambia testo
  (DESIGN→DEV MODE; in alto a destra resta sempre il wordmark video-shotcraft, sulle bande si usa la versione monocroma bianca del marchio) + stato dell'interruttore
- Al momento del cambio si sovrappongono 3 fotogrammi di flash bianco radiale (da 0.6, decadimento a gradini, le bande sono la parte più luminosa) + rimbalzo smorzato dello spessore della cornice
  (exp(-0.24t)·cos(0.95t)·12px) + uno scatto del contenuto di ~1%, per dare la sensazione di colpo del «cambio marcia»;
  onda residua: le linee di annotazione vengono disegnate sfalsate di 3f, le capsule dei valori compaiono con overshoot

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| Spessore della cornice | 60px (1080p), etichetta d'angolo da 30px in grassetto tutto maiuscolo | troppo sottile si legge come contorno e l'etichetta d'angolo non ha spazio per una dimensione leggibile; oltre 64px comincia a mangiare l'area del contenuto |
| Crescita della cornice | 19f snappy, 10f prima della finestra | la cornice deve erigersi per prima — se il contenuto arriva prima e la cornice lo avvolge dopo, si legge come un rimedio |
| Atterraggio della finestra | spring(damping 15, stiffness 115), y 660→0 + rotateX 18°→0 + scale 0.88→1 | cadere «dentro la cornice» è la chiave semantica, il punto di arrivo deve stare interamente all'interno delle bande |
| Istante del cambio di colore | demo 84f (fotogramma di rilascio del cursore); fai una pausa (≥30f dopo che la finestra si è assestata) e poi cambia | se cambi prima che la finestra si sia assestata, lo spettatore non ha ancora costruito la codifica «blu = modalità corrente» |
| Impulso di flash bianco | 3f, a gradini 0.6→0.2, radiale (più luminoso sulle bande) | aiuta l'occhio a registrare che «questo fotogramma è cambiato»; oltre 4f si legge come stroboscopio dello sfondo e ruba la scena al cambio di colore |
| Rimbalzo dello spessore | cos con decadimento exp, ampiezza iniziale 12px | il solo cambio netto è un po' secco; il rimbalzo è il riscontro meccanico di «la marcia che si incastra» |

## Insidie note
- La demo è stata tarata con una finestra di strumento di design costruita a mano (l'etichetta d'angolo sulle bande è il marchio + wordmark di video-shotcraft, e sul canvas c'è una card promozionale di video-shotcraft) — i parametri sono un punto di partenza della taratura e non la versione definitiva per la produzione,
  la prima volta in produzione vanno ricontrollati su materiale reale
- Il cambio di colore deve essere davvero nello stesso fotogramma: cornice, layout nella finestra e testo dell'etichetta d'angolo, se sfasati anche solo di 2f,
  il «cambio marcia» si disperde in tre piccole animazioni
- La codifica a colori va rispettata in tutto il video: nei segmenti con cornice blu non devono comparire elementi principali di UI verdi; una volta diluita la codifica, il cambio di colore è solo un cambio di colore
- La cornice è un livello di confezionamento, non la protagonista: in tutto il video al massimo 2 cambi di colore, se ce ne sono di più si legge come insegna al neon (principio di sobrietà P4)
- Il contrasto di colore di brand tra le due modalità deve essere sufficiente (nella demo blu cobalto #2F55FF / rosso-arancio #FF5B1F, contrasto di tinta + differenza di luminosità); cambiare tra colori vicini della stessa luminosità equivale a non cambiare
- La UI nella finestra resta in inchiostro neutro, il colore di accento segue solo la modalità (nel segmento blu lo stato di selezione è blu, nel segmento arancio l'annotazione è arancio), altrimenti la codifica viene diluita dai colori della UI stessa
- Suono: nel fotogramma del cambio di colore inchioda un click meccanico/suono di cambio marcia secco, il flash bianco nello stesso fotogramma del suono; il tratto di crescita della cornice può restare muto

## Implementazione di riferimento
demos/effects/brand-frame-snap/
(BrandFrameSnap.tsx)
Video originale: figma-devmode 0:28–0:32 + 0:43–0:47
