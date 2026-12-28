# Risultati prova Windows — cattura nel canvas dopo la correzione dei colori

Data: 28 dicembre 2026. Stesso PC di `piani/risultati-windows-cattura.md` (i9-11900H, 16 GB, NVIDIA RTX 3050 Ti Laptop + Intel
UHD, Windows 11 Pro 10.0.26300). Ramo `nuova-cattura` (`1c136a5`), os-engine 0.4.2, Google Chrome 159.0.8154.113 per il canvas,
Chrome headless shell 149.0.7790.0 per gli screenshot. Prova eseguita da Claude Code (Opus 5.6) seguendo
`piani/prompt-prova-windows-cattura-colori.md`. Il motore non è stato modificato.

## In breve

1. **I colori sono corretti.** Corso: **0 fotogrammi diversi su 11.511** (prima 6.218). `#E30613` (227,6,19) esce 226,6,20 (prima
   243,0,4). La via scelta è `compensata`.
2. **Il guadagno dichiarato scende da 1,58 a 1,20 volte** (307,4 → 256,4 s) con la configurazione predefinita, 2 × 8.
3. **Il tempo vero è più lungo di quello dichiarato.** Alla chiusura il motore non riesce a cancellare i profili di Chrome e
   ritenta per circa 24 s ciascuno, fuori dal conteggio. Con 2 Chrome sono circa 47 s: nel registro dei render il
   corso risulta 308,4 s con gli screenshot e 303,8 s col canvas, cioè **quasi nessun vantaggio**.
4. **La configurazione più veloce provata è 1 processo × 8 schede:** 183,4 s dichiarati, 207,5 veri. Una sola misura ciascuna.
   Con 3 × 12 rallenta molto, con 4 × 16 l'encoder non parte e il motore torna agli screenshot.
5. **Mosso:** ancora ritorno agli screenshot al fotogramma 43. Non manca nessun pezzo, il testo è solo più sottile e nitido.
6. **Test:** 25 passati, 1 fallito su 26.

## Prima e dopo

| Video | Voce | Prima prova | Dopo la correzione |
|---|---|---|---|
| Corso (11.511 fotogrammi) | screenshot: secondi, fps, MB | 280,6 · 43,1 · 61,38 | 307,4 · 39,4 · 61,47 |
| | canvas: secondi, fps, MB | 178,0 · 81,3 · 33,05 | 256,4 · 53,1 · 34,27 |
| | secondi veri dal registro: screenshot → canvas | 281,6 → 225,3 (1,25 volte) | 308,4 → 303,8 (1,02 volte) |
| | `guadagnoTotale` / `guadagnoFotogrammi` | 1,58 / 1,89 | 1,20 / 1,35 |
| | `tuttiIFotogrammi.diversi` | 6.218 | **0** |
| | SSIM canvas, medio / minimo | 0,99216 / 0,98133 | 0,99905 / 0,99750 |
| | SSIM screenshot, medio / minimo | 0,99882 / 0,99728 | 0,99896 / 0,99834 |
| | `fotografati` | 514 | 514 |
| | `disegno` | scheda | scheda |
| | `cattura.colori` | non esisteva | via `compensata`, scarto 4 (diretta: 18) |
| | `cattura.video` | non esisteva | 39 fotogrammi, dettaglio 16, zona 4 |
| | `motivo` | – | – |
| Mosso, 105 fotogrammi | screenshot: secondi | 36,1 | 42,1 |
| | canvas | tornato agli screenshot (38,9 s) | tornato agli screenshot (46,0 s) |
| | `motivo` | fotogramma 43 diverso (dettaglio 37, zona 4) | identico |

Entrambi i metodi disegnano con la **NVIDIA RTX 3050 Ti**; nel canvas lavora anche il suo encoder video.

## Tratto breve a tre qualità (`icone`, 170 fotogrammi)

| QP | Encoder | Screenshot: s · fps · MB | Canvas: s · fps · MB | SSIM canvas medio / minimo | Diversi | Colori: scarto |
|---|---|---|---|---|---|---|
| 18 | prefer-hardware | 12,6 · 15,7 · 11,70 | 19,6 · 18,7 · 6,40 | 0,99048 / 0,98594 | 0 | 4 |
| 22 | prefer-hardware | 11,9 · 16,9 · 11,70 | 22,9 · 17,2 · 4,04 | 0,98910 / 0,98452 | 0 | 4 |
| 26 | prefer-hardware | 12,3 · 17,1 · 11,70 | 21,8 · 17,2 · 2,46 | 0,98630 / 0,98149 | 0 | 6 (al limite) |

- `cattura.qp` è sempre presente: l'encoder accetta la qualità costante. SSIM degli screenshot: 0,98920.
- Con QP 26 lo scarto dei colori è 6, cioè il massimo ammesso: un valore più alto rischia di far fallire la prova dei colori.
- Su video di pochi secondi il canvas è più lento in totale: avvio, schede e controlli costano circa 10 s.

## Parallelismo sul corso (solo canvas)

| Processi × schede | Secondi dichiarati | Secondi veri (registro) | Fase `fotogrammi` | Esito |
|---|---|---|---|---|
| 1 × 8 | **183,4** | **207,5** | 144,1 | canvas |
| 2 × 8 (predefinito) | 197,2 | 244,7 | 161,6 | canvas |
| 3 × 12 | 431,2 | 502,2 | 396,8 | canvas |
| 4 × 16 | 279,9 | 281,0, più 30,2 del tentativo fallito | 267,3 (screenshot) | tornato agli screenshot |

- **4 × 16:** `Fotogramma 305 di "Video": OperationError: Encoder initialization error.` Possibile limite di sessioni contemporanee
  dell'encoder NVIDIA, non verificato.
- **3 × 12:** la memoria della scheda arriva a 3,5 GB su 4. Può spiegare il rallentamento, non è dimostrato.
- **Attenzione alla variabilità:** la stessa 2 × 8 ha dato 217,0 s di fase `fotogrammi` nel confronto e 161,6 qui. Nel confronto gira
  subito dopo cinque minuti di screenshot: può contare la temperatura, non misurata. Lo scarto tra 1 × 8 e 2 × 8 è più
  piccolo di questa variazione, quindi va ripetuto prima di cambiare il predefinito.
- Non è stato misurato quanto del rallentamento venga dalla correzione dei colori e quanto dalla qualità costante.

## Difetto trovato: profili di Chrome che non si cancellano

- Dopo ogni render del corso nel canvas restano in `<temp>/os-engine/profili` tanti profili quanti erano i Chrome (1, 2 e 3 nelle prove
  1 × 8, 2 × 8 e 3 × 12). Nei render brevi non succede.
- I file rifiutano l'accesso anche al proprietario, che pure ha il controllo completo. Il gestore dei riavvii di Windows non
  indica nessun processo che li tenga aperti. **Causa non trovata.**
- **Effetto alla chiusura:** `cancellaProfilo` (`render/chrome.mjs:104`) ritenta 20 volte, circa 24 s per profilo.
- **Effetto sui render dopo:** `pulisciOrfani` ritenta su ogni profilo rimasto prima di compilare. Spiega i 46,8 s di
  `compilazione` nella seconda passata della prova precedente (2 profili). Con 4 profili ogni render, anche a screenshot,
  aspettava circa 95 s: dopo ogni corso l'attesa cresce.
- **Come è stata aggirata qui:** una cartella temporanea nuova (`TEMP`/`TMP`) per ogni misura. La prima esecuzione dei test, rallentata
  dai profili, è stata interrotta e rifatta da capo. I profili non sono stati cancellati.

## Fotogrammi guardati

- **Corso.** L'elenco dei fotogrammi diversi è vuoto. Guardati affiancati 294, 1267, 3357, 5911, 7194, 7203, 9401 e 9600, cioè alcuni dei
  peggiori di oggi e della prova precedente: nessun pezzo manca o avanza.
- **Tinte chiare contro il PNG originale** (fotogrammi 1267 e 7203, cinque punti): il canvas è identico. Lo **screenshot** ha una
  leggera dominante viola: 255,255,255 → 254,251,255 e 237,237,237 → 236,233,237. È un difetto del metodo attuale su Windows.
- **Mosso, fotogramma 43.** Stessi elementi nelle due immagini. Cambia il testo in prospettiva, più sottile e nitido nel canvas: lo
  scarto maggiore (37) è sulla scritta «68%» in basso a sinistra.

## Test: `node --test test/cattura-canvas.test.mjs`

25 passati, 1 fallito. `dichiarati.fullRange` è `true`: è Chrome stesso a dichiarare la gamma piena.

Il test fallito («ritorno agli screenshot: colori sbagliati nel video codificato») simula l'errore dopo la prova dei colori. Su questo PC a
quel punto è già attiva la via `compensata`, che lo annulla: il video esce giusto e il ritorno non scatta. Sembra un limite del
test, non del motore; è una deduzione dal codice, non provata.

```
✔ modoCattura: gli screenshot sono il predefinito (1.9032ms)
✔ adattaAlCanvas: Chrome dalla 157 in poi (0.2921ms)
✔ dividiInBlocchi: blocchi di 2 s contigui, l'ultimo più corto (1.0903ms)
✔ dividiInBlocchi: col mosso blocchi più corti, perché lavorino tutte le schede (0.2823ms)
✔ livelloH264: il più basso che regge dimensioni e fps (0.3404ms)
✔ fotogrammiDiControllo: almeno 6, uno ogni 10 s, mai più di 120, dentro i tratti da disegnare (0.489ms)
✔ confrontaDisegni: accetta il testo più nitido, non i pezzi mancanti (13.3307ms)
✔ codificaFedele: accetta la compressione di una dissolvenza, non colori o pezzi sbagliati (0.4289ms)
✔ quantizzatore: qualità costante su Windows, bitrate sul Mac, o il valore dato (0.4019ms)
✔ intestazioni: SPS e PPS del flusso, il resto no (0.738ms)
✔ canvas: ogni fotogramma al suo posto, audio e tempi giusti (9109.4745ms)
ℹ {"metodo":"canvas","chrome":"Chrome/159.0.8154.113","fotografati":0,"disegno":"scheda","codec":"avc1.64001f","encoder":"prefer-hardware","qp":18,"colori":{"via":"compensata","scarto":4,"scarti":{"diretta":18,"compensata":4},"dichiarati":{"matrix":"bt709","primaries":"bt709","transfer":"iec61966-2-1","fullRange":true}},"controllo":{"fotogrammi":6,"dettaglio":0,"zona":0,"mosso":false},"video":{"fotogrammi":6,"dettaglio":4,"zona":4}}
✔ canvas: colori e etichette BT.709 (8675.775ms)
ℹ {"via":"compensata","scarto":4,"scarti":{"diretta":18,"compensata":4},"dichiarati":{"matrix":"bt709","primaries":"bt709","transfer":"iec61966-2-1","fullRange":true}}
ℹ #E30613 → 226,6,20
✔ canvas: encoder a gamma piena, i colori si compensano (8260.7244ms)
ℹ {"via":"compensata","scarto":4,"scarti":{"diretta":18,"compensata":4},"dichiarati":{"matrix":"bt709","primaries":"bt709","transfer":"bt709","fullRange":false}}
ℹ #E30613 → 226,6,20
✖ ritorno agli screenshot: colori sbagliati nel video codificato (8563.7832ms)
✔ canvas: senza sfumature in 3D né mosso disegna la scheda; una sfumatura SVG in un piano 3D passa al processore (20967.076ms)
ℹ SfumaturaPiana: scheda ()
ℹ SfumaturaIn3D: processore (fotogramma 0: sfumatura SVG in un piano 3D)
✔ canvas: mosso, media dei campioni (14238.7548ms)
✔ canvas: scala 0.5 (7762.848ms)
✔ canvas: riempimenti a sfumatura in prospettiva (29964.4163ms)
ℹ {"fotogrammi":6,"dettaglio":0,"zona":0,"mosso":true}
ℹ fotografati: 6
✔ canvas: facce nascoste e piani in 3D come negli screenshot (64088.3932ms)
ℹ CartaGirata f0: 4
ℹ CartaGirata f1: 3
ℹ CartaGirata f2: 5
ℹ CartaGirata f3: 7
ℹ CartaGirata f4: 6
ℹ CartaGirata f5: 8
ℹ CartaGirata f6: 6
ℹ CartaGirata f7: 8
ℹ CartaGirata f8: 3
ℹ CartaGirata f9: 3
ℹ PianiIn3D f0: 7
ℹ PianiIn3D f1: 7
ℹ PianiIn3D f2: 7
ℹ PianiIn3D f3: 7
ℹ PianiIn3D f4: 7
ℹ PianiIn3D f5: 7
ℹ PianiIn3D f6: 7
ℹ PianiIn3D f7: 7
ℹ PianiIn3D f8: 7
ℹ PianiIn3D f9: 7
ℹ PianiMossi f0: 7
ℹ PianiMossi f1: 7
ℹ PianiMossi f2: 7
ℹ PianiMossi f3: 7
ℹ PianiMossi f4: 7
ℹ PianiMossi f5: 7
ℹ PianiMossi f6: 7
ℹ PianiMossi f7: 7
ℹ PianiMossi f8: 7
ℹ PianiMossi f9: 7
ℹ PianiDavanti f0: 8
ℹ PianiDavanti f1: 8
ℹ PianiDavanti f2: 8
ℹ PianiDavanti f3: 8
ℹ PianiDavanti f4: 8
ℹ PianiDavanti f5: 8
ℹ PianiDavanti f6: 8
ℹ PianiDavanti f7: 8
ℹ PianiDavanti f8: 8
ℹ PianiDavanti f9: 8
ℹ PianiDietro f0: 7
ℹ PianiDietro f1: 7
ℹ PianiDietro f2: 7
ℹ PianiDietro f3: 7
ℹ PianiDietro f4: 7
ℹ PianiDietro f5: 7
ℹ PianiDietro f6: 7
ℹ PianiDietro f7: 7
ℹ PianiDietro f8: 7
ℹ PianiDietro f9: 7
ℹ PianiDiFianco f0: 6
ℹ PianiDiFianco f1: 9
ℹ PianiDiFianco f2: 9
ℹ PianiDiFianco f3: 9
ℹ PianiDiFianco f4: 9
ℹ PianiDiFianco f5: 9
ℹ PianiDiFianco f6: 9
ℹ PianiDiFianco f7: 9
ℹ PianiDiFianco f8: 9
ℹ PianiDiFianco f9: 9
✔ canvas: pezzi con cache, mai mescolati con quelli degli screenshot (23567.8266ms)
✔ ritorno agli screenshot: Chrome troppo vecchio (3639.5822ms)
✔ ritorno agli screenshot: Chrome mancante (2401.9674ms)
✔ ritorno agli screenshot: il canvas disegna altro (12913.9223ms)
✔ ritorno agli screenshot: Chrome che muore a metà (11708.731ms)
✔ un errore della scena resta un errore, senza rifare il render (5929.4764ms)
✔ riga di comando: --cattura (192.2893ms)
ℹ tests 26
ℹ suites 0
ℹ pass 25
ℹ fail 1
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 232257.8788

✖ failing tests:

test at test\cattura-canvas.test.mjs:214:1
✖ ritorno agli screenshot: colori sbagliati nel video codificato (8563.7832ms)
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
  + actual - expected
  
  + 'canvas'
  - 'screenshot'
  
      at tornato (file:///C:/Progetti/os-engine/test/cattura-canvas.test.mjs:328:12)
      at process.processTicksAndRejections (node:internal/process/task_queues:104:5)
      at async file:///C:/Progetti/os-engine/test/cattura-canvas.test.mjs:216:15
      at async conGamma (file:///C:/Progetti/os-engine/test/cattura-canvas.test.mjs:193:12)
      at async TestContext.<anonymous> (file:///C:/Progetti/os-engine/test/cattura-canvas.test.mjs:215:3)
      at async Test.run (node:internal/test_runner/test:1409:7)
      at async Test.processPendingSubtests (node:internal/test_runner/test:974:7) {
    generatedMessage: true,
    code: 'ERR_ASSERTION',
    actual: 'canvas',
    expected: 'screenshot',
    operator: 'strictEqual',
    diff: 'simple'
  }
```

## Condizioni

- PC alla corrente, una misura alla volta. Android Studio, il Chrome personale e programmi leggeri erano aperti; durante le misure
  sono stati letti alcune volte i file di stato.
- Il progetto del corso è rimasto invariato (elenco dei file, dimensioni e date uguali prima e dopo).

## confronto.json

### Tratto breve, QP 18

```json
{
  "computer": {
    "cpu": "11th Gen Intel(R) Core(TM) i9-11900H @ 2.50GHz",
    "core": 16,
    "sistema": "win32 10.0.26300"
  },
  "guadagnoFotogrammi": 1.19,
  "guadagnoTotale": 0.64,
  "tuttiIFotogrammi": {
    "confrontati": 170,
    "stessaDurata": true,
    "diversi": 0,
    "fotogrammiDiversi": [],
    "dettaglio": [
      "f139: 16",
      "f144: 16",
      "f147: 16",
      "f152: 16",
      "f132: 14",
      "f137: 14",
      "f140: 14",
      "f143: 14"
    ],
    "zona": [
      "f79: 5",
      "f81: 5",
      "f0: 4",
      "f1: 4",
      "f2: 4",
      "f3: 4",
      "f4: 4",
      "f5: 4"
    ]
  },
  "screenshot": {
    "fotogrammi": 170,
    "secondi": 12.6,
    "fps": 15.7,
    "fasi": {
      "compilazione": 0.1,
      "avvio Chrome": 1.3,
      "apertura schede": 0.4,
      "fotogrammi": 10.8,
      "chiusura FFmpeg e audio": 0
    },
    "parallelo": "4x8",
    "grafica": "ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU (0x000025A0) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    "cattura": {
      "metodo": "screenshot"
    },
    "MB": 11.7,
    "ssim": {
      "medio": 0.9892,
      "minimo": 0.9872,
      "fotogrammaMinimo": "f00106.png"
    }
  },
  "canvas": {
    "fotogrammi": 170,
    "secondi": 19.6,
    "fps": 18.7,
    "fasi": {
      "compilazione": 0.1,
      "avvio Chrome": 2,
      "apertura schede": 4.9,
      "controllo": 3.5,
      "fotogrammi": 9.1,
      "chiusura FFmpeg e audio": 0
    },
    "parallelo": "2x8",
    "grafica": "ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU (0x000025A0) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    "cattura": {
      "metodo": "canvas",
      "chrome": "Chrome/159.0.8154.113",
      "fotografati": 0,
      "disegno": "scheda",
      "codec": "avc1.640028",
      "encoder": "prefer-hardware",
      "qp": 18,
      "colori": {
        "via": "compensata",
        "scarto": 4,
        "scarti": {
          "diretta": 18,
          "compensata": 4
        },
        "dichiarati": {
          "matrix": "bt709",
          "primaries": "bt709",
          "transfer": "iec61966-2-1",
          "fullRange": true
        }
      },
      "controllo": {
        "fotogrammi": 6,
        "dettaglio": 11,
        "zona": 2,
        "mosso": false
      },
      "video": {
        "fotogrammi": 6,
        "dettaglio": 13,
        "zona": 4
      }
    },
    "MB": 6.4,
    "ssim": {
      "medio": 0.99048,
      "minimo": 0.98594,
      "fotogrammaMinimo": "f00092.png"
    }
  }
}
```

### Tratto breve, QP 22

```json
{
  "computer": {
    "cpu": "11th Gen Intel(R) Core(TM) i9-11900H @ 2.50GHz",
    "core": 16,
    "sistema": "win32 10.0.26300"
  },
  "guadagnoFotogrammi": 1.02,
  "guadagnoTotale": 0.52,
  "tuttiIFotogrammi": {
    "confrontati": 170,
    "stessaDurata": true,
    "diversi": 0,
    "fotogrammiDiversi": [],
    "dettaglio": [
      "f147: 18",
      "f139: 16",
      "f144: 16",
      "f152: 16",
      "f145: 15",
      "f137: 14",
      "f140: 14",
      "f143: 14"
    ],
    "zona": [
      "f81: 5",
      "f147: 5",
      "f0: 4",
      "f1: 4",
      "f2: 4",
      "f3: 4",
      "f4: 4",
      "f5: 4"
    ]
  },
  "screenshot": {
    "fotogrammi": 170,
    "secondi": 11.9,
    "fps": 16.9,
    "fasi": {
      "compilazione": 0.1,
      "avvio Chrome": 1.3,
      "apertura schede": 0.4,
      "fotogrammi": 10.1,
      "chiusura FFmpeg e audio": 0
    },
    "parallelo": "4x8",
    "grafica": "ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU (0x000025A0) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    "cattura": {
      "metodo": "screenshot"
    },
    "MB": 11.7,
    "ssim": {
      "medio": 0.9892,
      "minimo": 0.98721,
      "fotogrammaMinimo": "f00106.png"
    }
  },
  "canvas": {
    "fotogrammi": 170,
    "secondi": 22.9,
    "fps": 17.2,
    "fasi": {
      "compilazione": 0.2,
      "avvio Chrome": 3,
      "apertura schede": 6.2,
      "controllo": 3.7,
      "fotogrammi": 9.9,
      "chiusura FFmpeg e audio": 0
    },
    "parallelo": "2x8",
    "grafica": "ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU (0x000025A0) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    "cattura": {
      "metodo": "canvas",
      "chrome": "Chrome/159.0.8154.113",
      "fotografati": 0,
      "disegno": "scheda",
      "codec": "avc1.640028",
      "encoder": "prefer-hardware",
      "qp": 22,
      "colori": {
        "via": "compensata",
        "scarto": 4,
        "scarti": {
          "diretta": 18,
          "compensata": 4
        },
        "dichiarati": {
          "matrix": "bt709",
          "primaries": "bt709",
          "transfer": "iec61966-2-1",
          "fullRange": true
        }
      },
      "controllo": {
        "fotogrammi": 6,
        "dettaglio": 11,
        "zona": 2,
        "mosso": false
      },
      "video": {
        "fotogrammi": 6,
        "dettaglio": 13,
        "zona": 5
      }
    },
    "MB": 4.04,
    "ssim": {
      "medio": 0.9891,
      "minimo": 0.98452,
      "fotogrammaMinimo": "f00092.png"
    }
  }
}
```

### Tratto breve, QP 26

```json
{
  "computer": {
    "cpu": "11th Gen Intel(R) Core(TM) i9-11900H @ 2.50GHz",
    "core": 16,
    "sistema": "win32 10.0.26300"
  },
  "guadagnoFotogrammi": 1.01,
  "guadagnoTotale": 0.56,
  "tuttiIFotogrammi": {
    "confrontati": 170,
    "stessaDurata": true,
    "diversi": 0,
    "fotogrammiDiversi": [],
    "dettaglio": [
      "f147: 17",
      "f152: 17",
      "f139: 16",
      "f144: 16",
      "f143: 15",
      "f148: 15",
      "f137: 14",
      "f140: 14"
    ],
    "zona": [
      "f147: 6",
      "f67: 5",
      "f68: 5",
      "f69: 5",
      "f71: 5",
      "f72: 5",
      "f75: 5",
      "f76: 5"
    ]
  },
  "screenshot": {
    "fotogrammi": 170,
    "secondi": 12.3,
    "fps": 17.1,
    "fasi": {
      "compilazione": 0.1,
      "avvio Chrome": 1.7,
      "apertura schede": 0.5,
      "fotogrammi": 9.9,
      "chiusura FFmpeg e audio": 0
    },
    "parallelo": "4x8",
    "grafica": "ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU (0x000025A0) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    "cattura": {
      "metodo": "screenshot"
    },
    "MB": 11.7,
    "ssim": {
      "medio": 0.9892,
      "minimo": 0.98717,
      "fotogrammaMinimo": "f00106.png"
    }
  },
  "canvas": {
    "fotogrammi": 170,
    "secondi": 21.8,
    "fps": 17.2,
    "fasi": {
      "compilazione": 0.1,
      "avvio Chrome": 2.2,
      "apertura schede": 5.8,
      "controllo": 3.8,
      "fotogrammi": 9.9,
      "chiusura FFmpeg e audio": 0
    },
    "parallelo": "2x8",
    "grafica": "ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU (0x000025A0) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    "cattura": {
      "metodo": "canvas",
      "chrome": "Chrome/159.0.8154.113",
      "fotografati": 0,
      "disegno": "scheda",
      "codec": "avc1.640028",
      "encoder": "prefer-hardware",
      "qp": 26,
      "colori": {
        "via": "compensata",
        "scarto": 6,
        "scarti": {
          "diretta": 18,
          "compensata": 6
        },
        "dichiarati": {
          "matrix": "bt709",
          "primaries": "bt709",
          "transfer": "iec61966-2-1",
          "fullRange": true
        }
      },
      "controllo": {
        "fotogrammi": 6,
        "dettaglio": 11,
        "zona": 2,
        "mosso": false
      },
      "video": {
        "fotogrammi": 6,
        "dettaglio": 13,
        "zona": 6
      }
    },
    "MB": 2.46,
    "ssim": {
      "medio": 0.9863,
      "minimo": 0.98149,
      "fotogrammaMinimo": "f00092.png"
    }
  }
}
```

### Mosso, 105 fotogrammi (`--mbit 8`)

```json
{
  "computer": {
    "cpu": "11th Gen Intel(R) Core(TM) i9-11900H @ 2.50GHz",
    "core": 16,
    "sistema": "win32 10.0.26300"
  },
  "guadagnoFotogrammi": 0.89,
  "guadagnoTotale": 0.92,
  "tuttiIFotogrammi": {
    "confrontati": 105,
    "stessaDurata": true,
    "diversi": 0,
    "fotogrammiDiversi": [],
    "dettaglio": [
      "f81: 2",
      "f82: 2",
      "f83: 2",
      "f84: 2",
      "f85: 2",
      "f86: 2",
      "f87: 2",
      "f88: 2"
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
    "secondi": 42.1,
    "fps": 2.7,
    "fasi": {
      "compilazione": 0.1,
      "avvio Chrome": 1.9,
      "apertura schede": 0.9,
      "fotogrammi": 39,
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
    "secondi": 46,
    "fps": 2.4,
    "fasi": {
      "compilazione": 0.1,
      "avvio Chrome": 1.6,
      "apertura schede": 0.7,
      "fotogrammi": 43.6,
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

### Corso

```json
{
  "computer": {
    "cpu": "11th Gen Intel(R) Core(TM) i9-11900H @ 2.50GHz",
    "core": 16,
    "sistema": "win32 10.0.26300"
  },
  "guadagnoFotogrammi": 1.35,
  "guadagnoTotale": 1.2,
  "tuttiIFotogrammi": {
    "confrontati": 11511,
    "stessaDurata": true,
    "diversi": 0,
    "fotogrammiDiversi": [],
    "dettaglio": [
      "f9401: 27",
      "f9400: 25",
      "f9600: 25",
      "f9601: 25",
      "f9602: 25",
      "f9603: 25",
      "f9604: 25",
      "f9605: 25"
    ],
    "zona": [
      "f5911: 8",
      "f9401: 8",
      "f9400: 7",
      "f5663: 6",
      "f6418: 6",
      "f6641: 6",
      "f6645: 6",
      "f6647: 6"
    ]
  },
  "screenshot": {
    "fotogrammi": 11511,
    "secondi": 307.4,
    "fps": 39.4,
    "fasi": {
      "compilazione": 0.4,
      "avvio Chrome": 1.3,
      "apertura schede": 0.4,
      "fotogrammi": 292.2,
      "chiusura FFmpeg e audio": 13
    },
    "parallelo": "4x8",
    "grafica": "ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU (0x000025A0) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    "cattura": {
      "metodo": "screenshot"
    },
    "MB": 61.47,
    "ssim": {
      "medio": 0.99896,
      "minimo": 0.99834,
      "fotogrammaMinimo": "f07194.png"
    }
  },
  "canvas": {
    "fotogrammi": 11511,
    "secondi": 256.4,
    "fps": 53.1,
    "fasi": {
      "compilazione": 0.3,
      "avvio Chrome": 2.4,
      "apertura schede": 5.6,
      "controllo": 13.6,
      "fotogrammi": 217,
      "chiusura FFmpeg e audio": 17.5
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
      "qp": 18,
      "colori": {
        "via": "compensata",
        "scarto": 4,
        "scarti": {
          "diretta": 18,
          "compensata": 4
        },
        "dichiarati": {
          "matrix": "bt709",
          "primaries": "bt709",
          "transfer": "iec61966-2-1",
          "fullRange": true
        }
      },
      "controllo": {
        "fotogrammi": 39,
        "dettaglio": 15,
        "zona": 2,
        "mosso": false
      },
      "video": {
        "fotogrammi": 39,
        "dettaglio": 16,
        "zona": 4
      }
    },
    "MB": 34.27,
    "ssim": {
      "medio": 0.99905,
      "minimo": 0.9975,
      "fotogrammaMinimo": "f07194.png"
    }
  }
}
```
