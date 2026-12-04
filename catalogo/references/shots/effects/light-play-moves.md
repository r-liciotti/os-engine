---
name: light-play-moves
in breve: effetti di luce, due varianti — spotlight-sweep un faro che spazza il testo, sheen un riflesso di luce che passa su un punto solo
quando usarla: usare la luce come un altro tipo di pennellata (spazzare/strofinare): rivelazione di un titolo su scena scura (A), incoronazione della card protagonista (B)
durata: A 170f ~5.7s / B 150f ~5s
energia: A media / B bassa
tag: typography
---

## Intento
Nella libreria la «luce» è stata a lungo solo la tecnica puntuale spotlight-hero-card; queste due varianti fanno della luce
un sistema, con due pennellate e due compiti: A è **spazzare** — su scena scura un titolo quasi invisibile viene acceso da un cono
di luce che oscilla, dove arriva la luce si accende, la differenza da spotlight-hero-card è che quella illumina una card,
questa spazza il testo; B è **strofinare** — su una card protagonista in inchiostro scuro una fascia di luce a 45° passa lentamente una volta sola, tagliata
dagli angoli arrotondati, un'incoronazione silenziosa.
Tutto su fondo scuro o protagonista scuro — **sul fondo bianco l'illuminazione non si vede** (caso di riferimento) ed è la base di questa intera scheda.

## Scelta tra le 2 varianti
| Variante | Come si realizza | Quando usarla |
|----|------|------|
| A spotlight-sweep | doppio layer con lo stesso testo: versione scura a 0.07 sempre presente, versione chiara con radial mask che segue la macchia di luce, il faro a pendolo fa due mezze oscillazioni di andata e ritorno e si ferma smorzato al centro, l'iris si apre e tutto si accende fissandosi (titolo della demo «Craft the shot.», chiuso sul wordmark video-shotcraft) | apertura con rivelazione di un grande titolo su scena scura |
| B sheen-sweep | una card in inchiostro scuro (demo: card di metallo nero titanio, con il marchio monocromo e il wordmark video-shotcraft incisi) mentre si volge verso la sorgente di luce, una fascia di luce a 115° passa una volta sola, overflow hidden taglia gli angoli arrotondati | un'incoronazione nel tratto fermo della card protagonista |

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| Contrasto di A | versione scura 0.07 vs tutto acceso 1.0; la demo ha testo serif bianco caldo #f8efe2 su un sipario di velluto nero vinaccia (#1a0a0d→#070203), anche il sipario stesso è illuminato solo dentro la macchia di luce | il contrasto è tutta la variante; con la versione scura >0.15 non c'è più «l'accensione» |
| Macchia di luce di A | ellipse 360px (nucleo duro + lungo bordo morbido), pendolo: x = 960+600·sin θ·env, θ parte da −π/2 (all'estrema sinistra), periodo 50f, percorre 2.25 periodi fino a f121; y segue un arco concavo (centro più basso di 44px); env dopo la prima andata e ritorno con smooth scende a 0, x e velocità si azzerano insieme a f121 (un sin puro frenerebbe di colpo al centro dove è più veloce); all'accensione, in 4–10f, due lampeggi di preriscaldamento del filamento di tungsteno | f121–141 l'iris si apre 360→1080px tutto acceso (out-cubic), il cono di luce si riduce linearmente a una morbida luce dall'alto (caso di riferimento sul disaccoppiamento tra diffusione/dissolvenza) |
| Fascia di luce di B | larghezza 2× la larghezza della card, gradiente a 115°: ampia luce morbida 0.14 + stretto nucleo luminoso 0.5 (bianco caldo, screen), passa una volta con swift in 58–90f; nello stesso tratto la card rotateY 21°→14° (volgersi verso la sorgente = motivazione fisica del passaggio di luce); le texture a filamenti sotto la fascia e la copia chiara delle lettere incise vengono rivelate dalla stessa maschera | il nucleo 0.5 sul nero titanio suona abbastanza forte senza impastare; clamp bidirezionale + montaggio condizionale garantiscono un solo passaggio |
| Rimozione della maschera | il passaggio di luce (B) viene montato in modo condizionale e smontato appena finito; il cono di luce di A si riduce a una morbida luce dall'alto sempre presente | i layer a opacity 0 rimasti vengono comunque composti a ogni fotogramma — i layer di effetti luce non usati vanno smontati direttamente |
| Chiusura | A ~30f / B ~55f di hold; nel tratto di hold resta solo un movimento lentissimo (A pulviscolo e respiro della luce dall'alto, B la card ruota ancora rotateY di 1.5°) | niente tremolio da camera a mano (Q3) |

## Insidie note
- La demo è stata tarata su materiale in scala di grigi/segnaposto — i parametri sono un punto di partenza della taratura e non la versione definitiva per la produzione,
  la prima volta in produzione vanno ricontrollati su materiale reale
- **In tutto il video gli effetti di luce sono al massimo 2** — la luce è la tecnica che si svaluta più in fretta, far lampeggiare ogni card
  equivale a un template economico
- La variante B è passata dopo un nuovo tentativo con standard alto: la vecchia bocciatura (caso di riferimento del 2026-07-13) riguardava un'implementazione di allora
  poco bella, non l'impraticabilità della strada; i quattro vincoli = punto singolo + protagonista + taglio con angoli arrotondati + un solo passaggio, violandone uno qualsiasi
  si torna nella zona della bocciatura
- Il fondo scuro è la base: entrambe le varianti dipendono interamente da fondo scuro/protagonista scuro, fare effetti di luce su fondo bianco significa saltare direttamente questa scheda
- A e spotlight-hero-card nello stesso video: ne va scelta una sola, sono entrambe il linguaggio del «faro»

## Implementazione di riferimento
demos/effects/light-play-moves/
(SheenSweepRetry.tsx / SpotlightSweepReveal.tsx)
