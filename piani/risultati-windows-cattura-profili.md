# Risultati prova Windows — profili di Chrome riusati dalla cattura nel canvas

Data: 29 dicembre 2026. Stesso PC di `piani/risultati-windows-cattura-tempi.md` (i9-11900H, 16 GB, NVIDIA RTX 3050 Ti Laptop,
Windows 11 Pro 10.0.26300). Ramo `nuova-cattura` (`740008d`), os-engine 0.4.2, Google Chrome 159.0.8154.113. Prova eseguita da
Claude Code (Opus 5.6) seguendo `piani/prompt-prova-windows-cattura-profili.md`. Il motore non è stato modificato.

## In breve

1. **Il riuso dei profili funziona.** Sei render del corso di fila hanno usato le stesse due cartelle, con `Default` bloccata, sempre nel
   canvas e senza tornare agli screenshot.
2. **Non si accumula più niente:** nessuna cartella nuova in `profili`, nessun `.pid` rimasto, `profili-canvas` ferma a 117 MB.
3. **Fedeltà:** primo e terzo video con 0 fotogrammi diversi su 11.511.
4. **I tempi oggi variano molto: da 135 a 243 s.** Le due misure lente sono venute dopo l'apertura del Chrome personale e senza pause.
   Con 60 s di pausa, sugli stessi profili, il corso è sceso a 135-171 s: il riuso da solo non spiega la lentezza. La causa non è provata.
5. **Test:** nessuno fallito, 41 passati e 2 saltati su 43.
6. **Promo non misurato:** il suo progetto non è su questo PC.

## I render del corso

Tutti con `--cattura canvas` e il parallelismo predefinito (2 processi × 8 schede). I primi tre sono quelli del prompt, uno dopo
l'altro. Gli altri tre sono stati aggiunti, con 60 s di pausa prima di ognuno, per capire perché i tempi variavano.

| # | Da fuori | `secondi` | avvio Chrome | apertura schede | controllo | fotogrammi | chiusura FFmpeg e audio |
|---|---|---|---|---|---|---|---|
| 1 | 142,3 | 142,0 | 1,6 | 4,0 | 11,0 | 104,5 | 16,3 |
| 2 | 243,0 | 242,6 | 2,9 | 8,7 | 12,9 | 184,2 | 28,5 |
| 3 | 218,5 | 218,1 | 4,9 | 6,7 | 12,7 | 178,3 | 11,2 |
| 4 (con pausa) | 135,0 | 134,7 | 1,5 | 4,6 | 10,6 | 103,3 | 10,7 |
| 5 (con pausa) | 137,7 | 137,4 | 1,5 | 3,9 | 9,3 | 100,0 | 18,6 |
| 6 (con pausa) | 170,5 | 170,3 | 1,5 | 4,2 | 10,3 | 134,0 | 16,4 |

- Medie: 201,3 s i primi tre, 147,7 s gli altri tre, 174,5 s tutti e sei. Ieri, con profili nuovi: 165,2 s su due render.
- Metodo usato: canvas in tutti e sei, `motivo` assente, 514 fotogrammi con lo screenshot. `profiliRimasti` assente nel registro.
- `sviluppo/confronta-video.mjs` tra il render 1 e il 3: 11.511 confrontati, **0 diversi** (dettaglio massimo 5, zona massima 1).

## I profili

| Momento | `profili` | `profili-canvas` | `.pid` rimasti |
|---|---|---|---|
| Prima di tutto | 11 cartelle, 556 MB | non esiste | – |
| Dopo i test | 11, 556 MB | 1 cartella, 53,7 MB | 0 |
| Dopo il render 1 | 11, 556 MB | 2 cartelle, 116,8 MB | 0 |
| Dopo il render 2 | 11, 556 MB | 2 cartelle, 116,8 MB | 0 |
| Dopo il render 3 | 11, 556 MB | 2 cartelle, 116,8 MB | 0 |
| Dopo il render 6 | 11, 556 MB | 2 cartelle, 116,9 MB | 0 |

- `profili-bloccati` non esiste. Gli 11 profili in `profili` sono quelli bloccati delle prove di ieri. Altri 8 sono nelle cartelle
  temporanee usate nella seconda prova. Nulla è stato cancellato a mano.
- `Default\Preferences` da PowerShell: **accesso negato** (Win32 5, NTSTATUS `0xC0000022`) in tutti i controlli, su `1` già dopo i test e su
  `2` dopo il render 1. Le date di creazione di `Default` non cambiano: le cartelle sono state davvero riusate, non rifatte.

## Provato

- Il Chrome installato si avvia e lavora su un profilo con `Default` bloccata agli altri programmi: 6 render su 6.
- **Il blocco colpisce anche il Chrome headless shell 149 del motore.** Il test «Chrome troppo vecchio» lo avvia apposta sul profilo riusato
  `1`: in quel momento sono comparsi 20 errori, quasi tutti «Accesso negato (0x5)» o cache non creata. Il test passa comunque.
- Quel Chrome ha scritto gli errori in un file `debug.log` **nella radice del repository**, che git non ignora. Succede solo con i test e
  va tenuto fuori dai commit.
- Nei render 4, 5 e 6 la scheda ha segnalato il freno termico (`SW thermal slowdown`) in 34 letture su 44, fino a 86 °C, e il processore è
  sceso a tratti al 31% della velocità di base. Nei render 1, 2 e 3 calore e velocità non sono stati registrati.

## Supposto

- **I render 2 e 3 potrebbero essere lenti per il calore, per il Chrome personale aperto alle 09:47, o per entrambi.** Il Chrome era ancora
  aperto durante i render 4, 5 e 6, ma quasi fermo. Il freno termico c'è stato in misura simile anche nei render 4 e 5, veloci: da
  solo non basta a spiegare la differenza.
- **Il blocco sembra opera di un filtro che riconosce il programma, forse l'antivirus ESET.** Non è stato verificato nel suo registro.

## Test

- `node --test test/cattura-canvas.test.mjs`: 26 passati su 26.
- `node --test test/strumenti.test.mjs`: 15 passati, 0 falliti, 2 saltati su 17: «rinomina e rinominaSync» (chmod non blocca le cartelle su
  Windows) e «FFmpeg GPL rifiutato» (nessun FFmpeg GPL sul computer).

## Condizioni

- PC alla corrente, profilo energetico «Bilanciato», una misura alla volta. Aperti: Chrome personale dalle 09:47, Discord e programmi
  leggeri. Durante il render 4 sono state fatte alcune letture dello stato dei processi.
- Il progetto del corso è rimasto invariato (elenco dei file, dimensioni e date uguali prima e dopo).
