---
name: picker-carousel-feature-cycle
in breve: selettore verticale in stile mobile — la pillola di focus resta ferma e il contenuto le scorre attraverso; ogni voce si aggancia con una decelerazione outQuint ben visibile e poi sta completamente ferma, trasparenza/dimensione del testo/grigio sono controllati a livelli in base alla distanza dal centro, e all'assestamento la pillola fa un respiro leggerissimo in scaleY
quando usarla: inquadrature di liste in cui si «leggono» uno per uno nomi di funzioni/scene; dimostrazioni interattive del «sceglierne uno»; presentazione di controlli di tipo picker per prodotti mobile
durata: circa 3.6s (108f@30fps)
energia: media (ogni aggancio è un battito, 5 battiti con avanzamento regolare)
---

## Intento
Rendere la fisicità del «scegliere»: il riquadro di focus è fisso, è il contenuto che scorre e viene agganciato. Dopo ogni fermata la voce deve **restare davvero ferma** per qualche fotogramma — uno scorrimento continuo si legge come animazione di loading, la pausa si legge come
«questa voce è stata selezionata». L'attenuazione per distanza (trasparenza + dimensione del testo + grigio che decadono insieme sui tre canali) è l'unico mezzo per tenere lo sguardo dello spettatore sempre sulla riga centrale.

## Cuore del movimento
- Viewport 300×170px (5 righe × rowH 34), la pillola di focus è fissata nella posizione della 3ª riga
  (`top: rowH*2`), fondo bianco + bordo 1px `#E3E3E6` + `0 2px 8px rgba(0,0,0,.06)`
- Per tutta la durata `t 0.05→0.95` viene diviso a velocità costante in STEPS=5 passi; lo spostamento dentro il passo è
  `outQuint(min(1, local/(1−HOLD)))`, e la coda di HOLD=5/14 è completamente ferma
  (ogni passo ≈0.65s = movimento ≈0.42s + quiete ≈0.23s)
- L'intera lista `translateY(rowH*2 − pos*rowH)` — si muove il contenuto, la pillola ha spostamento zero
- L'attenuazione per distanza (`d = |i − pos|`) è divisa in tre tratti: opacity 1→0.55 per `d≤1`,
  0.55→0.18 per `1<d≤2`; fontSize 17→14px (in base a `d/2`);
  color per `d<0.5` usa INK, per `d<1.5` usa MID, più lontano `#B9B9BE`
- Opacity dell'icona nella riga `max(0, 1 − d*1.6)` — solo la riga di focus mostra l'icona
- Dopo l'assestamento la pillola respira con `scaleY 1 + sin(min(1, land/0.6)·π)*0.06`
  (`land` è >0 solo dentro il tratto HOLD, cioè respira solo ad aggancio completato)
- Sopra e sotto il viewport una maschera di dissolvenza alpha del 26% ciascuno (`mask-image` da trasparente a opaco), perché le voci in entrata e in uscita scompaiano in modo naturale

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| altezza riga/righe visibili | rowH 34px × 5 righe, focus sulla 3ª riga | Il numero di righe visibili deve essere dispari, altrimenti la riga di focus non sta al centro visivo |
| numero di passi | STEPS=5, finestra t 0.05→0.95 a velocità costante | 5 battiti sono il limite comodo per 3.6s; con 7 battiti ogni battito scende a 0.46s e non si legge |
| HOLD | 5/14 ≈ 0.357 (quiete a fine di ogni passo ≈0.23s) | **Punto vitale**: con HOLD a zero diventa uno scorrimento a velocità costante e si perde del tutto la semantica dell'«aggancio» |
| easing dell'aggancio | outQuint (applicato a local/(1−HOLD)) | La brusca decelerazione di outQuint è la sensazione di «attirato da un magnete», outCubic è troppo morbido |
| attenuazione dell'opacity | 1 → 0.55 (d≤1) → 0.18 (d≤2) | Le righe adiacenti restano a 0.55 per far percepire che «sopra e sotto c'è altro contenuto»; scesa a 0.3 la voce risulta isolata |
| attenuazione del fontSize | 17→14px, in base a min(1, d/2) | La differenza di dimensione è la seconda profondità di campo; solo con l'opacità sembrerebbe piatto |
| visibilità dell'icona | max(0, 1 − d·1.6) | Solo la riga di focus porta l'icona, un segno aggiuntivo della «voce corrente» |
| respiro della pillola | scaleY 1→1.06→1, completato entro 0.6·HOLD dopo l'assestamento | 0.06 è già il limite; più grande si legge come la pillola che si muove da sola, rubando la scena al contenuto |

## Insidie note
- La pillola deve essere un **livello fisso con `translateY` a spostamento zero**, e anche il respiro in `scaleY` non deve portare con sé spostamento,
  altrimenti il riquadro di focus deriva e la semantica «il contenuto attraversa il focus» cade subito
- Scrivere l'attenuazione per distanza su `fontSize` innesca il reflow a ogni fotogramma (l'altezza della riga è fissa e quindi il layout non salta),
  se l'altezza della riga diventasse auto tremerebbe; rowH deve essere scritta fissa
- La dissolvenza si fa con una maschera alpha `mask-image`, non sovrapponendo blocchi del colore della carta: se lo sfondo è un gradiente o ha punti luce, la maschera a blocchi di colore lascia vedere i bordi rettangolari
- L'icona dell'app quadrata 24×24 sul lato esterno sinistro (fondo scuro + logo video-shotcraft in versione bianco su scuro) si posiziona rispetto al centro dell'immagine con
  `margin:-12px 0 0 -186px`; cambiando la larghezza del viewport va cambiato anche 186px
- ITEMS sono 7 nomi di funzioni di video-shotcraft ("Shot recipe cards" ecc.); sostituendoli con altri nomi di funzioni
  la variazione di lunghezza influisce sulla sensazione di centratura — una riga singola oltre 300px richiede di ridurre il corpo, non di andare a capo

## Implementazione di riferimento
demos/interaction/picker-carousel-feature-cycle/
(PickerCarouselFeatureCycle.tsx)
