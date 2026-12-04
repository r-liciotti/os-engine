---
name: quad-split-parallel-scenes
in breve: l'immagine taglia di netto su una griglia 2×2; i quattro quadranti fanno girare in parallelo ciascuno la propria microscena (digitazione, spinta rapida, parole una a una, catena di interazioni), con i momenti chiave sfalsati di 3–6 fotogrammi per creare un bombardamento di informazioni
quando usarla: nei passaggi ritmici di montaggio «tante funzioni, tutte insieme»; il picco di densità a metà di un trailer
durata: 90f (3s@30fps: 0–62f bombardamento in parallelo + 28f di hold sullo stato finale, nessuna transizione in tutto il passaggio)
energia: alta (quattro linee in parallelo + impatti sfalsati, il tipico posto del ritornello della BGM)
---

## Intento
Sostituire la presentazione in sequenza con la densità parallela: quattro cose succedono insieme sotto gli occhi, lo spettatore non fa in tempo a leggerle una per una, ma ogni 3–6 fotogrammi un quadrante «si muove» — il ritmo di scansione dello sguardo resta saldamente inchiodato. È una scheda di tecnica: tutto il contenuto delle celle è sostituibile, la ricetta è la coreografia dei colpi sfalsati.

## Cuore del movimento
- Quattro scene indipendenti, una per quadrante (contenuto di esempio: le quattro scene che accadono insieme quando video-shotcraft produce un trailer): TL scheda del browser, le tab entrano a turno con overshoot + barra degli indirizzi digitata lettera per lettera + al fotogramma 44 la pagina si carica e il grande titolo scivola dentro dal basso + per tutto il tempo una lenta spinta inQuad 1→1.1; TR comando nel terminale digitato + due righe di output + nel momento in cui compare l'ultima riga, whip con spinta rapida 1→1.85 (inviluppo sin con blur 5px, le righe vecchie si ritirano all'8%); BL tre parole enormi da 132px che precipitano una a una con overshoot; BR scheda di approvazione che scivola dentro → il cursore vola su una curva di Bézier verso Approve e clicca → il pulsante diventa Approved → secondo volo verso Publish e clic → compare la notifica di messa online con contatore
- **Lo sfalsamento è l'anima**: tab di TL a 6/11/16/21, pagina a 44; output di TR a 27/33, spinta rapida a 37; parole di BL a 14/30/49; BR clic a 25, cambio colore a 27, clic a 52, notifica a 56 — tra due eventi pesanti adiacenti ci sono sempre ≥3 fotogrammi, c'è sempre qualcosa in movimento ma mai tutto insieme
- Il lampeggio dei due cursori di digitazione ha periodi sfalsati (16 fotogrammi contro 14 + fase 5), per evitare che lampeggino insieme
- Le quattro celle alternano luminosità a scacchiera (ember: crema #f7eee4 / nero caldo #160d09 / arancio pieno / latte macchiato #e9d7c4), fessure da 8px nero caldo + angoli arrotondati da 20px; il testo nelle celle è reimpaginato per 1080p (ausiliari ≥32px, parola principale 132px)
- Dopo 62f tutte e quattro le celle si fermano sullo stato finale (Launch film. / promo.mp4 ready / Prompt. Render. Ship. / Live · 3,214 views), componendo un poster completo in hold di 28f

## Parametri
| Parametro | Valore tipico | Come regolarlo |
|------|------|------|
| Intervallo di sfalsamento | 3–6 fotogrammi tra eventi pesanti adiacenti | <2 fotogrammi si legge come lo stesso battito (movimento simultaneo = rigidità); >8 fotogrammi la densità si disperde e il bombardamento sparisce |
| Spinta lenta di TL | inQuad 1→1.1, origin 50% 90% | un movimento «di rumore di fondo» che accelera lentamente per tutto il tempo, perché anche la cella ferma non sia ferma; con finestre troppo grandi urta le etichette d'angolo |
| Spinta rapida di TR | 37–47f, scale 1.85 + picco di blur 5px, le righe vecchie sfumano all'8% | è il colpo più pesante dell'intera scheda, da far coincidere con l'accento forte della BGM; l'inviluppo del blur deve essere sin (simmetrico in entrata e uscita) |
| Velocità di digitazione | TL 20 caratteri / 0–40f, TR 19 caratteri / 0–24f | cambiando il testo si mantiene un numero di caratteri simile, altrimenti il rapporto di sfalsamento del ritmo di digitazione con gli altri quadranti deriva |
| Catena di interazioni di BR | ingresso 4 → giro 14 → clic 25 → cambio colore 27 → secondo giro 38 → clic 52 → notifica 56 | gli anelli sono concatenati: se si modifica un passo, quelli successivi vanno spostati di conseguenza; il rimbalzo con overshoot della notifica è l'accento di coda della catena |
| Colore di fondo | scacchiera alternata chiaro / scuro / accento / chiaro | cambiando il colore del tema del progetto, mantenere tra celle adiacenti una differenza di luminosità ≥15%, altrimenti la sensazione di griglia scompare |
| Chiusura | dopo 62f hold dello stato finale per 28f | dopo il bombardamento in parallelo bisogna dare un battito perché le quattro celle vengano lette insieme |

## Insidie note
- È una scheda di tecnica: il contenuto delle quattro celle è interamente sostituibile (screenshot di prodotto / registrazioni schermo / altre schede di movimento), ma **la tabella degli sfalsamenti va riprogettata** — i fotogrammi chiave del nuovo contenuto ereditano la tabella dei tempi originale, altrimenti le quattro celle diventano un collage di quattro video indipendenti
- Il passaggio di bombardamento di ~2.1s è il limite di densità; per allungarlo bisogna dare a ogni quadrante un secondo giro di eventi, altrimenti nella seconda metà «non si muove niente»; l'hold finale si conta a parte
- Il lampeggio dei cursori è calcolato sul numero di fotogramma (periodo 16f / 14f+5); dopo aver cambiato la tabella dei tempi, ricontrollare lo sfasamento tra i due cursori
- Digitare o far rimbalzare dentro le quattro celle nello stesso momento è la scrittura degradata più comune — modo di verifica: scorrere fotogramma per fotogramma, in nessun fotogramma due quadranti devono avere insieme un «evento pesante»

## Implementazione di riferimento
demos/rhythm/quad-split-parallel-scenes/
(QuadSplitParallelScenes.tsx)
