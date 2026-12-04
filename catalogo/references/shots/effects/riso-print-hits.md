---
name: riso-print-hits
in breve: fotogramma d'urto con errore di registro di stampa — riso-misregistration-hit, colpo singolo: nell'istante in cui il titolo si schianta e si ferma si spacca in due matrici riso a due colori, trema due volte e va a registro con uno «schiocco»
quando usarla: enfasi del colpo a segno di un titolo/card, la versione carta e inchiostro del «glitch flash»; un colpo singolo da culmine, 1–2 volte in tutto il video
durata: 4s (120f, colpo singolo)
energia: alta
tag: typography
---

## Intento
Il glitch flash con dispersione cromatica RGB (parte della variante C di impact-feedback) è un linguaggio da schermo fosforescente, in conflitto con il tono
carta e inchiostro. Questa scheda offre l'equivalente di stampa: l'elemento si spacca in due matrici riso monocolore (demo: rosa fluorescente × blu;
sensazione di inchiostro con multiply e non di fosforescenza con screen, quando le due matrici vanno a registro si sovrappongono in un inchiostro scuro),
come se il risograph avesse sbagliato l'allineamento delle matrici, trema qualche volta e
va a registro con uno «schiocco» — stesso impatto, ma il mezzo immaginato cambia completamente in inchiostro su carta. Colpo singolo:
nell'istante dell'arresto la matrice si spacca, l'oscillazione decade, un taglio netto riporta al registro, e un colpo a segno riceve il suo timbro. La demo è un poster promozionale riso a due colori di video-shotcraft
(«CRAFT IT / LOUD.» + tre colonne di punti di forza, al centro del sigillo circolare il marchio Jingke in versione monocolore).

## Come si realizza
| Variante | Come si realizza | Quando usarla |
|----|------|------|
| misregistration-hit colpo singolo | il titolo si schianta e si ferma in 8f, si spacca in due matrici sfasate in direzioni opposte di ~40px, dopo 44f di oscillazione che decade un taglio netto riporta al registro + impulso di scale + cala il sigillo circolare «ON REGISTER» | un timbro di colpo a segno 1–2 volte in tutto il video; l'istante in cui il titolo/un testo grande arriva a posto |

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| Due matrici | due inchiostri riso: rosa fluorescente #ff4fa3 + blu #1f5fc4 (a registro si sovrappongono in viola scuro). `mix-blend-mode: multiply` sovrapposto su carta riciclata (#f3eee2 + fibre di carta statiche/grana d'inchiostro), spostamento in direzioni opposte; andare a registro significa che le due matrici tornano a zero e coincidono | il doppio contorno ottenuto con multiply è proprio l'«inchiostro non allineato»; con la sovrapposizione screen diventa subito un glitch fosforescente; scegli per le due matrici tinte complementari, e la cosa migliore è che a registro si sovrappongano in un quasi nero, non usare grigio puro (si legge come ombra) |
| Inviluppo dello sfasamento | `offset = A·cos(2πt/18)·exp(-t/60)`, A=(20,8)px con le due matrici in direzioni opposte (titolo da 300px); fotogramma 72 taglio netto a zero | il punto vitale: andare a registro è un **salto con taglio netto**, non una chiusura graduale — solo azzerando di scatto con uno «schiocco» quando è decaduto a un residuo di ~11px si ha lo «schiocco»; una chiusura puramente graduale non fa leggere il battito del registro |
| Ingresso con schianto | 8f Easing.in(cubic) che si schianta dal fuori campo e si ferma, la matrice si spacca nel fotogramma del colpo | la spaccatura deve essere nello stesso fotogramma dell'arresto — con 2f di ritardo si legge come due cose |
| Impulso di registro | nel fotogramma dell'azzeramento 4f scale 1.03→1; nello stesso fotogramma il sigillo circolare scale 1.5→1 cala; nel fotogramma del colpo l'intera pagina ha un contraccolpo dell'1.2% che rientra in 10f | il battito della timbratura; se lo ometti il registro non ha peso |
| Ambito | lo sfasamento agisce solo sul titolo, lo sfondo (sole / marca di registro / barra informativa) resta a registro | se l'intera immagine si spacca si legge come un guasto e non come stampa |
| Chiusura | dopo il registro ≥40f di vera immobilità | R1 |

## Insidie note
- La demo è stata tarata su materiale in scala di grigi/segnaposto — i parametri sono un punto di partenza della taratura e non la versione definitiva per la produzione,
  la prima volta in produzione vanno ricontrollati su materiale reale
- **Caso di riferimento sulla percepibilità dell'ampiezza dello sfasamento (render reale di questo lotto)**: la proposta originale del vocabolario di ±5px su un'immagine larga 1920
  a velocità normale è quasi invisibile a occhio nudo — si percepisce solo partendo da 16px per matrice singola/32px di separazione totale (per titoli grandi da 200–300px, 20px/40px);
  se l'ampiezza è dubbia, fai una versione estrema da mostrare all'utente (la percepibilità ha la priorità)
- Questa scheda si sovrappone semanticamente a impact-feedback C (fotogramma d'urto in negativo) — per video con tono carta e inchiostro usa questa scheda,
  per un tono da gioco/anime la variante C, non usarle insieme nello stesso video (P4)
- Con una direzione di sfasamento mista, una orizzontale e una verticale (x prevalente, y in piccola quantità), sembra di più una matrice non allineata; una direzione puramente orizzontale si legge come
  un dondolio da sinistra a destra
- Con caratteri da 300px e crenatura negativa −0.045em, i tratti orizzontali di glifi adiacenti possono toccarsi esattamente (come il tratto orizzontale superiore di F→T in CRAFT),
  l'antialiasing dei due lati sovrapposto produce una sottile fessura luminosa — basta stringere ancora di ~0.01em il carattere precedente perché i due tratti si sovrappongano

## Implementazione di riferimento
demos/effects/riso-print-hits/
(RisoMisregistrationHit.tsx)
