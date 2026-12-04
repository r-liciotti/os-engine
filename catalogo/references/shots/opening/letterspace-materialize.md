---
name: letterspace-materialize
in breve: wordmark a spaziatura larga cristallizzato con tutti i caratteri disegnati in parallelo e in modo continuo — tutte le lettere iniziano lo stesso fotogramma, i tratti crescono continui come a mano, e chiudono insieme sullo stesso fotogramma componendo la parola; sviluppo del wordmark del brand su uno sfondo d'atmosfera
quando usarla: comparsa del wordmark di brand a fine o inizio video (wordmark con scheletro sottile e spaziatura larga; la demo è video-shotcraft tutto minuscolo); titoli di capitolo; fotogrammi di chiusura che richiedono quiete/raffinatezza
durata: quiete ~15f + disegno ~50f + quiete finale ≥30f; segmento 3–4s
energia: bassa (rito quieto, completato in un solo respiro)
tag: typography, outro
---

## Intento
Il wordmark non entra in dissolvenza né a macchina da scrivere, ma «cristallizza»: i tratti di tutte le lettere
iniziano a crescere insieme in modo continuo, come una mano invisibile che scrive tutte le lettere insieme, e chiudono nello stesso istante
componendo la parola. Due punti vitali: la **continuità** (i tratti devono essere un processo di disegno continuo, niente
suddivisioni con maschera — prima metà del tratto e poi l'altra metà si tradisce subito; ogni fotogramma intermedio deve sembrare «scritto a metà»);
la **sincronia** (tutte le lettere iniziano e finiscono sullo stesso fotogramma — lo sfalsamento lettera per lettera è la semantica della macchina da scrivere,
qui conta la ritualità di una parola unica).

## Cuore del movimento
- Ogni carattere usa un path SVG a tratti scheletro (glifo a linea singola), pathLength normalizzato +
  strokeDashoffset da 1→0 per un disegno continuo
- Tutti i caratteri condividono lo stesso progresso p: stesso fotogramma di inizio, e il pathLength normalizzato garantisce che lettere con
  tratti di lunghezza diversa chiudano insieme sullo stesso fotogramma (niente delay/jitter per carattere)
- Proporzioni dei glifi: quadrate, leggermente larghe (rapporto larghezza/altezza della faccia ≈1.07, caso di riferimento misurato: glifi allungati in verticale
  sono stati bocciati come «troppo verticali»); tratto sottile + spaziatura larga (letterSpacing ≈0.6em). Il wordmark della demo è
  video-shotcraft (le linee guida del brand richiedono tutto minuscolo): minuscolo geometrico a linea singola, occhielli perfettamente circolari,
  nella cornice di 64 di altezza linea di base 59 / altezza della x 22 / ascendente 5, il tutto ingrandito ×1.3 con lo spessore del tratto compensato in senso inverso per restare a 5.5px
- Curva di disegno: ease-in-out complessivo, un po' più veloce a metà e più lento all'inizio e alla fine (la sensazione di attacco e stacco della penna)
- Sfondo: gradiente d'atmosfera/ripresa reale di un'inquadratura vuota (tipo paesaggio montano al crepuscolo), il wordmark è l'unica azione dell'immagine

## Parametri
| Parametro | Valore tipico | Come regolarlo |
|------|--------|----------|
| Durata del disegno | ~50f (inizio f16, chiusura f68 @30fps) | <30f non si legge il processo del «disegnare»; >80f si trascina |
| Sincronia | tutti i caratteri iniziano e chiudono sullo stesso fotogramma, sfalsamento zero | Caso di riferimento: la versione con sfalsamento lettera per lettera è stata bocciata con «tutte le lettere devono completarsi di scrivere nello stesso tempo» |
| Continuità | pathLength cresce in modo continuo, senza salti a segmenti | Caso di riferimento: la versione con maschera a segmenti è stata bocciata con «dev'essere disegnato come tratti continui» |
| Glifo | scheletro a linea singola, rapporto larghezza/altezza della faccia ~1.07, tratto sottile | Allungato in verticale (rapporto <0.8) bocciato; un tratto spesso perde la sensazione di cristallizzazione |
| Spaziatura | ~0.6em | La spaziatura larga è l'identità di questa scheda; <0.3em si passa alla scheda di disegno ordinario |
| Quiete finale | ≥30f | Completata la cristallizzazione, bisogna far leggere una volta l'intera parola |

## Insidie note
- La demo è stata messa a punto su materiale in scala di grigi/segnaposto: i parametri sono un punto di partenza, non una versione definitiva per l'uso reale;
  al primo uso reale vanno riverificati con materiale vero
- Divisione dei compiti con draw-svg-trace: quella scheda è il disegno generico (icone/illustrazioni/singolo elemento);
  il punto vitale di questa è la cristallizzazione rituale dell'intera parola con **sincronia di tutti i caratteri**, e solo nel contesto del wordmark di brand
- Divisione dei compiti con type-assembly-moves: quella scheda è l'assemblaggio di blocchi di testo (composizione per spostamento);
  qui i tratti crescono dal nulla e i caratteri non si spostano
- I glifi scheletro richiedono path disegnati a mano (i contorni dei font esistenti sono a doppia linea di bordo, e l'effetto del disegno è diverso);
  i 13 glifi minuscoli della demo (v i d e o - s h t c r a f) hanno ciascuno la propria larghezza w,
  nell'uso reale conviene riutilizzare prima la libreria di glifi della demo; le lettere a più sotto-tratti (il punto della i, la barra di t/f) vanno
  messe in fondo al path secondo l'ordine di disegno, e dopo la normalizzazione di pathLength chiudono comunque sullo stesso fotogramma
- Lo sfondo dell'originale (superhuman-promo) è un paesaggio di montagne al crepuscolo ripreso dal vero + riflesso sull'acqua; la demo
  lo approssima con un gradiente, per l'uso reale si consiglia un'inquadratura vuota ripresa dal vero/generata con AI

## Implementazione di riferimento
demos/opening/letterspace-materialize/
(LetterspaceMaterialize.tsx)
Video originale: superhuman-promo.mp4 ≈4.5–6.5s
