---
name: glitch-cycle
in breve: nella stessa riga di slot a larghezza uguale ruotano in ciclo 4 frasi brevi di stato, ognuna con inizio e fine tutti in caratteri casuali secondo i keyframe di probabilità [1,0,0,0.1,0,0,1] e nel tratto centrale un tremolio occasionale di un singolo carattere; al momento del cambio si sovrappongono la separazione RGB e lo spostamento dell'intera riga; la probabilità dell'ultima frase va a 0 per garantire una chiusura pulita
quando usarla: annunci di stato di caricamento/build/deploy; l'«autodescrizione del sistema» nelle aperture tecniche; un tratto di base in cui far avanzare il tempo con un tono da macchina
durata: circa 5.6s (168f@30fps; nella demo ogni frase dura 38f, l'ultima prosegue fino alla fine come hold di chiusura)
energia: medio-alta (impulsi di rumore ad alta frequenza continui, il punto di cambio è il picco)
---

## Intento
Il modo più ingenuo di annunciare uno stato è far entrare in dissolvenza quattro righe una dopo l'altra. La rotazione le comprime in **un solo slot**:
la testa e la coda della frase «si fondono» e poi «si solidificano» in caratteri casuali, il tratto centrale è quasi pulito e ha solo qualche scatto occasionale — lo spettatore legge
«il sistema avanza passo passo» e non quattro testi indipendenti. La densità dei caratteri casuali è la grammatica di questa scheda:
fitta = si sta cambiando, rada = si è dentro questo stato. La barra di avanzamento in basso collega i quattro battiti in una linea del tempo,
l'ultima frase porta la probabilità a 0 e concludere significa essere assestati.

## Cuore del movimento
- Gli slot sono costruiti in anticipo come `MAXCH` span in base alla frase più lunga (larghezza fissa dello slot `min-width:0.66em`),
  le frasi più brevi vengono riempite di spazi simmetricamente a destra e sinistra (riga centrata) — **i caratteri non si aggiungono né si tolgono, cambia solo il contenuto**, la riga non viene mai riorganizzata
- Tempo diviso in parti uguali: `slot = floor(frame / SLOT)`, progresso interno alla frase `p = (frame - slot·SLOT)/SLOT` (demo SLOT=38f;
  l'ultima segue gli stessi 38f con `KF_LAST` e poi resta pulita fino alla fine, lasciando ~28f di chiusura)
- Keyframe della probabilità di glitch `KF=[1,0,0,0.1,0,0,1]` interpolati linearmente su p: **all'inizio 1.0 tutto casuale,
  nel tratto centrale 0, intorno a p=0.5 rimbalza a 0.1 (carattere che scatta ogni tanto), alla fine torna a 1.0 e si fonde nella frase successiva**
- L'ultima frase usa `KF_LAST=[1,0,0,0.1,0,0,0]`, alla fine la probabilità va a zero → a t=1 l'immagine è pulita
- Verifica carattere per carattere: solo se `rand(i·31 + bucket·17 + slot·97) < g` il carattere viene sostituito con uno del pool,
  i caratteri colpiti prendono a caso il colore d'accento di ornamento o un colore scuro (demo aurora: rosa / viola scuro); `bucket = floor(frame/2)`,
  cioè ogni 2 fotogrammi si ritira il dado
- Il tremolio dell'intera riga e l'intensità della separazione RGB sono tutti moltiplicati per g (valori in coordinate di progetto 480; demo nativa 1920, frase 104px): `jx = ±g·10`px
  (demo ±g·36), `jy = ±g·4`px (demo ±g·10), `text-shadow` spostato a destra e sinistra di `g·3`px ciascuno (demo rosa / azzurro ghiaccio g·10 ciascuno,
  attivo solo con g>0.04) — **un'unica variabile di densità del rumore guida insieme sostituzione dei caratteri, spostamento e dispersione cromatica**, quindi i tre non entrano mai in conflitto; con g>0.25 lo stesso g
  guida anche una banda di strappo orizzontale (riga tagliata in tre parti, quella centrale spostata orizzontalmente, altezza della banda ritirata ogni 2 fotogrammi), con g>0.45 si aggiungono 3 blocchi di pixel come immagini residue
- Impaginazione della demo: in alto la riga di stato (punto pulsante + RENDERING · nome del progetto · numero di render), parentesi sottili ai quattro angoli dello slot, sotto una guida di avanzamento di 1100px
  che si riempie linearmente (stesa come base indipendentemente dai quattro battiti, tre tacche dei quattro battiti + testa luminosa) + `STEP n/4` / percentuale (tabular-nums);
  quando l'ultima frase si pulisce, un solo bagliore morbido (solo al protagonista, una volta); a barra piena lo stato passa a RENDERED, il punto diventa pieno, e poi sale una riga di firma di colore d'accento (logo video-shotcraft + nome del marchio)

## Parametri
| Parametro | Valore tipico | Come si sente a regolarlo |
|------|--------|----------|
| elenco di frasi | 4 frasi, la più lunga 17 caratteri (demo `LOCKING BEAT GRID`) | 42f ciascuna è il minimo per «poter leggere uno stato fino in fondo»; con 5 o più frasi, se ciascuna ha meno di 34f lo spettatore vede solo lampeggiare |
| keyframe di probabilità | `[1,0,0,0.1,0,0,1]` (6 tratti) | lo 0.1 in mezzo è la prova che «è vivo», eliminandolo il tratto centrale della frase è rigido; portando i tratti a 0 su 0.3+ l'intero video si impasta in glitch |
| frequenza di ritiro del dado | ogni 2 fotogrammi (`floor(frame/2)`) | cambiando a ogni fotogramma si impasta in una banda grigia; con 4 fotogrammi o più i caratteri casuali si vedono come «un'altra parola», non come rumore |
| ampiezza del tremolio | `x ±g·10` / `y ±g·4`px (coordinate 480; nativo 1920 circa ×3.6) | x maggiore di y è la chiave dello strappo orizzontale (un tremolio in proporzione si legge come terremoto); oltre ~2 larghezze di carattere la riga esce dallo slot |
| separazione RGB | rosso a sinistra e ciano a destra, ciascuno `g·3`px, soglia g>0.04 | è il documento d'identità del «glitch elettronico»; senza soglia, la probabilità di 0.1 del tratto centrale farebbe avere al testo bordi sfrangiati tutto l'anno |
| carattere dello slot | SF Mono 26px (coordinate 480; demo nativa 104px), slot `0.64–0.66em` | monospaziato + larghezza fissa dello slot è indispensabile; 3px di spaziatura tra le lettere fanno respirare i caratteri casuali, ammassati si leggono come un blocco di caratteri casuali |
| barra di avanzamento | 150×2px (demo nativa 1100×4px), riempimento sfumato nel colore d'accento, lineare + tacche dei quattro battiti | l'unico elemento lineare, dà un riferimento stabile al rumore dei quattro battiti; eliminandola la rotazione non fa leggere «sta avanzando» |

## Insidie note
- la demo è tarata su materiale in scala di grigi/segnaposto — i parametri sono un punto di partenza, non la versione
  definitiva; il primo uso reale va ricontrollato con il materiale vero
- **Cambiando il testo di progetto, le quattro frasi devono avere un numero di caratteri simile (demo 12–17 caratteri)**: il numero di slot viene costruito una volta sola
  sulla frase più lunga, le frasi più brevi vengono riempite di spazi a destra — se una frase ha solo 4 caratteri e un'altra 30,
  quella breve resta da sola a sinistra in 30 celle, la larghezza della riga è tenuta per tutto il tempo dalla frase più lunga e il ritmo si legge come una deriva
- i keyframe di probabilità sono mappati in 6 tratti uguali sul progresso interno alla frase: se cambia il numero di frasi cambia la durata di ciascuna,
  ma la forma dei keyframe resta — quindi più frasi ci sono, più breve è la durata assoluta dei due tratti «tutto caratteri casuali»,
  più debole è la sensazione di cambio, oltre 5 frasi si devono allargare i tratti a 1.0 di inizio e fine
- l'ultima frase deve usare `KF_LAST` (chiude a 0): con un KF normale a t=1 ci si ferma su caratteri completamente casuali,
  e al collegamento con l'inquadratura successiva si legge come un render non finito
- esclusivo per fondo scuro: fondo scuro + rumore di colori freddi/vivaci è la base di tutta la colorazione (la demo usa un nero-viola profondo aurora + separazione rosa / azzurro ghiaccio), su fondo chiaro la separazione RGB
  è quasi invisibile; anche il suono è fortemente dipendente — i quattro punti di cambio sono per natura quattro punti ritmici, nell'uso reale va abbinato
  un suono di glitch elettronico/interruttore;
  per la disciplina di abbinamento vedi sound-design.md (stesso suono per elementi dello stesso tipo, nei colpi ravvicinati alternare due campioni per evitare l'effetto mitragliatrice)

## Implementazione di riferimento
demos/typography/glitch-cycle/
(GlitchCycle.tsx)
