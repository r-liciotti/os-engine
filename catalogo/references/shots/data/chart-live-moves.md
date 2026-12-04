---
name: chart-live-moves
in breve: Grafici vivi, tre varianti — oscilloscope-stream, flusso da oscilloscopio (la curva viene scritta in tempo reale a destra, con un picco improvviso), unit-dot-swarm-regroup, riorganizzazione di una nuvola di punti (lo sciame migra in tre atti e si raccoglie in un numero), axis-rescale-shock, asse che salta e si riscala (il nuovo valore esce dal quadro e costringe l'asse y a riscalarsi)
quando usarla: Sezioni di data storytelling; rispettivamente per raccontare «tempo reale», «ogni numero è una persona», «la crescita non ci sta più»
durata: 165–192f ciascuna (5.5–6.4s)
energia: medio-alta (i dati sono la trama)
---

## Intento
Il grafico non è un'illustrazione, è la trama. Premessa comune alle tre varianti (caso di riferimento verificato): **serve un contesto di grafico vero**, con etichette degli assi vere, dati veri e testi veri; le barre grigie segnaposto non permettono di valutare la forza espressiva della narrazione dei dati.
A oscilloscope-stream: il punto di scrittura della curva resta fisso a destra e oscilla su e giù, i dati vecchi escono dal quadro a sinistra, a metà percorso arriva un picco improvviso (ampiezza 2.2×, la lettura salta in grande e cambia nel colore d'accento) — il «tempo reale» non serve dirlo, e in più succede un evento;
B unit-dot-swarm-regroup: 320 punti (ogni punto ≈40 render) sparsi→raccolti in tre cluster (con etichette vere: Promo/Launch film/Explainer)→messi in fila a formare colonne (con etichette d'asse vere)→raccolti in un grande numero a matrice di punti «12,847» — sono gli stessi punti, e lo spettatore può seguirne uno e vederlo rientrare nei ranghi;
C axis-rescale-shock: la linea sale normalmente, il nuovo valore sfonda la linea guida del tetto del grafico e la supera di 226px (la linea spessa nel colore d'accento si infila nell'area del titolo e si scontra con il numero KPI in alto a destra), si ferma mezzo beat, poi l'asse y si riscala di colpo (le vecchie tacche volano via / le nuove scivolano dentro / la griglia si infittisce / la vecchia linea si schiaccia fino a diventare un orizzonte), il nuovo valore ricade al suo posto e fa rimbalzare l'etichetta del valore vero — la crescita raccontata con «l'asse non basta più».

## Scelta tra le 3 varianti
| Variante | Azione centrale | Quando usarla |
|----|----------|------|
| A oscilloscope-stream | finestra di campionamento che trasla di 8px/f + picco a impulso gaussiano (con precursore/oscillazioni residue) + arresto brusco con immobilità vera + lenta spinta in avanti verso il picco dopo l'arresto | Prodotti di monitoraggio/tempo reale: un sistema «vivo» |
| B unit-dot-swarm-regroup | migrazione a scaglioni in tre atti con spring (stiffness 150, damping 13, scaglionamento 8f), i cluster sono compattati con una spirale a girasole, nell'atto finale la matrice di punti compone il numero | Narrazione su numero di utenti/composizione: «ogni punto è una persona» |
| C axis-rescale-shock | sfondamento del tetto di 226px (strappo nella linea guida + detriti) + triplo movimento coordinato del riscalamento (tacche che cambiano / griglia più fitta / vecchia linea schiacciata) + scossa di 10px | Culmine di una curva di crescita: «off the charts» preso alla lettera |

## Parametri
| Parametro | Valore tipico | Come si sente la regolazione |
|------|------|----------|
| Contesto vero | titolo vero / etichette d'asse vere / unità vere / letture vere | **Premessa per l'inserimento in catalogo**: la versione in scala di grigi ha fallito su tutte e tre le verifiche, con un contesto vero passano tutte |
| Colore del protagonista | il colore d'accento segna l'evento/il protagonista (demo: A picco rosso corallo, B cluster Launch film blu cobalto, C tratto di sfondamento in terracotta) | Tutto grigio non lascia capire «dov'è il punto importante» |
| A velocità del flusso | 8px/f | 5.5 si percepisce già, 8 è più netto; la forma d'onda è una funzione pura, niente casualità |
| B numero di punti / diametro | 320 / diametro 20px (in migrazione si allungano a capsula in base alla velocità, con tetto a +20px) | Con pochi punti non si compone il numero, con punti troppo piccoli non si vede l'individuo; uno stiramento eccessivo li fonde in una macchia |
| C ampiezza dello sfondamento | 226px oltre la linea guida del tetto | La versione da 80px non «esplode» abbastanza; infilarsi davvero nell'area del titolo dà il senso dell'incidente |
| Chiusura | tutte e tre le varianti richiedono ≥36f di immobilità vera | Un grafico che deriva in coda si legge come «non ha ancora finito di scorrere» |

## Insidie note
- La demo è stata tarata con dati di rendering illustrativi di video-shotcraft (A schermo oscilloscopio blu scuro · fps della render farm, B infografica in porcellana bianca · volume di render per tipo di video, C poster svizzero color sabbia · volume mensile di render); i valori sono illustrativi — i parametri sono un punto di partenza per la taratura, non una versione definitiva per l'uso reale; al primo uso reale vanno riverificati con materiale vero
- Letture / tacche / etichette delle tre varianti sono dimensionate per il corpo del video finito (≥32px, lettura principale 120–176px); il grafico riempie l'intero quadro invece di restare rimpicciolito dentro una scheda
- Le tre varianti sono tre tecniche indipendenti, non un pacchetto: se nello stesso video se ne usano due o più, ciascuna al massimo 1 volta e in sezioni sfalsate
- Il picco di A e il riscalamento di C possono accadere una volta sola; ripetuti diventano di cattivo gusto
- Il numero finale di B va calcolato a mano in anticipo per le forme dei caratteri (il numero di punti deve usare per intero le posizioni disponibili per risultare ordinato; l'implementazione di riferimento usa uno scheletro a linea singola con campionamento a lunghezza d'arco uguale e doppia fila lungo la normale, esattamente 320 punti senza sovrapposizioni)
- Divisione dei compiti con dataviz-landscape-open (apertura con paesaggio di dati astratto): quella è atmosfera d'apertura, queste tre varianti sono argomentazioni concrete con i dati all'interno di una sezione
- Suono: A un tick d'allarme al picco; B un whoosh per ogni atto di migrazione; C un riser quando esce dal quadro, un «sciacquone» al riscalamento

## Implementazione di riferimento
demos/data/chart-live-moves/
(AxisRescaleShockV2.tsx / OscilloscopeStreamV2.tsx / UnitDotSwarmRegroupV2.tsx)
