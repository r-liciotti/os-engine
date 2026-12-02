# Risultati prova Windows: render completo con la scheda grafica e grafica integrata

Eseguita il 2026-12-02 seguendo `piani/prompt-prova-windows-gpu-render.md`, sullo stesso PC di `piani/risultati-windows-gpu.md`: i9-11900H, 8 core / 16 thread, 16 GB, NVIDIA RTX 3050 Ti Laptop + Intel UHD, Windows 11 Pro 10.0.26300. Motore os-engine v0.1.4 dal clone, ramo `gpu-windows` a `6580cf4`, con la patch temporanea di misura su `render/render.mjs` (annullata alla fine, non nel commit). Nessun'altra modifica a os-engine o videocorsi.

## Condizioni di partenza

- Carico CPU prima del passo 1: **7,2%**, media di 5 campioni da `Win32_PerfFormattedData_PerfOS_Processor` (1, 19, 7, 7, 2%). Dopo la chiusura di Chrome, prima della ripartenza del passo 1: 2, 0, 5, 1, 10%.
- Alimentazione: collegato alla corrente, batteria al 100%.
- Modalità di risparmio energia: **Prestazioni migliori** (overlay attivo `ded574b5-45a0-4f42-8737-46345c09c238`; schema di base Bilanciato).
- Programmi aperti: all'inizio **Chrome dell'utente era aperto** (30 processi). Il primo giro del passo 1 è stato misurato con Chrome aperto; poi Chrome è stato chiuso e **il passo 1 è stato rifatto da capo**: tutti i numeri qui sotto sono con Chrome chiuso. Rimasti aperti: 12 processi `msedgewebview2` e un server di sviluppo `electron-vite dev` di un altro progetto (Node, CPU quasi nulla).

```
Name                                  DriverVersion DriverDate
----                                  ------------- ----------
Parsec Virtual Display Adapter        0.45.0.0      25/01/2024 01:00:00
Intel(R) UHD Graphics                 32.0.101.7088 17/06/2026 02:00:00
NVIDIA GeForce RTX 3050 Ti Laptop GPU 32.0.16.1060  09/06/2026 02:00:00
```

## 0. Ramo, strumenti, patch

- `git log --oneline -2`: `6580cf4` (questo prompt), `1239e7b Prova Windows: risultati ...`. `git status --short`: solo `?? prova-pc.txt`, rimasto dalla prova precedente (non tracciato, non toccato).
- `npm ci`: ok, con il solito avviso `allowScripts` per il postinstall di esbuild. `npm run strumenti -- --senza-prova`: Chrome headless shell 149.0.7790.0 e FFmpeg già presenti, prova del PC saltata.
- Patch applicata: `node --check` ok, `git diff --stat`: `render/render.mjs | 6 +++---`.
- Corso attivo: `elite-aziende`.

## 1. Solo screenshot, RTX (senza FFmpeg)

Corso elite, fotogrammi 3000–3800, 5 configurazioni × 3 giri alternati. Tutte le 15 esecuzioni sono riuscite.

| Configurazione | P × S | `webgl` | fps (mediana) | cpuMsPerFotogramma (mediana) | CPU processo GPU, s (mediana) |
|---|---|---|---|---|---|
| base | 3 × 6 | SwiftShader (ANGLE Vulkan, software) | 31,4 | 173 | 56,7 |
| d3d11-hp | 3 × 6 | NVIDIA GeForce RTX 3050 Ti Laptop GPU, Direct3D11 | 28,3 | 137 | 55,0 |
| d3d11-hp-noblock | 3 × 6 | NVIDIA GeForce RTX 3050 Ti Laptop GPU, Direct3D11 | 28,9 | 135 | 52,8 |
| gpu-hp | 3 × 6 | NVIDIA GeForce RTX 3050 Ti Laptop GPU, Direct3D11 | **33,2** | **115** | 45,8 |
| d3d11-hp-4x8 | 4 × 8 | NVIDIA GeForce RTX 3050 Ti Laptop GPU, Direct3D11 | 32,1 | 170 | 69,1 |

Singoli giri (fps / ms per fotogramma / CPU processo GPU in s):

| Configurazione | giro 1 | giro 2 | giro 3 |
|---|---|---|---|
| base | 35,9 / 142 / 48,1 | 31,4 / 173 / 56,7 | 16,9 / 381 / 115,3 |
| d3d11-hp | 53,1 / 59 / 23,7 | 28,3 / 137 / 55,0 | 28,1 / 139 / 56,1 |
| d3d11-hp-noblock | 51,2 / 63 / 25,1 | 28,9 / 135 / 52,8 | 27,0 / 148 / 58,1 |
| gpu-hp | 49,3 / 67 / 26,9 | 28,1 / 141 / 55,1 | 33,2 / 115 / 45,8 |
| d3d11-hp-4x8 | 57,8 / 81 / 33,9 | 26,9 / 209 / 85,2 | 32,1 / 170 / 69,1 |

Note:
- **La RTX parte anche senza `--ignore-gpu-blocklist`** (`d3d11-hp-noblock`) e anche senza `--use-angle=d3d11` (`gpu-hp`): in tutti i 9 giri `webgl` nomina la NVIDIA. Il driver 32.0.16.1060 non è nell'elenco dei driver difettosi di Chrome.
- **Il giro 1 è molto diverso dai giri 2 e 3.** Nel giro 1 le configurazioni con la RTX vanno a 49–58 fps contro i 35,9 di base, con meno della metà della CPU per fotogramma (59–81 ms contro 142). Dal giro 2 tutte scendono a 27–33 fps e i ms per fotogramma raddoppiano, anche per la RTX. È un calo di tutto il PC dopo qualche minuto di carico, molto probabilmente termico (il portatile riduce la frequenza della CPU). Le mediane quindi descrivono il PC «caldo» e mettono le configurazioni quasi alla pari; il confronto affidabile è quello dei render del passo 3, in ordine A B B A.
- Il giro misurato prima con Chrome dell'utente aperto (scartato) dava: base 11,8; d3d11-hp 24,2; d3d11-hp-noblock 20,0; gpu-hp 25,7; d3d11-hp-4x8 24,3 fps (sempre NVIDIA per le configurazioni GPU).
- La mediana di `d3d11-hp-4x8` (32,1) è il 13% sopra quella di `d3d11-hp` (28,3): per la regola del prompt è stato fatto anche il render `hp-4x8`.

Fedeltà contro `base` (PNG dello stesso fotogramma, `ffmpeg -lavfi ssim`):

```
d3d11-hp 3100.png SSIM R:0.998533 (28.335941) G:0.998554 (28.398794) B:0.998554 (28.398689) All:0.998547 (28.377707)
d3d11-hp-noblock 3100.png SSIM R:0.998533 (28.335941) G:0.998554 (28.398794) B:0.998554 (28.398689) All:0.998547 (28.377707)
gpu-hp 3100.png SSIM R:0.998533 (28.335941) G:0.998554 (28.398794) B:0.998554 (28.398689) All:0.998547 (28.377707)
d3d11-hp-4x8 3100.png SSIM R:0.998533 (28.335941) G:0.998554 (28.398794) B:0.998554 (28.398689) All:0.998547 (28.377707)
d3d11-hp 3400.png SSIM R:0.997535 (26.082208) G:0.997590 (26.179948) B:0.997595 (26.188404) All:0.997573 (26.149919)
d3d11-hp-noblock 3400.png SSIM R:0.997535 (26.082208) G:0.997590 (26.179948) B:0.997595 (26.188404) All:0.997573 (26.149919)
gpu-hp 3400.png SSIM R:0.997535 (26.082208) G:0.997590 (26.179948) B:0.997595 (26.188404) All:0.997573 (26.149919)
d3d11-hp-4x8 3400.png SSIM R:0.997535 (26.082208) G:0.997590 (26.179948) B:0.997595 (26.188404) All:0.997573 (26.149919)
d3d11-hp 3700.png SSIM R:0.996990 (25.214227) G:0.997005 (25.236584) B:0.996992 (25.216961) All:0.996996 (25.222579)
d3d11-hp-noblock 3700.png SSIM R:0.996990 (25.214227) G:0.997005 (25.236584) B:0.996992 (25.216961) All:0.996996 (25.222579)
gpu-hp 3700.png SSIM R:0.996990 (25.214227) G:0.997005 (25.236584) B:0.996992 (25.216961) All:0.996996 (25.222579)
d3d11-hp-4x8 3700.png SSIM R:0.996990 (25.214227) G:0.997005 (25.236584) B:0.996992 (25.216961) All:0.996996 (25.222579)
```

Le quattro configurazioni con la RTX danno pixel identici tra loro (stessi valori fino all'ultima cifra), e uguali a quelli di `d3d11-hp` della prova precedente.

## 2. Test di fedeltà di os-engine con la RTX

`node --test --test-concurrency=1 --test-name-pattern 'fedelt' test/render.test.mjs` con `OS_ENGINE_PESANTI=1`.

**base** (124 s) — `✔ fedeltà paper e icone`, `✔ fedeltà drone col mosso` (pass 2, fail 0):

```
SSIM paper (win32-x64): minimo 0.99428 (f00034.png), medio 0.99636; 55 fotogrammi in 5.3 s
SSIM icone (win32-x64): minimo 0.96688 (f00142.png), medio 0.99282; 170 fotogrammi in 43.7 s
SSIM icone (win32-x64) senza f121+ (testo in font di sistema Mac (Avenir Next, SF Pro Display) sostituiti da Arial su Windows): minimo 0.99952 (f00048.png)
SSIM drone (win32-x64): minimo 0.99439 (f00007.png), medio 0.99568; 10 fotogrammi in 46.2 s
```

**d3d11-hp** (57 s) — `✖ fedeltà paper e icone`, `✖ fedeltà drone col mosso` (pass 0, fail 2):

```
SSIM paper (win32-x64): minimo 0.99290 (f00032.png), medio 0.99507; 55 fotogrammi in 4.4 s
SSIM icone (win32-x64): minimo 0.95682 (f00146.png), medio 0.98414; 170 fotogrammi in 22.4 s
SSIM icone (win32-x64) senza f121+ (testo in font di sistema Mac (Avenir Next, SF Pro Display) sostituiti da Arial su Windows): minimo 0.98690 (f00119.png)
SSIM drone (win32-x64): minimo 0.98618 (f00007.png), medio 0.98767; 10 fotogrammi in 14.3 s
AssertionError [ERR_ASSERTION]: SSIM icone (win32-x64) senza f121+ (...): minimo 0.98690 (f00119.png) < soglia 0.98928
AssertionError [ERR_ASSERTION]: SSIM drone (win32-x64): minimo 0.98618 (f00007.png), medio 0.98767; 10 fotogrammi in 14.3 s < soglia 0.98939
```

- Con la RTX **falliscono icone (senza f121+) e drone**: sotto le soglie attuali di `win32-x64` di 0,0024 e 0,0032. Paper scende ma non ha fatto fallire il test.
- I test con la RTX durano meno della metà (57 s contro 124 s).

`webgl` di `gpu-render-test-webgl.jsonl`: per `base` 6 righe (3 render × inizio/fine) tutte `ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)`; per `d3d11-hp` 6 righe tutte `ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU (0x000025A0) Direct3D11 vs_5_0 ps_5_0, D3D11)`.

## 3. Render completo di elite: RTX contro software

Dalla cartella videocorsi con il clone patchato, 11511 fotogrammi, screenshot JPEG, ordine base-1, hp-1, hp-2, base-2, poi hp-4x8.

| Render | Secondi (`fine`) | P × S | ms per screenshot | Fasi (s) | Rapporto sulla media base (418,6 s) |
|---|---|---|---|---|---|
| base-1 | 449,9 | 3 × 6 | 206,5 | compilazione 0,242 · avvio Chrome 0,286 · apertura schede 0,380 · fotogrammi 439,634 · chiusura FFmpeg e audio 9,330 | 1,075 |
| hp-1 | **308,7** | 3 × 6 | 127,7 | compilazione 0,259 · avvio Chrome 0,280 · apertura schede 0,418 · fotogrammi 296,223 · chiusura FFmpeg e audio 11,497 | **0,737** |
| hp-2 | **318,9** | 3 × 6 | 133,4 | compilazione 0,288 · avvio Chrome 0,362 · apertura schede 0,735 · fotogrammi 308,541 · chiusura FFmpeg e audio 8,944 | **0,762** |
| base-2 | 387,4 | 3 × 6 | 175,7 | compilazione 0,238 · avvio Chrome 0,289 · apertura schede 0,481 · fotogrammi 377,128 · chiusura FFmpeg e audio 9,213 | 0,925 |
| hp-4x8 | **280,5** | 4 × 8 | 155,0 | compilazione 0,279 · avvio Chrome 0,447 · apertura schede 0,393 · fotogrammi 270,738 · chiusura FFmpeg e audio 8,603 | **0,670** |

- `parallelo.origine` è `chiamante` in tutti (P × S passati da riga di comando).
- ms per screenshot = `screenshotMs / disegnati`: 2.376.689,1; 1.470.383,0; 1.535.715,1; 2.022.810,8; 1.784.558,7 ms / 11511. Tempo di disegno (`disegnoMs`): 251.054,8; 293.550,2; 301.926,2; 230.326,0; 365.971,7 ms.
- Tempo misurato da fuori: 450,8; 309,9; 319,9; 388,2; 281,5 s.
- **Con la RTX il render completo è più veloce del 24–26%** rispetto alla media dei due render software (hp 313,8 s di media contro 418,6 s). Con 4 × 8 il guadagno sale al 33%.
- I due render software differiscono tra loro del 14% (450 contro 387 s): è il rumore di fondo del PC. Anche il più veloce dei software resta più lento del più lento con la RTX.
- Rispetto al render di elite della prova precedente (stessa 0.1.4, 3 × 6, software: 622,4 s) qui base è più veloce: oggi il PC era più libero (Chrome chiuso).
- Peso degli MP4: base-1 57,2 MB; base-2 57,4; hp-1 59,2; hp-2 59,0; hp-4x8 58,7 MB.

`webgl.jsonl` (un `inizio` e una `fine` per render; **la RTX resta attiva per tutto il render**, nessun ritorno al software):

```
{"quando":"inizio","pid":23088,"flag":"","webgl":"ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)"}
{"quando":"fine","pid":23088,"flag":"","webgl":"ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)"}
{"quando":"inizio","pid":37676,"flag":"--enable-gpu --use-angle=d3d11 --ignore-gpu-blocklist --force_high_performance_gpu","webgl":"ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU (0x000025A0) Direct3D11 vs_5_0 ps_5_0, D3D11)"}
{"quando":"fine","pid":37676,"flag":"--enable-gpu --use-angle=d3d11 --ignore-gpu-blocklist --force_high_performance_gpu","webgl":"ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU (0x000025A0) Direct3D11 vs_5_0 ps_5_0, D3D11)"}
{"quando":"inizio","pid":34200,"flag":"--enable-gpu --use-angle=d3d11 --ignore-gpu-blocklist --force_high_performance_gpu","webgl":"ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU (0x000025A0) Direct3D11 vs_5_0 ps_5_0, D3D11)"}
{"quando":"fine","pid":34200,"flag":"--enable-gpu --use-angle=d3d11 --ignore-gpu-blocklist --force_high_performance_gpu","webgl":"ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU (0x000025A0) Direct3D11 vs_5_0 ps_5_0, D3D11)"}
{"quando":"inizio","pid":38680,"flag":"","webgl":"ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)"}
{"quando":"fine","pid":38680,"flag":"","webgl":"ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)"}
{"quando":"inizio","pid":20364,"flag":"--enable-gpu --use-angle=d3d11 --ignore-gpu-blocklist --force_high_performance_gpu","webgl":"ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU (0x000025A0) Direct3D11 vs_5_0 ps_5_0, D3D11)"}
{"quando":"fine","pid":20364,"flag":"--enable-gpu --use-angle=d3d11 --ignore-gpu-blocklist --force_high_performance_gpu","webgl":"ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU (0x000025A0) Direct3D11 vs_5_0 ps_5_0, D3D11)"}
```

SSIM dei video interi contro `base-1`:

```
base-2 SSIM Y:0.999977 (46.408470) U:0.999934 (41.784090) V:0.999941 (42.275464) All:0.999964 (44.417196)
hp-1   SSIM Y:0.998866 (29.455462) U:0.999617 (34.168031) V:0.999661 (34.696799) All:0.999124 (30.574605)
hp-2   SSIM Y:0.998867 (29.457302) U:0.999619 (34.195364) V:0.999662 (34.716948) All:0.999125 (30.579476)
hp-4x8 SSIM Y:0.998866 (29.452098) U:0.999634 (34.365716) V:0.999676 (34.888266) All:0.999129 (30.597928)
```

I 5 fotogrammi peggiori (n, All):

| base-2 | hp-1 | hp-2 | hp-4x8 |
|---|---|---|---|
| 10756 · 0,996174 | 6616 · 0,993840 | 6616 · 0,993821 | 6616 · 0,993825 |
| 10749 · 0,996219 | 107 · 0,994321 | 107 · 0,994321 | 107 · 0,994321 |
| 10746 · 0,996221 | 106 · 0,994812 | 106 · 0,994812 | 106 · 0,994812 |
| 10082 · 0,997135 | 105 · 0,994864 | 105 · 0,994864 | 105 · 0,994864 |
| 10031 · 0,997168 | 101 · 0,994902 | 101 · 0,994902 | 101 · 0,994902 |

Due render software identici differiscono pochissimo (All 0,99996, solo la codifica). La RTX cambia i pixel di più ma in modo uniforme (All 0,99912–0,99913), con il fotogramma peggiore a 0,9938; i tre render con la RTX danno gli stessi fotogrammi peggiori.

## 4. Solo grafica integrata Intel UHD

Preferenza grafica di Windows impostata per `C:\Users\RiccardoLiciotti\AppData\Local\os-engine\chrome\chrome-headless-shell\win64-149.0.7790.0\chrome-headless-shell-win64\chrome-headless-shell.exe`: valore precedente **assente**, impostato `GpuPreference=1;`. **La preferenza ha funzionato**: `intel` e `intel-ignore` nominano la Intel UHD in tutti i giri.

| Configurazione | `webgl` | fps (mediana) | cpuMsPerFotogramma (mediana) | CPU processo GPU, s (mediana) |
|---|---|---|---|---|
| base-i | SwiftShader (ANGLE Vulkan, software) | 32,0 | 170 | 54,9 |
| intel | Intel(R) UHD Graphics (0x00009A60), Direct3D11 | **34,3** | **84** | **34,5** |
| intel-ignore | Intel(R) UHD Graphics (0x00009A60), Direct3D11 | 34,0 | 83 | 33,9 |

Singoli giri (fps / ms per fotogramma / CPU processo GPU in s):

| Configurazione | giro 1 | giro 2 | giro 3 |
|---|---|---|---|
| base-i | 32,0 / 170 / 54,9 | 33,0 / 160 / 52,7 | 31,7 / 170 / 55,8 |
| intel | 33,3 / 104 / 50,7 | 34,3 / 84 / 34,5 | 35,6 / 80 / 32,3 |
| intel-ignore | 34,5 / 86 / 35,1 | 34,0 / 83 / 33,9 | 33,2 / 83 / 33,5 |

- **La Intel parte anche senza `--ignore-gpu-blocklist`**: il driver 32.0.101.7088 non è nell'elenco dei driver difettosi.
- La Intel va solo il 7% più veloce del software (34,3 contro 32,0 fps), ma **dimezza la CPU per fotogramma** (84 contro 170 ms). Qui i tre giri sono stabili, al contrario del passo 1.

SSIM contro `base-i`:

```
intel 3100.png SSIM R:0.998493 (28.218516) G:0.998518 (28.290915) B:0.998550 (28.386810) All:0.998520 (28.298200)
intel-ignore 3100.png SSIM R:0.998493 (28.218516) G:0.998518 (28.290915) B:0.998550 (28.386810) All:0.998520 (28.298200)
intel 3400.png SSIM R:0.997777 (26.531310) G:0.997809 (26.593763) B:0.997814 (26.603751) All:0.997800 (26.576156)
intel-ignore 3400.png SSIM R:0.997777 (26.531310) G:0.997809 (26.593763) B:0.997814 (26.603751) All:0.997800 (26.576156)
intel 3700.png SSIM R:0.997091 (25.362500) G:0.997116 (25.399996) B:0.997100 (25.376687) All:0.997102 (25.379700)
intel-ignore 3700.png SSIM R:0.997091 (25.362500) G:0.997116 (25.399996) B:0.997100 (25.376687) All:0.997102 (25.379700)
```

Valori molto vicini a quelli della RTX (0,9970–0,9985), ma non identici.

Test di fedeltà con la Intel (`OS_ENGINE_PROVA_FLAG = '--enable-gpu --use-angle=d3d11'`, perché `intel` nominava già la Intel) — `✖ fedeltà paper e icone`, `✖ fedeltà drone col mosso` (pass 0, fail 2):

```
SSIM paper (win32-x64): minimo 0.99290 (f00032.png), medio 0.99507; 55 fotogrammi in 5.0 s
SSIM icone (win32-x64): minimo 0.95664 (f00146.png), medio 0.98393; 170 fotogrammi in 30.0 s
SSIM icone (win32-x64) senza f121+ (testo in font di sistema Mac (Avenir Next, SF Pro Display) sostituiti da Arial su Windows): minimo 0.98667 (f00119.png)
SSIM drone (win32-x64): minimo 0.98621 (f00007.png), medio 0.98760; 10 fotogrammi in 17.0 s
AssertionError [ERR_ASSERTION]: SSIM icone (win32-x64) senza f121+ (...): minimo 0.98667 (f00119.png) < soglia 0.98928
AssertionError [ERR_ASSERTION]: SSIM drone (win32-x64): minimo 0.98621 (f00007.png), medio 0.98760; 10 fotogrammi in 17.0 s < soglia 0.98939
```

Stesso risultato della RTX: falliscono icone (senza f121+) e drone, con valori quasi uguali. `webgl` delle 6 righe del test: tutte `ANGLE (Intel, Intel(R) UHD Graphics (0x00009A60) Direct3D11 vs_5_0 ps_5_0, D3D11)`.

**Render completo con la Intel: non fatto.** La migliore mediana Intel (34,3) è solo il 7,2% sopra `base-i` (32,0), sotto il 10% richiesto.

Ripristino della preferenza: valore rimosso (prima non c'era). Controllo dopo il ripristino: nessun valore per `chrome-headless-shell.exe` in `HKCU:\Software\Microsoft\DirectX\UserGpuPreferences`.

## 5. Pulizia

`git checkout -- render/render.mjs` fatto; `git status --short` mostra solo questo file e `prova-pc.txt` (della prova precedente). Cancellati `%TEMP%\gpu-render-elite`, `%TEMP%\gpu-render-png`, `%TEMP%\flag-gpu.mjs`, `%TEMP%\patch-prova-gpu.mjs` e i file `%TEMP%\gpu-render-*.txt` / `.jsonl`.

## Errori

Nessun errore di esecuzione: tutte le 24 esecuzioni di `flag-gpu.mjs`, i 5 render e i confronti SSIM sono riusciti. Gli unici exit code diversi da 0 sono i test di fedeltà con la RTX e con la Intel, falliti per soglia (dati, non errori).

## In breve

1. **RTX sul render completo di elite: −24/−26%** di tempo rispetto al software (−33% con 4 × 8), e la RTX resta attiva per tutto il render.
2. **Non serve `--ignore-gpu-blocklist`**: sia la RTX sia la Intel partono con i loro driver attuali anche senza.
3. **Intel UHD da sola: velocità quasi uguale al software (+7%), ma metà della CPU** per fotogramma.
4. **Pixel: con qualsiasi scheda grafica i test di fedeltà di icone e drone falliscono** contro le soglie attuali di `win32-x64`, che sono state misurate con il software. RTX e Intel danno valori quasi identici tra loro.
