---
name: gradient-word-sweep
in breve: in uno slogan su fondo nero la parola chiave viene «caricata» da una luce colorata sfumata che la attraversa rapidamente da sinistra a destra — il fronte d'onda ha il bagliore più forte che decade verso dietro, a riempimento completo tra i caratteri si agganciano sottili fulmini viola-rossastri e l'intera parola respira con un bagliore stabile
quando usarla: dare «carica» a un singolo verbo/parola di vendita dello slogan (Supercharged/faster/AI…); scene di testo nei momenti di picco energetico; fotogramma dello slogan in video di marchio su nero
durata: carica con scansione ~15–20f (deve essere veloce) + respiro stabile con fulmini 1–2s; intero tratto 2.5–3.5s
energia: alta (una parola è il punto di esplosione, prima e dopo tutto deve cedere il passo)
tag: effects
---

## Intento
In tutta la frase di testo bianco, solo la parola chiave viene «messa sotto tensione»: una luce colorata sfumata attraversa rapidamente i caratteri da sinistra a destra,
come un'energia che viene iniettata — l'istante in cui passa è il più luminoso (scia del fronte d'onda), poi decade fino allo stato stabile;
una volta riempita, tra i caratteri saltano sottili fulmini agganciati, e la parola mantiene un bagliore che respira. Tre punti vitali:
**veloce** (scansione di 15–20f, più lenta si legge come una barra di avanzamento), **fronte d'onda più luminoso** (il carattere appena acceso
ha l'effetto più forte, senza questo gradiente è solo un ritaglio di gradiente statico), **bagliore contenuto** (bagliore multistrato alla AE ma senza impastarsi
in un blocco, fulmini sottili e radi sono l'ornamento giusto).

## Cuore del movimento
- Riempimento con gradiente: la parola chiave è fatta a doppio livello di testo (bianco/gradiente colorato), il livello colorato viene svelato da una
  mask che avanza da sinistra a destra; il bordo della mask obliqua è leggermente sfocato (~8% della larghezza della parola)
- Aumento di luminosità della scia del fronte d'onda: una fascia di luminosità aumentata di ~34% della larghezza della parola segue il bordo anteriore della mask, al fronte d'onda
  il bagliore è il più forte e decade verso dietro; dopo la fine del riempimento svanisce in ~10f fino allo stato stabile
- Bagliore: 4 strati di glow (ampio morbido ambientale + alone medio + vicino al nucleo + nucleo luminoso), nello stato stabile opacity
  nella fascia 0.55–0.72 (misurato: la fascia 0.75–0.95 è stata giudicata «bagliore un po' troppo forte»)
- Fulmini: dopo il riempimento, sottili fulmini agganciati tra i caratteri, contorno a tre strati nei toni viola-rossastri (alone esterno 6 / medio 2.4 /
  nucleo luminoso 1.4), seme mulberry32 per far lampeggiare in posizioni casuali, radi e sporadici (non un arco continuo)
- Vietato: durante il riempimento niente punti luce/scintille che seguono il movimento (caso di riferimento misurato: un punto bianco che segue si legge come decorazione a basso costo, eliminato)
- Gli strati di bagliore con blur non possono usare direttamente il box del testo come mask/clip: lo sfocato che trabocca dal box verrebbe tagliato in un rettangolo, la «luce a riquadro» —
  la demo mette questi strati in un box espanso di 90px su tutti i lati, e i color stop della mask si riconvertono in coordinate del testo con `calc(PAD + (100% − 2·PAD)·x)`
- Durata della demo `GRADIENT_WORD_SWEEP_DURATION = 105` (3.5s): ingresso con le due righe in blur-slide sfalsato,
  carica con scansione 12→30f, dal 33f 7 fulmini programmati (l'ultimo si spegne a ~92f), lo zoom-in lentissimo dell'insieme 1→1.025

## Parametri
| Parametro | Valore tipico | Come si sente a regolarlo |
|------|--------|----------|
| durata della scansione | 15–20f | nel video originale «la velocità è molto alta»; >28f si legge come una barra di avanzamento |
| fascia di luminosità del fronte d'onda | ~34% della larghezza della parola, fronte più luminoso e decadimento verso dietro | senza gradiente = gradiente statico; fascia troppo larga = l'intera parola si illumina insieme e manca la sensazione di «iniezione» |
| bagliore stabile | 4 strati opacity 0.55/0.55/0.62/0.72 | la fascia 0.75+ è stata giudicata troppo forte; con meno di 3 strati di bagliore si legge come tinta unita |
| spessore dei fulmini | esterno 6/medio 2.4/nucleo 1.4 @1080p | raddoppiandolo viene giudicato «grosso»; colore sul viola-rossastro (serie magenta 216,60,190) |
| frequenza dei fulmini | rada e sporadica (nella stessa schermata ≤2 fulmini, intermittenza >8f; demo 7 programmati, 1 sullo schermo alla volta, intervallo ≥4–11f) | una frequenza alta si legge come un guasto con archi elettrici |

## Insidie note
- la demo è tarata su materiale in scala di grigi/segnaposto — i parametri sono un punto di partenza, non la versione
  definitiva; il primo uso reale va ricontrollato con il materiale vero
- tre casi di riferimento (pareri dell'utente depositati alla lettera): ① durante il riempimento vietati i punti luce che seguono; ② i fulmini
  devono essere viola-rossastri e sottili; ③ meglio un bagliore debole che forte, il gradiente del fronte d'onda compensa l'impatto
- divisione dei compiti con type-rhythm-sync: quella scheda riguarda il ritmo dei battiti;
  questa scheda ha la semantica energetica della «carica» di una singola parola, e la parola deve essere la parola di vendita della frase
- il testo del corpo fuori dalla parola chiave resta bianco puro e fermo — se si muove tutta la frase non c'è più la scena «solo questa parola è sotto tensione»

## Implementazione di riferimento
demos/typography/gradient-word-sweep/
(GradientWordSweep.tsx)
Video originale: clickup-30.mp4
