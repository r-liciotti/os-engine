---
name: magician-card-flourish
in breve: su un fondo scuro blu mezzanotte compare per 0.3s una stella blu (raggi aghiformi a X che ruotano di 90° + alone luminoso centrale che irradia piccole spine di luce), la carta viene sparata dal punto del lampo — vola verso la camera su un arco, in rotazione velocissima, con la rotazione che si smorza avvicinandosi, e si ferma di colpo (altezza della carta 86% dell'altezza del quadro), impulso di luce + sheen che la attraversa, poi a destra il testo viene rivelato riga per riga
quando usarla: comparsa «magica» di una singola carta/poster/copertina (visual principale di una sigla, svelamento di una scheda prodotto); fondo nero pieno; punto esplosivo che richiede la ritualità del «farlo apparire»
durata: 156f (lampo 0.3s + volo 1.6s + arresto/sheen/rivelazione del testo + hold 3.3s; segmento totale 5.2s)
energia: alta (un unico punto esplosivo, poi quiete subito dopo l'arresto)
tag: ui-entrance, effects
---

## Intento
Il gesto del prestigiatore che lancia la carta: una stella blu lampeggia e la carta sembra evocata dalla luce — sparata
dal punto lontanissimo al centro del quadro (visivamente un puntino), vola verso la camera su un arco in rotazione velocissima
e nell'istante in cui arriva al centro si ferma di colpo in una presentazione quasi a pieno quadro. Tre punti vitali della magia: **il lampo prima di tutto**
(la luce è il rito del «cambiare», 0.3s breve e secco), **il ritmo dello sparo** (partenza lenta che accumula →
accelerazione brusca come un calcio → tratto ad arco che decelera all'arrivo, slow-in→burst→decelerating arc), e
**l'arresto è quiete** (nessuna coda di decelerazione né rimbalzo, 13 giri interi di rotazione garantiscono che l'arresto cada esattamente sul fronte).

## Cuore del movimento
- Stella di apertura (forma finale convergita giro dopo giro sull'immagine di riferimento dell'utente IMG_2505):
  - Raggi aghiformi **diagonali** a X (angolo iniziale -38°/52°), durante il lampo l'insieme **ruota dinamicamente di
    90°** (easeInOut); asse lungo 840 / asse corto 420 (rapporto 2:1)
  - Raggi di blu puro saturo (#3f9bff→#2277f2 per tutta la lunghezza, il tratto bianco resta solo nel 5% alla radice),
    tre strati per asse: un involucro di alone largo e sfocato + un raggio principale luminoso + un nucleo sottile sovraesposto
  - Il centro **non è una sfera bianca**: un puntino luminoso piccolissimo (26px) + alone di luce blu (140px) + un giro di
    10 spine radiali corte e lunghe alternate (che ruotano lentamente in senso inverso alla stella)
  - Ritmo: accensione progressiva 2.5f → lieve lampo → collasso, in tutto 9f (0.3s)
- Volo dello sparo: punto del lampo = punto di arrivo (un terzo sinistro del quadro, cx=700), parte lontanissimo (scale≈0.11),
  vera prospettiva scale=F/(F+z) (z 14000→0); curva di corsa slow-in (nel primo 14% del tempo percorre il 6%)
  →salto di pendenza dello sparo→decelerazione easeOut(cubic); arco sinusoidale a una sola gobba che si sposta in alto a destra (passando per la posizione del
  testo futuro) e poi rientra nel punto di arrivo; durante il volo la carta porta un giro di alone blu, trascinato da un motion blur in una coda di luce
- Rotazione: 13 giri interi attorno all'asse diagonale della carta; nel primo 40% della corsa quasi uniforme e velocissima, nel restante 60%
  la velocità angolare si smorza con potenza 2.4 (più vicina alla camera, più lenta la rotazione), il numero intero di giri garantisce che l'arresto sia di fronte
- Arresto: f=57 (TAKEOFF+48) tutto congelato, altezza della carta ≈86% dell'altezza del quadro; nell'istante dell'assestamento un anello di
  impulso di luce blu della stessa forma della carta si espande dal bordo della carta e sfuma (22f), la retroilluminazione dietro la carta e la luce principale del palco si accendono insieme (durante il lampo il palco è scurito,
  così la stella è l'unica fonte di luce)
- Sheen: 8f dopo la stabilizzazione dell'arresto, una banda obliqua sheen passa una volta da sinistra a destra (sovrapposizione screen, ritagliata negli angoli arrotondati)
- Faccia della carta: biglietto di prima di video-shotcraft «Launch Film» blu navy profondo — riga del brand (logo + wordmark minuscolo), al centro il
  logo di video-shotcraft poggiato su un anello sottile concentrico + linee ad ago incrociate (la stella di apertura «che resta sulla carta»; l'anello e le linee ad ago partono dal bordo esterno del logo,
  non passano attraverso l'apertura del riquadro), titolo grande 58px (≈100px dopo l'arresto), riga mono di talloncino; nell'area dello stemma uno strato di
  lamina olografica sotto il logo, con la tinta che scorre secondo l'angolo di rotazione (luce che scorre durante il volo, congelata all'arresto); anche il centro del retro della carta è il logo
- Testo a destra (dopo l'arresto): sopratitolo NOW SHOWING con spaziatura che si stringe 63f → titolo da 132px «Craft / the shot.» su due righe che salgono 67/74f →
  testo secondario da 36px «Cinematic product videos, crafted by your agent.» parola per parola 86f
- La carta è impaginata alla dimensione di arresto (×1.72), rasterizzata con CSS zoom, e in volo si fa solo rimpicciolimento — il testo nel fotogramma di arresto è nitido (Q2)

## Parametri
| Parametro | Valore tipico | Come regolarlo |
|------|--------|----------|
| Durata del lampo | 9f (0.3s, valore esatto fissato dall'utente; accorciato giro dopo giro da 1.5s→0.8s→0.5s) | La luce è un rito, non la protagonista; >15f ruba la scena alla carta |
| Rotazione della stella | ruota dinamicamente di 90° durante il lampo (caso di riferimento: un angolo statico è stato bocciato con «non ho visto la rotazione») | La rotazione deve essere visibile fotogramma per fotogramma; >120° si legge come un'elica |
| Colore dei raggi | blu puro saturo per tutta la lunghezza | Tratto bianco troppo lungo/attenuazione troppo rapida bocciato con «non abbastanza fedele»; azzurro grigiastro bocciato con «voglio il blu» |
| Centro | puntino luminoso piccolo + alone + spine radiali corte | **La sfera bianca è stata bocciata** — il centro è un alone ottico, non una sfera solida |
| Curva dello sparo | slow-in 14%→burst→arco che decelera | Con velocità uniforme o puro easeOut manca la sensazione di carica dello «sparo» |
| Smorzamento della rotazione | nel restante 60% della corsa decelerazione con potenza 2.4 | A velocità uniforme fino alla fine è stato bocciato con «avvicinandosi alla camera dovrebbe smorzarsi con la distanza»; il numero intero di giri garantisce l'arresto di fronte |
| Dimensione all'arresto | altezza della carta 86% dell'altezza del quadro (la destra è lasciata al testo) | La prima versione a 1.0x è stata bocciata con «più vicina e più grande, quasi ai limiti alto e basso»; con la carta singola centrata e senza testo si può tornare al 94% |
| Arresto secco | congelamento totale senza rimbalzo | La magia = quiete istantanea; un rimbalzo si legge come un giocattolo fisico |

## Insidie note
- La demo è stata messa a punto su materiale in scala di grigi/segnaposto: i parametri sono un punto di partenza, non una versione definitiva per l'uso reale;
  al primo uso reale vanno riverificati con materiale vero
- **Catena dei casi di riferimento sulla resa dell'effetto di luce** (metodologia globale portata da questa scheda): blocchi di colore geometrici bocciati come «effetto da due soldi»
  → rifatto con realismo ottico → sensazione da gioco + realistico → l'utente ha dato un'immagine di riferimento e un giro ha convergito.
  I giudizi sulla resa si perdono molto nelle parole: **chiedi subito all'utente di mandare un'immagine di riferimento**
- Insidia di implementazione: i raggi aghiformi sottili **non vanno messi dentro CameraMotionBlur** — la rotazione viene scomposta dal campionamento del blur
  in copie a strisce (una fonte nascosta della sensazione di «cheap»); lo strato del lampo va renderizzato indipendente dal motion blur
- Insidia di implementazione: il viewBox SVG della stella deve essere ≥ lunghezza del raggio + raggio di spazzata della rotazione, altrimenti
  le estremità vengono tagliate con bordi dritti
- Divisione dei compiti con card-flip-reveal/deck-deal-flyin: quelle due schede sono scene di ritmo con più carte
  (girare/distribuire le carte); questa è il rito magico di una singola carta «fatta apparire», una sola per volta

## Implementazione di riferimento
demos/opening/magician-card-flourish/
(MagicianCardFlourish.tsx)
Video originale: nessuno (su misura da descrizione orale dell'utente, convergenza con più iterazioni)
