---
name: spotlight-hero-card
in breve: in un teatro con le luci spente un faro al tungsteno (con colonna di luce volumetrica) spazza la pagina e si blocca su una carta; dopo un avvicinamento obliquo di lato la carta salta su e fluttua, un raggio color champagne ne percorre il contorno due volte, poi torna a posarsi al suo posto insieme alle note 3D
quando usarla: aperture di prodotto con un «unico protagonista»; per innalzare un oggetto centrale (carta/voce/modulo) a protagonista di tutto il video
durata: 172f (circa 5.7s; blocco f34 → contatto a terra f142 → hold di 30f di vera quiete)
energia: media (l'inquadratura con la resa più alta, ritmo lento e stabile)
tag: effects, camera
---

## Intento
L'apertura dice una cosa sola: questa carta è l'unità atomica del prodotto. Il faro guida lo sguardo dello spettatore, il salto e il fluttuare le danno volume e peso, il raggio sul contorno è la metafora della «scansione/ispezione», e infine la posa al suo posto indica che appartiene a questa pagina.

## Cuore del movimento
- **Luci spente**: screenshot reale della pagina (Q1) con multiply sull'intera pagina fino a ~6–14% di luminosità (nero caldo rgba(14,12,10), mantiene la tinta), solo dentro la pozza di luce la pagina ha il suo colore;
  l'accensione è «una spinta di leva»: f1–6 sale → ricade al 62% → si stabilizza
- **Pozza di luce**: stop multipli con decadimento quasi gaussiano (centro trasparente → bordo completamente scuro, non un bordo netto a cerchio) + soft-light bianco caldo al tungsteno a bassa intensità;
  vaga per 3 tappe intermedie (tra le tappe pausa di 2–3f, smooth in-out) poi si blocca al centro della carta, la pozza si restringe + impulso del 6% nell'istante del blocco, e fuori dalla pozza si scurisce di un ulteriore livello;
  dopo il blocco (f38–58, con l'avvicinamento) la pozza circolare nello spazio dello schermo passa in dissolvenza incrociata a una **luce a forma di carta nello spazio della pagina**: con la stessa camera uno strato di fondo scuro dell'intera pagina
  (translateZ 1px, nero caldo 0.94) scava nella posizione della carta un foro morbido a forma di carta (foro stretto σ22 + un giro di ampio trabocco di luce al 15% σ60), la carta sta in z più in alto di
  questo strato scuro, perciò è illuminata da bordo a bordo, mantiene il contrasto nativo del testo, e il decadimento avviene solo fuori dalla carta; il soft-light caldo si ritira in sincronia (sulla carta non si sovrappone bagliore);
  intorno al bordo della carta un filo sottile di luce di contorno bianco caldo + un debordo leggerissimo fanno leggere il contorno sulla pagina scura; durante l'hold il fondo scuro «respira» lentissimamente di ±1.2%
- **Colonna di luce volumetrica**: la sorgente è in alto nel quadro, lontana e spostata a destra; una colonna di luce trapezoidale colpisce la pozza (strato esterno blur 28px, strato interno clip-path, bordi morbidi),
  dentro la colonna uno strato di pulviscolo deterministico; dopo l'avvicinamento la colonna si attenua del 45%
- La camera si avvicina dalla vista frontale dell'intera pagina fino a un primo piano obliquo di lato (dominata dalla posizione di camera a sinistra), il punto focale si sposta a sinistra così la carta cade nella parte destra del quadro e la sinistra resta libera per le note; dopo l'avvicinamento si blocca completamente
- La carta fa rise (con overshoot) → sospensione con sin bob → reseat (leggera pressione all'atterraggio + un giro di luce color champagne a terra); l'ombra proiettata della sospensione cade in basso a sinistra (la luce viene da in alto a destra)
- Il raggio di contorno SVG rounded-rect fa due giri: il primo veloce e luminoso, il secondo lento e debole (oro champagne + nucleo bianco)
- Dopo il decollo della carta, nella sua posizione originale si stende una toppa del colore di fondo della pagina + bordo color champagne, che si illumina e scompare nell'istante dell'atterraggio
- Nota 3D sospesa (tecnica di hover-3d-annotation, C3): a sinistra della carta due righe in sans-serif bianco spesso con lo slogan di video-shotcraft «Your product, / in motion.» (34px nello spazio della pagina,
  ≈100px dopo l'avvicinamento), dietro la parola chiave per 12f cresce una barra marker color champagne (il testo diventa inchiostro), sotto la nota un fondo scuro tiene a bada il testo delle carte vicine;
  lo strato della nota è disegnato a parte sopra lo strato delle luci con la stessa matematica di camera della pagina (camAt) — è testo autoluminoso, non viene scurito dallo spegnimento delle luci.
  Al reseat la nota ricade in sincronia sul piano della pagina (translateZ 92→4), senza uscire in anticipo, e il finale è un poster completo
## Parametri
| Parametro | Valore tipico | Come regolarlo |
|------|--------|----------|
| Scelta della carta | cards[3], il cui centro x è esattamente 960 (centro della pagina) | La carta protagonista si sceglie prima in base alla «composizione dopo l'avvicinamento», non a caso |
| Camera | fissa sull'intera pagina zoom 0.8 (0–40f) → avvicinamento in 18f a zoom 2.6; rotY 34° dominante + rotX solo 8°, persp 1200; il fuoco prende il centro della carta spostato di 105px a sinistra e 10px in alto; dopo l'avvicinamento bloccata fino alla fine | La posizione di camera laterale orizzontale rende meglio della ripresa dall'alto («ripreso dal lato sinistro e non dal basso», Q6); nel finale è vietata una deriva finale come zoom 2.6→2.58, il respiro lo dà la luce e non la camera (R1) |
| Luci spente | multiply fuori dalla pozza 0.90→0.94 (≈6–10% di luminosità) | <0.8 si legge come «una pagina oscurata» e non come un teatro; >0.96 le carte vicine spariscono del tutto, perdendo il contesto dell'«essere dentro la pagina» |
| Faro | 3 tappe intermedie (4→28f), raggio della pozza 400→300, impulso +6% al blocco; soft-light bianco caldo 0.24; dopo il blocco si passa alla luce a forma di carta | Una pozza circolare che copre la carta lascia i due estremi bui e brucia il centro («una torcia sulla pagina») — la carta protagonista va illuminata da bordo a bordo con un foro morbido a forma di carta; le tappe intermedie rendono credibile l'«illuminare a caso» |
| Colonna di luce volumetrica | sorgente (pool.x+420, −720), larghezza della colonna 0.6× la pozza; screen 0.34→0.06 gradiente verticale | Sorgente troppo vicina si legge come torcia; colonna troppo larga si impasta con la pozza |
| Arco dell'azione | rise 10f (bezier(0.2,1.25,0.3,1) con overshoot) → sospensione 58f (sin bob ampiezza 4px periodo 40f, z=110px·lift) → reseat 18f, press all'atterraggio 0.997 | Dal blocco all'atterraggio ≈108f≈3.6s — le inquadrature di resa vanno «rallentate fino a 3 secondi» (R3), la prima bozza è quasi sempre troppo veloce |
| Raggio di contorno | lap1 68→82f (strokeWidth 5+2.5 doppio strato), lap2 88→108f (3.5+1.75, opacity complessiva 0.62); strokeDasharray "0.16 1" fa scorrere dashoffset | Due giri con velocità diverse si leggono come «scansione continua», un solo giro è un battito di ciglia; il raggio lo si dà al protagonista una sola volta (Q4) |
| Ombra a doppio strato | spostata in basso a sinistra `-10·lift, 10·lift …, -36·lift 48·lift 90·lift` che cresce con l'altezza | Se l'ombra non cresce con l'altezza la sospensione non regge; la direzione deve coincidere con la sorgente di luce |
## Suono
All'accensione, con la spinta di leva, si aggancia un cupo light-clunk (f2), al salto whoosh-big (in questa demo f56; nel video modello agganciato a f127), alla scansione del raggio sparkle (f68), al reseat transition-snap (f142) — salto/effetto di luce/assestamento hanno ciascuno un suono dedicato (S2, S4).

## Insidie note
- Una danza di molte carte in apertura non regge la prima impressione (Q5) — l'apertura è stata demolita e rifatta più volte prima di convergere su una carta sola; si parte direttamente dalla bozza con protagonista unico + arco d'azione completo
- Nel primo piano ravvicinato il testo sulla carta sfoca, e la causa radice è la risoluzione di rasterizzazione della texture, non il DoF — la tecnica collegata è sviluppata nel criterio estetico Q2
- Il lampeggio glint carta per carta è stato respinto due volte («non serve che ogni carta lampeggi», Q4), l'effetto di luce va dato rigorosamente solo al protagonista
- Il fondo scuro della luce a forma di carta deve stare nello spazio della pagina (dentro PageCam, translateZ tra la pagina e la carta); una maschera nello spazio dello schermo non regge prospettiva e sollevamento della carta; la carta ha translateZ di almeno +2px, perché dopo il reseat non sfarfalli per coplanarità con il fondo scuro
- Il bordo destro del fondo scuro della nota deve fermarsi prima del bordo sinistro della carta, altrimenti sul lato sinistro della faccia della carta si imprime un cuneo scuro
- Se la nota è disegnata dentro PageCam, sotto lo strato delle luci, il multiply dello spegnimento la scurisce insieme al resto in un testo grigio — lo strato della nota va disegnato a parte con la stessa camera sopra le luci

## Implementazione di riferimento
demos/opening/spotlight-hero-card/SpotlightHeroCard.tsx (derivata dal segmento 82–220 di template/src/aifl/live/SceneOpen.tsx, al secondo giro diventata la versione teatro con fondo scuro)
