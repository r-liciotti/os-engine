# Scheda grafica nei render su Windows — progetto

Stato: bozza del 2026-12-02, da approvare da Riccardo. Misure di partenza: `piani/risultati-windows-gpu.md` (su `main`) e
`piani/risultati-windows-gpu-render.md` (ramo `gpu-windows`, `c3a702f`).

## 1. Perché

Su Windows Chrome headless disegna oggi senza scheda grafica: usa SwiftShader, cioè il processore. I video li fanno
anche i PC dei clienti, che possono avere una scheda grafica dedicata, una integrata nel processore, o tutte e due.
Misure sul portatile di prova (i9-11900H, RTX 3050 Ti, Intel UHD), render completo di elite (11511 fotogrammi):

| Grafica | Render completo | Lavoro del processore per fotogramma (prova breve) |
|---|---|---|
| Processore (SwiftShader) | 387–450 s | 170 ms |
| Scheda dedicata NVIDIA, 3 × 6 | 309–319 s (−24/−26%) | 115–137 ms |
| Scheda dedicata NVIDIA, 4 × 8 | 281 s (−33%) | 170 ms |
| Integrata Intel UHD | non misurato (prova breve: +7% di velocità) | 84 ms (la metà) |

Riccardo vuole che il motore usi la grafica che il PC ha: la dedicata perché è più veloce, l'integrata anche se non
fa prima, perché libera il processore e il PC del cliente resta usabile mentre il video si fa.

## 2. Obiettivi, non obiettivi, anti-obiettivi

Obiettivi:
- Su Windows ogni render sceglie da solo, in quest'ordine: **scheda dedicata → grafica integrata → processore**.
- Il motore sa e scrive quale grafica ha usato davvero (non quale ha chiesto).
- Un **registro della macchina**: se un cliente ha problemi di render, c'è un file da farsi mandare con cosa è successo.

Non obiettivi:
- Nessuna misura di velocità per decidere la grafica: decide l'ordine. (Proposta di una misura di sicurezza nella
  prova del PC, scartata da Riccardo: al suo posto il registro.)
- Mac e Linux restano come sono: sul Mac le opzioni grafiche non cambiano né velocità né pixel (misurato il 02/12).
- Nessuna modifica alle impostazioni di Windows del cliente (preferenza grafica per programma, registro di sistema).

Anti-obiettivi (sarebbe un fallimento anche se funziona):
- Un render che si ferma o esce sbagliato perché la scheda non va: la grafica non deve mai far fallire un render che
  col processore riuscirebbe.
- Test del motore che passano o falliscono a seconda della scheda del PC su cui girano.

## 3. Vincoli

- Pixel: con qualsiasi scheda le immagini sono quasi uguali ma non identiche a quelle del processore (SSIM dei video
  interi 0,9991, fotogramma peggiore 0,9938; NVIDIA e Intel quasi uguali tra loro). Due clienti con PC diversi avranno
  video leggermente diversi, a occhio invisibile. Accettato da Riccardo il 02/12 scegliendo di usare la scheda.
- I test di fedeltà di `win32-x64` (icone senza f121+ 0,98928, drone 0,98939) sono misurati col processore: con la
  scheda falliscono (0,9869 e 0,9862).
- Opzioni di Chrome misurate su Windows: `--enable-gpu --use-angle=d3d11` basta, anche senza `--ignore-gpu-blocklist`;
  con due schede `--force_high_performance_gpu` dà la dedicata. **Non verificato**: un'opzione che chieda apposta
  l'integrata su un PC che ha anche la dedicata (Chromium ha `--force_low_power_gpu`). Riccardo lo prova il 03/12.
  **Esito del 03/12** (`piani/risultati-windows-integrata.md` sul ramo `gpu-windows`): `--force_low_power_gpu` dà
  la Intel in 3 giri su 3, quindi il gradino `integrata` resta. Soglie con la scheda misurate lo stesso giorno
  (`piani/risultati-windows-scheda-soglie.md`): `shotcraft` 0,98167, `mosso` 0,98118.
- La lista dei driver difettosi di Chrome resta rispettata: niente `--ignore-gpu-blocklist`.
- La prova del PC (`render/prova-pc.mjs`) resta sotto i 90 secondi.

## 4. Approcci considerati

1. **La prova del PC misura con e senza scheda e sceglie** (una misura breve all'installazione). Scartato da Riccardo:
   l'ordine basta, e una scheda che non fa prima libera comunque il processore.
2. **Ordine fisso automatico, con controllo di cosa ha preso Chrome** — scelto. Nessuna misura: si chiede la grafica
   migliore, si legge quale ha dato Chrome, si scende al gradino dopo se non è una scheda.
3. **Opzione da accendere a mano.** Scartato: il cliente non la userebbe mai.

## 5. Cosa è deciso

### 5.1 La scelta della grafica a ogni render (solo Windows)

Gradini, nell'ordine:

| Gradino | Opzioni aggiunte a Chrome | Si tiene se il nome della grafica letto da Chrome è |
|---|---|---|
| `dedicata` | `--enable-gpu --use-angle=d3d11 --force_high_performance_gpu` | una scheda (non SwiftShader) |
| `integrata` | `--enable-gpu --use-angle=d3d11 --force_low_power_gpu` (se la prova del 03/12 conferma l'opzione) | una scheda (non SwiftShader) |
| `processore` | nessuna (come oggi) | sempre |

- Il nome si legge dalla pagina, come nelle prove di Windows: `WEBGL_debug_renderer_info` → `UNMASKED_RENDERER_WEBGL`
  (es. `ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU … Direct3D11 …)`, `ANGLE (Intel, Intel(R) UHD Graphics …)`,
  `ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device …))`). Contiene «SwiftShader» → è il processore.
- Su un PC con una sola scheda (il caso tipico: portatile da ufficio con solo l'integrata) il gradino `dedicata` dà
  già quella scheda: il nome del gradino dice cosa si è chiesto, il registro e il riepilogo riportano il nome vero.
- Si decide **col primo Chrome del render**; gli altri processi Chrome partono con le stesse opzioni (casi in cui
  differiscono: §5.8). Se un gradino fa fallire l'avvio di Chrome o la lettura del nome, si scende al gradino dopo (un
  errore della grafica non ferma il render: anti-obiettivo).
- Se l'opzione per l'integrata non funziona (prova del 03/12), il gradino `integrata` si toglie e restano
  `dedicata → processore`; su PC con la sola integrata non cambia niente.
- A fine render si rilegge il nome dal primo Chrome: se è cambiato (Chrome è tornato al processore perché la scheda si
  è bloccata) il render non fallisce, ma il cambio va nel riepilogo e nel registro.

### 5.2 Forzare il processore

- Variabile d'ambiente `OS_ENGINE_GRAFICA=processore` (e opzione `grafica: 'processore'` di `renderVideo`): salta i
  gradini. Serve all'assistenza (un cliente con un driver che dà problemi) e ai test.
- Sotto `node --test` (`NODE_TEST_CONTEXT`, la stessa regola di `scegliParallelo`) si usa sempre il processore, salvo
  test che chiedono la scheda apposta: così i test danno lo stesso esito su ogni PC.
- Valori ammessi: `auto` (predefinito) e `processore`. Un valore diverso è un errore chiaro, non un'ipotesi.

### 5.3 Prova del PC

- La prova chiama già `renderVideo`, quindi misura processi e schede **con la grafica che useranno i render** (con la
  RTX 4 × 8 rendeva più di 3 × 6, col processore no).
- `VERSIONE_PROVA` passa da 1 a 2: le configurazioni salvate prima sono state misurate col processore e vanno rifatte.
- `configurazione-pc.json` registra anche la grafica con cui è stata fatta la prova (gradino e nome). Se al render la
  grafica ottenuta è diversa (driver cambiato, scheda tolta) la scelta di processi e schede si usa lo stesso, ma il
  riepilogo suggerisce di rifare la prova. Il nome della grafica non entra nell'impronta del PC: leggerlo richiede
  di avviare Chrome, e l'impronta si calcola senza.

### 5.4 Registro della macchina

- File `<cartella strumenti>/registro-render.jsonl`, una riga JSON per render (anche falliti), scritta a fine render.
- Contenuto: data e ora, versione del motore, sistema e versione, processore, core, RAM, versione di Chrome;
  schede grafiche viste da Chrome (`SystemInfo.getInfo` del protocollo DevTools: produttore, modello, versione del
  driver), gradini provati con l'esito di ciascuno, grafica usata (nome letto) e se è cambiata a fine render;
  processi × schede con l'origine; fotogrammi, durata e fasi; esito ed eventuale messaggio d'errore.
- Niente percorsi di file né nomi di corsi o clienti: il file deve potersi mandare all'assistenza così com'è.
- Tenuto corto: al massimo le ultime 200 righe (si tagliano le più vecchie alla scrittura).
- Un errore nello scrivere il registro non fa mai fallire il render.
- Anche la prova del PC scrive una riga (tipo `prova`), con la grafica usata.
- `os-engine-strumenti` stampa dov'è il file, così si può dire al cliente quale mandare.

### 5.5 Riepilogo del render

Il riepilogo che `os-engine-render` stampa già (parallelo, fasi) aggiunge una riga, per esempio
`grafica: NVIDIA GeForce RTX 3050 Ti Laptop GPU (scheda, gradino dedicata)` oppure `grafica: processore`. Con
`--avanzamento json` lo stesso dato va nell'evento `fine` e nel risultato di `renderVideo` (`grafica: { gradino, nome,
cambiata }`).

### 5.6 Test

- Unità: la scelta del gradino dal nome letto (SwiftShader → si scende; nome NVIDIA/Intel/AMD → si tiene; errore di
  avvio → si scende; Mac/Linux → nessun gradino), la lettura di `OS_ENGINE_GRAFICA`, il registro (forma della riga,
  taglio a 200, nessun percorso, errore di scrittura ignorato), `VERSIONE_PROVA` 2.
- I test di fedeltà attuali restano col processore e con le soglie di oggi.
- Nuovo test pesante, solo Windows e solo se il PC ha una scheda: render di paper, icone e drone con la scheda,
  confronto con i riferimenti con soglie proprie della scheda, misurate sul PC di prova di Riccardo. Sulla CI di
  GitHub (macchine senza scheda) si salta da solo, dicendolo.

### 5.7 Verifica (cosa vuol dire «fatto»)

- `npm test` verde su Mac e sulla CI (Mac e Windows).
- Sul PC Windows di Riccardo: render completo di elite senza variabili, con la RTX nel riepilogo e nel registro, tempo
  in linea con le misure (circa 280–320 s); lo stesso con `OS_ENGINE_GRAFICA=processore` (circa 390–450 s, SwiftShader
  nel riepilogo); prova del PC rifatta e registrata con la grafica.
- Il registro aperto a mano: leggibile, senza percorsi.

### 5.8 Casi limite (decisi da Claude dopo la lettura del revisore, da confermare con l'approvazione)

- **Cache dei pezzi.** La grafica entra nella chiave dei pezzi (`contestoCache` in `render/render.mjs`): `processore`
  oppure `scheda` col nome letto. Un video non mescola mai pezzi di grafiche diverse, e un cambio di driver o di scheda
  rifà i pezzi una volta, come già succede quando cambia la versione di Chrome. Quindi la grafica si decide **prima** di
  calcolare le chiavi: all'inizio del render, prima della fase dei fotogrammi. Le cache esistenti si rifanno una volta
  (la chiave cambia per tutti, anche sul Mac, dove il valore è sempre il nome letto).
- **Scheda che si blocca a metà render.** Si registra soltanto: i fotogrammi disegnati dopo il ritorno al processore
  sono corretti, cambiano solo i pixel di quanto già accettato al §3. «Uscire sbagliato» (anti-obiettivo) vuol dire
  contenuto sbagliato, non questo. Nessun controllo periodico né riavvio.
- **Processi Chrome con grafica diversa.** Il nome si legge da ogni processo Chrome all'avvio (costa millisecondi).
  Se uno dei processi non parte al gradino scelto, si chiudono tutti e si riparte dal gradino dopo. Se partono tutti
  ma uno ha SwiftShader mentre il primo ha una scheda, il render va avanti (i fotogrammi sono corretti) e il registro
  riporta il nome di ogni processo; il riepilogo dice «misto». Nel caso misto la chiave di cache usa `processore`, così
  da non salvare pezzi sotto il nome di una scheda che non li ha disegnati tutti.
- **Anteprima.** Resta come oggi, senza scheda: la usa una persona, un fotogramma per volta, e non ne guadagna.
- **Prova del PC.** Ogni chiamata di `renderVideo` decide per conto suo: leggere il nome costa millisecondi, e la prova
  misura così esattamente quello che faranno i render.
- **Soglie del test con la scheda.** Il piano contiene un prompt per il PC Windows di Riccardo, che misura i minimi SSIM
  con la NVIDIA e con la Intel (come le prove del 02/12); le soglie del test sono il minimo dei due meno lo stesso
  margine usato per le soglie di oggi. I valori del 02/12 sono già vicini (icone senza f121+: 0,98690 NVIDIA, 0,98667
  Intel; drone 0,98618 e 0,98621). Il test usa la scheda che il PC dà; schede di altri produttori (AMD) non misurate:
  se un giorno il test fallisce su una di queste, si aggiungono le sue misure.
- **Esito della prova del 03/12.** Il gradino `integrata` resta solo se sul PC di Riccardo (che ha NVIDIA e Intel)
  l'opzione fa leggere «Intel» nel nome. Se dà la NVIDIA, SwiftShader o un errore, il gradino si toglie.
- **Riservatezza del registro.** I messaggi d'errore si tengono (servono all'assistenza) ma ripuliti: la cartella
  utente diventa `~`, la cartella di lavoro del render diventa `<cartella>`, e ogni altro percorso assoluto resta solo
  col nome del file. Il nome del processore e della scheda non sono dati personali e restano.
- **Più render insieme.** Ogni riga si aggiunge in coda con una sola scrittura (`appendFileSync` di una riga intera).
  Il taglio alle ultime 200 righe si fa solo quando il file supera le 400, riscrivendo con file temporaneo e rinomina
  come `configurazione-pc.json`; nel caso raro di due tagli insieme si può perdere una riga, accettato.

## 6. Lasciato a chi costruisce

- Come leggere il nome della grafica (pagina dedicata o la prima scheda del render), purché non rallenti l'avvio in
  modo visibile.
- Dove stanno le funzioni (in `render/chrome.mjs` o in un file nuovo `render/grafica.mjs`).
- I nomi dei campi del registro, purché coprano l'elenco del §5.4.
- Il gradino `integrata` dipende dalla prova del 03/12: il piano lo tiene come passo separato, da togliere se
  l'opzione non funziona.
