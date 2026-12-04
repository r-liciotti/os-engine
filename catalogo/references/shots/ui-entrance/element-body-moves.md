---
name: element-body-moves
in breve: Corporeità dell'elemento — contact-shadow-lift, sollevamento dal piano con ombra di contatto: quando la scheda si alza, l'ombra sul tavolo si ingrandisce e sbiadisce in sincronia, e il foglio che si stacca dal tavolo è dimostrato dall'ombra
quando usarla: aggiungere al «la posizione cambia» il «il corpo cambia»: dare alle schede chiamate per nome una prova di levitazione; abbinata a movimenti di camera 2.5D e chiamate scheda per scheda
durata: A 150f 5s
energia: A bassa-media
---

## Intento
Le schede di movimento della libreria si occupano tutte del «la posizione cambia» — volo d'ingresso, scivolamento, rimbalzo — mentre l'elemento resta sempre un corpo rigido.
Questa variante si occupa del **corpo che cambia**: dà una prova credibile della levitazione — quando la scheda si alza l'ombra direttamente sotto di essa si ingrandisce e sbiadisce in sincronia,
il foglio si stacca dal tavolo, e la legge dello staging fornisce al movimento di camera 2.5D la sua battuta fisica. La differenza con CameraMotionBlur: la scia dell'otturatore è affare della camera, il sollevamento dal piano è affare del corpo.

## Scelta tra le varianti
| Variante | Come si fa | Quando usarla |
|----|------|------|
| A contact-shadow-lift | Sul tavolo ripreso dall'alto in obliquo (rotateX 24°→20°) la scheda si sposta lungo la normale con translateZ 96px + scale 1.05; l'ombra è composta da due entità indipendenti posate sul piano del tavolo z=0 (nucleo di contatto + ombra ambientale), che con il sollevamento si ingrandiscono, si sfocano, sbiadiscono e si spostano verso il lato opposto alla luce; la scheda chiamata ricade con in-cubic di 8f + 2f di leggero schiacciamento sul guscio, l'ultima scheda selezionata si solleva con spring e resta sospesa in aria | Enfasi scheda per scheda; preparazione del distacco dal piano in un tratto 2.5D |

## Parametri
| Parametro | Valore tipico | Come si sente |
|------|--------|----------|
| A ampiezza del sollevamento | 2D: −28px + scale 1.08; 2.5D ripreso dall'alto in obliquo: translateZ 96px + scale 1.05 (spostamento visibile sullo schermo 40–50px) | Caso di riferimento bloccato: con spostamento visibile sullo schermo <12px è vietato usarla (vedi insidie note) |
| A ombra | div indipendente (in 2D gradiente radiale ellittico; in 2.5D rettangolo arrotondato della stessa forma della scheda + blur): nucleo di contatto α 0.32→0.14, blur 3→25px; ombra ambientale α 0.09→0.22, blur 14→54px, spostata in basso a destra; il corpo della scheda non porta ombra esterna | Il box-shadow segue la scheda, e non può dare «l'ombra resta sul tavolo» |
| A atterraggio | scale 0.99 schiacciamento sul guscio per 2f poi rimbalzo a 1 in 5f | Senza il lieve schiacciamento si legge come una caduta di piuma, senza peso |
| Chiusura | dopo l'ultima selezione, sospensione di ~50f | Se si vuole il loop, far ricadere nello stesso modo anche l'ultima |

## Insidie note
- La demo è stata tarata e approvata su materiale in scala di grigi/segnaposto: i parametri sono un punto di partenza per la taratura e non una versione definitiva di produzione,
  al primo uso reale vanno riverificati con il materiale vero
- Caso di riferimento sull'ampiezza minima di A: il progetto originale con sollevamento di 8px non era percepibile, solo l'aumento a 28px è passato — nell'uso reale vietato riportarlo sotto 12px, meglio non usarla che usarla debole
- A solleva una sola scheda alla volta: con due schede staccate dal tavolo insieme lo spettatore non trova quale sia quella chiamata per nome (P4)
- Suono: leggero risucchio al sollevamento / appoggio leggero alla ricaduta (sound-design §4.5)

## Implementazione di riferimento
demos/ui-entrance/element-body-moves/
(ContactShadowLift.tsx: sul tavolo in porcellana ripreso dall'alto in obliquo, tre schede di ricetta di inquadratura di video-shotcraft «Pick your shot.», scorrere — scorrere — scegliere, la scheda scelta è un Logo sting con il marchio)
