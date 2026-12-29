// Cattura nel canvas (render/cattura-canvas.mjs): prima le funzioni pure, poi video veri con il Chrome installato.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  adattaAlCanvas, codificaFedele, confrontaDisegni, dividiInBlocchi, fotogrammiDiControllo, intestazioni, livelloH264, modoCattura, percorsoChromeCanvas, quantizzatore,
} from '../render/cattura-canvas.mjs';
import { percorsoChrome } from '../render/chrome.mjs';
import { ffmpeg, percorsoFfprobe } from '../render/ffmpeg.mjs';
import { renderVideo } from '../render/render.mjs';

const SCENE = path.resolve('test/scene/Render.tsx');

// ---------- Funzioni pure ----------
test('modoCattura: gli screenshot sono il predefinito', () => {
  assert.equal(modoCattura(undefined), 'screenshot');
  assert.equal(modoCattura(''), 'screenshot');
  assert.equal(modoCattura('canvas'), 'canvas');
  assert.throws(() => modoCattura('video'), /cattura.*"screenshot" o "canvas"/);
});

test('adattaAlCanvas: Chrome dalla 157 in poi', () => {
  assert.equal(adattaAlCanvas('Chrome/159.0.8154.113'), true);
  assert.equal(adattaAlCanvas('HeadlessChrome/157.0.1.2'), true);
  assert.equal(adattaAlCanvas('HeadlessChrome/149.0.7790.0'), false);
  assert.equal(adattaAlCanvas('Firefox/200'), false);
});

test('dividiInBlocchi: blocchi di 2 s contigui, l\'ultimo più corto', () => {
  assert.deepEqual(dividiInBlocchi(0, 150, 30), [{ da: 0, a: 60 }, { da: 60, a: 120 }, { da: 120, a: 150 }]);
  assert.deepEqual(dividiInBlocchi(50, 100, 30), [{ da: 50, a: 100 }]);
  assert.deepEqual(dividiInBlocchi(0, 1, 30), [{ da: 0, a: 1 }]);
});

test('dividiInBlocchi: col mosso blocchi più corti, perché lavorino tutte le schede', () => {
  const blocchi = dividiInBlocchi(0, 300, 30, { mosso: true, schede: 8 });
  assert.equal(blocchi.length, 16); // due giri per scheda
  assert.equal(blocchi.at(-1).a, 300);
  assert.equal(dividiInBlocchi(0, 48, 30, { mosso: true, schede: 8 })[0].a, 8); // mai sotto gli 8 fotogrammi
  assert.equal(dividiInBlocchi(0, 9000, 30, { mosso: true, schede: 8 })[0].a, 60); // video lungo: i soliti 2 s
});

test('livelloH264: il più basso che regge dimensioni e fps', () => {
  assert.equal(livelloH264(1920, 1080, 30), '28'); // 4.0
  assert.equal(livelloH264(1920, 1080, 60), '2a'); // 4.2
  assert.equal(livelloH264(3840, 2160, 30), '33'); // 5.1
  assert.throws(() => livelloH264(16000, 9000, 60), /troppo grande/);
});

test('fotogrammiDiControllo: almeno 6, uno ogni 10 s, mai più di 120, dentro i tratti da disegnare', () => {
  const corti = fotogrammiDiControllo([{ da: 0, a: 300 }], 30);
  assert.equal(corti.length, 6);
  assert.equal(fotogrammiDiControllo([{ da: 0, a: 9000 }], 30).length, 30);
  assert.equal(fotogrammiDiControllo([{ da: 0, a: 108000 }], 30).length, 120);
  const tratti = [{ da: 100, a: 110 }, { da: 500, a: 700 }];
  for (const f of fotogrammiDiControllo(tratti, 30)) assert.ok((f >= 100 && f < 110) || (f >= 500 && f < 700), `fotogramma ${f}`);
  assert.deepEqual(fotogrammiDiControllo([{ da: 7, a: 9 }], 30), [7, 8]); // senza doppioni
  assert.deepEqual(fotogrammiDiControllo([], 30), []);
});

// Immagine di prova 160×90 grigia (200) con un riquadro di `colore`.
function grigia(x = 0, y = 0, w = 0, h = 0, colore = 0) {
  const b = Buffer.alloc(160 * 90 * 3, 200);
  for (let r = y; r < y + h; r++) for (let c = x; c < x + w; c++) b.fill(colore, (r * 160 + c) * 3, (r * 160 + c) * 3 + 3);
  return b;
}
test('confrontaDisegni: accetta il testo più nitido, non i pezzi mancanti', () => {
  assert.deepEqual(confrontaDisegni(grigia(), grigia()), { dettaglio: 0, zona: 0, uguali: true });
  // punti isolati a ±26, come il testo in prospettiva più nitido nel canvas: nella zona si compensano
  const nitido = grigia();
  for (let i = 0; i < nitido.length; i += 3) nitido.fill((i / 3) % 2 ? 226 : 174, i, i + 3);
  assert.deepEqual(confrontaDisegni(nitido, grigia()), { dettaglio: 26, zona: 0, uguali: true });
  // riempimento chiaro mancante su un'area larga: poco in ogni punto, ma tutto dalla stessa parte
  assert.deepEqual(confrontaDisegni(grigia(40, 20, 30, 20, 178), grigia()), { dettaglio: 22, zona: 22, uguali: false });
  // etichetta piccola mancante
  assert.deepEqual(confrontaDisegni(grigia(41, 21, 2, 1, 160), grigia()), { dettaglio: 40, zona: 5, uguali: false });
  assert.throws(() => confrontaDisegni(grigia(), Buffer.alloc(3)), /dimensioni diverse/);
});

test('codificaFedele: accetta la compressione di una dissolvenza, non colori o pezzi sbagliati', () => {
  const buono = { dettaglio: 12, zona: 4 };
  const dissolvenza = { dettaglio: 43, zona: 13 }; // promo, fotogramma 3538: solo compressione
  const buoni = (n) => Array.from({ length: n }, () => buono);
  assert.equal(codificaFedele([]), true);
  assert.equal(codificaFedele([...buoni(16), dissolvenza]), true);
  assert.equal(codificaFedele([...buoni(38), { dettaglio: 125, zona: 12 }]), false); // attestato: retro della carta
  assert.equal(codificaFedele([...buoni(38), { dettaglio: 20, zona: 24 }]), false); // Windows, gamma sbagliata
  assert.equal(codificaFedele([...buoni(20), ...Array(19).fill({ dettaglio: 33, zona: 15 })]), false); // errore leggero ma ovunque
  assert.equal(codificaFedele([dissolvenza, dissolvenza, dissolvenza, buono, buono, buono]), false);
});

test('quantizzatore: qualità costante su Windows, bitrate sul Mac, o il valore dato', () => {
  assert.equal(quantizzatore('', 'darwin'), null);
  assert.ok(quantizzatore('', 'win32') > 0);
  assert.equal(quantizzatore('24', 'darwin'), 24);
  assert.throws(() => quantizzatore('0'), /da 1 a 51/);
  assert.throws(() => quantizzatore('alta'), /da 1 a 51/);
});

test('intestazioni: SPS e PPS del flusso, il resto no', () => {
  const sps = [0, 0, 0, 1, 0x67, 1, 2, 3];
  const pps = [0, 0, 1, 0x68, 9];
  const idr = [0, 0, 1, 0x65, 7, 7, 7];
  assert.equal(intestazioni(Buffer.from([...sps, ...pps, ...idr])), '67010203 6809');
  assert.equal(intestazioni(Buffer.from([...sps, ...pps, ...idr])), intestazioni(Buffer.from([...sps, ...pps, 0, 0, 1, 0x65, 1])));
  // un secondo fotogramma chiave nel blocco ripete gli stessi parametri: non è un flusso diverso (corso elite, 28/12/2026)
  assert.equal(intestazioni(Buffer.from([...sps, ...pps, ...idr, ...sps, ...pps, ...idr])), '67010203 6809');
  assert.notEqual(intestazioni(Buffer.from([...sps, ...pps, ...idr, 0, 0, 1, 0x67, 5])), '67010203 6809');
});

// ---------- Video veri ----------
const temporanea = (nome) => fs.mkdtempSync(path.join(os.tmpdir(), `os-engine-${nome}-`));
const cancella = (dir) => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
const chromeCanvas = percorsoChromeCanvas();
const SENZA_CHROME = !chromeCanvas && 'nessun Google Chrome installato su questo computer';

async function rendi(composizione, opzioni = {}) {
  const dir = temporanea('canvas');
  const pub = path.join(dir, 'public');
  fs.mkdirSync(pub);
  ffmpeg(['-f', 'lavfi', '-i', 'sine=frequency=440:duration=10', path.join(pub, 'tono.wav')]);
  const uscita = path.join(dir, 'video.mp4');
  const avanzamenti = [];
  try {
    const r = await renderVideo({
      ingresso: SCENE, composizione, uscita, publicDir: pub, cattura: 'canvas', ...opzioni,
      suAvanzamento: (a) => { avanzamenti.push(a); opzioni.suAvanzamento?.(a); },
    });
    return { dir, uscita, r, avanzamenti };
  } catch (e) {
    cancella(dir);
    throw e;
  }
}
const nelCanvas = (r) => assert.equal(r.cattura.metodo, 'canvas', `tornato agli screenshot: ${r.cattura.motivo}`);
const flussi = (file) => JSON.parse(execFileSync(percorsoFfprobe(), ['-v', 'error', '-count_packets', '-show_entries',
  'stream=codec_type,width,height,duration,nb_read_packets,has_b_frames,r_frame_rate,color_space,color_primaries,color_transfer,color_range', '-of', 'json', file]).toString()).streams;

// Colore al centro di ogni fotogramma, decodificato in BT.709 come un lettore.
function centri(file, w, h) {
  const px = ffmpeg(['-i', file, '-vf', `crop=16:16:${w / 2 - 8}:${h / 2 - 8},scale=1:1:flags=area:in_color_matrix=bt709:in_range=tv,format=rgb24`, '-f', 'rawvideo', '-']);
  return Array.from({ length: px.length / 3 }, (_, i) => [...px.subarray(i * 3, i * 3 + 3)]);
}
const lontano = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));

test('canvas: ogni fotogramma al suo posto, audio e tempi giusti', { skip: SENZA_CHROME }, async (t) => {
  const { dir, uscita, r, avanzamenti } = await rendi('ConAudio', { mbit: 4 });
  try {
    nelCanvas(r);
    t.diagnostic(JSON.stringify(r.cattura));
    const video = flussi(uscita).find((s) => s.codec_type === 'video');
    assert.equal(Number(video.nb_read_packets), 60);
    assert.equal(video.r_frame_rate, '30/1');
    assert.ok(Math.abs(Number(video.duration) - 2) < 0.01, `durata ${video.duration}`);
    assert.ok(flussi(uscita).some((s) => s.codec_type === 'audio'), 'audio mancante');
    centri(uscita, 320, 180).forEach((c, f) => assert.ok(lontano(c, [(f * 4) % 256, 80, 160]) <= 4, `fotogramma ${f}: ${c}`));
    assert.equal(avanzamenti.at(-1).fatti, 60);
    assert.deepEqual(fs.readdirSync(dir).sort(), ['public', 'video.mp4']);
  } finally {
    cancella(dir);
  }
});

test('canvas: colori e etichette BT.709', { skip: SENZA_CHROME }, async (t) => {
  const { dir, uscita, r } = await rendi('Marchio');
  try {
    nelCanvas(r);
    const [v] = flussi(uscita);
    assert.deepEqual([v.color_space, v.color_primaries, v.color_transfer, v.color_range], ['bt709', 'bt709', 'bt709', 'tv']);
    // un fotogramma ogni 1/30 s anche ai confini dei blocchi, e un fotogramma chiave ogni 2 s
    const pacchetti = execFileSync(percorsoFfprobe(), ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'packet=pts_time,flags', '-of', 'csv=p=0', uscita]).toString().trim().split(/\r?\n/).map((x) => x.split(','));
    pacchetti.forEach(([s], i) => assert.ok(Math.abs(Number(s) - i / 30) < 0.001, `pacchetto ${i} a ${s} s`));
    assert.deepEqual(pacchetti.flatMap(([, k], i) => (k.startsWith('K') ? [i] : [])), [0, 60, 120]);
    t.diagnostic(JSON.stringify(r.cattura.colori));
    assert.ok(r.cattura.colori.scarto <= 6);
    const c = centri(uscita, 320, 180);
    t.diagnostic(`#E30613 → ${c[0]}`);
    assert.equal(c.length, 150);
    for (const x of c) assert.ok(lontano(x, [227, 6, 19]) <= 3, `colore ${x}`);
  } finally {
    cancella(dir);
  }
});

// Su Windows (28/12/2026) Chrome codificava a gamma piena un canvas della scheda: grigi chiari bianchi, #E30613 → 243,0,4.
// OS_ENGINE_PROVA_GAMMA rifà lo stesso errore su ogni computer: 'piena' sempre; 'piena-dopo' solo dopo la prova dei
// colori e qualunque sia la via scelta (su Windows è già 'compensata', che altrimenti lo annullerebbe).
async function conGamma(valore, fn) {
  process.env.OS_ENGINE_PROVA_GAMMA = valore;
  try {
    return await fn();
  } finally {
    delete process.env.OS_ENGINE_PROVA_GAMMA;
  }
}
test('canvas: encoder a gamma piena, i colori si compensano', { skip: SENZA_CHROME }, async (t) => {
  await conGamma('piena', async () => {
    const { dir, uscita, r } = await rendi('Marchio');
    try {
      nelCanvas(r);
      t.diagnostic(JSON.stringify(r.cattura.colori));
      if (r.grafica.tipo === 'scheda') assert.equal(r.cattura.colori.via, 'compensata');
      const c = centri(uscita, 320, 180);
      t.diagnostic(`#E30613 → ${c[0]}`);
      for (const x of c) assert.ok(lontano(x, [227, 6, 19]) <= 3, `colore ${x}`);
    } finally {
      cancella(dir);
    }
  });
});

test('ritorno agli screenshot: colori sbagliati nel video codificato', { skip: SENZA_CHROME }, async () => {
  await conGamma('piena-dopo', async () => {
    const c = await tornato('Grigio', /video codificato diverso/);
    assert.ok(lontano(c, [232, 232, 232]) <= 3, `colore ${c}`);
  });
});

// Il Mac ha sempre una scheda; altrove (runner della CI) può mancare e allora disegna il processore.
test('canvas: senza sfumature in 3D né mosso disegna la scheda; una sfumatura SVG in un piano 3D passa al processore', { skip: SENZA_CHROME }, async (t) => {
  for (const [composizione, atteso] of [['SfumaturaPiana', 'scheda'], ['SfumaturaIn3D', 'processore']]) {
    const { dir, r } = await rendi(composizione);
    try {
      nelCanvas(r);
      t.diagnostic(`${composizione}: ${r.cattura.disegno} (${r.cattura.motivoDisegno ?? ''})`);
      assert.equal(r.cattura.disegno, r.grafica.tipo === 'scheda' ? atteso : 'processore');
    } finally {
      cancella(dir);
    }
  }
});

test('canvas: mosso, media dei campioni', { skip: SENZA_CHROME }, async () => {
  const { dir, uscita, r, avanzamenti } = await rendi('MarchioMosso');
  try {
    nelCanvas(r);
    assert.equal(r.cattura.disegno, 'processore'); // la media si fa sui pixel in memoria
    const u = avanzamenti.at(-1);
    assert.ok(u.campioni > u.fatti, `campioni ${u.campioni} su ${u.fatti}`);
    for (const x of centri(uscita, 320, 180)) assert.ok(lontano(x, [227, 6, 19]) <= 3, `colore ${x}`);
  } finally {
    cancella(dir);
  }
});

test('canvas: scala 0.5', { skip: SENZA_CHROME }, async () => {
  const { dir, uscita, r } = await rendi('MetaEMeta', { scala: 0.5 });
  try {
    nelCanvas(r);
    const [v] = flussi(uscita);
    assert.deepEqual([v.width, v.height], [160, 90]);
    // metà sinistra rossa e metà destra blu: la scena è rimpicciolita, non ritagliata
    const px = ffmpeg(['-i', uscita, '-frames:v', '1', '-vf', 'scale=in_color_matrix=bt709:in_range=tv,format=rgb24', '-f', 'rawvideo', '-']);
    const p = (x, y) => [...px.subarray((y * 160 + x) * 3, (y * 160 + x) * 3 + 3)];
    assert.ok(lontano(p(40, 45), [200, 0, 0]) <= 12, `sinistra ${p(40, 45)}`);
    assert.ok(lontano(p(120, 45), [0, 0, 200]) <= 12, `destra ${p(120, 45)}`);
  } finally {
    cancella(dir);
  }
});

test('canvas: riempimenti a sfumatura in prospettiva', { skip: SENZA_CHROME }, async (t) => {
  const { dir, r } = await rendi('DroneDa60');
  try {
    nelCanvas(r); // il controllo confronta 6 fotogrammi con lo screenshot
    assert.equal(r.cattura.disegno, 'processore');
    if (process.platform === 'darwin') assert.equal(r.grafica.tipo, 'scheda', 'la scheda grafica deve restare accesa');
    t.diagnostic(JSON.stringify(r.cattura.controllo));
    t.diagnostic(`fotografati: ${r.cattura.fotografati}`);
  } finally {
    cancella(dir);
  }
});

// Facce girate e ordine dei piani li decide il compositore di Chrome, che il canvas non usa: quei fotogrammi si fotografano.
test('canvas: facce nascoste e piani in 3D come negli screenshot', { skip: SENZA_CHROME }, async (t) => {
  for (const [composizione, fotografati] of [['CartaGirata', 6], ['PianiIn3D', 10], ['PianiMossi', 10], ['PianiDavanti', 0], ['PianiDietro', 10], ['PianiDiFianco', 10]]) {
    const nuovo = await rendi(composizione);
    const attuale = await rendi(composizione, { cattura: 'screenshot' });
    try {
      t.diagnostic(`${composizione}: ${nuovo.r.grafica.nome}, ${JSON.stringify(nuovo.r.cattura.controllo ?? {})}`);
      nelCanvas(nuovo.r);
      assert.equal(nuovo.r.cattura.fotografati, fotografati, composizione);
      const piccoli = (file) => ffmpeg(['-i', file, '-vf', 'scale=32:18:flags=area:in_color_matrix=bt709:in_range=tv,format=rgb24', '-f', 'rawvideo', '-']);
      const [a, b] = [piccoli(nuovo.uscita), piccoli(attuale.uscita)];
      assert.equal(a.length, 10 * 32 * 18 * 3);
      assert.equal(a.length, b.length);
      for (let f = 0; f < 10; f++) {
        let massimo = 0;
        for (let i = f * 32 * 18 * 3; i < (f + 1) * 32 * 18 * 3; i++) massimo = Math.max(massimo, Math.abs(a[i] - b[i]));
        t.diagnostic(`${composizione} f${f}: ${massimo}`);
        assert.ok(massimo <= 20, `${composizione}, fotogramma ${f}: differenza ${massimo}`);
      }
    } finally {
      cancella(nuovo.dir);
      cancella(attuale.dir);
    }
  }
});

test('canvas: pezzi con cache, mai mescolati con quelli degli screenshot', { skip: SENZA_CHROME }, async () => {
  const cache = temporanea('cache');
  const pezzi = [{ da: 0, a: 50, impronta: 'a' }, { da: 50, a: 100, impronta: 'b' }, { da: 100, a: 150, impronta: 'c' }];
  const uno = await rendi('MarchioAudio', { pezzi, cache });
  const due = await rendi('MarchioAudio', { pezzi, cache });
  const tre = await rendi('MarchioAudio', { pezzi, cache, cattura: 'screenshot' });
  try {
    nelCanvas(uno.r);
    nelCanvas(due.r);
    assert.deepEqual(uno.r.pezzi, { riusati: 0, rifatti: 3 });
    assert.deepEqual(due.r.pezzi, { riusati: 3, rifatti: 0 });
    assert.deepEqual(tre.r.pezzi, { riusati: 0, rifatti: 3 });
    for (const x of [uno, due]) {
      assert.equal(Number(flussi(x.uscita).find((s) => s.codec_type === 'video').nb_read_packets), 150);
      assert.ok(flussi(x.uscita).some((s) => s.codec_type === 'audio'), 'audio mancante');
    }
  } finally {
    for (const x of [uno, due, tre]) cancella(x.dir);
    cancella(cache);
  }
});

// ---------- Ritorno agli screenshot ----------
async function tornato(composizione, motivo, opzioni, guarda = () => {}) {
  const { dir, uscita, r } = await rendi(composizione, opzioni);
  guarda(r);
  try {
    assert.equal(r.cattura.metodo, 'screenshot');
    assert.match(r.cattura.motivo, motivo);
    assert.ok(Number(flussi(uscita).find((s) => s.codec_type === 'video').nb_read_packets) > 0);
    return centri(uscita, 320, 180)[0];
  } finally {
    cancella(dir);
  }
}
async function conChromeCanvas(valore, fn) {
  const prima = process.env.OS_ENGINE_CHROME_CANVAS;
  process.env.OS_ENGINE_CHROME_CANVAS = valore;
  try {
    return await fn();
  } finally {
    if (prima === undefined) delete process.env.OS_ENGINE_CHROME_CANVAS;
    else process.env.OS_ENGINE_CHROME_CANVAS = prima;
  }
}

// Profilo nuovo: sul profilo riusato del Chrome installato, che su Windows può essere negato agli altri programmi, il
// Chrome 149 scriveva un debug.log pieno di errori nella cartella corrente (29/12/2026).
test('ritorno agli screenshot: Chrome troppo vecchio', async () => {
  const prima = process.env.OS_ENGINE_CANVAS_RIUSA;
  process.env.OS_ENGINE_CANVAS_RIUSA = '0';
  try {
    await conChromeCanvas(percorsoChrome(), () => tornato('SenzaAudio', /149.*serve la 157/));
  } finally {
    if (prima === undefined) delete process.env.OS_ENGINE_CANVAS_RIUSA;
    else process.env.OS_ENGINE_CANVAS_RIUSA = prima;
  }
});

test('ritorno agli screenshot: Chrome mancante', () => conChromeCanvas(path.resolve('non-esiste'), () => tornato('SenzaAudio', /non trovato/)));

test('ritorno agli screenshot: il canvas disegna altro', { skip: SENZA_CHROME }, async (t) => {
  let r;
  const t0 = performance.now();
  const c = await tornato('DiversaNelCanvas', /fotogramma \d+ diverso/, {}, (x) => { r = x; r.veri = (performance.now() - t0) / 1000; });
  // `secondi` è il tempo che ha aspettato chi ha chiesto il video: tentativo fallito e chiusura di Chrome compresi
  t.diagnostic(`secondi ${r.secondi.toFixed(2)}, veri ${r.veri.toFixed(2)}`);
  assert.ok(Math.abs(r.veri - r.secondi) < 0.5, `secondi ${r.secondi}, veri ${r.veri}`);
  assert.ok(lontano(c, [0, 0, 170]) <= 4, `colore ${c}: non è quello degli screenshot`);
});

test('ritorno agli screenshot: Chrome che muore a metà', { skip: SENZA_CHROME }, async () => {
  const radice = path.join(os.tmpdir(), 'os-engine');
  // profili nuovi (<pid del render>-<n>) oppure riusati (<n>, col pid del render in <n>.pid)
  const profili = () => {
    const nuovi = fs.readdirSync(path.join(radice, 'profili')).filter((x) => x.startsWith(`${process.pid}-`)).map((x) => path.join(radice, 'profili', x));
    const riusati = path.join(radice, 'profili-canvas');
    if (!fs.existsSync(riusati)) return nuovi;
    const presi = fs.readdirSync(riusati).filter((x) => x.endsWith('.pid') && fs.readFileSync(path.join(riusati, x), 'utf8') === String(process.pid));
    return [...nuovi, ...presi.map((x) => path.join(riusati, x.slice(0, -4)))];
  };
  let ucciso = false;
  const suAvanzamento = (a) => {
    if (ucciso || a.fatti === 0) return;
    ucciso = true;
    for (const profilo of profili()) {
      try {
        process.kill(Number(fs.readFileSync(path.join(profilo, 'chrome.pid'), 'utf8')), 'SIGKILL');
      } catch {}
    }
  };
  await tornato('Marchio', /Chrome/, { suAvanzamento });
  assert.ok(ucciso);
});

test('un errore della scena resta un errore, senza rifare il render', { skip: SENZA_CHROME }, async () => {
  let avvii = 0;
  await assert.rejects(rendi('Errore', { suAvanzamento: (a) => { if (a.fatti === 0) avvii++; } }), /Fotogramma \d+ di "Errore".*scena rotta al fotogramma 2/s);
  assert.equal(avvii, 1);
});

test('riga di comando: --cattura', () => {
  const r = spawnSync(process.execPath, ['render/render.mjs', SCENE, 'Marchio', 'x.mp4', '--cattura', 'boh'], { encoding: 'utf8' });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /"screenshot" o "canvas"/);
});
