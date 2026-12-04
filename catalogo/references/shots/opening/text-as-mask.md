---
name: text-as-mask
in breve: maschera video di testo — su un palco bianco porcellana si ritaglia un titolo gigante a lettere spessissime, dentro le lettere traspare un pannello di prodotto scuro dal vivo che scorre lentamente di lato; alla fine, dopo un respiro, la forma delle lettere si lancia in modo esponenziale ingrandendosi 46 volte fino a straripare, e l'immagine al suo interno prende tutto lo schermo
quando usarla: apertura o scheda di capitolo che unisce in un corpo solo parola di brand/slogan e immagine di prodotto; la lettera è la porta, il prodotto sta dentro la porta
durata: 165f (ingresso 18f + deriva dentro le lettere 78f + respiro 8f + lancio e presa di controllo 24f + assestamento/hold 37f)
energia: medio-alta (il segmento di deriva è sobrio, il segmento di presa di controllo è un'unica esplosione)
tag: typography
---

## Intento
Titolo e immagine di prodotto che si contendono lo schermo sono un problema vecchio — prima il testo e poi l'immagine è lento, l'immagine sopra il testo è affollata. Questa variante
li fonde in un corpo solo: la forma delle lettere è la maschera, il prodotto si rivela solo attraverso i tratti, e lo spettatore legge insieme la parola e la
resa dell'immagine; alla fine la forma delle lettere si gonfia fino a straripare dal quadro e il prodotto prende naturalmente tutto lo schermo — «dalla parola di brand al prodotto»
detto in un'unica inquadratura, e fa anche da transizione di capitolo (stessa famiglia della transition-travel A attraversamento dell'occhiello delle lettere:
là è la camera che si infila nell'occhiello, qui è la forma stessa delle lettere che si gonfia; in quella si muove la camera, in questa si muove la porta).

## Cuore del movimento
- Palco su fondo chiaro (porcellana bianco freddo + luce principale + vignettatura) + SVG con testo bianco su fondo nero come data-URI passato al `mask-image` di CSS, lo strato della maschera avvolge l'immagine di prodotto;
  sotto la forma delle lettere un'ombra sfocata con tinta della stessa forma (anch'essa come immagine data-URI), così le lettere sembrano una finestra «scavata» nel palco
- Il contenuto nella finestra deve avere grandi campi saturi e linee luminose: la demo è il pannello di rendering scuro di video-shotcraft (grafico ad area dal blu cobalto al ciano che scorre di continuo verso sinistra, contatore dei fotogrammi renderizzati, grafico a barre della coda di render che respira; il sopratitolo è il wordmark di video-shotcraft, il sottotitolo From one prompt to a finished launch film.),
  durante la deriva il pannello sale di 110px perché la linea luminosa passi proprio sulla linea di mezzeria delle lettere e il gradiente dell'area riempia la metà inferiore delle lettere — una scheda bianca/UI chiara che traspare in lettere su fondo bianco si legge come un normale testo
- Ingresso: la maschera viene cancellata dalla linea di base verso l'alto (clip-path, il bordo inferiore si ritira, 16f) + assestamento 1.04→1; la spaziatura del sopratitolo si stringe, il sottotitolo sale
- Deriva dentro le lettere: lo strato di prodotto scale 1.32 + translateX +150→-150 (f18–96, bezier(0.3,0,0.7,1) morbida alle due estremità) —
  la forma delle lettere è ferma, il contenuto scorre, l'illusione del «mondo fuori dalla finestra» è la tecnica stessa
- Respiro: f96–104 le lettere 1→0.965 (swift), sopratitolo/sottotitolo escono con ease-in — la preparazione prima del grande movimento
- Lancio in 24f (f104–128): mask wrapper `scale(0.965→46)`, interpolato nello spazio logaritmico secondo t^1.8
  (`S = s0·(46/s0)^(t^1.8)`, il rapporto di ingrandimento per fotogramma cresce sempre di più = più si lancia più veloce);
  **il transform-origin va fissato dentro un tratto pieno** (la demo prende la linea mediana del tratto verticale di L 1236,546) — fissato nel vuoto dell'occhiello, dopo l'ingrandimento si vedrebbe attraverso solo il colore di fondo;
  durante il lancio il wrapper si sposta anche di `(960−Ox, 540−Oy)·t`, riportando il tratto verticale sulla mezzeria del quadro (altrimenti il tratto verticale spostato a destra coprirebbe il bordo sinistro solo a 30×)
- Compensazione inversa dello strato di contenuto: un livello `scale(1/S) translate(−d)` (stesso origin) annulla l'ingrandimento e lo spostamento del wrapper, così l'immagine di prodotto
  non si deforma con la geometria della maschera; contemporaneamente il pannello 1.32→1, la deriva torna a zero (expo-out, f104–132, converge 4f dopo il lancio = segue)
- Assicurazione per la presa di controllo: si sovrappone un altro strato a tutto schermo senza maschera che condivide la stessa traslazione/scala, e che compare in dissolvenza solo dopo che il tratto verticale ha già riempito tutto lo schermo (t^1.8 ∈ [0.86, 0.95], S≈24×)
  — comparire prima sovrapporrebbe su fondo chiaro un velo grigio semitrasparente
- Chiusura: f132–165 hold del pannello a tutto schermo, il grafico a flusso continua a scorrere lentamente (il prodotto è vivo, non un fotogramma morto)
## Parametri
| Parametro | Valore tipico | Come regolarlo |
|------|--------|----------|
| Corpo/peso | 470px / 900 (system-ui Black, spaziatura −22) | I tratti sono il viewport — un peso sottile equivale a infilare il prodotto in una fessura della porta; la larghezza del testo occupa ~72% del quadro |
| Velocità di deriva | ~3.8px/f (300px/78f) | Se troppo veloce l'immagine dentro le lettere non si legge; la direzione della deriva va scelta sull'asse in cui l'immagine ha più informazione |
| Respiro | 8f, 1→0.965 | Senza respiro il lancio si legge come «un gonfiarsi improvviso»; >0.94 si legge come le lettere che si rimpiccioliscono in uscita |
| Fattore di ingrandimento | 46× (in proporzione alla larghezza del tratto verticale rispetto al quadro: per un tratto di 88px servono ≥24× per riempire) | Se insufficiente, nel fotogramma di presa di controllo si vedono ancora ombre residue del bordo delle lettere |
| Curva del lancio | spazio logaritmico t^1.8, 24f | Logaritmo lineare = lancio a velocità uniforme; con esponente >2.5 la prima metà è quasi ferma e negli ultimi 3f si gonfia di colpo |
| Chiusura | hold ≥30f dopo la presa di controllo | R1; nel fotogramma in cui la presa è completa il prodotto deve cadere in una composizione standard |
## Insidie note
- La demo usa il pannello di rendering di video-shotcraft progettato per l'inquadratura (Render throughput, la barra laterale è il logo del brand) — passando a screenshot reali bisogna prima verificare che dai tratti traspaiano grandi campi di colore e linee luminose,
  una pagina chiara va prima scurita o cambiata con un tema scuro, altrimenti le lettere non fanno leggere la «finestra»
- Non applicare un bordo luminoso alla forma delle lettere: i glifi dei font variabili come system-ui sono composti da contorni sovrapposti, e il bordo disegnerebbe le linee di contorno interne come la barra o l'angolo superiore della A
- L'immagine di prodotto che traspare dentro le lettere è guardata da vicino per tutto il tempo — il materiale reale deve prima passare
  per la tecnica di rasterizzazione ad alta risoluzione del criterio estetico Q2; uno screenshot a bassa risoluzione dentro i tratti si impasta in una macchia
- Cambiando parola/font il valore dell'origin calcolato a mano non è più valido — dopo il render si guarda la direzione di ingrandimento, e se il foro non è centrato si ritocca
  l'origin (stessa insidia della deriva del centro dell'occhiello della transition-travel A attraversamento dell'occhiello delle lettere)
- Non si usa nello stesso video della transition-travel A attraversamento dell'occhiello delle lettere — sono entrambe «un mondo che nasce dalle lettere»,
  e lo spettatore legge lo stesso trucco usato due volte (P4)
- Lo strato della maschera e quello del contenuto devono essere guidati con transform separati (il wrapper ingrandisce / il contenuto compensa al contrario);
  se uniti in un solo strato, il prodotto si gonfia insieme alle lettere fino a 26 volte e il risultato è da scartare

## Implementazione di riferimento
demos/opening/text-as-mask/
(TextAsMask.tsx)
