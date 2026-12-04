---
name: logo-shrink-wordmark-lockup
in breve: un grande anello al neon con la tacca si stringe in fretta in una piccola O bianca piena al centro; nel freno con overshoot viene sostituita dal marchio video-shotcraft, l'icona si sposta a sinistra per fare spazio, le lettere del wordmark scivolano dentro una a una completando il lockup, e lo slogan in colore d'accento chiude
quando usarla: rifinitura del marchio a fine video: dall'energia delle forme a tutto schermo si converge sul lockup standard «icona + wordmark + slogan»
durata: circa 4.4s (132f@30fps; convergenza 0.1–1.2s · spostamento per fare spazio 1.5–2.1s · lettere 2–2.7s · slogan 3.2–3.7s)
energia: media (la fase di convergenza ha impatto, ma il ritmo complessivo è quello di un assestamento solido)
---

## Intento
Il gesto di «apporre il timbro» a fine video: il grande anello al neon a tutto schermo collassa con la sua energia in una piccola icona, rimargina la tacca e diventa bianco puro (dallo stato di scena allo stato standard), poi si posiziona passo dopo passo secondo le regole del lockup del marchio: l'icona cede spazio, il wordmark entra, lo slogan chiude. Lo spettatore vede il marchio «fermarsi in piedi» dal movimento.

## Cuore del movimento
- Curva principale di convergenza: scale 5.4→1 (t=0.02–0.28, inOutCubic); a t=0.26–0.37 si sovrappone un freno con overshoot `sin(π)*0.06`: nell'istante in cui arriva a posto si gonfia del 6% e poi ricade, «un arresto brusco con inerzia»
- La rimarginazione della tacca e il cambio di colore viaggiano sullo stesso binario della convergenza (t=0.10–0.28): lo strato di alone neon sfuma in uscita, il tratto passa a metà da #dfe9ff a #fff, la O bianca piena sfuma in entrata; i tre strati si incrociano durante il rimpicciolimento e all'arrivo è già un marchio bianco pulito
- A t=0.24–0.32 la O bianca viene sostituita con incrocio dal marchio video-shotcraft «Jingke» (versione in negativo, sullo stesso beat del freno e dell'onda d'urto; quando avviene lo scambio è già alla dimensione finale); l'anello ruota nello strato interno, mentre lo strato esterno che porta il marchio si limita a scalare senza ruotare: l'angolo del taglio obliquo non cambia mai
- A t=0.34–0.47 l'icona si sposta a sinistra nel suo insieme per fare spazio (inOutCubic, −90.5px = metà della larghezza del lockup intero meno mezza icona), liberando la metà destra dell'asse centrale per il wordmark
- Il wordmark `video-shotcraft` (15 caratteri, 22px / 700, tutto minuscolo) entra con stagger `0.46 + i*(0.24/15)`: opacity 0→1 + translateX 8px→0, ciascuna lettera con durata 0.10 e outCubic
- Lo slogan è la frase breve del marchio `FRAME MOTION. CRAFT THE SHOT.` (colore d'accento `ACCENT`, 12.5px con spaziatura larga) e a t=0.72–0.84 compare in dissolvenza come riga intera, non lettera per lettera: livello gerarchico un gradino sotto il wordmark

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| ampiezza della convergenza | scale 5.4→1 | il moltiplicatore iniziale decide «da quanto pieno a quanto piccolo»; <3 manca l'impatto, >7 lo stato iniziale sfoca e esce dall'inquadratura |
| overshoot del freno | +6%, inviluppo sin 0.26–0.37 | eliminarlo si legge come congelamento secco; >10% diventa gelatina |
| finestra di rimarginazione | 0.10–0.28 (in sincronia con la convergenza) | la rimarginazione deve finire prima dell'arrivo: se cambia ancora colore dopo l'arrivo si legge «non è pronto» |
| spostamento a sinistra | −90.5px (derivato da `WORD_W`/`GAP`/`ICON`), 0.34–0.47 | si aggancia quasi senza stacco all'ingresso della prima lettera (0.46); allargare l'intervallo dà una sensazione di «attesa a vuoto» |
| stagger delle lettere | `(0.7-0.46)/n` (15 caratteri = 0.016/lettera), ciascuna con durata 0.10 | per una parola breve di 5 lettere si può allargare a 0.035/lettera; con molte lettere ricalcolare l'intervallo come `(0.7-0.46)/n` per garantire che tutte partano prima di 0.7 |
| ingresso dello slogan | 0.72–0.84 dissolvenza dell'intera riga | volutamente non lettera per lettera: lo slogan è una nota a piè di pagina, non il protagonista; la costante `ACCENT` si cambia con il colore del progetto |

## Insidie note
- `WORDMARK` = `BRAND.name`, slogan = `PITCH.en.motto`; cambiando la parola del marchio il ritmo dello stagger delle lettere dipende dal numero di lettere (già ricalcolato in automatico in base al numero), e se cambia il numero di caratteri dello slogan va regolata di pari passo la spaziatura, altrimenti la composizione a spaziatura larga trabocca o resta troppo rada
- L'icona ha una struttura a due strati, «stato di scena → stato standard»: l'anello SVG a doppio arco con tacca (alone/colorato) si rimargina in una O bianca, poi al freno viene sostituito con incrocio dal marchio video-shotcraft (stato pulito, senza alone); se si cambia logo, anche in quel caso non fare ruotare il logo insieme all'anello
- L'entità dello spostamento è legata alla larghezza del wordmark: `WORD_W` è la larghezza misurata della riga del wordmark (se cambiano font o corpo va rimisurata), e sia `SHIFT` sia il bordo sinistro della riga di lettere `ROW_LEFT` ne derivano, per tenere l'intero lockup centrato nel quadro
- Dopo la chiusura non c'è un ritorno ciclico: va usata come ultima inquadratura dell'outro; se serve un loop, dopo t=1 aggiungere 1s di fermo immagine

## Implementazione di riferimento
demos/outro/logo-shrink-wordmark-lockup/
(LogoShrinkWordmarkLockup.tsx)
