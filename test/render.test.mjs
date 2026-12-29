import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { renderFotogrammi, renderVideo } from '../render/render.mjs';
import { decodificaPng } from '../render/png-media.mjs';
import { codificatoreH264, ETICHETTE_BT709, ffmpeg, percorsoFfmpeg, percorsoFfprobe } from '../render/ffmpeg.mjs';
import { confrontaCartelle, esclusione, fotogrammiConfrontabili, piattaforma, soglia, sogliaScheda } from './ssim.mjs';
import { apriComposizione, attendi, processiAttivi } from './aiuto.mjs';

const SHOTCRAFT = path.resolve('test/scene/shotcraft/radice.tsx');
const SCENE = path.resolve('test/scene/Render.tsx');
const RIFERIMENTI = path.resolve('test/riferimenti');
const RIGA_DI_COMANDO = path.resolve('render/render.mjs');
const PESANTI = !process.env.OS_ENGINE_PESANTI;

// PNG 1×1 rosso
const PNG_1X1 = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC', 'base64');
const temporanea = (nome) => fs.mkdtempSync(path.join(os.tmpdir(), `os-engine-${nome}-`));
const cancella = (dir) => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
const pubVuota = () => temporanea('public');
const intervallo = (n) => [...Array(n).keys()];
const numeroRiferimenti = (scena) => fs.readdirSync(path.join(RIFERIMENTI, scena)).filter((f) => f.endsWith('.png')).length;

function sonda(file) {
  const out = execFileSync(percorsoFfprobe(), ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name,duration,width,height', '-of', 'json', file]);
  return JSON.parse(out.toString()).streams;
}

// Render di tutti (o alcuni) i fotogrammi di una scena shotcraft e confronto SSIM con i riferimenti Remotion.
// Restituisce il controllo della soglia da eseguire dopo: così si misurano (e si stampano) tutte le scene anche se una fallisce.
// `grafica` e `sogliaDi`: il test con la scheda grafica rende con grafica 'auto' e usa le soglie della scheda.
async function fedelta(t, scena, fotogrammi, caso, { grafica, sogliaDi = soglia } = {}) {
  const cartella = temporanea(`fedelta-${scena}`);
  const pub = pubVuota();
  try {
    const inizio = Date.now();
    await renderFotogrammi({ ingresso: SHOTCRAFT, composizione: scena, fotogrammi, cartella, publicDir: pub, ...(grafica ? { grafica } : {}) });
    const secondi = (Date.now() - inizio) / 1000;
    const rif = temporanea(`rif-${scena}`);
    try {
      // solo i riferimenti dei fotogrammi resi (drone: f0-f9 sono tutti i riferimenti)
      for (const f of fotogrammi) {
        const nome = `f${String(f).padStart(5, '0')}.png`;
        fs.copyFileSync(path.join(RIFERIMENTI, scena, nome), path.join(rif, nome));
      }
      const r = await confrontaCartelle(cartella, rif);
      const nome = (f) => `f${String(f).padStart(5, '0')}.png`;
      const riga = `SSIM ${scena} (${piattaforma()}): minimo ${r.minimo.toFixed(5)} (${r.fotogrammaMinimo}), medio ${r.medio.toFixed(5)}; ${fotogrammi.length} fotogrammi in ${secondi.toFixed(1)} s`;
      const righe = [riga, `SSIM ${scena} per fotogramma: ${fotogrammi.map((f) => `${f}:${r.valori[nome(f)].toFixed(5)}`).join(' ')}`];
      // Fotogrammi esclusi su questa piattaforma (vedi ESCLUSIONI in ssim.mjs): la soglia vale sugli altri.
      const confrontabili = fotogrammiConfrontabili(scena, fotogrammi);
      let minimo = r.minimo;
      let testo = riga;
      if (confrontabili.length < fotogrammi.length) {
        const fMin = confrontabili.reduce((a, b) => (r.valori[nome(b)] < r.valori[nome(a)] ? b : a));
        minimo = r.valori[nome(fMin)];
        testo = `SSIM ${scena} (${piattaforma()}) senza f${esclusione(scena).daFotogramma}+ (${esclusione(scena).motivo}): minimo ${minimo.toFixed(5)} (${nome(fMin)})`;
        righe.push(testo);
      }
      for (const x of righe) {
        t.diagnostic(x);
        console.log(x);
      }
      return () => assert.ok(minimo >= sogliaDi(caso), `${testo} < soglia ${sogliaDi(caso)}`);
    } finally {
      cancella(rif);
    }
  } finally {
    cancella(cartella);
    cancella(pub);
  }
}

test('fedeltà paper e icone', async (t) => {
  const controlli = [
    await fedelta(t, 'paper', intervallo(numeroRiferimenti('paper')), 'shotcraft'),
    await fedelta(t, 'icone', intervallo(numeroRiferimenti('icone')), 'shotcraft'),
  ];
  for (const controlla of controlli) controlla();
});

test('fedeltà drone col mosso', { skip: PESANTI }, async (t) => {
  (await fedelta(t, 'drone', intervallo(10), 'mosso'))();
});

// Con la scheda grafica (piani/2026-12-02-scheda-grafica-design.md §5.6): solo Windows e solo se il PC ne ha una.
test('fedeltà con la scheda grafica', { skip: PESANTI || (process.platform !== 'win32' && 'non Windows: la scheda si usa solo su Windows') }, async (t) => {
  const dir = temporanea('scheda');
  let g;
  try {
    const png = await renderFotogrammi({ ingresso: SHOTCRAFT, composizione: 'paper', fotogrammi: [0], cartella: dir, publicDir: dir, grafica: 'auto' });
    g = png.grafica;
  } finally {
    cancella(dir);
  }
  if (g.tipo !== 'scheda') return t.skip(`nessuna scheda grafica su questo PC (${g.nome})`);
  if (sogliaScheda('shotcraft') === null || sogliaScheda('mosso') === null) {
    return t.skip('soglie della scheda non ancora misurate: piani/prompt-prova-windows-scheda-soglie.md');
  }
  t.diagnostic(`grafica: ${g.nome}`);
  const opzioni = { grafica: 'auto', sogliaDi: sogliaScheda };
  const controlli = [
    await fedelta(t, 'paper', intervallo(numeroRiferimenti('paper')), 'shotcraft', opzioni),
    await fedelta(t, 'icone', intervallo(numeroRiferimenti('icone')), 'shotcraft', opzioni),
    await fedelta(t, 'drone', intervallo(10), 'mosso', opzioni),
  ];
  for (const controlla of controlli) controlla();
});

test('scala 0.5', async () => {
  const cartella = temporanea('scala');
  const pub = pubVuota();
  try {
    const [png] = await renderFotogrammi({ ingresso: SHOTCRAFT, composizione: 'paper', fotogrammi: [20], cartella, publicDir: pub, scala: 0.5 });
    assert.equal(png, path.join(cartella, 'f00020.png'));
    const img = decodificaPng(fs.readFileSync(png));
    assert.deepEqual([img.w, img.h], [960, 540]);
  } finally {
    cancella(cartella);
    cancella(pub);
  }
});

// Un valore CSS non valido il browser lo ignora e tiene il precedente: senza la correzione di compila.mjs un fotogramma
// dipenderebbe da quello disegnato prima nella stessa scheda (nei video: un lampo di un fotogramma).
test('stili non validi: il fotogramma non dipende da quello disegnato prima', async () => {
  const pub = pubVuota();
  const cartelle = [];
  const rendi = async (fotogrammi, omessi) => {
    const cartella = temporanea('stili');
    cartelle.push(cartella);
    const file = await renderFotogrammi({ ingresso: SCENE, composizione: 'StiliNonValidi', fotogrammi, props: { omessi }, cartella, publicDir: pub, schede: 1, processi: 1 });
    return decodificaPng(fs.readFileSync(file.at(-1)));
  };
  try {
    const [atteso, solo, dopo2, dopo9, valido] = await Promise.all([rendi([5], true), rendi([5], false), rendi([2, 5], false), rendi([9, 5], false), rendi([5, 7], false)]);
    for (const [nome, img] of Object.entries({ solo, dopo2, dopo9 })) assert.ok(Buffer.from(img.px).equals(Buffer.from(atteso.px)), `fotogramma 5 (${nome}) diverso da quello senza gli stili non validi`);
    assert.ok(!Buffer.from(valido.px).equals(Buffer.from(atteso.px)), 'nel fotogramma 7 gli stili tornano validi e si vedono');
  } finally {
    [...cartelle, pub].forEach(cancella);
  }
});

test('due render in parallelo', async () => {
  const a = temporanea('parallelo-a');
  const b = temporanea('parallelo-b');
  const pub = pubVuota();
  try {
    const [pa, pb] = await Promise.all([
      renderFotogrammi({ ingresso: SHOTCRAFT, composizione: 'paper', fotogrammi: [0, 10, 20, 30], cartella: a, publicDir: pub }),
      renderFotogrammi({ ingresso: SHOTCRAFT, composizione: 'icone', fotogrammi: [0, 50, 100, 150], cartella: b, publicDir: pub }),
    ]);
    assert.equal(pa.length, 4);
    assert.equal(pb.length, 4);
    for (const f of [...pa, ...pb]) assert.ok(fs.statSync(f).size > 1000, f);
  } finally {
    cancella(a);
    cancella(b);
    cancella(pub);
  }
});

test('immagine mancante', async () => {
  const cartella = temporanea('mancante');
  const pub = pubVuota();
  try {
    await assert.rejects(
      renderFotogrammi({ ingresso: SCENE, composizione: 'ImmagineMancante', fotogrammi: [0], cartella, publicDir: pub }),
      /non-esiste\.png/,
    );
  } finally {
    cancella(cartella);
    cancella(pub);
  }
});

test('errore della scena durante il render', async () => {
  const cartella = temporanea('errore');
  const pub = pubVuota();
  try {
    await assert.rejects(
      renderFotogrammi({ ingresso: SCENE, composizione: 'Errore', fotogrammi: [0, 1, 2, 3], cartella, publicDir: pub }),
      /scena rotta al fotogramma 2/,
    );
  } finally {
    cancella(cartella);
    cancella(pub);
  }
});

test('percorso con spazi e accenti', async () => {
  const base = path.join(os.tmpdir(), 'prova motore à');
  cancella(base);
  const pub = path.join(base, 'public è');
  const cartella = path.join(base, 'fotogrammi ù');
  fs.mkdirSync(pub, { recursive: true });
  try {
    ffmpeg(['-f', 'lavfi', '-i', 'color=c=red:s=100x100', '-frames:v', '1', path.join(pub, 'immagine è.png')]);
    ffmpeg(['-f', 'lavfi', '-i', 'color=c=lime:s=100x100:r=30:d=1', '-pix_fmt', 'yuv420p', path.join(pub, 'clip à.mp4')]);
    const pngs = await renderFotogrammi({ ingresso: SCENE, composizione: 'Accenti', fotogrammi: [0, 1, 2], cartella, publicDir: pub });
    assert.deepEqual(pngs.map((p) => path.basename(p)), ['f00000.png', 'f00001.png', 'f00002.png']);
    for (const p of pngs) {
      const img = decodificaPng(fs.readFileSync(p));
      const px = (x, y) => [...img.px.subarray((y * img.w + x) * img.canali, (y * img.w + x) * img.canali + 3)];
      const [r, g, b] = px(50, 50);
      assert.ok(r > 230 && g < 25 && b < 25, `immagine: (50,50) doveva essere rossa: ${[r, g, b]}`);
      const [r2, g2, b2] = px(150, 50);
      assert.ok(g2 > 200 && r2 < 40 && b2 < 40, `video: (150,50) doveva essere verde: ${[r2, g2, b2]}`);
    }
  } finally {
    cancella(base);
  }
});

test('attesa: screenshot senza risposta, errore con il fotogramma', async () => {
  const cartella = temporanea('screenshot-lento');
  const pub = pubVuota();
  try {
    await assert.rejects(
      renderFotogrammi({ ingresso: SCENE, composizione: 'ScreenshotLento', fotogrammi: [1], cartella, publicDir: pub, schede: 1, attesaS: 5 }),
      /Fotogramma 1 di "ScreenshotLento": Page\.captureScreenshot: nessuna risposta da Chrome in 5 s/,
    );
  } finally {
    cancella(cartella);
    cancella(pub);
  }
});

test('attesa: valori non validi', async () => {
  await assert.rejects(renderFotogrammi({ ingresso: SCENE, composizione: 'Errore', fotogrammi: [0], cartella: path.join(os.tmpdir(), 'os-engine-mai-scritta'), attesaS: 0 }), /attesaS deve essere un numero/);
  const codice = `const { renderFotogrammi } = await import(${JSON.stringify(pathToFileURL(RIGA_DI_COMANDO).href)});\n` +
    `try { await renderFotogrammi({ ingresso: 'x', composizione: 'y', fotogrammi: [0], cartella: 'z' }); } catch (e) { console.log(e.message); }`;
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', codice], { encoding: 'utf8', env: { ...process.env, OS_ENGINE_ATTESA_S: 'tanto' } });
  assert.match(r.stdout, /OS_ENGINE_ATTESA_S deve essere un numero/);
});

// mbit si controlla prima di compilare e di aprire Chrome: con un valore sbagliato non si scrive nulla.
test('mbit: valori non validi', async () => {
  const uscita = path.join(os.tmpdir(), 'os-engine-mai-scritto.mp4');
  for (const mbit of [0, -2, 'tanto']) {
    await assert.rejects(renderVideo({ ingresso: SCENE, composizione: 'Errore', uscita, mbit }), /mbit deve essere un numero/);
  }
  assert.ok(!fs.existsSync(uscita));
  const r = spawnSync(process.execPath, [RIGA_DI_COMANDO, SCENE, 'Errore', uscita, '--mbit', 'tanto'], { encoding: 'utf8' });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /--mbit deve essere un numero/);
});

// Una scheda ferma sul fotogramma 3 (immagine che arriva dopo 4 s): le altre si fermano al massimo
// 2 × schede + 2 fotogrammi avanti invece di renderizzare (e tenere in memoria) tutto il resto del video.
test('fotogrammi in attesa di scrittura limitati', async () => {
  let rispostoA = Infinity;
  const server = http.createServer((req, res) => {
    setTimeout(() => {
      rispostoA = Date.now();
      res.writeHead(200, { 'Content-Type': 'image/png' });
      res.end(PNG_1X1);
    }, 4000);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const dir = temporanea('limite');
  const pub = pubVuota();
  try {
    const avanzamenti = [];
    const url = `http://127.0.0.1:${server.address().port}/lento.png`;
    const r = await renderVideo({
      ingresso: SCENE, composizione: 'ImmagineLenta', props: { url }, uscita: path.join(dir, 'v.mp4'), publicDir: pub, schede: 4,
      suAvanzamento: (a) => avanzamenti.push([Date.now(), a.fatti]),
    });
    assert.equal(r.fotogrammi, 60);
    const primaDellImmagine = Math.max(...avanzamenti.filter(([t]) => t < rispostoA).map(([, n]) => n));
    // fotogrammi 0-2 scritti, 4-12 pronti in attesa del 3 (12 - 3 < 2 × 4 + 2)
    assert.ok(primaDellImmagine <= 12, `${primaDellImmagine} fotogrammi pronti mentre il 3 era fermo (attesi al massimo 12)`);
  } finally {
    server.closeAllConnections();
    server.close();
    cancella(dir);
    cancella(pub);
  }
});

test('video in una composizione a 60 fps: tempo del video in secondi', async () => {
  const pagina = await apriComposizione({ ingresso: SCENE, composizione: 'Video60' });
  try {
    // startFrom 6 e fotogramma 20 a 60 fps = 26/60 s = fotogramma 13 del video a 30 fps (file 00014.jpg)
    const src = await pagina.valuta("window.__vai(20).catch(() => {}).then(() => document.querySelector('img').getAttribute('src'))");
    assert.equal(src, 'public/qualunque.mp4.frames/00014.jpg');
  } finally {
    await pagina.chiudi();
  }
});

async function renderQuadro(composizione, altri = {}) {
  const dir = temporanea('audio');
  const pub = path.join(dir, 'public');
  fs.mkdirSync(pub);
  ffmpeg(['-f', 'lavfi', '-i', 'sine=frequency=440:duration=2', path.join(pub, 'tono.wav')]);
  const uscita = path.join(dir, 'video.mp4');
  const avanzamenti = [];
  const r = await renderVideo({ ingresso: SCENE, composizione, uscita, publicDir: pub, suAvanzamento: (a) => avanzamenti.push(a), ...altri });
  return { dir, uscita, r, avanzamenti };
}

test('audio nel montaggio', async () => {
  const { dir, uscita, r, avanzamenti } = await renderQuadro('ConAudio');
  try {
    assert.equal(r.fotogrammi, 60);
    assert.ok(r.secondi > 0);
    const flussi = sonda(uscita);
    assert.equal(flussi.length, 2, JSON.stringify(flussi));
    const audio = flussi.find((s) => s.codec_type === 'audio');
    assert.equal(audio.codec_name, 'aac');
    assert.ok(Math.abs(Number(audio.duration) - 2) <= 0.05, `durata audio ${audio.duration}`);
    assert.deepEqual(fs.readdirSync(dir).sort(), ['public', 'video.mp4']); // niente parziali rimasti
    const ultimo = avanzamenti.at(-1);
    assert.equal(ultimo.fatti, 60);
    assert.equal(ultimo.totale, 60);
    assert.equal(ultimo.percentuale, 100);
    for (const k of ['trascorsoS', 'restanteS', 'campioni']) assert.equal(typeof ultimo[k], 'number', k);
  } finally {
    cancella(dir);
  }
});

test('senza audio', async () => {
  const { dir, uscita } = await renderQuadro('SenzaAudio');
  try {
    const flussi = sonda(uscita);
    assert.equal(flussi.length, 1, JSON.stringify(flussi));
    assert.equal(flussi[0].codec_type, 'video');
    assert.deepEqual([flussi[0].width, flussi[0].height], [320, 180]);
  } finally {
    cancella(dir);
  }
});

// Scatole MP4 di primo livello, in ordine (ftyp, moov, mdat, ...).
function scatoleMp4(file) {
  const buf = fs.readFileSync(file);
  const tipi = [];
  for (let i = 0; i + 8 <= buf.length;) {
    let dimensione = buf.readUInt32BE(i);
    tipi.push(buf.toString('latin1', i + 4, i + 8));
    if (dimensione === 1) dimensione = Number(buf.readBigUInt64BE(i + 8));
    else if (dimensione === 0) dimensione = buf.length - i;
    if (dimensione < 8) break;
    i += dimensione;
  }
  return tipi;
}

// Colori, etichette, fotogrammi chiave e indice di un video renderizzato; `nome` per i messaggi.
function controllaVideoMarchio(t, uscita, nome) {
  const info = JSON.parse(execFileSync(percorsoFfprobe(), ['-v', 'error', '-select_streams', 'v:0',
    '-show_entries', 'stream=color_space,color_primaries,color_transfer,color_range,nb_frames', '-of', 'json', uscita]).toString()).streams[0];
  t.diagnostic(`${nome}: ${JSON.stringify(info)}`);
  assert.deepEqual(
    [info.color_space, info.color_primaries, info.color_transfer, info.color_range],
    ['bt709', 'bt709', 'bt709', 'tv'],
    `${nome}: etichette di colore`,
  );
  // etichette anche dentro il flusso H.264 (VUI), lette senza il contenitore
  const grezzo = `${uscita}.h264`;
  try {
    ffmpeg(['-i', uscita, '-map', '0:v', '-c', 'copy', '-bsf:v', 'h264_mp4toannexb', '-f', 'h264', grezzo]);
    const vui = execFileSync(percorsoFfprobe(), ['-v', 'error', '-show_entries', 'stream=color_space,color_primaries,color_transfer', '-of', 'csv=p=0', grezzo]).toString().trim();
    t.diagnostic(`${nome}: VUI del flusso H.264 = ${vui}`);
    assert.equal(vui, 'bt709,bt709,bt709', `${nome}: etichette di colore nel flusso H.264`);
  } finally {
    fs.rmSync(grezzo, { force: true });
  }
  // fotogrammi chiave: uno ogni 2 s (-g = 2 × fps); 150 fotogrammi a 30 fps → 0, 60, 120
  const pacchetti = execFileSync(percorsoFfprobe(), ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'packet=flags', '-of', 'csv=p=0', uscita]).toString();
  const chiave = pacchetti.split(/\r?\n/).filter((r) => r.startsWith('K')).length;
  t.diagnostic(`${nome}: ${chiave} fotogrammi chiave su 150`);
  assert.ok(chiave >= 1 && chiave <= 3, `${nome}: ${chiave} fotogrammi chiave su 150 (attesi al massimo 3)`);
  // indice (moov) prima dei dati (mdat): riproduzione progressiva sul web
  const scatole = scatoleMp4(uscita);
  assert.ok(scatole.indexOf('moov') >= 0 && scatole.indexOf('moov') < scatole.indexOf('mdat'), `${nome}: moov dopo mdat (${scatole.join(', ')})`);
  // colori: decodificati con la matrice BT.709 (come un lettore) e con quella letta dalle etichette.
  // Si escludono 8 px di bordo: 180 non è multiplo di 16 e l'encoder sporca le ultime righe (misura: blu −5 sulle righe 178-179).
  for (const filtro of ['scale=in_color_matrix=bt709:in_range=tv,format=rgb24', 'format=rgb24']) {
    const px = ffmpeg(['-i', uscita, '-frames:v', '1', '-vf', filtro, '-f', 'rawvideo', '-']);
    assert.equal(px.length, 320 * 180 * 3, `${nome}: dimensione del fotogramma decodificato`);
    let peggiore = 0;
    for (let y = 8; y < 180 - 8; y++) {
      for (let x = 8; x < 320 - 8; x++) {
        const i = (y * 320 + x) * 3;
        peggiore = Math.max(peggiore, Math.abs(px[i] - 227), Math.abs(px[i + 1] - 6), Math.abs(px[i + 2] - 19));
      }
    }
    t.diagnostic(`${nome} (${filtro}): centro ${[...px.subarray((90 * 320 + 160) * 3, (90 * 320 + 160) * 3 + 3)]}, scarto massimo ${peggiore}`);
    assert.ok(peggiore <= 3, `${nome} (${filtro}): colore lontano da #E30613 di ${peggiore} (centro ${[...px.subarray((90 * 320 + 160) * 3, (90 * 320 + 160) * 3 + 3)]})`);
  }
}

test('colori BT.709, fotogrammi chiave e indice all\'inizio', async (t) => {
  for (const composizione of ['Marchio', 'MarchioAudio']) {
    const { dir, uscita } = await renderQuadro(composizione);
    try {
      controllaVideoMarchio(t, uscita, composizione);
    } finally {
      cancella(dir);
    }
  }
});

// Scarto massimo da #E30613 di un fotogramma del video all'istante `ss` (decodificato in BT.709 come un lettore),
// esclusi 8 px di bordo come nel controllo dei colori.
function scartoDalMarchio(uscita, ss, w, h) {
  const px = ffmpeg(['-ss', String(ss), '-i', uscita, '-frames:v', '1', '-vf', 'scale=in_color_matrix=bt709:in_range=tv,format=rgb24', '-f', 'rawvideo', '-']);
  assert.equal(px.length, w * h * 3, 'dimensione del fotogramma decodificato');
  let peggiore = 0;
  for (let y = 8; y < h - 8; y++) {
    for (let x = 8; x < w - 8; x++) {
      const i = (y * w + x) * 3;
      peggiore = Math.max(peggiore, Math.abs(px[i] - 227), Math.abs(px[i + 1] - 6), Math.abs(px[i + 2] - 19));
    }
  }
  return peggiore;
}

test('video: screenshot JPEG', async () => {
  const { dir, r } = await renderQuadro('Marchio');
  try {
    assert.equal(r.screenshot, 'jpeg');
  } finally {
    cancella(dir);
  }
});

test('video col mosso in JPEG: colori e campioni', async () => {
  const { dir, uscita, avanzamenti } = await renderQuadro('MarchioMosso', { schede: 4 });
  try {
    const ultimo = avanzamenti.at(-1);
    assert.ok(ultimo.campioni > ultimo.fatti, `campioni ${ultimo.campioni} su ${ultimo.fatti} fotogrammi: il mosso non è passato dalla media`);
    const scarto = scartoDalMarchio(uscita, 0.5, 320, 180);
    assert.ok(scarto <= 3, `colore lontano da #E30613 di ${scarto}`);
  } finally {
    cancella(dir);
  }
});

test('video con scala 0.5', async () => {
  const { dir, uscita } = await renderQuadro('Marchio', { scala: 0.5 });
  try {
    const [v] = sonda(uscita);
    assert.deepEqual([v.width, v.height], [160, 90]);
  } finally {
    cancella(dir);
  }
});

// FFmpeg finto (OS_ENGINE_FFMPEG): passa tutto a quello del motore tranne la media del mosso (tmix), che fallisce.
test('video col mosso: media che fallisce → errore col fotogramma, niente rimasto', { skip: process.platform === 'win32' && 'FFmpeg finto scritto come script sh' }, async () => {
  const dir = temporanea('media-rotta');
  const finto = path.join(dir, 'ffmpeg-finto');
  fs.writeFileSync(finto, `#!/bin/sh\ncase "$*" in *tmix=*) echo "media rotta di prova" >&2; exit 1;; esac\nexec "${percorsoFfmpeg()}" "$@"\n`, { mode: 0o755 });
  const prima = process.env.OS_ENGINE_FFMPEG;
  process.env.OS_ENGINE_FFMPEG = finto;
  try {
    const uscita = path.join(dir, 'video.mp4');
    await assert.rejects(
      renderVideo({ ingresso: SCENE, composizione: 'MarchioMosso', uscita, publicDir: pubVuota(), schede: 4 }),
      /^Error: Fotogramma \d+ di "MarchioMosso": FFmpeg \(media del mosso\) non riuscito, codice 1:\nmedia rotta di prova$/,
    );
    assert.deepEqual(fs.readdirSync(dir), ['ffmpeg-finto'], 'video o parziali rimasti');
    assert.deepEqual(processiAttivi(dir), [], 'processi del render ancora vivi');
  } finally {
    if (prima === undefined) delete process.env.OS_ENGINE_FFMPEG;
    else process.env.OS_ENGINE_FFMPEG = prima;
    cancella(dir);
  }
});

test('video col mosso: interruzione senza FFmpeg rimasti', { skip: process.platform === 'win32' && 'su Windows non ci sono i segnali: vedi "kill brusco"' }, async () => {
  const dir = temporanea('interruzione-mosso');
  try {
    const figlio = spawn(process.execPath, [RIGA_DI_COMANDO, SCENE, 'MarchioMosso', path.join(dir, 'mosso.mp4'), '--avanzamento', 'json', '--schede', '4'], {
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    const uscito = new Promise((r) => figlio.on('exit', (codice, segnale) => r({ codice, segnale })));
    // al terzo avanzamento i fotogrammi col mosso sono già in corso
    await new Promise((risolvi) => {
      let righe = 0;
      figlio.stdout.on('data', (d) => {
        righe += String(d).split('\n').filter(Boolean).length;
        if (righe >= 3) risolvi();
      });
      uscito.then(risolvi);
    });
    figlio.kill('SIGINT');
    await uscito;
    const ffmpegMosso = () => processiAttivi('tmix=frames').filter((p) => /ffmpeg/i.test(p.comando.split(' ')[0]));
    assert.ok(await attendi(() => ffmpegMosso().length === 0, 5000), `FFmpeg della media del mosso ancora vivi: ${JSON.stringify(ffmpegMosso())}`);
  } finally {
    cancella(dir);
  }
});

// Avvia la riga di comando su paper e risolve alla prima riga di avanzamento JSON (Chrome avviato, schede pronte).
function avviaRigaDiComando(uscita, ...altri) {
  const figlio = spawn(process.execPath, [RIGA_DI_COMANDO, SHOTCRAFT, 'paper', uscita, '--avanzamento', 'json', '--schede', '1', ...altri], {
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let err = '';
  figlio.stderr.on('data', (d) => { err += d; });
  const uscito = new Promise((r) => figlio.on('exit', (codice, segnale) => r({ codice, segnale, err })));
  const primaRiga = new Promise((risolvi, rifiuta) => {
    let out = '';
    figlio.stdout.on('data', (d) => {
      out += d;
      if (out.includes('\n')) risolvi(JSON.parse(out.split('\n')[0]));
    });
    uscito.then((u) => rifiuta(new Error(`riga di comando uscita prima dell'avanzamento: ${JSON.stringify(u)}`)));
  });
  return { figlio, primaRiga, uscito };
}

const profiloDi = (pid) => path.join(os.tmpdir(), 'os-engine', 'profili', `${pid}-`);

test('interruzione', { skip: process.platform === 'win32' && 'su Windows non ci sono i segnali: vedi "kill brusco"' }, async () => {
  const dir = temporanea('interruzione');
  try {
    const uscita = path.join(dir, 'paper.mp4');
    const { figlio, primaRiga, uscito } = avviaRigaDiComando(uscita);
    const riga = await primaRiga;
    assert.equal(riga.tipo, 'avanzamento');
    assert.ok(processiAttivi(profiloDi(figlio.pid)).length > 0, 'Chrome della riga di comando non trovato');
    figlio.kill('SIGINT');
    const { codice, segnale, err } = await uscito;
    assert.ok(codice !== 0 || segnale, `codice d'uscita ${codice}`);
    assert.match(err, /interrott/i);
    assert.ok(await attendi(() => processiAttivi(profiloDi(figlio.pid)).length === 0, 5000), 'Chrome ancora vivo');
    assert.deepEqual(fs.readdirSync(dir), [], 'restano file in uscita');
  } finally {
    cancella(dir);
  }
});

test('interruzione durante il caricamento della pagina', { skip: process.platform === 'win32' && 'su Windows non ci sono i segnali' }, async () => {
  const dir = temporanea('interruzione-caricamento');
  try {
    const pub = path.join(dir, 'public');
    fs.mkdirSync(pub);
    const uscita = path.join(dir, 'video.mp4');
    // MaiPronta non arriva mai a window.__pronto: il render resta nell'attesa della pagina (fino a 60 s)
    const figlio = spawn(process.execPath, [RIGA_DI_COMANDO, SCENE, 'MaiPronta', uscita, '--public-dir', pub, '--avanzamento', 'json'], {
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let err = '';
    figlio.stderr.on('data', (d) => { err += d; });
    const uscito = new Promise((r) => figlio.on('exit', (codice, segnale) => r({ codice, segnale })));
    assert.ok(await attendi(() => processiAttivi(profiloDi(figlio.pid)).length > 0, 30000, 100), 'Chrome della riga di comando non avviato');
    await new Promise((r) => setTimeout(r, 1000)); // schede aperte, pagina in caricamento
    const segnale = Date.now();
    figlio.kill('SIGINT');
    const { codice } = await uscito;
    const secondi = (Date.now() - segnale) / 1000;
    assert.ok(secondi < 10, `uscita ${secondi.toFixed(1)} s dopo SIGINT`);
    assert.notEqual(codice, 0);
    assert.match(err, /interrott/i);
    assert.ok(await attendi(() => processiAttivi(profiloDi(figlio.pid)).length === 0, 5000), 'Chrome ancora vivo');
    assert.deepEqual(fs.readdirSync(dir), ['public'], 'restano file in uscita');
  } finally {
    cancella(dir);
  }
});

test('kill brusco: il render successivo chiude il Chrome rimasto', async () => {
  const dir = temporanea('kill');
  try {
    const { figlio, primaRiga, uscito } = avviaRigaDiComando(path.join(dir, 'paper.mp4'));
    await primaRiga;
    figlio.kill('SIGKILL');
    await uscito;
    // Su Mac il Chrome sopravvive alla riga di comando; su Windows libuv lo mette in un job object e muore con lei,
    // ma il profilo e la cartella temporanea del render restano.
    if (process.platform === 'darwin') assert.ok(processiAttivi(profiloDi(figlio.pid)).length > 0, 'dopo il kill il Chrome doveva restare vivo');
    const resti = (cartella) => {
      try {
        return fs.readdirSync(path.join(os.tmpdir(), 'os-engine', cartella)).filter((n) => n.startsWith(`${figlio.pid}-`));
      } catch {
        return [];
      }
    };
    assert.ok(resti('render').length > 0, 'cartella temporanea della riga di comando non trovata');
    const pub = path.join(dir, 'public');
    fs.mkdirSync(pub);
    await renderFotogrammi({ ingresso: SHOTCRAFT, composizione: 'paper', fotogrammi: [0], cartella: path.join(dir, 'f'), publicDir: pub });
    assert.ok(await attendi(() => processiAttivi(profiloDi(figlio.pid)).length === 0, 5000), 'il Chrome rimasto non è stato chiuso');
    assert.deepEqual(resti('profili'), [], 'profilo orfano non cancellato');
    assert.deepEqual(resti('render'), [], 'cartella temporanea orfana non cancellata');
  } finally {
    cancella(dir);
  }
});

// Cartella orfana di un render morto in cui il collegamento public/ non si può togliere (qui una cartella vera, che
// unlink rifiuta): la pulizia non deve cancellarla ricorsivamente, perché attraverserebbe la cartella collegata.
test('cartella orfana con il collegamento public/ che non si toglie', async () => {
  const morto = spawn(process.execPath, ['-e', '']);
  await new Promise((r) => morto.on('exit', r));
  const orfana = path.join(os.tmpdir(), 'os-engine', 'render', `${morto.pid}-1`);
  const dentro = path.join(orfana, 'pagina', 'public', 'del-corso.txt');
  const dir = temporanea('orfana');
  try {
    fs.mkdirSync(path.dirname(dentro), { recursive: true });
    fs.writeFileSync(dentro, 'non cancellare');
    const pub = path.join(dir, 'public');
    fs.mkdirSync(pub);
    await renderFotogrammi({ ingresso: SCENE, composizione: 'Errore', fotogrammi: [0], cartella: path.join(dir, 'f'), publicDir: pub });
    assert.equal(fs.readFileSync(dentro, 'utf8'), 'non cancellare');
  } finally {
    cancella(orfana);
    cancella(dir);
  }
});

test('riga di comando: --frame e --avanzamento json', async () => {
  const dir = temporanea('riga');
  try {
    const uscita = path.join(dir, 'fotogrammi');
    const pub = path.join(dir, 'public');
    fs.mkdirSync(pub);
    const out = execFileSync(process.execPath, [RIGA_DI_COMANDO, SHOTCRAFT, 'paper', uscita, '--frame', '3,7', '--scala', '0.5', '--avanzamento', 'json', '--public-dir', pub, '--attesa', '600'], {
      encoding: 'utf8',
    });
    const righe = out.trim().split('\n').map((r) => JSON.parse(r));
    const ultima = righe.filter((r) => r.tipo === 'avanzamento').at(-1);
    assert.deepEqual(
      { tipo: ultima.tipo, scena: ultima.scena, fatti: ultima.fatti, totale: ultima.totale, percentuale: ultima.percentuale },
      { tipo: 'avanzamento', scena: 'paper', fatti: 2, totale: 2, percentuale: 100 },
    );
    assert.deepEqual(fs.readdirSync(uscita).sort(), ['f00003.png', 'f00007.png']);
    const img = decodificaPng(fs.readFileSync(path.join(uscita, 'f00003.png')));
    assert.deepEqual([img.w, img.h], [960, 540]);
  } finally {
    cancella(dir);
  }
});

// Tempi dei video completi (passo 5 del Task 6): solo nell'esecuzione pesante.
test('tempi dei video completi', { skip: PESANTI }, async (t) => {
  const dir = temporanea('tempi');
  const pub = pubVuota();
  try {
    for (const scena of ['paper', 'icone', 'drone']) {
      const r = await renderVideo({ ingresso: SHOTCRAFT, composizione: scena, uscita: path.join(dir, `${scena}.mp4`), publicDir: pub });
      const riga = `TEMPO ${scena} (${piattaforma()}, ${os.cpus().length} CPU): ${r.fotogrammi} fotogrammi in ${r.secondi.toFixed(1)} s`;
      t.diagnostic(riga);
      console.log(riga);
    }
  } finally {
    cancella(dir);
    cancella(pub);
  }
});

// ---------- Video per pezzi con cache ----------
const P = [{ da: 0, a: 50, impronta: 'a' }, { da: 50, a: 100, impronta: 'b' }, { da: 100, a: 150, impronta: 'c' }];

// Pacchetti (fotogrammi codificati) del flusso video.
function contaPacchetti(file) {
  const out = execFileSync(percorsoFfprobe(), ['-v', 'error', '-select_streams', 'v:0', '-count_packets', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', file]);
  return Number(out.toString().trim());
}

// Tempi (s) dei fotogrammi chiave del flusso video (parseFloat: le righe dei fotogrammi finiscono con una virgola).
function chiavi(file) {
  const out = execFileSync(percorsoFfprobe(), ['-v', 'error', '-select_streams', 'v:0', '-skip_frame', 'nokey', '-show_entries', 'frame=pts_time', '-of', 'csv=p=0', file]);
  return out.toString().split(/\r?\n/).filter(Boolean).map(parseFloat);
}

// Tempi (s) di tutti i pacchetti video, in ordine di presentazione.
function tempiPacchetti(file) {
  const out = execFileSync(percorsoFfprobe(), ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'packet=pts_time', '-of', 'csv=p=0', file]);
  return out.toString().split(/\r?\n/).filter(Boolean).map(parseFloat).sort((a, b) => a - b);
}

const fileCache = (cache, est) => fs.readdirSync(cache).filter((n) => n.endsWith(est));

test('pezzi: video come il render intero', async (t) => {
  const cache = temporanea('cache');
  const { dir, uscita, r } = await renderQuadro('MarchioAudio', { pezzi: P, cache });
  try {
    assert.deepEqual(r.pezzi, { riusati: 0, rifatti: 3 });
    controllaVideoMarchio(t, uscita, 'MarchioAudio a pezzi');
    assert.equal(contaPacchetti(uscita), 150);
    const flussi = sonda(uscita);
    const video = flussi.find((s) => s.codec_type === 'video');
    const audio = flussi.find((s) => s.codec_type === 'audio');
    assert.ok(Math.abs(Number(video.duration) - 5) <= 0.05, `durata video ${video.duration}`);
    assert.ok(audio, `audio mancante: ${JSON.stringify(flussi)}`);
    assert.ok(Math.abs(Number(audio.duration) - 5) <= 0.1, `durata audio ${audio.duration}`);
    const k = chiavi(uscita);
    t.diagnostic(`fotogrammi chiave: ${k.join(', ')}`);
    for (const f of [0, 50, 100]) assert.ok(k.some((s) => Math.abs(s - f / 30) < 0.005), `nessun fotogramma chiave al fotogramma ${f}: ${k.join(', ')}`);
    // tempi continui, senza doppioni né salti alle giunzioni
    const tempi = tempiPacchetti(uscita);
    tempi.forEach((s, i) => assert.ok(Math.abs(s - tempi[0] - i / 30) < 0.002, `pacchetto ${i} a ${s} s (atteso ${tempi[0] + i / 30})`));
    assert.deepEqual(fs.readdirSync(dir).sort(), ['public', 'video.mp4']);
  } finally {
    cancella(dir);
    cancella(cache);
  }
});

test('pezzi: secondo render riusa tutto, audio compreso', async () => {
  const cache = temporanea('cache');
  const primo = await renderQuadro('MarchioAudio', { pezzi: P, cache });
  cancella(primo.dir);
  const { dir, uscita, r, avanzamenti } = await renderQuadro('MarchioAudio', { pezzi: P, cache });
  try {
    assert.deepEqual(r.pezzi, { riusati: 3, rifatti: 0 });
    const ultimo = avanzamenti.at(-1);
    assert.equal(ultimo.totale, 0);
    assert.equal(ultimo.percentuale, 100);
    assert.equal(contaPacchetti(uscita), 150);
    const audio = sonda(uscita).find((s) => s.codec_type === 'audio');
    assert.ok(audio, 'audio mancante');
    assert.ok(Math.abs(Number(audio.duration) - 5) <= 0.1, `durata audio ${audio.duration}`);
  } finally {
    cancella(dir);
    cancella(cache);
  }
});

test('pezzi: impronta cambiata → solo quel pezzo', async () => {
  const cache = temporanea('cache');
  const primo = await renderQuadro('MarchioAudio', { pezzi: P, cache });
  cancella(primo.dir);
  const P2 = P.map((p, i) => (i === 1 ? { ...p, impronta: 'b2' } : p));
  const { dir, uscita, r } = await renderQuadro('MarchioAudio', { pezzi: P2, cache });
  try {
    assert.deepEqual(r.pezzi, { riusati: 2, rifatti: 1 });
    assert.equal(contaPacchetti(uscita), 150);
    assert.equal(fileCache(cache, '.mp4').length, 3, fs.readdirSync(cache).join(', '));
    assert.equal(fileCache(cache, '.json').length, 3, fs.readdirSync(cache).join(', '));
  } finally {
    cancella(dir);
    cancella(cache);
  }
});

// Il concat -c copy tiene i parametri (SPS/PPS) del primo pezzo: un pezzo in cache codificato diversamente (encoder
// software al posto di quello hardware, aggiornamento del sistema) darebbe un tratto di video rovinato senza avvisi.
// Qui un pezzo in cache è ricodificato a metà risoluzione, con lo stesso numero di fotogrammi.
test('pezzi: pezzo in cache con parametri del flusso diversi → errore chiaro, nessun video', async () => {
  const cache = temporanea('cache');
  const primo = await renderQuadro('MarchioAudio', { pezzi: P, cache });
  cancella(primo.dir);
  const pezzo = path.join(cache, fileCache(cache, '.mp4').sort()[0]);
  const altro = path.join(cache, 'altro.mp4');
  ffmpeg(['-i', pezzo, '-vf', 'scale=trunc(iw/4)*2:trunc(ih/4)*2', ...codificatoreH264(30), ...ETICHETTE_BT709, '-pix_fmt', 'yuv420p', altro]);
  assert.equal(contaPacchetti(altro), 50);
  fs.renameSync(altro, pezzo);
  const dir = temporanea('pezzi-flusso');
  try {
    const pub = path.join(dir, 'public');
    fs.mkdirSync(pub);
    ffmpeg(['-f', 'lavfi', '-i', 'sine=frequency=440:duration=2', path.join(pub, 'tono.wav')]);
    await assert.rejects(
      renderVideo({ ingresso: SCENE, composizione: 'MarchioAudio', uscita: path.join(dir, 'video.mp4'), publicDir: pub, pezzi: P, cache }),
      { message: /^Pezzo \d+-\d+: parametri del flusso video diversi.*width/s },
    );
    assert.deepEqual(fs.readdirSync(dir), ['public'], 'file rimasti in uscita');
  } finally {
    cancella(dir);
    cancella(cache);
  }
});

test('pezzi: errori prima di Chrome', async () => {
  const cache = temporanea('cache');
  const dir = temporanea('pezzi-errori');
  try {
    const uscita = path.join(dir, 'video.mp4');
    const base = { ingresso: SCENE, composizione: 'MarchioAudio', uscita, publicDir: dir };
    const buco = [P[0], { da: 60, a: 150, impronta: 'b' }];
    await assert.rejects(renderVideo({ ...base, pezzi: buco, cache }), { message: /^pezzi: / });
    await assert.rejects(renderVideo({ ...base, pezzi: P }), { message: /vanno dati insieme/ });
    await assert.rejects(renderVideo({ ...base, cache }), { message: /vanno dati insieme/ });
    // la durata si conosce solo dalla pagina: questo arriva dopo l'avvio di Chrome, ma prima di ogni fotogramma
    const corto = [P[0], P[1], { da: 100, a: 140, impronta: 'c' }];
    await assert.rejects(renderVideo({ ...base, pezzi: corto, cache }), { message: /^pezzi: / });
    assert.deepEqual(fs.readdirSync(dir), [], 'file rimasti in uscita');
    assert.deepEqual(fs.readdirSync(cache), [], 'file rimasti nella cache (blocco compreso)');
  } finally {
    cancella(cache);
    cancella(dir);
  }
});

test('pezzi: cache in uso', async () => {
  const cache = temporanea('cache');
  const dir = temporanea('pezzi-uso');
  try {
    fs.writeFileSync(path.join(cache, '.blocco'), JSON.stringify({ pid: process.pid }));
    await assert.rejects(
      renderVideo({ ingresso: SCENE, composizione: 'MarchioAudio', uscita: path.join(dir, 'video.mp4'), publicDir: dir, pezzi: P, cache }),
      { message: /in uso da un altro render/ },
    );
    assert.ok(fs.existsSync(path.join(cache, '.blocco')), 'il blocco di un altro render non va tolto');
  } finally {
    cancella(cache);
    cancella(dir);
  }
});

test('pezzi: interruzione senza pezzi incompleti', { skip: process.platform === 'win32' && 'su Windows non ci sono i segnali: vedi "kill brusco"' }, async () => {
  const dir = temporanea('interruzione-pezzi');
  const cache = path.join(dir, 'cache');
  try {
    const pub = path.join(dir, 'public');
    fs.mkdirSync(pub);
    ffmpeg(['-f', 'lavfi', '-i', 'sine=frequency=440:duration=2', path.join(pub, 'tono.wav')]);
    const filePezzi = path.join(dir, 'pezzi.json');
    fs.writeFileSync(filePezzi, JSON.stringify(P));
    const figlio = spawn(process.execPath, [RIGA_DI_COMANDO, SCENE, 'MarchioAudio', path.join(dir, 'video.mp4'), '--public-dir', pub,
      '--pezzi', filePezzi, '--cache', cache, '--avanzamento', 'json', '--schede', '1'], { stdio: ['ignore', 'pipe', 'pipe'] });
    let err = '';
    figlio.stderr.on('data', (d) => { err += d; });
    const uscito = new Promise((r) => figlio.on('exit', (codice, segnale) => r({ codice, segnale })));
    await new Promise((risolvi) => {
      let righe = 0;
      figlio.stdout.on('data', (d) => {
        righe += String(d).split('\n').filter(Boolean).length;
        if (righe >= 2) risolvi();
      });
      uscito.then(risolvi);
    });
    // FFmpeg crea il file del pezzo solo dopo i primi fotogrammi: si interrompe quando c'è, cioè a pezzo in corso
    const inCorso = () => {
      try {
        return fs.readdirSync(cache).some((n) => n.endsWith('.parziale.mp4'));
      } catch {
        return false;
      }
    };
    const aMeta = await attendi(inCorso, 20000, 20);
    figlio.kill('SIGINT');
    const { codice } = await uscito;
    assert.notEqual(codice, 0, `la riga di comando è finita prima dell'interruzione: ${err}`);
    assert.ok(aMeta, 'nessun pezzo in corso da interrompere');
    const nomi = fs.readdirSync(cache);
    assert.deepEqual(nomi.filter((n) => n.includes('.parziale')), [], `pezzi incompleti rimasti: ${nomi.join(', ')}`);
    assert.ok(!nomi.includes('.blocco'), 'blocco rimasto dopo l\'interruzione');
    for (const n of fileCache(cache, '.mp4')) {
      assert.ok(nomi.includes(n.replace(/\.mp4$/, '.json')), `${n} senza le sue tracce`);
      assert.equal(contaPacchetti(path.join(cache, n)), 50, n);
    }
    assert.ok(!fs.existsSync(path.join(dir, 'video.mp4')), 'video scritto nonostante l\'interruzione');
    const r = await renderVideo({ ingresso: SCENE, composizione: 'MarchioAudio', uscita: path.join(dir, 'video.mp4'), publicDir: pub, pezzi: P, cache });
    assert.equal(contaPacchetti(path.join(dir, 'video.mp4')), 150);
    assert.equal(r.pezzi.riusati + r.pezzi.rifatti, 3);
  } finally {
    cancella(dir);
  }
});

test('pezzi: riga di comando, file dei pezzi non valido', () => {
  const dir = temporanea('pezzi-riga');
  try {
    const uscita = path.join(dir, 'video.mp4');
    const prova = (contenuto, ...altri) => {
      const file = path.join(dir, 'pezzi.json');
      fs.writeFileSync(file, contenuto);
      return spawnSync(process.execPath, [RIGA_DI_COMANDO, SCENE, 'MarchioAudio', uscita, '--pezzi', file, ...altri], { encoding: 'utf8' });
    };
    const nonJson = prova('{ non è json', '--cache', path.join(dir, 'cache'));
    assert.equal(nonJson.status, 2);
    assert.match(nonJson.stderr, /--pezzi: .* non è JSON valido/);
    const nonElenco = prova('{"da": 0}', '--cache', path.join(dir, 'cache'));
    assert.equal(nonElenco.status, 2);
    assert.match(nonElenco.stderr, /--pezzi: .* deve contenere un elenco/);
    const senzaCache = prova(JSON.stringify(P));
    assert.equal(senzaCache.status, 2);
    assert.match(senzaCache.stderr, /--pezzi e --cache vanno dati insieme/);
    assert.deepEqual(fs.readdirSync(dir), ['pezzi.json']);
  } finally {
    cancella(dir);
  }
});

// Le misure per fotogramma della riga di comando si dividono per i fotogrammi disegnati, non per tutti.
test('pezzi: riga di comando, misure per fotogramma sui soli fotogrammi disegnati', () => {
  const dir = temporanea('pezzi-misure');
  try {
    const pub = path.join(dir, 'public');
    fs.mkdirSync(pub);
    ffmpeg(['-f', 'lavfi', '-i', 'sine=frequency=440:duration=2', path.join(pub, 'tono.wav')]);
    const file = path.join(dir, 'pezzi.json');
    const lancia = (pezzi) => {
      fs.writeFileSync(file, JSON.stringify(pezzi));
      const r = spawnSync(process.execPath, [RIGA_DI_COMANDO, SCENE, 'MarchioAudio', path.join(dir, 'video.mp4'), '--public-dir', pub,
        '--pezzi', file, '--cache', path.join(dir, 'cache')], { encoding: 'utf8' });
      assert.equal(r.status, 0, r.stderr);
      return r.stderr;
    };
    assert.match(lancia(P), /per fotogramma disegnato \(150 di 150\), somma sulle schede \(ms\): disegno \d+ · screenshot \d+/);
    assert.match(lancia(P.map((p, i) => (i === 1 ? { ...p, impronta: 'b2' } : p))), /per fotogramma disegnato \(50 di 150\), somma sulle schede/);
    const pieno = lancia(P.map((p, i) => (i === 1 ? { ...p, impronta: 'b2' } : p)));
    assert.match(pieno, /nessun fotogramma disegnato: tutti i pezzi in cache/);
    assert.doesNotMatch(pieno, /NaN|Infinity/);
  } finally {
    cancella(dir);
  }
});

// Ampiezza massima (0-32767) dell'audio del file tra `da` e `a` secondi, mono s16.
function piccoAudio(file, da, a) {
  const pcm = ffmpeg(['-ss', String(da), '-t', String(a - da), '-i', file, '-vn', '-ac', '1', '-ar', '8000', '-f', 's16le', '-']);
  let picco = 0;
  for (let i = 0; i + 1 < pcm.length; i += 2) picco = Math.max(picco, Math.abs(pcm.readInt16LE(i)));
  return picco;
}

// AudioTardivo: la traccia inizia al fotogramma 70 (secondo pezzo) ma si disegna solo dal 100 (terzo pezzo).
// Nel render intero il tono (2 s) suona da 70/30 = 2,33 s a 4,33 s: il video a pezzi deve averlo uguale.
// Si confronta il profilo (silenzio prima e dopo, suono in mezzo) e non i campioni: l'AAC non è deterministico
// tra due codifiche, il punto d'inizio sì (un tono dove non c'è dà un picco di migliaia, il silenzio 0).
test('pezzi: traccia audio disegnata in un pezzo dopo quello del suo inizio', async (t) => {
  const cache = temporanea('cache');
  const finestre = [[0.2, 2.2], [2.5, 4.2], [4.5, 4.9]];
  const profilo = (uscita) => finestre.map(([da, a]) => piccoAudio(uscita, da, a));
  const controlla = (uscita, nome) => {
    const audio = sonda(uscita).find((s) => s.codec_type === 'audio');
    assert.ok(audio, `${nome}: audio mancante`);
    assert.ok(Math.abs(Number(audio.duration) - 5) <= 0.1, `${nome}: durata audio ${audio.duration}`);
    const [prima, durante, dopo] = profilo(uscita);
    t.diagnostic(`${nome}: picchi ${prima} / ${durante} / ${dopo}`);
    assert.ok(prima < 100 && dopo < 100, `${nome}: suono fuori dal tono (${prima}, ${dopo})`);
    assert.ok(durante > 3000, `${nome}: tono assente tra 2,5 e 4,2 s (picco ${durante})`);
  };
  const intero = await renderQuadro('AudioTardivo');
  try {
    controlla(intero.uscita, 'render intero');
  } finally {
    cancella(intero.dir);
  }
  const passi = [
    ['cache vuota', P, { riusati: 0, rifatti: 3 }],
    ['tutto in cache', P, { riusati: 3, rifatti: 0 }],
    ['pezzo di mezzo cambiato', P.map((p, i) => (i === 1 ? { ...p, impronta: 'b2' } : p)), { riusati: 2, rifatti: 1 }],
  ];
  try {
    for (const [nome, pezzi, atteso] of passi) {
      const { dir, uscita, r } = await renderQuadro('AudioTardivo', { pezzi, cache });
      try {
        assert.deepEqual(r.pezzi, atteso, nome);
        controlla(uscita, nome);
      } finally {
        cancella(dir);
      }
    }
  } finally {
    cancella(cache);
  }
});
