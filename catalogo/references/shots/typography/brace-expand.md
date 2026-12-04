---
name: brace-expand
in breve: una coppia di piccole parentesi graffe affiancate compare al centro, poi con un overshoot si apre verso destra e sinistra ingrandendosi fino al livello del titolo; la clip in larghezza del testo è legata rigorosamente al bordo interno delle parentesi, così il testo viene svelato dal centro come un sipario che si apre; a riposo la spaziatura tra le lettere si allenta appena
quando usarla: schede titolo per prodotti per sviluppatori/tecnici; aperture di capitolo; un colpo minimale «un solo simbolo compie la rivelazione»
durata: circa 4s (120f@30fps: cursore 0–6f → 6f parentesi piccole con taglio netto → 14f apertura → 40–64f allentamento della spaziatura → sottotitolo → hold)
energia: media (un solo overshoot è l'unico picco, il resto è fermo)
---

## Intento
Tra le tecniche di rivelazione del titolo questa è la più economica: niente barra di maschera, niente
lettera per lettera, niente spostamenti — solo una coppia di parentesi che va verso i due lati, e il testo viene «parentesizzato fuori».
Ha per natura un sapore da codice (`{}` sono le graffe), quindi nei contesti di prodotti tecnici si legge come «questo è il contenuto stesso».
Il punto vitale: la larghezza della clip **deve essere legata rigorosamente alla posizione delle parentesi**: se il testo compare da solo
in dissolvenza o si cancella da solo, le parentesi degradano a decorazione e l'effetto sipario si perde del tutto.

## Cuore del movimento
- Al fotogramma 0 al centro c'è un cursore di input lampeggiante (sapore da editor, non un fotogramma vuoto); a 6f viene **sostituito con taglio netto** da una coppia di "{}" a scala 0.4 con i bordi interni a contatto
  (senza dissolvenza), ferma per 8f — prima si stabilisce «questa è una coppia di parentesi»
- Apertura `ex = springAt(f, 14, { damping: 14, stiffness: 130 })`: dopo la partenza ~8f per arrivare in posizione, ~11f picco di overshoot ≈9%, ~24f convergenza, un solo rimbalzo visibile
- Ingrandimento sincrono `sc = mix(0.4, 1, ex)`; semilarghezza del sipario `x = (HALF − INNER)·ex·sc`, centro delle parentesi `±(x + INNER·sc)`
  (HALF=676, INNER=64) — **spostamento e scala si moltiplicano**, anche l'ingrandimento da solo spinge le parentesi verso l'esterno; con ex=0 i bordi interni delle due parentesi sono esattamente a contatto
- Larghezza di rivelazione del testo `clip.width = 2x` (legata rigorosamente al bordo interno delle parentesi), con 14px di sfumatura ai due lati (con clip stretta anche la sfumatura si restringe)
- Il testo ha `scale(sc)` sincrono, con lo stesso sc delle parentesi; a riposo la spaziatura passa da −0.05em a −0.03em (40–64f smooth) — «un respiro»
- Resa visiva (midnight): parentesi monospaziate da 300px blu elettrico + bagliore (il picco del bagliore segue l'overshoot, rientra a 34–64f), nella fase rapida dell'apertura si aggiunge un motion blur direzionale in base
  alla velocità orizzontale (amount 0.22, limite 16, a riposo 0); titolo (nella demo il nome del marchio video-shotcraft, tutto minuscolo) 164px peso 800 con gradiente bianco→blu freddo; sfondo con punti da editor (32px, dissolvenza radiale) +
  luce zenitale + fascia di luce all'orizzonte, e sotto le parentesi un riflesso di luce fredda che si allarga con l'apertura
- Coda: il sopra-titolo `// shot recipes for your agent` (monospaziato 32px ciano) entra da 44f con la spaziatura che si stringe, il sottotitolo (frase breve del marchio Frame motion. Craft the shot.) emerge da 54f parola per parola con sfocatura; a 70–120f zoom lento dell'insieme 1→1.012
- Il posizionamento è tutto assoluto (parentesi / riquadro della clip / testo calcolano il left a partire dalla mezzeria di 960), **senza flex**: la larghezza cambia di continuo e flex riorganizzerebbe il layout

## Parametri
| Parametro | Valore tipico | Come si sente a regolarlo |
|------|--------|----------|
| comparsa delle parentesi | 6f taglio netto che sostituisce il cursore | il taglio netto è giusto (il simbolo è lì all'improvviso); con una dissolvenza si perdono i fotogrammi di «prima vedere bene le parentesi» e l'apertura sembra improvvisa |
| apertura | spring da 14f con damping 14 / stiffness 130 (≈9% di overshoot) | l'overshoot è l'unico picco del video; con damping ≥18 si legge come uno scivolamento, senza la forza dello «spingere»; <12 rimbalza due volte e sembra gelatina |
| semidistanza | HALF = 676px (centro delle parentesi), INNER = 64px (dal centro delle parentesi al bordo interno) | determina la larghezza che il titolo può occupare: cavità interna = 2·(HALF−INNER) = 1224px |
| scala | `mix(0.4, 1, ex)`, parentesi 300px / testo 164px | 0.4 di partenza è la quantità «corpo piccolo»; partendo da >0.8 l'ingrandimento non si vede, <0.3 le parentesi all'inizio sono piccole come un segno di punteggiatura |
| larghezza del testo | «video-shotcraft» a 164px misurato a riposo ≈1130px (cavità 1224px meno la sfumatura ai due lati) | se il testo è molto più stretto della cavità, appare per intero prima che le parentesi siano arrivate e l'effetto sipario si indebolisce; se è più largo, le due estremità vengono tagliate |
| allentamento della spaziatura | −0.05 → −0.03em, 40–64f smooth | questo passaggio è «il respiro dopo l'assestamento»; dopo l'allentamento il testo si allarga e deve restare dentro la cavità |
| motion blur | SpeedBlur amount 0.22 / max 16 | con amount 0.35 nel fotogramma di picco le parentesi si sfocano in tre strisce orizzontali e non si riconoscono più |

## Insidie note
- **La lunghezza del testo deve essere adeguata a HALF**: la clip taglia soltanto e non ridimensiona — con un titolo lungo le due estremità del testo vengono tagliate dalle parentesi,
  bisogna aumentare di pari passo HALF (o ridurre il corpo); un titolo cinese è largo circa il doppio di uno inglese, 6 caratteri cinesi sono già vicini al limite
- la larghezza della clip cresce da 0, quindi il testo **si scopre sempre dal centro verso i due lati**: il baricentro visivo
  del testo deve stare al centro (il migliore è una frase breve su una sola riga centrata), frasi lunghe e corte non simmetriche vengono scoperte in modo goffo
- parentesi e testo devono condividere lo stesso `sc`: scrivere due curve di scala separate (anche con gli stessi valori)
  nei fotogrammi dell'overshoot crea lo sfasamento «le parentesi sono già arrivate ma il testo sta ancora crescendo»
- l'overshoot è uno solo: tutti gli altri movimenti del video sono privi di overshoot, per concentrare l'attenzione sul
  gesto dell'«aprire»; sovrapporre altri back / overshoot di spring ne svaluterebbe l'effetto
- l'altezza del riquadro della clip è fissa a 220px (il titolo da 164px lascia margine sopra e sotto), se il corpo cambia molto va aggiornata di conseguenza — altrimenti sopra e sotto si taglia
- Suono: per l'apertura vale la pena un breve suono meccanico/ligneo di apertura-chiusura, poi silenzio a riposo;
  per la disciplina di abbinamento vedi sound-design.md

## Implementazione di riferimento
demos/typography/brace-expand/
(BraceExpand.tsx)
