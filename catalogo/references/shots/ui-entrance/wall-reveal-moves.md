---
name: wall-reveal-moves
in breve: Due varianti di ingresso in blocco di un intero muro — bento con accensione cella per cella, blueprint con tracciamento delle linee che prende forma; tutto si rivela al suo posto senza spostamenti, complementare al tipo con volo e spostamento di deck-deal-flyin a formare una matrice di categorie
quando usarla: presentazione d'insieme di muri di funzioni/muri di schede/interfacce a pagina intera; sezioni in cui il contenuto è già al suo posto e deve «rivelarsi» e non «affluire»
durata: ogni variante circa 5s (A 150f / B 150f @30fps, comprensivi di hold di avvio e finale fermo)
energia: media
---

## Intento
Alla domanda «come entra in scena un muro di contenuti» nella libreria finora c'era una sola risposta, deck-deal-flyin — alta energia, a spostamento,
«le cose affluiscono». Ma non ogni muro deve affluire: una sezione di marca deve essere solenne,
«dal progetto all'oggetto reale» deve raccontare le fasi di lavorazione. Il punto in comune di queste due varianti è l'**ingresso in blocco senza spostamento**: gli elementi si rivelano sul posto,
l'impaginazione regge fin dal primo fotogramma, e lo spettatore guarda «il fronte d'onda di un cambio di stato che attraversa un muro» e non «oggetti che volano».
Per scegliere, prima ci si chiede: questo muro deve «affluire» o «accendersi»? Nel primo caso si va a deck-deal-flyin, nel secondo si entra in questa scheda.

## Scelta tra le 2 varianti
| Variante | Come si fa | Quando usarla |
|----|------|------|
| A bento-light-up accensione cella per cella | Muro bento 3×2 su fondo scuro (due righe con larghezze complementari 600/420/420 ↔ 420/420/600, superfici scure delle schede) oscurato in attesa; una cometa di luce nel colore d'accento traccia il contorno cella per cella, subito dopo il contenuto si illumina e sale; quando è tutto acceso la camera si avvicina lentamente e si ferma; la sopratitolo sopra il muro è il marchio video-shotcraft + wordmark, il titolo principale «Every shot, tuned in one place.» | Sezioni di marca solenni/su fondo scuro; panoramiche di funzioni dal ritmo posato |
| B wireframe-draw-on tracciamento blueprint che prende forma | L'interfaccia viene prima tracciata a gruppi con un blueprint di linee SVG sottili, poi una linea verticale luminosa nel colore d'accento passa da sinistra a destra, e dove passa il wireframe si materializza nella vera interfaccia (nella demo è il banco di lavoro di video-shotcraft, nel quadratino del logo della barra laterale viene tracciato il marchio Jingke) | Narrazioni «dal progetto all'oggetto reale / dall'idea al prodotto»; prima apparizione d'insieme del prodotto |

## Parametri
| Parametro | Valore tipico | Come si sente |
|------|--------|----------|
| A ritmo | hold 20f → ogni cella si attiva a intervalli di 12f (sei celle ~96f tutte accese) → scale 1→1.04 lenta spinta di 25f (bezier 0.33,0,0.2,1) → chiusura ferma | La cascata a 12f è il punto di equilibrio tra «celle distinguibili una per una» e «muro che si trascina»; con più celle si può comprimere a 8–10f, ma l'intervallo uniforme è esso stesso la fonte della solennità di questa variante, non imitare l'accelerazione della distribuzione di carte |
| A singola cella | stato scuro opacity 0.18 + translateY 20px; contorno SVG rect pathLength=100 di 8f: segmento di cometa del 22% del perimetro (#e8b45e con bagliore gaussiano di 6px + nucleo luminoso #ffe3ae da 2.5px) in testa, dietro un bordo sottile da 1.5px; a contorno oltre metà (+6f) il contenuto salta fuori con back-out(0.3,1.4,0.5,1) per 8f, si schiarisce e torna al suo posto; a +12f dalla fine del tracciamento la luce scorrevole si smorza a un bordo sottile sempre acceso allo 0.4 | Contorno e comparsa del contenuto devono **passarsi il testimone senza essere sincroni** — se partono nello stesso fotogramma si legge come lampeggio dell'intera cella; l'impulso di bagliore a metà accensione usa la parabola lit·(1−lit)·4, con l'ampiezza di picco leggermente diversa per cella in base a un seed (hash sinusoidale, vietato il vero casuale) |
| B tracciamento | hold 20f → gruppi sfalsati ciascuno tracciato in 30f: barra laterale da 20f/barra superiore da 30f/6 schede da 40+i*3f/grafico a linea da 52f; SVG pathLength=1 + dashoffset 1→0, blueprint grigio-blu freddo #6c7894 (cornice esterna 1.6px / elementi interni 1.25px) round, fondo a punti azzurro tenue da 24px + crocini di taglio agli angoli delle schede | Lo sfasamento a gruppi è la fonte della sensazione di «una mano che disegna», se tutti partono nello stesso fotogramma si legge come una stampante; le linee segnaposto dentro le schede si sfalsano ancora di +3f, e le lunghezze differiscono leggermente con un hash seed |
| B materializzazione | 88–118f lo strato reale con clip-path inset(0 right% 0 0) si apre da sinistra a destra in 30f, bezier(0.55,0,0.25,1); il fronte è seguito da una linea verticale da 4px nel colore d'accento (#ffc46b + boxShadow con doppio bagliore), dissolvenza in entrata 86–92f, in uscita 112–120f; dietro la linea verticale un tratto di 260px di luce calda che sfuma (il tepore residuo di ciò che si è appena sviluppato) | La posizione della linea verticale e il fronte del clip devono essere guidati dallo stesso valore scan, se asincroni si legge il difetto; tra il tratto di tracciamento e quello di scansione lasciare ~6f di respiro (82→88f), se la scansione parte subito dopo che il wireframe è stato disegnato si legge come lavoro affrettato |
| Chiusura ferma | dopo che tutti i movimenti delle due varianti sono assestati, vera immobilità ≥15f (per A conta dalla fine della lenta spinta, per B dalla dissolvenza della linea di scansione) | Caso di riferimento R1 sul respiro: durante la fase ferma tutte le proprietà sono bloccate, compresi bagliore/ombra/residuo di luce |

## Insidie note
- **La demo è stata tarata e approvata su materiale in scala di grigi/segnaposto — i parametri sono un punto di partenza per la taratura e non una versione definitiva di produzione,
  al primo uso reale vanno riverificati con il materiale vero**
- Il contorno/la linea di scansione nel colore d'accento di A/B rientrano nella categoria dell'«effetto di luce singolo di alta qualità» (conformi ai tre vincoli di Q4), ma in un video
  l'accensione dell'intero muro è ≤1 volta (P4, deduplicazione delle tecniche) — usare insieme A e B nello stesso video vale due effetti di luce sull'intero muro, se ne sceglie uno
- La geometria del wireframe di B deve essere allineata pixel per pixel con il layout dello strato reale (nella demo disposta a mano secondo FakeDashboard A),
  cambiando materiale il wireframe va ridisposto — se non è allineato, nell'istante in cui passa la linea di scansione gli elementi saltano di posizione, difetto evidente a colpo d'occhio; cambiare il nome del marchio / il logo
  conta anch'esso come cambiare materiale (la larghezza del testo cambia e il gruppo di elementi dopo il breadcrumb si sposta tutto a destra), le lunghezze delle linee vanno riallineate sulle larghezze misurate dello strato reale
- Entrambe le varianti sono «rivelazione sul posto», non mescolarvi ingressi con spostamento (per esempio aggiungere un volo translateX durante l'accensione cella per cella) —
  per le esigenze di spostamento si va a deck-deal-flyin, l'ibrido non somiglia a nessuno dei due
- Lo stato scuro opacity 0.18 della variante A funziona grazie al fondo scuro (#2a2a28), su fondo chiaro l'oscuramento si legge come un difetto di sbiadimento

## Implementazione di riferimento
demos/ui-entrance/wall-reveal-moves/
(BentoLightUp.tsx / WireframeDrawOn.tsx)

Stato dell'implementazione: entrambe le varianti hanno un'implementazione di riferimento e un campione animato in Gallery.
