# demos/ — sorgenti delle implementazioni di riferimento delle schede di inquadratura

Molte schede di inquadratura rimandano a questa cartella nella sezione «Implementazione di riferimento»; bisogna prima leggere la scheda e poi individuare, dal percorso esplicito che indica, il file demo esatto, senza presumere la struttura delle cartelle dal solo nome della scheda. I componenti qui sono implementazioni Remotion rifinite — **quando si usa una scheda si legge prima il sorgente esatto** (principio 5 di SKILL.md).

`_legacy/` è conservata solo per le vecchie inquadrature ritirate dei progetti del banco di lavoro: non fa parte della libreria di inquadrature attuale, e non serve a scegliere schede per nuovi video; non partecipa alla libreria di materiali, alla galleria né alla scansione smoke dei video di esempio; le note di compatibilità sono in [`_legacy/README.md`](_legacy/README.md).

Come si usa: si copiano i .tsx che servono nel proprio progetto Remotion (30fps / 1920×1080) e li si registra come Composition, e funzionano. Ogni componente fa `export const <Stem>: React.FC` ed esporta anche
`<NOME_IN_MAIUSCOLO_CON_UNDERSCORE>_DURATION` (numero di fotogrammi a 30fps), da usare direttamente nella registrazione:

```tsx
import { BlurSlide, BLUR_SLIDE_DURATION } from './blur-slide/BlurSlide';
<Composition id="BlurSlide" component={BlurSlide}
  durationInFrames={BLUR_SLIDE_DURATION} fps={30} width={1920} height={1080} />
```

Le animazioni sono tutte funzioni pure dei fotogrammi (niente casualità vera / niente Date), con render deterministico fotogramma per fotogramma. Nell'ottobre 2026 sull'intera libreria sono stati fatti due giri di rifacimento con confronto: per ogni inquadratura l'autore ha scelto la versione definitiva tra originale / prima versione (rifinitura della resa) / seconda versione (riprogettazione a livello di video finito), e sono state eliminate 66 inquadrature
(registro delle decisioni `shot-polish/decisions.json`). In seguito è stata fatta la sostituzione del brand: i logo / nomi di brand che compaiono nell'immagine sono uniformemente video-shotcraft, e dove adatto il testo è stato sostituito con il suo slogan — per usarli con il proprio prodotto basta sostituire i pezzi di `Brand.tsx` con il proprio marchio e i propri testi.

Dipendenze condivise (quando si copia una demo si portano dietro quelle usate e si correggono i percorsi di import):

- `_fixtures/Brand.tsx` — i pezzi del brand video-shotcraft: il marchio «Jingke» `<ShotcraftMark>` (si può tracciare a segmenti), il wordmark
  `<ShotcraftWordmark>`, il colore del brand `BRAND`, la libreria di testi promozionali `PITCH` (specifiche in `assets/brand/BRAND.md`). Dipende solo da react.
- `_fixtures/Look.tsx` — il sistema visivo del secondo giro: 8 palette `LOOKS` (scena scura midnight / aurora / ember / graphite / lime,
  scena chiara paper / porcelain / sand), la scala dei corpi di carattere `TYPE` e `type()`, il palcoscenico `<Stage>` con luce principale / luce di rimbalzo / fascia di luce all'orizzonte / vignettatura / grana, il pavimento a griglia prospettica `<GridFloor>`, il pulviscolo deterministico `<Dust>`, lo sweep luminoso singolo `<Sheen>`,
  la rivelazione per lettera / parola / riga `<TextReveal>`, `stagger` / `springAt` / `glow`. Le demo della seconda versione lo importano tutte; dipende da `./Polish`.
- `_fixtures/Polish.tsx` — strumenti per la resa: easing di Bézier `EASE` / `ramp` / `mix` / `velocity`, sfocatura direzionale in base alla velocità
  `SpeedBlur`, helper di materiale `softShadow` / `hairline` / `surface`, `Grain` / `Vignette` / `Backdrop`. Dipende solo da remotion + react.
- `_fixtures/Fixtures.tsx` — pezzi di scena UI finta (FakeDashboard / Card / TitleBlock / tavolozza G), con la barra laterale / la barra superiore
  che mostrano il marchio e il nome di video-shotcraft (dipende da `./Brand`). Una ventina di demo nelle versioni prima / originale definitive lo usano.
- `_fixtures/Motion.tsx` — `DesignStage` in coordinate di design 480×270 + tabella di easing E / seg / lerp / rand / useT.
  Lo usano le demo della famiglia Motion nelle versioni originale / prima definitive (fracture, bezier-source-converge-merge, radial-wave e una dozzina di altre).
- `_fixtures/PageCam2D.tsx` — camera di pagina 2.5D (stessa matematica delle coordinate del PageCam del template, autosufficiente).
  Lo usano spotlight-hero-card / type-and-filter / row-embed / list-stack-press / outro-group-photo-launch.
- `_textures/` — screenshot di pagine reali e `live-layout.json`. Le demo che usano `staticFile('textures/live/xxx.png')`
  (le due varianti di crash-zoom-punch / depth-layer-moves / la variante frenata brusca + whip pan di shot-transitions / l'annotazione su fermo-immagine di speed-ramp-freeze /
  spotlight-hero-card / type-and-filter / deck-deal-flyin / row-embed / list-stack-press /
  document-typewriter-reveal / page-waterfall-wall / outro-group-photo-launch) richiedono di copiare i file con lo stesso nome da `_textures/`
  in `public/textures/live/` del proprio progetto. Gli screenshot rappresentano «pagine esistenti del prodotto» (criterio estetico Q1); il nome del sito nell'intestazione di pagina è stato cambiato in marchio + wordmark di
  video-shotcraft (il titolo della pagina del report settimanale è Shotcraft Weekly), il resto del contenuto delle pagine non è stato toccato.

Alcune demo usano `@remotion/motion-blur` (CameraMotionBlur), che richiede
`npm i @remotion/motion-blur`. Elenco (4 file / 4 schede):

- `camera/space-camera-moves/DroneDiveLanding.tsx`
- `opening/crane-rise-reveal/CraneRiseReveal.tsx`
- `opening/fracture/Fracture.tsx`
- `opening/magician-card-flourish/MagicianCardFlourish.tsx`

Tutti gli altri movimenti rapidi usano una sfocatura direzionale calcolata da sé in base alla velocità misurata (`SpeedBlur` o un'implementazione locale) — il multicampionamento di CameraMotionBlur è costoso e, sui fotogrammi quasi fermi, tinge l'intera immagine di grigio / di giallo.

Font: si usa solo lo stack di font di sistema (SF / Helvetica Neue / Iowan Old Style / Avenir Next Condensed / Futura ecc., i font inclusi in macOS),
senza dipendere da `@remotion/google-fonts`. Alcune demo hanno larghezze di carattere / coordinate dei centri dei caratteri fissate in base a misure con SF Pro sulla macchina locale (come letter-drop-physics,
letterform-zoom, beat-step-list-theme-cycle, pill-chip-slot-cycle-handled): se si cambiano font o corpo vanno rimisurate seguendo i commenti;
l'animazione a peso variabile (font-weight-pump) dipende dal font variabile di sistema, e in sua assenza degrada a pesi a scalini.

## Materiale video reale (ClipCard, assets/lib/ClipCard.tsx)

Le 152 schede di inquadratura della libreria presupponevano originariamente che il soggetto fosse un prodotto di DOM/SVG o uno screenshot di pagina, e nessuna poteva
portare direttamente materiale mp4 reale. `assets/lib/ClipCard` colma questa forma: avvolge un video in una «scheda» con angoli arrotondati,
in modo che gli scheletri di movimento di camera tarati per gli elementi di scheda rettangolari (spotlight-hero-card /
magician-card-flourish / neon-frame-orbit-drop / quad-split-parallel-scenes)
pilotino così com'è il footage reale. Basta copiare `assets/lib/ClipCard.tsx` nel progetto per usarlo.

```tsx
import { ClipCard } from './assets/lib/ClipCard';

// Il materiale va in public/clips/demo.mp4; se il materiale è più breve dell'inquadratura si passa loopDurationInFrames per attivare
// il loop con dissolvenza incrociata (OffthreadVideo non ha la prop loop, a fine riproduzione si congela)
<ClipCard src="clips/demo.mp4" size={560} caption="AI generated"
  loopDurationInFrames={60} durationInFrames={120} />
```

| Parametro | Default | Descrizione |
|------|------|------|
| `src` | obbligatorio | Percorso del video sotto public/ (risolto da staticFile) |
| `caption` / `captionSize` | nessuna / 17 | Riga secondaria mono sotto la scheda; per schede piccole / camera lontana alzare captionSize a ≥32px (Q11) |
| `size` / `radius` | 560 / 20 | Lato della scheda (per materiale quadrato) / raggio degli angoli |
| `muted` | true | Con `false` l'audio delle dissolvenze incrociate del loop è complementare, senza sovrapporre due tracce a volume pieno |
| `startFrom` | 0 | Da quale fotogramma del video iniziare a riprodurre (taglio) |
| `loopDurationInFrames` | nessuna | Lunghezza riproducibile del video (in fotogrammi della composizione) → attiva il loop |
| `loopCrossfadeInFrames` | 8 | Fotogrammi di sovrapposizione / dissolvenza dei livelli del loop |
| `durationInFrames` | Durata della Composition | Durata dell'inquadratura che lo contiene — **va sempre passata**, altrimenti incorporando un'inquadratura breve in un progetto lungo si generano livelli invisibili |

Insidie note:
- Se `durationInFrames` non viene passato, il numero di livelli si calcola sulla durata totale della Composition (problema dell'inquadratura breve nel progetto lungo).
- Se `startFrom` ≥ lunghezza riproducibile, oppure step < crossfade, si ripiega automaticamente sulla riproduzione a livello singolo (senza loop).
- Per i materiali in loop si consigliano 30fps e quadrato (gli scheletri di movimento di camera sono tarati su schede quadrate).

Demo di riferimento: `demos/ui-entrance/clipcard-looping/ClipCardLooping.tsx`
(tre scene di regressione: muted=false con loop, startFrom>0 + loop, Sequence breve in una Composition lunga).

## Test e verifica

1. **Compilazione dei tipi** (job verify di `pr-checks.yml`): `find demos -name '*.tsx'`
   passa tutto per `tsc --noEmit --strict`. Una nuova demo deve superare la compilazione rigorosa.
2. **Smoke test di render** (`assets/scripts/smoke-render-demos.py`): scansiona tutte le demo che esportano una durata
   (`_DURATION` / `_DUR`), genera automaticamente `template/src/smoke-root.tsx`
   che le registra tutte, esegue una a una `remotion still` per renderizzare il primo fotogramma, e verifica che l'output non sia vuoto e che il processo non vada in crash —
   tappando il caso delle demo «che compilano ma non girano» (per esempio id di composition non valido, import mancante a runtime,
   texture mancante). Per eseguire in locale tutto:

   ```bash
   # Servono le dipendenze di template + motion-blur (in CI si installa temporaneamente)
   cd template && npm ci && npm i --no-save "@remotion/motion-blur@$(node -p "require('./package.json').dependencies.remotion")"
   cd .. && python3 assets/scripts/smoke-render-demos.py        # tutto
   python3 assets/scripts/smoke-render-demos.py --subset BlurSlide,GlitchCycle  # sottoinsieme
   python3 assets/scripts/smoke-render-demos.py --list          # elenca le demo renderizzabili
   ```

   Quando `--subset` punta a una demo inesistente / non trovata lo script esce con codice 1 (errore esplicito).
   Le demo che richiedono materiale mp4 reale (come ClipCardLooping, che usa `public/clips/`) vengono saltate
   e segnalate nell'output, senza bloccare l'esecuzione completa.
