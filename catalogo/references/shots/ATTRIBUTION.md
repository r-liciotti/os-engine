# Fonti e licenze delle schede di inquadratura (48 schede aggiunte ad agosto 2026, 38 rimaste dopo lo snellimento di ottobre 2026)

Le tecniche di movimento di questo lotto di schede sono state studiate a partire da video promozionali di prodotto pubblicati e da pagine di progetti open source. **Tutte le implementazioni sono state riscritte da zero** (re-implemented from scratch): il repository non contiene alcun frammento di video originale, screenshot, risorsa artistica o elemento di brand; i testi, i colori e i contenuti UI delle implementazioni sono tutti modelli segnaposto neutri. Gli autori originali non hanno partecipato a questo progetto, e le fonti indicate nelle schede servono solo come omaggio e tracciamento della ricerca («solo riferimento, reimplementazione»).

## Limiti legali (importante)

- Le **tecniche / i procedimenti** astratti di movimento (struttura dei tempi, idee di easing, logica di orchestrazione) rientrano in genere nell'ambito dei metodi e delle idee; ma **l'espressione concreta** (le immagini del video originale, la grafica, i testi, gli elementi di brand, la presentazione audiovisiva complessiva riconoscibile) è protetta da diritto d'autore, marchio e altri diritti. Questo progetto studia solo le prime, ed evita di copiare la seconda con la riscrittura integrale, la rimozione dei brand e la sostituzione con segnaposto.
- Il fatto che un'opera di origine sia «pubblicata» **non equivale** a concedere il permesso di replicarla o di farne derivati. Questa tabella registra il tracciamento della ricerca, non un titolo di autorizzazione; per le fonti senza permesso esplicito ci si affida alla pratica «riferimento alla tecnica + riscrittura indipendente, senza materiale originale», e non a un'autorizzazione da parte dei titolari dei diritti.
- Se un titolare dei diritti ritiene che l'implementazione di una scheda costituisca ancora una copia della sua espressione concreta, può aprire un'issue, e modificheremo o rimuoveremo tempestivamente i contenuti e le indicazioni corrispondenti.

## Elenco delle fonti

Nota: la tabella seguente registra le fonti per **lotto di ricerca** (un lotto corrisponde a un video di riferimento o a un sito di riferimento, e copre le schede derivate da quel lotto); i file delle schede non portano di per sé l'indicazione della fonte, e l'attribuzione scheda per scheda è nella tabella in appendice, in fondo, «Mappatura delle fonti scheda per scheda».

| Lotto di ricerca | Fonte | Tipo | Stato |
|---|---|---|---|
| anime.js | https://animejs.com/ demo del sito ufficiale (GitHub: juliangarnier/anime) | Pagina di un progetto open source (progetto MIT; i diritti sulla presentazione grafica delle demo del sito appartengono all'autore) | Riferimento alla tecnica, reimplementato; non sono stati usati il suo codice né la sua grafica |
| remotion-bits.dev | https://remotion-bits.dev/ | Raccolta di esempi open source | Riferimento alla tecnica, reimplementato; non è stato usato il suo codice |
| x.com/amirdzm | Due opere motion pubblicate su X (circa 13s «Storyboard → Result» ecc.) | Opera personale (pubblicata, senza permesso di replica) | Riferimento alla tecnica, reimplementato; nessun materiale originale |
| x.com/1amanly | Opera motion pubblicata su X | Come sopra | Come sopra |
| x.com/Jerrythe2d | Opera motion pubblicata su X (circa 84s) | Come sopra | Come sopra |
| x.com/bohdanmotion | Opera motion pubblicata su X (circa 26s) | Come sopra | Come sopra |
| x.com/thiswillblossom | Annuncio concettuale SaaS pubblicato su X (circa 2.1s, quattro riquadri) | Come sopra | Come sopra |
| x.com/tvnxty | Video promozionale di brand/prodotto Firecrawl (circa 66s, pubblicato) | Video promozionale commerciale (pubblicato, senza permesso di replica) | Riferimento alla tecnica, reimplementato; nessun materiale originale |
| x.com/aizal_mp4 (alcune schede) | Video promozionale del prodotto Willow Voice (opera del motion designer aizal, circa 41s) | Video promozionale commerciale (pubblicato, senza permesso di replica) | Riferimento alla tecnica, reimplementato; nessun materiale originale |
| Douyin, Guanjishe (dy09) | Montaggio di un concept film sull'AI di Honor pubblicato dall'account Douyin «Guanjishe» (circa 22.6s) | Montaggio ripubblicato; il contenuto di fondo è un concept legato a un brand (coinvolge elementi del brand Honor) | Riferimento alla tecnica, reimplementato; il wordmark del brand è stato sostituito con una parola segnaposto neutra |
| Douyin, Jiang Jinglian (dy08, alcune schede) | Opera pubblicata dall'account Douyin «Jiang Jinglian» (circa 19.4s, verticale) | Opera personale (pubblicata, senza permesso di replica) | Riferimento alla tecnica, reimplementato; nessun materiale originale |
| reference/brand-scan | Su misura sull'immagine di riferimento fornita dall'utente | Esigenza interna | Implementazione originale |

> Limite di precisione noto: le fonti X / Douyin all'epoca sono state registrate per pagina dell'account, senza conservare l'URL di ogni singolo post (i video originali sono stati conservati solo in locale durante la ricerca, non sono entrati nel repository). Nella tabella sono state aggiunte, per quanto possibile, la durata e la descrizione del contenuto delle opere riconoscibili; per risalire alla fonte caso per caso, su questa base si può cercare nell'account corrispondente.

## Mappatura delle fonti scheda per scheda

Corrispondenza tra le 38 schede esistenti e i lotti di ricerca (dal registro della mappatura dei segmenti dei video originali del periodo di ricerca):

| Fonte | Schede |
|---|---|
| Demo del sito anime.js | `radial-wave`, `value-stagger-gradient` |
| remotion-bits.dev | `basic-3d-scene`, `blur-slide`, `card-stack`, `carousel-3d`, `cursor-flyover`, `flying-words`, `fracture`, `glitch-cycle`, `gradient-transition`, `list-reveal`, `mosaic-reframe`, `terminal-3d` |
| x.com/1amanly | `avatar-bracket-carousel`, `countdown-arc-scatter`, `pill-chip-slot-cycle-handled`, `radial-ripple-phone-chips` |
| x.com/Jerrythe2d | `bezier-source-converge-merge`, `chip-grid-single-select-blackout`, `doc-park-left-pill-deal`, `picker-carousel-feature-cycle`, `scan-bracket-sweep`, `vertical-word-roll-blur-cycle` |
| x.com/aizal_mp4 (Willow Voice) | `aurora-bloom-bg-flip`, `glass-pill-dictation-typing` |
| x.com/amirdzm (opera a) | `brace-expand`, `grain-dissolve` |
| x.com/bohdanmotion | `outline-word-fill`, `word-relay-geometry` |
| x.com/thiswillblossom | `quad-split-parallel-scenes` |
| x.com/tvnxty (video promozionale Firecrawl) | `product-card-progressive-assemble`, `research-card-stack-scroll` |
| Douyin, Guanjishe | `logo-shrink-wordmark-lockup`, `white-flash-logo-simplify-cut` |
| Su misura sull'immagine di riferimento dell'utente (brand-scan) | `assemble-then-type-flyin`, `scanline-annotate-focus`, `scanline-assemble-flyin` |
