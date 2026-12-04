---
name: vertical-word-roll-blur-cycle
in breve: la parola finale della frase diventa un rullo verticale, 3 cambi di parola da 0.55s ciascuno (outQuint al settanta per cento + outBack al trenta, veloce all'inizio e lentissimo alla fine con un lieve overshoot), le righe adiacenti ricevono blur verticale e scala di grigi in base alla distanza, nell'istante in cui la parola centrale si assesta passa dal grigio al colore d'accento
quando usarla: punti di forza in una frase del tipo «Crafted for ___» / «Built for ___» con tronco + elenco di destinatari/oggetti; un battito pulito in un video di marchio su fondo chiaro
durata: circa 5.0s (150f@30fps: fermo → 3 cambi di parola → dissolvenza dell'intero gruppo in coda)
energia: media (tre battiti stabili, senza picchi)
---

## Intento
La soluzione migliore per cambiare la parola in fondo alla frase è un rullo e non una dissolvenza incrociata: il rullo porta con sé una **direzione** (girare la pagina verso l'alto),
lo spettatore sa che «ce n'è un'altra dopo». I due segni di identità di questa scheda sono il **blur verticale** delle righe adiacenti
(profondità di campo del rullo, simula la sfocatura di un tamburo meccanico) e la **tinteggiatura** all'assestamento (da grigio a colore d'accento,
«questa è la risposta»). Il tronco della frase (demo `Crafted for`) non si muove di un millimetro — l'occhio è inchiodato al rullo,
e se il tronco ondeggia la sensazione di elenco si dissolve.

## Cuore del movimento
- La quantità di posizione `p` è la somma di 3 finestre: `STEPS = [0.16, 0.36, 0.56]`, ogni finestra 0.11
  (≈16f, circa 0.55s), tra un tratto e l'altro 0.09 di fermo per far leggere la parola allo spettatore
- L'easing di ogni tratto è una **curva mista**: `0.7·E.outQuint(u) + 0.3·E.outBack(u)` —
  outQuint dà la decelerazione meccanica «veloce all'inizio e lentissima alla fine», quel trenta per cento di outBack dà il lieve overshoot e ricaduta dell'assestamento
- Posizionamento del reel `translateY(ROW - p·ROW)`, ROW=44px, altezza della mask `ROW·3`=132px
  (si vedono tre righe) — la riga centrale è sempre la seconda riga della mask
- Tre canali guidati dalla distanza, `d = |i - p|`:
  - blur: con `d<1` `3d`, con `d≥1` `3 + 2·min(d-1,1)` (al massimo 5px); la demo usa SVG
    `feGaussianBlur stdDeviation="0 b"` per sfocare solo in verticale, e durante la rotazione si somma un motion blur verticale ≤4px in base alla velocità del rullo (a riposo 0)
  - opacity: con `d<1` `1 - 0.65d`, altrimenti `max(0.1, 0.35 - 0.23(d-1))`
  - colore: `mixHex(ACCENT_DIM, ACCENT, clamp01(1 - 2.4d))` — **con d>0.42 è completamente
    scuro**, quindi solo l'istante in cui si è davvero assestata è di colore d'accento, a metà rotazione è grigia per tutto il tempo
- Chiusura: `seg(t, 0.9, 0.985)` l'intero gruppo (tronco + rullo) svanisce, senza lasciare immagini residue all'inquadratura successiva

## Parametri
| Parametro | Valore tipico | Come si sente a regolarlo |
|------|--------|----------|
| lista di parole | 4 parole (Launches→Demos→Promos→Every Shot), 3 cambi | l'ultima parola è la conclusione (la più larga), le prime tre sono esempi; >5 parole lo spettatore comincia a contare, <3 parole non si legge l'«elenco» |
| punti di battito | `[0.16, 0.36, 0.56]`, finestra 0.11 (≈16f) | 0.09 (≈13f) di fermo tra i tratti serve a leggere la parola, un battito che non si fa in tempo a leggere è come se non fosse cambiato; finestra >0.18 nuovo e vecchio restano troppo a lungo insieme |
| ricetta dell'easing | `0.7·outQuint + 0.3·outBack` | outQuint è l'origine della decelerazione meccanica; quel trenta per cento di outBack dà all'assestamento il «clic», con solo outQuint si legge come uno scorrimento di schermo elettronico |
| altezza di riga/finestra | ROW 44px, mask `44×3`px, larghezza della parola 190px | mostrando tre righe c'è la sensazione di tamburo (con una riga sola si legge come dissolvenza incrociata); la larghezza fissa a 190 serve a non spingere il tronco, con parole più lunghe va aumentata di pari passo |
| blur delle righe adiacenti | righe vicine 3px, la più lontana 5px, **percepito solo in direzione verticale** | il blur è il documento d'identità della «profondità di campo del tamburo», eliminandolo si degrada in una traslazione di voci; >8px le righe vicine si impastano in barre grigie e non si riconoscono come testo |
| tinteggiatura all'assestamento | mappatura `1 - 2.4d` da ACCENT_DIM a ACCENT | il coefficiente 2.4 fa avvenire la tinteggiatura solo nell'istante dell'assestamento; <1.5 si colora già a metà rotazione e il senso di risposta si dissolve |
| corpo e peso | tronco e rullo entrambi 30px/800, `letter-spacing:-.5px` | devono essere esattamente uguali — se la parola del rullo è più grande del tronco si legge come due elementi e non come una frase |
| dissolvenza finale | `seg(t, 0.9, 0.985)` intero gruppo | dopo l'assestamento dell'ultima parola circa 40f fermi prima di svanire; senza hold l'elenco è inutile |

## Insidie note
- la demo è tarata su materiale in scala di grigi/segnaposto — i parametri sono un punto di partenza, non la versione
  definitiva; il primo uso reale va ricontrollato con il materiale vero
- **larghezza della mask fissa a 190px**: cambiando la lista di parole la parola più lunga (demo `Every Shot`, per i gruppi di parole con spazio serve `white-space: nowrap`) deve starci dentro,
  altrimenti il testo viene tagliato; al contrario, se le parole sono tutte molto corte a destra resta un grande vuoto e il baricentro della frase va a sinistra — cambiando la lista di parole bisogna
  rimisurare la larghezza
- la differenza di lunghezza delle parole non deve essere troppo grande: la larghezza della mask è fissa (questa scheda non fa larghezza adattiva, quello è il compito di
  pill-chip-slot-cycle-handled), con una differenza di lunghezza >2 volte le parole corte nel riquadro appaiono isolate
- il tronco deve essere inchiodato: la demo usa `flex + gap:14px` perché la larghezza della mask è costante e non spinge
  il tronco — se si passa a un rullo con larghezza adattiva bisogna passare al posizionamento assoluto con ancoraggio dell'estremità sinistra,
  altrimenti il tronco oscilla a sinistra e a destra con la larghezza della parola
- `p` è la **somma** di tre finestre, quindi le tre finestre non devono sovrapporsi: una sovrapposizione fa sì che p in un solo fotogramma
  attraversi un'intera riga, e il rullo «salta una posizione»
- divisione dei compiti con pill-chip-slot-cycle-handled: quella scheda è una capsula scura + larghezza adattiva che spinge via
  (la parola è un badge), questa scheda è un rullo di parole nude (la parola è un componente della frase) — nello stesso video se ne tiene una sola
- Suono: ogni assestamento è un punto ritmico, abbinare un leggero suono meccanico/di interruttore; per le tre ripetizioni alternare due campioni
  per evitare l'effetto mitragliatrice, per la disciplina di abbinamento vedi sound-design.md

## Implementazione di riferimento
demos/typography/vertical-word-roll-blur-cycle/
(VerticalWordRollBlurCycle.tsx)
