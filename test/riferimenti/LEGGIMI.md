# Riferimenti di fedeltà

Fotogrammi PNG prodotti da **Remotion 4.0.484** su Mac Intel (macOS, Node 23.11) il **30/11/2026**, prima di togliere Remotion dal progetto dei videocorsi. Servono ai test per verificare che il motore di os-engine produca le stesse immagini (SSIM, vedi `test/ssim.mjs`).

- `paper/` (55 fotogrammi), `icone/` (170), `drone/` (10): copiati da `prova-motore/rif-out/<scena>/element-*.png` del progetto videocorsi, rinominati `fNNNNN.png` con lo stesso indice (5 cifre).
- I riferimenti del corso `elite-aziende` (44 fotogrammi) restano nel progetto videocorsi, in `test-motore/riferimenti/elite-aziende/` (PNG senza perdita più `fotogrammi.json`).

**Non si rigenerano.** Remotion non fa più parte del progetto: questi file sono l'unica fonte del riferimento. Non vanno modificati né sostituiti con output del nostro motore.

Fotogrammi di `elite-aziende`: scelti con la regola di `fotogrammi.mjs` (per ogni scena inizio = `da + min(durata-1, voceDa+30)` e fine = `da + durata - 4`, più sigla e chiusura), 44 in tutto, resi in 5 min circa.

## Soglie SSIM per piattaforma

`soglia(caso)` in `test/ssim.mjs` sceglie i valori per `<sistema>-<architettura>` (`process.platform`-`process.arch`). Una piattaforma non in tabella dà errore: nessun ripiego silenzioso sui valori del Mac.

| Piattaforma | Dove | shotcraft | mosso | elite |
|---|---|---|---|---|
| darwin-x64 | Mac Intel dei riferimenti | 0,999 | 0,996 | 0,995 |
| darwin-arm64 | GitHub `macos-latest` | 0,99239 | 0,98936 | non misurata |
| win32-x64 | GitHub `windows-latest`; elite su un PC Windows 11 vero | 0,98928 | 0,98939 | 0,98878 |

- **darwin-x64**: valori del piano, macchina su cui Remotion ha prodotto i riferimenti. Misure del motore (Task 6): paper 0,99931, icone 0,99921, drone f0-f9 0,99643.
- **darwin-arm64 e win32-x64**: soglia = minimo misurato − 0,005, arrotondata per difetto a 5 decimali, mai sotto 0,97 (un valore sotto 0,97 è un difetto da correggere, non una soglia). Le differenze vengono dalla rasterizzazione (Apple Silicon) e dai font (Windows).
  - darwin-arm64, esecuzione pesante [46411756602](https://github.com/r-liciotti/os-engine/actions/runs/46411756602): paper 0,99938, icone 0,99739 (f152), drone f0-f9 0,99436 (f7). shotcraft = 0,99739 − 0,005; mosso = 0,99436 − 0,005.
  - win32-x64, esecuzione pesante 46411756602: paper 0,99428 (f34), icone tutti i fotogrammi 0,96688 (f142), drone f0-f9 0,99439 (f7). Normale [46415244885](https://github.com/r-liciotti/os-engine/actions/runs/46415244885): icone f0-f120 0,99952 (f48). shotcraft = min(0,99428, 0,99952) − 0,005; mosso = 0,99439 − 0,005.
- **elite** fuori da darwin-x64: i riferimenti del corso stanno nel progetto dei videocorsi, quindi si misura su una macchina vera con il progetto (Task 10), non nella CI. win32-x64: minimo 0,99378 (f01559), medio 0,99808 su un PC Windows 11 (i9-11900H) con os-engine 0.1.1 → soglia 0,98878. darwin-arm64 resta da misurare: finché manca, `soglia('elite')` lì dà errore.

### Esclusione di icone su Windows

Su win32-x64 icone si confronta solo sui fotogrammi **f0-f120**. Da f121 compare il marchio `video-shotcraft` (font `"Avenir Next", Avenir, …`) e da f124 il titolo a 132 px «Every shot, / one place.» (`-apple-system, BlinkMacSystemFont, "SF Pro Display", …`). Sono font di sistema del Mac: su Windows Chrome li sostituisce con Arial e le lettere sono diverse (SSIM fino a 0,967 a f142). Lo stesso succede, in piccolo, al titolo di paper (`"Iowan Old Style", "Palatino Linotype", …` → Palatino Linotype), che resta sopra la soglia. Non è un difetto del motore: i riferimenti dipendono da font che non si possono distribuire. L'esclusione è in `ESCLUSIONI` di `test/ssim.mjs` (`fotogrammiConfrontabili`) e vale solo per win32-x64. L'intervallo viene dal codice della scena (`ramp(frame, 120, …)` del marchio, opacità 0 a f120; `start={124}` del titolo) ed è confermato dai valori per fotogramma su Windows (run 46415244885): f0-f120 tutti ≥ 0,99952 (f110-f120 = 1,00000), f121 0,99893, f126 0,99456, f130 0,99087, minimo 0,96688 a f142.

**Per i corsi veri**: le scene devono usare font inclusi nel progetto (`@fontsource`, come `test/scene/Prova.tsx`), mai font di sistema, così il render è uguale su Mac e Windows (Task 8).
