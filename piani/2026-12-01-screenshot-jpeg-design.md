# Screenshot JPEG nei video — progetto

Data: 2026-12-01. Primo intervento del passo 2 (render più veloce), misurato con il banco di prova.

## 1. Perché

Il banco e le misure singole mostrano che il tempo del render va quasi tutto negli screenshot di Chrome, non nel disegno della scena:

| fotogramma (1920×1080, una scheda) | disegno | screenshot PNG (oggi) | screenshot JPEG 95 |
|---|---|---|---|
| icone f60 | ~12 ms | 407 ms | 145 ms |
| icone f120 | ~12 ms | 487 ms | 157 ms |
| paper f30 | ~10 ms | 166 ms | 103 ms |

Lo screenshot JPEG costa circa un terzo del PNG sui fotogrammi ricchi; circa 100 ms sono un costo fisso di Chrome che nessun formato evita. Più processi Chrome aiutano poco (icone 35 → 33 s), togliere il ritaglio dà poco e in modo incostante.

## 2. Obiettivi, non obiettivi, anti-obiettivi

**Obiettivi**
- Nei **video** (`renderVideo`, riga di comando senza `--frame`) tutti gli screenshot sono JPEG, **compresi i campioni del mosso**. Decisione di Riccardo, dopo aver guardato il drone completo PNG contro JPEG affiancati: «Sì, solo JPEG».
- Render dei video più veloce, verificato con `npm run banco -- --contro v0.1.3` sul Mac e poi sul PC.
- Funziona uguale su Mac e Windows.

**Non obiettivi**
- I fotogrammi PNG (`renderFotogrammi`, `--frame`) restano screenshot PNG senza perdita: sono i riferimenti dei test di fedeltà e le loro soglie (`test/ssim.mjs`) vengono da lì. Con JPEG il drone scenderebbe a SSIM 0,988 contro la soglia 0,996.
- Nessuna opzione per tornare al PNG nei video e nessuna opzione sulla qualità JPEG: Riccardo ha scelto «solo JPEG». Per tornare indietro c'è la versione precedente del motore.
- L'anteprima non cambia.
- Nessun'altra ottimizzazione (più processi, cache delle scene) in questo lavoro.

**Anti-obiettivi**
- Colori sbagliati: il test del marchio (`#E30613` entro 3 livelli, decodificato in BT.709) deve restare verde.
- Processi FFmpeg in più lasciati in giro dopo un errore o un'interruzione (anche su Windows).
- Più memoria senza limite: oggi il riordino tiene al massimo `2 × schede + 2` fotogrammi in attesa; deve restare limitato.
- Un mosso diverso da quello approvato: la media dei campioni resta una media aritmetica a pesi uguali di tutti i campioni del fotogramma.

## 3. Vincoli

- **FFmpeg non accetta un flusso che mescola JPEG e PNG** (`image2pipe`): provato, si ferma al primo cambio. Il flusso verso FFmpeg deve avere un formato solo.
- **Il motore non sa decodificare JPEG**: `png-media.mjs` decodifica PNG con lo zlib di Node. Nessuna dipendenza nuova se non serve davvero (vincolo del progetto). FFmpeg del motore ha il decodificatore `mjpeg` su Mac e Windows.
- Nella prova usa e getta, decodificare ogni campione con un FFmpeg avviato apposta (un avvio per campione) ha mangiato il guadagno: drone f0-9 in 50 s contro 52 del PNG.
- **Un FFmpeg che resta acceso non restituisce subito l'immagine decodificata** (verificato dal revisore del documento con l'FFmpeg 9.0.3 del motore): con `jpeg_pipe`/`mjpeg` niente esce finché stdin non si chiude; con `image2pipe -c:v mjpeg -probesize 32` le immagini escono con 2-3 JPEG di ritardo, perché la fine di un'immagine si riconosce dall'inizio della successiva. Un decodificatore sempre acceso per scheda bloccherebbe l'ultimo campione di ogni fotogramma e, con il riordino a `LIMITE`, potrebbe bloccare le schede a vicenda.
- Il numero di campioni del mosso si conosce **prima** del primo screenshot del fotogramma (`window.__vai` lo restituisce).
- Le dimensioni dello screenshot dipendono da `scala` (`deviceScaleFactor`).
- Codifica finale invariata: filtro `FILTRO_BT709` da RGB, `codificatoreH264` (VideoToolbox 1 Mbit/s sul Mac, `h264_mf` qualità 95 su Windows), etichette BT.709.

## 4. Approcci considerati

1. **JPEG nei fotogrammi normali, mosso in PNG come oggi.** Guadagno sulla maggior parte dei fotogrammi, mosso identico. Scartato da Riccardo a favore del 2 dopo aver visto il confronto.
2. **JPEG ovunque nei video, anche nei campioni del mosso.** Scelto. Serve decodificare i JPEG per fare la media.
3. **Solo ritocchi al PNG** (niente ritaglio, altre opzioni di Chrome). Guadagno piccolo nelle misure.

Per il punto 2, come fare la media dei campioni JPEG:
- **(a) Un FFmpeg per ogni fotogramma col mosso** *(scelta di Claude, dopo la verifica del revisore)*: riceve su stdin tutti i campioni JPEG del fotogramma, stdin si chiude, ne fa la media (filtro `tmix` a pesi uguali) e restituisce un JPEG. Un avvio per fotogramma col mosso, non per campione: costa decine di millisecondi contro i secondi risparmiati sugli screenshot di quel fotogramma (fino a 12). I fotogrammi senza mosso vanno a FFmpeg finale così come escono da Chrome. Il flusso verso FFmpeg finale è tutto JPEG (`image2pipe -c:v mjpeg`), nessuna immagine grezza in memoria. Costo: sui fotogrammi col mosso c'è una seconda compressione JPEG, ad alta qualità.
- (b) Un decodificatore sempre acceso per scheda e flusso grezzo (RGB) verso FFmpeg finale: scartato per il ritardo descritto nei vincoli.
- (c) Un decodificatore JPEG in JavaScript (dipendenza nuova): scartato, perché la decodifica in Node blocca il processo principale, che serve tutte le schede, e il vincolo chiede di evitare dipendenze se non servono davvero.

## 5. Cosa è deciso

- **Screenshot nei video:** `Page.captureScreenshot` con `format: 'jpeg'`, `quality: 95`, `optimizeForSpeed: true`, stesso ritaglio di oggi. Qualità 95 è quella che Riccardo ha guardato e approvato *(costante nel codice, scelta di Claude)*.
- **Fotogrammi senza mosso:** il JPEG di Chrome va diretto a FFmpeg finale.
- **Fotogrammi col mosso:** tutti i campioni JPEG vanno a un FFmpeg avviato per quel fotogramma, che restituisce la loro media come JPEG ad alta qualità (filtro `tmix` a pesi uguali, codifica `mjpeg`). L'FFmpeg del fotogramma entra in `controllo.figli`, così viene fermato su errore o interruzione come l'FFmpeg finale; se esce con errore, il render si ferma con il suo messaggio.
- **FFmpeg finale:** legge `-f image2pipe -c:v mjpeg` al posto di `-c:v png`; filtro `FILTRO_BT709`, codificatore ed etichette invariati. I JPEG di Chrome sono YCbCr a gamma piena: la conversione in BT.709 a gamma limitata deve dare gli stessi colori di oggi (lo controlla il test del marchio).
- **Riordino e memoria:** stesso meccanismo di oggi (`pronti`, `LIMITE`, attesa di `drain`), con JPEG da 0,1-0,5 MB invece di PNG da 0,5-2,5 MB: la memoria in attesa scende.
- **`renderFotogrammi` e `png-media.mjs`:** invariati.
- **Verifica:**
  - suite normale e pesante verdi su Mac (in locale) e su Windows (CI), compreso il test dei colori del marchio;
  - `npm run banco -- --contro v0.1.3` sul Mac a macchina libera: atteso «più veloce» su paper e icone, con l'avviso di perdita di fedeltà sul video, atteso e accettato. Il banco misura il drone in PNG (`--frame`), che non cambia, quindi lì atteso «non distinguibile»;
  - il mosso nei video, che il banco non misura, si misura a parte: drone completo in video con la v0.1.3 e con la versione nuova, uno dopo l'altro a macchina libera *(scelta di Claude: evita di estendere il banco ai video parziali per una sola verifica)*;
  - un video completo del drone da far guardare a Riccardo dal motore vero, non dalla prova.
- **Decisione sul mosso dopo la misura** (Riccardo): se il drone completo in video **non** è più veloce con il JPEG, il mosso torna in PNG (approccio 1: JPEG solo sui fotogrammi senza mosso). Se è più veloce, il mosso in JPEG resta solo dopo che Riccardo ha guardato e approvato il video del drone fatto dal motore vero. In ogni caso il giudizio sulla qualità del mosso è suo.
- **Rilascio** (nuova versione, aggiornamento di videocorsi) solo su richiesta di Riccardo, dopo il banco.

## 6. Lasciato a chi costruisce

- La qualità della ricodifica JPEG dei fotogrammi col mosso (`-q:v` di `mjpeg`) e come passare i campioni a `tmix` (numero di campioni noto in anticipo).
- Come raccogliere lo stdout dell'FFmpeg del fotogramma e gli errori.
- I test: almeno il flusso JPEG verso FFmpeg (colori del marchio), la media dei campioni JPEG (fotogramma col mosso di prova, confrontato con la media attesa entro una tolleranza), la pulizia degli FFmpeg dei fotogrammi su interruzione; i test di `test/render.test.mjs` restano.
- Aggiornare commenti e LEGGIMI dove dicono che i fotogrammi del video sono PNG.
