---
name: terminal-3d
in breve: tre finestre di terminale sparse nello spazio 3D, la camera vola da una finestra all'altra con un allontanamento sinusoidale lungo il tragitto; a ogni finestra un comando viene battuto a macchina e i risultati scorrono fuori riga per riga — un flusso narrativo spaziale dell'esecuzione dei comandi
quando usarla: demo CLI/workflow per prodotti per sviluppatori: i «tre comandi» ripresi come un viaggio spaziale in tre tappe
durata: circa 8.2s (246f@30fps; tre tappe con sosta di circa 2–3s ciascuna + due voli da 30f)
energia: media (il volo dà dinamismo, la digitazione dà ritmo, nell'insieme è una narrazione tecnica pacata; si chiude con un punto luminoso ● READY)
---

## Intento
L'output del terminale è per natura uno «scorrimento piatto», l'opposto del linguaggio cinematografico; questa scheda lo spazializza: ogni comando occupa una finestra fisica nello spazio e la camera le visita una dopo l'altra come attraversando una sala macchine. L'allontanamento durante il volo fa intravedere allo spettatore che «ci sono altre finestre» — la sensazione dell'intero workflow.

## Cuore del movimento
- Ciascuna delle tre finestre ha la propria posa (x/y/z/ry, px delle coordinate del mondo), la camera percorre la **trasformazione inversa**: `translateZ(-pull) rotateX(tilt) rotateY(view−ry) translate3d(-x,-y,-z)` — scrivendo la tabella delle pose delle finestre si ottiene il percorso della camera; a ogni tappa si lascia un angolo di visione laterale di 8–10° (tabella VIEW), così a regime la finestra non è perfettamente frontale, si legge bene e ha volume
- Le finestre sono impaginate alle dimensioni reali dello schermo (1180×620, comando 52px / output 38px a spaziatura fissa), a regime della camera sono rasterizzate 1:1 — niente ingrandimento da un livello esterno, il testo non sfoca (Q2)
- Due voli da 30f ciascuno (swift in-out asimmetrico), lungo il tragitto un'onda di allontanamento `sin(π·u^0.85)×1250px` — al picco l'immagine si riduce a ~0.6, le tre finestre sono nella stessa inquadratura, «si intravede l'insieme»; in base alla velocità della camera sullo schermo si aggiunge un blur direzionale orizzontale (attivo solo nei tratti di volo)
- Profondità di campo: ogni finestra calcola il focus in base alla distanza dalla tappa corrente → `blur 0–3px + brightness 0.62–1 + opacity 0.72–1`; durante l'allontanamento la profondità di campo si approfondisce nel complesso (la quantità di sfocatura si restringe con pull), così nel campo largo si riconosce che tutte e tre le finestre sono terminali
- Ancore spaziali: il pavimento è una griglia prospettica SVG tracciata linea per linea con una formula di proiezione del tutto isomorfa a quella del world (larghezza di linea costante, non sfarfalla); dietro la finestra a fuoco una luce di fondo e sotto di essa una pozza di riflesso nel colore di accento (entrambe proiettate sullo schermo dal centro della finestra); dietro ogni finestra si erge un numero di passo con contorno da 560px, che durante il volo produce parallasse con la finestra
- I tre elementi della digitazione: il comando carattere per carattere (ogni carattere 0.75–1.65f con jitter deterministico, per gli spazi una sosta in più di 0.6f), il cursore a blocco attaccato alla fine del testo (sempre acceso mentre si digita / lampeggia con mezzo periodo di 8f dopo la fine), terminato di digitare una pausa di 2f prima dell'invio; l'output è una stampa rapida in stile terminale (ogni riga con dissolvenza snappy di 6f + rientro di 10px a sinistra, passo tra le righe 4f), il campo di stato prima gira come un piccolo spinner braille per ~6f e poi si assesta su ✓
- Gli inizi di digitazione TYPE_AT `[8, 94, 184]` sono tutti dopo l'arrivo alla tappa — non si digita durante il volo, l'attenzione non si divide; l'unico bagliore dell'intero video è per il nome del video finito ● READY nella terza finestra (Q4)

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| Onda di allontanamento | sin(π·u^0.85)×1250px | se tolta, il volo è una «traslazione» senza «decollo e atterraggio»; con <800 durante il volo si vedono solo due finestre, la sensazione dell'insieme sparisce |
| Volo/sosta | volo 30f, in tappa ~60–90f | la sosta deve contenere digitazione ~20f + output ~20f + secondi di lettura ≥14f |
| Angolo di visione laterale | 8–10° (tabella VIEW) | 0° degenera in uno screenshot piatto; >18° i caratteri a spaziatura fissa vengono schiacciati dalla prospettiva e non si leggono (Q6) |
| Profondità di campo | blur ≤3px, durante l'allontanamento ×(1−0.45) | con troppa sfocatura il volo è tutto una macchia e le relazioni spaziali non si leggono |
| Ritmo di digitazione | 0.75–1.65f/carattere + spazio +0.6f | una digitazione a velocità uniforme si legge come una riproduzione meccanica; >2.5f/carattere lo spettatore perde la pazienza |
| Stampa dell'output | 6f snappy, passo tra le righe 4f | il terminale «sputa» fuori il testo, un ingresso lento (>12f) si legge come una slide PowerPoint |
| Posa delle finestre | distanza in x ~1500px, z −220~+260, ry ±14–28° | la differenza di angolo e lo sfalsamento avanti/indietro sono la fonte della «sensazione di dispersione nello spazio»; se tutte guardano dritto in avanti degenera in una giostra piatta |

## Insidie note
- La camera è implementata con la trasformazione inversa, **il transform della finestra, il transform del world e il project() del pavimento/luce di fondo devono essere isomorfi in tutti e tre i punti** — per cambiare le pose si modificano solo i dati POSES / VIEW, per cambiare la catena della camera si modificano tutti e tre i punti insieme, altrimenti la griglia del pavimento e le finestre «scivolano»
- Il testo di comando/output è indicativo, il flusso di produzione video di video-shotcraft (shotcraft init / render / export: montare lo storyboard → renderizzare → esportare con mix audio); quando si sostituiscono i comandi reali del progetto si mantiene la struttura informativa «comando breve, output di 3–5 righe»
- Il lampeggio del cursore si calcola con il modulo dei fotogrammi (mezzo periodo di 8f), cambiare la durata non lo influenza; il contrasto «sempre acceso mentre si digita, lampeggio lento in attesa» va conservato
- La riga READY della terza finestra compare a ~220f, dopodiché si lasciano almeno ~24f di hold, altrimenti il fotogramma finale non ha un assestamento
- Il cursore deve restare attaccato ai caratteri già digitati: i caratteri non ancora digitati non vanno tenuti come segnaposto con opacity 0 (spingerebbero il cursore a restare appeso nello spazio vuoto a fine riga)
- L'intera pila di SpeedBlur è un filtro SVG a schermo intero, si attiva solo nei tratti di volo con velocità >0; nei tratti fermi ha costo zero, non va trasformata in permanente

## Implementazione di riferimento
demos/camera/terminal-3d/
(Terminal3D.tsx)
