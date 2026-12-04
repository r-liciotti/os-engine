---
name: glass-pill-dictation-typing
in breve: una capsula di vetro a larghezza fissa compare ingrandita di circa 1.25 volte e si assesta lentamente al suo posto, con all'interno uno strato di luce calda del colore d'accento che sfuma da tenue a sinistra a intensa a destra; il cursore parte per primo, poi la frase dettata viene digitata a velocità costante, e la luce (insieme alla luce ambientale dietro la capsula) si ritira gradualmente con l'avanzare della digitazione, chiudendo con una barra di vetro smerigliato neutra
quando usarla: ingresso di un campo di input vocale/AI; inquadratura di suggerimento interattivo «parlagli»; un momento di quiete tra due sezioni ad alta energia
durata: circa 3.3s (100f@30fps)
energia: bassa (il momento più silenzioso di tutto il video, si ritira soltanto la luce)
---

## Intento
Con «la luce che si spegne mentre si scrive» si racconta una cosa molto piccola: in attesa brilla (ti aspetta), appena cominci a parlare cede la luce al testo. In 3.3s si fanno solo tre cose — compare, si digita, la luce si ritira. Qualsiasi azione in più (rimbalzi, cambi di colore, animazione delle icone) toglie a questo momento la sua natura di pausa.

## Cuore del movimento
- Capsula 1240×132, raggio degli angoli 66, `padding: 0 20px 0 58px`, **larghezza fissa** (non si allarga né si restringe con la digitazione);
  testo dettato a 56px, a destra un pulsante circolare di onda sonora da 92px
- Ingresso `scale 1.25→1`, snappy (ease-out forte) 20f; l'opacity è piena già nei primi 2f — prima «c'è», poi si assesta;
  nei 14f prima dell'assestamento un blur di profondità da 6px→0 (la fase ingrandita si legge come «più vicino alla camera»)
- Materiale: `backdrop-filter: blur(26px) saturate(1.3)` vero smerigliato (i punti luce caldi dietro vengono sfumati), 
  gradiente di volume bianco chiaro in alto e scuro in basso + bordo bianco 1.5px + linea di highlight sul bordo superiore sfumata alle due estremità + bordo scuro interno sul fondo + due strati di ombra calda di appoggio
- Luce d'accento incorporata: `linear-gradient(90deg, α0 → α.18 @38% → α.62 @78% → albicocca α.95 @100%)`, tenue a sinistra e intensa a destra,
  più, nell'angolo in basso a destra, un highlight in screen — la luce sta **dentro** la capsula
- Digitazione: il cursore parte per primo a f2, i caratteri da f8 a velocità costante di 2f per carattere fino a completare 28 caratteri; il cursore viene tolto a f66–74
- Spegnimento della luce `g = 1 − smooth(f10→f72)`, nella stessa finestra della digitazione; `g` guida contemporaneamente quattro punti: il gradiente interno della capsula, il «sole» caldo dietro la capsula,
  il riflesso sul pavimento sotto la capsula, il pulsante dell'onda sonora (pieno caldo → contorno neutro), alone esterno `60g px`
- Le 5 barre verticali dell'onda sonora hanno altezza di base `[30,16,24,13,20]` (alte a sinistra, basse a destra), con sopra un respiro leggerissimo `±2.4·sin(f·0.5 + i·1.7)`

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| larghezza fissa della capsula | 1240px (≈1.8 volte la larghezza dell'intera frase) | **La larghezza fissa è la chiave**: se si allarga e si restringe con il testo si legge come un chip e non come una barra di input |
| scala d'ingresso | scale 1.25→1, snappy 20f | 1.25 è la misura di «ricaduta dal davanti allo spettatore»; con 1.5 diventa un popup pop |
| temporizzazione opacity | salta a pieno nei primi 2f (prima dell'assestamento della scala) | Con dissolvenza sincrona sembrerebbe «comparire gradualmente» e perderebbe quel leggero senso di concretezza |
| luce incorporata | 90deg, 0 → .18@38% → .62@78% → .95@100% | La luce deve stare dentro la capsula; trasformata in glow esterno diventa «in attesa di notifica» e non «in attesa di input» |
| digitazione | 28 caratteri, da f8 a velocità costante di 2f per carattere | Con un ease si legge come «qualcuno che esita»; la dettatura è a velocità costante |
| spegnimento della luce | 1 → 0, f10→f72 smooth | Nella stessa finestra della digitazione è l'unica causalità del video: la luce cede il posto al testo |
| la luce ambientale segue | luce calda dietro 0.15+0.6g, riflesso sul pavimento 0.22g | Se si spegne solo la capsula e l'ambiente resta uguale, su sfondo chiaro il «ritirarsi della luce» non si legge |
| barre dell'onda sonora | 5 barre, ±2.4px | Con ampiezza 6px diventa lo stato attivo «sta registrando», in contraddizione con «in attesa» |
| cursore | parte a f2, tolto a f66–74 | Il cursore che compare prima del testo è il segnale «il campo di input è pronto» |

## Insidie note
- backdrop-filter sfuma solo i livelli **dietro** di sé: i punti luce caldi devono stare sotto la capsula (disegnati prima, nello stesso contesto di impilamento),
  se il punto luce è troppo lontano dalla capsula lo smerigliato sembra una semplice lastra bianca piatta
- Su sfondo chiaro il contrasto luce/ombra è molto minore che su sfondo scuro: la luce incorporata deve arrivare alla saturazione albicocca .95 e la luce ambientale dietro deve ritirarsi insieme, altrimenti il «ritirarsi della luce» non regge;
  per fare una versione su sfondo scuro basta rimettere un palcoscenico quasi nero e desaturare il colore della luce, la curva non cambia
- Le barre dell'onda sonora respirano di continuo (non controllate da g), e le altezze del primo e dell'ultimo fotogramma sono diverse — se lo usi come materiale in loop porta la frequenza a un multiplo intero di 2π/durata
- Il progresso di digitazione `floor(p·len + 1e-6)`: quell'epsilon serve a evitare che l'ultimo carattere non compaia sul valore intero per l'errore in virgola mobile, non toglierlo
- Le due variabili WARM / APRICOT sono i colori di marca condivisi da luce incorporata, alone esterno, luce ambientale e pulsante; cambiando progetto si modificano solo queste due
- Se cambia la lunghezza della frase, adegua di conseguenza la larghezza fissa della capsula (mantenendo ≈ 1.8–2 volte la larghezza della frase) e la finestra di digitazione

## Implementazione di riferimento
demos/interaction/glass-pill-dictation-typing/
(GlassPillDictationTyping.tsx)
