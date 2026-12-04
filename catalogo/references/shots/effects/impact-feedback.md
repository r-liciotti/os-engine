---
name: impact-feedback
in breve: feedback di colpo a segno, due varianti — hit-counter conteggio della combo (hold frame + numeri di danno + numero combo che salta), anime-impact fotogramma d'impatto da anime (negativo + linee di concentrazione + aberrazione cromatica)
quando usarla: l'istante «a segno» quando un elemento si posa/si schianta — dà una sensazione da videogioco a schianti e arresti; scegli la variante secondo la scala di intensità
durata: n/a (tecnica a livello di elemento, parassita dell'azione di atterraggio; i fotogrammi occupati da ciascuna variante sono nella tabella dei parametri)
energia: alta (urto istantaneo)
---

## Intento
Un elemento sbatte in posizione ma senza l'istante «ha colpito», e l'atterraggio si legge come un ingresso in volo da PowerPoint. Il juice dei videogiochi
(teoria dello screenshake di Vlambeer) e gli impact frames della regia anime danno la stessa risposta:
nei fotogrammi del colpo a segno si morde il tempo, e solo così l'impulso arriva nelle mani dello spettatore. Le due varianti formano una scala di intensità:
B sovrappone a un hold frame locale numeri di danno e il numero combo che salta, montando l'elenco delle funzioni come una serie di combo,
è la più forte sul piano narrativo; C è il pugno più pesante — all'arresto, per 3 fotogrammi, passa al negativo e fa esplodere le linee di concentrazione, il livello di enfasi più alto
e più stilizzato.

## Scelta tra le 2 varianti
| Variante | Come si realizza | Quando usarla |
|----|------|------|
| B hit-counter conteggio della combo | tre card si schiantano una dopo l'altra, ogni colpo a segno = hold frame di 2f + numero di danno che sale + numero ×N che salta e aumenta a ogni colpo; la demo scrive il «danno» come il tempo di produzione che ogni funzione di video-shotcraft fa risparmiare, che dopo essere volato via si posa nel piè di pagina della card | segmenti di funzioni colpite in sequenza — «ci sono molte funzioni» raccontato con una combo; linguaggio molto da gioco |
| C anime-impact fotogramma d'impatto | nei 3f dell'arresto del crash-zoom l'intera immagine in negativo invertito + linee di concentrazione radiali + aberrazione cromatica rosso-ciano, al 4° f tutto sparisce | il pugno dell'unico culmine del video; tetto del livello di enfasi |

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| Ritmo di B | tre card a intervalli di 28f (tempo di animazione 30/58/86), caduta con ease-in(quad) nei 10f prima del colpo; a ogni colpo congelamento globale di 2f (anche lo scorrimento delle righe oblique dello sfondo si congela) | solo con intervalli uniformi si ha il senso del battito di una «combo» |
| Numeri di danno di B | colpiscono nella parte medio-bassa della card, scale 1.45→1 + salgono di 150px fino a uscire dal bordo della card, dopo 4f sfumano in 12f; dimensione del carattere per colpo 88/104/124px, giallo corsivo + ombra netta | una dissolvenza >16f è pesante e copre il colpo successivo; partendo da sopra la cima della card si urta il contatore d'angolo |
| Contatore di B | picco dell'impulso 1.3/1.45/1.6, rotate −2/−4/−6°, dimensione del carattere 140/166/196px, ricade con `exp(−t/2.4)`; la barra di calore a tre tacche si accende tacca per tacca | l'escalation a ogni colpo è il punto vitale — se i tre sono della stessa grandezza non si legge «sempre più duro» |
| Spinta rapida e arresto di C | prima 6f di preparazione con arretramento a 0.985, poi crash-zoom 6f ease-in(cubic) fino a 2.25x (altezza della card 454×2.25≈95% dell'altezza dell'immagine, il contorno non viene tagliato a metà dal bordo), il centro della card converge al centro esatto dell'immagine; nei fotogrammi di volo motion blur con campionamento temporale + copia nitida al centro | i parametri della spinta rapida seguono la scheda crash-zoom-punch |
| Fotogramma d'urto di C | per 3f dall'arresto: `invert(1) grayscale(1) contrast(1.45)` + 34 cunei spessi e 22 aghi sottili di linee di concentrazione (la forma cambia a ogni fotogramma, l'estremità interna viene mangiata dalla dissolvenza radiale lasciando il fuoco) + copie negative rosse/ciano sovrapposte con screen, sfasate di ±8px; al 4° f tutto sparisce, la pagina fuori dalla card si scurisce per un battito | 3f è il punto ideale — dal 4f lo spettatore comincia a «vedere bene» il negativo, e il trucco si scopre |
| Ripresa con scossa dello schermo di C | dal 4° f 6px con decadimento esponenziale (τ≈2.2f), si esaurisce in ~12f | l'ampiezza deve superare la soglia dell'occhio (caso di riferimento di percepibilità) |

## Insidie note
- La demo è stata tarata su materiale in scala di grigi/segnaposto — i parametri sono un punto di partenza della taratura e non la versione definitiva per la produzione,
  la prima volta in produzione vanno ricontrollati su materiale reale
- L'hold frame della variante B **deve essere globale** — anche lo scorrimento dello sfondo deve congelarsi, altrimenti non si legge «il tempo
  morso» e sembra solo che quella card perda fotogrammi. Il punto vitale è che la demo usa un unico fotogramma rimappato df per pilotare tutti i livelli;
  solo gli effetti come il flash bianco, che devono accadere «anche durante il congelamento», sono pilotati dal fotogramma reale f
- La rimappatura dei fotogrammi ha la stessa radice tecnica di speed-ramp-freeze, nella stessa inquadratura non sovrapporre le due schede —
  le due rimappature litigano e il ritmo si legge come un guasto
- I fotogrammi in negativo della variante C in un video con estetica carta e inchiostro rubano moltissimo la scena — limitali a un'occorrenza al culmine, e devono
  atterrare nello stesso fotogramma dell'effetto sonoro di impatto (il foley segue sound-design), un fotogramma in negativo muto si legge come un flash guasto
- La variante B ha un linguaggio molto da gioco (numeri di danno/combo sono una palese battuta da videogioco), da usare con cautela quando il tono del prodotto
  è piuttosto serio
- Dopo più hold frame in B i fotogrammi reali superano il tempo di animazione di quelli congelati accumulati; quando pianifichi il budget delle inquadrature
  converti con `fotogramma reale del colpo = fotogramma del colpo nell'animazione + fotogrammi già congelati` (demo HITS_REAL)

## Implementazione di riferimento
demos/effects/impact-feedback/
(AnimeImpact.tsx / HitCounter.tsx)
