# Riferimenti di fedeltà

Fotogrammi PNG prodotti da **Remotion 4.0.484** su Mac Intel (macOS, Node 23.11) il **30/11/2026**, prima di togliere Remotion dal progetto dei videocorsi. Servono ai test per verificare che il motore di os-engine produca le stesse immagini (SSIM, vedi `test/ssim.mjs`).

- `paper/` (55 fotogrammi), `icone/` (170), `drone/` (10): copiati da `prova-motore/rif-out/<scena>/element-*.png` del progetto videocorsi, rinominati `fNNNNN.png` con lo stesso indice (5 cifre).
- I riferimenti del corso `elite-aziende` (44 fotogrammi) restano nel progetto videocorsi, in `test-motore/riferimenti/elite-aziende/` (PNG senza perdita più `fotogrammi.json`).

**Non si rigenerano.** Remotion non fa più parte del progetto: questi file sono l'unica fonte del riferimento. Non vanno modificati né sostituiti con output del nostro motore.

Fotogrammi di `elite-aziende`: scelti con la regola di `fotogrammi.mjs` (per ogni scena inizio = `da + min(durata-1, voceDa+30)` e fine = `da + durata - 4`, più sigla e chiusura), 44 in tutto, resi in 5 min circa.
