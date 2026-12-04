---
name: space-camera-moves
in breve: due varianti di movimento di camera spazializzato in 3D — exploded-view (vista esplosa: i componenti si aprono lungo Z e poi si ricompongono) e drone-dive-landing (atterraggio in picchiata di un drone)
quando usarla: sezioni di punta in cui la pagina piatta viene ripresa come un solido 3D; entrambe sono «grandi azioni», al massimo 2 volte in tutto in un video
durata: A 170f (5.7s, l'intero ciclo apertura-sospensione-ricomposizione-titolo finale); C 105f (3.5s, picchiata 69f + hold di assestamento 36f) picchiata a senso unico
energia: alta
---

## Intento
Le card depth-layer aggiungono profondità a una traslazione — gli strati si muovono, la pagina resta una pagina. Queste due varianti vanno oltre: l'intera pagina è trattata come un solido 3D, e la camera (o il mondo) esegue attorno ad essa manovre da ripresa reale. Le due varianti occupano ciascuna una casella semantica narrativa: A dice «guarda di cosa è fatto» (scomposizione espositiva, il linguaggio dei video di lancio di Apple); C dice «dalla vista d'insieme ci si schianta sul protagonista» (sguardo divino che si tuffa nel primo piano dell'hero, dal campo largo al fuoco).

## Scelta tra le 2 varianti

| Variante | Come si fa | Sezioni adatte |
|----|------|----------|
| A exploded-view | l'intera pagina distesa in assonometria a 3/4, i componenti si aprono sfalsati lungo la normale della pagina e restano sospesi (con numeri di annotazione), un battito dopo si ricompongono in ordine inverso e chiudono con un colpo di martello | presentazione di architettura/composizione: «cosa c'è dentro questo prodotto»; sezione di panoramica dei moduli |
| C drone-dive-landing | sospesa con angolo quasi verticale dall'alto → picchiata decisa → decelerazione a cuscino d'aria e arresto sul primo piano della card hero | apertura di establishing → ingresso nel tema; avvio di capitolo in cui una mappa globale si schianta su un singolo punto |

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| A base spaziale | perspective 2400 + assonometria `translate·scale·rotateX(54°)·rotateZ(−34°)` + preserve-3d; all'apertura la camera si allontana 0.56→0.47 e scende per lasciare spazio alla pila di strati; durante la sospensione orbita con rotateZ +10°, l'angolo dall'alto si chiude di 4° | una leggera inclinazione frontale (18°/−12°) si legge solo come «che si solleva», l'assonometria distesa è ciò che fa sembrare un disegno esploso; l'orbita durante la sospensione fa leggere la profondità dalla parallasse tra gli strati |
| A apertura | 5 strati translateZ 150/270/400/520/640, spring (damping 15, stiffness 120) sfalsati di 5f | gli strati più lontani sulla pagina (in alto) devono salire di più, altrimenti gli strati bassi, una volta sollevati, coprono quelli sopra; con tutte le profondità uguali si legge come l'intera pagina che fluttua |
| A ricomposizione | prima si ritirano le annotazioni (ease-in 8f), gli strati in ordine inverso ease-in 14f, sfalsati di 3f; al fotogramma di appoggio tutto il gruppo affonda di 8px con rimbalzo smorzato + l'ombra di contatto sul piano si stringe, poi un lampo di luce scorre sull'intera pagina | il colpo di martello ci deve essere — senza, la ricomposizione si legge come una morbida dissolvenza in entrata; ma non si usa la scossa dello schermo (Q3), l'affondamento con rimbalzo + l'ombra che si stringe hanno lo stesso «clac» |
| A ancore di profondità | l'ombra proiettata da ogni strato sul fondo scende, si sfoca e si schiarisce con l'altezza + dietro ogni strato un bordo di spessore + sul fondo compaiono gli alloggiamenti tratteggiati dei componenti | se manca uno dei tre indizi la relazione tra gli strati si confonde |
| A annotazioni | ancora = proiezione 3D del punto medio del bordo esterno dello strato (calcolata a mano con la stessa matrice del CSS), due colonne sinistra/destra, linea guida orizzontale con una piega davanti alla colonna; titolo 44px + didascalia 30px, tracciamento 8f + salita 12f, sfalsamento 6f | una linea guida tirata dal centro dello strato attraversa gli altri strati; testo di annotazione <32px non si legge |
| C percorso | un solo p guida rotateX 72°→0 + scale 0.42→1.35 + translate che converge; origin inchiodato al centro della card hero (per esempio 518,335); la pagina è impaginata alla scala finale 1.35 + rasterizzata con CSS zoom e poi riportata indietro, così il testo del primo piano non sfoca | un solo p = una camera, una manovra; se guidati separatamente si leggono come tre animazioni in lotta |
| C curva di velocità | 0–24f stabilire lo sguardo divino + sollevamento preparatorio (percorso indietro del 2.5%) → picchiata principale 25f Easing.in(cubic) che consuma l'82% del percorso → cuscino d'aria 20f Easing.out(poly(5)) per il 18% → hold di assestamento 36f | il brusco calo di velocità al fotogramma di passaggio = la sensazione del cuscino d'aria che frena; il rapporto 82/18 conta più del numero di fotogrammi |
| C atmosfera | il pacchetto di scena avvolge CameraMotionBlur(shutterAngle 220, samples 12), sfondo e granuli stanno fuori dal blur; la pagina sospesa sopra un terreno a griglia di punti nello stesso mondo 3D (lift iniziale 150), durante la picchiata la griglia di punti si getta verso la camera; l'ombra di contatto della stessa forma sul terreno si stringe e si fa solida con la discesa, e svanisce a 0 prima del contatto; dopo l'assestamento un anello leggero di oscuramento attorno all'hero concentra lo sguardo | l'ombra morbida vende l'«altezza di sospensione»; il blur vende la velocità, se manca una dimensione sembra finto; i gradienti di grande area messi in un campionamento multiplo generano anelli di colore da quantizzazione, lo sfondo resta fuori dal blur |

## Insidie note
- La demo è stata calibrata e approvata su scala di grigi/materiale segnaposto — i parametri sono un punto di partenza per la regolazione, non una versione definitiva da produzione reale; al primo uso sul campo vanno riverificati con materiale reale
- Entrambe le varianti richiedono screenshot reali a strati / texture ad alta definizione: A richiede che la pagina sia fotografata a blocchi per componente (barra superiore/barra laterale/card ciascuna come immagine indipendente, un'unica immagine della pagina intera non si può esplodere); per C il punto di arrivo è un primo piano, il materiale va prima trattato con la tecnica di rasterizzazione ad alta risoluzione del criterio estetico Q2
- Errore frequente della variante C: Remotion non ha Easing.quint, si scrive Easing.poly(5) (inciampo incontrato nel render reale di questo lotto)
- Il layout dei componenti della variante A va riprodotto con posizionamento assoluto sulla griglia della pagina originale (nella demo 5 strati: barra laterale/grafico/assistente/metriche/barra dei comandi); un layout fluido non permette un translateZ per componente

## Implementazione di riferimento
demos/camera/space-camera-moves/
(DroneDiveLanding.tsx / ExplodedView.tsx)
