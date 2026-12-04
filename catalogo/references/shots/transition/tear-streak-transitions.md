---
name: tear-streak-transitions
in breve: transizione a strappo — glitch-displace, strappo a rumore (16 strisce orizzontali sfasate che tremano e a metà si fa il taglio netto), strappo a livello di striscia con semantica di guasto digitale
quando usarla: cambio pagina ad alta energia: semantica di guasto digitale/rottura; strappo a livello di striscia in cui l'integrità della pagina non si rompe e l'energia è al massimo
durata: stato precedente ≥40f + strappo 16–24f + chiusura ≥40f, circa 4.5s (135f)
energia: alta
tag: effects
---

## Intento
Questa scheda si occupa dello **strappo a livello di striscia** — la pagina viene tagliata in strisce orizzontali che si muovono ad alta velocità, ma ogni striscia ha il contenuto integro. È la linea di gusto tracciata da ripetuti giudizi: la triade di transizioni a frammenti è stata bocciata (doom-melt, strisce verticali che cadono; pixel-dissolve, blocchi quadrati che si girano al nero; facade-block, mattoni che volano, tutte scartate), mentre la famiglia a strisce è passata. I frammenti si leggono come «la pagina viene distrutta», le strisce come «la pagina si muove ad alta velocità» — l'integrità non si rompe e l'energia è al massimo. Strappo orizzontale: le strisce tremano sfasate a destra e sinistra +
doppia sagoma a due colori come ghosting (versione contenuta del RGB split: due copie monocromatiche della sagoma dello stesso contenuto di pagina, che usano solo i due colori d'accento dell'immagine, sfalsate di ±12px).
Adatta alla semantica di guasto di sistema/salto istantaneo — la demo la usa per il salto di stato «la console di rilascio passa da Rolling out 99% a is live».

## Scelta tra le varianti
| Variante | Come si fa | Quando usarla |
|----|------|------|
| A glitch-displace | 16 strisce orizzontali di altezze disuguali (ritaglio sul livello esterno + translateY dell'intera pagina sul livello interno per l'allineamento), ogni striscia con translateX guidato da h(i*31+f*7) dell'hash della libreria con tremolio ±70px, sovrapponendo ghosting a doppia sagoma a due colori + linea di scansione luminosa; a 54f, nel pieno del tremolio a tutta ampiezza, taglio netto sulla pagina B, poi altri 6f di tremolio fino al riallineamento a 60f | Semantica di guasto/rottura; salti di stato (messa online, cambio versione); cambio pagina violento prima del culmine |

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| Ampiezza del tremolio | ±70px, energia ripartita per striscia (circa due decimi ferme / tre decimi a piena ampiezza / le altre con un lieve tremito), con lo spostamento spinto agli estremi da un esponente 0.6; sotto va steso uno strato con la pagina intera per evitare fessure che lascino scoperto il fondo | Nel fotogramma di picco lo sfasamento delle strisce deve essere evidente a occhio nudo — a livello di ±12px lo strappo non si legge; tutte le strisce con la stessa ampiezza a caso sembrano onde d'acqua |
| Inviluppo | 44–47f slancio out-cubic → plateau → 54–60f dissipazione lineare | Caso di riferimento dell'impatto: espansione out-cubic, dissipazione lineare |
| Ghosting | sagoma a due colori ±12px (copia monocromatica in colore d'accento del contenuto della pagina, sovrapposta in screen, sfasata insieme alla striscia, solo per le strisce molto sfasate) | Senza ghosting è solo tremolio, non glitch; la sagoma disegna solo il contenuto e non il fondo, così sui campi scuri non grigeggia |
| Bordo di taglio / linee di scansione | sul bordo superiore delle strisce sfasate >25px una linea luminosa da 1.5px, sul bordo inferiore un gradiente scuro da 3px; per ogni fotogramma 2 linee di scansione luminose a tutta larghezza di altezza casuale | Disegnare il bordo luminoso su ogni striscia si legge come carta a righe — solo per le strisce molto strappate |
| Copertura del punto di taglio | a 54f esposizione 1.28 / a 55f 1.12 + ingrandimento d'impatto dell'1.6% su tutto lo schermo che rientra in 6f; a 30–31f due strisce sottili ±12px come presagio | Il presagio è la preparazione: lo spettatore prima «sente che c'è qualcosa che non va» e poi arriva lo strappo |
| Togliere la maschera | da 60f strisce, ghosting, linee di scansione e filter vengono tutti smontati condizionalmente e la B nuda esce diretta | opacity 0 non vale come togliere; residui di filtro rovinano il vero fermo |
| Chiusura | 75f (onda lunga di 40f: onda verde acqua della griglia di zone, conteggi, metriche che salgono + hold 35f) | R1; l'onda lunga sta solo nel livello del contenuto della pagina, non ci sono più elementi di strappo |

## Insidie note
- La demo è stata tarata su una pagina console a campo scuro disegnata proceduralmente (look midnight) — i parametri sono un punto di partenza della taratura, non la versione definitiva sul campo;
  al primo uso reale vanno riverificati con materiale vero; su pagine a fondo chiaro il ghosting della sagoma va portato a multiply per essere visibile
- **Strisce, non frammenti** — le tecniche analoghe successive vanno fatte tutte a strisce: le strisce orizzontali restano ciascuna integra,
  senza mai spaccarsi in quadrati/mattoni/oggetti che cadono per conto proprio (caso di riferimento delle tre bocciature di fila, vedi Intento)
- Transizione ad alta energia: nello stesso video con la famiglia whip-pan/crash attenzione al budget di energia —
  le transizioni ad alta energia ammassate si diluiscono a vicenda
- Il taglio netto è nascosto nel tremolio a piena ampiezza (taglio a 54f, riallineamento a 60f) — se il punto di taglio è esposto su un fotogramma fermo
  perde la copertura del glitch
- La pagina a strisce deve portare con sé un fondo opaco (gradiente + griglia di punti), mentre vignettatura e grana si disegnano una sola volta nel livello più alto —
  strisce trasparenti si sovrappongono come ombre residue alla pagina intera sottostante, e una vignettatura che segue lo sfasamento delle strisce si smaschera

## Implementazione di riferimento
demos/transition/tear-streak-transitions/
(GlitchDisplace.tsx)
