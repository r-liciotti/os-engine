---
name: chip-grid-single-select-blackout
in breve: cinque chip di opzione compaiono in dissolvenza uno alla volta, disposti 3+2 al centro; nel fotogramma della selezione si inserisce prima un fotogramma di blocco di pressione grigio, poi in pochi fotogrammi lo sfondo diventa nero inchiostro, il testo diventa bianco e il chip fa un rimbalzo leggerissimo 1→1.04→1, mentre gli altri chip sfumano al 18% ma con la posizione bloccata; poi le opzioni restanti vanno a zero, il chip nero sale restringendosi e sotto sale il prezzo di riepilogo
quando usarla: dimostrazioni interattive di scelta singola / piano / livello; inquadrature causali del tipo «cosa succede dopo che l'ho scelto»; catene di calcolo di prezzo/parametri
durata: circa 5.5s (165f@30fps)
energia: medio-bassa (l'unico picco è quel fotogramma di lampo grigio, tutto il resto è un ritirarsi)
---

## Intento
Un fotogramma di lampo grigio + tre fotogrammi di inversione al nero significano separare in scena i due stati di una UI reale, `:active → :selected`. Lo spettatore vede «il dito che preme» e poi «il sistema che conferma», non una sola sfumatura. Gli altri chip scendono al 18% ma **la posizione non si muove mai**: se si riordinassero, lo spettatore penserebbe che la pagina si è ricaricata e la semantica di «scelta singola» andrebbe persa.

## Cuore del movimento
- 5 chip disposti in 2 righe 3+2 centrate (1080p nativo: altezza 96, raggio degli angoli 48, gap 22, testo a 36px, larghezze fisse 346/364/476/236/330); a partire da 8f salgono con intervallo di 3f in snappy; prima arrivano il sopratitolo e la domanda a 84px
- Il cursore dal basso a destra, in 26–54f, si sposta con un arco swift sul chip bersaglio (anticipazione causale), a 56f preme
- **1 fotogramma di lampo di pressione grigio**: solo il fotogramma FS=56, un overlay `rgba(120,128,146,.5)`
- **Inversione al nero**: da 57 a 62f linear (5 fotogrammi) porta lo sfondo da bianco a nero inchiostro `#0b1020`, il bordo e il testo da inchiostro a bianco, e nello stesso tempo la ✓ cresce da larghezza 0
- **Rimbalzo di pressione**: `sc = 1 + sin(pr·π)*0.04`, con pr che va da 57 a 66f — il seno garantisce che inizio e fine tornino esattamente a 1
- **Declassamento delle altre opzioni**: da 57 a 66f outQuad porta l'opacity al 18%, `transform` resta sempre `none`
- Luce del protagonista: dopo l'inversione al nero, sotto il chip si accende un leggerissimo alone di atterraggio blu cobalto (solo una volta, solo per il protagonista), l'ombra diventa più scura e più ampia con il sollevamento
- **Chiusura**: da 101f (≈1.5s dopo la selezione) le altre opzioni vanno a zero in 9f; il chip nero sale in 18f smooth fino a y=330, scale→0.88, e torna orizzontalmente sulla linea mediana (geometria calcolata dalle larghezze fisse, non misurata a runtime); nello stesso tempo la domanda sale e sfuma per far posto
- Riepilogo: a 108f sale il prezzo originale $42.00 → a 118f una linea lo barra e lo fa scolorire in grigio → da 116f il prezzo attuale $34.44 sale carattere per carattere (180px)
  → a 128f la «Save 18% · billed $413.28 yearly» blu cobalto compare con overshoot; hold 134–165f

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| ingresso | da 8f, intervallo 3f, ciascuno 16f snappy | I 5 chip si dispongono entro 1s, lasciando il tempo alla fase di selezione |
| momento della selezione | FS = 56f (circa 1/3 del video) | La parte iniziale serve a leggere la domanda, quella finale a vedere il risultato; prima di 40f lo spettatore non ha ancora finito di leggere le opzioni |
| lampo grigio | 1 fotogramma, rgba(120,128,146,.5) | **Un solo fotogramma**: con 2 o più si legge come un highlight di hover e non come una pressione |
| inversione al nero | da 57 a 62f linear (5f) | linear è voluto: con un ease il «diventare nero» avrebbe un processo percepibile, troppo morbido |
| rimbalzo di pressione | 1 + sin(pr·π)·0.04, in 9f | 0.04 è leggerissimo; a 0.1 diventa un pulsante che rimbalza e ruba la scena |
| declassamento delle altre opzioni | scende al 18%, posizione transform:none | **La posizione bloccata è il punto vitale**: al 18% ma ancora al suo posto si legge come «non selezionato» e non come «scomparso» |
| momento della chiusura | da 101f (≈1.5s dopo la selezione), 18f smooth in-out | 1.5s è la permanenza minima per far vedere bene lo stato di selezione; ridotta a 0.5s sembra frettoloso |
| salita e restringimento | fino a y=330, scale→0.88, con ritorno sulla linea mediana in orizzontale | Senza il ritorno sulla linea mediana, dopo la salita finisce spostato a sinistra e si legge come «trascinato via»; riducendo oltre 0.85 il testo scende sotto 32px |
| ordine del riepilogo | prezzo originale → barratura → prezzo attuale → capsula del risparmio, intervallo 8–10f | Prima si dà il vecchio prezzo e poi lo si barra, così lo spettatore legge la causalità del «è diventato più economico» |

## Insidie note
- Lo spostamento sulla linea mediana del chip selezionato si calcola dalla larghezza fissa dei chip (senza misurare offsetWidth a runtime) — quando cambi il testo aggiorna anche la tabella delle larghezze,
  altrimenti il testo trabocca o, dopo la salita, si allontana dalla linea mediana
- Il `transform` degli altri chip va scritto esplicitamente `'none'`, non ci si può affidare al riordino automatico del flex, altrimenti quando le opzioni vanno a zero scivolano in orizzontale
- Contenuto segnaposto: i nomi delle 5 opzioni di ciclo di fatturazione (Annual billing … Nonprofit rate) + il riepilogo «$42.00 → $34.44/mo, Save 18%»,
  in produzione vanno sostituiti tutti; nomi di opzione troppo lunghi fanno saltare la larghezza fissa (la terza, "Two-year commitment", è un test di stress con nome lungo)

## Implementazione di riferimento
demos/interaction/chip-grid-single-select-blackout/
(ChipGridSingleSelectBlackout.tsx)
