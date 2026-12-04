---
name: avatar-bracket-carousel
in breve: Frase da completare «Your ___ agent»: i quattro angoli di un mirino restano fissi nella frase, mentre la coda di avatar ruota in verticale dentro il mirino con tre spring; l'avatar che entra nel mirino si ingrandisce e diventa nitido, quello che esce si rimpicciolisce, sfuma e si sfoca in base alla distanza, l'etichetta del ruolo cambia in sincronia e, nell'istante del cambio, il mirino «respira» del 7%
quando usarla: enumerare le capacità come «un posto, tanti ruoli»; inquadratura della frase chiave per prodotti su team, identità, preset o personalità
durata: circa 5.2s (156f@30fps)
energia: media (tre cambi a intervalli regolari formano un metronomo stabile; l'impulso del mirino è l'unico movimento decorativo)
---

## Intento
«Il nostro agent può essere regista, montatore, animatore, fonico», messo in quattro righe, è una semplice lista. Infilato nello slot di un'unica frase, diventa una promessa seguita da quattro prove: la frase resta ferma, cambia solo chi sta nello slot. Il mirino a quattro angoli è la chiave del trucco: non partecipa alla rotazione, ma inchioda lo sguardo dello spettatore su quel riquadro di 92×92, così i quattro cambi si leggono come «lo stesso posto» e non come «quattro avatar che passano».

## Cuore del movimento
- La quantità di posizione `pos` è la somma di tre spring: `[0.24, 0.46, 0.68].forEach(s0 => pos +=
  seg(t, s0, s0+0.14, k => E.spring(k, 0.25)))`. Non è un salto di indice ma una grandezza continua, quindi in ogni istante si può calcolare quanto ogni avatar è lontano dallo slot
- La distanza guida tutto: `d = |k - pos|`, poi `scale = max(0.5, 1-d*0.38)`,
  `opacity = max(0, 1-d*0.62)`, `blur = min(3, d*2.4)`, `translateY = (k-pos)*76`.
  Quattro proprietà nascono da un'unica distanza, quindi l'ingresso e l'uscita dal mirino sono sincronizzati per costruzione e non serve temporizzarli uno per uno
- La coda è impilata con posizionamento assoluto su un'ancora 0×0 nello `slot` (`left:-29px, top:-29px`, auto-centrata);
  lo spostamento verticale dipende solo da `(k-pos)*STEP`; gli avatar fuori dal mirino vengono comunque renderizzati, solo nascosti da opacity e blur
- L'ingresso è un altro livello sovrapposto alla rotazione: `el.style.opacity = op * seg(t, 0.02+k*0.03, 0.12+k*0.03)`.
  I quattro avatar sono sfalsati di 0.03 e costruiscono la coda nei primi 0.15 dell'apertura; dopo, questo termine vale sempre 1 e la rotazione prende il comando
- L'etichetta del ruolo ha un proprio sistema ma condivide `pos`: `opacity = max(0, 1-|k-pos|*2.2)`; la pendenza di 2.2 è molto più ripida dello 0.62 degli avatar:
  l'etichetta scompare del tutto oltre 0.45 di distanza, così non compaiono mai due etichette insieme sullo schermo
- Il respiro del mirino: `breath = Σ sin(seg(t, s0, s0+0.1) * π)`, si prende `min(1, breath)`, lo si moltiplica per 0.07
  e lo si somma allo scale; l'inviluppo sinusoidale porta l'impulso al picco esattamente a metà del cambio e lo azzera a fine corsa

## Parametri
| Parametro | Valore tipico | Come si sente |
|------|--------|----------|
| Punti di cambio | 0.24 / 0.46 / 0.68, intervallo 0.22 (≈34f / 1.14s) | L'intervallo è il tempo per «leggere un ruolo»; sotto 0.12 lo spettatore non fa in tempo a vedere l'etichetta, sopra 0.3 l'effetto metronomo si disperde |
| Corsa del cambio | finestra 0.14 (≈22f), `E.spring(k, 0.25)` | La corsa occupa il 64% dell'intervallo, quindi la pausa è di circa 12f; lo smorzamento 0.25 dà un solo rimbalzo netto, abbassandolo si tremola due volte e si interferisce con il cambio vicino |
| Passo | STEP=76px (mirino 92px, avatar 58px) | Il passo deve superare il diametro dell'avatar, altrimenti due avatar vicini si mordono; 76/92 fa sì che l'avatar in uscita lasci vedere un angolo, suggerendo l'esistenza della coda |
| Decadimento dello scale | `1 - d*0.38`, minimo 0.5 | A distanza 1 scende a 0.62; con pendenza maggiore l'uscita è più netta, ma il minimo 0.5 viene toccato prima e la coda diventa «a due taglie» |
| Decadimento dell'opacità | `1 - d*0.62` | Sparisce del tutto oltre 1.6 di distanza, quindi a schermo restano sempre circa 3 avatar visibili; con pendenza 0.3 si vedrebbero tutti e quattro e il «blocco» del mirino perderebbe significato |
| Decadimento del blur | `d*2.4`, massimo 3px | Il blur suggerisce profondità di campo: con pendenza 2.4 il vicino arriva a circa 2.4px; oltre 4px il vicino si riduce a una macchia e non si legge più come avatar |
| Decadimento dell'etichetta | `1 - d*2.2` | La pendenza deve essere nettamente maggiore di 0.62 degli avatar: l'etichetta è testo, e due frasi semitrasparenti sovrapposte sono la cosa più difficile da leggere |
| Impulso del mirino | finestra 0.1, `sin(·π)` × 0.07 | Il 7% è la quantità di «un piccolo scatto di aggancio»; oltre il 15% il mirino diventa protagonista e ruba la scena al cambio di avatar |

## Insidie note
- Quattro avatar per tre cambi: `pos` si ferma a 3, esattamente l'ultima posizione. Per aggiungere un quinto avatar serve un quarto cambio (e l'ultimo deve finire prima di 0.86 per lasciare una pausa), altrimenti l'ultimo della coda non entra mai nel mirino
- I punti di cambio sono un array scritto a mano che compare in due punti (la somma di `pos` e quella di `breath`). Per cambiare il ritmo vanno modificati entrambi; se ne dimentichi uno, l'impulso del mirino e il cambio di avatar risultano sfasati
- L'intervallo tra lo stagger d'ingresso e il primo cambio è di soli 0.09 (fine ingresso 0.15 → cambio 0.24). Aumentare il numero di avatar sposta in avanti la fine dell'ingresso (`0.12+k*0.03`): da 5 avatar in su bisogna spostare in avanti il primo cambio
- Gli avatar sono icone lineari bianche su dischi con gradiente illuminato in scala di grigi neutra (la gradazione di grigio serve solo a distinguere gli elementi della coda); il colore d'accento è usato solo sui quattro angoli SVG del mirino (e su un puntino del chip dell'etichetta). Quando si sostituiscono con avatar veri questa divisione va mantenuta: gli avatar non devono rubare colore
- I quattro path SVG del mirino e il viewBox 92×92 hanno coordinate scritte a mano (`M4,26 L4,4 L26,4` ecc.). Per cambiare la dimensione del mirino bisogna rifare tutte le coordinate; cambiare solo larghezza e altezza del contenitore deforma gli angoli
- La frase «Your ___ agent» (demo: la troupe di agent di video-shotcraft Director / Editor / Animator / Sound) è centrata con flex + gap:22px; la larghezza dello slot è fissa a 92px, quindi il testo non si riassesta quando cambia l'avatar. Con una frase in cinese, però, bisogna verificare che le variazioni di larghezza dei caratteri ai lati dello slot non spostino lo slot dal centro dell'inquadratura

## Implementazione di riferimento
demos/ui-entrance/avatar-bracket-carousel/
(AvatarBracketCarousel.tsx)
