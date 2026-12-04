---
name: document-typewriter-reveal
in breve: una finestra di documento a pagina intera con vera impaginazione, sospesa in una scena buia, si «scrive» da sola dietro il cursore, la barra laterale la segue e le voci della cronologia cadono una a una sulla guida; la camera arretra da un primo piano obliquo sul titolo fino alla finestra intera
quando usarla: inquadrature di funzioni di documenti/report/note; il colpo con la maggiore densità di informazioni
durata: 150f (circa 5s, comprese la coda history-list-stack e l'hold dello slogan)
energia: medio-bassa (densità di informazioni massima, ritmo posato perché lo spettatore legga il testo)
tag: ui-entrance
---

## Intento
Lo spettatore legge chiaramente ogni parola sullo schermo — tutta la forza persuasiva di questa inquadratura sta nel fatto che «il documento è vero». La scrittura a macchina trasforma una pagina statica in «un documento che si sta scrivendo», e le voci della cronologia nella barra laterale che cadono aggiungono la profondità temporale della «produzione continua».

## Cuore del movimento
- I blocchi di contenuto vengono scritti a coppie sul ritmo: la maschera del colore di fondo della pagina, ancorata a destra, si restringe da sinistra a destra, con il caret di colore d'accento a cavalcare il fronte di rivelazione
- Il @-mention dei nomi di persona fa crescere uno sfondo di colore d'accento dopo il completamento del wipe
- Le due colonne, sinistra e destra, entrano ritirando dall'alto verso il basso una patch del colore di fondo, e un sottile filetto di colore d'accento sul bordo interno cresce con la rivelazione e poi svanisce
- Coda (history-list-stack): 6 voci della cronologia cadono dall'alto una a una sulla guida della barra laterale, e ogni caduta ha un pop sonoro
- La camera passa da un primo piano obliquo sul titolo alla finestra intera (le due colonne devono entrare entrambe nel quadro), poi si inclina leggermente dall'alto e si sposta in su per lasciare il fondo a una riga di slogan, con un solo zoom-in lentissimo; la pagina è una finestra di applicazione sospesa nella scena buia (angoli arrotondati, bordo luminoso, retroilluminazione, lunga ombra proiettata), non riempie tutto lo schermo

## Parametri
| Parametro | Valore tipico | Come si sente a regolarlo |
|------|--------|----------|
| ritmo di scrittura | 20 blocchi a coppie, la coppia g ha cue = 8 + g·4.4, ogni blocco wipe di 9f, l'ultima coppia termina a ~57f (prima dell'assestamento a finestra intera a 64f) | scrivere blocco per blocco sfora il budget — «numero di blocchi × ritmo va fatto quadrare con il budget» è l'aritmetica centrale di questa scheda, prima si calcola e poi si scrive |
| tecnica di scrittura | maschera del colore di fondo con width 100%→0, bezier(0.4,0,0.6,1), il colore della maschera è quello misurato sulla superficie della carta texturizzata, con copertura in più a destra (titolo 120px — la larghezza misurata del blocco è più corta di quella reale del grassetto, altrimenti l'ultima parola resta scoperta); caret di colore d'accento 3px (viola aurora più scuro di un grado + bagliore morbido dello stesso colore) che segue solo l'ultimo blocco, cavalca solo dentro la larghezza effettiva del testo, svanisce 2f dopo aver finito di scrivere; prima che il primo blocco inizi a scriversi, 8f di punta della penna che lampeggia in attesa all'inizio del titolo | più caret contemporaneamente tradiscono subito il trucco; c'è sempre una sola «punta della penna» |
| pallino di li | la maschera copre in più 28px a sinistra (::marker sta a ~22px a sinistra del testo) | senza coprire il pallino, questo tradisce il trucco in anticipo — tutti i dettagli di impaginazione cotti nella texture dello screenshot vanno controllati così |
| @-mention | parte 4f dopo il completamento del wipe, in 8f cresce lo sfondo di colore d'accento (viola aurora 0.4), `mix-blend-mode: multiply` (lo sfondo è sopra il testo della texture, con blend normal i nomi si laverebbero); salta i titoli che non sono nomi di persona | un'evidenziazione più tarda della scrittura si legge come «il punto importante è stato segnalato»; nello stesso fotogramma si legge come texture applicata |
| ingresso delle due colonne | colonna sinistra cue 54 / destra cue 62, la patch di colore di fondo si ritira dall'alto al basso in 10f + filetto di colore d'accento di 2px sul bordo interno che cresce con la rivelazione, svanisce in 24f | le due colonne sono sfalsate rispetto al testo principale nel ritmo, l'ingresso simultaneo farebbe competere gli sguardi |
| caduta delle voci della cronologia | 6 voci, cue = 66 + i·5 (dopo i 64f del completamento del wipe della barra laterale), ognuna cade in 9f; partenza −48px, bezier(0.2,1.15,0.3,1) con un leggero rimbalzo, ombra in aria `0 12·air px 24·air px` | la geometria delle voci è aderente subito sotto le voci già presenti nella texture cotta, altezza di riga allineata — le voci ridisegnate in DOM devono allinearsi rigorosamente con le voci vive nella texture |
| scena | scena buia aurora: dietro la finestra un alone retroilluminato di colore d'accento (spazio della pagina translateZ −40, segue la prospettiva della finestra), tutto intorno bordo luminoso 0 0 0 1.5px + lunga ombra di 70px, in cima un filo di luce; lo slogan finale da 84px in due parti (la seconda di colore d'accento) allineato a sinistra con il bordo sinistro della finestra | la carta bianco caldo in una scena fredda e buia sembra una lampada — scena e finestra devono avere lo stesso schema di luce, la retroilluminazione non deve sovrastare la carta |
| camera | camera 3D della finestra scritta a mano (CSS zoom a livello di layout, Q2), spline di Hermite cubica monotona espansa fotogramma per fotogramma: f0 zoom 1.42 / rotY −18° / rotX 8° (l'angolo in alto a sinistra della finestra e la luce di scena entrano nel quadro insieme) → f26 1.24 → f64 finestra intera 0.86 → f104 0.74 + rotX 9° + salita di 78px (il fondo lasciato allo slogan) → f150 0.746 | un'apertura troppo vicina (>1.6x) lascia nello schermo solo la superficie della carta, né la scena buia né i bordi della finestra si vedono e si legge come la pagina piatta originale; a finestra intera le due colonne devono entrare entrambe nel quadro (Q10) |

## Suono
Per la fase di scrittura si fissa keyboard.mp3 tagliato a ~50f (8→57f) a coprire la fase di scrittura (il foley e l'azione hanno esattamente la stessa lunghezza, S4); per la caduta delle voci della cronologia 6 pop consecutivi, uno ogni 5f, volume 0.40→0.25 a gradini decrescenti per l'attenuazione con la distanza (S2).

## Insidie note
- il contenuto mock deve essere di livello editoriale: impaginazione nativa del prodotto, testo che riempie la pagina, barra laterale interamente nel quadro (Q10) — un documento sbrigativo da «texture + slogan» costringe a rifare l'intera inquadratura
- conformità dei dati: nel contenuto mock non devono mai comparire nomi reali di clienti/membri (Q1)
- quando la pagina sorgente è una fonte di dati viva (tipo documento collaborativo), un nuovo campionamento completo cancella le texture già definitive — usare uno script incrementale per aggiornare una sola chiave di una sola pagina
- i colori d'accento di esempio (caret/@-mention/filetto sul bordo interno) nel video modello sono ambra, quando si adatta a un nuovo marchio vanno sostituiti tutti insieme con il colore d'accento del marchio di destinazione

## Implementazione di riferimento
demos/ui-entrance/document-typewriter-reveal/DocumentTypewriterReveal.tsx (originale template/src/aifl/live/SceneWbr.tsx; per l'effetto sonoro di scrittura vedi la tabella SFX in template/src/aifl/Main.tsx; in questo video modello l'inquadratura contiene la scena del documento del rapporto settimanale)
