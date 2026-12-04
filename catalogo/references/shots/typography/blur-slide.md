---
name: blur-slide
in breve: titolo che entra parola per parola, con y 0.38em→0 + blur 18→0 + opacity 0→1 sui tre canali sulla stessa curva ease-out, che convergono insieme, con circa 4f tra una parola e l'altra; il sottotitolo parte sfalsato, prima che il titolo abbia finito
quando usarla: quasi tutti i casi in cui titolo e sottotitolo compaiono in coppia; testi della prima schermata di una pagina prodotto, piccoli titoli di capitolo; reveal di testo predefinito, «professionale ma che non ruba la scena»
durata: circa 4.0s (120f@30fps)
energia: bassa (convergenza unica, senza picchi né cicli)
---

## Intento
Questa è la **soluzione predefinita** per il reveal di testo: niente spettacolo,
niente effetto meccanico, le parole vengono semplicemente posate al loro posto,
una alla volta e con dolcezza. L'aspetto professionale dipende da una cosa sola:
y, blur e opacity condividono lo stesso progresso `p` e la stessa curva, quindi
la parola «emerge dalla sfocatura» e non «scivola dentro e intanto sfuma un po'».
Quando nel video c'è già un altro effetto pesante (caratteri casuali/rullo), il titolo
deve usare questa scheda e cedere la scena al protagonista.

## Cuore del movimento
- Progresso della singola parola `p = ramp(frame, start, dur, EASE.out)` (livello quint-out), con tutti e tre i canali legati allo stesso p:
  `opacity = p`, `translateY = (1-p)·dy`, `blur = (1-p)·B`px (nella demo anche la chiusura della spaziatura tra le lettere della parola protagonista è agganciata allo stesso p)
- Titolo principale (serif 170px su due righe): la prima riga, 3 parole, parte a 10f, 4f tra una parola e l'altra, 22f per parola; la seconda riga prima fa una pausa di 6f per respirare,
  «feel» 26f, la parola protagonista «cinematic.» parte a 30f con una finestra d'ingresso di 30f (si assesta per ultima); `dy = 64`px, `B = 18`px
- Sottotitolo (sans-serif 46px, 9 parole): parte a 34f, 2.4f tra una parola e l'altra, 20f per parola, `dy = 26`px, `B = 9`px
  — intervallo più fitto, spostamento più piccolo: **la differenza di livello gerarchico dipende dall'ampiezza, non dalla durata**
- Sfalsato, non in coda: il sottotitolo parte a 34f mentre il titolo finisce solo a 60f, quindi le due parti si sovrappongono per 26f —
  messe in coda si leggerebbero come due battute, sovrapposte sono una frase sola
- Si divide per parole, non per lettere: dopo `text.split(' ')` ogni parola è uno span, e `line` usa `gap:0.32em`
  per la distanza tra le parole (non gli spazi) — l'ingresso lettera per lettera è troppo frammentato, solo a livello di parola si ha la sensazione di «parlato»
- Impaginazione della demo: paper look (carta bianco caldo + inchiostro + vermiglione), testata di rivista (marchio video-shotcraft)/filetti a piè di pagina a chiudere la pagina in una cornice, sopra-titolo vermiglione tutto maiuscolo →
  titolo serif 170px (parola protagonista in corsivo vermiglione) → sottotitolo sans-serif 46px, allineato a sinistra su una griglia di 168px; sullo sfondo un numero di uscita
  da 760px al 5% di inchiostro che deriva lentamente in senso inverso per creare parallasse; il livello del testo fa per tutta la durata uno zoom-in lentissimo 1→1.03 (smooth), il filetto a piè di pagina si disegna da 72f per chiudere la fase di hold

## Parametri
| Parametro | Valore tipico | Come si sente a regolarlo |
|------|--------|----------|
| stagger tra parole | titolo 4f / sottotitolo 2.4f | 3–4f è il punto giusto per l'effetto «parola per parola»; <2f la riga entra tutta insieme senza stagger, >8f gli spettatori iniziano a contare le parole una per una |
| finestra d'ingresso della parola | titolo 22f (parola protagonista 30f) / sottotitolo 20f, `EASE.out` | <10f si legge come un rimbalzo secco; >30f ogni parola galleggia lentamente e la frase si trascina |
| spostamento y | titolo 64px (≈0.38em) / sottotitolo 26px | l'ampiezza diversa tra titolo e sottotitolo è l'origine della gerarchia; <0.15em lo spostamento non si percepisce, >0.6em la parola sembra arrivare da fuori quadro e diventa uno scivolamento |
| canale blur | titolo `(1-p)·18`px / sottotitolo `(1-p)·9`px | questo canale è il «professionale»: eliminandolo si degrada in un normale fade-in con salita; oltre ~12% del corpo del testo i fotogrammi intermedi diventano macchie di colore |
| sfalsamento titolo/sottotitolo | titolo 10f–60f / sottotitolo 34f–80f | una sovrapposizione di ~26f è «una frase»; se il sottotitolo parte dopo la fine del titolo si legge come due battute |
| corpo e peso | serif 170px peso 400 contro sans-serif 46px peso 400 | serve una differenza di almeno 2 volte perché ci sia rapporto titolo/sottotitolo; a pari peso si distingue con la famiglia di font, un sottotitolo con peso 600+ litiga con il titolo |
| hold finale | il sottotitolo finisce a 80f, in coda circa 40f (restano solo lo zoom-in lentissimo e la chiusura del piè di pagina) | con una pausa <8f lo spettatore non ha ancora finito di leggere e si cambia inquadratura |

## Insidie note
- la demo è tarata su testo segnaposto — i parametri sono un punto di partenza, non la versione
  definitiva; il primo uso reale va ricontrollato con il materiale vero
- **Il testo segnaposto è di 5 parole (due righe) per il titolo e 9 per il sottotitolo: cambiando testo di progetto il numero di parole deve restare vicino**: la durata totale dello stagger
  = `gap × numero di parole`, raddoppiando le parole anche l'inizio dell'ultima si sposta del doppio, e l'ingresso dell'ultima parola viene spinto nell'hold finale
  — oltre 8 parole va ridotto di pari passo il gap a 2–2.5f
- i tre canali devono condividere lo stesso `p`: scrivere tre curve separate (anche se identiche)
  produce lo sfasamento «lo spostamento è arrivato ma è ancora sfocato», e la morbidezza svanisce subito
- la divisione per parole su un testo cinese va fatta a mano: `split(' ')` sul cinese restituisce un blocco unico,
  bisogna dividerlo da sé in 3–5 span per senso, senza degradare a lettera per lettera
- ogni riga è una riga `flex` posizionata in modo assoluto (griglia di 168px allineata a sinistra), la distanza tra parole viene da `gap` e non dagli spazi;
  cambiando testo la prima riga non deve superare ~1450px di larghezza (serif 170px circa 17 caratteri), altrimenti urta lo sfondo con il numero di uscita sulla destra
- questa è una **scheda predefinita a bassa energia**: ha una funzione diversa dai caratteri casuali/rullo di questa categoria, e nello stesso video possono
  e devono convivere (il protagonista usa l'effetto pesante, tutti gli altri titoli usano questa scheda)

## Implementazione di riferimento
demos/typography/blur-slide/
(BlurSlide.tsx)
