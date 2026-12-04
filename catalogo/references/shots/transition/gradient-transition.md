---
name: gradient-transition
in breve: lo sfondo passa in modo fluido tra tre tipi di gradiente CSS — linear, radial, conic — con angolo, color stop, centro e raggio interpolati parametro per parametro, e tra un segmento e l'altro una dissolvenza incrociata cambia il tipo
quando usarla: variazione continua di sfondi d'atmosfera / colori di fondo dei capitoli; dare ai segmenti di tipografia statica un livello di sfondo «vivo»
durata: circa 6.7s (200f@30fps; linear 0–2.3s · radial 1.9–4.4s · conic 3.9–6.7s)
energia: bassa (solo movimento di sfondo, che lascia spazio ai contenuti in primo piano)
---

## Intento
Il gradiente non è una texture statica ma un insieme di parametri animabili: dentro lo stesso tipo di gradiente qualsiasi parametro si può interpolare con una variazione liscissima, mentre tra tipi diversi si usa una breve dissolvenza incrociata di raccordo. Usato come livello di sfondo, dà ai segmenti «senza movimento del soggetto» uno strato di energia continua a bassa velocità.

## Cuore del movimento
- Tre livelli, ciascuno con un tipo di gradiente; in ogni istante domina un solo livello, la finestra della dissolvenza incrociata è stretta (12–14f) e i due livelli si muovono entrambi dentro la finestra
- Segmento linear (0–68f): angolo 18°→198° (swift in-out), tre color stop a luminosità diversa (64→40→7) interpolati nello spazio HSL sui tre canali
  (`mixH` fa il lerp separato di h/s/l, e non grigeggia come RGB) — con la luminosità ben distanziata si vede che «l'angolo sta spazzando» la direzione della fascia chiara
- Segmento radial (56–132f): centro (24%,72%)→(68%,38%) con migrazione diagonale + espansione del raggio 48%→80%, con l'anello esterno quasi nero,
  la macchia di luce sembra vagare nell'immagine e mettersi a fuoco
- Segmento conic (118–200f): anello di tre colori A→B→C→A (viola / magenta / azzurro ghiaccio, primo e ultimo colore uguali) con `from` che ruota 0→250°,
  partenza lenta e coda lunga con ease che rallenta sempre più fino all'assestamento; il centro è posto dietro a destra del soggetto (64%,54%), e l'anello esterno e il lato del testo vengono scuriti ulteriormente
- **Disegnare su una piccola tela**: i tre gradienti sono disegnati su 480×270 e poi riempiono lo schermo con `transform: scale(4)` — l'ingrandimento in fase di composizione ammorbidisce naturalmente,
  il blur(9px) del conic è fatto sulla piccola tela (≈36px a piena risoluzione), con un costo per fotogramma pari a 1/16 di una sfocatura in tempo reale a schermo intero; sopra si sovrappone una grana per evitare il banding
- Primo piano della demo: per ogni segmento una frase a caratteri grandi (180px), con un verbo che descrive il movimento dei parametri di quel segmento (Bend light. / Focus it. / marchio video-shotcraft + breve frase del brand),
  il cambio di frase coincide con il cambio di tipo; in basso una nota mono legge in tempo reale i parametri del gradiente che si sta interpolando

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| Sovrapposizione delle finestre dei segmenti | l'inizio del segmento adiacente è 12f prima della fine del precedente | La sovrapposizione garantisce che durante la dissolvenza i due livelli si muovano; senza sovrapposizione si vede «il momento di subentro fermo» |
| Dissolvenza incrociata | 56–68f / 118–132f (smooth in-out) | Se la si allarga, sullo schermo le due strutture di gradiente si vedono litigare; dissolvenza stretta + parametri in movimento insieme è la chiave del «cambiare tipo senza cambiare respiro» |
| Interpolazione HSL | lerp indipendente dei tre canali h/s/l | Con una differenza di tonalità >180° si fa il giro lungo (per esempio 340→160); per il percorso breve, dare al punto di partenza +360 |
| Differenza di luminosità dei color stop | linear chiaro 64 / medio 40 / scuro 7 | Con una differenza di luminosità <20 non si legge il passaggio dell'angolo, resta solo una base piatta che cambia colore |
| Migrazione radial | spostamento diagonale del centro + raggio 48%→80% | Con il centro fermo e solo il raggio che si espande si legge come «respiro», non come «vagare» |
| Rotazione conic | from 0→250° (meno di un giro, ease-out con coda lunga) | Un giro completo di 360° fa coincidere il fotogramma finale con l'inizio, da usare per collegarsi a un loop; nella riproduzione singola si lascia un vuoto per evitare la sensazione di «tornare al punto di partenza» |
| Gruppo di color stop | i tre segmenti usano lo stesso gruppo viola / magenta / azzurro ghiaccio | Cambiando il colore del progetto mantenere la struttura a coppie «colore chiaro + colore scuro»; l'anello esterno del radial deve essere scuro (condizione perché la macchia di luce funzioni) |

## Insidie note
- È una scheda di sfondo: quando in primo piano si mette tipografia/UI, sul lato del testo si sovrappone uno scrim scuro (nella demo, scurimento lineare sul lato sinistro + vignettatura dell'anello esterno), altrimenti i colori chiari del segmento conic si mangiano il contrasto del primo piano
- Il R di `radial-gradient(circle R …)` accetta solo lunghezze: scrivendo `circle 45%` l'intero gradiente non funziona e il segmento viene reso nero puro — un raggio in percentuale va convertito in px (la demo prende come 100% la larghezza della piccola tela, 480px), oppure si passa a `ellipse X% Y%`
- Riscrivere ogni fotogramma la stringa del gradiente CSS provoca un repaint e non un composite — con grandi formati + dispositivi di fascia bassa va misurato sul campo; il rendering lato server di Remotion non ha questa preoccupazione
- Il segmento conic usa un ciclo di tre colori (A→B→C→A); un anello di colori arcobaleno a sette segmenti ha carattere di «spettacolo», da evitare nelle scene brandizzate
- I tre segmenti sono autonomi e si possono usare separatamente: il solo segmento linear (0–68f rinormalizzato) è già una base minimale in cui «l'angolo spazza»

## Implementazione di riferimento
demos/transition/gradient-transition/
(GradientTransition.tsx)
