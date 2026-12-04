---
name: bottom-push-stack-wipe
in breve: cambio capitolo con spinta dal bordo inferiore — la nuova scena, colore di fondo incluso, entra a schermo intero spingendosi verso l'alto dal bordo inferiore ed espelle fisicamente la vecchia fuori dall'inquadratura; tre capitoli di fila, ciascuno con un fondo saturo diverso, e il contenuto resta ancorato al sistema di coordinate del proprio fondo e si muove con esso
quando usarla: scheletro dei cambi capitolo di un video prodotto a più capitoli (un punto di forza e un colore di fondo per capitolo); passaggi in cui serve un «ritmo da pagina che gira» per tutto il video
durata: demo con tre spinte di fila 170f (~5.7s); singola spinta di ingresso 26f + hold nel capitolo ~1.2s
energia: media
---

## Intento
wipe-transitions è un bordo che spazza lo schermo mentre né la pagina vecchia né la nuova si muovono; page-turn è la vecchia pagina che si apre a battenti e scivola via. Questa scheda è un terzo tipo di fisicità: **il nuovo capitolo spinge fuori il vecchio** — due schermate entrano in contatto rigido e si spostano alla stessa velocità nella stessa direzione, come un distributore automatico che impila. Il punto decisivo è «il colore di fondo si muove con tutto lo schermo»: fondo + scheda con finestra + barra decorativa saldati in un unico blocco che entra dal bordo inferiore, così lo spettatore legge «è cambiato il mondo», non «è cambiata la scheda». Un ease-out pesante (entra veloce, si ferma lento) dà all'ingresso la sensazione di un atterraggio secco; l'ombra di giunzione di 40px sul bordo superiore è la prova del contatto fisico tra le due schermate. Con tre capitoli di fila e fondi al massimo della saturazione, il cambio capitolo diventa il metronomo dell'intero video — il video originale di slack costruisce tutto il suo scheletro su questo solo espediente.

## Cuore del movimento
- Ogni capitolo è un livello a schermo intero: `translateY` va da +1080 a 0, e il capitolo vecchio viene spinto contemporaneamente a −1080 — i due livelli si spostano in modo rigorosamente sincrono con la stessa curva; qualsiasi differenza di velocità si legge come «scivolamento con compenetrazione»
- Curva di ingresso = ease-out pesante `cubic-bezier(0.12, 0.9, 0.2, 1)` (entra veloce, si ferma lento), completata in 26f (~12f già al 95%); la y del capitolo i = (1−progresso del proprio ingresso)×H − progresso dell'ingresso del successivo×H, un'unica formula che governa sia l'entrata sia l'uscita; l'intera pila riceve un blur direzionale verticale proporzionale alla velocità
- Il bordo superiore del nuovo capitolo porta un'ombra di giunzione sfumata di 56px (tinta scura del nuovo capitolo con la sua tonalità, da 0.42 a trasparente, appoggiata sul vecchio capitolo) + un bordo illuminato di 2px sul bordo superiore del nuovo capitolo, che torna a zero a spinta conclusa — la sensazione fisica di contatto della «spinta fuori» dipende tutta da questo
- La demo è in stile «poster svizzero» (prodotto video-shotcraft, un punto di forza per capitolo): il capitolo 0 è l'apertura quasi nera, poi tre capitoli blu cobalto #2d4cff / arancio vermiglio #ff4d1f / lime acido #cdf23a (testo scuro), con tonalità distanziate di circa 120°; in ogni capitolo, colonna sinistra con sopratitolo + titolo di due righe ultra-bold da 116px + didascalia da 40px, colonna destra con una grande card UI a caratteri grandi progettata per l'inquadratura (conversazione con l'agente / timeline dei beat / pipeline di consegna); la tavolozza è illuminata in alto a sinistra e scurita in basso a destra, con la stessa direzione di luce delle ombre delle card
- Tutte le animazioni interne al capitolo partono dopo la spinta: il titolo sale da sotto la linea solo 12f dopo l'inizio dell'ingresso (già al 95%), e i piccoli gesti della UI (digitazione → comparsa del messaggio / onda sonora che passa il testimone all'inquadratura corrente / passaggi di consegna spuntati uno a uno) vanno nell'hold
- Intervallo tra le spinte ~44f (la demo parte a 22/66/110f); il livello uscito dall'inquadratura viene smontato in tempo; il tratto finale ha 28f di avvicinamento lentissimo dell'1.5%

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| Durata dell'ingresso | 26f, ease-out pesante | <20f si legge come stacco lampo; a velocità lineare costante si legge come serranda e la sensazione di «colpo secco» sparisce del tutto |
| Hold tra i capitoli | ~18f fermo + coda della spinta, permanenza totale nel capitolo ~44f | Il capitolo è la zona in cui il contenuto recita; sotto i 25f lo spettatore viene spinto via prima di aver capito |
| Ombra di giunzione | bordo superiore 56px, tono scuro del colore del capitolo a 0.42 sfumato + bordo illuminato di 2px | Senza di essa le due schermate sembrano scorrere come immagini sovrapposte; oltre 80px si legge come se il nuovo capitolo avesse un bordo nero proprio |
| Colore di fondo | un colore saturo per capitolo, tonalità distanziate tra capitoli adiacenti | Con capitoli adiacenti della stessa famiglia di colore il «cambio capitolo» si legge come «ritocco»; un capitolo in scala di grigi può fare solo da capitolo 0 |
| Contenuto ancorato | scheda con finestra / barre decorative con coordinate assolute interne al capitolo | Se il contenuto è posizionato rispetto al viewport, «galleggia» sull'animazione di spinta e si vede l'errore |
| Numero di spinte | 2–4 capitoli | Una sola spinta non fa ritmo; oltre 4 lo spettatore comincia a contare i colori di fondo e si stanca |

## Insidie note
- La demo è stata tarata su materiale in scala di grigi/segnaposto — i parametri sono un punto di partenza della taratura, non la versione definitiva sul campo; al primo uso reale vanno riverificati con materiale vero
- Ripartizione dei ruoli con wipe-transitions: in quella scheda né la pagina vecchia né la nuova si muovono e un solo bordo geometrico che spazza lo schermo fa il passaggio (neutra, usabile ovunque); questa scheda muove entrambe le pagine ed espelle con contatto rigido (ha fisicità e porta con sé il ritmo dei capitoli) — per una singola giunzione usa quella, per lo scheletro dell'intero video usa questa
- Stesso livello di scelta delle tre varianti di shot-transitions: questa scheda è di energia media e ha direzione fissa verso l'alto; per giunzioni che richiedono un grande salto di energia (per esempio l'ingresso nell'outro) cede il posto al flash bianco
- L'uniformità di direzione è ciò che dà la sensazione di scheletro: tutti i capitoli del video entrano dal bordo inferiore, e se a metà si passa a una spinta da sinistra o dall'alto il metronomo si disfa — se serve cambiare direzione, non usarla come scheletro
- Mentre la spinta è in corso i due capitoli sono sullo schermo insieme, entrambi livelli a schermo intero — le animazioni interne al capitolo (ingresso delle card ecc.) devono evitare la finestra di 26f della spinta (aspettare almeno il 95% di atterraggio), altrimenti entrambi i capitoli si muovono e lo sguardo non ha un punto di ancoraggio
- Nell'uso reale i fondi vanno presi dalla fascia satura della palette del brand; se la saturazione del fondo è insufficiente, il rapporto di subordinazione «scheda con finestra ancorata al fondo colorato» non si legge e degrada in «card che cambiano ciascuna sfondo»

## Implementazione di riferimento
demos/transition/bottom-push-stack-wipe/
(BottomPushStackWipe.tsx)
Video originale: slack-promo 22–27s
