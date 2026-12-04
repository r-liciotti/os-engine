---
name: neon-triple-marquee
in breve: recap con tre marquee al neon in controcorrente — tre parole in enormi lettere di tubo neon cavo riempiono su tre righe (alto, centro, basso) un muro di mattoni ripreso di sbieco; le righe pari e dispari scorrono in senso opposto a velocità costante all'infinito, le tre righe si accendono a turno con sfasamento di 1/3 di periodo, e alla fine si spengono riga per riga
quando usarla: il passaggio in cui il video finale ripete le parole chiave; il modo di far risuonare l'«eco» di uno slogan di tre parole; stesura sul brano musicale, senza voce narrante
durata: 4–5s (demo 150f: 18f di accensione riga per riga + corpo in loop + 18f di spegnimento riga per riga + 8f di hold a luci spente)
energia: medio-alta (flusso continuo + impulsi riga per riga, nessun impatto istantaneo)
tag: typography
---

## Intento
Una sola riga di marquee è solo una decorazione da pagina web; tre righe impilate, con righe pari e dispari in controcorrente e con la luminosità che passa da una riga all'altra seguendo la fase, diventano «le parole chiave che sfilano in parata davanti agli occhi dello spettatore». Il punto vitale è il **canto a turni tra chiaro e scuro**: in ogni istante una sola riga è la protagonista al neon, le altre sono abbassate a sottile contorno di sfondo — tre righe tutte accese sono un incidente d'insegna, accese a turno sono un recap. La controcorrente crea un senso di «accerchiamento»: le righe alta e bassa vanno a destra, quella centrale a sinistra, lo sguardo resta stretto nel mezzo, le parole scorrono incessanti dai due lati e si leggono come «queste tre parole non finiscono mai».

## Cuore del movimento
- Avvolgimento senza giunture: le copie sono posizionate in assoluto a distanza fissa unitW, e traslano per modulo `(frame*speed) % unitW` — velocità costante linear (i marquee sono l'eccezione linear ammessa nella libreria)
- Lettere a tubo cavo in tre strati: `-webkit-text-stroke`, color transparent — tubo di vetro spento (stesso colore a opacità 0.3, sempre acceso, così la struttura delle tre righe c'è sempre)
  → corpo del tubo colorato sotto tensione (tratto 6→10px + alone con tre drop-shadow da 9/36/90px) → nucleo caldo quasi bianco (2→3.8px); la luminosità pilota anche
  il bagliore dello stesso colore sul muro di mattoni alle spalle (sovrapposizione screen, le fughe tra i mattoni vengono illuminate) — regolare solo l'opacity senza regolare l'alone non fa leggere «neon sotto tensione»
- Canto a turni: periodo 42f, uno slot da 14f per riga, lunghezza dello slot 16f (sovrapposto di 2f alla riga successiva per il passaggio di consegne, senza mai un battito completamente buio); dentro lo slot i primi 2 fotogrammi sono lo sfarfallio di accensione
  (0.6 → 0.25 → pieno), 3f di salita al pieno, plateau, ultimi 5f di spegnimento ease-in — garantisce che «una accesa, due spente» valga sempre
- Camera: l'intero muro è posto su un piano 3D con perspective 1700 e ripreso di sbieco, rotateY −17°→−9° con smooth lentissimo per tutta la durata, avvicinandosi, + scale 1→1.05; ai piedi del muro una striscia di pavimento bagnato, il riflesso capovolto della riga più bassa (blur 3px + maschera a dissolvenza) e le pozze di luce colorata sul pavimento di ciascuna delle tre righe respirano con la luminosità
- Colori delle tre righe: azzurro ghiaccio / magenta / ambra da lampada al sodio (#38d9ff/#ff3d9a/#ffae34), muro di mattoni blu-nero #0a0b14; la riga centrale va in senso inverso ed è un po' più veloce (9/11/9 px/f)
- Accensione / spegnimento: in apertura le tre righe eseguono in sequenza, a 0/5/10f, una sequenza deterministica di sfarfallio di accensione; dal fotogramma 124 le righe si spengono dall'alto verso il basso sfalsate di 6f, ciascuna con due lampeggi,
  fino a lasciare solo i tubi di vetro spenti nel poster a luci spente (senza sfumare al nero morto)
- Font Avenir Next Condensed Heavy 286px (fallback DIN Condensed / Impact), la spaziatura tra le parole segue la larghezza misurata con canvas, il separatore è un rombo cavo ◇ (bordo dello stesso colore e dello stesso spessore del tubo dello stesso strato)

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| corpo/interlinea | carattere stretto 286px, interlinea 290px a riempire il muro | uno spazio tra le righe >80px si legge come tre banner pubblicitari e non come un muro di parole |
| velocità di scorrimento | 9/11/9 px/f, riga centrale in senso opposto | il carattere stretto è più fitto, un gradino più lento del largo; >20 non si leggono più le parole, si vedono solo strisce di luce; tre righe con stessa velocità e stesso verso si leggono come traslazione dell'intera pagina |
| periodo dell'impulso | 42f, per riga slot da 14f + 2f di sovrapposizione nel passaggio | periodo <30f: le tre righe si contendono il lampeggio e si legge come un guasto; >70f: il canto a turni si spezza; senza sovrapposizione compare un battito completamente buio ogni 14f |
| intervallo di luminosità | vetro spento 0.3 + tratto sotto tensione 6→10px + alone a tre strati | stato spento <0.2: la riga spenta sparisce e la struttura «a tre righe» va persa |
| alone | drop-shadow a tre strati, da accesa 9/36/90px + bagliore sul muro 0.55 | un solo strato o <20px si legge come testo con contorno normale e non come neon; senza bagliore sul muro si legge «testo sullo schermo» e non «luce sul muro» |
| ripresa di sbieco | rotateY −17°→−9°, perspective 1700 | >25° le parole in fondo si ammassano e non si leggono; 0° si torna al piatto e si perde la profondità |
| accensione/spegnimento | ingresso: accensione sfalsata di 5f riga per riga; uscita: dal fotogramma 124 spegnimento sfalsato di 6f riga per riga | entrare e uscire a taglio secco si legge come materiale che non riempie il quadro; far sfumare tutto il gruppo insieme toglie la ritualità dello «spegnere le luci» |

## Insidie note
- la demo è stata tarata e approvata su scala di grigi e materiale segnaposto: i parametri sono un punto di partenza della taratura, non una versione definitiva per l'uso reale;
  al primo uso reale vanno riverificati con il materiale vero
- Divisione dei compiti con page-waterfall-wall: quella scheda è la cascata verticale di screenshot di pagine per dare il «senso di volume dei contenuti»,
  questa è la controcorrente orizzontale di righe di testo per dare l'«eco delle parole chiave» — il materiale sono parole e non pagine, la posizione è a fine video e non a metà
- Divisione dei compiti con outro-group-photo-launch: la foto di gruppo è l'inquadratura finale di picco (foto di gruppo degli elementi + chiusura da lancio),
  questa scheda è la preparazione di recap prima dell'inquadratura finale o una finale alternativa a basso costo; le due si possono concatenare (questa → dissolvenza → foto di gruppo) ma non sovrapporre
- Il numero di copie si lascia con margine, `ceil(1920/unitW)+3` — con parole brevi (≤4 caratteri) unitW è piccolo,
  e con copie insufficienti nell'istante dell'avvolgimento si scopre un vuoto sul lato destro
- Versione con i colori del marchio in uso reale: le tre righe possono avere un unico colore del marchio, distinte solo da chiaro/scuro, ma il contrasto dell'alone deve essere ≥ all'ampiezza della demo,
  cioè da stato spento 0.3 a piena accensione + alone a tre strati, altrimenti il canto a turni non si legge
- L'alone drop-shadow dentro un piano ripreso di sbieco in 3D pesa non poco (la demo a 1080p impiega circa 7s per renderizzare 150f); lo strato del riflesso disegna solo il corpo del tubo e non l'alone (economico)

## Implementazione di riferimento
demos/outro/neon-triple-marquee/
(NeonTripleMarquee.tsx)
Video originale: clickup-30 61–64.5s
