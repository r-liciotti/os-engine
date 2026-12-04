---
name: integration-hub-map
in breve: La vecchia pagina si gira in un solo scatto rapido di 180° (lampo istantaneo dello spigolo laterale) e atterra come nuova pagina hub; cinque icone di app di integrazione compaiono con rimbalzo nello stesso fotogramma, subito dopo cinque tubi di luce arcobaleno si collegano insieme nello stesso fotogramma, e all'interno dei tubi gli impulsi di trasporto continuano a scorrere — «si volta una nuova pagina e l'ecosistema si collega tutto insieme»
quando usarla: sezioni su integrazioni/ecosistema (un prodotto collega tutto); narrazioni di rinnovo di versione (la vecchia pagina si gira nella nuova); apice funzionale con tono neon su fondo scuro
durata: anticipazione ~0.5s + rotazione rapida ~1.2s + comparsa insieme delle icone → collegamento insieme dei tubi, due battute ~0.7s + respiro del trasporto ≥1.5s; intero tratto 4.5–5s
energia: medio-alta (il giro è il punto esplosivo, il tratto di trasporto è la risonanza finale)
tag: effects
---

## Intento
Il giro è «cambiare epoca»: la vecchia pagina del documento ruota di 180° per intero e dà la nuova pagina hub — deve essere un
giro completo e non una rotazione parziale (caso di riferimento), e il gesto del giro è **rotazione rapida + decelerazione nella parte finale**, compiuto d'un fiato senza pause a tratti
(caso di riferimento «velocità costante»: quando l'utente dice velocità costante intende senza pause, non linear alla lettera; la versione con pausa a 90° sullo spigolo laterale è stata scartata). Nell'istante dello spigolo laterale si fa solo un «lampo»
(impulso di 1–3f, la versione con plateau di lungo alone è stata scartata). Il collegamento è **a due battute**: cinque icone compaiono insieme nello stesso fotogramma (prima battuta) → cinque tubi
iniziano a disegnarsi insieme nello stesso fotogramma e si collegano tutti (seconda battuta) — l'«insieme» si legge come «l'ecosistema arriva tutto in una volta»; con lo stagger,
il collegamento uno per uno si legge come trattativa una per una (due giri scartati). Una volta collegato, l'impulso luminoso dentro i tubi circola continuamente nella direzione
icona → hub: la «sensazione di trasporto» è la vita dello stato finale.

## Cuore del movimento
- Giro: rotateY 0→180°, 35f, Easing.out(cubic) (nel primo 41% del tempo compie
  l'80% dell'angolo, lunga decelerazione nella parte finale per un atterraggio morbido), scheda a due facce (fronte vecchia pagina / retro nuova pagina)
- Lampo dello spigolo laterale: ~90°, impulso bloom di 2f (0→1→0.25→0, azzerato entro 4f)
- Collegamento a due battute: le cinque icone tIcon compaiono con rimbalzo nello stesso fotogramma (assestamento del giro +3f); a +10f i cinque tubi
  tPipe iniziano a disegnarsi nello stesso fotogramma, e in 9f crescono insieme fino a illuminarsi tutti
- Impulso di trasporto: le macchie luminose dash nei tubi circolano nella direzione icona → hub (velocità ~4.6px/f,
  con le fasi dei tubi sfalsate), a collegamento completo la pagina hub respira leggermente
- Sfondo: rumore viola scuro + rettangoli neon che affiorano a fare da scenario

## Parametri
| Parametro | Valore tipico | Come si sente |
|------|--------|----------|
| Durata del giro | 35f (era 70f e fu bocciata con «ancora il doppio più veloce») | <24f non si legge la doppia faccia; la proporzione di decelerazione finale ~60% del tempo per percorrere il 20% dell'angolo |
| Curva del giro | ease-out monotona senza pause | Pause/segmenti sullo spigolo laterale scartati; anche un linear rigoroso con partenza e arresto rigidi è stato scartato — rotazione rapida e coda lenta |
| Lampo dello spigolo | impulso di 2f, azzerato in 4f | Un plateau di lungo alone è stato scartato con «basta un lampo» |
| Ritmo del collegamento | due battute: icone nello stesso fotogramma → +10f tubi nello stesso fotogramma | Il collegamento sfalsato uno per uno, due giri, è stato scartato con «compaiono insieme, poi si collegano insieme»; con un intervallo tra le due battute <6f si legge come una battuta sola |
| Crescita dei tubi | 9f tutti insieme | La versione da 18f è un po' lenta; i tubi hanno lunghezze diverse ma arrivano nello stesso fotogramma (normalizzati sulla propria len) |
| Impulso di trasporto | ciclo ~4.6px/f, fasi sfalsate | Un collegamento statico = senza «sensazione di trasporto» (caso di riferimento); con la stessa fase si legge come lampeggiamento |

## Insidie note
- La demo è stata tarata e approvata su materiale in scala di grigi/segnaposto: i parametri sono un punto di partenza per la taratura e non una versione definitiva di produzione,
  al primo uso reale vanno riverificati con il materiale vero
- La catena dei casi di riferimento sulla temporizzazione è documentata per intero: collegamento sfalsato ×2 scartato →
  tubi insieme con icone sfalsate scartato → due battute approvato. «Insieme» è l'identità ritmica di questa scheda
- Divisione dei compiti con glow-flyline-moves: quella è lo spettacolo di luce delle linee volanti stesse; questa scheda è
  la struttura narrativa giro + collegamento a due battute + trasporto, e i tubi di luce sono solo un elemento
- Divisione dei compiti con canvas-materialize-moves: quella è la materializzazione degli elementi della tela; il nucleo di questa scheda
  è il significato di cambio di generazione «la vecchia pagina si gira nella nuova»
- Implementazione della scheda a due facce: le linee orizzontali/verticali con bbox=0 fanno fallire i filtri/gradienti SVG (caso di riferimento dei tre tubi
  scomparsi), per il gradiente dei tubi usare userSpaceOnUse definito separatamente per ciascun tubo

## Implementazione di riferimento
demos/ui-entrance/integration-hub-map/
(IntegrationHubMap.tsx)
Video originale: clickup-30.mp4
