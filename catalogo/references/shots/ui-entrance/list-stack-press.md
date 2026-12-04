---
name: list-stack-press
in breve: Le schede di una lista salgono una per una dal fondo dell'immagine e si accumulano in pila; a ogni atterraggio l'intera pila viene schiacciata e rimbalza, e il contatore salta di una tacca in sincronia
quando usarla: inquadrature di tipo feed/radar/posta in arrivo in cui «ogni giorno c'è qualcosa di nuovo»; elenchi di risorse in cui si vuole enfatizzare l'accumulo continuo
durata: circa 3s (18–88f)
energia: media
---

## Intento
«L'impilamento ha un peso»: a ogni nuova scheda che atterra, l'intera pila già assestata viene schiacciata e rimbalza — dal riscontro fisico lo spettatore legge «questa è roba accumulata davvero». Il contatore che salta di tacca in sincronia inchioda il senso della quantità.

## Cuore del movimento
- **Battuta di preparazione (anticipation, ispirata alla legge 2 di Disney)**: prima che salga la prima scheda si dà una battuta di preparazione a livello di sequenza — il contatore si accende 4–6f prima della prima scheda, azzerato / con un lieve scale(0.96)→1, per portare lo sguardo sull'area della pila, e solo dopo la prima scheda entra in scena. Una sola volta a livello di sequenza, non per ogni scheda
- Le schede salgono dal basso dell'immagine, con una lieve inclinazione alternata che si raddrizza, e si impilano una a una con ritmo a intervalli uguali
- A ogni arrivo l'intera pila viene schiacciata di 6px e rimbalza in 8f (impulso stackPress — cioè il follow-through della legge 5: l'energia cinetica della nuova scheda passa all'intera pila e poi si dissipa con un ammortizzatore, questo tratto è l'origine del «peso»)
- Dopo l'atterraggio si chiude secondo la gerarchia del trascinamento (legge 5): prima si ferma il corpo della scheda → rimbalza l'intera pila → poi cresce la barra di evidenziazione (in ritardo di 2–4f) — se i tre avvengono nello stesso fotogramma si leggono come un cambio di texture
- In chiusura una passata di glaze scorre sull'intera pila
- Il contatore DigitRoll nello spazio schermo scorre di una tacca a ogni scheda atterrata; la camera segue la pila verso il basso

## Parametri
| Parametro | Valore tipico | Come si sente |
|------|--------|----------|
| Ritmo | CUES=[18,30,42,54,66] (intervalli uguali di 12f), ogni scheda vola 22f, bezier(0.45,0.05,0.25,1.12) con overshoot finale | Con poche schede (5) si può usare l'intervallo uguale; solo per ingressi in grande quantità serve l'accelerazione progressiva (confronta R2 di deck-deal) |
| Ingresso | sale da 600px sotto, inclinazione alternata ±2° che si raddrizza, scale 1.06→1 | L'inclinazione alternata rompe la simmetria; l'inclinazione nello stesso verso si legge come copia e incolla |
| Sensazione di pressione della pila | quando arriva la scheda successiva l'intera pila si abbassa di 6px e rimbalza in 8f (impulso [cue,cue+4,cue+8]→[0,6,0]) | Questo è il tratto chiave del «peso»; tolto, l'impilamento diventa una semplice impaginazione |
| Ombra | due strati softShadow che variano con l'altezza da terra: in aria elevation≈56, assestata 3 (più aderente a terra quando viene schiacciata); nel tratto di volo si aggiunge motion blur verticale in base alla velocità | L'ombra converge con l'altezza, con lo stesso linguaggio di deck-deal/spotlight |
| Evidenziazione collegata | dopo l'atterraggio, con 2–4f di ritardo, sulla riga del nome del progetto (misurata sullo screenshot, y156–176 dentro la scheda) cresce un fondo da evidenziatore nel colore d'accento (nel video modello ambra) largo quanto il nome del progetto, multiply sotto il testo (7f di crescita + 5f di dissolvenza); l'ultima scheda dista dal punto di taglio solo ~12f, compressa a 5f di crescita + 4f di dissolvenza | L'evidenziazione è un'azione secondaria (leggi 5/8): segue l'azione principale (atterraggio con schiacciamento e rimbalzo) senza rubare la scena nello stesso fotogramma; il ritmo dell'elemento finale va compresso in base al budget di fotogrammi residuo, non copiato da quelli precedenti |
| Passata di glaze | larga 360px, rotate 14°, mixBlendMode soft-light, dopo l'assestamento dell'ultima scheda nei fotogrammi 74→87 scorre da −500 a 2300, ritagliata dentro gli angoli arrotondati di ogni scheda | La passata di luce è una sola in tutta l'inquadratura, sull'intera pila e non scheda per scheda (Q4) |
| Contatore (tecnica digit-roll) | posizione continua da contachilometri pos: a ogni scheda atterrata pos avanza di +1 tacca sulla fascia di cifre, ogni tacca scorre e si ferma in 8f, bezier(0.25,0.8,0.25,1); quantità di scorrimento=pos·lineH lungo la fascia 0-9 doppia che scorre continuamente verso il basso | Se conteggio e atterraggio non sono sincronizzati si vede subito il difetto; **lo scorrimento della singola tacca deve essere più breve dell'intervallo tra le schede (12f) e l'ultima tacca deve fermarsi prima della chiusura dell'inquadratura** — la scrittura che rimonta e riscorre con count come key deve ogni volta scorrere 22f da 0, e con il ritmo di 12f la precedente non finisce mai e l'ultimo fotogramma si ferma a 4 (caso di riferimento PR #40); fascia di cifre doppia concatenata + overflow hidden + tabular-nums (senza tabular tremola in orizzontale) |
| Camera | zoom 1.35→0.86 in un'unica curva continua che segue la pila verso il basso (alimentata fotogramma per fotogramma a PageCam2D, per evitare velocità nulla sui keyframe a tratti) | Camera frontale (vedi insidie note), la camera fa solo un inseguimento verticale |

## Suono
A ogni atterraggio non si assegna un suono lungo scheda per scheda; l'assestamento del conteggio si aggancia a click-camera (nel video modello agganciato a f648), l'ingresso del tratto si aggancia a transition-soft (f623). Se si assegna un pop scheda per scheda, vedi i tre accorgimenti S2 contro l'effetto mitragliatrice.

## Insidie note
- Le inquadrature informative di pile/liste devono essere frontali (Q6) — quando tutto il video è stato inclinato questa inquadratura è stata ripristinata da sola alla vista frontale; le camere stilizzate si verificano inquadratura per inquadratura, senza applicarle globalmente
- Il passaggio di un glint di evidenziazione scheda per scheda è stato bocciato due volte (Q4): per l'evidenziazione basta una barra di fondo statica nel colore d'accento, il dinamismo lo dà lo schiacciamento con rimbalzo
- Stesso vocabolario di movimento di history-list-stack (parte finale della scheda document-typewriter-reveal) — nello stesso video la stessa tecnica fa il protagonista una sola volta (P4), quando si usano entrambe una delle due deve essere declassata a comprimaria
- I parametri di anticipation/gerarchia del trascinamento sono ispirati ai 12 principi Disney (versione condensata inclusa nella skill pixel2motion), non sono un caso di riferimento dell'utente — sono un suggerimento predefinito e non una regola; in caso di conflitto con un caso di riferimento vince il caso di riferimento
- L'ampiezza del movimento di preparazione deve superare la soglia dell'occhio (caso di riferimento deck-deal 2026-07-09: con ampiezza piccola l'utente non ha percepito nulla, solo ingrandendo di 12 volte è passato) — dopo il rendering controllare da soli «si vede la tensione senza guardare fotogramma per fotogramma?»

## Implementazione di riferimento
demos/ui-entrance/list-stack-press/ListStackPress.tsx (originale template/src/aifl/live/ScenePapers.tsx)
