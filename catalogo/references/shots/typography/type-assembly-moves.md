---
name: type-assembly-moves
in breve: tre varianti di raccolta del testo — split-text-stagger lettere che si dividono e salgono una a una, letterform-drift-assembly deriva e chiusura, text-on-path scorrimento lungo una linea
quando usarla: ingresso di grandi titoli/slogan; appartiene alla stessa grande categoria di ingressi di titolo di type-entrance-moves e document-typewriter-reveal, in tutto il video ≤2 tipi
durata: singola variante 4–5.5s (tratto di movimento A ~56f / B ~104f / C ~110f; durata totale della demo con hold: A 130f / B 150f / C 160f, ciascuna esporta il proprio `*_DURATION`)
energia: A media / B medio-alta / C media
---

## Intento
Per l'ingresso del titolo esiste già la «famiglia di trasformazione sul posto» (caduta dei caratteri/macchina da scrivere — le lettere cambiano forma restando dove sono). Questa scheda aggiunge la «famiglia della raccolta»: i caratteri
**convergono a formare** il titolo da altrove, e la traiettoria del movimento stessa ha una sua scena. A, stile tasti di pianoforte — ogni lettera sale scivolando da una linea di ritaglio invisibile, razionale e pulito, la più
generica; B, stile titoli di testa — i caratteri derivano in ordine sparso con sfocatura e si bloccano uno a uno approfondendosi, la ritualità di Stranger
Things, adatta all'apparizione di un nome di marchio; C, stile semantico — i caratteri entrano in fila lungo una curva ascendente
e poi si raddrizzano, la curva può seguire esattamente la linea di crescita di un grafico, testo e dati nella stessa inquadratura raccontano insieme.

## Scelta tra le 3 varianti
| Variante | Come si fa | Quando usarla |
|----|------|------|
| A split-text-stagger divisione e salita | ogni lettera dentro un box overflow fa translateY(115%→0) con 10% di overshoot, delay i×2f, la linea di base cresce in sincrono (demo: frase breve del marchio su scena chiara da 136px «FRAME MOTION.») | predefinita generica; pulita e razionale |
| B drift-assembly deriva e chiusura | direzione del seme dei caratteri ±260–360px + blur 8px + rotazione ±24° + profondità 1.22 che derivano dentro sfalsati e tornano al posto, al fotogramma di blocco pulsazione di approfondimento, a parola composta tutta la parola respira 1.04 (demo: nome del marchio su scena chiara da 148px «Shotcraft») | apparizione a livello di nome di marchio/apertura |
| C text-on-path scorrimento lungo una linea | l'intera stringa avanza rigidamente lungo la lunghezza d'arco con il passo reale (l'ultima lettera in testa, rotazione dell'angolo della tangente, leggibile durante il percorso), all'arrivo le lettere una a una si sollevano lungo l'arco fino alla posizione del titolo in alto a sinistra (demo: linea di crescita dei ricavi su scena buia midnight + cartellino del valore) | quando la curva ha un significato (linea di crescita/linea di processo) |

## Parametri
| Parametro | Valore tipico | Come si sente a regolarlo |
|------|--------|----------|
| A overshoot | 10% (14f out-cubic sale fino a −10% e poi 6f di ricaduta; il 6% del piano originale era misurabile ma non percepibile, nel render reale si è rincarato) | a velocità normale si deve vedere quel momento di ricaduta; nel tratto rapido di salita si aggiunge un blur in direzione y in base alla velocità verticale |
| B pulsazione di blocco | colore del testo che si scurisce fino a #000 + contorno 0→3px→0 / 8f | su fondo bianco approfondimento + contorno, senza bagliore (caso di riferimento) |
| B legame della deriva | spostamento (1−p), rotazione, scala in profondità, blur 8(1−p), opacity 0.35→1 condividono un'unica p (Easing.out(cubic), 45f per lettera, sfalsamento 3f) | se vanno su curve separate, le lettere «sono arrivate ma sono ancora sfocate» |
| C raddrizzamento | all'arrivo si fermano 8f e poi da sinistra a destra sfalsamento di 1.1f, sollevamento in 18f: y con una curva rapida con ~4% di overshoot, x con in-out, rotazione che converge 2f più tardi → la traiettoria è un arco; la posizione finale si impagina sulla larghezza misurata del testo | senza raddrizzare resta per sempre «appeso alla linea» e il titolo non si legge; con un grande percorso di sollevamento un overshoot >5% va a sbattere contro il sopra-titolo |
| C curva | evolve (dashoffset in proporzione alla lunghezza d'arco) cresce in sincrono con il carattere in testa; la demo la fa come linea di crescita di un grafico (contorno di 5px blu elettrico + bagliore esterno + area sfumata sotto la linea + punto luminoso ciano in testa e pulsazione all'arrivo in cima + tacche della griglia + marcatori dei trimestri) | se la curva viene prima disegnata del tutto e poi le lettere si muovono, si legge come due animazioni |
| chiusura | tutti assestati, fermi davvero ≥30f | R1 |

## Insidie note
- la demo è tarata su materiale in scala di grigi/segnaposto — i parametri sono un punto di partenza, non la versione
  definitiva; il primo uso reale va ricontrollato con il materiale vero
- la grande categoria dell'ingresso del titolo ora ha cinque varianti (le tre di questa scheda + type-entrance-moves + document-typewriter-reveal),
  la regola ferrea **≤2 nello stesso video** (P4) resta invariata
- le varianti B e C sono ingressi ad alta attenzione, non sovrapporre ulteriori movimenti di camera — mentre le lettere volano la camera deve essere stabile
- nella variante C non far partire i caratteri ciascuno per conto proprio: le lettere dietro devono superare quelle davanti, e nel tratto basso della curva si ammassano inevitabilmente (ci si era inciampati nella versione originale);
  solo con avanzamento rigido sulla lunghezza d'arco e spaziatura tra le lettere presa dal passo reale si legge l'intera frase; con corpo >80px nei punti in cui la curva svolta le lettere si rosicchiano gli angoli a vicenda,
  per i testi grandi usare una curva più dolce o ridurre il numero di lettere

## Implementazione di riferimento
demos/typography/type-assembly-moves/
(LetterformDriftAssembly.tsx / SplitTextStagger.tsx / TextOnPath.tsx)
