---
name: beat-cut-moves
in breve: taglio netto come strumento a percussione — flash a raffica con fermo immagine: tre flash bianchi, ciascuno taglia di netto su un ritaglio diverso della stessa immagine (campo lungo → scheda → primo piano); dopo che l'eco dell'otturatore si è assestata, la scena si ferma sul primo piano e chiude
quando usarla: nei passaggi di punta in cui il «taglio» stesso diventa il colpo di tamburo; solennità da scatti a raffica da premiazione, incoronazione di un'informazione chiave
durata: in tutto 140f ≈4.7s (materiale vivo 30f + tre flash + hold 70f)
energia: alta
tag: transition
---

## Intento
Finora il lessico del ritmo nella libreria copriva solo la velocità «dentro un singolo movimento» (speed-ramp-freeze: fermo immagine e sblocco nello stesso take) e «quanto ci si ferma dopo l'assestamento» (casi di riferimento della serie R sul respiro), ma non diceva **come disporre i punti di taglio tra più inquadrature**. Questa scheda colma il vuoto: il taglio netto non usa alcuna transizione, e l'intervallo tra i punti di taglio è la partitura — tre flash bianchi con intervalli che si stringono (22f→18f), letti come una raffica di scatti (A). Non è in conflitto con la serie R: R governa la pausa dopo l'assestamento, questa scheda governa la disposizione dei tagli, e la serie di tagli deve chiudersi con un hold abbondante che restituisce il respiro. Attenzione: è un'eccezione voluta — il caso di riferimento sulla preferenza ritmica è a senso unico, «rallentare»; più duri sono i tagli della serie, più lungo deve essere l'hold dopo i tagli, più del solito.

## Scelta tra le varianti
| Variante | Come si fa | Quando usarla |
|----|------|------|
| A paparazzi-flash, flash a raffica con fermo immagine | tre flash bianchi, ciascuno taglia di netto sullo stesso materiale con un ritaglio diverso (campo lungo → scheda in primo piano → primo piano di «Take 1»); prima del flash il mirino di messa a fuoco si blocca sul ritaglio successivo, l'eco dell'otturatore si assesta, il terzo flash si ferma sul primo piano e chiude (demo: la scheda del premio «Shot of the Year» di video-shotcraft, con sfondo a piastrelle del logo / wordmark di video-shotcraft) | momento di punta con solennità: scatti a raffica da premiazione, incoronazione di un numero o di una frase chiave |

## Parametri
| Parametro | Valore tipico | Come regolarlo |
|------|------|------|
| Punti di taglio dei tre flash | 30/52/70 (intervalli 22f→18f che si stringono); prima del primo flash, 30f di lenta spinta sul «materiale vivo» (i piccoli flash delle altre fotocamere sullo sfondo) per dare risalto al fermo immagine dopo il flash | prima del flash la scena deve essere viva: con materiale morto in tutto il video, i tre flash non si leggono come «fermo immagine» |
| Livello del flash bianco | a ogni flash opacity 0.95→0 con decadimento ease-out di 4f; sui fotogrammi del flash, tremolio a schermo intero di ±2px con hash da seed | si parte da 0.95 perché il flash abbia lo scoppio; un decadimento >6f diventa una transizione a luce morbida e perde la sensazione di otturatore |
| Eco dell'otturatore | la vista in ingresso torna con scale 1.03→1 in 6f di ease-out + assestamento di −16px fino a zero | l'eco è il «sei stato colto mentre ti muovevi»; senza, i tre flash si leggono come pagine di una presentazione che si girano |
| Tre ritagli | stessa immagine, cambia il punto focale dello zoom CSS: 1.0 campo lungo / 1.6 scheda / 2.8 primo piano («Take 1») | l'avvicinamento a gradini ha una direzione narrativa; l'ordine sparso (primo piano → campo lungo → primo piano) si legge come un errore di montaggio; il bordo del ritaglio non deve tagliare una riga di testo a metà |
| Preparazione della messa a fuoco | 8f prima del flash successivo, il riquadro di messa a fuoco si restringe da 1.3 volte all'area del ritaglio successivo (proiezione in coordinate schermo); 3f prima del flash vira al color champagne e si blocca | è lo «scatto di preparazione»: lo spettatore sa in anticipo dove cadrà la foto successiva, e il flash sembra un otturatore premuto davvero |
| Chiusura finale | dopo il terzo flash, hold di 70f sul primo piano, con solo una spinta lentissima 1→1.015 e dissolvenza in entrata dell'HUD «SAVED» | i tre flash sono il colpo forte, l'hold va dato ad almeno il doppio del solito; il fermo immagine è una fotografia, non si aggiunge movimento dentro l'immagine |

## Insidie note
- **La demo è stata tarata su materiale in scala di grigi / segnaposto: i parametri sono un punto di partenza, non la versione definitiva; al primo uso reale vanno riverificati con materiale vero**
- **Tecnica fortemente dipendente dal suono**: i punti di taglio devono essere agganciati ai battiti della traccia audio, con un clic di otturatore a ogni flash; la versione muta è solo immagini che saltano a caso; l'aggancio dei fotogrammi segue sound-design.md §4.5, relativo all'inizio dello shot, non a fotogrammi assoluti
- I tre ritagli devono essere un avvicinamento a gradini della stessa immagine, non tre immagini senza rapporto: durante la raffica lo spettatore deve riconoscere sempre chi è il soggetto; non usare questa variante con materiale di prodotti o scene diverse
- La serie di tagli compare al massimo 1 volta in tutto il video (principio di sobrietà P4): è il colpo più forte dell'intero video, e alla seconda comparsa la prima è stata sprecata
- Il caso di riferimento sulla preferenza ritmica è a senso unico, «rallentare»; questa scheda è un'eccezione voluta — l'hold dopo i tagli (70f) è un minimo, non un consiglio, meglio troppo che poco
- Il vero taglio netto = il fotogramma cade nell'intervallo e rende la vista corrispondente, senza alcun fotogramma di transizione; se per sbaglio si aggiunge una dissolvenza incrociata di 2f non è più un taglio netto, e il senso del battito si impasta subito

## Implementazione di riferimento
demos/rhythm/beat-cut-moves/
(PaparazziFlash.tsx)
