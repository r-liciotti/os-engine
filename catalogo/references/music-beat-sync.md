# music-beat-sync — analisi del ritmo della BGM e metodologia del sync sul beat

Nei video con BGM dal ritmo forte, **tutte le transizioni e i movimenti chiave devono cadere sul beat**. Questo documento dà il processo completo e riproducibile che porta da «ho ricevuto un brano» a «errore dei punti di stacco nel video finito ≤3 fotogrammi». Misura reale: un video promozionale di 70s, 18 inquadrature, 131.97 BPM, con kick forte, realizzato con questo metodo, ha avuto nel controllo dopo il render tutti i punti di stacco con errore ≤2.2f (la soglia di percezione è circa 3f).

## Indice

- Quando attivarlo
- Misura della griglia dei beat
- Classificazione dei colpi di batteria e struttura dell'energia
- Collaudo della griglia e prodotti
- Scrivere la timeline con i numeri di beat
- Controllo dopo il render
- Promemoria sugli strumenti

## 0. Quando attivarlo

Alla fase 0 si controlla prima se l'utente ha già indicato la musica.
- Già scelta → si segue questo documento: prima si analizza il ritmo, poi ogni punto di stacco / movimento dello storyboard si aggancia a un numero di beat
- Non scelta → la scelta della BGM passa alla fase 6 (vedi pipeline.md), e la timeline dei movimenti si imposta secondo il ritmo del contenuto, senza forzare il sync sul beat

**Regola ferrea: prima la musica.** Finché la griglia non ha superato il collaudo non si progetta lo storyboard; quando le durate non tornano si modificano i parametri di tempo, senza toccare i testi dell'utente. Durante tutta l'analisi si registrano gli istanti in secondi in virgola mobile, e **la conversione in fotogrammi avviene solo nell'ultimo passaggio, quello di ingresso in Remotion** (arrotondare prima fa crescere l'errore come una valanga lungo la pipeline).

## 1. Misura della griglia dei beat (non fidarsi del valore scalare di tempo di beat_track)

Si esegue uno script usa-e-getta con `uv run --with librosa --with scipy --python 3.11`:

```python
import numpy as np, librosa

y, sr = librosa.load("bgm.mp3", sr=None, mono=True)
tempo, beats = librosa.beat.beat_track(y=y, sr=sr, tightness=400, units="time")

# Passaggio chiave: sulla sequenza dei beat si fa un fit a minimi quadrati di una griglia equidistante, per ricavare il BPM reale e la fase.
# Il valore scalare di tempo restituito da beat_track può avere una deviazione del 2%+ (misurato 129.2 contro il valore vero 131.97),
# ma la sequenza di istanti dei beat che produce è buona di per sé: si fa il fit di una retta t_i = t0 + i*T su tutta la sequenza:
i = np.arange(len(beats))
A = np.vstack([i, np.ones_like(i)]).T
(T, t0), *_ = np.linalg.lstsq(A, beats, rcond=None)
bpm = 60.0 / T
residual = beats - (t0 + i * T)
print(f"BPM={bpm:.2f}  t0={t0:.4f}s  T={T:.5f}s  residuo±{np.abs(residual).max()*1000:.0f}ms")
```

Criterio di collaudo: un residuo ≤ ±15ms (entro mezzo fotogramma) indica che il brano ha una batteria a macchina e la griglia è affidabile; un residuo grande indica tratti a velocità variabile, e serve un fit a segmenti.

**L'ambiguità metà/doppio va sempre controllata**: il rilevamento dei beat spesso salta tra 2x/0.5x (70 BPM segnalati come 140). Il criterio non è l'impressione d'ascolto ma i dati dei colpi di batteria della sezione successiva — con la griglia giusta i kick devono cadere soprattutto sui beat interi; se metà dei kick cade sul beat e metà a metà beat, è molto probabile che la griglia sia il doppio più veloce. Si calcola un punteggio per ciascuno dei tre candidati 0.5x/1x/2x secondo gli indici del §3 e si sceglie quello con la copertura più alta.

**Per i brani complessi si separa prima lo stem della batteria**: negli arrangiamenti con molta voce/basso l'attacco della batteria viene sepolto, e sia beat_track sia onset vanno alla deriva. La soluzione leggera è `librosa.effects.hpss` per estrarre la componente percussiva; quella pesante è Demucs, che separa l'intera traccia di batteria (vedi §6), dopodiché tutto il rilevamento dei colpi di batteria si fa sullo stem della batteria, non sul mix completo.

## 2. Classificazione dei colpi di batteria e struttura dell'energia (decide cosa si aggancia a quale beat)

### 2a. Rilevamento dei transienti in tre classi

I diversi elementi della batteria guidano diversi tipi di movimento; si misurano separatamente per banda di frequenza (sullo stem della batteria o sulla componente percussiva di hpss):

| Categoria | Banda di frequenza | Movimento che guida |
|------|------|-----------|
| kick | 40–160 Hz | Urto / slam / contrazione improvvisa — il beat in cui l'immagine «viene schiacciata» |
| snare | corpo 150–500 Hz + superficie di percussione 1–3 kHz (servono entrambi) | Sostituzione / flash cut / cambio di composizione — il beat in cui «si cambia cosa» |
| hihat | 6–14 kHz | Densità dei micro-movimenti — nei tratti con hihat fitto i micro-movimenti possono essere fitti, in quelli radi vanno ritirati |

```python
from scipy.signal import butter, sosfilt
def band_env(y, sr, lo, hi):
    sos = butter(4, [lo, hi], btype="band", fs=sr, output="sos")
    env = librosa.onset.onset_strength(y=sosfilt(sos, y), sr=sr)
    return env, librosa.times_like(env, sr=sr)

kick_env, times = band_env(y, sr, 40, 160)
# Si elenca l'energia di env a ogni posizione di beat intero e si ordina per trovare gli hit più forti:
for n in range(int((times[-1]-t0)/T)):
    t = t0 + n*T
    e = kick_env[np.argmin(np.abs(times - t))]
    # Si registra (numero di beat n, energia e) e si prendono i primi N come «beat candidati a grande slam»
```

Gli hit rilevati si archiviano come lista di `{t secondi, s intensità, k categoria}`, e nel progettare lo storyboard si prelevano per categoria.

**La tabella degli hit è un serbatoio di candidati, non un innesco.** Ogni kick rilevato non significa che debba ricevere un urto d'immagine — nei brani con kick forte (tipo tech-house) c'è un kick quasi a ogni beat, ed eseguire «essere schiacciati» a ogni beat significa «l'inquadratura trema a ritmo» (lamentela reale dell'utente, vedi aesthetic-rules R4). La mappatura kick→urto serve solo a scegliere dal serbatoio di candidati gli hit più forti del §2b (2–3 in tutto il video); tutti gli altri kick servono solo come riferimento di **tempistica** per i punti di stacco e per i movimenti a livello di elemento, senza guidare l'ampiezza dell'immagine.

### 2b. Curva di energia RMS e tabella della struttura

Con `librosa.feature.rms` si ricava la curva di energia dell'intero brano e, insieme alla densità dei colpi di batteria, si individuano i confini dei segmenti. Si producono due cose da inserire nella spec di design:

- **Tabella della struttura musicale**: da quale beat l'energia è piena, a quale beat sta il breakdown / tratto silenzioso — la curva di energia dello storyboard va disposta sulla sua base (mettere la pausa di respiro del brand sul breakdown è una struttura naturale), e nei tratti ad alta energia le inquadrature possono avere più livelli di movimento in parallelo, mentre in quelli a bassa energia si riducono a 1–2 livelli
- **Elenco dei numeri di beat degli hit più forti**: i 2–3 slam più grandi dell'intero video (apertura / climax / chiusura) devono essere agganciati a questi beat

**Punto in cui si sbaglia facilmente (successo davvero)**: lo slam più grande era agganciato a b52.5 (tra due beat) mentre il kick più forte stava sul beat intero b52, e il controllo dopo il render ha dato una deviazione di +5.75f. Negli brani con kick forte l'accento cade quasi sempre sul beat intero, e un aggancio a mezzo beat deve avere il supporto dei dati di env, non può basarsi sull'impressione d'ascolto.

## 3. Collaudo della griglia e prodotti (prima il collaudo, poi lo storyboard)

Si allineano le griglie candidate (inclusi 0.5x/1x/2x) una per una al transiente reale più vicino e si calcolano quattro indici:

| Indice | Significato | Soglia |
|------|------|------|
| match | Proporzione di beat della griglia che colpiscono un transiente reale | ≥98% |
| mean_abs_ms | Errore medio assoluto di allineamento | <10ms |
| drift | Pendenza della regressione lineare del residuo rispetto al tempo (deriva) | cumulata su tutto il brano <5ms |
| validità del primo beat | Il beat 0 della griglia cade su un vero attacco musicale? | Obbligatoria |

Si sceglie la griglia vincitrice in base al punteggio e si scrivono nel prodotto dell'analisi, per archivio, **tutti i candidati e le ragioni della vittoria**. Nel dubbio, per ogni griglia candidata si sintetizza una traccia di click e la si sovrappone al brano originale per ascoltarla, ma la decisione finale spetta agli indici, non all'impressione d'ascolto.

I prodotti dell'analisi vengono archiviati con il progetto (sono la catena di verifica di ogni punto di stacco):

```text
analysis/
  beat_data.json    # bpm, t0, T, beats[], hits[{t,s,k}], rms[], sections[]
  grid_drift.json   # match/errore/deriva di ogni griglia candidata e ragioni della vittoria
  click_*.wav       # tracce click candidate (facoltative, per la verifica d'ascolto)
```

Gli istanti in `beat_data.json` sono sempre secondi in virgola mobile, mai arrotondati in anticipo; a valle si dipende solo dai nomi di campo `bpm / beats / hits / rms / sections`.

## 4. La timeline si scrive con i numeri di beat, non con i numeri di fotogramma

Nel progetto Remotion la griglia diventa costante, e tutti i confini delle inquadrature / i fotogrammi chiave dei movimenti si esprimono con `beatF()`:

```ts
export const FPS = 30;
export const SOURCE_BEAT0 = 0.2244;  // t0 dell'analisi della musica sorgente, secondi, coerente con beat_data.json
export const BEAT_INT = 0.45465;     // T, secondi
export const OUTPUT_AUDIO_OFFSET_SEC = 0; // da compilare con il valore misurato quando il controllo dopo il render conferma uno scarto della traccia in uscita (§5b)
export const beatT = (n: number) =>
  SOURCE_BEAT0 + OUTPUT_AUDIO_OFFSET_SEC + n * BEAT_INT;           // beat→secondi
export const beatF = (n: number) => Math.round(beatT(n) * FPS);    // beat→fotogrammi

export const SHOTS = {
  s0_open:  { from: 0,        to: beatF(8) },
  s1_slam:  { from: beatF(8), to: beatF(16) },
  // …ogni confine di inquadratura è beatF(beat intero); i movimenti interni all'inquadratura usano beat locali:
};
export const localBeat = (shot: {from: number}, n: number) => beatF(n) - shot.from;
```

Vantaggio: cambiando brano / segmento basta modificare due costanti e l'intero video si riorganizza; anche la tabella di aggancio degli SFX scrive `beatF(n)`, condividendo con l'immagine la stessa fonte di verità, e non si disallinea mai. Il valore dell'analisi della sorgente e lo scarto di render si contabilizzano separatamente: `SOURCE_BEAT0` è il valore reale di verifica e non si modifica mai, mentre lo scarto in uscita entra solo in `OUTPUT_AUDIO_OFFSET_SEC`.

**Regola di collegamento degli ancoraggi** (quali usano la griglia e quali il transiente reale):

- Punti di stacco densi e regolari (uno stacco a ogni beat / ogni due beat) → si usa `beatF(n)` della griglia vincitrice
- Accenti radi, fermo-immagine isolati → **si aggancia al transiente reale**, senza usare punti interpolati dalla griglia (la piccola deriva della griglia nei punti radi viene amplificata da un singolo accento fino a diventare uno scarto percepibile)
- Fermo-immagine di chiusura → ultimo transiente reale + conferma del silenzio RMS (per evitare di agganciarsi alla coda del decadimento)
- I materiali video / gli SFX si allineano sul **picco interno**, non sull'inizio del file:
  `inizio del materiale = istante del beat target − (istante del picco − scarto di taglio)`; il picco si individua con l'inviluppo di energia audio o con la differenza di fotogrammi di FFmpeg

Regole di progetto:
- La durata delle inquadrature si conta in beat (4/8 beat per inquadratura), e i tratti in accelerazione possono usare scalini di mezzo beat / quarto di beat
  (per esempio l'approssimazione convergente di CUT_BEATS = [48, 49.5, 50.5, 51, 51.25])
- Per le inquadrature a passo con un'azione per beat (elenco voce per voce, mosaico cella per cella) si mappano direttamente i numeri di beat
- Quando i colpi di batteria della BGM sono già fitti gli SFX si trattengono: si agganciano solo le azioni proprie dell'immagine, i grandi slam sono solo 2–3, e il resto cede il posto alla batteria della BGM
- **Gli urti a livello di quadro intero hanno un limite rigido** (pompaggio di scale sull'intero quadro / camera shake / frame flash / fotogramma in negativo, e ogni altro urto istantaneo che agisca sul quadro intero o sul livello della camera): ≤3 in tutto il video, in corrispondenza biunivoca con l'elenco degli hit più forti del §2b, con un intervallo ≥16 beat tra due consecutivi; le raffiche di pompaggio sul beat sono ≤4 beat per volta e ≤1 volta in tutto il video, e dopo si lascia un hold sufficiente (i valori indicati da ciascuna scheda sono il minimo).
  L'unità di conteggio è **un uso di una tecnica** (una applicazione di una scheda = un posto): le schede che contengono più flash interni (flash in serie / sequenza di tagli multipli) non si contano fotogramma per fotogramma, e la loro struttura interna è regolata dalla tabella dei parametri e dal limite di volte di ciascuna scheda
- **I movimenti sul beat per default cadono sul livello dell'elemento protagonista** (scheda / titolo / numero), mentre il quadro intero e il livello della camera per default non partecipano al movimento beat per beat; «un'azione per beat» indica un passo di contenuto (elenco voce per voce / mosaico cella per cella), non un impulso di ampiezza dell'immagine
- I movimenti strutturali (deformazione / movimento di camera / posa) usano funzioni continue dei fotogrammi; gli eventi di urto (comparsa / sostituzione / flash / contrazione improvvisa) si attivano e si spengono sul fotogramma scelto. Più livelli di movimento che colpiscono lo stesso fotogramma formano un accento; per sfasarli, si sfasa solo di 1–2 fotogrammi e dev'essere un'intenzione di progetto, non è ammesso uno sfasamento accidentale dovuto all'arrotondamento

## 5. Controllo dopo il render (circuito chiuso, obbligatorio)

### 5a. I due tipi di errore si riportano separatamente, senza confonderli

- **Errore sul valore reale dell'audio**: la distanza tra il valore in secondi del punto di stacco di progetto e quello del transiente reale, che verifica la pipeline di analisi; soglia: media <5ms, tutti entro ±33ms, il 90% entro ±15ms
- **Errore di quantizzazione visiva**: l'errore di arrotondamento introdotto dalla conversione del valore in secondi nel fotogramma renderizzabile più vicino, che verifica se il frame rate è sufficiente; l'errore del passaggio di arrotondamento di `beatF()` è proprio questo, da registrare per ogni ancoraggio

Il limite superiore dell'errore di arrotondamento al fotogramma più vicino è determinato da FPS: a 30fps è ±16.7ms, a 60fps ±8.3ms, a 120fps ±4.2ms. **Consegnando a 30fps non si deve dichiarare una precisione visiva <5ms**; quando la tabella degli errori di quantizzazione supera la tolleranza si alza il frame rate, senza ritoccare l'analisi audio.

### 5b. Estrarre la traccia audio dal video finito per il controllo

```bash
ffmpeg -i out/promo.mp4 -vn -acodec pcm_s16le /tmp/render-audio.wav
```

Sulla traccia audio renderizzata si rifà il fit della griglia del passo 1 (la BGM si misura dal video, non dal file sorgente — così si verificano insieme anche la codifica audio e lo scarto di allineamento), poi si confrontano uno per uno:
**numero di fotogramma del punto di stacco di progetto vs numero di fotogramma del beat misurato più vicino**, producendo una tabella degli errori.

| Giudizio | Errore |
|------|------|
| Accettabile | ≤3f (soglia di percezione) |
| Ideale | ≤1.5f |
| Da correggere | qualunque punto di stacco >3f |

Per i punti di aggancio che superano la soglia si torna al passo 4 per modificare il numero di beat o lo scarto in fotogrammi, si rifà il render e si ricontrolla, finché l'intera tabella è accettabile.

**Uno scarto sistematico nello stesso verso fa controllare prima lo scarto della traccia in uscita, senza correggere a mano punto per punto.** Se la tabella degli errori mostra uno scarto di pari entità e nello stesso verso (tutti i punti di stacco di +N fotogrammi), la causa è quasi sempre lo scarto della traccia audio nella catena di uscita del render (AAC encoder priming e altri passaggi di codifica / confezionamento, tipico a 48kHz ≈1.28f; meccanismo e metodo di misura in sound-design §4.6), non un errore dell'analisi dei beat. Diagnosi: si fa la cross-correlazione normalizzata tra il file originale della BGM e la traccia audio renderizzata per misurare lo scarto. Correzione: **lo scarto in uscita si imposta come costante a parte, senza riscriverlo nel valore dell'analisi della sorgente** — il t0 di `beat_data.json` è il valore reale dell'analisi della musica sorgente e il riferimento di verifica, e mescolarvi lo scarto di render causerebbe una doppia compensazione al cambio di codec / alla nuova analisi. Nel codice la contabilità è separata:

```ts
export const SOURCE_BEAT0 = 0.2244;        // t0 dell'analisi della musica sorgente, coerente con beat_data.json, non vi si mescola mai lo scarto di render
export const OUTPUT_AUDIO_OFFSET_SEC = 0.0427; // scarto della traccia in uscita, misurato per pipeline di render (sound-design §4.6)
export const beatT = (n: number) => SOURCE_BEAT0 + OUTPUT_AUDIO_OFFSET_SEC + n * BEAT_INT;
```

Tutti i punti di stacco dell'intero video tornano a posto in una volta con `beatT`, **senza correggere a mano i numeri di beat ancoraggio per ancoraggio**; la compensazione lato SFX segue la stessa costante di sound-design §4.6. Il danno percettivo di questo tipo di disallineamento non è solo «imprecisione»: un'immagine d'urto con 2–3 fotogrammi di scarto non si sente più come legata alla batteria, e movimenti di sync sul beat ragionevoli vengono letti come tremolio ingiustificato.

## 6. Promemoria sugli strumenti

- librosa non è nel python di sistema: `uv run --with librosa --with scipy --python 3.11 script.py`
- Nei brani con sola voce / arrangiamenti complessi beat_track va alla deriva: si separa prima la componente percussiva con `librosa.effects.hpss` e poi si misura; se non è ancora pulito si ricorre a Demucs per separare la traccia di batteria —
  `uvx --from demucs demucs --two-stems=drums -n htdemucs bgm.mp3 -o analysis/`,
  dopodiché tutto §1/§2 si esegue su `drums.wav`
- Quando il BPM non è saldo (verifica incrociata con più metodi): RNN+DBN di madmom e RhythmExtractor2013 di Essentia possono fare da secondo e terzo voto oltre a librosa; se i tre non si allineano si torna al §3 e si vota con la copertura dei transienti, senza tirare a indovinare
- Brani a velocità variabile (transizioni da DJ, accelerando): prima si conferma con il tempogram locale di librosa
  (finestra di circa 5s) il punto di cambio di velocità, poi si fa il fit a segmenti per segmenti di energia, ciascuno con il proprio t0/T
