---
name: voice-waveform-live
in breve: forma d'onda vocale in tempo reale in una capsula di registrazione — 64 sottili barre verticali che salgono e scendono mentre «si parla», alte al centro durante il parlato e ridotte a una linea di punti nelle pause, con la forma d'onda che scorre da destra a sinistra; una performance completa parlo→pausa→parlo→invio con collasso
quando usarla: inquadrature di funzioni «ti sta ascoltando» per input vocale/assistenti AI; sezioni senza contenuto UI da mostrare ma che hanno bisogno di vitalità continua per reggere l'immagine
durata: 172f (~5.7s: ingresso 14f + parlato 1.4s + pausa 0.8s + parlato 1.4s + invio con collasso / ritirata nella bolla 0.8s + hold 0.7s)
energia: media (vitalità funzionale, non esibizionismo)
---

## Intento
Questa scheda è una forma d'onda **funzionale**: la ricevuta in tempo reale di «ti sta ascoltando». Il punto vitale è la causalità:
la forma d'onda salta in risposta al «parlato dell'utente», è la funzione stessa del prodotto, non una confezione decorativa che salta a tempo con la BGM. Alta durante il parlato, ridotta a una fila di punti nelle pause, con la storia che scorre fuori verso sinistra — lo spettatore legge dall'andamento della forma d'onda che «sta davvero ascoltando», e un'immagine di oltre 6s si regge interamente su questa
vitalità, senza bisogno di nessun altro contenuto. Divisione dei compiti con gauge-readout-moves: lo strumento è
un rituale meccanico del «dichiarare un valore», questa scheda è il segno vitale del «ascolto continuo», senza valore finale.

## Cuore del movimento
- **Lo pseudo-casuale deterministico per fotogramma è il punto vitale**: mulberry32 prende il valore sui punti di campionamento interi + interpolazione smoothstep
  tra vicini (value noise), niente Math.random — il rendering è riproducibile e i fotogrammi adiacenti sono continui
- Senso di scorrimento: l'istante di campionamento della i-esima barra = f - (N-1-i)·1.6, la barra più a destra è «adesso»,
  la storia scorre verso sinistra; non sono le barre che traslano, è ogni barra che legge il segnale di un istante diverso
- Altezza della barra = inviluppo del parlato (trapezio seg a due livelli parlato/pausa + rumore sillabico 0.55+0.45·noise)
  × peso spaziale centrale sin^0.8 × jitter per barra (0.35+0.65·noise);
  il silenzio viene limitato a una linea di punti da 6px
- Invio: il pulsante si comprime in 3f scale 1→0.82→1 con rimbalzo, la forma d'onda collassa in 12f ease-in
  fino a 0.06, l'anello di respiro del microfono si espande all'esterno seguendo l'inviluppo
- La demo ha aggiunto uno strato di trascrizione in tempo reale (grassetto a 92px): ogni parola sale da sfocata a nitida all'inizio della sua sillaba, la parola appena pronunciata è nel colore d'accento,
  dopo pochi fotogrammi si deposita nel colore inchiostro, nelle pause il cursore in coda lampeggia; all'invio l'intera trascrizione sale rimpicciolendosi e si ritira nella bolla di messaggio nel colore d'accento —
  la «pausa» si legge insieme dal testo e dalla forma d'onda, e il fotogramma finale è un poster di dialogo completo

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| numero di barre/spazio | 64 barre, gap 5px (capsula larga 1240px, area della forma d'onda ≈820px) | Meno di 40 barre si legge come un equalizzatore; oltre 90 barre le singole barre non rendono più l'andamento |
| velocità di scorrimento | 1.6 fotogrammi per punto di campionamento | Se più rapida, la storia scorre troppo veloce e sembra un guasto; se più lenta, il senso di scorrimento sparisce e diventa un tremolio sul posto |
| inviluppo parlato/pausa | trapezio seg salita 5f / discesa 7f; nella demo parlato 15–57f, pausa 80–124f | Il tratto di pausa deve davvero collassare in una linea di punti — senza il contrasto della «pausa» il «parlato» non regge |
| rumore sillabico | 0.55+0.45·noiseAt(t/4.5) | Senza lo strato sillabico la forma d'onda è una collina liscia e non si legge «il ritmo spezzato di una frase» |
| peso centrale | inviluppo spaziale sin^0.8 | Senza peso, tutte le barre della scena alte uguali sono un equalizzatore; con esponente >1.5 il centro svetta da solo come una sola barra che salta |
| limite del silenzio | max 6px linea di punti (la linea di punti in colore neutro tenue, le barre del parlato con gradiente d'accento) | Limitata a 0 la forma d'onda sparisce e si legge come una linea interrotta; la linea di punti è «ti ascolta ma non hai parlato» |
| collasso all'invio | 12f ease-in fino a 0.06 + compressione e rimbalzo del pulsante 3f | Il collasso è «questa frase è stata portata via»; una dissolvenza non fa leggere la semantica dell'invio |
| ritmo della trascrizione | fotogramma di comparsa della parola = inizio della sillaba di quella parola (dentro il tratto di salita dell'inviluppo), 8f da sfocata a nitida | Parola che compare prima della forma d'onda si legge come sottotitolo che precede il suono; con oltre 10f di ritardo si legge come riconoscimento ritardato |
| ritirata nella bolla | 22f EASE.swift di salita + riduzione a 0.72, il fondo della bolla / il testo bianco la seguono in 10f | Con la sola dissolvenza della trascrizione non si legge che «è stato inviato» |

## Insidie note
- la demo è stata tarata sullo sfondo chiaro caldo del dettato vocale dello storyboard di video-shotcraft ("Shotcraft is listening") — i parametri sono un punto di partenza per la taratura, non la versione definitiva per la produzione;
  al primo uso in produzione vanno ricontrollati con materiali reali
- **Con una traccia audio la forma d'onda deve seguire la voce umana**: se il video ha una vera voce narrante/voce umana, i tratti di parlato e pausa dell'inviluppo devono allinearsi a quelli della traccia, uno sfasamento di un secondo smaschera il trucco; solo nei video con sola musica senza voce si può usare un inviluppo puramente sintetico
- La demo ha una capsula a fondo pieno bianco caldo su sfondo chiaro (highlight interno 1.5px in alto + due strati di ombra di appoggio); per video su sfondo scuro basta passare a una capsula di vetro con bordo a gradiente 1.5px, i parametri della forma d'onda non cambiano
- Il microfono ora è un'icona SVG lineare (il segnaposto iniziale con emoji + grayscale è stato sostituito), in produzione basta sostituirlo con la libreria di icone del marchio
- Suono: in questa scheda l'immagine è «la forma del suono», con la voce umana funziona al meglio; al pulsante di invio un pop leggero + per il collasso un breve glissando discendente

## Implementazione di riferimento
demos/interaction/voice-waveform-live/
(VoiceWaveformLive.tsx)
Video originale: raycast-teams 19.5–26.0s
