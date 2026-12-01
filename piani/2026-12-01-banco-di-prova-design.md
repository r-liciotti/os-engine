# Banco di prova per la velocità del render — progetto

Data: 2026-12-01. Stato: in attesa di approvazione.

## 1. Perché

Il passo 2 del lavoro su os-engine è rendere il render più veloce. Le idee sul tavolo sono diverse: più processi Chrome, JPEG al posto di PNG negli screenshot, render per scena con cache, Electron fuori schermo. Prima di provarle serve un modo **oggettivo** per sapere se una modifica accelera davvero, e di quanto.

Oggi non c'è. Lo stesso render del corso elite, con lo stesso codice, ha richiesto 518 s il 30/11 e 882 s il 01/12: il rumore della macchina (altre app, calore, test in corso) supera l'effetto che vogliamo misurare. Un confronto fatto «a memoria» tra due giornate non dice nulla.

Lo strumento è **per noi**, durante lo sviluppo del motore. Riccardo lo userà sul Mac (Intel i9-9980HK) e sul PC Windows (i9-11900H). Non va sul PC del cliente e non sceglie da solo la configurazione: questo potrà venire dopo, se servirà.

## 2. Obiettivi, non obiettivi, anti-obiettivi

**Obiettivi**
- Un comando che confronta il motore attuale (la cartella di lavoro, anche con modifiche non committate) con una versione di riferimento (tag, commit o ramo git) e dice, scena per scena, se è più veloce, più lento o non distinguibile.
- Un verdetto affidabile anche su un computer in uso: le due versioni girano **alternate** nella stessa sessione, così il rumore le colpisce entrambe.
- Accanto al tempo, **peso del file e fedeltà** (SSIM rispetto ai riferimenti), perché alcune accelerazioni toccano la qualità.
- Pochi minuti con le impostazioni predefinite: obiettivo circa 7-8, mai oltre 10.
- Funziona uguale su Mac e Windows, anche con percorsi che contengono spazi e accenti.

**Non obiettivi**
- Non è una funzione del prodotto: non gira sul PC del cliente, non sceglie la configurazione, non entra nel pacchetto npm.
- Non gira in CI: i runner di GitHub sono condivisi e troppo rumorosi per misurare la velocità. Lì resta la normale suite di test.
- Non implementa nessuna ottimizzazione: le misura e basta.

**Anti-obiettivi** (cose che lo renderebbero inutile anche se «funziona»)
- Dichiarare un miglioramento che è solo rumore. Nel dubbio il verdetto deve essere «non distinguibile».
- Cambiare il comportamento del motore per poterlo misurare: il banco usa il motore come lo usa un utente.
- Lasciare in giro processi Chrome, cartelle temporanee o copie di lavoro git dopo un'interruzione.
- Durare tanto da non venire usato: oltre i 10 minuti con le impostazioni predefinite è troppo.

## 3. Vincoli

- Node come il resto del progetto (`engines` `>=23.6`; il Mac ha la 23.11, la CI la 24), nessuna dipendenza nuova se non serve davvero. Il motore ha già FFmpeg, Chrome, il confronto SSIM (`test/ssim.mjs`) e le misure per fase nel render.
- Il render espone già una riga di comando (`node render/render.mjs … --avanzamento json`) che alla fine stampa una riga `{"tipo":"fine", …}`. Per il **video** contiene `secondi` e `misure` (fasi, millisecondi di disegno, screenshot e media dei campioni del mosso); con `--frame` (PNG) contiene solo `{tipo, scena, file}`, in tutte le versioni fino alla 0.1.3.
- Le opzioni della riga di comando cambiano tra le versioni (`--mbit` esiste solo dalla 0.1.3): il banco passa alle due versioni solo opzioni che entrambe conoscono.
- Gli strumenti (Chrome headless shell, FFmpeg) stanno nella cartella della cache di os-engine e dipendono da `render/versioni-strumenti.json`. Chrome ammette più build affiancate, FFmpeg no: ha un solo posto (`<cartellaStrumenti>/ffmpeg/`), quindi preparare lì un FFmpeg diverso per la versione di riferimento sovrascriverebbe quello attuale. Sul Mac Intel ricompilarlo richiede circa 20-25 minuti. Oggi `versioni-strumenti.json` è uguale dalla v0.1.1 in poi.
- Interruzione: sul Mac `child.kill()` manda SIGTERM, che il render gestisce chiudendo Chrome e i parziali; su Windows lo termina all'istante, senza pulizia. Il banco non può contare sulla pulizia del render su Windows.

## 4. Approcci considerati

1. **Prima e dopo alternati nella stessa sessione (scelto da Riccardo).** Il banco prepara la versione di riferimento in una cartella a parte e fa girare le due versioni a turno sulle stesse scene. Il rumore colpisce entrambe allo stesso modo, quindi il confronto regge anche su un computer in uso.
2. **Misure salvate e confrontate dopo.** Più semplice, ma confronta momenti diversi della macchina: è esattamente il problema dei 518 contro 882 s. Scartato come metodo principale. Il JSON salvato resta utile come storico.
3. **Solo il tempo dello screenshot** (come lo script di misura del 30/11). Velocissimo, ma non vede gli effetti sull'intero render: codifica, coda dei fotogrammi, più processi. Scartato come strumento a sé; il dato dello screenshot è comunque nelle misure per fase che il render già raccoglie.

## 5. Cosa è stato deciso

### Uso

```
npm run banco -- --contro <tag|commit|ramo> [--giri N] [--processi N] [--schede N] [--solo paper,icone,drone]
                 [--corso <descrittore.json>]
```

- `--contro` (obbligatorio): la versione di riferimento. Il «dopo» è sempre la cartella di lavoro attuale.
- `--giri` (predefinito 3): quante volte gira ciascuna versione per scena.
- `--processi` e `--schede`: valgono per **entrambe** le versioni e servono a simulare un PC modesto (per esempio `--processi 1 --schede 2`). Senza, si usano i predefiniti del motore. Se le due versioni hanno predefiniti diversi, il banco li passa espliciti, così il confronto misura la modifica e non il cambio di predefinito; se è il predefinito l'oggetto della modifica, Riccardo lo indica con le opzioni. Quando un predefinito diverso non si può allineare, perché la versione di riferimento non ha l'opzione (per esempio `--mbit` contro la v0.1.2, che codifica sul Mac a 10 Mbit/s), il banco non rifiuta e non corregge da solo. In testa alla tabella stampa un **avviso** che nomina il predefinito diverso: tempo di codifica, peso e fedeltà ne risentono *(scelta di Claude)*.
- `--solo`: limita le scene, per prove veloci.
- `--corso`: aggiunge il caso reale (vedi sotto).

### Scene

Predefinite, dal motore stesso (`test/scene/shotcraft/radice.tsx`, con riferimenti in `test/riferimenti/`):

| Scena | Cosa rappresenta | Come si misura |
|---|---|---|
| paper | slide semplice (55 fotogrammi) | video completo |
| icone | testo e grafica (170 fotogrammi) | video completo |
| drone | movimento e mosso, dove uno screenshot diventa fino a 12 | fotogrammi f0-f9 (quelli con riferimento), in PNG |

Paper e icone passano per tutta la catena (screenshot, coda, FFmpeg, MP4). Il drone intero dura troppo per un banco di pochi minuti, quindi si misurano i primi 10 fotogrammi.

Su Windows icone si confronta per la fedeltà solo su f0-f120, come nei test (dopo compare testo in font del Mac).

### Il caso reale: `--corso`

Un file JSON descrive una scena esterna al motore, così il banco non deve sapere come è fatto videocorsi:

```json
{ "nome": "elite-20s", "ingresso": "…/videocorsi/src/index.ts", "composizione": "Video",
  "publicDir": "…/videocorsi/corsi/elite-aziende/public", "fotogrammi": [5400, 5999] }
```

Si misura in PNG (`--frame`) sull'intervallo indicato; l'esempio (600 fotogrammi, 20 s) cade nel tratto più pesante del corso, intorno a 3:00-3:20. Con `--corso` il banco dura di più: il limite dei 10 minuti vale per le scene predefinite, non per il caso reale, che è facoltativo *(scelta di Claude)*. Prima del giro il banco stampa una stima della durata, ricavata dal riscaldamento. Prima di lanciare il banco il corso deve essere attivo in videocorsi (`src/attivo`), come per il render normale. Se non lo è, il render fallisce con un errore chiaro e il banco lo riporta. Per questa scena non c'è riferimento di fedeltà: si confrontano solo i tempi, e la fedeltà tra «prima» e «dopo» con SSIM tra i due insiemi di PNG.

### Come gira

1. **Preparazione.** Copia di lavoro git della versione di riferimento (`git worktree add`) in una cartella temporanea di sistema e `npm ci` lì dentro. Strumenti *(scelta di Claude)*: se il suo `render/versioni-strumenti.json` è identico a quello attuale, usa la stessa cartella strumenti; se è diverso, la versione di riferimento gira con `OS_ENGINE_STRUMENTI` puntato a una cartella sua (accanto alla copia di lavoro), preparata una volta con il suo `render/scarica-strumenti.mjs`, così le due versioni non si sovrascrivono FFmpeg a vicenda. Le copie si riusano tra un banco e l'altro, una per commit, e si rimuovono con `npm run banco -- --pulisci`.
2. **Riscaldamento.** Un giro per versione su paper, scartato: assorbe la prima compilazione, le cache del disco e l'avvio a freddo di Chrome.
3. **Giri alternati.** Per ogni scena e ogni giro: A poi B nei giri dispari, B poi A nei pari, così nessuna delle due gode sempre dello stesso vantaggio di posizione. Ogni render è un **processo figlio** (`node <cartella della versione>/render/render.mjs … --avanzamento json`), uguale per le due versioni: isolamento completo, niente stato condiviso nello stesso Node. Il riferimento al motore nelle scene (`remotion` → `tempo/`) si risolve sulla cartella della versione che fa il render, quindi le scene della cartella attuale usano davvero il motore di riferimento (verificato in `compila.mjs`).
4. **Le scene sono sempre quelle della cartella attuale**, per tutte e due le versioni: il lavoro da fare è identico, cambia solo il motore. Se una scena usa qualcosa che la versione di riferimento non ha, quel render fallisce e il banco lo segnala per quella scena.
5. **Stato della macchina**, registrato all'inizio e alla fine: sistema, CPU, memoria libera, carico medio (solo Mac: su Windows Node lo riporta sempre a 0), alimentazione a batteria o a rete se ricavabile senza permessi. Serve a leggere il risultato, non a bloccarlo.

### Verdetto

Il tempo che conta è sempre quello **misurato da fuori**: dall'avvio del processo figlio alla sua uscita, uguale per video e PNG e per tutte le versioni *(scelta di Claude)*. Comprende compilazione e avvio di Chrome, che fanno parte di ciò che l'utente aspetta. Le `misure` per fase, quando ci sono (solo video), finiscono nel dettaglio e nel JSON e non entrano nel verdetto. Per le scene in PNG (drone, `--corso`) il dettaglio per fase non c'è.

Per ogni scena, da ogni coppia di giri si calcola il rapporto `dopo / prima`.

- **Più veloce:** tutti i rapporti sotto 1 **e** la mediana ≤ 0,97.
- **Più lento:** tutti sopra 1 **e** mediana ≥ 1,03.
- **Non distinguibile:** tutto il resto.

Il ±3% è il minimo che il banco considera reale; in più deve essere concorde in ogni giro. Con 3 giri è severo di proposito: per confermare un effetto piccolo si alzano i giri.

### Qualità e peso

- **Fedeltà** *(scelta di Claude)*: per paper e icone si decodificano i fotogrammi dell'MP4 e si confrontano con i riferimenti tramite `confrontaCartelle` di `test/ssim.mjs` della cartella attuale. È un confronto **solo prima/dopo**, senza `soglia()`: le soglie vengono da render PNG senza perdita e il video a 1 Mbit/s ci starebbe sempre sotto. Così però si vedono gli effetti di codifica e bitrate. Per il drone (PNG) si usa anche `soglia()` della piattaforma. Per `--corso` si confrontano i PNG del «dopo» con quelli del «prima». Si riportano medio e minimo per entrambe le versioni. Il banco **avvisa** se il «dopo» perde più di 0,0005 di SSIM medio rispetto al «prima» o, per il drone, se scende sotto la soglia. Avvisa e basta: la scelta resta a noi.
- **Peso:** dimensione dell'MP4 di paper e icone per le due versioni.
- La fedeltà si misura su un giro solo (il primo): è deterministica a parità di versione.

### Uscita

A schermo, una tabella per scena:

```
Banco os-engine — Mac Intel i9-9980HK, darwin-x64, 3 giri, prima: v0.1.3, dopo: cartella attuale (2 file modificati)
scena        prima (mediana)   dopo (mediana)   dopo/prima   giri            verdetto
paper        7,2 s             6,1 s            0,85         0,83 0,85 0,88  più veloce
icone        48,7 s            47,9 s           0,98         0,96 1,01 0,98  non distinguibile
drone f0-9   15,3 s            15,0 s           0,98         0,99 0,97 0,98  non distinguibile
fedeltà      paper 0,9987 → 0,9987 · icone 0,9979 → 0,9978 · drone 0,99643 → 0,99643 (soglia 0,996)
peso         paper 0,7 → 0,7 MB · icone 2,1 → 2,1 MB
dettaglio    screenshot per fotogramma: paper 410 → 330 ms · icone 405 → 400 ms
```

E un file JSON con tutto, comprese le misure per fase di ogni giro, in `banco/risultati/AAAA-MM-GG-HHMM-<sistema>.json`. La cartella è ignorata da git.

### Dove sta il codice

- `banco/banco.mjs` (comando) e `banco/statistica.mjs` (rapporti e verdetto, puro e testabile), script `"banco"` in `package.json`.
- Fuori dal pacchetto npm: `files` di `package.json` non cambia.
- Test in `test/banco.test.mjs`: verdetto (casi concordi, discordi, al limite del 3%), lettura delle opzioni, scelta delle opzioni comuni alle due versioni. Il giro completo non è nei test normali, perché lento e rumoroso; al massimo un test con un giro solo su paper.

### Interruzione

Ctrl+C ferma il render in corso, salva nel JSON i giri completati segnati come «interrotto» e non stampa verdetti su dati incompleti. Sul Mac il render si chiude da solo con SIGTERM. Su Windows il banco termina l'intero albero del processo figlio (`taskkill /T /F`), perché lì il render non riceve un segnale gestibile. In entrambi i casi poi chiama `pulisciOrfani()` della cartella attuale per i Chrome rimasti, e i file di uscita stanno in una cartella temporanea del banco che si cancella *(scelta di Claude)*. Le copie di lavoro git restano per il banco successivo, che le riusa.

## 6. Lasciato a chi costruisce

- Struttura interna dei moduli e nomi delle funzioni.
- Come ricavare in modo affidabile «carico» e «batteria» sui due sistemi senza permessi speciali; se un dato non si ottiene, si scrive «non disponibile».
- Formato esatto della tabella, purché contenga le colonne sopra.
- Se paper risulta troppo breve per misurare con stabilità (pochi secondi, dominati dall'avvio), ripeterlo più volte per giro e usare la somma; da decidere dopo una prima misura.
- Durata: la stima a calcolo (circa 7-8 minuti con 3 giri) supera i «circa 5 minuti» iniziali. Si misura al primo uso. Se le scene predefinite superano i 10 minuti, si accorcia icone (per esempio solo f0-f120 in PNG, l'intervallo già usato su Windows) prima di ridurre i giri.
- Messaggi d'errore, purché dicano cosa è fallito e su quale versione e scena.
