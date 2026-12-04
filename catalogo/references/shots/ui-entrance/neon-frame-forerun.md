---
name: neon-frame-forerun
in breve: Una cornice neon ad angolo retto in forte prospettiva si traccia di corsa da due estremità del bordo sinistro e prende forma per prima; all'interno della cornice la pagina passa dal buio alla luce, mentre componenti/testi dall'alto in 3D si posano con stagger insieme a ombre morbide della stessa forma, completando l'aderenza in sincronia con l'accensione della pagina; il gruppo di neon di sfondo (nella demo un tunnel di echi in profondità di cornici della stessa forma) si spegne nel tratto finale lasciando spazio
quando usarla: nei video di marca su fondo scuro, come «cerimonia di ingresso» di un pannello UI (prima arriva la cornice, poi cade il contenuto); prima apparizione di un'area funzionale; aperture di sezione con tono neon/cyber
durata: cornice in corsa ~0.7s + accensione e posa ~2.7s + spegnimento dello sfondo e chiusura ~1s; intero tratto 4–4.7s (demo 140f)
energia: medio-alta (tre livelli di azione sovrapposti, ma tutti al servizio di un'unica entrata)
tag: effects
---

## Intento
Prima si erige la cornice, poi si riempie la carne: la cornice neon corre da due estremità come le luci di una pista a delimitare il posto, annunciando
«qui comparirà qualcosa»; mentre la pagina passa dal buio alla luce dentro la cornice, i componenti si posano dall'aria con la loro ombra
— lo spettatore vede l'interfaccia «collocata» nella cornice. I tre livelli di azione (cornice in corsa / accensione della pagina /
posa dei componenti) devono **incastrarsi in sincronia**: il progresso della posa avanza in sincronia con quello dell'accensione e si chiude con un lieve ritardo,
e la luce della cornice alla fine si fonde nel bagliore del pannello. Il gruppo di tubi neon di sfondo si spegne nel tratto finale, cedendo luminosità
al protagonista per completare la chiusura.

## Cuore del movimento
- Cornice neon: cornice ad angolo retto in forte prospettiva, da due teste incandescenti bianche al centro del bordo sinistro che corrono in alto e in basso separatamente (20f, partenza rapida swift,
  frenata e collisione al centro del bordo destro con un lampo); il tubo di luce è fatto di quattro strati di tratto con bagliore (alone largo e morbido / alone medio / nucleo colorato / nucleo incandescente bianco),
  senza filtri di sfocatura, economico e nitido; a formazione completata la linea del nucleo si riduce a un filo sottile e la luce della cornice si fonde nel bagliore rim del pannello
- Accensione della pagina: solo dopo la chiusura della cornice la pagina emerge dal nero (16–30f), poi passa dal buio alla luce (24–84f smooth),
  e contemporaneamente un velo scuro viola freddo si ritira dal bordo sinistro verso destra, e si legge come «il neon accende la pagina»
- Posa dei componenti: **vera sospensione 3D** — pannello e componenti stanno in preserve-3d, i componenti con translateZ 120–170px,
  sul pannello cade un'ombra morbida a sagoma della stessa forma (più alto = più grande, più sfocata, più pallida, spostata in basso a destra); la luminosità usa brightness sui nodi foglia,
  senza applicare filter/opacity al genitore 3D (appiattirebbe il 3D). Ogni elemento cade in 24f con accelerazione + atterraggio morbido,
  i punti di atterraggio 54→104f con stagger «barra laterale dall'alto verso il basso → area principale dall'alto verso il basso» (prima fitto poi rado), e si chiude ~20f dopo l'accensione
- Sfondo: 5 strati di eco della stessa cornice in profondità (translateZ che arretra, ingrandimento strato per strato) formano un tunnel neon,
  dopo la chiusura della cornice gli strati si «accendono» dal vicino al lontano (sfarfallio deterministico di avvio dei tubi fluorescenti); nel tratto finale prima si spengono quelli di mezzo e poi le due estremità (94–118f)
- Camera: rotateY −30° → −12° (0–96f EASE.out con lunga decelerazione), nel tratto di hold ruota ancora lentissimo di 1.5°

## Parametri
| Parametro | Valore tipico | Come si sente |
|------|--------|----------|
| Cornice in corsa | 20f, due teste che corrono incontro (swift) | Il tracciamento con una testa sola si legge come disegnare; >30f lo spettatore non vede l'ora del contenuto |
| Altezza di sospensione | translateZ 120–170px, ombra che converge con l'altezza | Caso di riferimento: altezza troppo piccola + partenza troppo precoce = ombra non percepibile (v3, primo giro di rifacimento, ingrandita 1.7x e ritardata) |
| Finestra di posa | 24f ciascuno; punti di atterraggio 54→104f, chiusura ~20f dopo l'accensione | Posa che finisce prima dell'accensione = mobili che cadono in una casa buia; troppo ritardo si legge come due scene |
| Stagger | partenze sfalsate, cadute in parallelo sovrapposte (distribuzione EASE.out, prima fitto poi rado) | L'attesa in serie è stata scartata (caso di riferimento generale sul ritmo di caduta) |
| Spegnimento dello sfondo | accesi al centro, spenti in coda, ogni strato 6f di sfarfallio fino allo spegnimento, 7f tra uno strato e l'altro | Senza spegnimento il protagonista non risalta; lo spegnimento totale nello stesso fotogramma si legge come blackout |
| Granularità della posa | livello scheda/riga (marchio, 4 voci di navigazione, saluto, 3 schede numeriche, 4 righe di attività) | Più la granularità è fine più costa; meno elementi ci sono, più ciascuno è grande e leggibile meglio |

## Insidie note
- La demo è stata tarata e approvata su materiale in scala di grigi/segnaposto: i parametri sono un punto di partenza per la taratura e non una versione definitiva di produzione,
  al primo uso reale vanno riverificati con il materiale vero
- La posa in sospensione = firma centrale del linguaggio clickup (segnale di gusto già verificato), questa scheda
  condivide con graze-face-tour il pattern FloatWrap — ombra non percepibile equivale a non averla fatta
- Divisione dei compiti con brand-frame-snap: quella è
  un gioco di ritmo del posizionamento a scatto della cornice di marca; questa scheda è una cerimonia di ingresso cornice in anticipo + contenuto che si posa, e la cornice è solo il prologo
- Appunto su una direzione derivata: la variante con rotazione del punto di vista (camera con rotazione ad arco da sinistra a destra + posa simultanea)
  è stata bocciata con «modifica e rivedi» (richiesta: tutti i componenti si posano insieme), ed è confluita nella scheda neon-frame-orbit-drop

## Implementazione di riferimento
demos/ui-entrance/neon-frame-forerun/
(NeonFrameForerun.tsx)
Video originale: clickup-30.mp4
