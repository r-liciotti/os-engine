# Risultati prova Windows — cattura nel canvas contro screenshot

Data: 28 dicembre 2026. PC: i9-11900H (8 core, 16 thread), 16 GB, NVIDIA RTX 3050 Ti Laptop + Intel UHD, Windows 11 Pro
10.0.26300. Ramo `nuova-cattura` (`f2088e1`), os-engine 0.4.2, Google Chrome 159.0.8154.113 per il canvas, Chrome headless
shell 149.0.7790.0 per gli screenshot. Prova eseguita da Claude Code (Opus 5.6) seguendo
`piani/prompt-prova-windows-cattura.md`. Il motore non è stato modificato.

## In breve

1. **Su Windows il canvas è più veloce ma non è fedele: non è pronto.** Il corso passa da 280,6 a 178,0 s (1,58 volte),
   però 6.218 fotogrammi su 11.511 risultano diversi (sul Mac 0).
2. **Causa più probabile: gamma dei colori allargata due volte** quando disegna la scheda. I grigi chiari diventano bianchi:
   spariscono sfondi, riquadri, bordi e linee sottili. `#E30613` (227,6,19) esce 243,0,4.
3. **Il controllo prima del render non se ne accorge**: ha dato esito buono (dettaglio 15, zona 2) sul corso sbagliato.
4. **Tre test su 22 falliscono** (posto dei fotogrammi, colori BT.709, piani in 3D). Uscita completa più sotto.
5. **Mosso:** nella scena di 6 fotogrammi il canvas perde le linee sottili; in quella di 105 il motore torna da solo agli
   screenshot, quindi la velocità del canvas col mosso **non è misurata**.

## Tabella

| Video | Metodo | fps | Secondi totali | MB | SSIM medio / minimo | Fotografati | Fotogrammi diversi | Disegno | Motivo |
|---|---|---|---|---|---|---|---|---|---|
| Mosso, 6 fotogrammi (solo fedeltà) | screenshot | 1,8 | 5,5 | 0,31 | 0,99395 / 0,99209 | – | – | – | – |
| | canvas | 0,5 | 20,5 | 0,04 | 0,98494 / 0,98471 | 6 | 6 su 6 | processore | `motivoDisegno`: fotogramma 0: mosso |
| Mosso, 105 fotogrammi | screenshot | 3,1 | 36,1 | 4,45 | 0,99047 / 0,98689 | – | – | – | – |
| | canvas → **screenshot** | 2,9 | 38,9 | 4,45 | 0,99047 / 0,98689 | – | 0 su 105 (stesso metodo) | – | `motivo`: fotogramma 43 diverso tra canvas e screenshot (dettaglio 37, zona 4) |
| Corso, 1ª passata | screenshot | 43,1 | 280,6 | 61,38 | 0,99882 / 0,99728 | – | – | – | – |
| | canvas | 81,3 | 178,0 | 33,05 | 0,99216 / 0,98133 | 514 | 6.218 su 11.511 | scheda | – |
| Corso, 2ª passata | screenshot | 39,4 | 351,5 | 61,23 | 0,99896 / 0,99834 | – | – | – | – |
| | canvas | 81,9 | 221,7 | 33,05 | 0,99216 / 0,98124 | 514 | 6.218 su 11.511 | scheda | – |

- **Ripetizione:** `guadagnoFotogrammi` 1,89 e 2,08 (circa 10% di scarto, tutto dagli screenshot: 43,1 e 39,4 fps),
  `guadagnoTotale` 1,58 e 1,59.
- **Seconda passata:** la compilazione è durata 46,8 s con entrambi i metodi, contro 0,4 e 0,3 s nella prima. Causa non
  cercata. Senza la compilazione: 304,7 → 174,9 s.
- **Confronto col Mac (i9-9980HK):** corso 222 → 160 s, con gli stessi 514 fotogrammi presi con lo screenshot.
- **Promo:** non misurato, il progetto non è su questo PC.
- **Peso:** nel corso il canvas usa il bitrate predefinito, lo screenshot una qualità costante: i MB non sono a parità di qualità.

## Scheda grafica

Entrambi i metodi hanno disegnato con la **NVIDIA RTX 3050 Ti** (campo `grafica`). Il canvas ha usato anche l'encoder video
della NVIDIA: `nvidia-smi` lo segna attivo fino al 78% solo durante i render del canvas del corso e a 0% durante gli
screenshot. Quale encoder usi `h264_mf` per gli screenshot non è stato verificato.

## Fotogrammi diversi

- **Corso.** `fotogrammiDiversi` elenca solo i primi 40: guardati tutti affiancati, più 1267, 3357, 7203 e 9401. È un difetto,
  non compressione: nel canvas mancano lo sfondo grigio di una voce (1267), il riquadro della finestra (3357 e 7203), i
  riquadri e i separatori (9401).
- **Verifica della causa.** Applicando agli screenshot `(v − 16) × 255 / 219` su ogni canale e rifacendo lo stesso confronto,
  i fotogrammi diversi scendono **da 6.218 a 1** (resta il 9401, dettaglio 32, zona 7). Tutti gli 11.511 fotogrammi sono più
  vicini alla versione allargata che all'originale: l'errore c'è in tutto il video, anche dove il confronto non lo segnala.
- **Dove guardare.** In `render/cattura-canvas.mjs:327` con la scheda si crea `new VideoFrame(canvas, tempi)`, senza dire la
  gamma; dal processore si passa un I420 con `fullRange: false`. L'ipotesi è che su Windows l'encoder riceva valori a gamma
  piena mentre il file è etichettato `tv`. Il punto esatto non è dimostrato.
- **Mosso, 6 fotogrammi.** Qui disegna il processore e la gamma è giusta (fondo 231,231,228 contro 232,232,232). Mancano però
  le righe tra le voci e la griglia tratteggiata, e i colori tenui diventano grigi. Il file esce a circa 1,6 Mbit/s contro gli
  8 richiesti: probabile compressione troppo forte, da verificare.

## Condizioni

- `npm ci` ok, con l'avviso `allowScripts` per `esbuild@0.28.1`. `npm run strumenti -- --senza-suoni`: 4 processi × 8 schede,
  prova del PC già fatta.
- PC collegato alla corrente, combinazione «Bilanciato», una misura alla volta. Android Studio (Gradle), il Chrome personale e
  altri programmi leggeri erano aperti. Durante la seconda passata sono stati letti alcuni file di risultato.
- Il progetto del corso è rimasto invariato (elenco dei file, dimensioni e date uguali prima e dopo).

## Test: `node --test test/cattura-canvas.test.mjs`

19 passati, 3 falliti.

```
✔ modoCattura: gli screenshot sono il predefinito (2.4763ms)
✔ adattaAlCanvas: Chrome dalla 157 in poi (0.2899ms)
✔ dividiInBlocchi: blocchi di 2 s contigui, l'ultimo più corto (1.8596ms)
✔ dividiInBlocchi: col mosso blocchi più corti, perché lavorino tutte le schede (0.2591ms)
✔ livelloH264: il più basso che regge dimensioni e fps (0.6988ms)
✔ fotogrammiDiControllo: almeno 6, uno ogni 10 s, mai più di 120, dentro i tratti da disegnare (0.5573ms)
✔ confrontaDisegni: accetta il testo più nitido, non i pezzi mancanti (11.5021ms)
✔ intestazioni: SPS e PPS del flusso, il resto no (1.428ms)
✖ canvas: ogni fotogramma al suo posto, audio e tempi giusti (9746.9129ms)
ℹ {"metodo":"canvas","chrome":"Chrome/159.0.8154.113","fotografati":0,"disegno":"scheda","codec":"avc1.64001f","encoder":"prefer-hardware","controllo":{"fotogrammi":6,"dettaglio":0,"zona":0,"mosso":false}}
✖ canvas: colori e etichette BT.709 (7812.1796ms)
ℹ #E30613 → 243,0,4
✔ canvas: senza sfumature in 3D né mosso disegna la scheda; una sfumatura SVG in un piano 3D passa al processore (17582.4547ms)
ℹ SfumaturaPiana: scheda ()
ℹ SfumaturaIn3D: processore (fotogramma 0: sfumatura SVG in un piano 3D)
✔ canvas: mosso, media dei campioni (11211.6832ms)
✔ canvas: scala 0.5 (6496.1555ms)
✔ canvas: riempimenti a sfumatura in prospettiva (24071.5895ms)
ℹ {"fotogrammi":6,"dettaglio":0,"zona":0,"mosso":true}
ℹ fotografati: 6
✖ canvas: facce nascoste e piani in 3D come negli screenshot (10364.9973ms)
ℹ CartaGirata f0: 16
ℹ CartaGirata f1: 16
ℹ CartaGirata f2: 21
✔ canvas: pezzi con cache, mai mescolati con quelli degli screenshot (20667.9325ms)
✔ ritorno agli screenshot: Chrome troppo vecchio (2734.3951ms)
✔ ritorno agli screenshot: Chrome mancante (2262.829ms)
✔ ritorno agli screenshot: il canvas disegna altro (10875.9007ms)
✔ ritorno agli screenshot: Chrome che muore a metà (9050.6668ms)
✔ un errore della scena resta un errore, senza rifare il render (5060.9531ms)
✔ riga di comando: --cattura (167.1366ms)
ℹ tests 22
ℹ suites 0
ℹ pass 19
ℹ fail 3
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 138421.3426

✖ failing tests:

test at test\cattura-canvas.test.mjs:129:1
✖ canvas: ogni fotogramma al suo posto, audio e tempi giusti (9746.9129ms)
  AssertionError [ERR_ASSERTION]: fotogramma 0: 0,75,166
      at file:///C:/Progetti/os-engine/test/cattura-canvas.test.mjs:139:55
      at Array.forEach (<anonymous>)
      at TestContext.<anonymous> (file:///C:/Progetti/os-engine/test/cattura-canvas.test.mjs:139:30)
      at process.processTicksAndRejections (node:internal/process/task_queues:104:5)
      at async Test.run (node:internal/test_runner/test:1409:7)
      at async Test.processPendingSubtests (node:internal/test_runner/test:974:7) {
    generatedMessage: false,
    code: 'ERR_ASSERTION',
    actual: false,
    expected: true,
    operator: '==',
    diff: 'simple'
  }

test at test\cattura-canvas.test.mjs:147:1
✖ canvas: colori e etichette BT.709 (7812.1796ms)
  AssertionError [ERR_ASSERTION]: colore 243,0,4
      at TestContext.<anonymous> (file:///C:/Progetti/os-engine/test/cattura-canvas.test.mjs:160:31)
      at process.processTicksAndRejections (node:internal/process/task_queues:104:5)
      at async Test.run (node:internal/test_runner/test:1409:7)
      at async Test.processPendingSubtests (node:internal/test_runner/test:974:7) {
    generatedMessage: false,
    code: 'ERR_ASSERTION',
    actual: false,
    expected: true,
    operator: '==',
    diff: 'simple'
  }

test at test\cattura-canvas.test.mjs:223:1
✖ canvas: facce nascoste e piani in 3D come negli screenshot (10364.9973ms)
  AssertionError [ERR_ASSERTION]: CartaGirata, fotogramma 2: differenza 21
      at TestContext.<anonymous> (file:///C:/Progetti/os-engine/test/cattura-canvas.test.mjs:238:16)
      at process.processTicksAndRejections (node:internal/process/task_queues:104:5)
      at async Test.run (node:internal/test_runner/test:1409:7)
      at async Test.processPendingSubtests (node:internal/test_runner/test:974:7) {
    generatedMessage: false,
    code: 'ERR_ASSERTION',
    actual: false,
    expected: true,
    operator: '==',
    diff: 'simple'
  }
```

## confronto.json

### Mosso, 6 fotogrammi (`Render.tsx DroneDa60 --mbit 8 --fotogrammi 3`)

```json
{
  "computer": {
    "cpu": "11th Gen Intel(R) Core(TM) i9-11900H @ 2.50GHz",
    "core": 16,
    "sistema": "win32 10.0.26300"
  },
  "guadagnoFotogrammi": 0.28,
  "guadagnoTotale": 0.27,
  "tuttiIFotogrammi": {
    "confrontati": 6,
    "stessaDurata": true,
    "diversi": 6,
    "fotogrammiDiversi": [
      0,
      1,
      2,
      3,
      4,
      5
    ],
    "dettaglio": [
      "f0: 57",
      "f1: 53",
      "f2: 51",
      "f3: 50",
      "f4: 49",
      "f5: 45"
    ],
    "zona": [
      "f0: 12",
      "f1: 12",
      "f2: 12",
      "f3: 11",
      "f4: 10",
      "f5: 8"
    ]
  },
  "screenshot": {
    "fotogrammi": 6,
    "secondi": 5.5,
    "fps": 1.8,
    "fasi": {
      "compilazione": 0.1,
      "avvio Chrome": 1.5,
      "apertura schede": 0.6,
      "fotogrammi": 3.4,
      "chiusura FFmpeg e audio": 0
    },
    "parallelo": "4x8",
    "grafica": "ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU (0x000025A0) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    "cattura": {
      "metodo": "screenshot"
    },
    "MB": 0.31,
    "ssim": {
      "medio": 0.99395,
      "minimo": 0.99209,
      "fotogrammaMinimo": "f00005.png"
    }
  },
  "canvas": {
    "fotogrammi": 6,
    "secondi": 20.5,
    "fps": 0.5,
    "fasi": {
      "compilazione": 0,
      "avvio Chrome": 1.7,
      "apertura schede": 4.4,
      "controllo": 1.2,
      "fotogrammi": 13.2,
      "chiusura FFmpeg e audio": 0
    },
    "parallelo": "2x8",
    "grafica": "ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU (0x000025A0) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    "cattura": {
      "metodo": "canvas",
      "chrome": "Chrome/159.0.8154.113",
      "fotografati": 6,
      "disegno": "processore",
      "motivoDisegno": "fotogramma 0: mosso",
      "codec": "avc1.640028",
      "encoder": "prefer-hardware",
      "controllo": {
        "fotogrammi": 6,
        "dettaglio": 0,
        "zona": 0,
        "mosso": true
      }
    },
    "MB": 0.04,
    "ssim": {
      "medio": 0.98494,
      "minimo": 0.98471,
      "fotogrammaMinimo": "f00001.png"
    }
  }
}
```

### Mosso, 105 fotogrammi (`shotcraft/radice.tsx drone --mbit 8`)

```json
{
  "computer": {
    "cpu": "11th Gen Intel(R) Core(TM) i9-11900H @ 2.50GHz",
    "core": 16,
    "sistema": "win32 10.0.26300"
  },
  "guadagnoFotogrammi": 0.94,
  "guadagnoTotale": 0.93,
  "tuttiIFotogrammi": {
    "confrontati": 105,
    "stessaDurata": true,
    "diversi": 0,
    "fotogrammiDiversi": [],
    "dettaglio": [
      "f0: 0",
      "f1: 0",
      "f2: 0",
      "f3: 0",
      "f4: 0",
      "f5: 0",
      "f6: 0",
      "f7: 0"
    ],
    "zona": [
      "f0: 0",
      "f1: 0",
      "f2: 0",
      "f3: 0",
      "f4: 0",
      "f5: 0",
      "f6: 0",
      "f7: 0"
    ]
  },
  "screenshot": {
    "fotogrammi": 105,
    "secondi": 36.1,
    "fps": 3.1,
    "fasi": {
      "compilazione": 0.1,
      "avvio Chrome": 1.4,
      "apertura schede": 0.7,
      "fotogrammi": 33.9,
      "chiusura FFmpeg e audio": 0
    },
    "parallelo": "4x8",
    "grafica": "ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU (0x000025A0) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    "cattura": {
      "metodo": "screenshot"
    },
    "MB": 4.45,
    "ssim": {
      "medio": 0.99047,
      "minimo": 0.98689,
      "fotogrammaMinimo": "f00039.png"
    }
  },
  "canvas": {
    "fotogrammi": 105,
    "secondi": 38.9,
    "fps": 2.9,
    "fasi": {
      "compilazione": 0.1,
      "avvio Chrome": 1.5,
      "apertura schede": 0.7,
      "fotogrammi": 36.6,
      "chiusura FFmpeg e audio": 0
    },
    "parallelo": "4x8",
    "grafica": "ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU (0x000025A0) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    "cattura": {
      "metodo": "screenshot",
      "motivo": "fotogramma 43 diverso tra canvas e screenshot (dettaglio 37, zona 4)"
    },
    "MB": 4.45,
    "ssim": {
      "medio": 0.99047,
      "minimo": 0.98689,
      "fotogrammaMinimo": "f00039.png"
    }
  }
}
```

### Corso, 1ª passata

```json
{
  "computer": {
    "cpu": "11th Gen Intel(R) Core(TM) i9-11900H @ 2.50GHz",
    "core": 16,
    "sistema": "win32 10.0.26300"
  },
  "guadagnoFotogrammi": 1.89,
  "guadagnoTotale": 1.58,
  "tuttiIFotogrammi": {
    "confrontati": 11511,
    "stessaDurata": true,
    "diversi": 6218,
    "fotogrammiDiversi": [
      7,
      8,
      9,
      31,
      32,
      34,
      35,
      37,
      38,
      40,
      41,
      195,
      196,
      197,
      257,
      258,
      259,
      260,
      261,
      288,
      289,
      291,
      292,
      294,
      295,
      394,
      395,
      396,
      397,
      398,
      399,
      400,
      401,
      402,
      403,
      404,
      405,
      406,
      407,
      408
    ],
    "dettaglio": [
      "f9401: 39",
      "f9409: 39",
      "f9410: 39",
      "f9411: 39",
      "f9412: 38",
      "f9413: 38",
      "f9414: 37",
      "f9415: 37"
    ],
    "zona": [
      "f7203: 24",
      "f294: 23",
      "f1265: 23",
      "f1266: 23",
      "f1267: 23",
      "f1268: 23",
      "f1269: 23",
      "f1270: 23"
    ]
  },
  "screenshot": {
    "fotogrammi": 11511,
    "secondi": 280.6,
    "fps": 43.1,
    "fasi": {
      "compilazione": 0.4,
      "avvio Chrome": 1.3,
      "apertura schede": 0.4,
      "fotogrammi": 267.3,
      "chiusura FFmpeg e audio": 11.1
    },
    "parallelo": "4x8",
    "grafica": "ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU (0x000025A0) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    "cattura": {
      "metodo": "screenshot"
    },
    "MB": 61.38,
    "ssim": {
      "medio": 0.99882,
      "minimo": 0.99728,
      "fotogrammaMinimo": "f10072.png"
    }
  },
  "canvas": {
    "fotogrammi": 11511,
    "secondi": 178,
    "fps": 81.3,
    "fasi": {
      "compilazione": 0.3,
      "avvio Chrome": 2.3,
      "apertura schede": 4.5,
      "controllo": 16.2,
      "fotogrammi": 141.5,
      "chiusura FFmpeg e audio": 13.1
    },
    "parallelo": "2x8",
    "grafica": "ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU (0x000025A0) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    "cattura": {
      "metodo": "canvas",
      "chrome": "Chrome/159.0.8154.113",
      "fotografati": 514,
      "disegno": "scheda",
      "codec": "avc1.640028",
      "encoder": "prefer-hardware",
      "controllo": {
        "fotogrammi": 39,
        "dettaglio": 15,
        "zona": 2,
        "mosso": false
      }
    },
    "MB": 33.05,
    "ssim": {
      "medio": 0.99216,
      "minimo": 0.98133,
      "fotogrammaMinimo": "f03357.png"
    }
  }
}
```

### Corso, 2ª passata

```json
{
  "computer": {
    "cpu": "11th Gen Intel(R) Core(TM) i9-11900H @ 2.50GHz",
    "core": 16,
    "sistema": "win32 10.0.26300"
  },
  "guadagnoFotogrammi": 2.08,
  "guadagnoTotale": 1.59,
  "tuttiIFotogrammi": {
    "confrontati": 11511,
    "stessaDurata": true,
    "diversi": 6218,
    "fotogrammiDiversi": [
      7,
      8,
      9,
      31,
      32,
      34,
      35,
      37,
      38,
      40,
      41,
      195,
      196,
      197,
      257,
      258,
      259,
      260,
      261,
      288,
      289,
      291,
      292,
      294,
      295,
      394,
      395,
      396,
      397,
      398,
      399,
      400,
      401,
      402,
      403,
      404,
      405,
      406,
      407,
      408
    ],
    "dettaglio": [
      "f9401: 39",
      "f9409: 39",
      "f9410: 39",
      "f9411: 39",
      "f9412: 38",
      "f9413: 38",
      "f9414: 37",
      "f9415: 37"
    ],
    "zona": [
      "f7203: 24",
      "f294: 23",
      "f1265: 23",
      "f1266: 23",
      "f1267: 23",
      "f1268: 23",
      "f1269: 23",
      "f1270: 23"
    ]
  },
  "screenshot": {
    "fotogrammi": 11511,
    "secondi": 351.5,
    "fps": 39.4,
    "fasi": {
      "compilazione": 46.8,
      "avvio Chrome": 1.3,
      "apertura schede": 0.4,
      "fotogrammi": 292.1,
      "chiusura FFmpeg e audio": 11
    },
    "parallelo": "4x8",
    "grafica": "ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU (0x000025A0) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    "cattura": {
      "metodo": "screenshot"
    },
    "MB": 61.23,
    "ssim": {
      "medio": 0.99896,
      "minimo": 0.99834,
      "fotogrammaMinimo": "f07194.png"
    }
  },
  "canvas": {
    "fotogrammi": 11511,
    "secondi": 221.7,
    "fps": 81.9,
    "fasi": {
      "compilazione": 46.8,
      "avvio Chrome": 2.3,
      "apertura schede": 3.6,
      "controllo": 12.3,
      "fotogrammi": 140.6,
      "chiusura FFmpeg e audio": 16.1
    },
    "parallelo": "2x8",
    "grafica": "ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU (0x000025A0) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    "cattura": {
      "metodo": "canvas",
      "chrome": "Chrome/159.0.8154.113",
      "fotografati": 514,
      "disegno": "scheda",
      "codec": "avc1.640028",
      "encoder": "prefer-hardware",
      "controllo": {
        "fotogrammi": 39,
        "dettaglio": 15,
        "zona": 2,
        "mosso": false
      }
    },
    "MB": 33.05,
    "ssim": {
      "medio": 0.99216,
      "minimo": 0.98124,
      "fotogrammaMinimo": "f03357.png"
    }
  }
}
```
