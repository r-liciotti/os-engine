# Risultati prova Windows — tempi veri della cattura nel canvas e profili di Chrome bloccati

Data: 28 dicembre 2026. Stesso PC di `piani/risultati-windows-cattura-colori.md` (i9-11900H, 16 GB, NVIDIA RTX 3050 Ti Laptop,
Windows 11 Pro 10.0.26300). Ramo `nuova-cattura` (`68365d8`), os-engine 0.4.2, Google Chrome 159.0.8154.113 per il canvas,
Chrome headless shell 149.0.7790.0 per gli screenshot. Prova eseguita da Claude Code (Opus 5.6) seguendo
`piani/prompt-prova-windows-cattura-tempi.md`. Il motore non è stato modificato.

## In breve

| Configurazione | Tempo vero medio (2 render) | Guadagno |
|---|---|---|
| Screenshot (4 × 8) | 314,8 s | – |
| Canvas 1 × 8 | 187,1 s | 1,68 volte |
| **Canvas 2 × 8 (predefinito)** | **165,2 s** | **1,91 volte** |

1. **Il canvas è quasi due volte più veloce, con 0 fotogrammi diversi su 11.511.**
2. **`secondi` ora è il tempo vero:** differisce da quello misurato da fuori di 0,2-0,3 s.
3. **2 × 8 batte 1 × 8** in entrambe le passate: il predefinito va bene. L'indicazione contraria della prova precedente veniva da
   misure singole.
4. **Profili bloccati: non sono i permessi e non è un file rimasto aperto.** Il blocco dipende da quale programma chiede
   l'accesso: `chrome.exe` legge lo stesso file che PowerShell e il motore non possono aprire. Il sospettato è l'antivirus
   (ESET Security), ma non è provato.
5. **I profili non si liberano da soli:** dopo 10 minuti sono ancora bloccati, e quelli delle prove precedenti lo sono da ore. Ogni
   render lungo nel canvas lascia circa 50 MB per ogni Chrome usato.
6. **Test:** tutti passati (26 su 26 e 14 su 16, con 2 saltati).

## I sei render del corso

Nell'ordine del prompt, con 60 s di pausa tra uno e l'altro.

| # | Metodo | Da fuori | `secondi` | compilazione | avvio Chrome | apertura schede | controllo | fotogrammi | chiusura FFmpeg e audio | MB | Profili rimasti |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | screenshot | 305,2 | 305,0 | 2,3 | 1,4 | 0,4 | – | 288,5 | 10,9 | 61,3 | nessuno |
| 2 | canvas 1 × 8 | 186,6 | 186,4 | 1,9 | 1,0 | 4,4 | 11,6 | 151,6 | 12,7 | 34,3 | 1 |
| 3 | canvas 2 × 8 | 165,8 | 165,6 | 2,1 | 1,5 | 3,7 | 11,5 | 130,8 | 12,6 | 34,3 | 2 |
| 4 | canvas 2 × 8 | 164,5 | 164,3 | 2,4 | 1,7 | 3,9 | 11,7 | 128,5 | 12,8 | 34,3 | 2 |
| 5 | canvas 1 × 8 | 187,6 | 187,4 | 2,7 | 0,9 | 3,9 | 11,0 | 152,3 | 13,4 | 34,3 | 1 |
| 6 | screenshot | 324,3 | 324,1 | 2,9 | 1,2 | 0,4 | – | 306,2 | 11,8 | 61,3 | nessuno |

- Il metodo richiesto è sempre quello usato: nessun ritorno agli screenshot, `motivo` assente.
- Ogni render nel canvas: 514 fotogrammi con lo screenshot, `cattura.video` 39 fotogrammi, dettaglio 16, zona 4.
- `profiliRimasti` è sempre `EPERM`, 204 file per profilo.
- `compilazione` cresce da 1,9 a 2,9 s: comprende il secondo al massimo dedicato ai profili vecchi. Non è stato misurato altro.
- La scheda è rimasta sui 78-83 °C in media in tutti i render. Un settimo render 1 × 8, fatto solo per la diagnosi, ha dato 189,6 s.
- `sviluppo/confronta-video.mjs` tra il render 1 e il 2: 11.511 confrontati, **0 diversi** (dettaglio massimo 27, zona massima 8).

## Profili bloccati

### Situazione all'inizio

- 12 profili delle prove di oggi: 4 nella cartella temporanea normale e 8 in quelle usate nella prova precedente. Ognuno ha 204 file
  (uno 205) e circa 50 MB. Ultimo avvio di Windows: 14 dicembre 2026, 08:58.
- Alla fine sono 19, circa 964 MB in tutto. Nessuno è stato cancellato a mano.

### Provato

Misurato sul profilo lasciato dal settimo render, subito dopo la fine; i punti 1 e 3 valgono anche per 4 profili più vecchi controllati.

1. **È bloccata la cartella `Default` con tutto il contenuto, e solo quella:** 170 file e 55 cartelle. Gli altri 34 file e 32 cartelle
   sono liberi.
2. **Errore:** `UnauthorizedAccessException`, HResult `0x80070005`, Win32 **5**, sia con `File.Open` sia con `File.Delete`. Dopo `Delete` il file
   è ancora nell'elenco.
3. **Il codice interno di Windows è `0xC0000022`** (accesso negato). Non è `0xC0000043` (file in uso) né `0xC0000056` (cancellazione in
   sospeso). Leggere i soli attributi è permesso.
4. **I permessi non c'entrano:** l'utente ha il controllo completo su file e cartella, e il descrittore di sicurezza di un file bloccato
   è identico a quello di un file libero dello stesso profilo. Attributi normali (`Archive`, `Directory`).
5. **Nessun processo rimasto:** nessuno cita il profilo nella riga di comando e nessun `chrome.exe` è senza genitore.
6. **Il tempo non basta:** il render di un fotogramma dopo 1, 5 e 10 minuti ha trovato e lasciato 204 file.
7. **Dipende da chi chiede:** `Default\Preferences` è negato a PowerShell, ma un altro `chrome.exe`, avviato con un profilo separato, lo legge
   per intero.
8. **Non succede ai Chrome che vivono poco:** il profilo di quel Chrome, aperto pochi secondi, ha la cartella `Default` tutta libera. Anche i
   render brevi non lasciano profili.
9. **Non succede con gli screenshot** (Chrome headless shell 149).

### Supposto

- **Un filtro sui file nega l'accesso ai programmi diversi da Chrome.** È la spiegazione che torna con i punti 3, 4 e 7.
- **Il filtro potrebbe essere di ESET Security 20.0.7.0**, attivo sul PC con il suo driver `eamonm`; il filtro di Microsoft Defender è
  fermo. Una protezione dei dati del browser darebbe questo comportamento. Non è stato verificato: servirebbe guardare il registro
  di ESET o provare con un'esclusione, e il prompt vieta di toccare l'antivirus. Sono attivi anche altri filtri di Windows, non esclusi.
- **La protezione sembra scattare dopo che Chrome è rimasto aperto un certo tempo.** La soglia non è stata cercata.

### Da provare, a scelta di chi gestisce il PC

- Cercare nel registro di ESET le operazioni bloccate su `os-engine\profili` alle 16:41 del 28 dicembre 2026.
- Se è ESET, valutare con chi lo amministra un'eccezione per quella sola cartella.

## Test

- `node --test test/cattura-canvas.test.mjs`: 26 passati su 26. Il test «ritorno agli screenshot: colori sbagliati nel video codificato», prima
  fallito, ora passa. `secondi 16.66, veri 16.72`.
- `node --test test/strumenti.test.mjs`: 14 passati, 0 falliti, 2 saltati su 16: «rinomina e rinominaSync» (chmod non blocca le cartelle su
  Windows) e «FFmpeg GPL rifiutato» (nessun FFmpeg GPL sul computer).

## Condizioni

- Cartella temporanea normale, PC alla corrente, una misura alla volta. Android Studio, il Chrome personale e programmi leggeri erano
  aperti; durante le misure sono stati letti alcune volte i file di stato.
- Per la diagnosi è stato fatto un settimo render del corso, non previsto dal prompt, così da esaminare un profilo appena lasciato.
- Il progetto del corso è rimasto invariato (elenco dei file, dimensioni e date uguali prima e dopo).
