---
name: wipe-transitions
in breve: transizione con wipe geometrico — blinds-slice, persiana a strisce (12 lamelle 3D si girano sfalsate formando un'onda, e dopo il passaggio dell'onda l'intera pagina passa da A a B)
quando usarla: transizione generica in cui né la vecchia né la nuova pagina si muovono e un solo bordo geometrico spazza lo schermo compiendo il passaggio; non dipende dalla presenza di elementi adatti nella composizione, si può usare ovunque
durata: stato precedente ≥20f + wipe ~56f + chiusura ≥40f, circa 4.4s (132f)
energia: media
---

## Intento
La libreria di transizioni ha già tre famiglie: attraversamento (ci si infila), taglio nascosto (si copre il taglio), massa (la pagina è un
oggetto fisico). Questa scheda è la quarta famiglia, quella del **wipe geometrico** — né la vecchia né la nuova pagina si muovono, e un solo bordo geometrico spazza lo schermo
compiendo il passaggio; la forma del wipe è la semantica: la spazzata a strisce è «la persiana che gira lamella dopo lamella e cambia pagina». La differenza con
la variante C di shot-transitions, attraversamento della finestra (wipe con maschera di un elemento): C usa un vero elemento interno alla pagina come maschera
(dipende dalla composizione), mentre questa scheda è pura forma geometrica — la generalità è la sua collocazione. Adatta a semantiche di avanzamento orizzontale e di voltare pagina.

## Come si realizza
| Variante | Come si fa | Quando usarla |
|----|------|------|
| A blinds-slice | 12 vere lamelle 3D da 160px (pannelli a doppia faccia preserve-3d: fronte con la fetta di A, retro con la fetta di B pre-ruotata di 180°, backface hidden), che con una prospettiva condivisa di 1900px ruotano rotateY 0→180° attorno al proprio asse verticale, sfalsate a onda; quando sono in piedi di lato lasciano scoperta la scanalatura scura dietro le lamelle | Semantica di voltare pagina/avanzamento; pagine con percorso di lettura orizzontale |

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| Onda | parte a 24f, la lamella i salta a 24 + 28·(i/11)^0.78 (intervallo 3.4f→2.1f, sempre più veloce); molla fisica per lamella damping 13 / stiffness 75 (~13f fino a 180°, ricade con ≈5° di overshoot) | Solo se 4–5 lamelle ruotano contemporaneamente si legge come «onda»; con EASE.out lo sfalsamento ha un primo intervallo di 9f, e dopo la prima lamella l'attesa a vuoto fa sembrare l'onda trascinata |
| Luce sulle lamelle | la faccia che gira via dalla luce principale si scurisce con 0.5·sin θ (gradiente lungo la larghezza della lamella), la faccia che gira verso la luce principale a ~35° viene sfiorata da un highlight screen, e un sottile filo di luce di 2px sul bordo della lamella ∝ sin θ; la scanalatura scura #1d1712→#120d0a scoperta quando la lamella è di lato è la linea di confine | La scanalatura scura del vero 3D + l'illuminazione sono già di per sé la «linea luminosa» del confine del wipe, e non serve sovrapporre una cucitura SVG |
| Togliere la maschera | dopo la convergenza della molla dell'ultima lamella (|θ−180°|<0.3° per 4 fotogrammi consecutivi, nella demo ≈80f) si smontano tutte le lamelle 3D e la pagina B esce diretta | opacity 0 non vale come togliere, residui di clip-path / livelli 3D rovinano il vero fermo, e il testo nei livelli 3D è anche meno nitido di quello piano |
| Chiusura | dopo aver tolto la maschera ≈50f di assestamento (≥40f; il filo sottile dell'intestazione ridisegnato una volta, la camera da 1.02 torna a 1) | R1 |

## Insidie note
- La demo è stata tarata su materiale in scala di grigi/segnaposto — i parametri sono un punto di partenza della taratura, non la versione definitiva sul campo;
  al primo uso reale vanno riverificati con materiale vero
- Il confine del wipe deve avere una linea luminosa/highlight — un wipe senza linea luminosa si legge come transizione di PowerPoint, è il punto decisivo;
  questa variante usa come confine la scanalatura scura scoperta dalle lamelle di lato + il sottile filo di luce sul bordo delle lamelle
- Il wipe geometrico al massimo 2 volte in tutto il video, non usarlo di seguito nello stesso video (due «bordi che spazzano» si leggono come effetto da template)
- Togliere la maschera va fatto aspettando la convergenza della molla dell'ultima lamella (≈80f), smontare anche solo un fotogramma prima è un salto di posizione delle lamelle che smaschera
- Le due pagine devono avere un forte contrasto (demo: carta bianco caldo contro pagina intera rosso vermiglio; le due pagine sono due pagine consecutive di una pubblicazione di video-shotcraft, con intestazione col marchio video-shotcraft,
  parola gigante «Frame.» → «Craft.»), e la griglia dell'impaginato è meglio se è isomorfa alla larghezza delle lamelle (12 colonne × 160px) — con due pagine della stessa famiglia di colore, girando si vede solo la scanalatura scura
- Vignettatura / grana si disegnano una sola volta nel livello più esterno, senza disegnarle in ogni pagina (ogni fetta di lamella porterebbe una propria porzione di vignettatura, che si smaschera nelle giunzioni tra lamelle)

## Implementazione di riferimento
demos/transition/wipe-transitions/
(BlindsSlice.tsx)
