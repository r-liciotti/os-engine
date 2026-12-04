---
name: type-rhythm-sync
in breve: due varianti di testo sincronizzato al suono — font-weight-pump pulsazione del peso del carattere (i tratti si ispessiscono al ritmo della grancassa e tornano indietro) e karaoke-fill-sync riempimento di colore da karaoke (le parole si illuminano una a una seguendo la voce narrante)
quando usarla: paragrafi in cui titolo/slogan sono strettamente legati alla traccia audio; A legata al battito (grancassa), B legata alla voce (narrazione parola per parola)
durata: A FontWeightPump 165f / B KaraokeFillSync 150f; A 128 BPM, 14f per battito, finestra di decadimento 9–13f, B ogni parola 18–33f secondo il ritmo del parlato
energia: A alta (sensazione di discoteca) / B media (guida alla lettura al seguito)
tag: rhythm
---

## Intento
Nella libreria di animazioni del testo finora c'era solo «come entra», nessuna parola si occupava di «come le lettere presenti prendono vita seguendo il suono».
Queste due varianti colmano il vuoto: A trasforma il titolo in un organo del ritmo — i tratti si ispessiscono con uno scatto alla grancassa e tornano indietro,
il testo balla in discoteca, adatto come subwoofer visivo nei paragrafi ad alta energia; B trasforma lo slogan in un sottotitolo da lettura al seguito —
a ogni parola letta dalla voce narrante quella parola si riempie e si illumina da sinistra a destra, lo sguardo viene condotto per mano, adatto ai paragrafi di
voce fuori campo/enfasi dello slogan. Il punto in comune è **il testo non si muove, si muovono le proprietà**: nessuno spostamento, nessun ingresso né uscita,
solo peso/colore che respirano sui punti di battito del suono.

## Scelta tra le 2 varianti
| Variante | Come si fa | Quando usarla |
|----|------|------|
| A font-weight-pump pulsazione del peso | nel fotogramma di colpo il carattere sottile si gonfia di colpo fino al nero (peso variabile interpolato in modo continuo), rimbalza indietro con decadimento di 9–13f; sul battito accentato in più si allarga del 6%; dalla seconda battuta crescono righe-eco con contorno sopra e sotto che seguono il battito, e sul battito drop ci si assesta in un poster in grassetto con gradiente | tratti ad alta energia guidati dalla musica; il titolo come subwoofer |
| B karaoke-fill-sync riempimento che segue la lettura | slogan di due righe su fondo chiaro (demo «FRAME MOTION / CRAFT SHOTS»), ogni parola si riempie e si illumina da sinistra a destra con bordo morbido, il progresso segue il ritmo del parlato, la parola in lettura si riempie di colore d'accento, finita la lettura torna al colore principale dell'inchiostro e vi resta; sotto la parola attiva una sottolineatura che segna la lettura | paragrafi di narrazione/voce fuori campo con enfasi; guida dello sguardo per slogan di più parole |

## Parametri
| Parametro | Valore tipico | Come si sente a regolarlo |
|------|--------|----------|
| A inviluppo della pulsazione | `env=(1−t/D)^0.8` (t=fotogrammi dopo il colpo; demo ritorno sfalsato lettera per lettera dal centro 9f → bordo 13f, ≥D torna esattamente a 0); fontWeight `250+650·env` interpolato in modo continuo (SF Pro peso variabile); ogni lettera è inchiodata in uno slot impaginato a **peso 900** — a riposo tra le lettere sottili restano fessure, al colpo i tratti riempiono lo slot e «si chiudono», l'intera riga non si riorganizza; senza font variabile si ripiega su una finestra env>0.15 con salto 300↔900 + `-webkit-text-stroke` con decadimento continuo a compensare la transizione | impaginare gli slot sul peso più grasso è la chiave: impaginati sul peso normale, al picco le lettere si schiacciano a vicenda e si sovrappongono |
| A ritmo | 128 BPM un battito ogni 14f (16/30/…/114) + 9° battito drop (128f); il primo battito di ogni battuta è accentato `scaleX = 1+0.06·env` e si tinge di rosa; il drop sale a 900 e non torna sottile, ~16f di ricaduta e si ferma al peso 780 + gradiente viola→rosa lettera per lettera + una fascia di luce orizzontale | la distanza tra i battiti deve essere > della finestra di decadimento più lunga (14>13), due battiti sovrapposti si leggono come uno spasmo |
| A righe-eco | dalla seconda battuta sopra e sotto una riga ciascuna dello stesso testo con contorno 2px, pulsa 2f in ritardo sul battito, a ogni battito viene spinta via di 26px (il drop la spinge di 60px e poi torna in posizione) | la progressione si ottiene «aggiungendo strati» e non aumentando l'ampiezza; mettendo l'eco già alla prima battuta dopo non restano carte da giocare |
| A riferimento del ritmo | sotto l'immagine un sequencer a passi da 8+1 celle (due battute + cella DROP), la cella del battito colpito si illumina e si ingrandisce del 12%, le celle già passate restano a luce attenuata | in ambienti muti (anteprima/fotogramma fisso) senza questa fila di celle non si legge che «sta seguendo il battito»; si muovono solo le celle e il testo, senza far pompare l'intera immagine a ogni battito |
| B tabella dei tempi a livello di parola | intervalli di fotogrammi [start,end] parola per parola, riempimento linear dentro la parola; tra le parole 4–10f di pausa (respiro) | nell'uso reale i timestamp vengono dalla tabella di marcatura della narrazione; una distribuzione uniforme si legge come una lettura da macchina |
| B tabella dei tempi a livello di parola (demo) | FRAME 20–38, MOTION 42–75 (parola lunga, lettura lenta), CRAFT 85–103, SHOTS 107–130; 0–19f preparazione, 130–149f davvero fermo | alle parole lunghe si dà una finestra di lettura più lunga, per leggersi con il ritmo di parlato di una persona vera |
| B realizzazione del riempimento | ogni parola ha due strati dello stesso testo sovrapposti: strato inferiore grigio chiaro (inchiostro al 13% di trasparenza) + strato superiore svelato secondo il progresso: `mask-image: linear-gradient(90deg, #000 e−4%, transparent e+4%)`, e=p·108−4 (fronte con bordo morbido ±4%; per il taglio netto si può usare `clipPath: inset(0 (1−p)·100% 0 0)`); la parola in lettura si riempie di colore d'accento, finita la lettura in 10f torna al colore principale dell'inchiostro | gli strati indipendenti parola per parola evitano di misurare le proporzioni di larghezza delle parole; un singolo clip a livello di riga intera richiede una tabella di pixel precisa ed è facile che derivi |
| B segno di lettura | sotto la parola attiva una sottolineatura con angoli arrotondati di 8px (la demo usa il colore d'accento), larghezza = p·100%; finita la lettura viene ritirata da sinistra a destra in 6f | 4px grigio chiaro nelle miniature a 1080p è invisibile (inciampo del render reale di questo lotto); la parola già letta non lascia linea |
| B riferimento della narrazione | sotto lo slogan 48 barre verticali di forma d'onda della narrazione: salgono dove c'è la parola e ricadono dove c'è il respiro, la parte già riprodotta si tinge di colore d'accento | in anteprima muta/fotogramma fisso senza questa forma d'onda non si legge che «sta leggendo al seguito» |
| chiusura | dopo che l'ultimo battito di A è decaduto a zero / dopo che l'ultima parola di B è riempita, davvero fermo ≥20f | caso di riferimento del respiro R1 |

## Insidie note
- la demo è tarata su materiale in scala di grigi/segnaposto — i parametri sono un punto di partenza, non la versione
  definitiva; il primo uso reale va ricontrollato con il materiale vero
- entrambe le varianti sono tecniche **fortemente dipendenti dal suono**: i fotogrammi di colpo di A devono coincidere con la grancassa nello stesso fotogramma, gli intervalli di riempimento di B devono
  seguire i confini delle parole della narrazione (il fissaggio dei fotogrammi segue sound-design §4.5 partenza relativa) — in un video muto A si legge come
  un attacco convulsivo e B come un cambio di colore inspiegabile, non usarle in paragrafi senza traccia audio
- la variante A dipende dal font variabile di sistema (macOS SF Pro) per l'interpolazione continua di wght; cambiando font o su una macchina di render senza font variabile
  si ripiega su un salto a pochi gradini, prima verificare il caricamento del font e il supporto del renderer, altrimenti si ricorre al ripiego stroke+salto
- la variante A al massimo 1 tratto in tutto il video (P4) — il titolo che balla in discoteca ruba molto la scena, due tratti nello stesso video si sabotano a vicenda
- nella variante B parole ≤6 per schermata: con più parole il progresso del riempimento non si fa in tempo a leggere, dividere in righe o in inquadrature

## Implementazione di riferimento
demos/typography/type-rhythm-sync/
(FontWeightPump.tsx / KaraokeFillSync.tsx)
