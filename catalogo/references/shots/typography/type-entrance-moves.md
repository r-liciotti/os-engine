---
name: type-entrance-moves
in breve: una variante di ingresso del testo del titolo — letter-drop-physics caduta dei caratteri (cadono per gravità, rimbalzano, si fermano storti, e all'ultimo battito si mettono tutti insieme sull'attenti tornando in posizione)
quando usarla: ingresso di grandi titoli/schede di capitolo; della stessa categoria di type-assembly-moves (famiglia della raccolta) e document-typewriter-reveal (macchina da scrivere), da scegliere in modo mutuamente esclusivo
durata: singola variante 5s (compresi hold e chiusura ferma; tratto di movimento ~116f, demo 150f)
energia: medio-alta (divertimento fisico)
---

## Intento
Nella libreria degli ingressi del titolo ci sono già la macchina da scrivere (sensazione di documento composto) e la famiglia della raccolta (lettere che convergono da altrove); questa scheda aggiunge la
comicità fisica — i caratteri cadono dal cielo, picchiano a terra e rimbalzano, si fermano storti, e all'ultimo battito
si raddrizzano tutti insieme tornando in posizione, adatta a un'apertura rompighiaccio dal tono leggero (la demo fa cadere e fermare il nome del marchio «Shotcraft»,
e il sottotitolo «Every shot lands on the beat.» emerge insieme al battito di rimessa in posizione). Ingressi di titolo nello stesso video ≤2 tipi (P4).

## Come si realizza
| Variante | Come si fa | Quando usarla |
|----|------|------|
| A letter-drop-physics caduta dei caratteri | i caratteri cadono sfalsati dall'alto, gravità che accelera + due rimbalzi smorzati + si fermano storti all'atterraggio, all'ultimo battito tutti si raddrizzano in ordine | aperture dal tono leggero; rompighiaccio del titolo con la «sensazione di essere vivo» |

## Parametri
| Parametro | Valore tipico | Come si sente a regolarlo |
|------|--------|----------|
| caduta | il carattere i parte al fotogramma 4+36·(1−(1−i/(n−1))^1.5) (primo e ultimo fissi a 4f / 40f, intervalli sempre più fitti; demo 9 caratteri 6.5→1.6f); y = −DROP + DROP·(t/24)² (gravità) → rimbalzo parabolico 4u(1−u) 30% → secondo rimbalzo 9% | il rapporto di smorzamento del rimbalzo 30%/9% è il punto giusto per «elastico ma non chiassoso»; tre o più rimbalzi si leggono come gelatina |
| inclinazione | nell'istante dell'atterraggio rotate a ±6° dall'hash del seme e mantenuta | l'angolo storto è metà della «sensazione fisica»; tutti che atterrano dritti si legge come un normale ingresso a spostamento |
| battito di rimessa | dopo l'assestamento di tutti (ad esempio fotogramma 110) 6f ease-out rotate→0 + scale 1.06→1 collettivi | la rimessa collettiva è il punto fermo — una rimessa sfalsata disperde la ritualità dello «sull'attenti» |
| chiusura | finito il movimento, davvero fermo ≥20f | R1: nel periodo fermo tutte le proprietà sono bloccate (anche dopo che l'angolo storto è tornato a zero) |

## Insidie note
- la demo è tarata su materiale in scala di grigi/segnaposto — i parametri sono un punto di partenza, non la versione
  definitiva; il primo uso reale va ricontrollato con il materiale vero
- il tonfo dell'atterraggio è una posizione candidata fortemente dipendente dal suono (sound-design §4.5): fissare i fotogrammi lettera per lettera raddoppia la sensazione di peso,
  la versione muta regge ma perde metà della forza
- tra i caratteri non c'è collisione reale (nella demo ogni carattere ha una traiettoria indipendente) — basta distanziarli con la spaziatura;
  per «si urtano e si inclinano a vicenda» servono traiettorie pre-calcolate, costo alto e resa scarsa
- scegliere parole che evitino lettere con tratti discendenti (g/j/p/q/y) oppure calibrare il suolo lettera per lettera — la demo appoggia a terra sulla linea di base,
  i tratti discendenti «si infilano» nel suolo
- l'ingresso del titolo di per sé attira molta attenzione — non farlo competere nello stesso fotogramma con altri ingressi ad alta energia

## Implementazione di riferimento
demos/typography/type-entrance-moves/
(LetterDropPhysics.tsx)
