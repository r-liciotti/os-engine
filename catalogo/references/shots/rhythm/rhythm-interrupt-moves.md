---
name: rhythm-interrupt-moves
in breve: interrompere il ritmo — jump-cut-punch-in, spinta con salti di taglio a tre livelli: la stessa composizione ingrandita tre volte con salti netti senza interpolazione, avvicinandosi a gradini al bersaglio
quando usarla: usare l'«interruzione della continuità» stessa come metronomo: spinta a scatti (A); complementare a beat-cut-moves (disposizione dei punti di taglio)
durata: A 135f ≈4.5s
energia: A media
---

## Intento
Le schede di ritmo della libreria riguardano tutte «come tagliare, quanto fitto tagliare»; questa riguarda **come interrompere** — lo spettatore si aspetta continuità, tu preferisci interrompere, e il modo di interrompere è espressione: A è l'interruzione spaziale — la stessa composizione ingrandita con tre salti senza interpolazione (1x→1.6x→2.6x), lo scatto del jump cut di Godard, con un comando «guarda qui, più vicino, è questo» più forte di una spinta continua. Adatta a imporre la messa a fuoco su un indicatore.

## Scelta tra le varianti
| Variante | Come si fa | Quando usarla |
|----|------|------|
| A jump-cut-punch-in | transform-origin inchiodato al centro del bersaglio, salto a gradini di scale in tre livelli (zero interpolazione), a ogni salto un impulso di scurimento di 2f come tick | avvicinamento a gradini all'indicatore chiave; sguardo fisso in stile documentario |

## Parametri
| Parametro | Valore tipico | Come regolarlo |
|------|------|------|
| Marce del salto (A) | 1.0→1.6→2.6, ciascuna con hold ≥35f | con differenza tra marce <1.5× si legge come un'immagine che trema per un attimo |
| Tick (A) | dal fotogramma del salto, impulso brightness 0.92 a tutta immagine per 2f | un jump cut senza tick si legge come un fotogramma perso |
| Chiusura | ultima marcia ≥45f di vera immobilità | per i passaggi basati sull'interruzione, l'hold successivo si dà di nuovo e per intero |

## Insidie note
- La demo è stata tarata su materiale in scala di grigi / segnaposto: i parametri sono un punto di partenza, non la versione definitiva; al primo uso reale vanno riverificati con materiale vero
- Come speed-ramp-freeze, anche questa agisce sull'«asse del tempo»: in una stessa inquadratura può esserci un solo manipolatore del tempo
- Le tre composizioni devono avere lo stesso origin (centro del bersaglio inchiodato) — ricomporre a ogni marcia significa avere tre inquadrature, non un jump cut
- Forte dipendenza dal suono: un tick a ogni salto (sound-design §4.5)

## Implementazione di riferimento
demos/rhythm/rhythm-interrupt-moves/
(JumpCutPunchIn.tsx)
