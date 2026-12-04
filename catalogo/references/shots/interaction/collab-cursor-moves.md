---
name: collab-cursor-moves
in breve: il cursore collaborativo come attore — cast-ensemble, livello d'atmosfera con cinque cursori comparse (ingresso con stagger + deriva sinusoidale + cameo di digitazione + raduno a guardare)
quando usarla: scene su tela a tema collaborativo/multiutente, per dare all'immagine il calore di «il team è presente»
durata: A ~5.2s (156f)
energia: A medio-bassa (livello d'atmosfera, può fare da sottofondo a qualsiasi durata)
---

## Intento
Nella libreria i cursori sono sempre stati «strumenti di operazione» (il cursore di cursor-flyover
è una visita guidata a clic con un solo cursore). Questa scheda promuove ad **attore** il cursore collaborativo con cartellino d'identità:
cinque cursori entrano con stagger e poi continuano a derivare come particelle d'atmosfera; la sensazione di «il team è presente» dipende tutta da loro, e uno di essi
può fermarsi a digitare (è la sua parte da cameo). Cursore SVG + chip con cartellino costano pochissimo e hanno una densità narrativa altissima: è l'argomentazione visiva più economica per il tema «collaborazione».

## Varianti
| Variante | Come si fa | Quando usarla |
|----|------|------|
| A cast-ensemble | 5 cursori colorati con nome entrano con stagger a spring nella lavagna dello storyboard di video-shotcraft (il gruppo di avatar compare nello stesso fotogramma, i post-it portano il colore dell'autore) → deriva sinusoidale a doppia frequenza come presenza fissa → uno si aggancia al punto di inserimento e digita il titolo della scheda di brief → in chiusura tutti si radunano con smooth a guardare | Livello d'atmosfera per tutto il video di prodotti su tela/lavagna; sfondo vivo del tipo «ci sono anche gli altri» oltre al contenuto principale |

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| A ingresso | 5 cursori con delay 2/7/11/16/22f in stagger, spring(damping 15, stiffness 80); il cartellino compare 10f dopo con dissolvenza + salita di 12px; il gruppo di avatar in alto a destra compare nello stesso fotogramma (la larghezza dello slot cresce con la comparsa) | Il cartellino che compare nello stesso fotogramma del cursore si legge come un adesivo; solo con dissolvenza in decelerazione si legge «è arrivata una persona e si presenta» |
| A deriva | somma di due sinusoidi di frequenza diversa (0.055/0.021 rad/f, fase diversa per ciascuno), ampiezza ±40/26px | Una sola sinusoide si legge come un pendolo; solo la doppia frequenza con fasi diverse è «l'imprevedibilità della mano umana» |
| A cameo di digitazione | 48–104f digita 29 caratteri (1.6–2.4f/carattere con jitter deterministico, dopo lo spazio una pausa in più di 0.9f); la freccia del cursore è agganciata all'ancora del punto di inserimento in riga e la segue anche quando va a capo; durante la digitazione la mano è ferma (deriva portata a 0) | Se freccia e punto di inserimento hanno posizioni calcolate separatamente, saranno sicuramente fuori allineamento; un'ancora a larghezza zero in riga fa calcolare l'impaginazione al browser |
| A raduno | da 98f, 28f smooth fino alle posizioni intorno alla scheda (senza coprire titolo e sopratitolo), l'ampiezza della deriva decade fino al 25% e resta | Dopo il raduno la deriva non può azzerarsi — un gruppo di cursori completamente immobile si legge come un blocco del sistema |

## Insidie note
- la demo è stata tarata su un'immagine costruita a mano (lavagna bianco porcellana + post-it + scheda di brief, nome della lavagna con il logo video-shotcraft, titolo "Ship a launch film by Friday.") — i parametri sono un punto di partenza per la taratura, non la versione definitiva per la produzione;
  al primo uso in produzione vanno ricontrollati con materiali reali
- Il colore del cartellino = codifica dell'identità, deve restare coerente per tutto il video (blu = Designer significa sempre blu); un cambio di colore a metà fa pensare agli spettatori che sia cambiata la persona
- Quando cambi il testo del titolo mantieni il numero di caratteri e di spazi, così il ritmo di digitazione (il jitter di ogni carattere si prende dall'indice, pausa extra sugli spazi) e il fotogramma di chiusura restano invariati
- Un cursore alla deriva non deve mai coprire il contenuto principale in lettura — il livello d'atmosfera deve cedere la scena, il raggio della deriva evita la zona di sicurezza del soggetto
- Divisione dei compiti con cursor-flyover: quello è il cursore che «opera sulla UI» (il clic ha un payload), in questa scheda il cursore «si esibisce per te» (lo spostamento è la trama); quando il cursore deve cliccare qualcosa, torna a quella scheda
- Suono: all'ingresso un pop leggerissimo per ciascuno, tratto di deriva muto, durante la digitazione una tastiera a bassa voce

## Implementazione di riferimento
demos/interaction/collab-cursor-moves/
(CursorCastEnsemble.tsx)
Video originale: figma-devmode 0:05 + miro-promo intero video + pitch-app 82–90s cameo di digitazione
