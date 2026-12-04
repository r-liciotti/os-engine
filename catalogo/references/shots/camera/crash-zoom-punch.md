---
name: crash-zoom-punch
in breve: dal campo largo al primo piano sul bersaglio con un'unica spinta rapida (6f); due modi di assestarsi — overshoot con rimbalzo (elasticità) oppure arresto d'urto con scossa dello schermo (peso)
quando usarla: inquadratura «chiamata per nome» nella sezione delle funzioni — inchioda lo sguardo dello spettatore sulla card/modulo bersaglio in un solo colpo; per l'enfasi forte usa l'arresto d'urto
durata: circa 0.5s di azione + hold prima e dopo (azione 6–11f, hold iniziale ≥30f per stabilire il campo largo, hold finale ≥45f per leggere il primo piano)
energia: alta (impatto istantaneo, non energia sostenuta)
tag: effects
---

## Intento
Un avvicinamento lento (spotlight-hero-card) dice «guarda»; la spinta rapida dice «guarda QUESTO!» — in un battito si passa dal campo largo al primo piano e lo sguardo non ha scelta. La qualità dell'assestamento è di due tipi: il rimbalzo è elasticità («guarda questo»), l'arresto d'urto con scossa è peso («è proprio questo»); si sceglie in base al livello di enfasi.

## Cuore del movimento
- zoom in 6f con ease-in a forte accelerazione (per esempio 1→2.6), cx/cy convergono in ease-in in sincronia verso il centro del bersaglio
- Variante con rimbalzo: dopo l'overshoot lo zoom rientra del 3–6% in 5f (2.6→2.45)
- Variante con arresto d'urto: dal fotogramma di arrivo la posizione della camera trema ad alta frequenza + decadimento esponenziale (amp 14px, τ≈1.8f, si esaurisce in 6f), senza rimbalzo
- Il motion blur copre **solo il tratto della spinta rapida** (il tratto della scossa resta nitido): la demo usa un campionamento temporale scritto a mano (otturatore ≈200°, i sotto-fotogrammi si sommano a pesi uguali con opacity 1/(i+1) strato per strato, il numero di sotto-fotogrammi si adatta allo spostamento del fotogramma, massimo 40), con il campionamento regolato in modo che «la distanza tra gli echi sia ≤ all'altezza del carattere» (caso di riferimento del round A); anche `<CameraMotionBlur>` va bene, ma i suoi strati semitrasparenti nei fotogrammi quasi fermi fanno virare il colore di fondo verso un grigio-giallastro. Il testo piccolo della pagina in CrashZoomReal è di soli ~14px: la distanza tra gli echi viene portata a ≤6px (massimo 44 strati), e nei fotogrammi ad alta velocità a ogni strato si aggiunge un micro-blur ≤4px in base alla distanza, per trasformare gli echi discreti in una scia continua
- 6–8f prima della spinta c'è un richiamo preparatorio indietro di ~3–4% (prima si arretra, poi si scatta), e nel hold del campo largo un creep lentissimo di ~2–3%
- Messa in scena della demo con rimbalzo (CrashZoomReal): una finestra del browser su un palcoscenico ember nero caldo (inclinata all'indietro di 11°, controluce arancione + riflesso sul pavimento); prima della spinta quattro segni angolari arancioni si stringono da 150px all'esterno e si agganciano alla card bersaglio (la «chiamata per nome» avviene già nel campo largo), e la spinta con la stessa curva raddrizza l'inclinazione; nel fotogramma di arrivo parte un lampo di esposizione calda (decadimento esponenziale ~8f), i dintorni si oscurano all'86% + luce di contorno sulla card bersaglio; una volta esaurito il rimbalzo la camera scorre morbida di 320px a sinistra per cedere il posto alla card, nella colonna di destra compare un gruppo di dati grandi (numero da 232px + didascalia), e il fotogramma finale è un poster completo
- Messa in scena della demo con arresto d'urto (CrashImpactReal): fondale scuro lime, «HUD tattico» — la pagina reale ritagliata in un monitor visto di fronte, il palcoscenico coperto da una griglia tenue; un mirino fluorescente scansiona il campo largo a salti di cella (card1 → card5 → card4, ciascuno 8f snappy), si stringe in 28f e aggancia il bersaglio mostrando l'etichetta LOCK, e solo allora parte la spinta (0.76→2.35, distanza tra sotto-fotogrammi ≤8px, massimo 36); il fotogramma di arrivo è il «fotogramma d'impatto» — fuori dalla card 1f di fluorescenza → 1f di bagliore residuo → quasi nero (l'unico impatto a schermo intero di tutto il video), due onde d'urto fluorescenti si espandono dal bordo della card; la card non si solleva e non brilla (si schianta pesante). Dopo che la scossa si è esaurita una linea di scansione attraversa una volta la superficie della card, e i dati HUD delle due colonne laterali (TARGET / OWNER / STATE e «P0» a spaziatura fissa da 250px) arrivano sfalsati; la coda di 126f termina con un hold di 42f

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| Durata della spinta | 6f (4–8f) | >10f si legge come un normale avvicinamento e l'impatto sparisce |
| Zoom del bersaglio | 2.4–2.8 | per la composizione finale la card bersaglio deve occupare il 60–75% del quadro |
| Ampiezza del rimbalzo | 3–6% dello zoom | troppo grande si legge come un giocattolo a molla |
| Inviluppo della scossa | 14px·e^(−t/1.8) | l'ampiezza deve superare la soglia dell'occhio (caso di riferimento sulla percepibilità); >20px si legge come un glitch |

## Insidie note
- Il punto di arrivo deve essere uno slot con texture ad alta definizione (livello card4-hires): dopo la spinta il primo piano resta lì per tutto il tempo, e uno screenshot a bassa risoluzione sfoca il testo (Q2); il punto di arrivo va prima trattato con la tecnica di rasterizzazione ad alta risoluzione di Q2
- Le due varianti non vanno mescolate: rimbalzo seguito da scossa si legge come uno scivolone; in un video al massimo 2 spinte rapide (lo spirito della deduplicazione dei gesti P4)
- I parametri sono stati calibrati su materiale segnaposto, non sono una versione definitiva da produzione reale: vanno riverificati al primo uso sul campo

## Implementazione di riferimento
demos/camera/crash-zoom-punch/
(CrashImpactReal.tsx / CrashZoomReal.tsx)
