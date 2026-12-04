---
name: countdown-arc-scatter
in breve: un quadrante di carta con 9 numeri della stessa dimensione disposti tangenzialmente lungo un grande arco; l'intero quadrante ruota di 96° e poi frena e si ferma di colpo, il «5» si ferma al vertice dell'arco e subito traslando si posiziona come primo carattere del titolo, gli altri numeri si dissolvono sul posto con blur, il titolo entra parola per parola con blur e dissolvenza, l'ultima parola vira al colore d'accento
quando usarla: testi di conto alla rovescia/promesse di durata («5 min to install»); un colpo di rivelazione di un dato; brevi inquadrature su fondo chiaro che richiedono il linguaggio del «cruscotto»
durata: circa 3.3s (100f@30fps: rotazione ~30f + posizionamento 20f + titolo che si compone + hold 22f; al minimo si può comprimere a un singolo colpo di 33f)
energia: alta (la grande rotazione di 96° compressa in ~20 fotogrammi, impatto puro)
---

## Intento
«Installato in 5 minuti» scritto come scheda statica non lo crede nessuno. L'approccio del quadrante che ruota mette questo numero dentro una
**scala di valori**: 45, 35, 28, 22, 17, 10 scorrono via uno dopo l'altro e ci si ferma su 5 — lo spettatore vede
«da molti a pochissimi», e il numero si argomenta da solo. Dopo l'arresto il «5» non sparisce ma **trasla e diventa il
primo carattere del titolo**: un solo elemento compie il passaggio d'identità da strumento a testo, ed è la mossa di maggior valore di questa scheda.

## Cuore del movimento
- Disposizione ad arco: i 9 numeri sono appesi allo stesso centro (la demo disegna in 1920×1080 nativo: centro (960,1150), R=700, vertice dell'arco y=450),
  `ang = (i-6)·24`°, posizione `x = cx + sin·R`, `y = cy - cos·R`, e ciascuno fa a sua volta `rotate(angolo di posizione)` — **disposizione tangenziale**,
  i numeri si inclinano seguendo l'arco come incisi sul quadrante; numeri Helvetica grassetto 112px tabular, tutti della stessa dimensione e peso
- Rotazione dell'intero quadrante: prima 5f di carica inversa +3° (anticipation), poi una spring fisica 99°→0° (damping 12 / stiffness 60,
  ~24f per superare 0° di circa 2°, ~34f per assestarsi) — «frenata con arresto secco + un rimbalzo della lancetta» è tutta la forza dell'«arrivo in posizione»
- Dissolvenza alle due estremità dell'arco: `op = clamp((70 - |pa|)/22)`, quando l'angolo di posizione supera ±70° va a zero, da ±48° compare gradualmente —
  **niente maschera, la trasparenza si calcola con l'angolo**, così i numeri «ruotano dentro il campo visivo»
- L'angolo del «5» in `i=6` è progettato a 0 (a fine rotazione si ferma esattamente al vertice dell'arco), parte 2f prima dell'assestamento del rimbalzo: 20f di in-out asimmetrico (EASE.swift)
  per traslare nello slot del primo carattere del titolo, con la stessa curva si ingrandisce da 112 a 150px e si raddrizza la rotazione. Lo slot iniziale del titolo è uno spazio vuoto di larghezza fissa 0.6em,
  e anche il «5» in volo usa un box centrato della stessa larghezza, quindi il punto di arrivo è allineato rigorosamente con il centro dello slot, senza bisogno di cambiare elemento
- Gli altri 8 numeri si sfocano e svaniscono sul posto da 28 a 44f (`blur(out·6)`, **senza spostamento**, perché lo spostamento ruberebbe la scena alla traslazione del «5»), con 4f
  di anticipo sulla partenza del «5» per fargli strada; nella fase rapida della rotazione ogni numero riceve un motion blur direzionale in base alla velocità tangenziale (a riposo torna a zero)
- Stratificazione del quadrante: all'interno dei numeri una corona di sottili tacche che gira alla stessa velocità del quadrante (una ogni 4°, più lunga in corrispondenza dei numeri); la lancetta di colore d'accento è agganciata a `rot·0.35`
  e lo segue — **velocità differenziale di 0.35 volte**, due velocità di rotazione producono la stratificazione «quadrante + lancetta»; all'esterno un filetto ad arco fermo + indicatore di lettura di colore d'accento in alto,
  dopo che il quadrante si è dissolto restano sul poster al 35% (il titolo sembra letto dallo strumento)
- Le tre parole del titolo entrano una a una con `blur((1-p)·10)` + dissolvenza + salita di 0.12em, finestre 42–56 / 46–60 / 50–66f (sovrapposizione = una frase);
  l'ultima parola da 64 a 76f interpola dal colore inchiostro al colore d'accento (nella demo vermiglione) — l'unico evento di colore del video; sotto, una riga di comando mono 34px aggiunge un fatto di prodotto (la demo usa il vero comando di installazione di video-shotcraft `npx skills add Vincentwei1021/video-shotcraft`; in alto a destra c'è il marchio video-shotcraft)

## Parametri
| Parametro | Valore tipico | Come si sente a regolarlo |
|------|--------|----------|
| serie di numeri | `[45,35,28,22,17,10,5,4,3]`, passo 24° | la decrescita a passi disuguali (45→35→28…) dà una vera scala di valori, una progressione aritmetica si legge come un righello; il «5» deve stare in posizione i=6 (i primi 6 scorrono via, 2 sono riservati dopo) |
| raggio dell'arco | R=700px, centro sotto il quadro (vertice dell'arco y≈450) | il raggio determina la curvatura: <R/3 della larghezza del quadro i numeri si stringono in un cerchietto, quando l'arco è quasi dritto l'effetto quadrante scompare; l'intero arco visibile dovrebbe coprire il 60–70% del quadro |
| rotazione | carica +3° 5f → spring 99°→0° (damping 12 / stiffness 60, ~2° di overshoot) | un overshoot >4° si legge come un giocattolo a molla; un arresto inOut senza overshoot non ha la nettezza di uno strumento |
| finestra angolare visibile | `(70-|pa|)/22` (fuori da ±70° totalmente trasparente) | 22 è la larghezza della dissolvenza (circa una tacca); portandola a 40 i numeri entrano e escono semitrasparenti, sfocati; a 0 è una comparsa a taglio netto |
| posizionamento del «5» | 32→52f (20f, EASE.swift), 112→150px, raddrizzamento sincrono | il posizionamento segue subito l'arresto, senza pause in mezzo — con una pausa si spezza in due azioni; il punto di arrivo deve essere lo slot del primo carattere del titolo (la larghezza fissa dello slot garantisce l'allineamento) |
| dissolvenza degli altri | 28→44f + `blur(out·6)` | la dissolvenza parte **prima** del decollo del «5», per fargli strada; il blur fa sembrare la scomparsa una perdita di fuoco e non uno sparire |
| velocità differenziale delle tacche | lancetta `rot·0.35`; finestre delle parole del titolo sovrapposte per circa 10f, `blur (1-p)·10`px | la velocità differenziale è l'origine della stratificazione «quadrante vs lancetta», con 1.0 (stessa velocità) si legge come un unico blocco di texture che ruota; la sovrapposizione delle finestre delle parole è «una frase», in coda si leggono tre parole che entrano ciascuna per conto proprio |
| colore dell'ultima parola | 64→76f → colore d'accento | l'unico evento di colore del video, posato sull'ultima parola è il punto d'arrivo della frase |

## Insidie note
- la demo è tarata su materiale in scala di grigi/segnaposto — i parametri sono un punto di partenza, non la versione
  definitiva; il primo uso reale va ricontrollato con il materiale vero
- **33f è la compressione estrema** (originale motion-lab: rotazione 17f, posizionamento del «5» 6f, dissolvenza delle tre parole circa 5f ciascuna), la densità di informazioni supera di molto il limite di leggibilità;
  la demo è già stata portata a 100f. Quando si cambia di nuovo la durata, scalare tutte le finestre temporali **nella stessa proporzione** (i rapporti sono stati calibrati), senza allungare solo la fase di rotazione
- **Cambiando testo si deve ristimare la larghezza del titolo**: la demo usa `TITLE_EM` (larghezza in em dell'intera riga stimata dalla larghezza dei caratteri) per centrare il titolo, il punto di arrivo del «5»
  si ricava dallo slot iniziale fisso di 0.6em — cambiato il testo si modificano solo `WORDS` e `TITLE_EM`, il punto di arrivo si allinea da solo, ma il centraggio dell'intera riga va ristimato
- i numeri del quadrante devono avere **stessa dimensione e stesso peso** (nella demo 112px/700): dimensioni diverse si leggono come visualizzazione di dati,
  non come un quadrante che scorre
- l'angolo del «5» (i=6 → ang=0) è la base di questa scheda: cambiando la lunghezza della serie o quale numero è il protagonista,
  l'`ang` del protagonista deve risultare esattamente 0, altrimenti all'arresto non sta al vertice dell'arco
- meglio un fondo chiaro: carta bianco caldo + numeri color inchiostro + un solo colore d'accento è l'origine della pulizia di questa scheda; una versione su fondo scuro
  richiede una ripesatura completa (e il blur usato per la dissolvenza su fondo scuro diventa grigiastro)
- Suono: l'arresto e il posizionamento sono due punti ritmici ravvicinati (distanti solo pochi fotogrammi),
  abbinare due brevi suoni di timbro diverso (per l'arresto un fermo meccanico, per il posizionamento un assestamento leggero); lo stesso suono ripetuto
  si impasta in uno solo; per la disciplina di abbinamento vedi sound-design.md

## Implementazione di riferimento
demos/typography/countdown-arc-scatter/
(CountdownArcScatter.tsx)
