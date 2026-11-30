import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { compila } from '../render/compila.mjs';
import { ffmpeg } from '../render/ffmpeg.mjs';
import { apriComposizione } from './aiuto.mjs';

const RADICE = path.resolve(import.meta.dirname, '..');
const PROVA = path.join(RADICE, 'test', 'scene', 'Prova.tsx');
const tmp = (nome) => fs.mkdtempSync(path.join(os.tmpdir(), `os-engine-${nome}-`));

// Toglie il collegamento public/ prima di cancellare la cartella, così non si tocca mai la cartella collegata.
function pulisci(...cartelle) {
  for (const c of cartelle) {
    try {
      fs.unlinkSync(path.join(c, 'public'));
    } catch {}
    fs.rmSync(c, { recursive: true, force: true });
  }
}

// Mappa window.__VIDEO_FRAMES scritta in index.html.
function mappaVideo(html) {
  const m = /window\.__VIDEO_FRAMES=(\{.*?\})<\/script>/.exec(fs.readFileSync(html, 'utf8'));
  assert.ok(m, 'window.__VIDEO_FRAMES non trovato in index.html');
  return JSON.parse(m[1]);
}

test('chiavi dei video con barre normali', async () => {
  const pub = tmp('public');
  const cartella = tmp('pagina');
  try {
    fs.mkdirSync(path.join(pub, 'sotto'));
    // 6 fotogrammi a 30 fps (0,2 s), encoder nativo di FFmpeg (mpeg4): c'è nella build LGPL di Mac e di Windows.
    ffmpeg(['-f', 'lavfi', '-i', 'color=c=red:s=64x64:r=30:d=0.2', '-c:v', 'mpeg4', path.join(pub, 'sotto', 'clip.mp4')]);
    const { html } = await compila({ ingresso: PROVA, publicDir: pub, cartella });
    const mappa = mappaVideo(html);
    assert.deepEqual(Object.keys(mappa), ['public/sotto/clip.mp4']);
    assert.equal(mappa['public/sotto/clip.mp4'], 6);
    assert.ok(fs.existsSync(path.join(pub, 'sotto', 'clip.mp4.frames', '00001.jpg')));
    assert.ok(fs.existsSync(path.join(cartella, 'public', 'sotto', 'clip.mp4.frames', '00006.jpg')));
  } finally {
    pulisci(cartella, pub);
  }
});

// Processo Node figlio che esegue compila e stampa la mappa dei video; restituisce { codice, uscita, errori }.
function compilaInFiglio(publicDir, cartella) {
  const url = pathToFileURL(path.join(RADICE, 'render', 'compila.mjs')).href;
  const codice =
    `const { compila } = await import(${JSON.stringify(url)});\n` +
    `const fs = await import('node:fs');\n` +
    `const { html } = await compila(${JSON.stringify({ ingresso: PROVA, publicDir, cartella })});\n` +
    `process.stdout.write(/window\\.__VIDEO_FRAMES=(\\{.*?\\})<\\/script>/.exec(fs.readFileSync(html, 'utf8'))[1]);\n`;
  return new Promise((risolvi) => {
    const p = spawn(process.execPath, ['--input-type=module', '-e', codice], { windowsHide: true });
    let uscita = '';
    let errori = '';
    p.stdout.on('data', (d) => (uscita += d));
    p.stderr.on('data', (d) => (errori += d));
    p.on('close', (c) => risolvi({ codice: c, uscita, errori }));
  });
}

// Due render che partono insieme con una cache vecchia: entrambi riescono con tutti i fotogrammi
// e nessuno cancella la cache appena rifatta dall'altro.
test('due compilazioni con la cache vecchia', async () => {
  const pub = tmp('public');
  const cartelle = [tmp('pagina'), tmp('pagina')];
  try {
    const video = path.join(pub, 'clip.mp4');
    // 60 fotogrammi (2 s a 30 fps): l'estrazione dura abbastanza perché le due compilazioni si sovrappongano
    ffmpeg(['-f', 'lavfi', '-i', 'testsrc=s=320x240:r=30:d=2', '-c:v', 'mpeg4', video]);
    const cache = `${video}.frames`;
    fs.mkdirSync(cache);
    fs.writeFileSync(path.join(cache, '00001.jpg'), 'vecchio');
    fs.writeFileSync(path.join(cache, '00002.jpg'), 'vecchio');
    const ieri = new Date(Date.now() - 86400000);
    fs.utimesSync(cache, ieri, ieri); // più vecchia del video: va rifatta

    const risultati = await Promise.all(cartelle.map((c) => compilaInFiglio(pub, c)));
    for (const r of risultati) {
      assert.equal(r.codice, 0, r.errori);
      assert.deepEqual(JSON.parse(r.uscita), { 'public/clip.mp4': 60 });
    }
    const immagini = fs.readdirSync(cache).filter((n) => n.endsWith('.jpg'));
    assert.equal(immagini.length, 60);
    assert.notEqual(fs.readFileSync(path.join(cache, '00001.jpg'), 'utf8'), 'vecchio');
    assert.ok(fs.statSync(cache).mtimeMs >= fs.statSync(video).mtimeMs, 'cache più vecchia del video');
    // niente cartelle temporanee o blocchi rimasti accanto al video
    assert.deepEqual(fs.readdirSync(pub).sort(), ['clip.mp4', 'clip.mp4.frames']);
  } finally {
    pulisci(...cartelle, pub);
  }
});

// pid di un processo appena terminato (non più vivo)
async function pidMorto() {
  const p = spawn(process.execPath, ['-e', '']);
  await new Promise((r) => p.on('exit', r));
  return p.pid;
}

// Estrazioni interrotte da un kill brusco: quelle di processi morti si cancellano, quelle di processi vivi no.
// Le cartelle del motore non si scandiscono, le altre con ".frames" nel nome sì.
test('estrazioni interrotte e cartelle con .frames nel nome', async () => {
  const pub = tmp('public');
  const cartella = tmp('pagina');
  try {
    const video = path.join(pub, 'clip.mp4');
    ffmpeg(['-f', 'lavfi', '-i', 'color=c=red:s=64x64:r=30:d=0.2', '-c:v', 'mpeg4', video]);
    const morta = `${video}.frames.parziale-${await pidMorto()}-123`;
    const viva = `${video}.frames.parziale-${process.pid}-456`;
    for (const d of [morta, viva]) {
      fs.mkdirSync(d);
      fs.writeFileSync(path.join(d, '00001.jpg'), 'resto');
    }
    fs.mkdirSync(path.join(pub, 'riprese.frames-vecchie'));
    ffmpeg(['-f', 'lavfi', '-i', 'color=c=blue:s=64x64:r=30:d=0.1', '-c:v', 'mpeg4', path.join(pub, 'riprese.frames-vecchie', 'altra.mp4')]);
    const { html } = await compila({ ingresso: PROVA, publicDir: pub, cartella });
    assert.ok(!fs.existsSync(morta), 'estrazione interrotta di un processo morto non cancellata');
    assert.ok(fs.existsSync(viva), 'cancellata l\'estrazione di un processo vivo');
    assert.deepEqual(mappaVideo(html), { 'public/clip.mp4': 6, 'public/riprese.frames-vecchie/altra.mp4': 3 });
  } finally {
    pulisci(cartella, pub);
  }
});

test('collegamento senza amministratore', async () => {
  const pub = tmp('public');
  const base = tmp('pagina');
  const cartella = path.join(base, 'uscita'); // cartella di uscita ancora da creare
  try {
    fs.writeFileSync(path.join(pub, 'prova.txt'), 'contenuto di prova');
    const { html } = await compila({ ingresso: PROVA, publicDir: pub, cartella });
    assert.equal(html, path.join(cartella, 'index.html'));
    assert.equal(fs.readFileSync(path.join(cartella, 'public', 'prova.txt'), 'utf8'), 'contenuto di prova');
    // seconda compilazione nella stessa cartella: il collegamento si rifà senza errori
    await compila({ ingresso: PROVA, publicDir: pub, cartella });
    assert.equal(fs.readFileSync(path.join(cartella, 'public', 'prova.txt'), 'utf8'), 'contenuto di prova');
    assert.ok(fs.existsSync(path.join(cartella, 'bundle.js')));
    assert.ok(fs.existsSync(path.join(cartella, 'bundle.css')), 'CSS dei font non scritto');
    assert.match(fs.readFileSync(html, 'utf8'), /<link rel="stylesheet" href="bundle\.css">/);
  } finally {
    pulisci(cartella, pub, base);
  }
});

test('collegamento impossibile: errore', async () => {
  const pub = tmp('public');
  const cartella = tmp('pagina');
  try {
    // al posto del collegamento c'è una cartella vera con dentro un file: compila non la tocca e si ferma
    fs.mkdirSync(path.join(cartella, 'public'));
    fs.writeFileSync(path.join(cartella, 'public', 'mio.txt'), 'non cancellare');
    await assert.rejects(compila({ ingresso: PROVA, publicDir: pub, cartella }), /public/);
    assert.equal(fs.readFileSync(path.join(cartella, 'public', 'mio.txt'), 'utf8'), 'non cancellare');
  } finally {
    fs.rmSync(cartella, { recursive: true, force: true });
    fs.rmSync(pub, { recursive: true, force: true });
  }
});

test('public mancante: errore', async () => {
  const cartella = tmp('pagina');
  try {
    await assert.rejects(compila({ ingresso: PROVA, publicDir: path.join(cartella, 'non-esiste'), cartella }), /non-esiste/);
  } finally {
    fs.rmSync(cartella, { recursive: true, force: true });
  }
});

// Come la pagina di render di Remotion: box-sizing border-box su tutti gli elementi.
test('box-sizing border-box come Remotion', async () => {
  const pagina = await apriComposizione({ ingresso: PROVA, composizione: 'Bordo' });
  try {
    await pagina.valuta('window.__vai(0)');
    const larghezza = (id) => pagina.valuta(`document.getElementById('${id}').getBoundingClientRect().width`);
    assert.equal(await larghezza('bordo'), 56);
    assert.equal(await larghezza('contenuto'), 60); // content-box nello stile della scena: la regola si può cambiare
  } finally {
    await pagina.chiudi();
  }
});

test('regola box-sizing prima del CSS delle scene, nella pagina di render e nel lettore', async () => {
  const pub = tmp('public');
  try {
    for (const pagina of ['render', 'lettore']) {
      const cartella = tmp(`pagina-${pagina}`);
      try {
        const { html } = await compila({ ingresso: PROVA, publicDir: pub, cartella, pagina });
        const testo = fs.readFileSync(html, 'utf8');
        const regola = testo.indexOf('*{box-sizing:border-box}');
        const css = testo.indexOf('href="bundle.css"');
        assert.ok(regola >= 0, `${pagina}: regola box-sizing assente`);
        assert.ok(css > regola, `${pagina}: bundle.css deve venire dopo la regola box-sizing`);
      } finally {
        pulisci(cartella);
      }
    }
  } finally {
    pulisci(pub);
  }
});
