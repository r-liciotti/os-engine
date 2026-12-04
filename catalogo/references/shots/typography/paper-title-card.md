---
name: paper-title-card
in breve: una frase pressata sulla carta parola per parola, una parola in corsivo di colore d'accento, chiusa da un breve trattino
quando usarla: transizioni di capitolo/schede della proposta di valore; scheda guida prima dell'ingresso di una funzione importante; punto di respiro dell'intero video
durata: 1.7–1.8s (50–55f)
energia: bassa (punto di respiro, separa due inquadrature ad alta energia)
tag: transition, rhythm
---

## Intento
Tra due scene di prodotto, concedere allo spettatore una frase di respiro: dire chiaramente «cosa guarderemo dopo e quanto vale». La resa a pressione letterpress fa appartenere la scheda allo stesso mondo carta e inchiostro delle scene di prodotto.

## Cuore del movimento
- Testo di una sola frase che entra parola per parola: scale da grande che si schiaccia a 1 + blur→0 + opacity (ricetta della pressione letterpress); il testo della demo è lo slogan di video-shotcraft
  "Direct the film. / Let the agent shoot it." (parola d'enfasi *shoot*), l'elenco di parole può segnare `br` per forzare l'a capo, le due righe di lunghezza vicina, senza parole orfane
- Ogni frase ha esattamente una parola di rilievo: italic + colore d'accento (nel video modello ambra)
- Breve sottolineatura di colore d'accento con scaleX 0→1 a chiudere
- In coda l'intera scheda svanisce passando il testimone; si può aggiungere una riga secondaria in piccolo mono + DigitRoll con numeri

## Parametri
| Parametro | Valore tipico | Come si sente a regolarlo |
|------|--------|----------|
| ingresso parola per parola | la parola i ha delay = 4 + i·4, 9f, bezier(0.2,0.75,0.3,1); scale 1.28→1 + blur 7px→0 + opacity | l'inizio scale 1.28 è il punto giusto per la lettura di «pressione» — a confronto la versione su scena buia di TitleCard usa 40px di salita + blur 10, la stessa ricetta in due versioni chiara e scura |
| parola di rilievo | italic + colore d'accento oklch(52% 0.115 65), una frase ha esattamente un accent | due accent equivalgono a nessun accent; la parola di rilievo si sceglie tra nomi di funzioni/parole di beneficio (C2) |
| sottolineatura | 16→34f scaleX 0→1, 220×6px colore d'accento | la sottolineatura è un segnale di chiusura, la sua comparsa annuncia che la scheda sta per finire |
| durata | tutte e 4 le schede del video 50–55f (≈1.8s) | durata delle schede formalizzata — è il tempo in cui lo spettatore legge una frase, più lungo trascina il ritmo, più breve non si fa in tempo a leggere |
| impaginazione | corpo 116/serif; fondo carta oklch(97.5% 0.008 82) + luce calda centrale radial; in coda 8f di dissolvenza | fondo carta + luce calda dello stesso gruppo cromatico delle scene di prodotto, perché la scheda non sembri una pubblicità inserita |
| riga secondaria | piccolo mono + DigitRoll (demo "12 shots rendered today"); per i parametri di digit-roll vedi la riga contatore della scheda list-stack-press | la riga secondaria con un numero concreto è la più persuasiva; la rotazione dei numeri deve assestarsi prima della dissolvenza di questa scheda (lezione appresa) — il ritmo si calcola a ritroso dal fotogramma di dissolvenza di questa scheda |

## Suono
All'ingresso delle schede si fissa sempre swoosh-quick (le quattro schede del video modello sono fissate a f220/565/725/885 con lo stesso suono) — stesso suono per elementi dello stesso tipo è la disciplina del vocabolario (S2); la scheda in sé non ha accento di atterraggio, l'energia è lasciata alle inquadrature prima e dopo.

## Insidie note
- il testo deve essere concreto: con il nome di una funzione del prodotto + un beneficio concreto, le parole astratte e metaforiche sono state corrette dall'utente alla lettera (C2 — "one board"→"one place to go", aggiunto "Paper Radar"); il testo va riscritto sull'ultima inquadratura dopo il blocco dell'immagine (C1)
- prima dell'ingresso di una funzione importante ci vuole una scheda guida (caso di riferimento C2: prima dell'inquadratura del documento va aggiunta una frase guida, ad esempio "Every project, linked to your weekly report") — la scheda non è decorazione, è un cartello di capitolo

## Implementazione di riferimento
demos/typography/paper-title-card/PaperTitleCard.tsx (originale template/src/aifl/PaperTitleCard.tsx, parametrizzata: words/sub/subDigits permettono di cambiare il testo)
