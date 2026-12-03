# Risultati prova Windows — opzione per la grafica integrata

Data: 3 dicembre 2026. PC: lo stesso di `piani/risultati-windows-gpu-render.md` (i9-11900H, 16 GB,
NVIDIA RTX 3050 Ti Laptop + Intel UHD). Ramo `gpu-windows`, Chrome headless shell 149.0.7790.0.
Prova eseguita da Claude Code (Opus 5.5) seguendo `piani/prompt-prova-windows-integrata.md`.

**Risposta: con `--force_low_power_gpu` Chrome usa la Intel in tutti e 3 i giri: sì.**

## Schede del PC

```
Name                                  DriverVersion DriverDate
----                                  ------------- ----------
Parsec Virtual Display Adapter        0.45.0.0      25/01/2024 01:00:00
Intel(R) UHD Graphics                 32.0.101.7088 17/06/2026 02:00:00
NVIDIA GeForce RTX 3050 Ti Laptop GPU 32.0.16.1074  02/07/2026 02:00:00
```

## Preferenza grafica di Windows

`HKCU:\Software\Microsoft\DirectX\UserGpuPreferences` contiene solo
`GraphicsFeaturesNotificationConfig : 1`: **nessuna voce per `chrome-headless-shell.exe`**, quindi la
misura è valida.

## GPU usata (renderer WebGL)

| Flag | Giro 1 | Giro 2 | Giro 3 |
|---|---|---|---|
| `--enable-gpu --use-angle=d3d11 --force_high_performance_gpu` | NVIDIA | NVIDIA | NVIDIA |
| `--enable-gpu --use-angle=d3d11 --force_low_power_gpu` | Intel | Intel | Intel |
| `--enable-gpu --use-angle=d3d11` | NVIDIA | NVIDIA | NVIDIA |

Senza flag di scelta Chrome usa già la NVIDIA.

## Schede viste da Chrome

`attiva` è sempre `null` (Chrome non lo riporta). Con `--force_low_power_gpu` la Intel passa in testa
all'elenco; negli altri due gruppi in testa c'è la NVIDIA. La Intel compare due volte e c'è anche il
Microsoft Basic Render Driver.

```
[{"produttore":4318,"modello":"NVIDIA GeForce RTX 3050 Ti Laptop GPU","driver":"32.0.16.1074","attiva":null},{"produttore":32902,"modello":"Intel(R) UHD Graphics","driver":"32.0.101.7088","attiva":null},{"produttore":32902,"modello":"Intel(R) UHD Graphics","driver":"32.0.101.7088","attiva":null},{"produttore":5140,"modello":"Microsoft Basic Render Driver","driver":"10.0.26100.9818","attiva":null}]
```

## Le 9 righe di `nome-gpu.jsonl`

```
{"flag":"--enable-gpu --use-angle=d3d11 --force_high_performance_gpu","webgl":"ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU (0x000025A0) Direct3D11 vs_5_0 ps_5_0, D3D11)","schede":[{"produttore":4318,"modello":"NVIDIA GeForce RTX 3050 Ti Laptop GPU","driver":"32.0.16.1074","attiva":null},{"produttore":32902,"modello":"Intel(R) UHD Graphics","driver":"32.0.101.7088","attiva":null},{"produttore":32902,"modello":"Intel(R) UHD Graphics","driver":"32.0.101.7088","attiva":null},{"produttore":5140,"modello":"Microsoft Basic Render Driver","driver":"10.0.26100.9818","attiva":null}]}
{"flag":"--enable-gpu --use-angle=d3d11 --force_low_power_gpu","webgl":"ANGLE (Intel, Intel(R) UHD Graphics (0x00009A60) Direct3D11 vs_5_0 ps_5_0, D3D11)","schede":[{"produttore":32902,"modello":"Intel(R) UHD Graphics","driver":"32.0.101.7088","attiva":null},{"produttore":4318,"modello":"NVIDIA GeForce RTX 3050 Ti Laptop GPU","driver":"32.0.16.1074","attiva":null},{"produttore":32902,"modello":"Intel(R) UHD Graphics","driver":"32.0.101.7088","attiva":null},{"produttore":5140,"modello":"Microsoft Basic Render Driver","driver":"10.0.26100.9818","attiva":null}]}
{"flag":"--enable-gpu --use-angle=d3d11","webgl":"ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU (0x000025A0) Direct3D11 vs_5_0 ps_5_0, D3D11)","schede":[{"produttore":4318,"modello":"NVIDIA GeForce RTX 3050 Ti Laptop GPU","driver":"32.0.16.1074","attiva":null},{"produttore":32902,"modello":"Intel(R) UHD Graphics","driver":"32.0.101.7088","attiva":null},{"produttore":32902,"modello":"Intel(R) UHD Graphics","driver":"32.0.101.7088","attiva":null},{"produttore":5140,"modello":"Microsoft Basic Render Driver","driver":"10.0.26100.9818","attiva":null}]}
{"flag":"--enable-gpu --use-angle=d3d11 --force_high_performance_gpu","webgl":"ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU (0x000025A0) Direct3D11 vs_5_0 ps_5_0, D3D11)","schede":[{"produttore":4318,"modello":"NVIDIA GeForce RTX 3050 Ti Laptop GPU","driver":"32.0.16.1074","attiva":null},{"produttore":32902,"modello":"Intel(R) UHD Graphics","driver":"32.0.101.7088","attiva":null},{"produttore":32902,"modello":"Intel(R) UHD Graphics","driver":"32.0.101.7088","attiva":null},{"produttore":5140,"modello":"Microsoft Basic Render Driver","driver":"10.0.26100.9818","attiva":null}]}
{"flag":"--enable-gpu --use-angle=d3d11 --force_low_power_gpu","webgl":"ANGLE (Intel, Intel(R) UHD Graphics (0x00009A60) Direct3D11 vs_5_0 ps_5_0, D3D11)","schede":[{"produttore":32902,"modello":"Intel(R) UHD Graphics","driver":"32.0.101.7088","attiva":null},{"produttore":4318,"modello":"NVIDIA GeForce RTX 3050 Ti Laptop GPU","driver":"32.0.16.1074","attiva":null},{"produttore":32902,"modello":"Intel(R) UHD Graphics","driver":"32.0.101.7088","attiva":null},{"produttore":5140,"modello":"Microsoft Basic Render Driver","driver":"10.0.26100.9818","attiva":null}]}
{"flag":"--enable-gpu --use-angle=d3d11","webgl":"ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU (0x000025A0) Direct3D11 vs_5_0 ps_5_0, D3D11)","schede":[{"produttore":4318,"modello":"NVIDIA GeForce RTX 3050 Ti Laptop GPU","driver":"32.0.16.1074","attiva":null},{"produttore":32902,"modello":"Intel(R) UHD Graphics","driver":"32.0.101.7088","attiva":null},{"produttore":32902,"modello":"Intel(R) UHD Graphics","driver":"32.0.101.7088","attiva":null},{"produttore":5140,"modello":"Microsoft Basic Render Driver","driver":"10.0.26100.9818","attiva":null}]}
{"flag":"--enable-gpu --use-angle=d3d11 --force_high_performance_gpu","webgl":"ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU (0x000025A0) Direct3D11 vs_5_0 ps_5_0, D3D11)","schede":[{"produttore":4318,"modello":"NVIDIA GeForce RTX 3050 Ti Laptop GPU","driver":"32.0.16.1074","attiva":null},{"produttore":32902,"modello":"Intel(R) UHD Graphics","driver":"32.0.101.7088","attiva":null},{"produttore":32902,"modello":"Intel(R) UHD Graphics","driver":"32.0.101.7088","attiva":null},{"produttore":5140,"modello":"Microsoft Basic Render Driver","driver":"10.0.26100.9818","attiva":null}]}
{"flag":"--enable-gpu --use-angle=d3d11 --force_low_power_gpu","webgl":"ANGLE (Intel, Intel(R) UHD Graphics (0x00009A60) Direct3D11 vs_5_0 ps_5_0, D3D11)","schede":[{"produttore":32902,"modello":"Intel(R) UHD Graphics","driver":"32.0.101.7088","attiva":null},{"produttore":4318,"modello":"NVIDIA GeForce RTX 3050 Ti Laptop GPU","driver":"32.0.16.1074","attiva":null},{"produttore":32902,"modello":"Intel(R) UHD Graphics","driver":"32.0.101.7088","attiva":null},{"produttore":5140,"modello":"Microsoft Basic Render Driver","driver":"10.0.26100.9818","attiva":null}]}
{"flag":"--enable-gpu --use-angle=d3d11","webgl":"ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU (0x000025A0) Direct3D11 vs_5_0 ps_5_0, D3D11)","schede":[{"produttore":4318,"modello":"NVIDIA GeForce RTX 3050 Ti Laptop GPU","driver":"32.0.16.1074","attiva":null},{"produttore":32902,"modello":"Intel(R) UHD Graphics","driver":"32.0.101.7088","attiva":null},{"produttore":32902,"modello":"Intel(R) UHD Graphics","driver":"32.0.101.7088","attiva":null},{"produttore":5140,"modello":"Microsoft Basic Render Driver","driver":"10.0.26100.9818","attiva":null}]}
```

## Errori e note

- Nessun errore: 9 righe JSON su 9.
- Il Chrome personale era aperto durante la prova (il prompt chiedeva di chiuderlo). Non tocca questa
  misura, perché il motore usa un Chrome headless separato con il suo profilo.
- `npm ci` avvisa che lo script di installazione di `esbuild@0.28.1` non è nell'elenco `allowScripts`
  (`npm warn install-scripts`). Per questa prova non conta.
- Sul PC c'è anche un adattatore virtuale (Parsec Virtual Display Adapter), che Chrome non elenca.
