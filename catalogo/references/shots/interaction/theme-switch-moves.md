---
name: theme-switch-moves
in breve: cambio di tema in due varianti — theme-sweep, spazzata diagonale (dove passa il confine il tema cambia sul posto) e palette-ripple, versione combinata (il pannello ⌘K si contrae in un punto, dal punto si propaga un'onda che cambia il tema)
quando usarla: sezioni narrative su modalità scura/funzione dei temi; la stessa UI «cambia colore sotto i tuoi occhi» invece di passare a una nuova scena
durata: A 140f (4.7s) / B 156f (5.2s)
energia: A media / B medio-alta (la versione combinata ha una catena causale completa)
---

## Intento
Due modi di girare il passaggio tra modalità chiara e scura. A (uso abituale di Notion/Figma/Linear): un confine diagonale a 15° con una linea luminosa spazza l'intera immagine (nella demo da destra, dove sta l'interruttore, verso sinistra), e dove passa il confine il chiaro diventa scuro **sul posto**; per un istante lo stesso layout vive in due temi — lo spettatore vede «la stessa UI cambiare pelle», non una transizione.
B (variante combinata): nel pannello ⌘K si digita "dark" e Invio, il pannello si contrae in un punto luminoso,
un'onda scura **da quel punto** si propaga su tutta la UI — la catena causale «il comando provoca il cambio di pelle» è completa e leggibile.
Punto vitale della combinazione: il centro dell'onda deve essere il punto di contrazione del pannello, e il fotogramma iniziale deve essere il fotogramma di contrazione completata.

## Scelta tra le 2 varianti
| Variante | Come si fa | Quando usarla |
|----|------|------|
| A theme-sweep-toggle | Primo piano dell'interruttore giorno/notte nella barra in alto (zoom 2.0): il puntatore preme, la manopola scatta a molla sulla luna (il sole ritira i raggi e fa crescere una falce) → il mondo scuro con bordo obliquo a 15° in clip-path polygon spazza da un lato dell'interruttore (64f, bezier(.3,0,.35,1)), mentre la camera si allarga in 30f fino al campo lungo; il confine = linea del terminatore: linea centrale incandescente bianca + banda di crepuscolo arancione tramonto che si allarga sul lato illuminato in funzione della velocità + bagliore blu freddo sul lato notturno; a spazzata finita si «accende la luce» (la capsula di oggi / la linea del momento attuale / il contorno luminoso della finestra si illuminano in successione) a confermare | Dimostrazione diretta della funzione dei temi |
| B palette-theme-ripple | Il pannello cade a molla → digitazione carattere per carattere a ritmo umano → con Invio il pannello si contrae come lo spegnimento di un CRT (prima compresso in verticale in una linea luminosa, poi ristretto in orizzontale in un punto luminoso) + il punto luminoso e il bagliore residuo orizzontale restano fissi per 5f → clip circolare con raggio 6→1260px, ease-out forte, che si propaga, con anello incandescente bianco da 3px + alone esterno corallo / alone interno bianco + anello di eco in ritardo di 4f, la versione scura 1.035→1 a confermare, la camera espira e si ritira | Sezione di punta con pannello comandi + tema collegati |

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| realizzazione della versione scura | mappatura manuale chiave per chiave della palette (bg/card/border con ciascuno il proprio valore scuro) | Lo scuro ottenuto con un filtro di inversione è sbagliato (immagini/avatar tutti invertiti) |
| A bordo obliquo con sovra-spazzata | la linea obliqua calcola il poligono ampliato di 400px in coordinate del mondo, il punto finale supera l'angolo in basso a sinistra | Senza sovra-spazzata negli angoli resta un triangolo chiaro |
| A causalità | punto di partenza della spazzata aderente all'interruttore, ~6f dopo la pressione il confine ha già passato l'interruttore; la camera si allarga dal primo piano dell'interruttore | Se il confine compare da lontano o con più di 10f di ritardo, non si legge che «è stato questo interruttore a provocarlo» |
| A fotogramma da poster | la camera arriva al campo lungo (40f) prima che il terminatore passi la linea mediana (~44–50f) | Allargamento troppo tardi → nel campo lungo non si vede giorno e notte nello stesso schermo, e del procedimento resta solo il primo piano |
| A conferma | a spazzata finita si accendono in successione le luci che esistono solo di notte (capsula di oggi / linea del momento attuale / contorno luminoso della finestra) | Più significativo di scale 0.99; non sovrapporci anche un flash bianco a schermo intero |
| B ancoraggio causale | il punto luminoso resta 5f sul punto di contrazione (+ bagliore residuo orizzontale), centro dell'onda = coordinate di quel punto, fotogramma iniziale = fotogramma di fine del punto luminoso | Centro sfalsato o fotogramma sfalsato spezza la causalità «comando → cambio di pelle» (punto vitale della combinazione) |
| B raggio dell'onda | valore finale ≈ distanza dal centro all'angolo più lontano × 1.1 (nella demo 1260px) | Con un valore finale troppo grande (ad es. 2000+) la parte iniziale della curva passa in un lampo e il cerchio non si legge |
| B livello chiaro | a spazzata completata viene rimosso in modo condizionale | Premessa della vera immobilità |

## Insidie note
- la demo è stata tarata sulla UI di video-shotcraft progettata per l'inquadratura (A calendario di produzione della settimana di lancio / B galleria di campioni) — i parametri sono un punto di partenza per la taratura, non la versione definitiva per la produzione;
  al primo uso in produzione vanno ricontrollati con materiali reali
- Le due versioni di layout devono coincidere pixel per pixel — se il layout differisce si legge come «passaggio a un'altra pagina»,
  e la tecnica perde efficacia
- Uso su pagine reali in produzione: la versione chiara e quella scura vanno catturate come screenshot reali separati (Q1), niente finto scuro con filtri
- In un video il cambio di tema ≤1 volta: è una narrazione di funzione, non una transizione; ripetuto si legge come un incidente di dimostrazione
- Suono: in A una lunga whoosh per la spazzata; in B una conferma all'Invio e poi l'onda che si propaga seguita da una whoosh
  (priorità al foley S4)

## Implementazione di riferimento
demos/interaction/theme-switch-moves/
(PaletteThemeRipple.tsx / ThemeSweepToggle.tsx)
