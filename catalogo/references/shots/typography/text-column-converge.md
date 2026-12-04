---
name: text-column-converge
in breve: confronto a due parole che si chiude — a sinistra «NEW», a destra la parola della caratteristica, inchiodate ai due lati con margini di schermo uguali, si alternano con taglio netto e senza alcuna contrazione per tutto il tempo; solo all'ultima parola, un'unica volta con ease-in-out, scivolano verso il centro e si incastrano formando una locuzione, il testo piccolo sotto compare quasi con taglio netto; scheda di testo di tipo rivelazione finale
quando usarla: paragrafi in cui un elenco di caratteristiche converge sul nome del prodotto/slogan (stile «NEW × una serie di caratteristiche → NEW <nome del prodotto>»); recap in stile keynote, rivelazione di un numero di versione
durata: alternanza 7–16f/parola × 8–9 parole + chiusura ~36f + fermo dopo il testo piccolo; l'intero tratto circa 5–6s
energia: medio-bassa (ritmo da macchina, atmosfera da elenco di specifiche in piccolo, non un testo che sbatte)
tag: outro
---

## Intento
Le due parole, piazzate a sinistra e a destra come in una pagina di indice, sembrano un semplice sottotitolo che alterna; solo quando l'ultima parola
si ferma lo spettatore scopre che i due lati sono in realtà due metà della stessa frase — l'unica chiusura continua ricostruisce l'intero tratto
di alternanza come «preparazione della suspense». Il punto vitale è **l'inchiodatura**: durante l'alternanza le posizioni delle due parole non si muovono di un pixel,
i margini di schermo a sinistra e a destra sono perfettamente uguali (misurato sul video originale 412 vs 413@1280), qualsiasi contrazione graduale
anticiperebbe la chiusura e diluirebbe la rivelazione in una barra di avanzamento. La chiusura può avvenire una volta sola, e deve essere
dopo l'ultima parola — questa è una rivelazione finale, non un movimento continuo.

## Cuore del movimento
- Il bordo sinistro della parola di sinistra e il bordo destro della parola di destra sono inchiodati ciascuno al margine di schermo uguale (misurato sul video originale 412/413px
  @1280, ×1.5 → 618/1302@1920); la parola di destra, lunga o corta, è sempre posizionata dal bordo destro
- L'alternanza delle parole è a taglio netto puro, con un numero di fotogrammi di permanenza non uniforme (16/12/9/8/7/8/10/12f, ritmo da macchina
  con un tocco umano); durante tutta l'alternanza la distanza non si contrae mai (caso di riferimento: la versione con contrazione graduale è stata respinta dall'utente e rifatta)
- **L'unica chiusura**: ~10f dopo che l'ultima parola si è fermata, uno scorrimento continuo di ~1.2s (36f) con ease-in-out
  (cubic), le due parole scivolano fino a fermarsi centrate sulla mezzeria dello schermo
- Il punto di arrivo della chiusura si calcola sul passo reale del font a larghezza fissa (0.6em+letterSpacing × numero di caratteri),
  le due parole si incastrano esattamente con uno spazio, senza sovrapposizioni né fessure; niente scala stamp, niente secondo spostamento di compensazione
  (demo: otto parole di caratteristica di video-shotcraft che si alternano, l'ultima è il marchio tutto minuscolo video-shotcraft, il punto di arrivo si calcola con `NEW ` + il numero di caratteri del marchio;
  il testo piccolo è la seconda metà della frase breve del marchio "CRAFT THE SHOT.")
- ~18f dopo la fermata, il testo piccolo in corsivo compare quasi con taglio netto (dissolvenza rapida di 4f, spostamento zero), con lo stesso
  bordo sinistro dell'intera riga e corpo uguale a quello del testo
- Resa visiva: fondo scuro freddo + luce zenitale tenuissima + vignettatura/grana; nell'istante del cambio di parola 1 fotogramma di luminosità aumentata; NEW durante l'alternanza è grigio secondario,
  durante la chiusura si illumina seguendo il progresso fino al colore principale; lo scorrimento della chiusura aggiunge motion blur orizzontale in base alla velocità (≤4px, a riposo 0);
  la demo dura in tutto 180f (esporta `TEXT_COLUMN_CONVERGE_DURATION`)

## Parametri
| Parametro | Valore tipico | Come si sente a regolarlo |
|------|--------|----------|
| margine di schermo | 618px@1920 (**misurato sul video originale** 412/413@1280 ×1.5) | una differenza sinistra/destra >2px si legge come non allineato; il margine è l'identità di questa scheda, non cambiarlo in sezione aurea |
| permanenza della parola | 7–16f non uniforme | una permanenza uniforme si legge come un metronomo; <7f non si fa in tempo a leggere la parola |
| attivazione della chiusura | ultima parola ferma +10f (misurato sul video originale 32.4→32.7s) | se il periodo di fermata è troppo breve, lo spettatore non si accorge che «questa parola non cambia più» e lo scorrimento è già iniziato |
| durata della chiusura | 36f ease-in-out cubic (**misurato sul video originale** ~1.2s di scorrimento continuo) | <24f si legge come un rimbalzo che torna al posto; >50f si legge come un trascinarsi |
| passo dell'incastro | 0.6em+letterSpacing/carattere, font a larghezza fissa | con un font non a larghezza fissa il passo è imprevedibile, ci saranno sovrapposizioni o fessure |
| corpo | 42@1080p (**misurato sul video originale** altezza del carattere ~20/720) | questo tratto ha l'atmosfera da elenco di specifiche in piccolo, ingrandito a 60+ diventa un testo che sbatte (per il colpo di martello su una parola usare outline-word-fill) |
| comparsa del testo piccolo | fermata +18f, dissolvenza rapida di 4f a spostamento zero (nel video originale compare direttamente tra 34.4→34.6s) | aggiungendo uno scorrimento in entrata/una lunga dissolvenza si ruba la scena alla chiusura |

## Insidie note
- la demo è tarata su materiale in scala di grigi/segnaposto — i parametri sono un punto di partenza, non la versione
  definitiva; il primo uso reale va ricontrollato con il materiale vero
- si sovrappone al territorio di type-rhythm-sync (ritmo delle proprietà del testo)/beat-cut-moves (ritmo dei tagli netti):
  quelle due sono «l'alternanza stessa è il contenuto»; il punto vitale di questa scheda è la rivelazione finale con **posizione inchiodata + un'ultima chiusura**,
  mentre l'alternanza è solo preparazione. Se il paragrafo non ha una «rivelazione con chiusura» non usare questa scheda
- la chiusura può avvenire una sola volta — la versione con contrazione graduale, che stringeva di un gradino a ogni parola cambiata, è stata smentita dal confronto con il video originale
  ed eliminata, non farla rivivere
- serve un font a larghezza fissa (la demo usa SF Mono); con un font proporzionale il punto di arrivo dell'incastro non si calcola con precisione
- nel video originale l'istante del cambio di parola ha 1 fotogramma di lampo di luminosità (sensazione da cambio di riga di macchina da scrivere), la demo lo ha ripristinato con 1f di aumento di luminosità;
  un lampo >1f si legge come un guasto

## Implementazione di riferimento
demos/typography/text-column-converge/
(TextColumnConverge.tsx)
Video originale: raycast-teams.mp4 28–36s
