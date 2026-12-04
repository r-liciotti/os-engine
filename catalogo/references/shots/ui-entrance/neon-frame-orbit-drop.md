---
name: neon-frame-orbit-drop
in breve: Dopo che la cornice neon ha tracciato il bordo per prima, la camera ruota ad arco attorno alla pagina da sinistra a destra, e tutti i componenti/testi della pagina si posano dall'alto **nello stesso fotogramma** (le ombre morbide della stessa forma convergono in sincronia) — collocazione nella cornice a ingresso unico d'insieme
quando usarla: un'unica grande entrata di una singola pagina UI (in opposizione a giro d'orizzonte/apparizione area per area); svelamento della visuale principale di sezioni neon su fondo scuro; scheda gemella di neon-frame-forerun
durata: tracciamento della cornice ~0.5s + rotazione e posa simultanea ~2.5s + assestamento ~1s; intero tratto ~4.7s (140f, la rotazione si conclude a 128f e poi resta l'assestamento)
energia: medio-alta (un grande movimento unico, una volta assestato tutto è fermo)
tag: effects, camera
---

## Intento
Variante gemella di neon-frame-forerun: anche qui prima la cornice e poi il contenuto che si posa, ma la camera
non è fissa — dal punto di vista sinistro della pagina ruota con un arco continuo fino al punto di vista destro, e mentre la rotazione procede
tutti i componenti si posano dall'aria. Il punto critico è la **posa simultanea**: tutti i componenti e i testi
partono nello stesso fotogramma, aderiscono nello stesso fotogramma, le ombre morbide scompaiono in sincronia — questa è la grammatica dell'«ingresso d'insieme»
(caso di riferimento: la versione con stagger è stata bocciata con «dovrebbe essere che tutti i componenti e i testi si posano insieme dall'aria»).
La posa con stagger appartiene all'inquadratura del giro d'orizzonte (graze-face-tour); per l'apparizione unica di una pagina
bisogna cadere tutti insieme, i significati ritmici non vanno mischiati.

## Cuore del movimento
- Tracciamento della cornice neon: cornice neon sfumata che si traccia di corsa in ~14f (come in neon-frame-forerun)
- Arco del punto di vista: rotateY +38° → -26° con un arco continuo (origine della prospettiva 30%→64% che segue,
  approssimazione di una camera in orbita), per tutta la durata del video
- Posa simultanea: tutti gli elementi hanno un unico istante LAND (normalizzato ~0.52) — stesso fotogramma per staccarsi
  e sospendersi, stesso fotogramma per scendere in aria, stesso fotogramma per aderire; le ombre morbide FloatWrap della stessa forma (blur/offset/
  opacity in funzione dell'altezza) convergono tutte in sincronia
- Il gruppo di cornici con tubi neon di sfondo fa da scenario e cede il posto quando il pannello principale si è assestato

## Parametri
| Parametro | Valore tipico | Come si sente |
|------|--------|----------|
| Simultaneità della posa | tutti gli elementi partono e cadono nello stesso fotogramma (stagger zero) | **Il punto critico**; qualsiasi stagger si legge come grammatica del giro d'orizzonte (la sentenza del caso di riferimento è citata sopra) |
| Arco del punto di vista | rotateY +38°→-26°, origine della prospettiva che segue | Un arco piccolo si legge come tremolio; solo ruotare senza posare = girare a vuoto |
| Accoppiamento rotazione × posa | la finestra di posa è centrata sulla corsa della rotazione | Posare dopo che la rotazione è finita = due scene; posare e continuare a ruotare = non si riesce a chiudere |
| Altezza di sospensione/ombra morbida | come in graze-face-tour (100–180px, ombra che converge con l'altezza) | Ombra non percepibile = non fatta (casi di riferimento accumulati) |
| Tracciamento della cornice | ~14f di corsa | Come in neon-frame-forerun |

## Insidie note
- I parametri sono stati approvati dopo due giri di taratura su materiale segnaposto, non sono una versione definitiva di produzione, al primo uso reale vanno riverificati con il materiale vero
- **Caso di riferimento sulla semantica del ritmo di posa** (questa scheda e graze-face-tour sono l'una il controesempio dell'altra):
  giro d'orizzonte = partenze sfalsate + cadute sovrapposte in parallelo; ingresso d'insieme = tutti nello stesso fotogramma. Sbagliando grammatica
  si viene bocciati da entrambe le parti
- Divisione dei compiti con neon-frame-forerun: quella ha la camera fissa, con posa a stagger + accensione della pagina in
  tre livelli incastrati; questa scheda ha la camera che ruota + caduta tutti insieme. Nello stesso tratto se ne sceglie una, non usarle di seguito (si ripeterebbe
  il linguaggio della stessa cornice)
- La rotazione ad arco è un'approssimazione con l'origine della prospettiva e non una vera orbita di camera 3D; ad angoli estremi la deformazione
  del bagliore della cornice è un po' piatta — se nell'uso reale serve un'orbita ad ampio angolo, considerare una vera scena 3D

## Implementazione di riferimento
demos/ui-entrance/neon-frame-orbit-drop/
(NeonFrameForerunOrbit.tsx)
Video originale: nessun segmento originale corrispondente
