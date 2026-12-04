---
name: type-and-filter
in breve: digitare una ricerca su una UI reale, la griglia converge da sola su una sola scheda, un clic attraversa e porta nella pagina di dettaglio
quando usarla: sezione di «narrazione dell'operazione» in una dimostrazione di funzioni; qualsiasi catena interattiva di ricerca/filtro/ingresso nel dettaglio
durata: circa 2.5s (118–190f)
energia: media (un momento tranquillo dopo la sezione ad alta energia della distribuzione delle carte)
---

## Intento
Far «rifare» l'operazione allo spettatore: vedere con chiarezza cosa è stato digitato, come reagisce la pagina, dove si è cliccato. È l'unica inquadratura di tutto il video che simula un'operazione umana reale, e il ritmo deve essere quello di una mano umana, non di uno script.

## Cuore del movimento
- La camera si avvicina alla casella di ricerca (zoom 2.0, altezza utile del testo digitato ≈30px) e digita carattere per carattere; il cursore è sempre acceso → poi lampeggia; nella pausa dopo la digitazione si allarga al campo lungo a pieno quadro (zoom 1.0) per vedere la griglia convergere
- Dopo la digitazione si lascia un respiro, poi le schede non bersaglio sfumano e sprofondano con stagger in ordine di lettura, e la griglia converge
- La scheda bersaglio scivola nello slot della prima riga, durante il percorso si solleva e l'ombra si allarga
- Il puntatore scivola nel campo lungo fino alla scheda bersaglio (dimensione a schermo costante), conferma del clic con ripple a doppio anello nel colore d'accento (nel video modello ambra), la camera avanza e attraversa fino alla pagina di dettaglio passando il testimone alla transizione

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| velocità di digitazione | 3f/carattere (TYPE_START=128, "nano-lab" 8 caratteri ≈149 a chiusura) | Valore definitivo dopo un rifacimento in cui la prima versione era troppo rapida («unhurried»); le dimostrazioni interattive vanno alla velocità di un'operazione umana (R3) |
| pausa di respiro | dalla fine della digitazione al filtro FILTER_START=160, lasciati ~11f (0.37s) | Filtrare subito dopo la digitazione si legge come automatico a macchina e lo spettatore non segue la causalità |
| cursore | sempre acceso durante la digitazione, poi lampeggia con periodo 8f; clic a 176f, il cursore scompare a 185f | Il lampeggio durante la digitazione si legge come un blocco; il passaggio da sempre acceso a lampeggiante è di per sé il segnale «ha finito di scrivere» |
| uscita dei filtrati | 25 schede non bersaglio in ordine di lettura con intervallo di 0.4f, ciascuna 5f di dissolvenza + discesa di 8px | Sparire tutte insieme si legge come un crollo della pagina; basta anche solo 0.4f di sfalsamento |
| scorrimento della scheda bersaglio | 10f fino allo slot della prima riga, bezier(0.35,0,0.2,1), durante il percorso sollevamento sin z 18px, scale +0.02, ombra che si allarga con il sollevamento | Il punto di arrivo deve essere lo slot reale del layout (Q9); scivolare al centro dell'immagine e restare sospesa sarebbe falso |
| conferma del clic | due anelli concentrici di ripple nel colore d'accento (partenza sfalsata di 3f, ciascuno 10f, raggio 14→54/78) + bordo 3px + alone 40px, poi la camera in 16f avanza fino a zoom 2.2 | Un ripple a un solo anello è troppo leggero e non si vede; l'avanzamento passa il testimone a un flash-cut che copre lo stacco brusco del cambio pagina (componente in assets/lib/FlashCut.tsx, uso: from = punto di taglio − 5, a cavallo dello stacco 5f su ciascun lato) |
| casella di ricerca | una toppa del colore di fondo della pagina copre il placeholder nella texture (mantenendo l'icona della lente), il livello di testo viene sovrapposto e digita | Sovrapporre il testo direttamente alla texture dello screenshot dà un'immagine doppia con il placeholder incorporato |

## Suono
Nella fase di digitazione fissare keyboard.mp3 e tagliarlo con Sequence a 24f, esattamente della stessa durata dell'azione (S4); il clic fissa click-camera (il più forte di tutto il video, vol 0.6, stratificazione del volume S2); il volo via della griglia fissa whoosh-fast.

## Insidie note
- La prima versione di digitazione+filtro è stata rifatta perché «troppo veloce» (R3) — la prima versione di un'inquadratura interattiva è quasi sempre troppo rapida, parti subito da 3f/carattere
- Se dopo il filtro la scheda bersaglio non torna al suo slot reale e resta sospesa sopra la griglia, si legge come falsa (Q9, per questo è stato quasi riscritto un intero file)

## Implementazione di riferimento
demos/interaction/type-and-filter/TypeAndFilter.tsx (segmento 118–190 dell'originale template/src/aifl/live/SceneFlyIn.tsx)
