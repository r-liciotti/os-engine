---
name: circle-match-iris
in breve: stacco a iride con corrispondenza di centro — l'iride esplode dal centro di un elemento circolare della pagina, e il grafico circolare della nuova pagina dentro il cerchio si aggancia allo stesso cerchio; il match cut dà all'iride un punto di ancoraggio semantico
quando usarla: giunzioni con un elemento circolare in primo piano (avatar/icona/pulsante tondo) e un soggetto circolare sullo sfondo (grafico donut/progresso ad anello); scheda di tecnica di transizione
durata: 5.5s / 165f (ingresso + fissare lo sguardo 40f + carica 7f + aggancio del cerchio e apertura 37f + sweep 58f + fermo 47f)
energia: medio-alta
---

## Intento
La normale iride (voce originale del vocabolario) apre il cerchio da un punto qualsiasi, e lo spettatore legge solo «è cambiata la pagina». Questa scheda la salda al match cut: l'iride deve esplodere dal centro di un **vero elemento circolare** in primo piano, e nella nuova pagina che cresce dentro il cerchio c'è un grafico circolare che si aggancia esattamente allo stesso cerchio — lo spettatore vede «il cerchio dell'avatar diventare il cerchio del grafico», e la forma circolare stessa compie la narrazione (questa persona → i dati di questa persona). È la forma concreta del match cut nel contesto UI: non si affida a una coincidenza di composizione, ma a un cerchio-su-cerchio semantico. Come le tre varianti di attraversamento, appartiene alla famiglia in cui «lo sfondo è già presente in anticipo dentro il primo piano», ma l'ancora qui è una forma astratta e non un contenitore.

## Cuore del movimento
- **I cerchi delle due scene devono essere rigorosamente concentrici, è il punto decisivo**: il centro del cerchio di ancoraggio è scritto fisso in un unico gruppo di costanti (demo: CX=540, CY=540, = bordo sinistro della riga della classifica + padding interno + colonna della posizione + raggio dell'avatar), e avatar, ondulazioni, clip-path circle, anello della nuova scena e quadrante delle tacche fanno tutti riferimento allo stesso gruppo di costanti — calcolare le coordinate ciascuno per conto proprio porta inevitabilmente a centri sbagliati
- Guida per fissare lo sguardo: le altre righe vengono abbassate a ~32% di luminosità, la riga dove si trova l'ancora viene alzata; l'avatar fa due impulsi di ingrandimento + due anelli di luce che si espandono (18f / 30f); la camera si avvicina lentamente del 3% con l'ancora come transform-origin (l'ancora sul schermo non si muove), e tra 40–47f l'avatar si riduce a 0.9 come preparazione
- **Aggancio del cerchio = disco pieno svuotato in anello**: nell'istante in cui si apre il cerchio, la larghezza del tratto dell'anello della nuova scena = diametro (sembra proprio quell'avatar pieno), in 28f il raggio va da 36 a 300 e il tratto si riduce a 44px (expo-out), con il colore che da pieno fluorescente si ritira in binario scuro; raggio dell'iride = bordo esterno dell'anello + un'espansione accelerata ease-in (aggiungere 2400px tra 54–84f), quindi è «l'anello a spalancare l'iride» — l'aggancio del cerchio avviene necessariamente prima che riempia lo schermo
- La vecchia pagina nello stesso tempo si ingrandisce da 1.03 a 1.22 con l'ancora come centro e si oscura (ease-in); un giro di ombra proiettata sul bordo esterno dell'iride + un anello di luce fluorescente che compare solo nella fase iniziale di apertura — la nuova scena «preme» sopra la vecchia pagina
- Sweep dell'anello: strokeDasharray = sweep×circonferenza, rotate(-90) con partenza del tratto dall'alto, 60–118f partenza lenta e coda lunga fino all'87%, il numero da 200px al centro conta in sincrono con lo sweep, e il bagliore morbido della testa dell'arco segue la punta del tratto

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| Impulso dell'ancora | 2 volte scale 1→1.16 + due anelli di luce che si espandono (partenza a 18f / 30f, ciascuno 22f) | Senza la guida per fissare lo sguardo, nell'istante in cui si apre il cerchio lo spettatore non trova il centro |
| Aggancio del cerchio | disco pieno→anello: r 36→300, tratto 72→44px / 28f expo-out | Se anello e iride crescono ciascuno per conto proprio, non si legge più «l'avatar diventa il grafico» |
| Espansione dell'iride | bordo esterno dell'anello + 0→2400px / 30f bezier(.62,0,.32,1) | Più veloce di 20f l'aggancio del cerchio non si legge; uno scostamento del centro >10px si vede subito |
| Allontanamento della vecchia pagina | scale 1.03→1.22 + luminosità 1→0.45 / 34f ease-in | Se la vecchia pagina non si muove, la nuova scena sembra un adesivo circolare incollato sopra |
| sweep | 60–118f fino all'87%, bezier(.4,0,.12,1), numero che conta in sincrono | Numero e sweep asincroni si leggono come due animazioni; troppo veloce (<40f) non si vede che il numero sta salendo |
| Chiusura | dopo il completamento dello sweep fermo 47f (resta solo il quadrante delle tacche in rotazione lenta a 0.06°/f + respiro del bagliore dell'arco) | R1 |

## Insidie note
- La demo è una classifica settimanale di video prodotti di video-shotcraft, costruita a mano (campo scuro verde fluorescente; scena A classifica dei creatori → scena B anello dell'obiettivo di video prodotti della settimana) — i parametri sono un punto di partenza della taratura, non la versione definitiva sul campo; al primo uso reale vanno riverificati con materiale vero
- Sul materiale reale le coordinate dell'ancora si misurano dallo screenshot (devtools/righello), e ciò che si misura è il riquadro dell'elemento e non il centro visivo del cerchio — per gli avatar con padding interno prendere il centro del cerchio del contenuto; dopo la misura, renderizzare un fotogramma e, se non è allineato, regolare le costanti, senza fidarsi del primo valore misurato (stesso caso di riferimento del centro della cavità nell'attraversamento della cavità della lettera A in transition-travel)
- L'ancora in primo piano deve essere un **cerchio vero**: usare come ancora un quadrato arrotondato (border-radius < 50%) fa sì che nell'istante dell'apertura la differenza di forma tra quadrato e cerchio sia palesemente finta; se nello screenshot reale l'ancora è un quadrato arrotondato, prima coprirlo con una toppa dello stesso colore e poi sovrapporre un cerchio vero
- La semantica deve essere in coppia: avatar → dati personali, icona del prodotto → metriche del prodotto — cerchio su cerchio è solo la forma, e la causa per cui il match cut regge è che «il contenuto di questo cerchio diventa il suo sviluppo»
- Regola «una giunzione, una variante» come in shot-transitions; questa scheda ha già in sé il tratto di crescita del grafico, quindi dentro il cerchio la nuova scena non deve aggiungere altre animazioni di ingresso

## Implementazione di riferimento
demos/transition/circle-match-iris/
(CircleMatchIris.tsx)
