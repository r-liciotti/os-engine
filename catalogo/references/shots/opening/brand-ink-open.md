---
name: brand-ink-open
in breve: mirino a croce disegnato a tratto d'inchiostro → wordmark impresso lettera per lettera → sottotitolo a macchina da scrivere → un secondo intero di quiete, poi sale e si dissolve
quando usarla: apertura di marca; qualsiasi sigla iniziale del tipo «prima il nome, poi il prodotto»
durata: circa 2,8s (83f)
energia: bassa (posizione di partenza, lascia margine di crescita alle inquadrature successive)
tag: typography
---

## Intento
Il primo beat regala subito il punto di memoria del brand: prima che compaia qualsiasi schermata di prodotto, lo spettatore deve vedere bene e ricordare il nome. Atmosfera calma, resa carta e inchiostro, con un momento di quiete completo.

## Cuore del movimento
- Tratto SVG del mirino a croce disegnato (pathLength dashoffset): prima la verticale, poi l'orizzontale; a disegno finito sfuma
- Wordmark con effetto letterpress lettera per lettera: scale che passa da grande a 1 come una pressa + blur→0; sotto le lettere un breve glint in colore d'accento (nel video modello è ambra) che le attraversa
- Il sottotitolo kicker compare a macchina da scrivere carattere per carattere, con un cursore a blocco in colore d'accento che lampeggia a intervalli regolari
- Il lockup resta del tutto fermo per 1 secondo pieno, poi sale tutto insieme + si rimpicciolisce + sfuma, passando il testimone alla dashboard

## Parametri
| Parametro | Valore tipico | Come regolarlo |
|------|--------|----------|
| Disegno del mirino | verticale 0→9f, orizzontale 8→18f, dissolvenza 24→34f | A disegno finito deve sfumare: un mirino residuo si contende il fuoco con il wordmark |
| Wordmark lettera per lettera | lettera i: delay=10+i·3, 12f; scale 1.6→1 (origin center bottom) + blur 6px→0 | «opacity + spostamento/scale + blur→0» è la terna fissa di ingresso di tutto il video; senza blur l'effetto risulta duro |
| Kicker a macchina da scrivere | 0.7f/carattere (da 28 a ~43.4), cursore che lampeggia con periodo di 2f, fermo dal fotogramma 74 | 0.7f/carattere va bene solo per testo piccolo decorativo; per la digitazione interattiva del testo vero servono 3f/carattere (confronta type-and-filter: all'utente sembrava troppo veloce e l'ha fatto rifare) |
| Hold del brand | fotogrammi 46→76, un secondo esatto | Soglia inderogabile: l'utente ha chiesto per due volte «dopo che compare, prolunga la sosta di 1 secondo» (R1); sotto 1s va rifatto |
| Uscita | 7f: sale di 40px + rimpicciolisce del 12% + sfuma | L'uscita è più veloce dell'ingresso: lo spettatore ha già letto, allungarla fa perdere tensione |

## Suono
Sul brand che si assesta si aggancia transition-soft (nel video modello al fotogramma 12); sul movimento di camera brand→dashboard si aggancia whoosh-fast (f78). Gli SFX vengono agganciati beat per beat ai fotogrammi e gestiti con una tabella dichiarativa (S2); il timbro segue un lessico cinematografico, non i tap da UI di gioco (S1).

## Insidie note
- L'hold va dato al momento in cui il wordmark si assesta, non a una normale scheda di testo o di contenuto (R1): una volta l'hold è stato aggiunto per errore a una normale scheda di contenuto ed è stato presto annullato; davanti a un feedback ambiguo come «sosta più lunga», prima si conferma a quale elemento si riferisce e solo dopo si interviene (P3)
- L'apertura deve partire con energia bassa: la curva di energia dell'intero video è bassa in apertura → progressione a metà → picco nell'outro, e un'apertura virtuosistica schiaccia la crescita successiva (confronta il requisito sulla curva di energia di Q8)

## Implementazione di riferimento
demos/typography/brand-ink-open/BrandInkOpen.tsx (dal segmento fotogrammi 0–83 di template/src/aifl/live/SceneOpen.tsx, originale)
