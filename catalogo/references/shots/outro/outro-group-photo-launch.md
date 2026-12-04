---
name: outro-group-photo-launch
in breve: gli elementi di tutto il video arrivano in volo da ogni lato e circondano il wordmark per la foto di gruppo; con atterraggio della camera a gru, luce da palcoscenico e polvere dorata si costruisce la chiusura da presentazione di lancio
quando usarla: outro/chiusura del marchio; l'inquadratura finale «foto di famiglia» per un prodotto con molte funzioni
durata: circa 4.8s (145f)
energia: di picco (il punto più alto di tutto il video)
---

## Intento
Richiamare per la foto di gruppo un elemento rappresentativo per ciascuna funzione già mostrata, con il wordmark che entra per ultimo, in chiusura: l'ultima cosa che lo spettatore ricorda prima di andarsene è «queste cose appartengono allo stesso prodotto». Lo standard deve essere da presentazione di lancio: l'energia va spinta al punto più alto di tutto il video.

## Cuore del movimento
- 9 elementi di pagina (nav/card/barre di contenuto/campo di ricerca/barra delle statistiche/intestazione del documento) volano dentro da quattro lati con rotazione; nel tratto di volo si applica un motion blur direzionale in base alla velocità, e all'atterraggio si compattano (l'ombra di contatto si stringe + una leggera pressione dell'1.5%, senza far brillare i singoli elementi, Q4)
- Il wordmark (demo: marchio video-shotcraft + wordmark, il sopratitolo è la frase breve del marchio) entra lettera per lettera in letterpress, tutti gli altri «fanno un passo indietro» per lasciare spazio al protagonista; la rule cresce e le linee di prolungamento partono a raggiera
- Movimento di camera a gru: lo strato della foto di gruppo, nel suo insieme, scende con rotateX 4°→0 + scale, poi avanza lentamente
- Il trio di atmosfera da presentazione: una banda di luce che spazza all'apertura, la luce da palcoscenico dietro il wordmark, polvere dorata che sale
- La pagina di sfondo diventa blur e dà profondità di campo

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| ingresso degli elementi | 9 elementi cue, dal fotogramma 4 uno ogni 3f, ciascuno vola per 12f; punto di partenza spostato di ±360–500px; ordine di rendering = ordine dei cue, chi arriva dopo si sovrappone | ogni funzione già mostrata deve avere il suo elemento rappresentativo (voce di autocontrollo Q8), se ne manca una lo spettatore se ne accorge |
| easing dell'ingresso | bezier(0.34,1.4,0.44,1) | lezione citata nel commento del codice: il vecchio bezier(0.25,0.9,0.3,1) «never crossed 1», non ha un vero overshoot — per far rimbalzare l'atterraggio y1 deve essere >1 |
| atteggiamento in volo | in volo rot×2→settled rot (entro ±5°), scale ×1.12→1; motion blur direzionale in base alla velocità sullo schermo (0.3×px/fotogramma, tetto 22); atterraggio cue+9→16f con ombra di contatto che si stringe + leggera pressione dell'1.5% | gli angoli finali vanno tenuti entro ±5°: la foto di gruppo deve essere ordinata ma non rigida |
| passo indietro | all'ingresso del wordmark, a 42–50f tutti opacity −12%, saturate −8% | quando entra il protagonista le comparse devono cedere il posto, altrimenti il wordmark non regge il confronto con i 9 elementi |
| movimento di camera a gru | `perspective(1400px) rotateX(4°→0) scale(1.06→1)` scende nei primi 40f, poi avanza lentamente +0.035 (dal fotogramma 36 in-out partenza a velocità zero, per agganciarsi alla gru senza scatti) | l'ampiezza della gru è proprio così piccola (4°) e basta per la sensazione di «atterraggio di camera», più grande fa venire il capogiro (ipotesi) |
| trio di atmosfera | banda di luce 2–14f (overlay largo 600px con opacity di picco 0.12); luce da palcoscenico 42→50→58f 0→0.5→0.25; polvere dorata: 20 granelli di 2.4–4.2px con alone caldo, opacity 0.35–0.7 con leggero sfarfallio + 6 macchie di luce sfocate in primo piano, tutti i parametri derivati dall'index in modo deterministico | i parametri di particelle/luci devono derivare in modo deterministico (regola ferrea: il rendering deve essere riproducibile); oltre 30 granelli la polvere dorata comincia a sembrare neve (ipotesi) |
| wordmark | la demo usa il marchio video-shotcraft + wordmark tutto minuscolo (font del marchio 118px): il marchio si comprime per primo a 38f, lettere con delay=42+i·1.8, 8f, con lo stesso letterpress; rule che cresce 58→70f, ai due estremi linee di prolungamento da 190px che partono in 8f e sfumano in 6f; spaziatura che respira 62–66f; pagina di sfondo blur 0→14 entro 24f; dopo l'assestamento sign-off hold di 30f | il wordmark assestato deve rimanere fermo per un secondo pieno (versione definitiva R1); l'outro non aggiunge caption di spiegazione, per restare pulito (eccezione C1) |

## Suono
Frase fissa in tre battiti: riser-cine accompagna il montaggio (nel video modello fissato a f945) → impact-deep-whoosh inchioda lo stamp del wordmark (f980, vol 0.55, picco di tutto il video) → sparkle sottolinea la rule (f1005). È l'unica frase di sezione che non è mai stata modificata dopo la versione definitiva del video modello (S2; dettagli in sound-design 4.3).

## Insidie note
- La prima stesura della chiusura è quasi sempre troppo prudente (Q8: firma silenziosa → foto di gruppo → presentazione di lancio, tre livelli di rilancio) — fin dalla bozza va dato lo standard «come il lancio di un prodotto», con gru/luce da palcoscenico/particelle a sufficienza
- La struttura viene prima degli effetti: prima la struttura «ingresso da quattro lati per la foto di gruppo», poi si rilancia l'atmosfera; accatastare direttamente effetti non dà uno scheletro
- La tagline dell'outro va controllata contro il testo sotto il wordmark (caso di riferimento P4 dedupe): la stessa frase compare una sola volta in tutto il video

## Implementazione di riferimento
demos/outro/outro-group-photo-launch/OutroGroupPhotoLaunch.tsx (originale template/src/aifl/live/SceneOutroLive.tsx; per la durata dei 30f di sign-off hold vedere la timeline in template/src/aifl/Main.tsx)
