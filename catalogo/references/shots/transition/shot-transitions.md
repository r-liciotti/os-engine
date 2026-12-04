---
name: shot-transitions
in breve: tre varianti di passaggio di testimone tra inquadrature — flash bianco in avanzamento, whip-pan (variante a frenata brusca), mask-wipe attraverso la finestra (variante di profondità), scelte in base al salto di energia e alla semantica della giunzione
quando usarla: in qualsiasi giunzione tra due inquadrature (scheda di tecnica: dopo aver ordinato le inquadrature in fase di storyboard, si sceglie una variante per ogni giunzione)
durata: n/a (scheda di tecnica; i fotogrammi occupati da ciascuna variante sono nella tabella dei parametri, da ricavare dal budget delle inquadrature adiacenti)
energia: n/a (scheda di tecnica, non occupa un posto di energia)
---

## Intento
Le schede di inquadratura della libreria si occupano solo del proprio ingresso e della propria chiusura; su «come si collegano» le inquadrature è sempre mancato un vocabolario — una giunzione con taglio netto disperde in un colpo il senso cinematografico accumulato inquadratura per inquadratura. I video di rilascio unanimemente considerati eccellenti
(Linear Releases/Agent, ingegneria inversa con estrazione di fotogrammi del 2026-07-11) non hanno mai un taglio netto: il cambio di scena avviene o con un viaggio in profondità, o con un passaggio di testimone del fuoco, o con una scheda-titolo su nero che carica la tensione. Questa scheda raccoglie tre varianti:
il flash bianco che copre il taglio, il whip-pan che sfrutta i fotogrammi sfocati per cambiare scena, l'attraversamento della finestra che porta nel mondo di dettaglio.

## Scelta tra le 3 varianti

| Variante | Come si fa | Giunzione adatta |
|----|------|----------|
| A flash bianco in avanzamento flash-cut | La camera dell'inquadratura precedente avanza, e il punto di taglio è a cavallo di un flash bianco che copre il cambio pagina | Penetrazione interattiva, pagina→pagina con energia simile (già presente in libreria, recepita)|
| B whip-pan (variante a frenata brusca) | La camera in un battito fa una brusca panoramica orizzontale verso la scena successiva, a metà percorso il motion blur sfuoca fino a diventare indistinguibile e si cambia scena sfruttando i fotogrammi sfocati; frenata brusca prima dell'arrivo, lunga coda di scivolamento in ingresso | Segmenti di funzioni a ritmo serrato di seguito (variante leggera da alta energia → alta energia); l'arrivo è un'inquadratura in cui «si deve leggere il contenuto» |
| C mask-wipe attraverso la finestra (variante di profondità) | Un elemento reale della pagina (una card) si ingrandisce fino a diventare una finestra a schermo intero, e la nuova scena cresce dentro la finestra e prende il comando | Giunzione semantica: panoramica delle funzioni → dettaglio di quella funzione («aprendo questa card si entra nel suo mondo»)|

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| A flash-cut | `assets/lib/FlashCut.tsx`, from = punto di taglio − 5, 5f per lato | Per l'uso dettagliato vedi la scheda type-and-filter; il flash bianco copre solo il taglio netto, non si usa come effetto di luce decorativo (Q4)|
| B whip-pan a frenata brusca | punto di partenza hold ≥20f → il primo 70% del percorso in 30% del tempo (tratto sfocato, picco ~300px/f) → l'ultimo 30% del percorso con coda lunga ease-out ~48f che scivola fino a fermarsi; ricavare lo spostamento integrando un'unica curva di velocità continua (3f di partenza + decadimento esponenziale), senza applicare un ease-out a ciascun tratto (nei punti di giunzione dei tratti la velocità riparte una seconda volta); motion blur direzionale in base alla velocità istantanea (`SpeedBlur` di `_fixtures/Polish`, sd ≈ 0.085×velocità, tetto 64px), attivo solo nel tratto di scatto; l'implementazione di riferimento collega la stessa curva di spostamento a un contatore a indice a rullo meccanico (Nº 02→09) e a un righello di tacche che corre con il corridoio + una testina di lettura fissa, e a movimento concluso la card di destinazione si alza a 1.2× leggibile | Adatta quando l'arrivo è un'inquadratura in cui «si deve leggere il contenuto» — la coda lunga dà allo sguardo dello spettatore una rampa per raggiungerla; una coda >60f ruba l'ingresso dell'inquadratura successiva, meglio corta che lunga; l'ampiezza va calibrata su «velocità di picco ≥300px/f», altrimenti la sfocatura non copre abbastanza e il cambio scena si smaschera; le due scene sono affiancate sulla stessa linea orizzontale (spazio della pagina con la stessa y); la sovrapposizione di sottofotogrammi di CameraMotionBlur a 8bit vira tutta l'immagine al giallo e le scie compaiono come echi a scatti, da non usare nei whip-pan di UI su scene chiare |
| C attraversamento della finestra variante di profondità portal-wipe | La card di destinazione prima fluttua e si solleva come preparazione (−10px, 1.03×, le card vicine si abbassano di luminosità) → la finestra si ingrandisce in 40f con bezier(0.7,0,0.3,1), prima lenta poi veloce, e la nuova scena nella finestra cresce fino a 1 da ~0.42 con compensazione di scala inversa (con lo stesso t della geometria della finestra), mentre la superficie della card sfuma nei primi ~28% del percorso (opacity 1−t·3.6; più lenta verrebbe stirata in un'ombra residua di gigantesche lettere a schermo intero); dentro la finestra **solo 2 livelli** di parallasse (pannello di sfondo con coefficiente 0.08 + 2 card in primo piano 0.3, senza blur), dopo l'attraversamento 8f di arresto morbido → fermo ≥30f per leggere bene la nuova scena; il mondo dentro la finestra è meglio se è la copertina della card aperta che «cresce» (implementazione di riferimento: la copertina con onda blu cobalto della card di progetto «Premiere Forecast» nel Workspace di video-shotcraft → il mondo di previsione delle visualizzazioni con lo stesso paesaggio d'onda + pannello di vetro + 2 card flottanti di metriche, con la curva che si disegna con t)| La geometria della finestra e la scena dentro la finestra devono essere guidate in sincrono, in asincrono si legge come smascheramento; il numero di livelli/la dispersione è il punto decisivo della leggibilità — la versione con 3 livelli + dispersione 0.85 + blur è stata bocciata, dopo la riduzione è passata; dopo l'attraversamento deve fermarsi davvero, una parallasse che continua a fluttuare ruba la lettura all'inquadratura successiva |

## Insidie note
- Nella fase di tabella dello storyboard si annota per ogni giunzione la variante di transizione (da scrivere nella colonna «movimento chiave»), integrarla solo nella fase inquadratura per inquadratura
  equivale a spostare i fotogrammi su tutta la linea — i fotogrammi occupati dalla transizione vengono sottratti dal budget delle inquadrature adiacenti, stessa regola del budget degli hold (R3)
- Le transizioni non si sommano: una giunzione usa una sola variante; aggiungere un flash bianco nel tratto sfocato del whip-pan o durante l'attraversamento della finestra si legge come smascheramento
- I parametri di B/C sono stati tarati su materiale segnaposto + promossi con materiale reale, non sono un
  caso di riferimento di uso sul campo dell'utente — un caso di riferimento singolo, e in conflitto con i casi di riferimento questi prevalgono
- La semantica della nuova scena dentro la finestra in C deve essere il «mondo di dettaglio» dell'elemento aperto (nell'uso reale si collega lo screenshot di una vera pagina di dettaglio) — mettere nella finestra una scena non correlata spezza la semantica e degrada in un wipe appariscente; l'elemento ingrandito usa una texture ad alta definizione (Q2, in primo piano per tutta la durata)
- I parametri della variante C di profondità sono un punto di partenza della taratura su una UI segnaposto costruita a mano (video-shotcraft Workspace / mondo di previsione delle visualizzazioni), non verificati su screenshot reali;
  implementazione di riferimento demos/transition/shot-transitions/PortalWipeV2.tsx

## Implementazione di riferimento
Variante A: template/src/aifl/Main.tsx livello flash-cut (componente `assets/lib/FlashCut.tsx`);
variante B (whip-pan a frenata brusca): demos/transition/shot-transitions/WhipBrakeReal.tsx;
variante C (mask-wipe attraverso la finestra, variante di profondità): demos/transition/shot-transitions/PortalWipeV2.tsx.
