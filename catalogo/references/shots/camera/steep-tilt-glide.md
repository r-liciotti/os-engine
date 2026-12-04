---
name: steep-tilt-glide
in breve: a camera fissa, la pagina in piedi si erge di lato con una forte prospettiva di 60° (vicina a destra, lontana a sinistra) e scorre da sola lungo il proprio asse orizzontale 3D sfiorando la camera (si muove l'oggetto, non la camera); lo scorrimento ha immagini fantasma di velocità, testi e componenti atterrano dall'aria, e la scena si rivela dal buio alla luce
quando usarla: giro spettacolare di UI con pagine lunghe/più blocchi (il contenuto scorre davanti a una camera fissa); tono scuro con neon; la posizione di camera «radente» complementare alla scheda del movimento rasente alla superficie
durata: 4s (120f) in una singola inquadratura; più la pagina è larga, più si può allungare
energia: medio-alta (virtuosismo prospettico + movimento continuo, ma il ritmo è regolare)
tag: ui-entrance
---

## Intento
Mettere la pagina in piedi come un muro obliquo: la camera è inchiodata, la forte prospettiva di 60° porta il bordo destro in faccia e fa sparire il bordo sinistro nel punto di fuga, e la pagina scorre da sola in orizzontale lungo il proprio piano — il contenuto sfila uno dopo l'altro come i vagoni di un treno. Il punto decisivo è **si muove l'oggetto, non la camera**: perspective/origin/rotY sono costanti per tutto il tempo, l'unica grandezza che si muove è il translateX locale della pagina — nel momento in cui la camera si muove, la semantica diventa virtuosismo di camera, mentre qui la scena è «la pagina che si mostra da sola». L'angolo è stato convergente in tre round fino a un preciso 60° (-45° «non va» → -53° «ancora un po' di più» → -60° scelto).

## Cuore del movimento
- Costanti della camera: perspective 1100, origin 30% 58%, rotateY(-60°)+
  rotateZ(-2°), transformOrigin left top, nemmeno un numero cambia per tutto il tempo
- Pagina: pannello extra-largo (6200×2400@coordinate del contenuto), scorre lungo l'asse X locale da +60 a -4100,
  bezier(0.3,0.12,0.72,0.9) — partenza morbida e poi velocità quasi uniforme, la pendenza nel tratto finale
  non si azzera (nessun arresto morto di assestamento)
- Immagini fantasma di velocità: strati di scia = riproiezione della posizione locale in istanti passati (tre strati a f-1.6/-3.2/-4.8, con peso decrescente),
  opacità ∝ velocità di scorrimento (più veloce, fantasma più denso)
- Atterraggio dall'aria: gli elementi della pagina FloatWrap fluttuano 230–280px con un'ombra morbida della stessa forma, e atterrano
  sfalsati secondo l'avanzamento dello scorrimento (grammatica del giro)
- Rivelazione alla luce: il pannello iniziale è oscurato a 0.7, ~1.4s per arrivare alla piena luminosità; sul bordo sinistro un'ombra a gradiente in più si ritira insieme

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| Angolo di inclinazione | rotateY **-60°** (valore preciso fissato dall'utente) | -45° è stato bocciato come «angolo sbagliato», -53° «ancora un po' di più»; oltre -70° il contenuto non si legge |
| Modello di movimento | camera tutta costante, pagina che si sposta da sola | **punto decisivo** — la versione con camera che scorre lateralmente è stata bocciata: «la camera è fissa, è la pagina stessa che si muove lungo il piano orizzontale del proprio spazio 3D» |
| Curva di scorrimento | bezier con pendenza finale non nulla | l'arresto morto a metà è stato scoperto (rifacimento v4); tutta linear perde il «respiro» di partenza |
| Fantasma | opacità ∝ velocità, tre strati a f-1.6/-3.2/-4.8 | un fantasma costante si legge come un glitch da immagine doppia |
| Larghezza della pagina | contenuto ≥3 schermate | troppo stretta, lo scorrimento finisce in due secondi e non regge un'inquadratura |
| Atterraggio dall'aria | sfalsato (grammatica del giro) + ombra che segue l'altezza | per il caso di riferimento semantico vedi la famiglia di tre schede graze-face-tour/orbit-drop |

## Insidie note
- La demo è stata calibrata e approvata su scala di grigi/materiale segnaposto — i parametri sono un punto di partenza per la regolazione, non una versione definitiva da produzione reale; al primo uso sul campo vanno riverificati con materiale reale
- Caso di riferimento sull'angolo: l'angolo prospettico è l'identità di questa scheda, nella regolazione fine sul campo l'intervallo consigliato è 55–65°, uscire da questo intervallo equivale a cambiare tecnica
- Divisione dei compiti con graze-face-tour: in quella la camera si muove (percorso radente) e la pagina è ferma; in questa la camera è ferma e la pagina si muove. Nella stessa sezione se ne sceglie una
- Una pagina extra-larga costa molto da disegnare a mano; sul campo si può usare un vero screenshot lungo al suo posto (la logica dello scorrimento non cambia)

## Implementazione di riferimento
demos/camera/steep-tilt-glide/
(SteepTiltGlide.tsx)
Video originale: clickup-30.mp4
