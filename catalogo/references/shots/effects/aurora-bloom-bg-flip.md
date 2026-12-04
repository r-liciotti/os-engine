---
name: aurora-bloom-bg-flip
in breve: su uno sfondo grigio chiaro salgono dal basso blob viola e arancio a fuoco morbido; poi l'intero colore di fondo viene scurito fino a quasi nero in circa 0.36s e i blob si riducono a un bagliore residuo; il testo cambia frase in sincrono con blur-out e blur-in, con un vuoto tra le due frasi e senza cross-fade
quando usarla: punti di svolta narrativi («per anni… → tutto è cambiato»); il battito in cui un video di brand passa dalla preparazione all'accento forte; cambi di sezione tra schemi chiaro e scuro
durata: circa 5.2s (156f@30fps)
energia: da bassa ad alta (i primi 2/3 sono incubazione, l'istante dell'oscuramento è l'accento di tutto il video)
---

## Intento
Usare l'«inversione del colore di fondo» come segno di accento: nel primo 56% l'aurora
sale lentamente e lo spettatore si abitua al fondo chiaro, poi in meno di 0.4s si porta
tutta l'immagine a quasi nero — questo colpo dà molto più l'idea di «voltare pagina»
di qualsiasi zoom o flash bianco. Il cambio di frase del testo deve arrivare dopo
l'inversione e con un vuoto nel mezzo, così lo spettatore prima assorbe il cambiamento
dell'immagine e poi legge la nuova frase.

## Cuore del movimento
- Tre layer di blob `blur(60px)` salgono dal fondo dell'inquadratura: viola principale `rgba(107,79,224,.85)`
  90%×85%, nucleo arancio `rgba(217,122,74,.9)`, bordo bianco di fusione `rgba(255,255,255,.8)`
- Salita `seg(0.04→0.56, outCubic)`: `translateY 32%→−6%` + `scale 1→1.25`
- Inversione `flip = seg(0.57→0.64, inOutQuad)` (0.07 normalizzato ≈ 0.36s):
  colore di fondo `mix([236,236,236] → [10,10,18])`, opacity dei blob 1→0.4 fino a ridursi a bagliore residuo,
  il layer bianco di fusione con `1−flip` viene eliminato direttamente
- Il nucleo arancio ha un suo `translateX ±8%` (2.2 periodi su tutto il video) con deriva laterale lenta, così all'interno dei blob
  c'è un movimento relativo invece di un blocco unico che sale e scende
- La frase A, parola per parola, `blur 0→8px` + dissolvenza in uscita (da t 0.40, stagger 0.04, 0.10 ciascuna, inQuad);
  la frase B, parola per parola, blur-in `outQuint` (da t 0.70, stagger 0.05, 0.11 ciascuna), e dopo l'atterraggio, entro 0.09,
  passa dal viola DEEPP al bianco; dopo la versione definitiva a t≈0.90 resta tutto fermo per ≈0.5s

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| Blur/dimensione dei blob | blur(60px), layer principale 90%×85%, contenitore inset −10% | con un blur sotto i 40px si vede che sono cerchi, diventano «palle di colore» e non «luce» |
| Salita | translateY 32%→−6% + scale 1→1.25, t 0.04→0.56 outCubic | occupare più della metà della durata è voluto: più lunga è l'incubazione, più peso ha l'inversione |
| Durata dell'inversione | t 0.57→0.64 inOutQuad ≈ 0.36s | **il punto vitale**: portata a 1s non è più un accento ma una transizione sfumata |
| Colore di fondo | #ececec → #0a0a12 (non nero puro) | il nero puro fa comparire scalini di colore (banding) ai bordi dei blob residui |
| Oscuramento dei blob | opacity 1→0.4, il layer bianco di fusione va a zero in sincrono | senza oscurare i blob, sul fondo scuro viola e arancio si sovraespongono e si impastano |
| Deriva del nucleo arancio | translateX ±8%, 2.2 periodi su tutto il video | con un'ampiezza del 15% si vede che «una palla si muove» |
| Blur-out della frase A | parola per parola stagger 0.04, 0.10 ciascuna, inQuad, blur→8px | inQuad fa sparire in accelerazione, si legge come «inghiottito dalla luce» |
| Blur-in della frase B | parola per parola stagger 0.05, 0.11 ciascuna outQuint + viola→bianco entro 0.09 | il colore cambia un attimo dopo l'ingresso, vira al bianco solo nell'istante dell'atterraggio: è il segnale di «versione definitiva» |
| Vuoto tra le frasi | A finita a t≈0.58 → B parte a 0.70 (≈0.6s senza testo) | un cross-fade impasta le due frasi, solo il vuoto fa leggere «pagina voltata» |

## Insidie note
- Il layer bianco di fusione (blobC) regge solo su fondo chiaro: all'inversione va eliminato con `1−flip`,
  altrimenti sul fondo scuro resta una nebbia grigia
- DEEPP/PURPLE sono i **colori di luce propri** di questo effetto, non uno slot del colore di brand; per usare i colori del progetto
  vanno cambiati tutti insieme i tre layer dei blob + il colore del testo della frase B, cambiando solo il colore del testo si stacca dallo sfondo
- Il testo della demo è la svolta narrativa di video-shotcraft («Promos took weeks» / «Meet video-shotcraft»,
  con numero di parole e lunghezza vicini a «For many years» / «everything changed» del video originale); il ritmo dello
  stagger parola per parola dipende dal numero di parole e dalla loro lunghezza: cambiando frase rivedi i due intervalli 0.04/0.06
- Il colore di fondo si scrive con JS fotogramma per fotogramma in `background` (colore pieno ottenuto con `mix()`), non usare le CSS transition,
  altrimenti con il seek a un fotogramma qualsiasi il colore è indeterminato

## Implementazione di riferimento
demos/effects/aurora-bloom-bg-flip/
(AuroraBloomBgFlip.tsx)
