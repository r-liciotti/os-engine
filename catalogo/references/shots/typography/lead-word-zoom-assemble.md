---
name: lead-word-zoom-assemble
in breve: la prima parola occupa il centro del quadro con un corpo di 2.3 volte, durante l'hold continua a zoomare di un altro 6%, poi con un'unica curva compie insieme il «ritorno al corpo finale» e lo «scorrimento a sinistra dell'intera riga fino alla posizione», le parole successive vengono spinte dentro ciascuna dal lato destro del proprio slot a 0.5em; il perno è fissato in orizzontale al centro della prima parola e in verticale alla linea di base (misurata al montaggio), nella stessa finestra in cui l'intera riga sale compare la riga secondaria, dopo una pausa l'intera scena fa un crash-zoom con sfocatura e passa il testimone
quando usarla: scheda Introducing per nome di marchio/nome di prodotto; seconda inquadratura di un'apertura in stile keynote; casi in cui l'affermazione in una frase richiede «prima far riempire il quadro da una parola, poi completare l'intera frase»
durata: circa 2.8s (84f@30fps; composizione della frase completata a f36, salita e riga secondaria f32–46, fermo 26f, ultimi 12f crash)
energia: medio-alta (si parte direttamente con testo grande a quadro pieno, ma in tutto c'è un solo movimento, senza un secondo impatto)
tag: opening
---

## Intento
L'errore più comune di una scheda titolo è «tutta la frase che entra in dissolvenza insieme» — lo spettatore riceve 5 parole nello stesso momento e non ne ricorda nessuna. Questa scheda fa dell'
ordine di lettura un **ordine fisico**: prima si dà una sola parola, così grande da riempire il quadro e che continua a spingersi verso lo spettatore, che
è costretto a leggere quella per prima; poi la parola torna alla dimensione e alla posizione che ha nella frase, e l'intera frase cresce intorno a lei. Quando tutto si assesta lo spettatore
ha già letto due volte la parola principale.

Il vero punto vitale della sensazione non è la curva di scala, ma il **perno**. La prima parola va dal «centro esatto del quadro» alla «posizione del terzo carattere della riga»,
e se il perno è preso al centro del box della riga, scala e scorrimento a sinistra tirano ciascuno il testo da un lato diverso, e negli ultimi fotogrammi la linea di base trema in modo visibile a occhio nudo.
Fissando `transform-origin` in orizzontale al centro della prima parola e in verticale alla linea di base, questi due punti non si muovono mai, e l'intera riga si limita a
«rimpicciolire», senza alcuna deriva.

## Cuore del movimento
- **Due tratti di scala sommati in un'unica scale**:
  `scale = interpolate(f, [0,12], [2.3, 2.3·1.06], PUSH_EASE)
         + interpolate(f, [12,24], [0, 1-2.3·1.06], ZOOM_EASE)`.
  Il primo tratto è lo zoom-in durante l'hold (`cubic-bezier(.25,1,.5,1)`, decelera e si appende al picco), il secondo è il ritorno
  (dal picco scende di continuo fino al corpo finale 1). Scritto come somma e non come giudizio a tratti, tra i due tratti non c'è alcuna discontinuità di velocità
- **Ritorno e scorrimento a sinistra condividono ZOOM_EASE** (`cubic-bezier(.5,0,.05,1)`, ease-in-out pesante, zero rimbalzo):
  `translate = interpolate(f, [12,36], [slideDistance, 0], ZOOM_EASE)`. Le due azioni devono leggersi come
  **un unico** movimento; se ciascuna segue la propria curva si leggono come due battute, «prima rimpicciolisce, poi scivola via»
- **Da dove viene la distanza di eccentricità**: `slideDistance = lineWidth · (0.5 - leadRatio)`, `leadRatio` =
  proporzione del centro della prima parola nell'intera riga. La prima parola deve fermarsi al centro esatto del quadro, quindi l'intera riga deve prima spostarsi a destra di questa quantità
- **Perno misurato**: al montaggio `delayRender` sospende il rendering, e si misurano tre valori — `offsetWidth` dell'intera riga,
  `offsetLeft + offsetWidth/2` della prima parola, linea di base. La linea di base si legge con un **righello inline-block di dimensione zero**
  (l'`offsetTop` di `<span style={{display:'inline-block',width:0,height:0}}>` è la linea di base),
  molto più preciso di stime come `lineHeight × 0.8`. Dopo la misura `continueRender`, `transform-origin`
  si scrive come `${leadRatio*100}% ${baseline}px`
- **Le parole successive vengono spinte dentro, non entrano in dissolvenza**: la parola i (i≥1) da
  `pushStart = 12 + 6 + (i-1)·4` fa andare `translate` da `0.5em → 0`
  (`cubic-bezier(.22,.8,.36,1)`, partenza rapida, atterraggio lungo), l'opacità svanisce in soli 2f. La dissolvenza deve essere brevissima,
  altrimenti la parola «affiora» invece di «essere infilata nello slot»
- **Lo spazio tra le parole deve stare fuori dall'inline-block**. Se segue come coda dentro lo span della parola viene tagliato dal line box,
  e a riposo tutte le parole si appiccicano in un blocco (bug del componente originale a monte, qui già corretto)
- **Chiusura in tre battute a livello di scena**: f32–46 l'intera riga `translateY 0→−56px` (outCubic), la riga secondaria nella **stessa finestra**
  entra in dissolvenza + sale di 16px — lo spazio lasciato libero dalla salita viene riempito nello stesso fotogramma dalla riga secondaria, senza vuoti; f46–72 completamente fermo per 26f;
  f72–83 l'intera scena `scale 1→1.2` + `blur 0→9px` + `opacity 1→0.45` (ease-in-quad), zoom-in con sfocatura
  che passa il testimone all'inquadratura successiva
- **Resa visiva (demo)**: la prima parola entra con una sfocatura da 8px→0 nei primi 6f; nel tratto del ritorno si applica una sfocatura istantanea in base alla velocità di scala (≤3.5px, a riposo torna a zero);
  il fondo è una luce principale indaco più un bagliore residuo di colore caldo, mesh a basso contrasto + grana + vignettatura
- **Parola d'accento**: una corrispondenza esatta con una parola la cambia nel colore d'accento (nella demo è il nome del marchio `video-shotcraft`). Il momento in cui la parola del marchio viene spinta e si assesta porta già
  l'evidenziazione, non serve aggiungere una seconda azione

## Parametri
| Parametro | Valore tipico | Come si sente a regolarlo |
|------|--------|----------|
| moltiplicatore di partenza della prima parola | initialScale 2.3 | con 2.3 la prima parola trabocca appena dal quadro in orizzontale (si legge come «troppo grande per starci»); <1.8 è solo «un testo un po' più grande», l'impatto scompare |
| zoom-in | pushScale 1.06, occupa tutti i 12f di hold | il 6% è la quantità minima percepibile di «sta ancora venendo verso lo spettatore»; >1.15 al ritorno si legge come un rimbalzo inverso |
| hold | 12f | durata in cui la prima parola occupa il quadro da sola; <8f lo spettatore non finisce di leggere una parola lunga, >20f il ritmo dell'intera frase crolla |
| ritorno | 12f, ZOOM_EASE | stessa curva dello scorrimento a sinistra; dare al ritorno da solo una curva più veloce fa «prima rimpicciolire del tutto e poi scivolare» all'intera riga, spezzandola in due battute |
| scorrimento a sinistra | assembleDuration 24f | lungo il doppio del ritorno: il corpo si è già assestato e la posizione sta ancora andando, questa «coda di scivolamento» è l'origine del sapore cinematografico |
| ritardo delle parole successive | wordDelay 6f (dopo il punto di partenza del ritorno) | le parole successive si inseriscono solo quando la prima parola inizia il ritorno; se inserite nello stesso fotogramma si ammassano e non si vede chi si muove |
| sfalsamento tra parole | wordStagger 4f | 4f si legge come «spinte dentro una dopo l'altra»; con 0 tutto il resto entra insieme, tornando a «tutta la frase in dissolvenza» |
| spinta in ingresso della parola | wordDuration 12f, wordPush 0.5em | 0.5em è «appena fuori dallo slot»; >1em si legge come un volo da fuori quadro e va in conflitto con la direzione di chiusura della prima parola |
| dissolvenza della parola | wordFade 2f | volutamente brevissima. >6f la parola si legge come «affiora» e la meccanica della spinta scompare |
| corpo/peso/spaziatura tra lettere | 96px / 600 / −0.03em | la spaziatura negativa serve perché a 2.3 volte di ingrandimento il testo non si sfasci; un testo grande con spaziatura positiva si legge come «striscione di slogan» |
| salita + riga secondaria | f34–50, −56px, riga secondaria nella stessa finestra | le due cose devono stare nella stessa finestra: prima salire e poi far uscire la riga secondaria produce un battito di vuoto in più |
| fermo | 22f | tempo di lettura dopo l'assestamento, sotto i 15f lo spettatore non fa in tempo a leggere la riga secondaria |
| crash | ultimi 12f, scale→1.2, blur→9px | questa è la **prima metà** della transizione, la motivazione deve combaciare con il primo fotogramma dell'inquadratura successiva; vederla da sola «non finita» è normale |

## Insidie note
- **Con il perno sbagliato la linea di base trema**. `transform-origin` deve essere la coppia «% del centro della prima parola + px della linea di base». Prendendo il centro del line box
  (predefinito `50% 50%`) scala e scorrimento a sinistra si tirano a vicenda e negli ultimi fotogrammi la linea di base salta in modo visibile a occhio nudo
- non stimare la linea di base. Valori empirici come `lineHeight × 0.8` su font diversi differiscono di qualche pixel, e dopo l'ingrandimento di 2.3 volte diventano
  un tremolio di una decina di pixel. L'`offsetTop` del righello inline-block di dimensione zero è l'unica lettura affidabile
- durante `delayRender` l'intera riga ha `opacity: 0` — **deve** essere così. Altrimenti il primo fotogramma, in cui il perno non è ancora misurato, lampeggia
  con un testo grande fuori posto, e nel video finito è un fotogramma sporco
- il layout è misurato al montaggio, quindi **il risultato varia con il font dell'ambiente di render**: se i fallback dei font tra piattaforme differiscono, la larghezza dell'intera riga
  deriva nel suo complesso (anche la proporzione della prima parola cambia). Se dà fastidio, scrivere i tre valori misurati come costanti fisse
- `scale` / `translate` usano proprietà CSS indipendenti (non la forma abbreviata `transform`). Mescolarle fa sì che una delle due
  venga sovrascritta; per unirle in `transform` bisogna garantire da sé l'ordine `translate → scale`
- lo spazio tra le parole messo dentro lo span della parola viene tagliato dal line box (vedi sopra). Questo bug a corpi piccoli non si nota, a 96px
  tutte le parole si appiccicano in modo evidente
- la prima parola deve essere una **parola breve**. Una come «Introducing» di circa 10 caratteri va bene; con una prima parola oltre i 14 caratteri l'ingrandimento di 2.3 volte
  trabocca ai due lati del quadro, e lo spettatore non legge la fine della parola
- il colore d'accento si dà a una sola parola. Colorandone due lo spettatore non sa quale ricordare, e l'evidenziazione del momento in cui la parola viene spinta e si assesta diventa
  «titolo colorato», il senso del movimento viene cancellato
- il crash dell'ultimo tratto è la prima metà di una transizione, non una chiusura. Usato da solo come finale sembra «interrotto» — per una chiusura vera sostituire
  il crash con un hold fermo o con una dissolvenza

## Implementazione di riferimento
demos/typography/lead-word-zoom-assemble/
(LeadWordZoomAssemble.tsx)
