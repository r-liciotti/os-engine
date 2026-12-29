// Compila la pagina di render di un file d'ingresso delle scene (quello che chiama registerRoot) in `cartella`:
// - bundle.js (esbuild): l'ingresso, poi render/pagina.tsx; `remotion` e `@remotion/motion-blur` puntano a tempo/index.tsx;
// - bundle.css e i font (.woff2/.woff) importati dalle scene, accanto alla pagina (niente rete durante il render);
// - public/: collegamento alla cartella delle risorse delle scene (junction su Windows: non servono permessi da amministratore);
// - fotogrammi dei video di public/ estratti una volta da FFmpeg accanto a ogni file (<file>.frames/00001.jpg, ...)
//   e il loro numero in window.__VIDEO_FRAMES, con chiavi sempre a barre normali e in NFC ('public/sotto/clip.mp4');
// - index.html, da aprire in Chrome con pathToFileURL(html).
import { build } from 'esbuild';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { ffmpeg, percorsoFfprobe } from './ffmpeg.mjs';
import { controllaPriorita, eseguiConPriorita, processoVivo, rinominaSync } from './strumenti.mjs';

const RADICE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TEMPO = path.join(RADICE, 'tempo', 'index.tsx');
const PAGINE = {
  render: path.join(RADICE, 'render', 'pagina.tsx'),
  lettore: path.join(RADICE, 'render', 'lettore.tsx'), // anteprima: la pagina di render dentro il lettore
};

const ESTENSIONI_VIDEO = new Set(['.mp4', '.m4v', '.mov', '.webm', '.mkv']);

// Modi di estrarre i fotogrammi di un video: ognuno scrive <file><suffisso>/00001.<estensione>, ...
// a 30 fotogrammi al secondo (come il prototipo: OffthreadVideo conta i fotogrammi del video a 30 fps).
// Il primo dà il numero di fotogrammi in window.__VIDEO_FRAMES.
// La seconda variante estrae PNG con alfa in <file>.frames-alfa/ solo per i video che hanno il canale alfa.
const VARIANTI = [
  {
    suffisso: '.frames',
    estensione: 'jpg',
    serve: () => true,
    argomenti: (video, priorita) => ['-i', video, '-vf', 'fps=30', '-q:v', '2'],
  },
  {
    suffisso: '.frames-alfa',
    estensione: 'png',
    serve: (video, priorita) => sondaVideo(video, priorita).alfa,
    // VP9 in WebM: il decodificatore nativo di FFmpeg scarta l'alfa, serve libvpx-vp9 prima di -i.
    argomenti: (video, priorita) => [
      ...(sondaVideo(video, priorita).codec === 'vp9' ? ['-c:v', 'libvpx-vp9'] : []),
      '-i', video, '-vf', 'fps=30', '-pix_fmt', 'rgba',
    ],
  },
];

// Il video ha un canale alfa? pix_fmt yuva*/rgba-simili, oppure (VP9 in WebM, che dichiara yuv420p) il tag alpha_mode=1.
function sondaVideo(video, priorita) {
  let flusso;
  try {
    const out = eseguiConPriorita(
      priorita,
      execFileSync,
      percorsoFfprobe(),
      ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=codec_name,pix_fmt:stream_tags', '-of', 'json', video],
      { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true },
    );
    flusso = JSON.parse(out.toString()).streams?.[0];
  } catch (e) {
    throw new Error(`Lettura del video non riuscita (ffprobe): ${video}\n${e.stderr?.toString().trim() || e.message}`, { cause: e });
  }
  if (!flusso) return { alfa: false, codec: '' };
  const tag = Object.entries(flusso.tags ?? {}).find(([k]) => k.toLowerCase() === 'alpha_mode')?.[1];
  const alfa = /^yuva|^rgba|^bgra|^argb|^abgr|^gbrap|^ya/i.test(flusso.pix_fmt ?? '') || String(tag).trim() === '1';
  return { alfa, codec: String(flusso.codec_name ?? '').toLowerCase() };
}

// `pagina`: 'render' (default, la pagina del render) oppure 'lettore' (anteprima con comandi di riproduzione).
// `priorita`: dei processi ffprobe e FFmpeg che estraggono i fotogrammi dei video ('bassa' nel render, vedi strumenti.mjs).
export async function compila({ ingresso, publicDir, cartella, pagina = 'render', priorita = 'normale' }) {
  controllaPriorita(priorita);
  if (!PAGINE[pagina]) throw new Error(`Pagina sconosciuta: ${pagina} (valide: ${Object.keys(PAGINE).join(', ')})`);
  ingresso = path.resolve(ingresso);
  publicDir = path.resolve(publicDir);
  cartella = path.resolve(cartella);
  if (!fs.existsSync(ingresso)) throw new Error(`File d'ingresso non trovato: ${ingresso}`);
  if (!fs.statSync(publicDir, { throwIfNoEntry: false })?.isDirectory()) throw new Error(`Cartella public non trovata: ${publicDir}`);
  fs.mkdirSync(cartella, { recursive: true });

  // Il collegamento prima del bundle: se la cartella di uscita non va bene ci si ferma subito.
  collegaPublic(publicDir, path.join(cartella, 'public'));
  const videoFrames = estraiFotogrammiVideo(publicDir, priorita);
  const css = await impacchetta(ingresso, cartella, PAGINE[pagina]);

  const mappa = JSON.stringify(videoFrames).replace(/</g, '\\u003c');
  const html = path.join(cartella, 'index.html');
  fs.writeFileSync(
    html,
    '<!doctype html>\n<html><head><meta charset="utf-8">' +
      // dimensioni assegnate da pagina.tsx in base alla composizione; il CSS delle scene viene dopo e può cambiare lo sfondo.
      // box-sizing: border-box su tutti gli elementi, come la pagina di render di Remotion (un riquadro di 56 px con
      // bordo di 2 px resta largo 56 px); vale anche per il lettore e le scene possono cambiarlo nel loro CSS.
      '<style>*{box-sizing:border-box}html,body{margin:0;padding:0;overflow:hidden;background:#fff}#radice{position:relative;overflow:hidden}</style>' +
      (css ? '<link rel="stylesheet" href="bundle.css">' : '') +
      `<script>window.__VIDEO_FRAMES=${mappa}</script>` +
      '</head><body><div id="radice"></div><script src="bundle.js"></script></body></html>\n',
  );
  return { html };
}

// Cartella di un pacchetto (es. react) vista dal file d'ingresso, altrimenti da os-engine.
// Tutti gli import di react e react-dom (scene, tempo, pagina) devono arrivare alla stessa copia,
// anche quando os-engine è collegato da un'altra cartella con le sue node_modules.
function cartellaPacchetto(nome, ingresso) {
  for (const da of [ingresso, fileURLToPath(import.meta.url)]) {
    try {
      return path.dirname(createRequire(da).resolve(`${nome}/package.json`));
    } catch {}
  }
  return null;
}

// Chrome ignora un valore CSS non valido (una sfocatura negativa, un NaN) e tiene quello che c'era: con React un fotogramma
// mostrerebbe lo stile di quello disegnato prima nella stessa scheda, cioè di un fotogramma qualsiasi (un lampo nel video).
// Qui gli stili cambiati si svuotano prima di scriverli e, se uno è rifiutato, si riscrivono tutti nell'ordine: l'elemento
// torna come in una pagina appena aperta. Con valori tutti validi il risultato è quello di React.
const FILE_REACT_DOM = /react-dom[\\/]cjs[\\/]react-dom-client\.production\.js$/;
const STILI_REACT = 'function setValueForStyles(node, styles, prevStyles) {';
const STILI_PULITI = `function setValueForStyles(node, styles, prevStyles) {
  var cambiati = [];
  if (null != prevStyles && null != styles && "object" === typeof styles)
    for (var nome in styles) {
      var valore = styles[nome];
      if (!styles.hasOwnProperty(nome) || prevStyles[nome] === valore || 0 === nome.indexOf("--")) continue;
      if (null == valore || "boolean" === typeof valore || "" === valore) continue;
      nome = "float" === nome ? "cssFloat" : nome;
      node.style[nome] = "";
      cambiati.push(nome);
    }
  setValueForStylesDiReact(node, styles, prevStyles);
  if (cambiati.some(function (n) { return "" === node.style[n]; })) setValueForStylesDiReact(node, styles, null);
}
function setValueForStylesDiReact(node, styles, prevStyles) {`;
const stiliDiReact = {
  name: 'stili-di-react',
  setup(b) {
    b.onLoad({ filter: FILE_REACT_DOM }, ({ path: file }) => {
      const codice = fs.readFileSync(file, 'utf8');
      if (codice.split(STILI_REACT).length !== 2) throw new Error(`questa versione di React scrive gli stili in un altro modo (${file}): va aggiornata STILI_REACT in render/compila.mjs`);
      return { contents: codice.replace(STILI_REACT, () => STILI_PULITI), loader: 'js' };
    });
  },
};

async function impacchetta(ingresso, cartella, pagina) {
  const alias = { remotion: TEMPO, '@remotion/motion-blur': TEMPO, 'os-engine': TEMPO };
  for (const nome of ['react', 'react-dom']) {
    const dir = cartellaPacchetto(nome, ingresso);
    if (dir) alias[nome] = dir;
  }
  const css = path.join(cartella, 'bundle.css');
  fs.rmSync(css, { force: true }); // un CSS di una compilazione precedente non deve restare collegato
  await build({
    // prima l'ingresso (registerRoot), poi la pagina che legge le composizioni
    stdin: {
      contents: `import ${JSON.stringify(ingresso)};\nimport ${JSON.stringify(pagina)};\n`,
      resolveDir: path.dirname(ingresso),
      sourcefile: 'ingresso-os-engine.js',
      loader: 'js',
    },
    bundle: true,
    outfile: path.join(cartella, 'bundle.js'),
    format: 'iife',
    platform: 'browser',
    jsx: 'automatic',
    alias,
    nodePaths: [path.join(RADICE, 'node_modules')],
    loader: { '.woff2': 'file', '.woff': 'file' },
    assetNames: 'risorse/[name]-[hash]',
    plugins: [stiliDiReact],
    define: { 'process.env.NODE_ENV': '"production"' },
    logLevel: 'silent',
  });
  return fs.existsSync(css);
}

// <cartella>/public → publicDir. Un collegamento vecchio si sostituisce; qualsiasi altra cosa no (errore).
function collegaPublic(publicDir, collegamento) {
  const esistente = fs.lstatSync(collegamento, { throwIfNoEntry: false });
  if (esistente) {
    if (!esistente.isSymbolicLink()) {
      throw new Error(`${collegamento} esiste già e non è un collegamento: compila non lo sostituisce (usa un'altra cartella di uscita)`);
    }
    fs.unlinkSync(collegamento);
  }
  try {
    fs.symlinkSync(publicDir, collegamento, 'junction');
  } catch (e) {
    throw new Error(`Collegamento a public non riuscito (${e.code ?? e.message}): ${collegamento} → ${publicDir}`, { cause: e });
  }
}

function cercaVideo(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    // cartelle dei fotogrammi del motore (cache, estrazioni in corso, blocchi): non contengono video delle scene
    if (e.isDirectory()) return /\.frames(-alfa)?(\.parziale-\d+-\d+|\.blocco)?$/.test(e.name) ? [] : cercaVideo(p);
    return e.isFile() && ESTENSIONI_VIDEO.has(path.extname(e.name).toLowerCase()) ? [p] : [];
  });
}

const contaImmagini = (dir, estensione) => fs.readdirSync(dir).filter((n) => n.endsWith(`.${estensione}`)).length;

function estraiFotogrammiVideo(publicDir, priorita) {
  const videoFrames = {};
  for (const video of cercaVideo(publicDir).sort()) {
    // NFC: macOS può restituire i nomi con accenti in NFD, mentre staticFile() nelle scene li scrive di solito in NFC
    const chiave = `public/${path.relative(publicDir, video).split(path.sep).join('/')}`.normalize('NFC');
    const conteggi = VARIANTI.filter((v) => v.serve(video, priorita)).map((v) => estrai(video, v, priorita));
    videoFrames[chiave] = conteggi[0];
  }
  return videoFrames;
}

// Cache valida: cartella con almeno un'immagine e più recente del video. Restituisce quante immagini contiene (0 se non valida).
function cacheValida(dest, video, estensione) {
  const st = fs.statSync(dest, { throwIfNoEntry: false });
  if (!st?.isDirectory() || st.mtimeMs < fs.statSync(video).mtimeMs) return 0;
  return contaImmagini(dest, estensione);
}

const ATTESA_BLOCCO_MS = 60000;
const BLOCCO_ABBANDONATO_MS = 30000;
const dormi = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

// Esegue `fn` tenendo il blocco <dest>.blocco (una cartella: mkdir è atomico su Mac e Windows).
// Il blocco dura pochi millisecondi (controllo e sostituzione della cache): uno più vecchio di
// BLOCCO_ABBANDONATO_MS è di un processo interrotto e si toglie.
function conBlocco(dest, fn) {
  const blocco = `${dest}.blocco`;
  const fine = Date.now() + ATTESA_BLOCCO_MS;
  for (;;) {
    try {
      fs.mkdirSync(blocco);
      break;
    } catch (e) {
      if (e.code !== 'EEXIST') throw e;
      const st = fs.statSync(blocco, { throwIfNoEntry: false });
      if (st && Date.now() - st.mtimeMs > BLOCCO_ABBANDONATO_MS) {
        fs.rmSync(blocco, { recursive: true, force: true });
        continue;
      }
      if (Date.now() > fine) throw new Error(`Cache dei fotogrammi bloccata da un'altra compilazione da oltre ${ATTESA_BLOCCO_MS / 1000} s: ${blocco}`);
      dormi(20);
    }
  }
  try {
    return fn();
  } finally {
    fs.rmSync(blocco, { recursive: true, force: true });
  }
}

// Estrazioni interrotte da un kill brusco (es. timeout di un terminale durante FFmpeg): <dest>.parziale-<pid>-<t>
// accanto al video, con dentro anche GB di immagini. Si cancellano quelle di processi non più vivi.
function pulisciEstrazioniInterrotte(dest) {
  const nome = path.basename(dest).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const schema = new RegExp(`^${nome}\\.parziale-(\\d+)-\\d+$`);
  let nomi = [];
  try {
    nomi = fs.readdirSync(path.dirname(dest));
  } catch {}
  for (const n of nomi) {
    const m = schema.exec(n);
    if (m && !processoVivo(Number(m[1]))) {
      try {
        fs.rmSync(path.join(path.dirname(dest), n), { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
      } catch {}
    }
  }
}

// Estrae in una cartella temporanea e la mette al suo posto alla fine: un'estrazione interrotta non lascia una cache
// a metà. Due compilazioni contemporanee possono estrarre entrambe, ma la sostituzione avviene sotto blocco e
// solo se la cache è ancora vecchia o assente: una cache valida (che un altro render può star leggendo) non si cancella mai.
function estrai(video, variante, priorita) {
  const dest = `${video}${variante.suffisso}`;
  pulisciEstrazioniInterrotte(dest);
  const n = cacheValida(dest, video, variante.estensione);
  if (n > 0) return n;
  const temporanea = `${dest}.parziale-${process.pid}-${Date.now()}`;
  fs.mkdirSync(temporanea);
  try {
    try {
      ffmpeg([...variante.argomenti(video, priorita), path.join(temporanea, `%05d.${variante.estensione}`)], { priorita });
    } catch (e) {
      throw new Error(`Estrazione dei fotogrammi non riuscita: ${video}\n${e.stderr?.toString().trim() || e.message}`, { cause: e });
    }
    if (contaImmagini(temporanea, variante.estensione) === 0) throw new Error(`Nessun fotogramma estratto da ${video}`);
    return conBlocco(dest, () => {
      const giaPronta = cacheValida(dest, video, variante.estensione);
      if (giaPronta > 0) return giaPronta; // un'altra compilazione l'ha appena rifatta: si usa la sua
      fs.rmSync(dest, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }); // cache vecchia o incompleta
      rinominaSync(temporanea, dest); // su Windows (antivirus, OneDrive) la cartella appena scritta può restare bloccata
      return contaImmagini(dest, variante.estensione);
    });
  } finally {
    fs.rmSync(temporanea, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  }
}
