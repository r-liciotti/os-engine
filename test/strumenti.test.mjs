import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { avviaChrome, percorsoChrome, pulisciOrfani, rigaDiComando } from '../render/chrome.mjs';
import { rinomina, rinominaSync } from '../render/strumenti.mjs';
import { codificatoreH264, durataAudio, ETICHETTE_BT709, ffmpeg, FILTRO_BT709, percorsoFfmpeg, percorsoFfprobe } from '../render/ffmpeg.mjs';
import { confrontaCartelle } from './ssim.mjs';
import { attendi, processiAttivi } from './aiuto.mjs';

const RADICE = path.resolve(import.meta.dirname, '..');
const RIFERIMENTI = path.join(RADICE, 'test', 'riferimenti');
const URL_CHROME = pathToFileURL(path.join(RADICE, 'render', 'chrome.mjs')).href;
const URL_FFMPEG = pathToFileURL(path.join(RADICE, 'render', 'ffmpeg.mjs')).href;

const tmp = (nome) => fs.mkdtempSync(path.join(os.tmpdir(), `os-engine-${nome}-`));

// Uscita completa (stdout + stderr) di un eseguibile: FFmpeg scrive -buildconf su stderr e -encoders su stdout.
function uscita(eseguibile, args) {
  const r = spawnSync(eseguibile, args, { encoding: 'utf8', windowsHide: true, timeout: 60000 });
  if (r.error) throw r.error;
  return `${r.stdout}${r.stderr}`;
}

// Versione letta dal Chrome avviato (/json/version): una sola strada per Mac e Windows (su Windows il ProductVersion del file .exe è vuoto).
test('Chrome nostro', async () => {
  const chrome = percorsoChrome();
  assert.ok(!chrome.includes('.remotion'), chrome);
  const c = await avviaChrome();
  try {
    const v = await (await fetch(`http://127.0.0.1:${c.porta}/json/version`)).json();
    assert.match(v.Browser, /149\.0\.7790\.0/);
  } finally {
    await c.chiudi();
  }
});

test('porta libera', async () => {
  const [a, b] = await Promise.all([avviaChrome(), avviaChrome()]);
  try {
    assert.notEqual(a.porta, b.porta);
    assert.notEqual(a.profilo, b.profilo);
    for (const c of [a, b]) {
      const v = await (await fetch(`http://127.0.0.1:${c.porta}/json/version`)).json();
      assert.match(v.Browser, /149\.0\.7790\.0/);
    }
  } finally {
    await Promise.all([a.chiudi(), b.chiudi()]);
  }
  assert.ok(!fs.existsSync(a.profilo), `profilo non cancellato: ${a.profilo}`);
  assert.ok(!fs.existsSync(b.profilo), `profilo non cancellato: ${b.profilo}`);
});

// Processo Node figlio che avvia Chrome, stampa il profilo e resta in attesa; una riga su stdin lo chiude bene.
function renderFiglio() {
  const codice =
    `const { avviaChrome } = await import(${JSON.stringify(URL_CHROME)});\n` +
    `const c = await avviaChrome();\n` +
    `process.stdout.write(JSON.stringify({ profilo: c.profilo }) + '\\n');\n` +
    `process.stdin.once('data', async () => { await c.chiudi(); process.exit(0); });\n`;
  const figlio = spawn(process.execPath, ['--input-type=module', '-e', codice], { stdio: ['pipe', 'pipe', 'inherit'] });
  const profilo = new Promise((risolvi, rifiuta) => {
    let testo = '';
    figlio.stdout.on('data', (d) => {
      testo += d;
      if (testo.includes('\n')) risolvi(JSON.parse(testo.split('\n')[0]).profilo);
    });
    figlio.on('exit', (codiceUscita) => rifiuta(new Error(`il figlio è uscito prima di avviare Chrome (${codiceUscita})`)));
  });
  const uscito = new Promise((r) => figlio.on('exit', r));
  return { figlio, profilo, uscito };
}

// `fn` con una cartella temporanea sua: i render degli altri file di test, in parallelo, puliscono gli stessi profili.
async function conTemporanea(nome, fn) {
  const base = tmp(nome);
  const variabile = process.platform === 'win32' ? 'TEMP' : 'TMPDIR';
  const prima = process.env[variabile];
  process.env[variabile] = base;
  try {
    return await fn(base);
  } finally {
    if (prima === undefined) delete process.env[variabile];
    else process.env[variabile] = prima;
    fs.rmSync(base, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  }
}

test('pulizia degli orfani', () => conTemporanea('orfani', async () => {
  const vivo = renderFiglio();
  const morto = renderFiglio();
  const profiloVivo = await vivo.profilo;
  const profiloMorto = await morto.profilo;
  try {
    assert.ok(processiAttivi(profiloMorto).length > 0, 'Chrome del figlio non trovato tra i processi');
    morto.figlio.kill('SIGKILL');
    await morto.uscito;
    // Su Mac il Chrome sopravvive al suo render; su Windows libuv lo mette in un job object e muore con lui.
    if (process.platform === 'darwin') assert.ok(processiAttivi(profiloMorto).length > 0, 'il Chrome orfano non è rimasto attivo');

    const chiusi = await pulisciOrfani();
    assert.ok(chiusi >= 1, `pulisciOrfani ha restituito ${chiusi}`);
    // I processi figli di Chrome (renderer, GPU) escono da soli poco dopo il processo principale.
    const rimasti = await attendi(() => processiAttivi(profiloMorto).length === 0, 10000);
    assert.ok(rimasti, `Chrome orfano ancora attivo: ${JSON.stringify(processiAttivi(profiloMorto))}`);
    assert.ok(!fs.existsSync(profiloMorto), `profilo orfano non cancellato: ${profiloMorto}`);

    // Il Chrome di un render ancora vivo (altro processo) non si tocca.
    assert.ok(processiAttivi(profiloVivo).length > 0, 'pulisciOrfani ha chiuso il Chrome di un render vivo');
    assert.ok(fs.existsSync(profiloVivo), 'pulisciOrfani ha cancellato il profilo di un render vivo');
  } finally {
    vivo.figlio.stdin.write('chiudi\n');
    await vivo.uscito;
    if (morto.figlio.exitCode === null && morto.figlio.signalCode === null) morto.figlio.kill('SIGKILL');
  }
  assert.ok(!fs.existsSync(profiloVivo), 'chiudi() non ha cancellato il profilo');
}));

// Rende impossibile cancellare `cartella`, come i profili bloccati visti su Windows (28/12/2026). Restituisce chi la sblocca.
async function blocca(cartella) {
  if (process.platform === 'win32') {
    const p = spawn(process.execPath, ['-e', "console.log('ok'); setInterval(() => {}, 1000)"], { cwd: cartella, stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true });
    const uscito = new Promise((ok) => p.once('exit', ok));
    await new Promise((ok) => p.stdout.once('data', ok));
    return async () => { p.kill(); await uscito; };
  }
  const file = path.join(cartella, 'bloccato');
  fs.writeFileSync(file, 'x');
  execFileSync('/usr/bin/chflags', ['uchg', file]);
  return async () => { execFileSync('/usr/bin/chflags', ['nouchg', file]); };
}

test('profili bloccati: non fermano né la chiusura né il render dopo', { skip: !['darwin', 'win32'].includes(process.platform) }, async (t) => {
  const base = tmp('bloccati');
  const variabile = process.platform === 'win32' ? 'TEMP' : 'TMPDIR';
  const prima = process.env[variabile];
  process.env[variabile] = base;
  const sblocca = [];
  try {
    const c = await avviaChrome();
    assert.ok(c.profilo.startsWith(base), c.profilo);
    sblocca.push(await blocca(c.profilo));
    let t0 = performance.now();
    const rimasto = await c.chiudi();
    const chiusura = performance.now() - t0;
    t.diagnostic(`chiusura ${Math.round(chiusura)} ms, ${JSON.stringify(rimasto)}`);
    assert.ok(chiusura < 8000, `chiusura in ${Math.round(chiusura)} ms`);
    assert.match(rimasto.codice, /^E[A-Z]+$/);
    // l'elenco finisce nel registro: percorsi relativi. Su Windows il test blocca la cartella, non un file.
    assert.ok(rimasto.file.every((f) => !path.isAbsolute(f) && !f.includes(base)), JSON.stringify(rimasto));
    if (process.platform === 'darwin') assert.deepEqual(rimasto.file, ['bloccato']);

    // Tre profili di un render morto, tutti bloccati: prima ognuno costava più di 20 s.
    const morto = spawnSync(process.execPath, ['-e', '']).pid;
    const profili = [1, 2, 3].map((n) => path.join(base, 'os-engine', 'profili', `${morto}-${n}`));
    for (const p of profili) {
      fs.mkdirSync(p, { recursive: true });
      sblocca.push(await blocca(p));
      const ieri = new Date(Date.now() - 86400000); // uno appena toccato si aspetta: il suo Chrome può essere appena morto
      fs.utimesSync(p, ieri, ieri);
    }
    t0 = performance.now();
    await pulisciOrfani();
    const pulizia = performance.now() - t0;
    t.diagnostic(`pulizia ${Math.round(pulizia)} ms`);
    assert.ok(pulizia < 2000, `pulizia in ${Math.round(pulizia)} ms`);

    // Quando si sbloccano li toglie il render dopo.
    while (sblocca.length) await sblocca.pop()();
    await pulisciOrfani();
    for (const p of profili) assert.ok(!fs.existsSync(p), `profilo non cancellato: ${p}`);
  } finally {
    while (sblocca.length) await sblocca.pop()();
    if (prima === undefined) delete process.env[variabile];
    else process.env[variabile] = prima;
    fs.rmSync(base, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  }
});

// Su Windows i profili del Chrome installato non si cancellano dopo un render lungo: la cattura nel canvas riusa gli stessi.
test('profili riusati: uno per Chrome aperto, poi sempre gli stessi', async () => {
  const base = tmp('riusati');
  const variabile = process.platform === 'win32' ? 'TEMP' : 'TMPDIR';
  const prima = process.env[variabile];
  process.env[variabile] = base;
  const aperti = [];
  const apri = async () => {
    const c = await avviaChrome({ riusa: true });
    aperti.push(c);
    return c;
  };
  try {
    const [a, b] = await Promise.all([apri(), apri()]);
    assert.ok(a.profilo.startsWith(base), a.profilo);
    assert.notEqual(a.profilo, b.profilo);
    assert.notEqual(a.porta, b.porta);
    assert.equal(await a.chiudi(), null);
    assert.equal(await b.chiudi(), null);
    const cartella = path.dirname(a.profilo);
    assert.ok(fs.existsSync(a.profilo) && fs.existsSync(b.profilo), 'profilo riusabile cancellato');

    // Il file della porta della volta prima non deve ingannare: Chrome risponde davvero.
    const c = await apri();
    assert.ok([a.profilo, b.profilo].includes(c.profilo), c.profilo);
    assert.equal((await fetch(`http://127.0.0.1:${c.porta}/json/version`)).status, 200);

    // Un render morto senza chiudere non tiene occupato il suo; quello di un render vivo non si tocca.
    const morto = spawnSync(process.execPath, ['-e', '']).pid;
    const altro = c.profilo === a.profilo ? b.profilo : a.profilo;
    fs.writeFileSync(`${altro}.pid`, String(morto));
    const d = await apri();
    assert.equal(d.profilo, altro);
    const e = await apri();
    assert.ok(![a.profilo, b.profilo].includes(e.profilo), 'profilo in uso preso due volte');

    for (const x of [c, d, e]) await x.chiudi();
    assert.deepEqual(fs.readdirSync(cartella).filter((n) => n.endsWith('.pid')), []);
    assert.equal(fs.readdirSync(cartella).length, 3);
  } finally {
    await Promise.allSettled(aperti.map((x) => x.chiudi()));
    if (prima === undefined) delete process.env[variabile];
    else process.env[variabile] = prima;
    fs.rmSync(base, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  }
});

// Cartella temporanea con accenti (come il profilo di un utente "Niccolò"): la riga di comando di Chrome letta dal
// sistema deve contenere il profilo così com'è (su Windows PowerShell 5.1 scriveva nella codepage OEM).
test('profilo Chrome in un percorso con accenti', async () => {
  const base = tmp('profilo à è ò');
  const prima = { TMPDIR: process.env.TMPDIR, TEMP: process.env.TEMP, TMP: process.env.TMP };
  for (const k of Object.keys(prima)) process.env[k] = base;
  let c = null;
  try {
    assert.equal(os.tmpdir(), base);
    c = await avviaChrome();
    assert.ok(c.profilo.startsWith(base), c.profilo);
    const pid = Number(fs.readFileSync(path.join(c.profilo, 'chrome.pid'), 'utf8'));
    assert.ok(rigaDiComando(pid).includes(c.profilo), `riga di comando senza il profilo:\n${rigaDiComando(pid)}`);
    assert.ok(processiAttivi(c.profilo).length > 0, 'processiAttivi non trova il Chrome del profilo con accenti');
  } finally {
    for (const [k, v] of Object.entries(prima)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
    await c?.chiudi();
    fs.rmSync(base, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  }
});

// Rinomina con nuovi tentativi: la cartella di destinazione resta in sola lettura per 300 ms (EACCES), poi si sblocca.
// Su Windows i permessi POSIX delle cartelle non bloccano la rinomina: il test vale su Mac.
test('rinomina e rinominaSync: nuovi tentativi se la destinazione è bloccata', { skip: process.platform === 'win32' && 'chmod non blocca le cartelle su Windows' }, async () => {
  const base = tmp('rinomina');
  try {
    const bloccata = path.join(base, 'bloccata');
    fs.mkdirSync(bloccata);
    for (const [nome, fn] of [['rinomina', rinomina], ['rinominaSync', rinominaSync]]) {
      const da = path.join(base, `${nome}.txt`);
      fs.writeFileSync(da, nome);
      fs.chmodSync(bloccata, 0o555);
      // sblocco da un altro processo: rinominaSync blocca il thread di questo
      const sblocca = spawn(process.execPath, ['-e', `setTimeout(() => require('fs').chmodSync(${JSON.stringify(bloccata)}, 0o755), 300)`]);
      const uscito = new Promise((r) => sblocca.on('exit', r));
      await fn(da, path.join(bloccata, `${nome}.txt`));
      await uscito;
      assert.equal(fs.readFileSync(path.join(bloccata, `${nome}.txt`), 'utf8'), nome);
    }
    // altri errori subito, senza tentativi
    const inizio = Date.now();
    assert.throws(() => rinominaSync(path.join(base, 'non-esiste'), path.join(base, 'x')), { code: 'ENOENT' });
    await assert.rejects(rinomina(path.join(base, 'non-esiste'), path.join(base, 'x')), { code: 'ENOENT' });
    assert.ok(Date.now() - inizio < 100, 'ENOENT ritentato');
  } finally {
    try {
      fs.chmodSync(path.join(base, 'bloccata'), 0o755);
    } catch {}
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test('FFmpeg LGPL', () => {
  const exe = percorsoFfmpeg();
  const conf = uscita(exe, ['-hide_banner', '-buildconf']);
  assert.match(conf, /configuration:/);
  assert.doesNotMatch(conf, /--enable-gpl/);
  assert.doesNotMatch(conf, /--enable-nonfree/);
  const encoder = uscita(exe, ['-hide_banner', '-encoders']);
  const h264 = codificatoreH264(30)[1];
  assert.match(encoder, new RegExp(`\\s${h264}\\s`));
  assert.match(encoder, /\saac\s/);
  assert.match(encoder, /\slibmp3lame\s/); // voce-heygen.mp3 della skill dei videocorsi
  const decoder = uscita(exe, ['-hide_banner', '-decoders']);
  assert.match(decoder, /\slibvpx-vp9\s/);
  // screenshot JPEG nei video: decodifica, media del mosso (tmix) e ricodifica dei fotogrammi col mosso
  assert.match(decoder, /\smjpeg\s/);
  assert.match(encoder, /\smjpeg\s/);
  assert.match(uscita(exe, ['-hide_banner', '-filters']), /\stmix\s/);
  // video a pezzi: unione dei pezzi con il demuxer concat
  assert.match(uscita(exe, ['-hide_banner', '-demuxers']), /\sconcat\s/);
});

// FFmpeg GPL da usare per il test del rifiuto: quello del PATH, solo se è davvero GPL (in CI di solito non c'è).
function ffmpegGpl() {
  const nome = process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg';
  for (const dir of (process.env.PATH ?? '').split(path.delimiter)) {
    const exe = path.join(dir, nome);
    if (!dir || !fs.existsSync(exe)) continue;
    try {
      if (uscita(exe, ['-hide_banner', '-buildconf']).includes('--enable-gpl')) return exe;
    } catch {}
  }
  return null;
}
const gpl = ffmpegGpl();

test('FFmpeg GPL rifiutato', { skip: gpl ? false : 'nessun FFmpeg GPL su questo computer' }, () => {
  const codice = `const { ffmpeg } = await import(${JSON.stringify(URL_FFMPEG)}); ffmpeg(['-version']);`;
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', codice], {
    encoding: 'utf8',
    env: { ...process.env, OS_ENGINE_FFMPEG: gpl },
  });
  assert.notEqual(r.status, 0, 'ffmpeg() ha accettato un FFmpeg GPL');
  assert.match(r.stderr, /GPL/);
});

// Su bianco prima di codificare, come fa il confronto SSIM con i PNG di riferimento; poi la stessa conversione del render
// (RGB → YUV BT.709). Il fondo bianco perde l'alfa (rgb24) prima di overlay: drawbox lascia l'alfa del PNG e con un
// fondo trasparente overlay in RGB non sfuma la scena (Paper f54, in dissolvenza, usciva quasi opaco: SSIM 0,980).
// overlay in RGB: la conversione in YUV la fa solo FILTRO_BT709. La decodifica legge le etichette BT.709 del file.
const SU_BIANCO = `[0]format=rgba,split[a][b];[a]drawbox=t=fill:c=white,format=rgb24[w];[w][b]overlay=format=rgb,${FILTRO_BT709}`;

async function qualita(scena, quanti, opzioni) {
  const rif = path.join(RIFERIMENTI, scena);
  const cartella = tmp(`h264-${scena}`);
  try {
    const mp4 = path.join(cartella, 'video.mp4');
    const fotogrammi = path.join(cartella, 'fotogrammi');
    fs.mkdirSync(fotogrammi);
    ffmpeg(['-framerate', '30', '-start_number', '0', '-i', path.join(rif, 'f%05d.png'), '-frames:v', String(quanti),
      '-filter_complex', SU_BIANCO, ...codificatoreH264(30, opzioni), ...ETICHETTE_BT709, '-pix_fmt', 'yuv420p', mp4]);
    ffmpeg(['-i', mp4, '-start_number', '0', path.join(fotogrammi, 'f%05d.png')]);
    return await confrontaCartelle(fotogrammi, rif);
  } finally {
    fs.rmSync(cartella, { recursive: true, force: true });
  }
}

// Soglie dell'andata e ritorno H.264 (codifica come il render, decodifica, confronto con i PNG di riferimento).
// Paper 0,998 (prima 0,999, con la conversione BT.601 predefinita): con BT.709 già la sola conversione
// RGB → YUV 4:2:0 → RGB, senza encoder, scende da 0,99972 a 0,99915 (Mac Intel, ffv1 senza perdita): la crominanza
// sottocampionata pesa di più con i coefficienti BT.709 sui toni caldi della carta (il GOP non conta: con BT.601 e
// -g 60 Paper resta 0,99932). Medio Paper / Drone f0-f9 con l'encoder, prima (BT.601, GOP 12) → dopo (BT.709, GOP 2 s):
// - darwin-x64 (Mac Intel, locale): 0,99933 / 0,99175 → 0,99879 / 0,99167;
// - darwin-arm64 (macos-latest): run 46446720367 0,99940 / 0,99050 → run 46462792480 0,99910 / 0,99048;
// - win32-x64 (windows-latest): run 46446720367 0,99921 / 0,99148 → run 46462792480 0,99893 / 0,99143.
// Paper: minimo dei tre (0,99879) meno ~0,0008, arrotondato per difetto. Drone resta 0,99 (margine stretto su arm64).
// Mac a 1 Mbit/s (predefinito dal 2026-12-01, prima 10): le slide non perdono (Paper darwin-x64 0,99872), il movimento
// continuo sì (Drone f0-f9 darwin-x64: 10 Mbit/s 0,99167, 4 → 0,98798, 2 → 0,98179, 1,5 → 0,97786, 1 → 0,97046).
// Per questo sul Mac il Drone si controlla due volte: al predefinito con la soglia misurata e con mbit: 10 alla soglia
// di sempre, a prova che l'opzione restituisce la qualità di prima ai video con molto movimento.
const SOGLIE_H264 = { paper: 0.998, drone: 0.99, droneMac1Mbit: 0.965 };

test('qualità H.264', async (t) => {
  const mac = process.platform === 'darwin';
  const paper = await qualita('paper', fs.readdirSync(path.join(RIFERIMENTI, 'paper')).filter((f) => f.endsWith('.png')).length);
  t.diagnostic(`Paper: SSIM medio ${paper.medio.toFixed(5)}, minimo ${paper.minimo.toFixed(5)} (${paper.fotogrammaMinimo})`);
  const drone = await qualita('drone', 10);
  t.diagnostic(`Drone f0-f9: SSIM medio ${drone.medio.toFixed(5)}, minimo ${drone.minimo.toFixed(5)} (${drone.fotogrammaMinimo})`);
  assert.ok(paper.medio >= SOGLIE_H264.paper, `Paper: SSIM medio ${paper.medio} (minimo ${paper.minimo} su ${paper.fotogrammaMinimo})`);
  const sogliaDrone = mac ? SOGLIE_H264.droneMac1Mbit : SOGLIE_H264.drone;
  assert.ok(drone.medio >= sogliaDrone, `Drone: SSIM medio ${drone.medio} (minimo ${drone.minimo} su ${drone.fotogrammaMinimo})`);
  if (mac) {
    const drone10 = await qualita('drone', 10, { mbit: 10 });
    t.diagnostic(`Drone f0-f9 a 10 Mbit/s: SSIM medio ${drone10.medio.toFixed(5)}, minimo ${drone10.minimo.toFixed(5)} (${drone10.fotogrammaMinimo})`);
    assert.ok(drone10.medio >= SOGLIE_H264.drone, `Drone a 10 Mbit/s: SSIM medio ${drone10.medio} (minimo ${drone10.minimo} su ${drone10.fotogrammaMinimo})`);
  }
});

test('durata audio', () => {
  const cartella = tmp('audio');
  try {
    const wav = path.join(cartella, 'tono.wav');
    ffmpeg(['-f', 'lavfi', '-i', 'sine=frequency=440:duration=1.5', wav]);
    const d = durataAudio(wav);
    assert.ok(Math.abs(d - 1.5) <= 0.02, `durata ${d}`);
  } finally {
    fs.rmSync(cartella, { recursive: true, force: true });
  }
});

// Come la skill dei videocorsi prepara la voce da caricare su HeyGen.
test('MP3 con libmp3lame', () => {
  const cartella = tmp('mp3');
  try {
    const mp3 = path.join(cartella, 'voce.mp3');
    ffmpeg(['-f', 'lavfi', '-i', 'sine=frequency=440:duration=1.5', '-c:a', 'libmp3lame', '-b:a', '128k', mp3]);
    const info = execFileSync(percorsoFfprobe(), ['-v', 'error', '-show_entries', 'stream=codec_name,bit_rate', '-of', 'csv=p=0', mp3], { encoding: 'utf8' });
    assert.match(info, /^mp3,128000/);
    assert.ok(Math.abs(durataAudio(mp3) - 1.5) <= 0.1, `durata ${durataAudio(mp3)}`);
  } finally {
    fs.rmSync(cartella, { recursive: true, force: true });
  }
});

// La sola conversione di FILTRO_BT709 da JPEG (YCbCr a gamma piena, come gli screenshot dei video) a YUV BT.709 a gamma
// limitata: 256 zone di colori diversi, il centro di ogni zona riletto in BT.709 contro il JPEG decodificato.
// Con l'arrotondamento predefinito di swscale lo scarto medio è ~1,05 livelli e il massimo 4 sul 4:2:0.
test('FILTRO_BT709: colori fedeli dai JPEG', () => {
  const Z = 16;
  const N = 16;
  const L = Z * N;
  const zona = (i) => [(i * 37 + 11) % 256, (i * 91 + 60) % 256, (i * 151 + 200) % 256];
  const rgb = Buffer.alloc(L * L * 3);
  for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) rgb.set(zona(Math.floor(y / Z) * N + Math.floor(x / Z)), (y * L + x) * 3);
  const crudo = (pf) => ['-f', 'rawvideo', '-pix_fmt', pf, '-s', `${L}x${L}`, '-i', '-'];
  const esegui = (args, input) => execFileSync(percorsoFfmpeg(), ['-hide_banner', '-v', 'error', ...args], { input, maxBuffer: 1 << 26, windowsHide: true });
  for (const campionamento of ['yuvj420p', 'yuvj444p']) {
    const jpeg = esegui([...crudo('rgb24'), '-frames:v', '1', '-pix_fmt', campionamento, '-c:v', 'mjpeg', '-q:v', '2', '-f', 'image2pipe', '-'], rgb);
    const atteso = esegui(['-f', 'image2pipe', '-c:v', 'mjpeg', '-i', '-', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], jpeg);
    const yuv = esegui(['-f', 'image2pipe', '-c:v', 'mjpeg', '-i', '-', '-vf', FILTRO_BT709, '-f', 'rawvideo', '-pix_fmt', 'yuv420p', '-'], jpeg);
    const letto = esegui([...crudo('yuv420p'), '-vf', 'scale=flags=accurate_rnd+full_chroma_int:in_color_matrix=bt709:in_range=tv,format=rgb24', '-f', 'rawvideo', '-'], yuv);
    let massimo = 0;
    let somma = 0;
    for (let i = 0; i < N * N; i++) {
      const p = ((Math.floor(i / N) * Z + Z / 2) * L + (i % N) * Z + Z / 2) * 3;
      for (let k = 0; k < 3; k++) {
        const d = Math.abs(letto[p + k] - atteso[p + k]);
        massimo = Math.max(massimo, d);
        somma += d;
      }
    }
    const medio = somma / (N * N * 3);
    assert.ok(massimo <= 3, `${campionamento}: scarto massimo ${massimo} livelli`);
    assert.ok(medio <= 0.95, `${campionamento}: scarto medio ${medio.toFixed(2)} livelli`);
  }
});

test('ffmpeg(): errore con il messaggio di FFmpeg', () => {
  assert.throws(() => ffmpeg(['-i', path.join(os.tmpdir(), 'os-engine-file-inesistente.wav'), '-f', 'null', '-']), /No such file|non trovato|does not exist/i);
});

test('codificatoreH264 per sistema', () => {
  const atteso = (kbit) => ({
    darwin: ['-c:v', 'h264_videotoolbox', '-b:v', `${kbit}k`, '-allow_sw', '1'],
    win32: ['-c:v', 'h264_mf', '-rate_control', 'quality', '-quality', '95'], // mbit non conta: qualità costante
  }[process.platform]);
  // un fotogramma chiave ogni 2 secondi; sul Mac 1 Mbit/s se non indicato
  assert.deepEqual(codificatoreH264(30), [...atteso(1000), '-g', '60']);
  assert.deepEqual(codificatoreH264(25), [...atteso(1000), '-g', '50']);
  assert.deepEqual(codificatoreH264(29.97), [...atteso(1000), '-g', '60']);
  assert.deepEqual(codificatoreH264(30, { mbit: 4 }), [...atteso(4000), '-g', '60']);
  assert.deepEqual(codificatoreH264(30, { mbit: 1.5 }), [...atteso(1500), '-g', '60']);
  assert.throws(() => codificatoreH264(), /fps non valido/);
  assert.throws(() => codificatoreH264(0), /fps non valido/);
  for (const mbit of [0, -1, NaN, Infinity, '4']) assert.throws(() => codificatoreH264(30, { mbit }), /mbit deve essere un numero/);
});

test('percorsi esterni: OS_ENGINE_FFMPEG e OS_ENGINE_CHROME', () => {
  const codice =
    `const f = await import(${JSON.stringify(URL_FFMPEG)}); const c = await import(${JSON.stringify(URL_CHROME)});` +
    `console.log(JSON.stringify([f.percorsoFfmpeg(), f.percorsoFfprobe(), c.percorsoChrome()]));`;
  const out = execFileSync(process.execPath, ['--input-type=module', '-e', codice], {
    encoding: 'utf8',
    env: { ...process.env, OS_ENGINE_FFMPEG: 'mio-ffmpeg', OS_ENGINE_FFPROBE: 'mio-ffprobe', OS_ENGINE_CHROME: 'mio-chrome' },
  });
  assert.deepEqual(JSON.parse(out), ['mio-ffmpeg', 'mio-ffprobe', 'mio-chrome']);
});

test('cartella strumenti mancante: errore con il comando da eseguire', () => {
  const vuota = tmp('vuota');
  try {
    const codice =
      `const f = await import(${JSON.stringify(URL_FFMPEG)}); const c = await import(${JSON.stringify(URL_CHROME)});` +
      `for (const p of [() => c.percorsoChrome(), () => f.ffmpeg(['-version'])]) { try { p(); console.log('nessun errore'); } catch (e) { console.log(e.message); } }`;
    const env = { ...process.env, OS_ENGINE_STRUMENTI: vuota };
    delete env.OS_ENGINE_FFMPEG;
    delete env.OS_ENGINE_CHROME;
    const out = execFileSync(process.execPath, ['--input-type=module', '-e', codice], { encoding: 'utf8', env });
    const righe = out.trim().split('\n');
    assert.equal(righe.length, 2);
    for (const r of righe) assert.match(r, /esegui: npx os-engine-strumenti nello stesso utente\/terminale .*OS_ENGINE_STRUMENTI/);
  } finally {
    fs.rmSync(vuota, { recursive: true, force: true });
  }
});
