---
name: pill-chip-slot-cycle-handled
in breve: nella frase su fondo bianco "Your `chip` Handled" la parola dentro la capsula scura ruota a rullo in verticale, la larghezza della capsula si allunga e si accorcia in modo fluido interpolando le larghezze di testo misurate in anticipo, il testo ai due lati viene spinto via e si richiude naturalmente, sopra e sotto la capsula compaiono voci fantasma grigie al 13% di opacità
quando usarla: punti di forza in frasi del tipo «ci pensiamo noi a ___»; chiusura in una frase di un elenco di funzioni SaaS; il colpo dell'immagine principale in un video di marchio su fondo chiaro
durata: circa 5.0s (150f@30fps: fermo → 3 cambi (0.25/0.47/0.69) → fermo in coda)
energia: media (tre battiti stabili, l'allungamento della larghezza è l'unico movimento continuo)
---

## Intento
Esistono due scuole per la rotazione degli slot di parola: far evitare il cambiamento alla frase (un rullo a larghezza fissa), oppure far **accettare** il
cambiamento alla frase (la capsula si allarga, il testo ai due lati viene spinto via). Questa scheda è la seconda, il prezzo è dover calcolare con precisione la larghezza,
il ritorno è che la frase si legge come viva — "Your" e "Handled" vengono spinti, lo spettatore sente che la parola
dentro la capsula ha peso. Le voci fantasma grigie sopra e sotto sono il secondo segno: dichiarano che «questa è una lista che può ruotare»,
facendo aspettare allo spettatore un'altra parola dopo.

## Cuore del movimento
- Misura anticipata della larghezza: nella fase di setup si misura `offsetWidth` parola per parola con `<span>` nascosti, a ciascuna si aggiungono 74px di padding interno
  e si salva in `widths[]` (con un ripiego `o.w.length·13`, per evitare di non riuscire a misurare quando al setup non è ancora montato)
- La quantità di posizione `pos` è la somma di 3 finestre: punti di cambio `[0.25, 0.47, 0.69]`, ogni finestra 0.12
  (≈18f), easing `E.inOutCubic` — **lento a entrambe le estremità**, corrisponde a «partenza e arresto del rullo»
- La colonna interna `colIn` si sposta in verticale di `-pos·48`px (altezza di riga 48 = altezza della capsula); la larghezza della capsula prende
  `lerp(frac, widths[ci], widths[ci+1])`, **interpolata dentro il fotogramma** quindi l'allungamento è continuo,
  il testo `flex:none` ai due lati viene spinto via naturalmente dal layout flex
- Le voci fantasma stanno fuori dalla capsula (dentro chipWrap) a -38px sopra / 58px sotto, prendono il testo dei vicini precedente e successivo di `near = round(pos)`,
  e si spostano leggermente con lo scorrimento `(pos-near)·48·0.5` (**parallasse a mezza velocità**, la metà più lenta della parola
  dentro la capsula, perché sembri «il cerchio esterno»)
- Opacità delle voci fantasma `0.13 · (0.4 + settle·0.6)`, `settle = 1 - min(1, |pos-near|·3)`
  — a metà scorrimento più tenue, all'assestamento più nitida
- Ogni riga dentro ha una struttura a due parti emoji + parola (emoji 18px, parola 700 22px bianca),
  capsula con fondo `#1a1c24` + ombra `0 8px 24px rgba(20,22,40,.22)` + `overflow:hidden`

## Parametri
| Parametro | Valore tipico | Come si sente a regolarlo |
|------|--------|----------|
| lista di parole | 4 parole + emoji (Shots/Camera/Sound/Renders — inquadrature/movimenti di camera/effetti sonori/render di cui video-shotcraft si occupa in tutto), 3 cambi | la differenza di lunghezza delle parole determina la sensazione dell'ampiezza dello spostamento: nella demo la più breve 5 lettere, la più lunga 7; con differenza >2 volte la capsula salta troppo bruscamente, il baricentro della frase oscilla a sinistra e a destra |
| punti di cambio | `[0.25, 0.47, 0.69]`, finestra 0.12 (≈18f) | tra un tratto e l'altro circa 0.10 (≈15f) fermo per leggere la parola; il fermo prima dell'inizio 0.25 fa riconoscere prima allo spettatore la struttura della frase |
| easing | `E.inOutCubic` | lento a entrambe le estremità per sembrare un rullo che parte e si ferma; outCubic (lento solo dopo) si legge come lanciato verso l'alto, e anche la larghezza della capsula ha uno scatto improvviso |
| capsula | altezza 48px, raggio 99, `#1a1c24`, larghezza = larghezza del testo + 74 | +74 è il padding sinistro e destro + lo spazio dell'emoji; <50 la parola tocca i bordi, >100 la capsula si gonfia come un pulsante |
| voci fantasma | sopra -38 / sotto 58px, opacità di base 0.13 | 0.13 è il punto giusto per «si vede ma non ruba la scena»; >0.25 si legge come tre righe di testo affiancate e non come un fantasma; eliminandolo svanisce il suggerimento di lista |
| parallasse dei fantasmi | `(pos-near)·48·0.5` (mezza velocità) | la mezza velocità è l'origine della sensazione di profondità del «cerchio esterno più lontano»; a pari velocità le tre righe scorrono come un unico blocco e i fantasmi perdono senso |
| corpo della frase | ai due lati 30px/800, dentro la capsula 22px/700 | dentro la capsula più piccolo della frase è la gerarchia corretta (il badge dipende dalla frase); di uguale dimensione o più grande si legge come due titoli in conflitto |
| colori | fondo `#fbfbfd`, frase `#15171d`, testo della capsula bianco | fondo chiaro + un solo blocco scuro è il documento d'identità di questa scheda; la versione su fondo scuro fa sparire la capsula e richiede una ripesatura completa |

## Insidie note
- la demo è tarata su materiale in scala di grigi/segnaposto — i parametri sono un punto di partenza, non la versione
  definitiva; il primo uso reale va ricontrollato con il materiale vero
- **la larghezza si basa sulla misura reale di `offsetWidth` nella fase di setup**: se il font non è ancora caricato si misura la larghezza del font
  di ripiego, la capsula sarà troppo stretta o troppo larga — nel portare il codice bisogna assicurarsi di misurare dopo che il webfont è pronto, oppure usare
  `measureText` su un canvas fuori schermo; il ripiego `length·13` garantisce solo di non andare in crash, non la precisione
- la differenza di lunghezza delle parole va tenuta entro 2 volte: la larghezza adattiva è il punto di forza di questa scheda ma anche il rischio,
  il salto 5→8 lettere (ad esempio `Sales`→`Workflow`) è già il limite accettabile, più grande e i lati della frase oscillano in modo abbagliante
- il testo ai due lati deve essere `flex:none`: altrimenti flex lo comprime invece di spostarlo,
  e lo «spingere via» diventa «testo schiacciato»
- il testo delle voci fantasma prende i vicini di `round(pos)`, quindi esattamente a metà del cambio (pos=x.5)
  **il testo salta una volta** — succede quando `settle` lo ha portato al più tenue, a occhio nudo quasi non si nota; ma se
  si alza l'opacità a 0.25+ questo salto verrà fuori
- gli emoji hanno larghezza del glifo diversa nelle varie piattaforme (in particolare `⚙️` con il selettore di variante), e fanno derivare
  la larghezza misurata di qualche pixel; nell'uso reale si consiglia di sostituirli con icone monocromatiche del progetto, senza dipendere dagli emoji di sistema
- divisione dei compiti con vertical-word-roll-blur-cycle: quella scheda ha larghezza fissa, parola nuda, blur da rullo
  (la parola è un componente della frase), questa scheda ha larghezza adattiva, capsula scura, voci fantasma (la parola è un badge) —
  nello stesso video se ne tiene una sola; sul piano sonoro i tre assestamenti sono tre punti ritmici, abbinare un suono leggero di interruttore/aggancio della capsula,
  nei colpi ravvicinati alternare due campioni, per la disciplina di abbinamento vedi sound-design.md

## Implementazione di riferimento
demos/typography/pill-chip-slot-cycle-handled/
(PillChipSlotCycleHandled.tsx)
