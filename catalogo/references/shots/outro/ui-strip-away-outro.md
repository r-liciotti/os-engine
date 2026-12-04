---
name: ui-strip-away-outro
in breve: chiusura per sottrazione — dopo il clic su Publish l'intera UI dell'editor evapora strato dopo strato in sequenza sfalsata dalla periferia al centro; sul nero resta solo quel pulsante, che scivola al centro dello schermo e si ingrandisce, poi il pulsante sfuma e passa il testimone alla versione definitiva del wordmark
quando usarla: outro con semantica «pubblicato/fatto»; chiusura di prodotto che vuole dire «dopo un clic tutta la complessità scompare»
durata: ~4.8s (144f: cursore in posizione 34f → evaporazione ~40f → pulsante da solo → passaggio al wordmark → hold del wordmark ≥1s)
energia: media (parte iniziale quieta di operazione, parte centrale di uscita continua, nessun impatto istantaneo)
---

## Intento
Nella libreria le chiusure sono tutte «per addizione»: outro-group-photo-launch fa arrivare gli elementi per la foto di gruppo, il logo sting si ferma e poi regala l'easter egg. Questa scheda è l'unica via «per sottrazione» — il clic fa detonare l'uscita di tutta la UI, e sul nero resta solo il fuoco semantico (il pulsante cliccato), traducendo in narrazione di movimento «pubblicare = complessità azzerata». Due punti vitali: **l'evaporazione deve avere un ordine** — dalla periferia al centro, uno strato ogni 4f, ogni strato con uno spostamento direzionale (ciascuno si disperde verso l'esterno dell'inquadratura); l'ordine casuale o lo spegnimento simultaneo sullo stesso fotogramma si legge come un guasto da blackout; **il pulsante è l'unico sopravvissuto e deve migrare** — durante l'evaporazione scivola dall'angolo della barra degli strumenti al centro dello schermo, si ingrandisce di 1.5 volte, e l'alone bianco si rafforza con il nero, completando la promozione da «controllo di UI» a «protagonista del rituale»; infine sfuma e consegna il nero al wordmark.

## Cuore del movimento
- 6 strati di evaporazione: barra laterale→pannello proprietà→card del canvas→due estremità della barra degli strumenti→fondo del canvas→parte centrale della barra degli strumenti,
  dal clic +4f e poi uno strato ogni 4f; ogni strato STRIP_DUR 14f, Easing.in(quad)
  uscita in accelerazione, fade + spostamento direzionale + blur di evaporazione 0→7px (barra laterale −140,0 / pannello −90,20 /
  estremità della barra degli strumenti ∓80,−60 / fondo del canvas 0,40 / parte centrale della barra degli strumenti 0,−50)
- Le 4 card dentro il canvas poi sfalsate di altri 3f ciascuna, con spostamento alternato a sinistra e a destra (±70px) — la scomparsa in blocco
  si legge come strato cancellato, è il frantumarsi e andar via che dà l'«evaporazione»
- Sfondo che si scurisce: insieme all'evaporazione dello strato di fondo del canvas (da +20f per 20f) il fondo grigio → #111110
- Pulsante: al clic impulso di compressione con spring(damping 12, stiffness 220); durante l'evaporazione
  posizione/dimensione interpolate verso il centro dello schermo (18f, inOut cubic), scale ×1.5, alone bianco
  30→70px che si rafforza con il nero; da +52f dissolvenza in uscita di 12f
- Passaggio di testimone al wordmark: a +62f spring(damping 14, stiffness 90) dissolvenza in entrata +
  scala 86%→100%, versione definitiva sul nero
- Il cursore sfuma entro 10f dopo il clic — il protagonista è cambiato, il cursore deve uscire di scena

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| sfalsamento tra strati | 4f × 6 strati | lo spegnimento simultaneo sullo stesso fotogramma si legge come blackout; >8f si trascina come una lenta demolizione e la ritualità si disperde |
| durata del singolo strato | 14f, accelerazione ease-in | un'uscita ease-out si legge come «galleggia via» e non come «evapora»; >20f appiccica |
| ordine di evaporazione | periferia → centro, lo strato del pulsante per ultimo | se il centro si svuota per primo si legge come guasto; se lo strato del pulsante va via per primo tutte le card crollano |
| ampiezza dello spostamento | 50–140px, ciascuna direzione verso l'esterno dell'inquadratura | senza spostamento, solo fade, si legge come regolazione di opacità; tutti nella stessa direzione si legge come traslazione dell'intero schermo |
| migrazione del pulsante | 18f per scivolare al centro + scale ×1.5 + alone più forte | senza migrazione resta un piccolo pulsante d'angolo sul nero e si legge come una dimenticanza di cancellazione; l'ordine «prima migra, poi si spegne» non va invertito |
| passaggio al wordmark | entra ~10f dopo la dissolvenza del pulsante, versione definitiva con spring | se coesiste con il pulsante si contendono la scena; un vuoto nero >20f sembra che sia finito |

## Insidie note
- la demo è stata tarata e approvata su scala di grigi e materiale segnaposto: i parametri sono un punto di partenza della taratura, non una versione definitiva per l'uso reale;
  al primo uso reale vanno riverificati con il materiale vero
- Divisione dei compiti con outro-group-photo-launch: la foto di famiglia è la finale di picco «per addizione» (tutti i membri di un prodotto multifunzione
  salutano), questa scheda è la chiusura «per sottrazione» (semantica di una singola azione, sempre più quieta) — se ne sceglie una in base al carattere del
  prodotto, non si fanno due chiusure nello stesso video
- Ogni strato che evapora deve essere un **blocco di UI semanticamente completo** (barra laterale/pannello/barra degli strumenti); tagliare gli strati
  per regioni di pixel, durante lo sfalsamento, mostra stati mutilati dalla struttura incongrua
- Per tutta la migrazione del pulsante lo zIndex resta al massimo — qualsiasi strato in evaporazione che passa davanti al pulsante è un inganno che salta
- L'azione che innesca deve avere semantica «conclusiva» (Publish/Ship/Done); innescare l'evaporazione di tutta la UI con Save o con una normale
  conferma lascia la semantica non all'altezza della messinscena
- Nell'uso reale il pulsante usa il colore di evidenziazione del marchio (nel video originale è il blu di Framer), la demo usa come segnaposto il colore d'accento indaco
  — sul nero il contrasto tra pulsante e alone è l'aureola del protagonista, se il colore è debole la promozione fallisce

## Implementazione di riferimento
demos/outro/ui-strip-away-outro/
(UiStripAwayOutro.tsx)
Video originale: framer-ai 33–36.5s
