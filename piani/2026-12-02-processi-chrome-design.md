# Più processi Chrome scelti dal PC — progetto

Data: 2026-12-02. Passo 2 (render più veloce), «strada A» dell'analisi del 30/11, dopo la strada B (render per pezzi con cache, ramo `cache-pezzi`). Ramo di lavoro: `processi-chrome`, creato da `cache-pezzi` (`3a871ea`). Tocca solo `os-engine`; videocorsi ne beneficia quando aggiornerà la dipendenza (non fa parte di questo lavoro).

## 1. Perché

I render girano sul PC di chi li lancia: oggi il Mac di Riccardo, domani i PC dei clienti. Il costo del render è quasi tutto nello screenshot di Chrome (circa 450 ms contro 16 ms di disegno), e le schede dello stesso Chrome condividono un solo compositore: più schede nello stesso processo non aiutano (8 schede più lente di 4), più processi Chrome sì. Misure del prototipo sul Mac (i9-9980HK, 8 core fisici / 16 thread, 32 GB): icone 46 s con 1 Chrome × 4 schede, 25-32 s con 6 Chrome (1,5-1,8 volte). Col corso vero e 1 Chrome × 4 schede il carico era circa 9 su 16 thread: metà del PC resta ferma.

Il parallelismo c'è già (`render/render.mjs`: N processi × M schede su una coda comune di fotogrammi), ma nessun chiamante passa `processi`: videocorsi chiama `renderVideo` senza `schede` né `processi`, quindi usa sempre i predefiniti `SCHEDE = 4`, `PROCESSI = 1`, la configurazione più lenta. I valori giusti dipendono dal PC (core, RAM, GPU, encoder) e nessuno li conosce in anticipo.

Inoltre il cliente lavora mentre il render gira: il PC deve restare usabile.

## 2. Obiettivi, non obiettivi, anti-obiettivi

**Obiettivi**
- Una **prova del PC** breve (al massimo circa 2 minuti) sceglie quanti processi Chrome e quante schede usare, con la codifica vera del sistema (VideoToolbox sul Mac, `h264_mf` su Windows).
- La scelta si **salva** e si riusa a ogni render; la prova si rifà solo quando cambia qualcosa che conta (processore, core, RAM, sistema, Chrome, la prova stessa) o quando la si chiede.
- I render di chi non passa `schede` né `processi` (videocorsi, riga di comando senza opzioni) usano la configurazione salvata senza cambiare una riga del chiamante.
- I processi del render (Chrome e FFmpeg) girano a **priorità bassa** sul Mac e su Windows.
- Misura col banco che mostri il guadagno sul Mac, senza perdita di fedeltà.

**Non obiettivi**
- Nessun cambiamento al disegno dei fotogrammi, alla codifica, alla cache dei pezzi.
- Nessuna ripartizione tra più render in parallelo sullo stesso PC (agenti che lanciano più render insieme): ognuno usa la configurazione salvata come se fosse solo.
- Nessun adattamento durante il render (aggiungere o togliere Chrome mentre lavora).
- Nessuna gestione dello stop del Mac durante i render (`caffeinate`): resta un'indicazione operativa per i render lunghi.
- Nessun rilascio né aggiornamento della dipendenza in videocorsi.

**Anti-obiettivi**
- **Un render che fallisce per colpa della configurazione** (file rovinato, illeggibile, di un'altra macchina): in quel caso si usa la stima, mai un errore.
- **Il PC inutilizzabile o surriscaldato** perché la prova ha preso il massimo assoluto per un guadagno di pochi punti. Un portatile rallenta per il calore dopo minuti di carico, cosa che una prova di pochi secondi non vede: meglio un margine che il massimo.
- **Un'attesa a sorpresa** al render del cliente (la prova non parte mai da sola dentro un render).
- **`npm test` che apre decine di Chrome** perché i test, eseguiti in parallelo, prendono la configurazione salvata.
- Un render più lento di oggi sullo stesso PC.

## 3. Vincoli

- **Mac e Windows**, come il resto del motore. Mac Intel (sviluppo) e Apple Silicon; Windows x64.
- **Pacchetto npm:** contiene solo `render/`, `tempo/`, `test/ssim.mjs` e i due documenti (`files` in `package.json`). Le scene di `test/scene` non ci sono: la prova ha bisogno di una scena sua dentro `render/`.
- **Cartella per macchina già esistente:** `cartellaStrumenti()` (`OS_ENGINE_STRUMENTI`, altrimenti `~/Library/Caches/os-engine` sul Mac e `%LOCALAPPDATA%\os-engine` su Windows), fuori dal repository e da `node_modules`. videocorsi esegue `npx os-engine-strumenti` prima di ogni corso (`SKILL.md`), e oggi lo strumento non fa nulla se Chrome e FFmpeg ci sono già.
- **CI:** `npm run strumenti` gira in CI su Mac e Windows; la prova non deve allungarla.
- **Test:** `node --test` esegue più file insieme; molti test chiamano il render senza `schede`. Gli script npm devono restare uguali su Mac e Windows (niente `cross-env`, nessuna dipendenza nuova).
- **Banco:** passa sempre `--schede 4 --processi 1` a tutte e due le versioni (`banco/opzioni.mjs`, `PREDEFINITI_RENDER`), quindi così com'è non vede un cambio dei predefiniti.
- **Priorità sui due sistemi:**
  - Mac: il valore `nice` si eredita dai processi figli alla creazione; un processo non privilegiato può alzarlo (meno priorità) ma non riabbassarlo.
  - Windows: `spawn` di Node non accetta i flag di creazione (priorità); un processo può impostare la propria classe di priorità sia sotto che di nuovo a «normale». Un processo creato da un processo «sotto il normale» nasce «sotto il normale» (regola di `CreateProcess` per IDLE e BELOW_NORMAL).
- `chrome.mjs` scrive il pid di Chrome in `chrome.pid` e la pulizia degli orfani lo riconosce dalla riga di comando (`rigaDiComando(pid)` contiene il profilo): il pid del processo avviato deve restare quello di Chrome.
- Nessuna dipendenza npm nuova. Node ≥ 23.6.

## 4. Approcci considerati

**Quando fare la prova**
- **A. Dentro `os-engine-strumenti` — scelto.** Lo strumento la rifà solo se la configurazione manca o è di un'altra situazione (impronta diversa), oppure con `--prova`. Se al render manca, si usa una stima ricavata dai core. Pro: nessuna attesa a sorpresa; arriva da sola nel flusso di videocorsi; quando cambia Chrome lo strumento gira comunque. Contro: un PC su cui nessuno esegue lo strumento resta sulla stima.
- B. Al primo render, in automatico. Più semplice da spiegare, ma il primo render del cliente dura 1-2 minuti in più senza preavviso. Scartato.
- C. Il render impara da sé, aggiungendo processi mentre lavora. Scartato: complica il cuore del render (Chrome e schede che arrivano a metà, pagine da caricare) e il comportamento cambia da un render all'altro.

**Dove salvare**
- **Nella cartella degli strumenti, `configurazione-pc.json` — scelto**: è già per macchina e per utente, fuori dal repository.
- Accanto al progetto (videocorsi) o in `node_modules`: scartato, la configurazione è della macchina, non del progetto, e `node_modules` si cancella.

**Priorità bassa**
- **Mac: avvio attraverso `/usr/bin/nice -n 10` — scelto.** `nice` sostituisce se stesso con il programma (exec): il pid è quello di Chrome, i figli di Chrome ereditano il valore.
- Mac: `taskpolicy -b` (classe «in background»): scartato, limita anche disco e frequenza e rallenterebbe il render molto più del necessario.
- Mac e Windows: abbassare la priorità dell'intero processo Node del render: scartato, in una libreria è un effetto collaterale sul programma che chiama, e sul Mac non si potrebbe più tornare indietro.
- **Windows: il processo del render scende a «sotto il normale» solo per l'istante dell'avvio di Chrome e FFmpeg, poi torna alla priorità di prima — scelto.** `spawn` crea il processo in modo sincrono, quindi il figlio nasce già a priorità bassa e i processi che Chrome crea dopo la ereditano.
- Windows: impostare la priorità sul pid subito dopo l'avvio (`os.setPriority(pid, …)`): resta come ripiego (vedi §6), perché i figli creati da Chrome nei primi istanti potrebbero nascere a priorità normale.

## 5. Cosa è deciso

### 5.1 La scelta dei valori al render

Valori di `schede` e `processi`, per `renderVideo` e `renderFotogrammi` (libreria e riga di comando):

1. Se il chiamante passa `schede` o `processi` (anche uno solo), si fa esattamente come oggi: valori dati, gli altri ai predefiniti attuali (4 e 1). Un valore esplicito vince sempre e non si mescola con la configurazione salvata.
2. Altrimenti, se c'è una configurazione salvata valida per questa macchina (§5.3), si usano i suoi `processi` e `schede`.
3. Altrimenti la **stima**: `processi = max(1, min(4, floor(core logici / 4)))`, `schede = max(4, 2 × processi)`. Su un PC da 4 thread dà 1 × 4 (come oggi), sul Mac di Riccardo 4 processi × 8 schede. Non è mai meno di oggi.
4. `processi` resta limitato a `schede` (come oggi); con `renderFotogrammi` e valori presi da configurazione o stima, `schede` si limita anche al numero di fotogrammi richiesti.
5. **Test:** nessun test usa mai configurazione o stima; i test girano con i predefiniti attuali (4 e 1) salvo quelli che provano proprio questa scelta. Come ottenerlo senza toccare ogni test e senza `cross-env` è lasciato a chi costruisce (§6).

Il risultato di `renderVideo` (e la riga `fine` di `--avanzamento json`) dice cosa è stato usato: `parallelo: { processi, schede, origine }` con `origine` `'chiamante'`, `'prova'` o `'stima'`. La riga di comando lo stampa nelle righe finali; con `origine: 'stima'` aggiunge una riga: «configurazione del PC non ancora provata: esegui npx os-engine-strumenti».

### 5.2 La prova del PC

- **Dove:** `render/prova-pc.mjs` (funzione `provaPc()` più la lettura e scrittura della configurazione) e una scena sua in `render/prova-pc/` (compilata con `compila`, nel pacchetto npm). La scena assomiglia a una slide dei corsi: 1920 × 1080, 30 fps, sfondo sfumato, testo che entra, qualche forma con ombra e sfocatura, senza immagini né font esterni e senza mosso.
- **Come misura:** ogni configurazione è un `renderVideo` vero della scena di prova in una cartella temporanea, con la codifica del sistema e a priorità bassa (come i render veri). Conta solo la velocità della fase dei fotogrammi (fotogrammi al secondo, da `misure.fasi.fotogrammi`), non compilazione e avvio di Chrome. Un primo render breve di riscaldamento si scarta.
- **Quali configurazioni:**
  1. prima la **configurazione di oggi, 1 × 4**: è il riferimento e la soglia minima;
  2. poi, con 2 schede per processo, `processi` = 2, 3, 4, 6, 8, … fino al massimo consentito: `min(8, floor(core logici / 2), floor(RAM totale in GB / 2))` (il passo da 2 si confronta con 1 × 4);
  3. ci si ferma appena un passo guadagna meno del 10% sul precedente;
  4. si sceglie la **più piccola configurazione che arriva al 90% della più veloce** misurata (margine per calore e uso del PC), ma **mai una più lenta di 1 × 4**: se nessuna batte 1 × 4, si sceglie 1 × 4 (il render non è mai più lento di oggi);
  5. se la scelta ha più di un processo, con quei processi si prova anche 1 scheda per processo; se è più veloce (oltre il rumore), si sceglie quella.
- **Durata:** al massimo circa **90 secondi** in tutto, e lo strumento lo annuncia prima di cominciare («prova del PC: circa 90 secondi»). Il limite è più stretto dei 2 minuti perché in videocorsi lo strumento lo esegue un agente, i cui comandi possono avere un tempo massimo (2 minuti per lo strumento Bash di Claude Code). Quanti fotogrammi per configurazione lo decide chi costruisce (vedi §6).
- **Salvataggio man mano:** dopo ogni configurazione misurata la configurazione salvata si aggiorna con le misure fatte, la scelta provvisoria secondo la regola sopra e `completa: false`; a fine prova `completa: true`. Una prova interrotta (Ctrl+C, tempo massimo dell'agente) lascia così una scelta usabile, mai più lenta di 1 × 4; il prossimo `os-engine-strumenti` vede `completa: false` e rifà la prova da capo.
- **Errori:** se una configurazione fallisce (Chrome che non parte, memoria) la prova si ferma lì e sceglie tra quelle riuscite. Se fallisce anche 1 × 4, si salva `esito: "fallita"` con l'impronta e il messaggio d'errore: il render usa la stima, e lo strumento non ritenta a ogni esecuzione (lo dice in una riga e suggerisce `--prova`) finché non cambia l'impronta. L'installazione non fallisce mai per la prova.
- **Uscita a schermo:** una riga per configurazione (processi × schede, fotogrammi al secondo, guadagno) e la scelta finale con il motivo («4 × 2: 2,9 fps; 6 × 2 dava solo il 6% in più»).

### 5.3 La configurazione salvata

`<cartella strumenti>/configurazione-pc.json`:

```json
{
  "versioneProva": 1,
  "impronta": { "cpu": "Intel(R) Core(TM) i9-9980HK CPU @ 2.40GHz", "coreLogici": 16, "ramGB": 32,
                "sistema": "darwin", "sistemaVersione": "24.6.0", "arch": "x64", "chrome": "149.0.7790.0" },
  "esito": "riuscita",
  "completa": true,
  "scelta": { "processi": 4, "schede": 8 },
  "misure": [{ "processi": 1, "schede": 2, "fps": 1.4 }, "…"],
  "data": "2026-12-02T10:00:00.000Z"
}
```

- **Valida** se `versioneProva` è quella del codice (`VERSIONE_PROVA`, da alzare quando cambia la prova o la regola di scelta) e l'impronta coincide con quella calcolata adesso (`os.cpus()[0].model`, numero di core logici, RAM totale arrotondata ai GB, `process.platform`, `os.release()`, `process.arch`, `buildId` di Chrome da `versioni-strumenti.json`). Con `OS_ENGINE_CHROME` impostata l'impronta usa quel percorso al posto del `buildId`.
- Al render vale la `scelta` di una configurazione valida con `esito: "riuscita"`, anche con `completa: false` (prova interrotta). Con `esito: "fallita"` si usa la stima.
- File mancante, illeggibile, con campi sbagliati o di un'altra impronta: si ignora e si usa la stima (mai un errore al render).
- Per `os-engine-strumenti` la prova è da rifare se il file manca o non è valido, se `completa` è `false`, oppure con `--prova`; non con `esito: "fallita"` della stessa impronta.
- Scrittura atomica: file temporaneo e `rinominaSync`, così un render che legge nel frattempo non trova mai un file a metà.

### 5.4 `os-engine-strumenti`

- Dopo Chrome e FFmpeg, se la configurazione non è valida, esegue la prova e la salva. Se è valida lo dice in una riga («configurazione del PC già provata: 4 processi × 8 schede») e non fa nulla.
- `--prova`: rifà la prova anche se la configurazione è valida.
- `--senza-prova`, oppure la variabile `CI` impostata (GitHub Actions la imposta): niente prova. Così la CI non si allunga.
- Un errore della prova non fa uscire lo strumento con errore (§5.2, «Errori»).

### 5.5 Priorità bassa

- Nuova opzione `priorita: 'bassa' | 'normale'` di `renderVideo` e `renderFotogrammi` (predefinito `'bassa'`), riga di comando `--priorita normale`. Si applica a tutti i processi che il render avvia: Chrome, l'FFmpeg della codifica, gli FFmpeg della media dei campioni del mosso, gli FFmpeg di unione dei pezzi e del mixaggio dell'audio, ffprobe.
- Un aiuto comune in `render/strumenti.mjs` per avviare un programma a priorità bassa, usato sia con `spawn` sia con `execFileSync`:
  - **Mac (e ogni sistema non Windows):** il comando diventa `/usr/bin/nice -n 10 <programma> <argomenti>`.
  - **Windows:** legge la priorità attuale del processo Node (`os.getPriority()`); se è più alta di «sotto il normale», la porta a `PRIORITY_BELOW_NORMAL`, avvia il programma e la rimette com'era nel `finally`. Se è già bassa o più bassa non la tocca.
- `avviaChrome` riceve `priorita` (predefinito `'normale'`, così l'anteprima di `--studio`, usata da una persona, resta com'è); il render la passa.
- `chrome.pid`, la pulizia degli orfani e la chiusura di Chrome restano invariati: il pid è sempre quello di Chrome.
- La prova del PC usa la priorità bassa, come i render veri.

### 5.6 Banco

- Nuova opzione `--predefiniti`: il banco non passa né `--schede` né `--processi` a nessuna delle due versioni, così ciascuna usa i suoi predefiniti (la versione vecchia 4 × 1, quella nuova la configurazione salvata). Incompatibile con `--schede`/`--processi` (errore d'uso).
- Il file dei risultati registra per il «dopo» i valori usati (`parallelo` dal risultato, se c'è).

### 5.7 Verifica (cosa vuol dire «fatto»)

- `npm test` verde sul Mac; la suite pesante (`OS_ENGINE_PESANTI=1 npm run test:pesanti`) verde, a parte il difetto noto della gara tra `test/banco/riferimento.test.mjs` e «banco reale, un giro su paper contro HEAD» (che da solo passa).
- Test nuovi, tra gli altri: scelta dei valori (esplicito, configurazione valida, configurazione di un'altra impronta, file rovinato, stima, limite ai fotogrammi); regola di scelta della prova su misure finte (si ferma sotto il 10%, sceglie la più piccola entro il 90%); scrittura atomica; Chrome e FFmpeg di un render con priorità bassa (Mac: `ps -o nice`; Windows: priorità dei `chrome.exe` del profilo), e `--priorita normale` che la lascia normale; dopo un avvio su Windows la priorità del processo Node è tornata quella di prima; `os-engine-strumenti` con `CI` impostata non fa la prova.
- CI verde su Mac e Windows (lancio a mano, perché il ramo non è su main), con il test della priorità su Windows che conferma l'eredità nei processi figli di Chrome.
- `npx os-engine-strumenti --prova` sul Mac: durata e scelta riportate nel worklog.
- **Banco sul Mac**, con `caffeinate -dimsu`, contro `cache-pezzi`: `npm run banco -- --contro cache-pezzi --predefiniti --giri 3`, più `--corso` sul tratto più pesante di elite (3:00-3:20). Ci si aspetta «più veloce» su icone e sul corso, fedeltà senza avvisi di perdita.
- Un render intero di elite-aziende con la configurazione scelta, sotto `caffeinate -dimsu`, confrontato con i 414,7 s del 01/12 (1 × 4): tempo e stato termico (nessuno stop del Mac).
- Il giudizio visivo resta di Riccardo.

## 6. Lasciato a chi costruisce

- Come escludere configurazione e stima da tutti i test senza toccare ogni file e senza `cross-env` (per esempio riconoscere l'esecuzione sotto `node --test`, o una variabile d'ambiente impostata da un modulo comune dei test che passa anche ai processi figli della riga di comando). Vincolo: deterministico su Mac e Windows, e il test della scelta deve poterlo scavalcare.
- Il numero di fotogrammi per configurazione della prova e la lunghezza del riscaldamento, nel limite di circa 2 minuti in tutto; come stabilire «oltre il rumore» per 1 contro 2 schede per processo.
- I dettagli della scena di prova, purché rappresentativa di una slide 1080p e senza file esterni.
- Se su Windows i processi creati da Chrome non ereditano la priorità bassa (lo dice il test in CI), un ripiego: dopo l'apertura delle schede, una sola chiamata PowerShell che abbassa la priorità di tutti i processi del profilo. **Su Windows la priorità bassa dei figli di Chrome è «il meglio possibile», non una condizione per dire fatto** (decisione di chi ha scritto il progetto): Chrome di solito rialza le schede quando tornano visibili, ma qui lavora senza finestra e con `--disable-renderer-backgrounding`, quindi il rischio è basso. Se il test in CI mostra che la priorità non regge nemmeno col ripiego, il limite si scrive in `LEGGIMI.md` e il test lo registra senza fallire; niente abbassamenti ripetuti durante il render.
- Fuori da questo lavoro, da segnalare a Riccardo: in videocorsi `SKILL.md` dice che `npx os-engine-strumenti` «se ci sono già non fa nulla»; dopo l'aggiornamento della dipendenza può durare circa 90 secondi in più (prova del PC), e va lanciato con un tempo massimo adeguato.
- Testi esatti dei messaggi e della sezione nuova di `LEGGIMI.md` (prova del PC, `configurazione-pc.json`, `--prova`, `--senza-prova`, `--priorita`, `--predefiniti` del banco).
