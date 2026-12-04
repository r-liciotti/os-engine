---
name: typewriter-moves
in breve: macchina da scrivere error-retype — il dramma in tre atti del «ripensamento» con cancellazione e riscrittura: si scrive una parola banale → esitazione → backspace che la cancella → si scrive più in fretta la parola di forza
quando usarla: schede di slogan/punti di forza, testi in forma negativa; ingresso di testo che porta con sé la temporalità
durata: ~5.3s (160f)
energia: medio-bassa
tag: opening
---

## Intento
Scrivere a macchina è l'unico ingresso di testo che porta con sé la temporalità — i caratteri che arrivano uno a uno sono già un ritmo in sé,
senza bisogno di altri movimenti. La variante A tratta la scrittura come un **monologo**: si scrive lettera per lettera una parola banale
(nella demo "just a slideshow" sotto il sopra-titolo Introducing video-shotcraft) → pausa di esitazione
→ backspace che la cancella → si scrive più in fretta la parola di forza ("your cinematic crew"), un dramma in tre atti di esitazione-negazione-dichiarazione,
con tutta la scena nella differenza tra tre velocità.

## Varianti
| Variante | Come si fa | Quando usarla |
|----|------|------|
| A error-retype | si scrive a 2f/carattere → pausa di 16f con il cursore che lampeggia due volte → si cancella a 1.5f/carattere → si riscrive a 1.5f/carattere senza esitazione; il cursore è sempre acceso durante scrittura e cancellazione, lampeggia solo nella pausa | la scena del «ripensamento» nelle schede di slogan; testi in forma negativa |

## Parametri
| Parametro | Valore tipico | Come si sente a regolarlo |
|------|--------|----------|
| ritmo dei caratteri | substring(0, floor((f-partenza)/passo)), deterministico per fotogramma, senza interpolazione | qualsiasi scrittura con easing si legge come un'animazione di caricamento |
| tre velocità | scrittura 2f/carattere, cancellazione 1.5f, riscrittura 1.5f e zero esitazione | la differenza tra le tre velocità deve essere percepibile — un ripensamento a velocità costante si legge come un bug e non come una scena, è il punto vitale |
| tre stati del cursore | acceso fisso durante scrittura e cancellazione = decisione; durante la pausa semiperiodo di 4f che lampeggia due volte = esitazione; a testo finito dopo due lampeggi viene tolto con una condizione | il cursore è la faccia dell'attore, se lampeggia sempre a velocità costante non c'è «esitazione» |
| impaginazione | span a larghezza fissa per ogni carattere (slot monospaziato da 60px), bordo sinistro ancorato | un font a larghezza variabile/la misura dell'intera stringa riorganizza e fa tremare l'immagine fotogramma per fotogramma |
| chiusura | fermo ≥50f | un residuo di cursore con opacity 0.05 rovina la vera immobilità |

## Insidie note
- la demo è tarata su materiale in scala di grigi/segnaposto — i parametri sono un punto di partenza, non la versione
  definitiva; il primo uso reale va ricontrollato con il materiale vero
- fortemente dipendente dal suono: i colpi dei tasti allineati lettera per lettera, il suono del backspace con tono più basso (sound-design
  §4.5) — una macchina da scrivere muta è solo un generatore di sottotitoli
- al massimo 1 volta in tutto il video — il ripensamento è una svolta drammatica irripetibile, ripensarci due volte è una balbuzie
- font a larghezza fissa o span per carattere: bisogna sceglierne almeno uno, altrimenti all'arrivo dei caratteri
  l'intera riga si riorganizza e la scrittura diventa uno spasmo

## Implementazione di riferimento
demos/typography/typewriter-moves/
(TypewriterErrorRetype.tsx)
