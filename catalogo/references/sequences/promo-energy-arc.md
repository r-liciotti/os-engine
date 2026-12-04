---
name: promo-energy-arc
in breve: scheletro di energia dell'intero video — apertura bassa con il brand → un solo protagonista → tratto di salita delle funzioni con schede di testo che fanno respirare → chiusura al picco da conferenza di lancio
quando usarla: struttura di default dell'intero video per video promozionali di prodotto web multifunzione di 30–60s (nella fase di storyboard si compila prima lo scheletro, poi si scelgono le schede)
segmenti: 4 segmenti + 2–4 schede di testo di respiro
---

## Intento

Fondere in un'unica curva dell'intero video, da compilare direttamente, le regole di ritmo sparse in R1–R3/Q5/Q8/P4. Il video finito del modello (1085f) e due riproduzioni indipendenti (900f ciascuna) hanno convergito, nelle tre tabelle, sullo stesso scheletro — è un'impostazione di default, non un decreto: ogni progetto può discostarsene consapevolmente, scrivendo lo scostamento nella spec del progetto.

## Tabella dei segmenti

| Segmento | Quota di durata | Energia | Compito | Schede di ricetta candidate |
|------|----------|------|------|------------|
| ① Apertura del brand | 8–12% (video da 30s); apertura + presentazione del protagonista insieme possono arrivare al 20% (video modello) | bassa | Wordmark impresso + hold ≥1s (R1), passaggio del testimone alla pagina di prodotto | brand-ink-open |
| ② Il protagonista unico | 12–15% | media (resa più alta, ritmo più lento) | Un protagonista, un arco di azione completo ≥3s (Q5/R3), che stabilisce l'unità atomica del prodotto | spotlight-hero-card (+ tecnica di rasterizzazione ad alta definizione di aesthetic-rules.md Q2) |
| ③ Tratto di salita delle funzioni | 55–65% | medio-alta ⇄ bassa alternate | Ogni inquadratura lega una funzione distinta, e una tecnica è protagonista una sola volta (P4); tra un'inquadratura e l'altra si inseriscono schede di testo di respiro secondo necessità | deck-deal-flyin / type-and-filter / list-stack-press / row-embed / document-typewriter-reveal |
| ④ Chiusura da conferenza di lancio | 13–16% | picco (il più alto dell'intero video) | Ogni funzione già mostrata manda un elemento rappresentativo a fare la foto di gruppo attorno al wordmark (Q8), sign-off hold ≥1s (R1) | outro-group-photo-launch |

Regola delle schede di testo di respiro (paper-title-card): se ne inserisce una ogni 1–2 inquadrature di funzione, ciascuna di 50–55f (≈1.8s), 2–4 in tutto il video; prima che compaia una funzione importante si usa come scheda introduttiva (C2). Nelle 10 inquadrature del video modello le schede di testo occupano 4 posti, e le due riproduzioni ne hanno 2 ciascuna — la densità si decide in base al numero di inquadrature di funzione.

## Procedura di compilazione (al posto della deduzione ad hoc)

1. Si elenca l'insieme delle funzioni del prodotto (P4) e si conta il numero N di inquadrature di funzione.
2. Si distribuisce il totale dei fotogrammi secondo la tabella dei segmenti: si sottrae prima il budget di ①②④ e delle schede di testo, e il resto va a ③ in parti uguali. Dentro il budget di ogni inquadratura **si riservano prima i fotogrammi di hold/rest** (assestamento di R1 ≥30f, chiusura dei movimenti in blocco 15f, R3) e poi si dispongono i movimenti — non si dispongono i movimenti per poi cercare gli spazi vuoti.
3. L'energia del segmento ③ si alterna: inquadrature ad alta energia (distribuzione di carte / impilamento) e inquadrature a ritmo stabile (interazione / lettura dei campi) si dispongono a intervalli, e l'inquadratura con la maggiore densità di informazione (di tipo documento / report) va prima della chiusura al picco — il video modello e le due riproduzioni hanno tutti messo l'inquadratura di tipo documento / report al penultimo o terzultimo posto.
4. Si scorrono slot per slot i frontmatter di shots/ per scegliere le schede, e di quelle scelte si legge il testo per intero.
5. Una volta fissate le inquadrature, si sceglie per ogni giunzione la variante di transizione (le tre varianti da scegliere della scheda tecnica shot-transitions) e la si scrive nella colonna «movimento chiave» della tabella dello storyboard — i fotogrammi di transizione si sottraggono al budget delle inquadrature adiacenti.

## Insidie note

- Applicare lo scheletro in blocco come un decreto di stile: le quote dei segmenti sono un riscontro su un singolo esempio, il video modello (nota: caso di riferimento singolo); un video breve da 15s o un prodotto con una sola funzione può fondere i segmenti senza timore, ma i due estremi, ①hold e ④picco, non si possono omettere.
- Nel segmento ③ accumulare solo inquadrature ad alta energia: un'alta energia continua si legge come rumore, e l'alternanza e le schede di testo sono il ritmo stesso.
- Scrivere la scheda di testo di respiro come una seconda tagline: se una scheda di testo ripete il testo dell'outro, si cancella (caso di riferimento di P4: deduplicazione della tagline dell'outro).

## Implementazione di riferimento

template/src/aifl/Main.tsx, tabella dei segmenti di AIFL_SHOTS (sum=1085f).
