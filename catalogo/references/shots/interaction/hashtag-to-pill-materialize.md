---
name: hashtag-to-pill-materialize
in breve: materializzazione di una parola-tema digitata — al centro viene digitato "#word" (cursore rosso pieno sempre acceso), con 1 fotogramma di stacco netto (hard cut) diventa una grande etichetta a capsula, dopo un hold si rimpicciolisce e scorre a sinistra fino alla posizione dell'etichetta nella pagina, poi un altro stacco netto di 1 fotogramma rivela la pagina finita; scheletro ritmico «due stacchi netti, uno scorrimento»
quando usarla: sezioni dimostrative di funzioni di tag/categorie/parole chiave (digitare un tag in un'app di note, aggregazione per tema); narrazione in tre tempi «digitazione → diventa entità della UI → si colloca nel prodotto finito»
durata: 120f (4s) — digitazione ~40f + capsula a stacco netto hold ~18f + rimpicciolimento e spostamento ~14f + quiete di ~1.2s dopo lo stacco netto di rivelazione (video originale 18–21.5s)
energia: media (netta e pulita, la spinta viene dallo stacco netto, non dai rimbalzi)
tag: typography
---

## Intento
Il modo consueto di trasformare un testo in un'entità è dissolvenza/morph/espansione; la scomposizione fotogramma per fotogramma del video originale dimostra che Bear fa il contrario:
**la materializzazione è uno stacco netto di 1 fotogramma** — il fotogramma prima c'è ancora testo + cursore, quello dopo c'è già la capsula completa, senza espansione, senza cross-fade, senza rimbalzo. Lo stacco netto dà la certezza del «zac, fatto»,
qualsiasi sfumatura ammorbidirebbe l'«entità» in un «effetto». Lo scheletro dell'intera sequenza è **due stacchi netti con uno scorrimento in mezzo**: stacco netto di materializzazione → rimpicciolimento e spostamento morbidi fino al posto → stacco netto che rivela la pagina finita. L'unico movimento continuo (il rimpicciolimento con spostamento) è incorniciato da due stacchi netti, ed è per questo che appare insieme rapido e stabile. Questo scheletro ritmico è il punto vitale:
se una qualsiasi delle tre fasi cambia natura (stacco netto trasformato in sfumatura, scorrimento trasformato in stacco netto) l'intera scheda crolla.

## Cuore del movimento
- Fase di digitazione: un sans-serif geometrico (carattere alla Futura) digita al centro "#word", **il cursore rosso pieno resta sempre acceso senza lampeggiare**
  (misurato sul video originale, non aggiungere blink); ritmo da mano umana 4–6f per carattere con jitter deterministico
- **Materializzazione = stacco netto di 1 fotogramma**: l'intero livello testo+cursore scompare, nello stesso fotogramma compare una capsula grigio chiaro senza bordo
  + icona + parola (stessa dimensione del testo, nella stessa posizione, # sostituito dall'icona); è consentito solo
  un micro-assestamento di 3f 1.03→1 per evitare la rigidità
- Hold della capsula ~0.6s → un unico tratto bezier easeInOut la rimpicciolisce e la sposta a sinistra (~0.55x,
  ~14f) fino alla posizione dell'etichetta nella pagina, posizione/scala con la stessa curva e gli stessi estremi, senza spezzarsi a metà percorso
- Dopo l'atterraggio, **di nuovo uno stacco netto di 1 fotogramma** rivela la pagina finita: colore di fondo/titolo/testo/colori della capsula
  cambiano tutti nello stesso fotogramma, poi chiusura davvero ferma
- Punti di implementazione: la capsula va disegnata con il corpo grande e scalata con un transform complessivo,
  e transformOrigin deve essere 0 0 con la translate eseguita per prima, altrimenti il centro dell'atterraggio deriva

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| ritmo di digitazione | 4–6f per carattere (video originale ~6 caratteri/secondo), jitter mulberry32 | Un intervallo uniforme si legge come digitazione a macchina; il cursore deve restare sempre acceso (**misurato sul video originale**, non lampeggia) |
| materializzazione | **stacco netto di 1 fotogramma** (nel video originale, misurato fotogramma per fotogramma, nessuna transizione) + micro-assestamento 3f 1.03→1 | Aggiungendo dissolvenza/espansione degrada subito a un normale morph; un micro-assestamento >4f si legge come rimbalzo |
| geometria della capsula | 740×236@1920 (**misurato sul video originale** 493×157@720p ×1.5), senza bordo | La capsula deve essere «larga fino all'eccesso» per dare senso di entità; con un bordo si legge come pulsante |
| hold | ~18f (0.6s, **misurato sul video originale**) | <12f lo spettatore non ha visto com'è fatta la capsula e questa è già volata via |
| rimpicciolimento e spostamento | ~0.55x (**misurato sul video originale** 273/493), 14f, bezier(0.5,0,0.25,1) | Scala e spostamento devono avere la stessa curva; se regolati separatamente si leggono come due animazioni |
| rivelazione | atterraggio +3f e poi 1 fotogramma di stacco netto sull'intera pagina | Se la rivelazione è una transizione, il secondo stacco netto non c'è più e metà dello scheletro crolla |

## Insidie note
- la demo è stata tarata su scale di grigio/materiali segnaposto — i parametri sono un punto di partenza per la taratura, non la versione definitiva per la produzione;
  al primo uso in produzione vanno ricontrollati con materiali reali
- Sovrapposizione di dominio con typewriter-moves (presentazione della digitazione) e ui-to-brand-morph (formazione per morph sfumato):
  il punto vitale di questa scheda è la **materializzazione con stacco netto, non con morph sfumato** — se ti viene voglia di aggiungere una transizione,
  usa quelle due schede invece di modificare questa
- Una versione iniziale si era inventata un tratto «la capsula entra in volo e scivola dal basso nella scheda di nota»; il confronto con il video originale l'ha smentito ed è stato eliminato;
  non resuscitare il tratto di volo
- transformOrigin predefinito 50% 50% fa derivare il centro dell'atterraggio nello scalare di (1−s)×metà larghezza,
  quindi serve origin 0 0 + translate fino al centro di destinazione e poi scale (commento nella demo)
- Differenze residue rispetto al video originale: carattere ripiego al posto di Futura nel peso, scarto dell'ordine di ~10px nella spaziatura del testo nel fotogramma di rivelazione;
  ritmo e istanti degli stacchi netti sono già allineati fotogramma per fotogramma. Il contenuto della demo è stato portato nel mondo di video-shotcraft
  (video originale "#music" + nota musicale → "#shots" + icona del ciak, pagina finita "My favorite shots"),
  la parola-tema ha la stessa lunghezza di quella originale, la geometria della capsula non cambia

## Implementazione di riferimento
demos/interaction/hashtag-to-pill-materialize/
(HashtagToPillMaterialize.tsx)
Video originale: bear-app.mp4 18–21.5s
