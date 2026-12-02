# Prompt per la sessione «Strada A: più processi Chrome scelti dal PC»

Da incollare in una sessione nuova di Claude Code su os-engine, partendo dal ramo `cache-pezzi` (o da main dopo il merge).

Compito: ottimizzare la velocità dei render di os-engine con la «strada A». Le tre parti:
1. più processi Chrome, con il numero (e le schede per processo) scelto da una breve prova del PC;
2. la configurazione scelta salvata, per non ripetere la prova a ogni render;
3. priorità bassa dei processi del render, così il PC resta usabile mentre il cliente lavora.

Punto di partenza:
- `render/render.mjs` ha già N processi Chrome × M schede con una coda comune: `SCHEDE = 4`, `PROCESSI = 1`, opzioni `schede`/`processi` e `--schede`/`--processi`. Il lavoro è scegliere i valori e salvarli, non costruire il parallelismo.
- Misura: col corso vero (1 Chrome, 4 schede) il carico era circa 9 su 16 thread (Mac Intel i9-9980HK). Nel prototipo, da 1 a 6 Chrome una scena passava da 46 a 25-32 s (1,5-1,8 volte).
- Banco di prova esistente: `banco/banco.mjs` (`npm run banco`, `--contro <ref>`, `--giri`, `--solo <scena>`), con verdetto statistico, fedeltà e peso: misure prima e dopo con questo.
- Windows codifica con `h264_mf`, il Mac con VideoToolbox a 1 Mbit/s medio (`MBIT_MAC = 1`): la prova del PC deve funzionare su tutti e due.
- Calore: un render lungo a schermo spento ha mandato il Mac in stop per «Dark Wake Thermal Emergency». Più processi vuol dire più calore: la scelta non deve prendere il massimo assoluto se il guadagno è piccolo. Per i render lunghi sul Mac usa `caffeinate -dimsu`, perché `caffeinate -i` non basta.

Processo: skill superpowers `brainstorming` (leggi codice e `LEGGIMI.md`, proponi gli approcci con una raccomandazione: dove salvare la configurazione, quando rifare la prova, priorità bassa su Mac e Windows), progetto in `piani/2026-12-0X-<tema>-design.md` da far approvare, poi `writing-plans` ed esecuzione nel modo scelto da Riccardo.

Fatto vuol dire: progetto approvato, implementazione con test (`npm test` verde, pesanti con `OS_ENGINE_PESANTI=1` se tocchi il percorso di render), misura col banco che mostri il guadagno sul Mac, nessuna perdita di fedeltà, voce nel worklog.

Regole (CLAUDE.md): italiano; ogni attività in `WORKLOG.md` (radice, ignorato da git, non committare) con «In sintesi» e «Utilizzo dell'AI»; commit solo su richiesta; push e merge mai senza chiedere; il giudizio visivo è di Riccardo; nessun rilascio né aggiornamento della dipendenza in videocorsi senza richiesta; Whisper già installato.

Difetto noto: con `OS_ENGINE_PESANTI=1` il test «banco reale, un giro su paper contro HEAD» può fallire per una gara con `test/banco/riferimento.test.mjs` (stessa copia di HEAD in `os-engine-banco/`); da solo passa.
