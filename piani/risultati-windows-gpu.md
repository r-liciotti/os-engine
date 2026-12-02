# Risultati prova Windows: prova del PC, opzioni GPU di Chrome, render di elite

Eseguita il 2026-12-02 seguendo `piani/prompt-prova-windows-gpu.md`, sul PC Windows del Task 10. Hardware: i9-11900H, 8 core / 16 thread, 16 GB, NVIDIA RTX 3050 Ti Laptop + Intel UHD, Windows 11 Pro 10.0.26300. Motore os-engine v0.1.4 dal clone (`main` a `efdb789`). Nessuna modifica al codice.

## Condizioni di partenza

- Carico CPU prima del passo 1: **1,2%**, media di 5 campioni da `Win32_PerfFormattedData_PerfOS_Processor` (0, 0, 0, 6, 0%).
- Alimentazione: collegato alla corrente, batteria al 100%.
- Modalità di risparmio energia: **Prestazioni migliori** (overlay attivo `ded574b5-45a0-4f42-8737-46345c09c238`; schema di base Bilanciato).
- Programmi aperti: **Chrome dell'utente aperto** (20 processi `chrome.exe`) e 6 `msedgewebview2`. Al momento non usavano CPU, ma possono aver aggiunto rumore alle misure.

## 1. Prova del PC (os-engine v0.1.4)

`npm run strumenti -- --prova`:

```
> os-engine@0.1.4 strumenti
> node render/scarica-strumenti.mjs --prova

[strumenti] cartella: C:\Users\RiccardoLiciotti\AppData\Local\os-engine
[strumenti] Chrome headless shell 149.0.7790.0 (win64)
[strumenti] Chrome: C:\Users\RiccardoLiciotti\AppData\Local\os-engine\chrome\chrome-headless-shell\win64-149.0.7790.0\chrome-headless-shell-win64\chrome-headless-shell.exe
[strumenti] FFmpeg già pronto in C:\Users\RiccardoLiciotti\AppData\Local\os-engine\ffmpeg
[strumenti] prova del PC: circa 90 secondi (processi Chrome e schede più veloci su questo computer)
[strumenti]   1 × 4: 25,4 fotogrammi/s
[strumenti]   2 × 4: 29,1 fotogrammi/s (+15% sul passo prima)
[strumenti]   3 × 6: 36,0 fotogrammi/s (+24% sul passo prima)
[strumenti]   4 × 8: 39,0 fotogrammi/s (+9% sul passo prima)
[strumenti]   3 × 3: 27,3 fotogrammi/s (1 scheda per processo)
[strumenti] scelta: 3 processi Chrome × 6 schede, 36,0 fotogrammi/s (la più veloce, 4 × 8, dava solo il 9% in più); prova in 37 s
[strumenti] pronto.
```

**Scelta: P × S = 3 × 6.** La stessa scelta era uscita dalla prima prova, fatta poco prima nella stessa giornata (1 × 4 26,2; 2 × 4 31,2; 3 × 6 37,8; 4 × 8 38,8; 3 × 3 25,3 fotogrammi/s).

## 2. Opzioni GPU di Chrome (solo screenshot JPEG 95, senza FFmpeg)

Corso elite-aziende attivo, fotogrammi 3000–3800, 3 × 6, 5 configurazioni × 3 giri alternati. Tutte le 15 esecuzioni sono riuscite.

| Configurazione | `webgl` | fps (mediana) | cpuMsPerFotogramma (mediana) | CPU processo GPU, s (mediana) |
|---|---|---|---|---|
| base | SwiftShader (ANGLE Vulkan, software) | 19,6 | 327 | 97,6 |
| disable-gpu | SwiftShader (ANGLE Vulkan, software) | 22,9 | 285 | 82,0 |
| disable-gpu-compositing | SwiftShader (ANGLE Vulkan, software) | 24,5 | 198 | 78,2 |
| d3d11 | NVIDIA GeForce RTX 3050 Ti Laptop GPU, Direct3D11 | 32,3 | 120 | 47,6 |
| d3d11-hp | NVIDIA GeForce RTX 3050 Ti Laptop GPU, Direct3D11 | **35,5** | **104** | **41,5** |

Valori dei singoli giri (fps / ms per fotogramma):

| Configurazione | giro 1 | giro 2 | giro 3 |
|---|---|---|---|
| base | 30,4 / 170 | 19,6 / 327 | 18,8 / 341 |
| disable-gpu | 17,7 / 368 | 22,9 / 285 | 24,0 / 275 |
| disable-gpu-compositing | 19,4 / 328 | 25,3 / 193 | 24,5 / 198 |
| d3d11 | 31,4 / 129 | 33,3 / 114 | 32,3 / 120 |
| d3d11-hp | 36,2 / 104 | 30,3 / 130 | 35,5 / 104 |

Note:
- Senza opzioni Chrome headless usa **SwiftShader**, cioè la grafica in software. Con `--enable-gpu --use-angle=d3d11 --ignore-gpu-blocklist` usa la RTX 3050 Ti in tutti i giri, anche senza `--force_high_performance_gpu`.
- Con D3D11 il processo renderer passa da 52–128 s di CPU a 9–12 s. Il costo in CPU per fotogramma scende a circa un terzo.
- `base` varia molto: 30,4 fps al primo giro, ~19 dopo. Possibile effetto termico o del rumore di fondo (Chrome dell'utente aperto). Le configurazioni D3D11 sono molto più stabili tra un giro e l'altro.

Fedeltà contro `base` (PNG dello stesso fotogramma, `ffmpeg -lavfi ssim`):

```
disable-gpu 3100.png SSIM R:1.000000 (inf) G:1.000000 (inf) B:1.000000 (inf) All:1.000000 (inf)
disable-gpu-compositing 3100.png SSIM R:1.000000 (inf) G:1.000000 (inf) B:1.000000 (inf) All:1.000000 (inf)
d3d11 3100.png SSIM R:0.998533 (28.335941) G:0.998554 (28.398794) B:0.998554 (28.398689) All:0.998547 (28.377707)
d3d11-hp 3100.png SSIM R:0.998533 (28.335941) G:0.998554 (28.398794) B:0.998554 (28.398689) All:0.998547 (28.377707)
disable-gpu 3400.png SSIM R:1.000000 (inf) G:1.000000 (inf) B:1.000000 (inf) All:1.000000 (inf)
disable-gpu-compositing 3400.png SSIM R:1.000000 (inf) G:1.000000 (inf) B:1.000000 (inf) All:1.000000 (inf)
d3d11 3400.png SSIM R:0.997535 (26.082208) G:0.997590 (26.179948) B:0.997595 (26.188404) All:0.997573 (26.149919)
d3d11-hp 3400.png SSIM R:0.997535 (26.082208) G:0.997590 (26.179948) B:0.997595 (26.188404) All:0.997573 (26.149919)
disable-gpu 3700.png SSIM R:1.000000 (inf) G:1.000000 (inf) B:1.000000 (inf) All:1.000000 (inf)
disable-gpu-compositing 3700.png SSIM R:1.000000 (inf) G:1.000000 (inf) B:1.000000 (inf) All:1.000000 (inf)
d3d11 3700.png SSIM R:0.996990 (25.214227) G:0.997005 (25.236584) B:0.996992 (25.216961) All:0.996996 (25.222579)
d3d11-hp 3700.png SSIM R:0.996990 (25.214227) G:0.997005 (25.236584) B:0.996992 (25.216961) All:0.996996 (25.222579)
```

`disable-gpu` e `disable-gpu-compositing` sono identici a `base` (SSIM 1). Con D3D11 i pixel cambiano leggermente (All 0,9970–0,9985), allo stesso modo con e senza `--force_high_performance_gpu`.

## 3. Render completo di elite: v0.1.4 con la scelta del PC contro i vecchi predefiniti

Render dal clone os-engine, corso elite-aziende, 11511 fotogrammi, screenshot JPEG.

| Render | Secondi (`fine`) | P × S | ms per screenshot | Fasi (s) | Rapporto su 795,7 s |
|---|---|---|---|---|---|
| scelta del PC | **622,4** | 3 × 6 (`origine: prova`) | 287,8 | compilazione 0,305 · avvio Chrome 0,312 · apertura schede 0,699 · fotogrammi 613,181 · chiusura FFmpeg e audio 7,852 | **0,78** |
| vecchi predefiniti | 742,5 | 1 × 4 (`origine: chiamante`) | 219,0 | compilazione 0,318 · avvio Chrome 0,212 · apertura schede 0,233 · fotogrammi 733,403 · chiusura FFmpeg e audio 8,354 | 0,93 |

- ms per screenshot = `screenshotMs / disegnati`: 3.313.404,7 / 11511 e 2.521.062,5 / 11511. Il tempo di disegno vale 341.017,7 ms con 3 × 6 e 405.991,6 ms con 1 × 4.
- Tempo misurato da fuori: 623,2 s e 743,3 s.
- 3 × 6 contro 1 × 4: **−16%** (622,4 / 742,5 = 0,84). Contro la v0.1.1 del 2026-12-01 (PNG, 1 × 4, 795,7 s): −22% con la scelta del PC, −7% con 1 × 4 (effetto degli screenshot JPEG).
- Il guadagno sul corso vero è molto più piccolo di quello della prova del PC: lì 3 × 6 faceva il +42% rispetto a 1 × 4, qui il render va a 18,8 fotogrammi/s contro i 36 della prova. Ogni screenshot costa di più con 3 × 6 (288 ms contro 219): con la grafica in software le schede si contendono la CPU.
- Peso degli MP4: 60,1 MB (3 × 6) e 60,5 MB (1 × 4).

## Errori

Nessuno: la prova del PC, le 15 esecuzioni di `flag-gpu.mjs`, i 12 confronti SSIM e i due render sono finiti tutti con exit 0. File temporanei cancellati come richiesto (`%TEMP%\elite-prova`, `%TEMP%\flag-gpu-png`, `%TEMP%\flag-gpu.mjs`).
