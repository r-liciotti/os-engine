---
name: flying-words
in breve: 22 parole chiave disposte con l'angolo aureo su una sezione ellittica schiacciata, che volano lungo l'asse z da lontano fino a sfiorare la camera, con opacità che segue la curva di vita [0,1,0.5,0.2,0], 2 giri interi completi con inizio e fine senza giunture
quando usarla: sfondo dinamico per nuvole di parole chiave/elenchi di capacità; livello di base di «quantità di informazioni» in apertura e chiusura; transizioni che richiedono la sensazione di attraversare la profondità
durata: circa 6.0s (180f@30fps, 2 cicli completi, collegabile senza giunture)
energia: alta (spostamento 3D continuo a tutto schermo, l'immagine non è mai ferma)
---

## Intento
Il modo più banale di elencare parole chiave è accatastare una schermata di nuvola di parole statica. Il tunnel di parole **distribuisce le stesse parole sull'asse del tempo**:
generate in lontananza, da piccole diventano grandi, sfiorano l'obiettivo e scompaiono; lo spettatore legge sempre solo tre o cinque parole, ma la sensazione soggettiva è
«tante parole». È un livello di sfondo, non di protagonista — la camera resta ferma, si muovono gli elementi, quindi sovrapporre in primo piano un titolo
o una UI non crea alcun conflitto. Basta sostituire l'intera lista con le parole chiave del progetto, senza cambiare una riga della logica di movimento.

## Cuore del movimento
- Prospettiva (in coordinate di progetto 480) `perspective:1100px`, le parole avanzano linearmente lungo z da **-1750 → 800px** — un valore positivo significa attraversare
  il piano della camera, ed è questo che dà il «sfiorare». La demo disegna in 1920 nativo, con gli stessi valori tutti ×4: P=4400, z −7000 → +3200,
  proiezione calcolata a mano `s = P/(P−z)` (equivalente punto per punto alla CSS perspective)
- La disposizione usa l'angolo aureo: `a = i·2.39996 + rand(i·7+1)·0.8`, raggio `r = 82 + rand·165` (nativo ×4: 330 + rand·660),
  il raggio y poi ×0.6 per schiacciare in un'ellisse piatta — evita il centro esatto ed evita che alcune parole vicine si ammassino
- Curva di vita `OP=[0,1,0.5,0.2,0]` @ `OT=[0,0.25,0.6,0.85,1]`: **nel primo 1/4 si accende violentemente fino al massimo,
  nel tratto centrale scende a semitrasparente, nel tratto finale sparisce con una coda** — non è una semplice dissolvenza in entrata e uscita, e abbassare la luminosità nel tratto centrale serve a non coprire il primo piano
- Dispersione verso l'esterno `drift = 0.5 + u·1.35`: in lontananza si raccolgono al centro, più sono vicine più vengono lanciate fuori dal quadro,
  e sovrapposte all'avanzamento sull'asse z danno la vera sensazione di prospettiva
- Sfocatura vicina: quando `u > 0.86` si aggiunge sfocatura linearmente con `(u-0.86)` — la parola che si precipita davanti agli occhi diventa enorme e incontrollabile, questo livello di blur serve a mascherare il brutto;
  la vera sensazione di velocità è affidata alla scia direzionale in base alla velocità sullo schermo (demo: lungo la direzione −v 6 strati di immagini residue text-shadow sempre più sfumate, molto più economiche che applicare a ogni parola
  un filtro SVG a schermo intero); sul tratto lontano, nel primo 22% del percorso, si aggiunge una sfocatura da foschia atmosferica
- La demo aggiunge due livelli di riferimento di profondità con lo stesso movimento del tunnel: 10 anelli a filo di ellisse piatta (pareti del tunnel, da vicino si ingrossano e svaniscono) + 56 granelli di polvere disegnati come
  strisce di luce allungate in direzione radiale (lunghezza della linea = spostamento sullo schermo di quasi 2.6 fotogrammi); l'intero tunnel ha un rollio lentissimo `±2.5°·sin(2πt)` (funzione periodica, inizio e fine coincidono)
- Primo piano: al centro della demo c'è un gruppo statico di logotipo (sopra-titolo mono + titolo 112px + velo scuro radiale), le parole che volano dentro l'area ellittica del logotipo hanno l'opacità portata al 20%
  — dimostra l'uso «livello di sfondo + titolo in primo piano senza conflitto»; il logotipo è fermo, il loop resta senza giunture
- `CYCLES = 2` è un numero intero di giri, la demo prende `t = frame / DURATION` (il fotogramma dopo l'ultimo = il fotogramma 0) e può fare un loop senza giunture; la fase di ogni parola
  `ph = i/N` è ripartita in modo uniforme, lo spawn è interamente deterministico; l'alone blu elettrico al centro `opacity = 0.82 + sin(t·4π)·0.14` respira 2 volte,
  fissando l'àncora visiva «la fine del tunnel»

## Parametri
| Parametro | Valore tipico | Come si sente a regolarlo |
|------|--------|----------|
| lista di parole | 22 parole, corpo `20 + rand·16`px (20–36; nativo 64–120), peso 700 + 6 parole in corsivo serif | il numero di parole è legato alla fase `i/N`: <12 parole l'immagine è rada, >30 parole le più vicine si impastano; il corpo casuale è l'origine della sensazione di strati, tutto dello stesso corpo si legge come texture |
| percorso in profondità | z −1750 → +800px, perspective 1100 (nativo ×4) | partenza più lontana (−2500+) le parole sono troppo piccole per riconoscerle; se il punto finale non supera 0 non c'è un «attraversare» ma solo un «volare in faccia e fermarsi» |
| coefficiente di dispersione | `drift = 0.5 + u·1.35` | coefficiente <1 le parole sparano tutte dal centro esatto come un'esplosione; >2 volano fuori dal quadro troppo presto, il tunnel diventa una fontana |
| curva di vita | `[0,1,0.5,0.2,0]` @ `[0,0.25,0.6,0.85,1]` | lo 0.5 del tratto centrale cede spazio al primo piano; portandolo a luminosità piena tutto il tempo ruba la scena al protagonista, portandolo presto a zero il tunnel si svuota |
| numero di giri | `CYCLES = 2` (deve essere intero) | non intero → t=1 e t=0 non si raccordano, al loop c'è un salto; più giri, più veloce ogni parola passa davanti alla camera |
| blur vicino | sfocatura lineare da `u>0.86` + scia direzionale secondo la velocità | portando la soglia a 0.95 i bordi netti delle parole enormi danno nell'occhio; coefficiente >40 il tratto finale diventa una macchia di colore |
| colori | demo (midnight): tre gradi di bianco freddo `#f2f5ff/#c3cbe2/#8a95b5` + 4 parole d'accento blu elettrico `#86a8ff` (solo le parole d'accento hanno il bagliore), alone centrale blu elettrico | testo chiaro luminoso su fondo scuro è il documento d'identità, su fondo bianco questa scheda non funziona più — per un fondo chiaro va ripesata per intero |
| alone centrale | ~1040×720 gradiente radiale, respira 2 volte per video | eliminandolo, alla fine del tunnel non c'è un punto focale e le parole sembrano volare a caso; la frequenza del respiro allineata a CYCLES evita che batta un ritmo |

## Insidie note
- la demo è tarata su materiale in scala di grigi/segnaposto — i parametri sono un punto di partenza, non la versione
  definitiva; il primo uso reale va ricontrollato con il materiale vero
- sostituendo la lista di parole **si deve mantenere l'ordine di grandezza di numero e lunghezza delle parole** (demo 22 parole, ciascuna 4–9 lettere): la fase è
  ripartita in modo uniforme con `i/N`, e al cambiare del numero di parole la densità complessiva scala; le parole cinesi sono larghe più del doppio di quelle inglesi,
  sostituendo con parole chiave cinesi bisogna ridurre di pari passo il corpo, altrimenti da vicino occupano direttamente tutto il quadro
- `CYCLES` deve essere un numero intero, altrimenti inizio e fine non si raccordano — è l'unica premessa del «loop senza giunture» di questa scheda,
  per regolare la velocità di passaggio si aggiungono o tolgono interi, senza toccare i decimali
- solo livello di sfondo: abbassare a 0.5 la curva di vita del tratto centrale serve proprio a cedere spazio al primo piano, trattarlo da protagonista
  (luminosità al massimo) si legge invece come disordine
- esclusivo per fondo scuro: il bagliore `text-shadow` + la vignettatura radiale sono metà dell'effetto, su fondo chiaro le parole si impastano
  in macchie sporche; i 22 elementi parola restano nel DOM per tutto il tempo (non vengono distrutti e ricreati) e cambiano solo transform/opacity,
  nel portare su Remotion mantenere questa struttura, senza ripiegare su aggiunta e rimozione di nodi fotogramma per fotogramma

## Implementazione di riferimento
demos/typography/flying-words/
(FlyingWords.tsx)
