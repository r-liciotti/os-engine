---
name: assemble-then-type-flyin
in breve: su una griglia scura vuota, gli scheletri dei componenti senza testo volano da tutti i lati e si incastrano; poi il testo arriva carattere per carattere, ruotando nello spazio 3D, e si posa al suo posto, prima il titolone e poi le piccole annotazioni; quando tutto è a posto la pagina prende forma
quando usarla: aperture in cui la pagina/il poster «cresce da sola»; dimostrazioni delle capacità di prodotti di impaginazione; narrazione in due tempi dallo scheletro al risultato finito
durata: circa 5.6s (168f@30fps)
energia: medio-alta (scheletri radi, testo fitto, l'energia sale in modo monotono fino alla chiusura)
---

## Intento
Spezzare la «generazione della pagina» in due fasi con un significato chiaro: prima si
costruisce lo scheletro (cornici, card, linee di separazione, blocchi di colore, tutto
senza testo), poi si riempie di testo. Il testo si posa con una rotazione 3D carattere
per carattere perché la fase dello scheletro ha solo spostamenti piani: le due fasi devono
avere dimensioni di movimento diverse, altrimenti lo spettatore non capisce che «questo è
il secondo passo».

## Cuore del movimento
- Una volta formata, la demo è la pagina di lancio scura di video-shotcraft (look graphite, l'oro pellicola accent2 è l'unico colore di accento; la barra di navigazione è il marchio «Jingke» (incisione di inquadratura) + il wordmark
  video-shotcraft, il titolone è la frase di brand «Frame motion. / Craft the shot.»),
  in coordinate native 1920×1080; già al primo fotogramma c'è la guida di impaginazione a 12 colonne, che sfuma quando gli scheletri sono tutti a posto
- 10 elementi scheletro (barra di navigazione, card della color console + blocco di colore dell'immagine pellicola, marchio, tre anelli di color wheel, linea di separazione, CTA, pulsante secondario, tre blocchi metrica)
  entrano in volo ai fotogrammi di partenza 6/10/15/19/23/27/31/35/39/44, uno dopo l'altro; ognuno impiega 16f con `EASE.overshoot` e si incastra con overshoot,
  con `from` di spostamento 120–420px + rotazione ±7° (la rotazione converge 4f più tardi)
- Durante il movimento degli scheletri si applica un motion blur direzionale in base alla velocità reale (px/fotogramma)
  (`SpeedBlur` ×0.32, tetto 18px), pari a 0 da fermi
- 19 blocchi di testo partono in sequenza dal fotogramma 58 al 114: per primo il titolone serif da 112px (58/66),
  poi navigazione, eyebrow, frase di spiegazione, testo del pulsante (76–95), numeri delle metriche (96–102), e per ultime le piccole annotazioni mono (104–114)
- 3D carattere per carattere: ogni carattere ha un seme casuale deterministico con
  `dx ±260px / dy ±200px / dz −200→−760 / rotateX ±170° / rotateY ±190° /
  rotateZ ±120°`, tramite `perspective(900px) translate3d + rotateX/Y/Z`,
  ogni carattere si posa in 16f con `EASE.snappy`; in volo si applica un blur di profondità di campo in base alla distanza dal fuoco; quando `a>=1` il transform viene impostato direttamente a `none`
- L'intervallo tra i caratteri di un blocco si adatta: `step = clamp((128 − start − 16)/numero di caratteri, 0.35, 1.6)` fotogrammi
  — garantisce che, qualunque sia la lunghezza del blocco, tutto sia posato prima di f128; nella coda restano 40f in cui l'intera pagina sta ferma e «respira» (zoom-in lentissimo dell'1.5%)
- Il tocco di «versione definitiva» dopo l'assestamento: la CTA passa dal solo contorno a un riempimento pieno dorato, come se prendesse corrente (118–132); l'immagine pellicola viene ripulita da una linea verticale dorata
  che trasforma il grigio log in un video finito dai toni caldi (124–146); i punti di controllo dei tre color wheel passano in sincrono dalla posizione neutra a quella con dominante di colore
- Tutta la casualità deriva da `rand(i) = frac(sin(i*127.1 + 311.7) * 43758.5453)`,
  deterministica e compatibile con il seek

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| Tempistica scheletri | 10 elementi, fotogrammi di partenza 6→44 (intervallo 4–5f) | la fase scheletro occupa il primo 30%; se la comprimi sotto i 20f si impasta con la fase del testo |
| Ingresso degli scheletri | overshoot, 16f, spostamento 120–420px + ±7° | stessa tecnica di `scanline-assemble-flyin`, senza la linea di scansione l'ordine si legge dalla tempistica |
| Scia degli scheletri | motion blur direzionale, ×0.32 sulla velocità, tetto 18px | compare solo nei tratti veloci; un blur fisso si legge come fuori fuoco |
| Punto di stacco tra le due fasi | scheletri a posto (f50) → testo che parte (f58), 8f di pausa, nello stesso tempo la guida sfuma | senza questo mezzo battito lo spettatore non capisce che «questo è il secondo passo» |
| Partenza del testo | titolone 58/66, piccole annotazioni 104→114 | il testo grande deve posarsi per primo per leggibilità: se si posa prima quello piccolo, lo spettatore va a leggere quello |
| Spostamento per carattere | dx ±260 / dy ±200 / dz −200→−760 | dz è il motore del «viene da lontano»; con solo dx/dy diventa una dispersione piana |
| Rotazione per carattere | rotateX/Y/Z ciascuno ±120°–190° | solo con angoli ampi si ha la sensazione di «volare rotolando»; ±30° sembra solo un tremolio |
| perspective | 900px (scritta nel transform di ogni singolo carattere) | 600px su un testo da 112px deforma troppo; oltre 1400px l'effetto 3D quasi sparisce |
| Intervallo tra i caratteri | clamp((128−start−16)/n, 0.35, 1.6) fotogrammi | il tetto di 1.6f è la velocità minima a cui i caratteri restano distinguibili uno a uno |
| Azzeramento a fine corsa | a>=1 → transform:'none' | senza azzeramento restano 19 layer di composizione e nei video lunghi cadono i fotogrammi |

## Insidie note
- Gli span dei caratteri seguono il normale flusso di impaginazione (`display:inline-block`) e l'animazione muove solo il transform —
  non posizionare i caratteri in assoluto uno per uno: cambiando il testo salta tutto
- Lo spazio va inserito esplicitamente come spazio non separabile (nel codice si usa `ch === ' ' ? '\u00a0' : ch`),
  altrimenti lo span inline-block vuoto ha larghezza zero e la spaziatura tra le parole sparisce
- `start` è un elenco di 19 valori scritti a mano: quando cambi il testo (soprattutto se il numero di caratteri cambia molto) controlla
  che l'ultimo blocco si posi ancora prima di f128; `step` garantisce solo l'interno del blocco, non il rapporto tra blocchi
- Il contenuto è la pagina di lancio di esempio di video-shotcraft (titolo / metriche / annotazioni dei color wheel): in produzione sostituiscilo con quello del progetto;
  GOLD (l'accent2 di graphite, `#e4c58a`) è lo slot del colore di accento, e il colore del testo della CTA, che passa dall'oro allo scuro mentre prende corrente, va cambiato insieme
- La differenza rispetto a `scanline-assemble-flyin` è che qui **non c'è la linea di scansione**: quella scheda
  spiega l'ordine con la linea di scansione, questa lo spiega con il doppio tempo «prima lo scheletro, poi il testo»; non vanno mescolate

## Implementazione di riferimento
demos/effects/assemble-then-type-flyin/
(AssembleThenTypeFlyin.tsx)
