---
name: glow-flyline-moves
in breve: macchie di luce e linee di volo su scena scura, tre varianti — glow-orb-ambient rumore di fondo di macchie di luce, flyline-arc collegamento con linea di volo, orb-flyline-relay combinazione con risonanza nello stesso fotogramma
quando usarla: atmosfera e narrazione dei dati nell'unico segmento su scena scura del video: A per stendere il rumore di fondo, B per raccontare il flusso dei dati, C quando lo sfondo deve rispondere al primo piano; sapore del sito di Linear
durata: A 170f (~5.7s) / B 140f (~4.7s) / C 165f (5.5s)
energia: A bassa (livello di rumore di fondo) / B media / C medio-alta
tag: data
---

## Intento
È la prima scheda della libreria che vive interamente su **scena scura**. Il caso di riferimento «sullo sfondo bianco l'illuminazione non si vede», letto al contrario, dice:
per giocare con la luce, vai prima su scena scura. A è il respiro dello spazio — su fondo scuro tre grandi macchie di luce derivano in modo organico, passano
dietro la card centrale di vetro smerigliato, il colore filtra attraverso il vetro e tinge la superficie della card, il bordo della card si illumina quando la macchia più vicina si avvicina,
lo sfondo non è più morto; B è il verbo dei dati — un arco luminoso «colpisce» dalla card A alla card B,
il punto luminoso in testa fa da apripista con una coda di luce che sfuma, nel punto di arrivo il contorno pulsa e si accende, e il collegamento tra metriche per la prima volta ha una direzione; C è la saldatura di A+B — nel fotogramma di arrivo della linea di volo la macchia di luce vicina si intensifica nello stesso fotogramma per un battito,
il livello atmosfera e il livello evento **risuonano nello stesso fotogramma**, si rispondono a vicenda invece di recitare ciascuno per sé (il punto vitale della combinazione: se separi il fotogramma di risonanza
degenera in due card affiancate).

## Scelta tra le 3 varianti
| Variante | Come si realizza | Quando usarla |
|----|------|------|
| A glow-orb-ambient | tre macchie di luce da 760–1200px con gradienti radiali a più stadi (sovrapposizione screen, senza blur in tempo reale), deriva a doppia sinusoide; una card di vetro smerigliato centrale 1100×600 (blur del backdrop + saturazione aumentata) fa trasparire il colore delle macchie; il bagliore del bordo della card è pilotato dal max pesato in base alla distanza della macchia [240,760]px→[1,0] + luce di contorno direzionale verso la macchia dominante | stendere il fondo nei segmenti su scena scura; sensazione di card che respira |
| B flyline-arc | dashboard su scena scura oscurato come fondo, bezier tracciata a mano da centro card a centro card campionata in 100 segmenti, cresce in 22f out-cubic; testa luminosa + coda di cometa montate in modo condizionale come apripista, l'opacity dei segmenti sfuma in base alla distanza dalla testa, all'arrivo in 10f si uniforma; l'ancora di partenza si accende, il nodo di arrivo resta fisso; il contorno della card di arrivo pulsa + anello d'urto, può passare il testimone | flusso dei dati/collegamento tra metriche; narrazione con dashboard |
| C orb-flyline-relay | saldatura A+B: tre nodi di vetro, ciascuno con una macchia di luce dietro, il surge della macchia e l'accensione del nodo condividono la costante del fotogramma di arrivo, si intensifica a 1+1.6×surge e si ingrandisce del 12%, sale in 5f e si dissolve in 15f; dopo l'arrivo la linea di volo si dissolve in una sottile linea tratteggiata di puntini | segmento di forte luminosità su scena scura; chiusura a staffetta su tre tappe |

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| Macchie di A | turchese / blu oceano profondo / corallo, picchi 0.55/0.5/0.42; ampiezza di deriva 280–300px, periodi 96–150f incrociati e diversi | una deriva con lo stesso periodo si legge come oscillazione d'insieme e non come «organica» |
| Card di vetro di A | backdrop blur 44px + saturate 1.5; gli antenati non devono avere filter / opacity<1 | quando un antenato diventa backdrop root nel vetro non si vedono le macchie (la dissolvenza d'ingresso va messa sul layer di vetro stesso) |
| Bagliore del bordo della card di A | box-shadow 0→90px nel colore della macchia dominante 0.32 + luce di contorno a gradiente direzionale da 1.5px | senza bagliore, macchie e card non si «riconoscono» |
| Convergenza di A | convergenza out-sine in 115–145f fino al congelamento (ampiezza 60/π, pendenza iniziale = 1 velocità continua), negli ultimi 25f vera immobilità | un arresto secco di un fotogramma si legge come blocco; solo la convergenza con easing dà una vera immobilità |
| Corpo della linea di B | versione scena scura (demo): nucleo bianco da 3.5px a segmenti butt + due layer di bagliore indaco da 7px/18px; versione fondo chiaro: linea bianca 4.5px + base scura da 9px | su fondo chiaro la linea bianca senza base sparisce direttamente (caso di riferimento); usando terminazioni arrotondate per i segmenti si ottiene un effetto collana di perle nella coda che sfuma |
| Testa luminosa di B | punto bianco r7 + alone r40 + coda di cometa a 9 punti, montata in modo condizionale solo durante la crescita | opacity a 0 non vale come togliere la maschera, non si arriva mai a una vera immobilità |
| Impulso di B | espansione del contorno out-cubic 6f / dissolvenza 12f fino a un residuo di 0.25; versione scena scura con schiarimento (contorno nel colore di accento + bagliore esterno + schiarimento leggerissimo della superficie della card) + anello d'urto 14f; dopo f86 tutto fermo | sul fondo bianco vietato schiarire — la versione su fondo chiaro usa al suo posto una maschera di scurimento 0.16 |
| Risonanza di C | il surge parte nello stesso fotogramma di arrivo (stessa costante LIT_B / LIT_C); il nodo in 8f arriva a 1 + residuo dell'impulso del contorno 0.35 + anello d'urto 20f | uno sfasamento di oltre 2f fa sì che la risonanza non si legga come «risposta» |
| Linea temporale di C | l'azione finisce prima di f98, le macchie convergono e si congelano in 110–140f, negli ultimi 25f vera immobilità | il livello atmosfera si congela per ultimo, il livello eventi si chiude per primo |

## Insidie note
- La demo è stata tarata su materiale in scala di grigi/segnaposto — i parametri sono un punto di partenza della taratura e non la versione definitiva per la produzione,
  la prima volta in produzione vanno ricontrollati su materiale reale
- Passare dal segmento su scena scura al visual principale chiaro tipo carta e inchiostro ha un costo alto — nel video al massimo 1 segmento su scena scura, per entrare e uscire
  usa la famiglia di tagli nascosti di shot-transitions come cuscinetto, non fare un taglio netto tra chiaro e scuro
- La parte finale della deriva delle macchie **deve** convergere con easing fino all'immobilità prima di congelarsi — una deriva a velocità costante bloccata direttamente con clamp
  è una frenata brusca visibile (caso di riferimento della convergenza out-sine della variante A)
- Versione con i colori di brand in produzione: le macchie usano una coppia di colori di brand (per esempio blu e viola), i parametri in scala di grigi garantiscono solo i rapporti di luminosità,
  il contrasto di tinta va ritarato
- Con ≥3 linee a staffetta in B passa a C — linee di volo che colpiscono di seguito si leggono come template da maxischermo, solo la risonanza dà il senso dell'autore
- Suono: B/C a ogni punto di arrivo un leggero colpetto, A senza suono (sound-design §4.5)

## Implementazione di riferimento
demos/effects/glow-flyline-moves/
(FlylineArc.tsx / GlowOrbAmbient.tsx / OrbFlylineRelay.tsx)
