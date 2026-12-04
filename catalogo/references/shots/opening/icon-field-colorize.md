---
name: icon-field-colorize
in breve: una griglia di piccole icone in scala di grigi compare sfalsata e riempie tutto lo schermo, un beat di sosta, poi più bande orizzontali di colore del brand spazzano la scena verso il basso a onde rapidissime e la ribaltano tutta — scheda di apertura/chiusura «prima si dispone tutto il panorama delle funzioni, poi il brand si accende in un istante»
quando usarla: apertura che stende la superficie delle capacità del prodotto (icone = universo delle funzioni) per poi imprimere in un colpo il colore del brand; pagine con l'insieme delle funzioni, mostra della scala di ecosistema/integrazioni, base di preparazione prima del logo iniziale
durata: comparsa ~45f sfalsata + quiete ~10f + cambio colore 12–45f + quiete finale; segmento 3–6s (demo 170f: il cambio colore a 30f + titolo in versione definitiva + hold finale di 1s)
energia: media (la comparsa è preparazione, l'istante del cambio colore è l'unico punto esplosivo)
tag: ui-entrance, outro
---

## Intento
Con la scala di grigi si mostra prima «la quantità» in abbondanza — un centinaio di piccole icone entrano galleggiando sfalsate e riempiono il quadro; la scala di grigi garantisce
che si leggano come texture di sfondo senza rubare la scena; una sosta fa capire allo spettatore che «è tutto pieno», poi il colore del brand
spazza tutta la scena in forma di onde a bande orizzontali, rapidissime, e il mondo grigio si accende in un istante. Il punto vitale è che **il cambio di colore non è
un ribaltamento rigido sullo stesso fotogramma**: nel video originale, misurato, entro ~0.5s più onde di colore spazzano rapidamente verso il basso in successione (il blu copre prima tutta la scena,
poi arancio/verde/rosso coprono via via bande di righe più basse), e lo stato finale è a bande orizzontali di quattro colori in strati — l'effetto onda dà all'«accensione»
una direzione e una velocità, mentre un ribaltamento rigido si legge solo come un'immagine sostituita.

## Cuore del movimento
- Campo di icone: 150–200 piccole icone disposte in griglia (le righe sono sfalsate di mezza cella), scala di grigi a 3–4 livelli
  casuali; mulberry32 decide gruppo/grigio/forma; la demo inserisce le icone in quadrati arrotondati a tasto di tastiera — su fondo scuro
  il grigio = tasto scuro «non ancora alimentato» (fondo nero caldo, bordo sottilissimo, bordo superiore illuminato, glifo grigio scuro),
  il cambio di colore = alimentazione: l'intero blocco diventa un blocco di colore luminoso + glifo scuro + bagliore dello stesso colore
- I lotti di comparsa seguono la distanza dal centro del quadro (75%) + gruppi di rumore, così si legge come una stesura dal centro verso l'esterno
- Comparsa: in 10 lotti con dissolvenza sfalsata (4.4f tra i lotti + jitter ≤3f dentro il lotto), ognuna con
  un piccolo rimbalzo 0.6→1.06→1 (overshoot una volta, poi rientro) + salita di 10px
- Beat di quiete (~18f): perché si legga il «riempimento»; negli ultimi 10f l'intera scena si abbassa del 12% come accumulo di forza (un respiro), e torna piena all'arrivo della prima onda
- Cambio di colore: più onde di colore avanzano per righe, differenza tra righe ~1.4f + lieve inclinazione per colonna 0.25f + jitter per ogni icona ≤1.5f
  (fronte d'onda obliquo, non una riga intera sullo stesso fotogramma); ogni onda copre verso il basso a partire dalla propria riga di partenza,
  le onde successive coprono bande di righe più basse → stato finale a bande orizzontali multicolore
- Cambio di colore del singolo tasto in 4f: il nuovo colore **riempie il tasto con un clip dall'alto in basso** (nella stessa direzione dell'onda, senza mescolare con la trasparenza) + pop sinusoidale 1.22x,
  dopo il riempimento un flash bianco screen di 5f + overshoot del bagliore, per dare al fronte d'onda la consistenza di una «alimentazione»
- Luce che trabocca: dopo che ogni riga si è accesa, il palco alle sue spalle si tinge di una banda di luce orizzontale dello stesso colore (intensità = quota di icone già accese di quella riga), e l'intero campo si illumina davvero
- Versione definitiva: a luce stabilizzata, al centro parte uno strato di velo scuro radiale (che abbassa solo il centro, mantenendo la luce ai bordi), il wordmark di video-shotcraft (nella posizione del sopratitolo) + titolo su due righe a 132px «Every shot, / one place.» che sale parola per parola; la seconda riga non deve superare la larghezza del velo scuro, altrimenti il bordo del testo si appoggia sui tasti illuminati

## Parametri
| Parametro | Valore tipico | Come regolarlo |
|------|--------|----------|
| Numero di icone | 170 (17×10 @1080p, passo di griglia 108×106, tasto 66px) | <100 non si legge come «campo aperto»; >250 ogni singola icona è troppo piccola e il pop del cambio colore non si vede |
| Durata totale della comparsa | ~48f (10 lotti × 4.4f + dissolvenza dell'ultimo lotto 7f) | Troppo veloce = si legge come un lampo; >60f lo spettatore non aspetta più il punto esplosivo |
| Durata totale del cambio colore | video originale ~12f su tutta la scena; demo ~30f | Più veloce è, più esplode; allungarlo solo per contesti didattici/ritmi lenti |
| Numero di onde e colori | 4 onde, gradiente alba della stessa famiglia di colore (oro → ambra → arancio → rosso corallo) | 1 onda = accensione monocolore funziona comunque; quattro colori che attraversano più tinte (blu/arancio/verde/rosso) si leggono come un arcobaleno, mentre bande della stessa famiglia somigliano di più a un brand |
| Differenza tra righe | 1.4f/riga + lieve inclinazione di colonna 0.25f | Con differenza >3f l'onda si legge come una scansione riga per riga; 0 = ribaltamento rigido |
| Pop del cambio colore | 1.22x sinusoidale 4f + riempimento con clip | Senza pop il fronte d'onda non si legge; >1.4x le icone si pestano a vicenda |

## Insidie note
- La demo è stata messa a punto con icone semplificate disegnate a mano: i parametri sono un punto di partenza, non una versione definitiva per l'uso reale;
  al primo uso reale vanno riverificati con materiale vero
- Non cambiare colore con una dissolvenza incrociata di opacità: un colore caldo semitrasparente sovrapposto a un fondo scuro attraversa una fase verde oliva/grigio stucco (caso di riferimento), si usa invece un'entrata con clip;
  anche il flash bianco deve partire solo dopo che il nuovo colore ha coperto tutto, altrimenti su uno strato semitrasparente il flash bianco risulta grigio
- **Il cambio di colore non si ribalta sullo stesso fotogramma** — verificato sui fotogrammi fitti dell'originale: onde multiple che spazzano veloci (bear-app
  fotogrammi fitti a 25fps: blu→arancio/verde/rosso completato in ~0.5s); un ribaltamento rigido si legge come cambio di immagine, senza la sensazione di «accensione»
- Le icone devono essere forme semplificate piene e riconoscibili (cuore/stella/fulmine/spunta…); blocchi di colore astratti non trasmettono
  il significato di «universo delle funzioni»
- Divisione dei compiti con theme-switch-moves: quella scheda è il cambio di tema chiaro/scuro di un'interfaccia UI; questa
  è l'accensione con il colore del brand di un campo di icone decorative, che non porta semantica d'interfaccia

## Implementazione di riferimento
demos/opening/icon-field-colorize/
(IconFieldColorize.tsx)
Video originale: bear-app.mp4 ≈0.0–3.0s
