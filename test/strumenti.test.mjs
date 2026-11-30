import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { avviaChrome, percorsoChrome, pulisciOrfani } from '../render/chrome.mjs';
import { codificatoreH264, durataAudio, ffmpeg, percorsoFfmpeg, percorsoFfprobe } from '../render/ffmpeg.mjs';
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

test('pulizia degli orfani', async () => {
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
});

test('FFmpeg LGPL', () => {
  const exe = percorsoFfmpeg();
  const conf = uscita(exe, ['-hide_banner', '-buildconf']);
  assert.match(conf, /configuration:/);
  assert.doesNotMatch(conf, /--enable-gpl/);
  assert.doesNotMatch(conf, /--enable-nonfree/);
  const encoder = uscita(exe, ['-hide_banner', '-encoders']);
  const h264 = codificatoreH264()[1];
  assert.match(encoder, new RegExp(`\\s${h264}\\s`));
  assert.match(encoder, /\saac\s/);
  assert.match(encoder, /\slibmp3lame\s/); // voce-heygen.mp3 della skill dei videocorsi
  assert.match(uscita(exe, ['-hide_banner', '-decoders']), /\slibvpx-vp9\s/);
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

// Su bianco prima di codificare, come fa il confronto SSIM con i PNG di riferimento.
const SU_BIANCO = '[0]format=rgba,split[a][b];[a]drawbox=t=fill:c=white[w];[w][b]overlay,format=yuv420p';

async function qualita(scena, quanti) {
  const rif = path.join(RIFERIMENTI, scena);
  const cartella = tmp(`h264-${scena}`);
  try {
    const mp4 = path.join(cartella, 'video.mp4');
    const fotogrammi = path.join(cartella, 'fotogrammi');
    fs.mkdirSync(fotogrammi);
    ffmpeg(['-framerate', '30', '-start_number', '0', '-i', path.join(rif, 'f%05d.png'), '-frames:v', String(quanti),
      '-filter_complex', SU_BIANCO, ...codificatoreH264(), '-pix_fmt', 'yuv420p', mp4]);
    ffmpeg(['-i', mp4, '-start_number', '0', path.join(fotogrammi, 'f%05d.png')]);
    return await confrontaCartelle(fotogrammi, rif);
  } finally {
    fs.rmSync(cartella, { recursive: true, force: true });
  }
}

test('qualità H.264', async (t) => {
  const paper = await qualita('paper', fs.readdirSync(path.join(RIFERIMENTI, 'paper')).filter((f) => f.endsWith('.png')).length);
  t.diagnostic(`Paper: SSIM medio ${paper.medio.toFixed(5)}, minimo ${paper.minimo.toFixed(5)} (${paper.fotogrammaMinimo})`);
  assert.ok(paper.medio >= 0.999, `Paper: SSIM medio ${paper.medio} (minimo ${paper.minimo} su ${paper.fotogrammaMinimo})`);
  const drone = await qualita('drone', 10);
  t.diagnostic(`Drone f0-f9: SSIM medio ${drone.medio.toFixed(5)}, minimo ${drone.minimo.toFixed(5)} (${drone.fotogrammaMinimo})`);
  assert.ok(drone.medio >= 0.99, `Drone: SSIM medio ${drone.medio} (minimo ${drone.minimo} su ${drone.fotogrammaMinimo})`);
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

test('ffmpeg(): errore con il messaggio di FFmpeg', () => {
  assert.throws(() => ffmpeg(['-i', path.join(os.tmpdir(), 'os-engine-file-inesistente.wav'), '-f', 'null', '-']), /No such file|non trovato|does not exist/i);
});

test('codificatoreH264 per sistema', () => {
  const atteso = {
    darwin: ['-c:v', 'h264_videotoolbox', '-b:v', '10M', '-allow_sw', '1'],
    win32: ['-c:v', 'h264_mf', '-rate_control', 'quality', '-quality', '95'],
  }[process.platform];
  assert.deepEqual(codificatoreH264(), atteso);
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
    for (const r of righe) assert.match(r, /esegui: npx os-engine-strumenti/);
  } finally {
    fs.rmSync(vuota, { recursive: true, force: true });
  }
});
