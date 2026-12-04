---
name: mosaic-reframe
in breve: 12 tessere si trasformano in modo continuo tra tre impaginazioni — griglia regolare, feature mosaic, cascata diagonale a catena —, con posizione, larghezza e altezza interpolate ciascuna per conto proprio, un lieve sfalsamento pezzo per pezzo, e un hold tra un segmento e l'altro
quando usarla: transizione di esposizione di «lo stesso insieme di contenuti visto in più modi»: dimostrazione delle capacità di layout di prodotti tipo portfolio/libreria di template/album fotografici
durata: circa 7.1s (214f@30fps; comparsa 0–22f · hold A · A→B 56–92f · hold B · B→C 132–176f · hold C fino a 214f)
energia: media (riordino a flusso continuo, senza punti di esplosione, atmosfera pacata)
---

## Intento
Far vedere allo spettatore «il layout stesso che pensa»: gli stessi 12 contenuti, da uno stato ordinato d'archivio (griglia) diventano uno stato curato con gerarchia (feature mosaic) e poi uno stato dinamico con carattere (cascata diagonale).## Cuore del movimento
- Le tre impaginazioni sono codificate in dura come tabelle di coordinate in pixel nativi 1920×1080 (area dei contenuti x 96–1824, y 212–984): A=griglia regolare 4×3 (spaziatura 24);
  B=mosaic con celle 6×4 (la prima tessera occupa un grande posto 3×2, spaziatura 16); C=carta fotografica verticale 300×372 distesa lungo la diagonale (850,214)→(1724,930),
  `rot = −15° + i·3°` con rotazione crescente
- Per ogni tessera centro x/y, w/h e rot sono **interpolati indipendentemente**, senza usare lo scale complessivo di transform — larghezza e altezza cambiano davvero, gli angoli arrotondati e le ombre non si deformano;
  la posizione arriva per prima: w/h convergono con 2f di ritardo, la rotazione con 4f, e la rotazione di B→C ha un leggero overshoot (bezier 0.45,0,0.3,1.22)
- Curva di spostamento bezier(0.75,0,0.15,1) (partenza lenta → corsa rapida → lungo atterraggio morbido), 26f per tessera in A→B e 30f per tessera in B→C;
  durante il tragitto, con un inviluppo sin sul progresso del segmento, la tessera si solleva (ingrandimento del 3.5% + ombra più grande e più sfumata), e all'arrivo si riappoggia
- Guidato dalla causalità: la capsula di colore d'accento del controllo segmentato Grid / Mosaic / Cascade in alto a destra scivola per prima sulla posizione successiva (snappy 12f, allungandosi in orizzontale lungo il tragitto),
  e le tessere iniziano a riordinarsi solo 4f dopo (prima si muove il genitore, il figlio segue)
- Sfalsamento: in A→B si spazza prima fitto e poi rado in base al numero d'ordine (arco di 10f); B→C si distende a intervalli uguali uno dopo l'altro come una distribuzione di carte (arco di 14f),
  da B→C l'ordine di sovrapposizione passa a «quello distribuito dopo sta sopra» (lo stato B non ha sovrapposizioni, il cambio non si vede)
- Tre stati, tre toni: nello stato B l'immagine principale è sovrastata da una grande didascalia serif (Featured shot / Golden Hour / Shot 01 · Crash zoom · 4.5 s, che sale parola per parola);
  nello stato C le tessere sviluppano un bordo bianco da carta fotografica di 14px, e nello spazio vuoto in basso a sinistra sale un grande titolo serif + riga secondaria, con l'ultimo fotogramma che è un poster completo
  (la demo è lo storyboard a 12 inquadrature di video-shotcraft: logo in intestazione + marchio + Storyboard, e in chiusura «Every shot, in sequence.» + tagline del brand)
- Apertura: 12 foto salgono sfalsate lungo la diagonale (snappy 16f), e per tutta la durata la camera si avvicina lentissimo da 1 a 1.025

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| Durata del segmento / hold | A→B 26f, B→C 30f; hold A 30f, B 36f, C 34f | L'hold è il respiro per leggere l'impaginazione; sotto i 20f i tre segmenti si impastano in uno |
| Ritardo controllo→tessere | 4f | 0 = la causalità non si legge; >8f sembra che il controllo non funzioni |
| Arco di sfalsamento | A→B 10f, B→C 14f | 0 = sfarfallio meccanico di tutta la pagina; >24f l'onda ruba la scena all'impaginazione stessa |
| Parametri della cascata | carta fotografica 300×372, interasse dei centri circa (79,65)px, rot −15°+3°/tessera | La rotazione crescente è l'anima della «catena»; con angolo uguale degrada in una griglia obliqua |
| Posto grande del mosaic | la prima tessera occupa celle 3×2 | Cambiando la tabella slots si può riorganizzare la gerarchia; assicurarsi che ci sia un posto d'ancoraggio ≥2×2 |
| Inviluppo di sollevamento | scale +3.5%, ombra elevation 6→40 | Troppo grande sembra finestre pop-up che volano a caso, 0 si legge come cursori piatti |
| Contenuto delle tessere | foto procedurali SVG (viewBox + slice ≈ cover, otto stili di pellicola dai toni caldi) | Passando a foto reali, mantenere il contenitore con angoli arrotondati overflow:hidden + object-fit: cover |

## Insidie note
- L'interpolazione indipendente di centro e larghezza/altezza significa che **non** si può passare a `transform: scale` — l'animazione di larghezza e altezza provoca il reflow degli elementi figli, e per le immagini si usa `object-fit: cover`
- L'ultima tessera del segmento C esce volutamente oltre il bordo inferiore dell'inquadratura, e il ritaglio dell'inquadratura fa parte della composizione; la diagonale di C deve evitare il marchio in alto a sinistra e il controllo in alto a destra, lasciando il basso a sinistra al titolo
- La carta fotografica verticale ritaglia le foto orizzontali in una striscia centrale: il soggetto della foto va messo vicino al centro orizzontale dell'immagine; il sole dell'immagine principale è spostato a destra, per cedere il posto alla didascalia in basso a sinistra
- L'ordine di sovrapposizione si può cambiare solo in uno stato «senza sovrapposizioni» (il fotogramma di salto di B→C); cambiare lo zIndex a metà di una sovrapposizione fa vedere le tessere saltare di livello
- Sommando finestre dei segmenti + sfalsamento + ritardo, l'ultima tessera di B→C si assesta solo verso 176f; aggiungendo altri segmenti bisogna comprimere quelli precedenti invece di spostare tutto in avanti

comprimere i segmenti precedenti invece di spostare tutto in avanti (garantendo che tutto sia assestato prima di t=1)

## Implementazione di riferimento
demos/transition/mosaic-reframe/
(MosaicReframe.tsx)
