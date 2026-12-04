---
name: grain-dissolve
in breve: l'intera riga di testo esplode in grani di rumore in ebollizione e fa comparire un riquadro di selezione a righe oblique; la nuvola di rumore si condensa in fretta in un wordmark breve più grande e luminoso, lo spostamento decade fino a zero e tutto si ferma
quando usarla: chiusura in stile «XX. Now Live», l'annuncio di uscita; è il beat di concentrazione dell'energia in cui una frase lunga si comprime in un marchio breve
durata: circa 2.0s (60f@30fps; granulazione 0.26–0.56s · condensazione 1.2–1.42s · solidificazione e ricaduta finale)
energia: medio-alta (impulso di energia breve e unico, un beat naturale per l'outro)
---

## Intento
Girare «una frase condensata in una parola» come un evento fisico: prima la frase perde stabilità e bolle in grani (l'informazione si disgrega), il riquadro di selezione suggerisce «si sta selezionando per estrarre», poi tutta l'energia dei grani collassa verso il centro in un wordmark breve più grande e più luminoso: lo spettatore legge «tutto questo si riduce a lui».

## Cuore del movimento
- La catena di filtri è l'unico motore: `feTurbulence` (fractalNoise, baseFrequency 0.9→1.3) + `feDisplacementMap` (scale 0→52) + `feGaussianBlur` (0→1.1px), tutti e tre guidati dalla stessa curva `burst` (t=0.13–0.28, outCubic)
- Il rumore «bolle» perché `seed = floor(t*46)` cambia seme a ogni fotogramma: a ogni fotogramma c'è una nuova mappa di rumore e i grani non stanno mai fermi
- t=0.60–0.71 dissolvenza incrociata: l'intera riga (26px) sfuma in uscita, il wordmark breve (44px, grassetto) sfuma in entrata, entrambi sotto lo stesso filtro: il cambio avviene nel momento di massima ebollizione e lo spettatore non vede la sostituzione del testo
- t=0.68–0.90 la curva `lock` riporta a 0 sia il displacement scale sia il blur, e i grani si «solidificano» in glifi nitidi
- Alone bianco in tre tempi: fase di granulazione 0.3 luce debole → picco della condensazione 0.7 → dopo t=0.88 ricaduta a 0.45; dentro la catena di filtri due strati di bloom bianco freddo, «luce stretta + luce ampia» (feGaussianBlur → feColorMatrix → feMerge, raggio circa 4–33px), respirano in sincronia; l'SVG viene rasterizzato in 1920×1080 nativo, così i grani restano fini
- Il riquadro di selezione a righe oblique (reticolo di linee a 45° + maniglie a scacchiera di pixel ai quattro angoli) compare con burst e viene tolto a t=0.55–0.64: esce prima della condensazione, per non rubare la scena al soggetto

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| displacement scale | picco 52 | <30 dà solo «bordi leggermente sfrangiati»; >80 i grani si disperdono fino a non riconoscere il contorno; «vagamente leggibile» è il limite minimo della resa granulosa |
| baseFrequency | 0.9 → +0.4 | più è alta, più i grani sono fini; sotto 0.5 diventa una distorsione a blocchi grandi, non «sabbia» |
| frequenza di cambio seed | floor(t*46), 46 volte in 2s | abbassarla fa notare la ripetizione delle mappe di rumore; mantenere un cambio mappa ≥20 volte al secondo |
| finestra di granulazione | 0.13–0.28 (outCubic) | il testo pulito dei primi 0.13 è la «normalità prima dell'instabilità»; eliminarlo toglie il contrasto |
| incrocio di condensazione | 0.60–0.71 (inOutCubic) | il cambio di testo deve completarsi nel tratto di massima ebollizione; se anticipato si vedono le due righe sovrapposte e l'inganno salta |
| inviluppo dell'alone | burst·0.3 + cond·0.7 − settle·0.45 | il picco della condensazione è il punto di beat, da fare coincidere con l'accento del BGM; la ricaduta non deve arrivare a 0, lascia un «calore residuo» di luce morbida |

## Insidie note
- Il testo della demo è `{ video-shotcraft. Now Live }` → si condensa nel wordmark `video-shotcraft` (tutto minuscolo); cambiando il marchio breve del progetto vanno modificati entrambi i `<text>`: la frase intera `{ XX. Now Live }` e il marchio breve XX devono riferirsi allo stesso oggetto, altrimenti la narrazione si spezza
- Se il marchio breve si allunga (>6 caratteri) bisogna ridurre insieme il corpo del testo o allargare il riquadro di selezione bw, altrimenti dopo la condensazione il testo esce dal riquadro e il baricentro visivo si sposta: la demo, con un nome di marchio di 15 caratteri, riduce l'intera riga da 33px a 26px e il marchio breve da 54px a 44px, e allarga di pari passo l'area di atterraggio dei grani vaganti fino alla superficie dei glifi del wordmark
- `feDisplacementMap` su Safari ha prestazioni piuttosto scarse; per questa scheda, un'inquadratura breve di 2s, è accettabile; se si allunga la durata va misurato il frame rate
- Il ritiro del riquadro di selezione (0.55–0.64) deve avvenire prima del completamento della condensazione (0.71): se il riquadro resta dopo la solidificazione si legge «non ha ancora finito di selezionare», semantica rovesciata

## Implementazione di riferimento
demos/outro/grain-dissolve/
(GrainDissolve.tsx)
