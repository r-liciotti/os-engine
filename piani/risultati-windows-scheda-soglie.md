# Risultati prova Windows — soglie della scheda grafica e render di elite con la 0.3.0

Data: 3 dicembre 2026. PC: lo stesso di `piani/risultati-windows-gpu-render.md` (i9-11900H, 16 GB,
NVIDIA RTX 3050 Ti Laptop + Intel UHD, Windows 11 Pro 10.0.26300). Ramo `scheda-grafica`, os-engine 0.3.0,
Chrome headless shell 149.0.7790.0. Driver: NVIDIA 32.0.16.1074, Intel 32.0.101.7088.
Prova eseguita da Claude Code (Opus 5.5) seguendo `piani/prompt-prova-windows-scheda-soglie.md`.

## In breve

1. **Soglie proposte:** `shotcraft` = **0,98167**, `mosso` = **0,98118** (calcolo più sotto).
2. NVIDIA e Intel danno quasi gli stessi pixel: la differenza dei minimi SSIM è al massimo 0,00023.
3. **Render completo di Elite: 280,1 s con la NVIDIA** (scelta da sola, gradino `dedicata`) **contro 372,3 s
   forzando il processore**: con la scheda il render dura il 25% in meno. Entrambi i tempi stanno sotto le
   attese del prompt (280-320 s e 390-450 s).
4. Il registro dei render non contiene percorsi né nomi di corsi.

## Condizioni

- Il Chrome personale era **aperto** (circa 20 processi), anche se il prompt chiedeva di chiuderlo. Può aver
  rallentato un po' le misure di tempo, ma non tocca i valori SSIM.
- `git status --short` dopo il checkout: solo `?? prova-pc.txt` (della prova precedente).
- `npm ci`: ok, con il solito avviso `allowScripts` per il postinstall di `esbuild@0.28.1`.

## 0. Uscita di `npm run strumenti -- --prova`

Stampa `registro dei render: …\registro-render.jsonl` e rifà la prova del PC. Scelta finale: **4 processi
Chrome × 8 schede**, 44,6 fotogrammi/s. Nel registro la prova risulta fatta con la NVIDIA
(`graficaProva.gradino` = `dedicata`). Le 158 righe dei suoni scaricati sono riportate per intero.

```
> os-engine@0.3.0 strumenti
> node render/scarica-strumenti.mjs --prova
[strumenti] cartella: C:\Users\RiccardoLiciotti\AppData\Local\os-engine
[strumenti] registro dei render: C:\Users\RiccardoLiciotti\AppData\Local\os-engine\registro-render.jsonl
[strumenti] Chrome headless shell 149.0.7790.0 (win64)
[strumenti] Chrome: C:\Users\RiccardoLiciotti\AppData\Local\os-engine\chrome\chrome-headless-shell\win64-149.0.7790.0\chrome-headless-shell-win64\chrome-headless-shell.exe
[strumenti] FFmpeg già pronto in C:\Users\RiccardoLiciotti\AppData\Local\os-engine\ffmpeg
[strumenti] suono sfx/camera/camera-autofocus: scarico https://assets.mixkit.co/active_storage/sfx/1437/1437-preview.mp3
[strumenti] suono sfx/camera/camera-lens-shutter: scarico https://assets.mixkit.co/active_storage/sfx/1433/1433-preview.mp3
[strumenti] suono sfx/camera/camera-shutter-hard: scarico https://assets.mixkit.co/active_storage/sfx/1430/1430-preview.mp3
[strumenti] suono sfx/camera/camera-shutter-vintage: scarico https://assets.mixkit.co/active_storage/sfx/1438/1438-preview.mp3
[strumenti] suono sfx/camera/click-camera: scarico https://assets.mixkit.co/active_storage/sfx/1133/1133-preview.mp3
[strumenti] suono sfx/camera/ui-zoom-in: scarico https://assets.mixkit.co/active_storage/sfx/2618/2618-preview.mp3
[strumenti] suono sfx/camera/ui-zoom-out: scarico https://assets.mixkit.co/active_storage/sfx/2619/2619-preview.mp3
[strumenti] suono sfx/camera/zoom-air-fast: scarico https://assets.mixkit.co/active_storage/sfx/2625/2625-preview.mp3
[strumenti] suono sfx/camera/zoom-futuristic: scarico https://assets.mixkit.co/active_storage/sfx/2626/2626-preview.mp3
[strumenti] suono sfx/camera/zoom-swipe-fast: scarico https://assets.mixkit.co/active_storage/sfx/2627/2627-preview.mp3
[strumenti] suono sfx/counter/clock-knob-spin: scarico https://assets.mixkit.co/active_storage/sfx/1062/1062-preview.mp3
[strumenti] suono sfx/counter/clock-mech-retract: scarico https://assets.mixkit.co/active_storage/sfx/1049/1049-preview.mp3
[strumenti] suono sfx/counter/clock-tick-single: scarico https://assets.mixkit.co/active_storage/sfx/1061/1061-preview.mp3
[strumenti] suono sfx/counter/countdown-bleeps: scarico https://assets.mixkit.co/active_storage/sfx/916/916-preview.mp3
[strumenti] suono sfx/crowd/applause-rhythmic-loop: scarico https://assets.mixkit.co/active_storage/sfx/522/522-preview.mp3
[strumenti] suono sfx/crowd/clap-single: scarico https://assets.mixkit.co/active_storage/sfx/481/481-preview.mp3
[strumenti] suono sfx/crowd/heartbeat-single: scarico https://assets.mixkit.co/active_storage/sfx/490/490-preview.mp3
[strumenti] suono sfx/data/break-glitch-digital: scarico https://assets.mixkit.co/active_storage/sfx/2951/2951-preview.mp3
[strumenti] suono sfx/data/data-compute: scarico https://assets.mixkit.co/active_storage/sfx/3122/3122-preview.mp3
[strumenti] suono sfx/data/data-load-os: scarico https://assets.mixkit.co/active_storage/sfx/2529/2529-preview.mp3
[strumenti] suono sfx/data/data-scan: scarico https://assets.mixkit.co/active_storage/sfx/2847/2847-preview.mp3
[strumenti] suono sfx/data/glitch-electric-small: scarico https://assets.mixkit.co/active_storage/sfx/2595/2595-preview.mp3
[strumenti] suono sfx/data/glitch-static: scarico https://assets.mixkit.co/active_storage/sfx/1457/1457-preview.mp3
[strumenti] suono sfx/data/glitch-static-electric: scarico https://assets.mixkit.co/active_storage/sfx/2597/2597-preview.mp3
[strumenti] suono sfx/data/glitch-virtual-quick: scarico https://assets.mixkit.co/active_storage/sfx/2946/2946-preview.mp3
[strumenti] suono sfx/data/power-up-electronic: scarico https://assets.mixkit.co/active_storage/sfx/2602/2602-preview.mp3
[strumenti] suono sfx/data/power-up-static: scarico https://assets.mixkit.co/active_storage/sfx/2600/2600-preview.mp3
[strumenti] suono sfx/data/static-electric-present: scarico https://assets.mixkit.co/active_storage/sfx/2592/2592-preview.mp3
[strumenti] suono sfx/data/sweep-digital: scarico https://assets.mixkit.co/active_storage/sfx/2631/2631-preview.mp3
[strumenti] suono sfx/data/whoosh-electric: scarico https://assets.mixkit.co/active_storage/sfx/2596/2596-preview.mp3
[strumenti] suono sfx/film/cassette-stretch: scarico https://assets.mixkit.co/active_storage/sfx/3097/3097-preview.mp3
[strumenti] suono sfx/film/cassette-working: scarico https://assets.mixkit.co/active_storage/sfx/2557/2557-preview.mp3
[strumenti] suono sfx/film/projector-spin-antique: scarico https://assets.mixkit.co/active_storage/sfx/1444/1444-preview.mp3
[strumenti] suono sfx/film/reel-rewind: scarico https://assets.mixkit.co/active_storage/sfx/1095/1095-preview.mp3
[strumenti] suono sfx/film/tape-rewind-cine: scarico https://assets.mixkit.co/active_storage/sfx/1088/1088-preview.mp3
[strumenti] suono sfx/film/tape-rewind-fast: scarico https://assets.mixkit.co/active_storage/sfx/1092/1092-preview.mp3
[strumenti] suono sfx/film/vinyl-needle-drop: scarico https://assets.mixkit.co/active_storage/sfx/701/701-preview.mp3
[strumenti] suono sfx/film/vinyl-scratch-small: scarico https://assets.mixkit.co/active_storage/sfx/710/710-preview.mp3
[strumenti] suono sfx/fluid/liquid-bubble: scarico https://assets.mixkit.co/active_storage/sfx/3000/3000-preview.mp3
[strumenti] suono sfx/fluid/sand-swish: scarico https://assets.mixkit.co/active_storage/sfx/1494/1494-preview.mp3
[strumenti] suono sfx/fluid/water-bubble: scarico https://assets.mixkit.co/active_storage/sfx/1317/1317-preview.mp3
[strumenti] suono sfx/fluid/water-drop-cave: scarico https://assets.mixkit.co/active_storage/sfx/3179/3179-preview.mp3
[strumenti] suono sfx/fluid/water-splash: scarico https://assets.mixkit.co/active_storage/sfx/1311/1311-preview.mp3
[strumenti] suono sfx/glass/glass-break-hammer: scarico https://assets.mixkit.co/active_storage/sfx/759/759-preview.mp3
[strumenti] suono sfx/glass/glass-debris-sweep: scarico https://assets.mixkit.co/active_storage/sfx/172/172-preview.mp3
[strumenti] suono sfx/glass/glass-hit-cine: scarico https://assets.mixkit.co/active_storage/sfx/677/677-preview.mp3
[strumenti] suono sfx/glass/glass-plate-slide: scarico https://assets.mixkit.co/active_storage/sfx/1527/1527-preview.mp3
[strumenti] suono sfx/impact/bass-hit-futuristic: scarico https://assets.mixkit.co/active_storage/sfx/2303/2303-preview.mp3
[strumenti] suono sfx/impact/bass-hit-short: scarico https://assets.mixkit.co/active_storage/sfx/2299/2299-preview.mp3
[strumenti] suono sfx/impact/gravel-fall-hit: scarico https://assets.mixkit.co/active_storage/sfx/756/756-preview.mp3
[strumenti] suono sfx/impact/hit-blow: scarico https://assets.mixkit.co/active_storage/sfx/2150/2150-preview.mp3
[strumenti] suono sfx/impact/hit-fast-exciting: scarico https://assets.mixkit.co/active_storage/sfx/2180/2180-preview.mp3
[strumenti] suono sfx/impact/hit-weak: scarico https://assets.mixkit.co/active_storage/sfx/2148/2148-preview.mp3
[strumenti] suono sfx/impact/impact-cine-big: scarico https://assets.mixkit.co/active_storage/sfx/788/788-preview.mp3
[strumenti] suono sfx/impact/impact-deep-whoosh: scarico https://assets.mixkit.co/active_storage/sfx/1143/1143-preview.mp3
[strumenti] suono sfx/impact/impact-epic-trailer: scarico https://assets.mixkit.co/active_storage/sfx/2908/2908-preview.mp3
[strumenti] suono sfx/impact/impact-movie-epic: scarico https://assets.mixkit.co/active_storage/sfx/2901/2901-preview.mp3
[strumenti] suono sfx/impact/impact-transition: scarico https://assets.mixkit.co/active_storage/sfx/2908/2908-preview.mp3
[strumenti] suono sfx/impact/impact-zoom-quick: scarico https://assets.mixkit.co/active_storage/sfx/772/772-preview.mp3
[strumenti] suono sfx/impact/metal-spring-hit: scarico https://assets.mixkit.co/active_storage/sfx/2302/2302-preview.mp3
[strumenti] suono sfx/impact/stomp-apocalyptic: scarico https://assets.mixkit.co/active_storage/sfx/3057/3057-preview.mp3
[strumenti] suono sfx/light/light-aura: scarico https://assets.mixkit.co/active_storage/sfx/2581/2581-preview.mp3
[strumenti] suono sfx/light/light-spell: scarico https://assets.mixkit.co/active_storage/sfx/2588/2588-preview.mp3
[strumenti] suono sfx/light/light-sweep-magic: scarico https://assets.mixkit.co/active_storage/sfx/2586/2586-preview.mp3
[strumenti] suono sfx/light/light-transition-magic: scarico https://assets.mixkit.co/active_storage/sfx/2583/2583-preview.mp3
[strumenti] suono sfx/light/shimmer-sparkle-sweep: scarico https://assets.mixkit.co/active_storage/sfx/2633/2633-preview.mp3
[strumenti] suono sfx/light/sparkle-poof-hit: scarico https://assets.mixkit.co/active_storage/sfx/3082/3082-preview.mp3
[strumenti] suono sfx/light/sparkle-touch: scarico https://assets.mixkit.co/active_storage/sfx/3083/3083-preview.mp3
[strumenti] suono sfx/light/sparkle-wand: scarico https://assets.mixkit.co/active_storage/sfx/3062/3062-preview.mp3
[strumenti] suono sfx/light/stardust-swish: scarico https://assets.mixkit.co/active_storage/sfx/1498/1498-preview.mp3
[strumenti] suono sfx/mech/door-open-futuristic: scarico https://assets.mixkit.co/active_storage/sfx/183/183-preview.mp3
[strumenti] suono sfx/mech/gear-lock-metallic: scarico https://assets.mixkit.co/active_storage/sfx/2858/2858-preview.mp3
[strumenti] suono sfx/mech/lock-digital: scarico https://assets.mixkit.co/active_storage/sfx/2859/2859-preview.mp3
[strumenti] suono sfx/mech/lock-quick: scarico https://assets.mixkit.co/active_storage/sfx/2854/2854-preview.mp3
[strumenti] suono sfx/mech/machine-activate-short: scarico https://assets.mixkit.co/active_storage/sfx/3180/3180-preview.mp3
[strumenti] suono sfx/mech/mech-robotic-futuristic: scarico https://assets.mixkit.co/active_storage/sfx/2530/2530-preview.mp3
[strumenti] suono sfx/mech/mech-tech-movement: scarico https://assets.mixkit.co/active_storage/sfx/3117/3117-preview.mp3
[strumenti] suono sfx/mech/metal-drop-scifi-small: scarico https://assets.mixkit.co/active_storage/sfx/888/888-preview.mp3
[strumenti] suono sfx/paper/paper-book-browse-fast: scarico https://assets.mixkit.co/active_storage/sfx/1102/1102-preview.mp3
[strumenti] suono sfx/paper/paper-crumple-quick: scarico https://assets.mixkit.co/active_storage/sfx/2996/2996-preview.mp3
[strumenti] suono sfx/paper/paper-move-quick: scarico https://assets.mixkit.co/active_storage/sfx/2380/2380-preview.mp3
[strumenti] suono sfx/paper/paper-page-turn: scarico https://assets.mixkit.co/active_storage/sfx/1104/1104-preview.mp3
[strumenti] suono sfx/paper/paper-page-turn-big: scarico https://assets.mixkit.co/active_storage/sfx/1105/1105-preview.mp3
[strumenti] suono sfx/paper/paper-scissors-cut: scarico https://assets.mixkit.co/active_storage/sfx/2378/2378-preview.mp3
[strumenti] suono sfx/paper/paper-slice-quick: scarico https://assets.mixkit.co/active_storage/sfx/2384/2384-preview.mp3
[strumenti] suono sfx/paper/paper-slide: scarico https://assets.mixkit.co/active_storage/sfx/1530/1530-preview.mp3
[strumenti] suono sfx/paper/paper-staple: scarico https://assets.mixkit.co/active_storage/sfx/2995/2995-preview.mp3
[strumenti] suono sfx/paper/paper-wind-blow: scarico https://assets.mixkit.co/active_storage/sfx/2652/2652-preview.mp3
[strumenti] suono sfx/scifi/hitech-bleep: scarico https://assets.mixkit.co/active_storage/sfx/2521/2521-preview.mp3
[strumenti] suono sfx/scifi/scifi-click: scarico https://assets.mixkit.co/active_storage/sfx/900/900-preview.mp3
[strumenti] suono sfx/scifi/scifi-computer-ambience: scarico https://assets.mixkit.co/active_storage/sfx/2507/2507-preview.mp3
[strumenti] suono sfx/scifi/space-intro-futuristic: scarico https://assets.mixkit.co/active_storage/sfx/2523/2523-preview.mp3
[strumenti] suono sfx/scifi/tech-hum-futuristic: scarico https://assets.mixkit.co/active_storage/sfx/2133/2133-preview.mp3
[strumenti] suono sfx/text/chalk-line: scarico https://assets.mixkit.co/active_storage/sfx/2372/2372-preview.mp3
[strumenti] suono sfx/text/marker-pen-line: scarico https://assets.mixkit.co/active_storage/sfx/2998/2998-preview.mp3
[strumenti] suono sfx/text/pen-click-twice: scarico https://assets.mixkit.co/active_storage/sfx/2371/2371-preview.mp3
[strumenti] suono sfx/text/pen-write-paper: scarico https://assets.mixkit.co/active_storage/sfx/2367/2367-preview.mp3
[strumenti] suono sfx/text/pencil-write-short: scarico https://assets.mixkit.co/active_storage/sfx/2376/2376-preview.mp3
[strumenti] suono sfx/text/typewriter-digital: scarico https://assets.mixkit.co/active_storage/sfx/1363/1363-preview.mp3
[strumenti] suono sfx/text/typewriter-hit-hard: scarico https://assets.mixkit.co/active_storage/sfx/1364/1364-preview.mp3
[strumenti] suono sfx/text/typewriter-hit-single: scarico https://assets.mixkit.co/active_storage/sfx/1382/1382-preview.mp3
[strumenti] suono sfx/text/typewriter-hit-soft: scarico https://assets.mixkit.co/active_storage/sfx/1366/1366-preview.mp3
[strumenti] suono sfx/text/typewriter-return-bell: scarico https://assets.mixkit.co/active_storage/sfx/1383/1383-preview.mp3
[strumenti] suono sfx/text/write-blackboard: scarico https://assets.mixkit.co/active_storage/sfx/2366/2366-preview.mp3
[strumenti] suono sfx/text/write-fast: scarico https://assets.mixkit.co/active_storage/sfx/3196/3196-preview.mp3
[strumenti] suono sfx/transition/air-whoosh-powerful: scarico https://assets.mixkit.co/active_storage/sfx/3220/3220-preview.mp3
[strumenti] suono sfx/transition/air-woosh-deep: scarico https://assets.mixkit.co/active_storage/sfx/2604/2604-preview.mp3
[strumenti] suono sfx/transition/air-woosh-quick: scarico https://assets.mixkit.co/active_storage/sfx/2605/2605-preview.mp3
[strumenti] suono sfx/transition/air-zoom-vacuum: scarico https://assets.mixkit.co/active_storage/sfx/2608/2608-preview.mp3
[strumenti] suono sfx/transition/sweep-fast: scarico https://assets.mixkit.co/active_storage/sfx/164/164-preview.mp3
[strumenti] suono sfx/transition/sweep-fast-small: scarico https://assets.mixkit.co/active_storage/sfx/166/166-preview.mp3
[strumenti] suono sfx/transition/sweep-metal-quick: scarico https://assets.mixkit.co/active_storage/sfx/2639/2639-preview.mp3
[strumenti] suono sfx/transition/sweep-scifi-fast: scarico https://assets.mixkit.co/active_storage/sfx/3114/3114-preview.mp3
[strumenti] suono sfx/transition/sweep-short: scarico https://assets.mixkit.co/active_storage/sfx/175/175-preview.mp3
[strumenti] suono sfx/transition/swoosh-quick: scarico https://assets.mixkit.co/active_storage/sfx/166/166-preview.mp3
[strumenti] suono sfx/transition/swoosh-slow: scarico https://assets.mixkit.co/active_storage/sfx/163/163-preview.mp3
[strumenti] suono sfx/transition/transition-snap: scarico https://assets.mixkit.co/active_storage/sfx/3115/3115-preview.mp3
[strumenti] suono sfx/transition/transition-soft: scarico https://assets.mixkit.co/active_storage/sfx/2608/2608-preview.mp3
[strumenti] suono sfx/transition/transition-tech: scarico https://assets.mixkit.co/active_storage/sfx/3176/3176-preview.mp3
[strumenti] suono sfx/transition/transition-tech-slide: scarico https://assets.mixkit.co/active_storage/sfx/3120/3120-preview.mp3
[strumenti] suono sfx/transition/warp-slide: scarico https://assets.mixkit.co/active_storage/sfx/3113/3113-preview.mp3
[strumenti] suono sfx/transition/whoosh-fast: scarico https://assets.mixkit.co/active_storage/sfx/1490/1490-preview.mp3
[strumenti] suono sfx/transition/whoosh-swirl: scarico https://assets.mixkit.co/active_storage/sfx/1493/1493-preview.mp3
[strumenti] suono sfx/transition/wind-pass-vibrate: scarico https://assets.mixkit.co/active_storage/sfx/2705/2705-preview.mp3
[strumenti] suono sfx/transition/wind-swoosh-short: scarico https://assets.mixkit.co/active_storage/sfx/1461/1461-preview.mp3
[strumenti] suono sfx/transition/wind-woosh-throw: scarico https://assets.mixkit.co/active_storage/sfx/1488/1488-preview.mp3
[strumenti] suono sfx/transition/wing-flutter: scarico https://assets.mixkit.co/active_storage/sfx/2697/2697-preview.mp3
[strumenti] suono sfx/ui/chime-crystal: scarico https://assets.mixkit.co/active_storage/sfx/3108/3108-preview.mp3
[strumenti] suono sfx/ui/hitech-touch-magnet: scarico https://assets.mixkit.co/active_storage/sfx/3171/3171-preview.mp3
[strumenti] suono sfx/ui/pop-electric: scarico https://assets.mixkit.co/active_storage/sfx/2365/2365-preview.mp3
[strumenti] suono sfx/ui/switch-click-quick: scarico https://assets.mixkit.co/active_storage/sfx/2582/2582-preview.mp3
[strumenti] suono sfx/ui/switch-light: scarico https://assets.mixkit.co/active_storage/sfx/2579/2579-preview.mp3
[strumenti] suono sfx/ui/switch-tap: scarico https://assets.mixkit.co/active_storage/sfx/2585/2585-preview.mp3
[strumenti] suono sfx/ui/ui-click-tone: scarico https://assets.mixkit.co/active_storage/sfx/2568/2568-preview.mp3
[strumenti] suono sfx/ui/ui-confirm-bleep: scarico https://assets.mixkit.co/active_storage/sfx/2520/2520-preview.mp3
[strumenti] suono sfx/ui/ui-confirm-tone: scarico https://assets.mixkit.co/active_storage/sfx/2867/2867-preview.mp3
[strumenti] suono sfx/ui/ui-message-pop: scarico https://assets.mixkit.co/active_storage/sfx/2354/2354-preview.mp3
[strumenti] suono sfx/ui/ui-notify-tech: scarico https://assets.mixkit.co/active_storage/sfx/3123/3123-preview.mp3
[strumenti] suono sfx/ui/ui-option-select: scarico https://assets.mixkit.co/active_storage/sfx/2573/2573-preview.mp3
[strumenti] suono sfx/ui/ui-popup-dry: scarico https://assets.mixkit.co/active_storage/sfx/2356/2356-preview.mp3
[strumenti] suono sfx/ui/ui-select-click: scarico https://assets.mixkit.co/active_storage/sfx/1109/1109-preview.mp3
[strumenti] suono sfx/ui/ui-select-modern: scarico https://assets.mixkit.co/active_storage/sfx/3124/3124-preview.mp3
[strumenti] suono sfx/ui/ui-success-soft: scarico https://assets.mixkit.co/active_storage/sfx/2865/2865-preview.mp3
[strumenti] suono sfx/ui/ui-tone-quick: scarico https://assets.mixkit.co/active_storage/sfx/2866/2866-preview.mp3
[strumenti] suono bgm/cat-walk: scarico https://assets.mixkit.co/music/371/371.mp3
[strumenti] suono bgm/g-eazy-nba-type: scarico https://assets.mixkit.co/music/403/403.mp3
[strumenti] suono bgm/house-vibez: scarico https://assets.mixkit.co/music/745/745.mp3
[strumenti] suono bgm/tonight-hiphop: scarico https://assets.mixkit.co/music/841/841.mp3
[strumenti] suono musica/chillax: scarico https://assets.mixkit.co/music/655/655.mp3
[strumenti] suono musica/classical-10: scarico https://assets.mixkit.co/music/717/717.mp3
[strumenti] suono musica/classical-4: scarico https://assets.mixkit.co/music/711/711.mp3
[strumenti] suono musica/daniel-and-me: scarico https://assets.mixkit.co/music/566/566.mp3
[strumenti] suono musica/dont-leave-me-tonight: scarico https://assets.mixkit.co/music/1058/1058.mp3
[strumenti] suono musica/dreaming-of-you: scarico https://assets.mixkit.co/music/952/952.mp3
[strumenti] suono musica/forest-mist-whispers: scarico https://assets.mixkit.co/music/148/148.mp3
[strumenti] suono musica/my-little-prince: scarico https://assets.mixkit.co/music/815/815.mp3
[strumenti] suono musica/relaxation-07: scarico https://assets.mixkit.co/music/760/760.mp3
[strumenti] suono musica/voxscape: scarico https://assets.mixkit.co/music/571/571.mp3
[strumenti] suoni: 158 scaricati, 0 già presenti
[strumenti] prova del PC: circa 90 secondi (processi Chrome e schede più veloci su questo computer)
[strumenti]   1 × 4: 23,0 fotogrammi/s
[strumenti]   2 × 4: 28,3 fotogrammi/s (+23% sul passo prima)
[strumenti]   3 × 6: 37,3 fotogrammi/s (+32% sul passo prima)
[strumenti]   4 × 8: 44,6 fotogrammi/s (+20% sul passo prima)
[strumenti]   6 × 12: 45,7 fotogrammi/s (+2% sul passo prima)
[strumenti]   4 × 4: 31,1 fotogrammi/s (1 scheda per processo)
[strumenti] scelta: 4 processi Chrome × 8 schede, 44,6 fotogrammi/s (la più veloce, 6 × 12, dava solo il 2% in più); prova in 51 s
[strumenti] pronto.
```

## 1. Fedeltà sul processore (test di os-engine)

`OS_ENGINE_PESANTI=1 node --test --test-concurrency=1 --test-name-pattern 'fedelt' test/render.test.mjs`:
pass 2, fail 0, skipped 1, durata 92 s. Esito come previsto.

```
SSIM paper (win32-x64): minimo 0.99428 (f00034.png), medio 0.99636; 55 fotogrammi in 3.7 s
SSIM icone (win32-x64): minimo 0.96688 (f00142.png), medio 0.99282; 170 fotogrammi in 26.9 s
SSIM icone (win32-x64) senza f121+ (testo in font di sistema Mac (Avenir Next, SF Pro Display) sostituiti da Arial su Windows): minimo 0.99952 (f00048.png)
✔ fedeltà paper e icone (46269.2221ms)
SSIM drone (win32-x64): minimo 0.99439 (f00007.png), medio 0.99568; 10 fotogrammi in 43.2 s
✔ fedeltà drone col mosso (44245.375ms)
﹣ fedeltà con la scheda grafica (1394.1796ms) # soglie della scheda non ancora misurate: piani/prompt-prova-windows-scheda-soglie.md
ℹ tests 3
ℹ pass 2
ℹ fail 0
ℹ skipped 1
```

## 1. Fedeltà con la NVIDIA (`misura-scheda.mjs`, grafica `auto`)

Tre righe, `tipo` `scheda`, `grafica` = NVIDIA. Durata 45 s.

```
{"scena":"paper","fotogrammi":55,"grafica":"ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU (0x000025A0) Direct3D11 vs_5_0 ps_5_0, D3D11)","tipo":"scheda","minimo":0.992897,"fotogrammaMinimo":"f00032.png","medio":0.9950724727272722}
{"scena":"icone","fotogrammi":121,"grafica":"ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU (0x000025A0) Direct3D11 vs_5_0 ps_5_0, D3D11)","tipo":"scheda","minimo":0.986899,"fotogrammaMinimo":"f00119.png","medio":0.9917683884297517}
{"scena":"drone","fotogrammi":10,"grafica":"ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU (0x000025A0) Direct3D11 vs_5_0 ps_5_0, D3D11)","tipo":"scheda","minimo":0.986185,"fotogrammaMinimo":"f00007.png","medio":0.9876717000000002}
```

## 2. Fedeltà con la sola Intel (preferenza grafica di Windows)

Preferenza impostata a `GpuPreference=1;` per
`…\os-engine\chrome\chrome-headless-shell\win64-149.0.7790.0\chrome-headless-shell-win64\chrome-headless-shell.exe`.
Prima non c'era nessun valore. **La preferenza ha funzionato:** `grafica` nomina la Intel in tutte e 3 le righe.
Nel registro il gradino risulta `dedicata` ma con nome Intel: è normale, perché la preferenza di Windows
sostituisce la scheda anche quando Chrome chiede quella ad alte prestazioni.

```
{"scena":"paper","fotogrammi":55,"grafica":"ANGLE (Intel, Intel(R) UHD Graphics (0x00009A60) Direct3D11 vs_5_0 ps_5_0, D3D11)","tipo":"scheda","minimo":0.992899,"fotogrammaMinimo":"f00032.png","medio":0.9950697999999998}
{"scena":"icone","fotogrammi":121,"grafica":"ANGLE (Intel, Intel(R) UHD Graphics (0x00009A60) Direct3D11 vs_5_0 ps_5_0, D3D11)","tipo":"scheda","minimo":0.986672,"fotogrammaMinimo":"f00119.png","medio":0.9915504793388429}
{"scena":"drone","fotogrammi":10,"grafica":"ANGLE (Intel, Intel(R) UHD Graphics (0x00009A60) Direct3D11 vs_5_0 ps_5_0, D3D11)","tipo":"scheda","minimo":0.98621,"fotogrammaMinimo":"f00007.png","medio":0.9875975}
```

Ripristino: il valore è stato rimosso, come prima della prova. Controllo dopo il ripristino: nessun valore
per `chrome-headless-shell.exe`.

## Soglie proposte

| Scena | NVIDIA | Intel | Minimo |
|---|---|---|---|
| paper | 0,992897 | 0,992899 | |
| icone (f0-f120) | 0,986899 | **0,986672** | |
| drone | 0,986185 | 0,986210 | |

- `shotcraft` = min(paper, icone) su NVIDIA e Intel − 0,005 = 0,986672 − 0,005 = **0,981672**
- `mosso` = min(drone) su NVIDIA e Intel − 0,005 = 0,986185 − 0,005 = **0,981185**

Per confronto, sul processore (stesso PC) icone senza f121+ dà 0,99952 e drone 0,99439. Con la scheda si
perde circa 0,013 sulle icone e 0,008 sul drone. I minimi cadono sempre sugli stessi fotogrammi (paper
f00032, icone f00119, drone f00007): coincidono con quelli della prova del 02/12.

## 3. Render completo di Elite

Il render è partito dalla cartella videocorsi con lo script della skill
(`node .claude/skills/videocorso-alpha/scripts/render.mjs elite-aziende`), con os-engine installato dal clone
(`npm install C:\Progetti\os-engine`, collegato come junction, versione 0.3.0). Nessuna patch
`OS_ENGINE_PROVA_FLAG`. Il corso Elite era già quello attivo.

Lo script di videocorsi stampa solo `Video pronto: … (N fotogrammi in S s)`: le righe `grafica:` e `parallelo:`
del riepilogo le stampa solo la riga di comando di os-engine. Qui sotto sono ricostruite dal registro dei
render, con lo stesso formato di `render/render.mjs`.

| Render | Secondi (registro) | Secondi (da fuori) | Fasi (s) |
|---|---|---|---|
| automatico | **280,1** | 280,5 | compilazione 0,5 · avvio Chrome 1,4 · apertura schede 0,5 · fotogrammi 265,4 · chiusura FFmpeg e audio 11,3 |
| `OS_ENGINE_GRAFICA=processore` | **372,3** | 372,6 | compilazione 0,3 · avvio Chrome 1,0 · apertura schede 0,4 · fotogrammi 360,1 · chiusura FFmpeg e audio 9,7 |

Automatico:
```
Video pronto: corsi\elite-aziende\out\elite-aziende.mp4 (11511 fotogrammi in 279 s)
  parallelo: 4 processi Chrome × 8 schede (prova del PC)
  grafica: ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU (0x000025A0) Direct3D11 vs_5_0 ps_5_0, D3D11) (scheda, gradino dedicata)
```

Processore forzato:
```
Video pronto: corsi\elite-aziende\out\elite-aziende.mp4 (11511 fotogrammi in 371 s)
  parallelo: 4 processi Chrome × 8 schede (prova del PC)
  grafica: ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver) (processore, gradino processore)
```

- Con la NVIDIA il render dura il 24,8% in meno (280,1 s contro 372,3 s). In entrambi `cambiata: false`: la
  grafica non è cambiata durante il render.
- Con il processore forzato la riga di comando di os-engine aggiungerebbe l'avviso «la prova del PC è stata
  fatta con un'altra grafica»: la prova (4 × 8) è stata misurata con la NVIDIA. Lo script di videocorsi
  non lo mostra.

**videocorsi ripristinato.** La cartella videocorsi non è un repository git, quindi
`git checkout -- package.json package-lock.json` non si può usare. Prima dell'`npm install` sono state salvate
copie di `package.json`, `package-lock.json` e del video `corsi\elite-aziende\out\elite-aziende.mp4`
(che lo script del render sovrascrive); alla fine le copie sono state rimesse al loro posto ed è stato
eseguito `npm ci`. Verifica: `os-engine` torna a `github:r-liciotti/os-engine#v0.1.2` (versione 0.1.2,
non più una junction) e il video ha la dimensione originale (49.954.246 byte). Nel registro del corso
(`corsi\elite-aziende\registro.jsonl`) restano le righe dei due render di prova, scritte dallo script.

## Ultime 3 righe di `registro-render.jsonl`

```
{"data":"2026-12-03T09:34:57.651Z","tipo":"fotogrammi","esito":"riuscito","motore":"0.3.0","cpu":"11th Gen Intel(R) Core(TM) i9-11900H @ 2.50GHz","coreLogici":16,"ramGB":16,"sistema":"win32","sistemaVersione":"10.0.26300","arch":"x64","chrome":"149.0.7790.0","schedeViste":[{"produttore":"32902","modello":"Intel(R) UHD Graphics","driver":"32.0.101.7088"},{"produttore":"4318","modello":"NVIDIA GeForce RTX 3050 Ti Laptop GPU","driver":"32.0.16.1074"},{"produttore":"32902","modello":"Intel(R) UHD Graphics","driver":"32.0.101.7088"},{"produttore":"5140","modello":"Microsoft Basic Render Driver","driver":"10.0.26100.9818"}],"tentativi":[{"gradino":"dedicata","esito":"usato","nome":"ANGLE (Intel, Intel(R) UHD Graphics (0x00009A60) Direct3D11 vs_5_0 ps_5_0, D3D11)"}],"grafica":{"gradino":"dedicata","nome":"ANGLE (Intel, Intel(R) UHD Graphics (0x00009A60) Direct3D11 vs_5_0 ps_5_0, D3D11)","tipo":"scheda","nomi":["ANGLE (Intel, Intel(R) UHD Graphics (0x00009A60) Direct3D11 vs_5_0 ps_5_0, D3D11)","ANGLE (Intel, Intel(R) UHD Graphics (0x00009A60) Direct3D11 vs_5_0 ps_5_0, D3D11)","ANGLE (Intel, Intel(R) UHD Graphics (0x00009A60) Direct3D11 vs_5_0 ps_5_0, D3D11)","ANGLE (Intel, Intel(R) UHD Graphics (0x00009A60) Direct3D11 vs_5_0 ps_5_0, D3D11)"],"cambiata":false,"nomeFinale":null},"parallelo":{"processi":4,"schede":8,"origine":"prova","graficaProva":{"gradino":"dedicata","nome":"ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU (0x000025A0) Direct3D11 vs_5_0 ps_5_0, D3D11)","tipo":"scheda"}},"fotogrammi":10,"secondi":17.673,"fasi":{"compilazione":0.066,"avvio Chrome":0.904,"apertura schede":0.692}}
{"data":"2026-12-03T09:40:17.120Z","tipo":"video","esito":"riuscito","motore":"0.3.0","cpu":"11th Gen Intel(R) Core(TM) i9-11900H @ 2.50GHz","coreLogici":16,"ramGB":16,"sistema":"win32","sistemaVersione":"10.0.26300","arch":"x64","chrome":"149.0.7790.0","schedeViste":[{"produttore":"4318","modello":"NVIDIA GeForce RTX 3050 Ti Laptop GPU","driver":"32.0.16.1074"},{"produttore":"32902","modello":"Intel(R) UHD Graphics","driver":"32.0.101.7088"},{"produttore":"32902","modello":"Intel(R) UHD Graphics","driver":"32.0.101.7088"},{"produttore":"5140","modello":"Microsoft Basic Render Driver","driver":"10.0.26100.9818"}],"tentativi":[{"gradino":"dedicata","esito":"usato","nome":"ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU (0x000025A0) Direct3D11 vs_5_0 ps_5_0, D3D11)"}],"grafica":{"gradino":"dedicata","nome":"ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU (0x000025A0) Direct3D11 vs_5_0 ps_5_0, D3D11)","tipo":"scheda","nomi":["ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU (0x000025A0) Direct3D11 vs_5_0 ps_5_0, D3D11)","ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU (0x000025A0) Direct3D11 vs_5_0 ps_5_0, D3D11)","ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU (0x000025A0) Direct3D11 vs_5_0 ps_5_0, D3D11)","ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU (0x000025A0) Direct3D11 vs_5_0 ps_5_0, D3D11)"],"cambiata":false,"nomeFinale":null},"parallelo":{"processi":4,"schede":8,"origine":"prova","graficaProva":{"gradino":"dedicata","nome":"ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU (0x000025A0) Direct3D11 vs_5_0 ps_5_0, D3D11)","tipo":"scheda"}},"fotogrammi":11511,"secondi":280.124,"fasi":{"compilazione":0.453,"avvio Chrome":1.357,"apertura schede":0.452,"fotogrammi":265.445,"chiusura FFmpeg e audio":11.307}}
{"data":"2026-12-03T09:46:44.094Z","tipo":"video","esito":"riuscito","motore":"0.3.0","cpu":"11th Gen Intel(R) Core(TM) i9-11900H @ 2.50GHz","coreLogici":16,"ramGB":16,"sistema":"win32","sistemaVersione":"10.0.26300","arch":"x64","chrome":"149.0.7790.0","schedeViste":[{"produttore":"4318","modello":"NVIDIA GeForce RTX 3050 Ti Laptop GPU","driver":"32.0.16.1074"},{"produttore":"32902","modello":"Intel(R) UHD Graphics","driver":"32.0.101.7088"},{"produttore":"32902","modello":"Intel(R) UHD Graphics","driver":"32.0.101.7088"},{"produttore":"5140","modello":"Microsoft Basic Render Driver","driver":"10.0.26100.9818"}],"tentativi":[{"gradino":"processore","esito":"usato","nome":"ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)"}],"grafica":{"gradino":"processore","nome":"ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)","tipo":"processore","nomi":["ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)","ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)","ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)","ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)"],"cambiata":false,"nomeFinale":null},"parallelo":{"processi":4,"schede":8,"origine":"prova","graficaProva":{"gradino":"dedicata","nome":"ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU (0x000025A0) Direct3D11 vs_5_0 ps_5_0, D3D11)","tipo":"scheda"}},"fotogrammi":11511,"secondi":372.292,"fasi":{"compilazione":0.271,"avvio Chrome":0.952,"apertura schede":0.353,"fotogrammi":360.145,"chiusura FFmpeg e audio":9.698}}
```

Controllo a vista e con una ricerca (`\`, `/`, `:\`, `elite`, `aziende`, `Users`, `corsi`, `Progetti`,
`Video corsi`): **nessun percorso di cartella e nessun nome di corso.** Le righe contengono solo dati della
macchina (CPU, RAM, sistema, schede viste), la grafica, il parallelo, i fotogrammi e i tempi. La prima delle
tre è l'ultimo render di fotogrammi della misura con la Intel.

## Errori

Nessun errore: tutti i comandi sono riusciti. Scostamenti dal prompt:
- Chrome personale aperto durante la prova.
- Righe `grafica:`/`parallelo:` ricostruite dal registro, perché lo script di videocorsi non le stampa.
- Ripristino di videocorsi fatto con le copie di sicurezza e `npm ci`, perché la cartella non è un
  repository git.
