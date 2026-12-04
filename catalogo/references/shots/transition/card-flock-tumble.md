---
name: card-flock-tumble
in breve: tre card di pagine UI volano in 3D dal bordo laterale sottile fino a fermarsi a scalinata (sempre nitide, sulla spline continua, fluidissime); da ferme continuano a ruotare lentamente senza fermarsi, poi si raccolgono rapidamente risucchiate al centro, fanno esplodere un singolo anello di fumo turbolento che si espande, e chiude una scritta gigante che attraversa lo schermo
quando usarla: segmento di picco d'energia (transizione esplosiva dal gruppo di pagine funzione allo slogan del brand); tono da campo scuro neon/aurora; passaggio in cui le «capacità multi-pagina» si condensano in una sola frase
durata: volo ~1.5s + rotazione lenta in mostra ~0.3s + raccolta 0.3s + anello di fumo + scritta gigante ~2s; segmento intero 4.5s
energia: altissima (da usare come vertice di energia di tutto il video)
---

## Intento
Tre card di pagina volano in 3D come carte da gioco lanciate e si mettono in fila, si presentano da ferme e poi vengono risucchiate in un istante al centro, facendo esplodere un anello di fumo; la scritta gigante del brand esce attraverso l'anello — «mostra delle capacità → collasso di energia → esplosione dello slogan» in un unico respiro. Tre punti decisivi: **fluidità** (bordo laterale → volo → posizione finale su una sola spline Catmull-Rom con derivata continua; gli scatti di un'interpolazione a tratti vengono notati), **non fermarsi mai** (da ferme le card mantengono una rotazione lenta a bassa velocità angolare fino alla raccolta; un tratto statico è stato bocciato con «non fermarti, continua a ruotare» — nel segmento di picco non ci sono fermo immagine), **nitidezza totale** (motion blur/sfocatura di profondità eliminati del tutto, bocciati con «non aggiungere effetti di sfocatura»).

## Cuore del movimento
- Volo: ciascuna delle tre card segue una spline Catmull-Rom k0 (bordo sottile vicino a 90°) → k1 (metà del volo) → k2 (posizione finale a scalinata), guidata da Easing.out(cubic), ~44f
- Rotazione lenta da ferme: deriva idle ry +0.34°/f, rx -0.1°/f, rz +0.05°/f (ingresso con quadrato su 14f per evitare lo scatto nel raccordo con la spline), che non si ferma fino all'istante della raccolta
- Raccolta: 10f con Easing.in(quad), dalla posa di rotazione lenta accelera direttamente verso il centro rimpicciolendosi, con opacità piena per il primo 60% (il movimento di «risucchio» deve essere chiaramente leggibile)
- Nucleo di flash: nello stesso fotogramma in cui il risucchio arriva al punto (70f), un grumo bianco incandescente al centro + una micro-sovraesposizione del 12% su tutto lo schermo, con decadimento esponenziale in 6f, e l'anello nasce dal flash — riempie il vuoto di energia tra la raccolta e la scritta gigante; solo luce radiale, nessun anello geometrico a contorno e nessuna particella (entrambi sono stati bocciati nei casi di riferimento)
- Anello di fumo: **uno solo** (più anelli sono stati bocciati), feTurbulence con tre gruppi di spostamento (bordo sfilacciato / macchie chiare / macchie scure) + gradiente dall'alto crema-pesca → rosa → viola (banda aurora), sovrapposto in screen — bordo sfilacciato rotto, chiazze chiare e scure, espansione che rallenta e cresce lentamente, decadimento lentissimo con lunga permanenza, nessuna luce da superficie d'acqua al centro; zero residui di particelle
- Scritta gigante: 4f dopo la raccolta (74f) «piomba» dentro — 14f snappy da 1.22 a 1, la spaziatura delle lettere si stringe da +0.06em a −0.025em, poi cresce lentissimo senza fermarsi; riempimento con gradiente verticale dal nucleo pieno bianco incandescente al lilla tenue + doppio bagliore rosa-viola (più luminoso nell'istante dell'atterraggio, poi cala), 282px in corsivo che attraversa circa l'80% della larghezza dell'immagine; il sopratitolo dentro il centro dell'anello in alto (demo: il logo video-shotcraft tracciato + marchio in minuscolo) e la frase da 44px sotto (breve frase del brand) salgono sfalsati, e l'ultimo fotogramma è il poster di pubblicazione
- Sfondo: due righe di muro di lettere da 300px a contorno lilla monocromatico che scorrono lentamente in direzione opposta + una luce principale aurora dietro le card che sostiene il gruppo di card; durante la raccolta il muro di lettere si contrae verso il centro con il risucchio e sfuma. Il gruppo di card, il punto di raccolta, il centro dell'anello e la scritta gigante condividono lo stesso centro (centro dell'immagine spostato in basso di 30px)

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| Distanza/dimensione delle tre card | fortemente sovrapposte in una pila a scalinata, scale 1.6–1.74 | Caso di riferimento di due giri di rilancio: «avvicinale ancora, ingrandiscile ancora» — la scalinata deve leggersi come un gruppo, non come tre card |
| Rotazione lenta da ferme | ry ~0.34°/f continuo | **Non devono stare ferme** (caso di riferimento); >1°/f si legge come non ancora ferme |
| Durata della raccolta | 10f ease-in | La versione da 22f è stata bocciata con «deve essere veloce»; l'uscita anticipata dell'opacità = risucchio illeggibile (caso di riferimento di rifacimento) |
| Anello di fumo | un solo anello, bordo turbolento sfilacciato, decadimento lentissimo | Più anelli sono stati bocciati; la versione con anello neon liscio/particelle è stata bocciata — ricreare la texture turbolenta confrontandosi con i fotogrammi fitti del video originale |
| Sfocatura | zero blur per tutta la durata | Aggiungere blur al volo/alla raccolta è stato bocciato in entrambi i casi |
| Spline | una sola Catmull-Rom per tutto il percorso | Il lerp a tratti ha gradini di velocità; «fluido e scorrevole» è la parola testuale del verdetto |
| Ingresso della scritta gigante | 4f dopo che la raccolta arriva al punto, 14f snappy 1.22→1 + spaziatura che si stringe | La versione originale aspettava 14f prima di far comparire la scritta, e nel mezzo c'era solo un nero con un piccolo anello, il picco restava senza fiato; un ingrandimento lento (0.7→1 / 34f) si legge come dissolvenza, non come un colpo |
| Nucleo di flash | nucleo bianco incandescente radiale + micro-sovraesposizione 12% su tutto lo schermo, decadimento in 6f | Senza di esso l'anello sembra comparire dal nulla; aggiungere un anello luminoso a contorno lo rende subito dozzinale (caso di riferimento identico a quello dell'anello di fumo) |

## Insidie note
- La demo è stata tarata su materiale in scala di grigi/segnaposto — i parametri sono un punto di partenza della taratura, non la versione definitiva sul campo; al primo uso reale vanno riverificati con materiale vero
- Caso di riferimento sulla texture dell'anello di fumo: gli anelli grafici puliti (cerchio a contorno/onde concentriche) sono stati bocciati per tre giri; la versione finale, con il bordo sfilacciato turbolento di feTurbulence, è stata tarata fotogramma per fotogramma sui fotogrammi fitti del video originale — «deve essere uguale»; il divario residuo è che il campo di rumore è statico (rotazione complessiva + crescita), senza scorrimento turbolento fotogramma per fotogramma, e a guardare molto da vicino il senso di flusso è debole
- L'anello di fumo è l'onda lunga del collasso di energia, non un punto di colpo celebrativo — è vietato aggiungere particelle da coriandoli

## Implementazione di riferimento
demos/transition/card-flock-tumble/
(CardFlockTumble.tsx)
Video originale: clickup-30.mp4
