// Priorità bassa dei processi del render (Chrome, FFmpeg): piani/2026-12-02-processi-chrome-design.md §5.5.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { abbassaGpu, avviaChrome, elencoProcessi } from '../render/chrome.mjs';
import { ffmpeg, percorsoFfmpeg, percorsoFfprobe } from '../render/ffmpeg.mjs';
import { renderFotogrammi, renderVideo } from '../render/render.mjs';
import { eseguiConPriorita } from '../render/strumenti.mjs';
import { alberoProcessi, discendenti, etichettaPriorita, pausa, prioritaGrezza, prioritaProcesso, processiAttivi } from './aiuto.mjs';

const SCENE = path.resolve('test/scene/Render.tsx');
const RIGA_DI_COMANDO = path.resolve('render/render.mjs');
const temporanea = (nome) => fs.mkdtempSync(path.join(os.tmpdir(), `os-engine-${nome}-`));
const cancella = (dir) => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
// Sui runner Windows di GitHub il processo dei test parte già «sotto il normale» e tutto ciò che crea nasce basso:
// i test della priorità normale non direbbero nulla. Lo si riporta a normale (alzare fino a normale è permesso).
const PRIORITA_INIZIALE = os.getPriority();
console.log(`priorità iniziale del processo dei test: ${PRIORITA_INIZIALE}`);
if (process.platform === 'win32' && PRIORITA_INIZIALE > os.constants.priority.PRIORITY_NORMAL) os.setPriority(os.constants.priority.PRIORITY_NORMAL);

// Processi di Chrome: quelli col profilo nella riga di comando (uno per Chrome) e tutti i loro discendenti.
const processiChrome = (testo) => processiAttivi(testo).flatMap((p) => alberoProcessi(p.pid));

// Processi di Chrome con la loro priorità ({ pid, comando, priorita, grezza }), senza quelli già usciti.
const conPriorita = (processi) =>
  processi.map((p) => {
    const grezza = prioritaGrezza(p.pid);
    return { ...p, grezza, priorita: etichettaPriorita(grezza) };
  }).filter((p) => p.priorita !== null);
// Per i messaggi d'errore: tipo di processo e priorità grezza, invece della riga di comando intera.
const descrivi = (processi) => processi.map((p) => `${p.pid} ${/--type=([\w-]+)/.exec(p.comando)?.[1] ?? 'browser'} priorità ${p.grezza}`);

// Chrome con una scheda aperta (il processo della scheda nasce dopo l'avvio, e su Windows spesso anche quello GPU).
// `attesa`: la priorità che ogni processo deve raggiungere entro ATTESA_MS e mantenere per altri TENUTA_MS
// (il motore abbassa il processo GPU con una guardia che ripete il controllo, vedi avviaChrome).
const ATTESA_MS = 6000;
const TENUTA_MS = 3000;
async function prioritaChrome(attesa, opzioni) {
  const c = await avviaChrome(opzioni);
  try {
    await fetch(`http://127.0.0.1:${c.porta}/json/new?about:blank`, { method: 'PUT' });
    await pausa(1000);
    const diversi = () => {
      const processi = conPriorita(processiChrome(c.profilo));
      assert.ok(processi.length >= 2, `processi di Chrome trovati: ${processi.length}`);
      return processi.filter((p) => p.priorita !== attesa);
    };
    const fine = Date.now() + ATTESA_MS;
    let restano = diversi();
    while (restano.length && Date.now() < fine) {
      await pausa(250);
      restano = diversi();
    }
    assert.deepEqual(descrivi(restano), [], `processi di Chrome non a priorità ${attesa} dopo ${ATTESA_MS / 1000} s`);
    await pausa(TENUTA_MS);
    assert.deepEqual(descrivi(diversi()), [], `processi di Chrome tornati a una priorità diversa da ${attesa}`);
  } finally {
    await c.chiudi();
  }
}

// Su Windows ParentProcessId resta quello di creazione anche quando il padre è uscito, e il pid si riusa: smss esce
// subito dopo l'avvio e csrss, wininit e da lì services e svchost restano «figli» di un pid che Chrome può riavere.
// Un processo è figlio solo se è nato dopo il padre (CI Windows, run 47325849624: ~110 processi di sistema).
test('discendenti: un pid riusato non adotta i processi nati prima', () => {
  const tutti = [
    { pid: 764, ppid: 640, avvio: 100, comando: 'csrss.exe' },
    { pid: 860, ppid: 640, avvio: 110, comando: 'wininit.exe' },
    { pid: 980, ppid: 860, avvio: 120, comando: 'services.exe' },
    { pid: 640, ppid: 5000, avvio: 900, comando: 'chrome.exe --type=renderer' },
    { pid: 5000, ppid: 1, avvio: 800, comando: 'chrome.exe --user-data-dir=profilo' },
    { pid: 5100, ppid: 5000, avvio: 810, comando: 'chrome.exe --type=gpu-process' },
    { pid: 7000, ppid: 640, avvio: 950, comando: 'figlio vero della scheda' },
  ];
  assert.deepEqual(discendenti(tutti, 5000).map((p) => p.pid).sort(), [5000, 5100, 640, 7000].sort());
  assert.deepEqual(discendenti(tutti, 640).map((p) => p.pid), [640, 7000]);
  // senza orario di avvio (Mac: il padre morto lascia i figli a launchd, ppid affidabile) conta solo ppid
  assert.deepEqual(discendenti(tutti.map(({ avvio, ...p }) => p), 640).map((p) => p.pid), [764, 860, 980, 640, 7000]);
});

test('avviaChrome priorità bassa: Chrome e i suoi processi', async () => {
  await prioritaChrome('bassa', { priorita: 'bassa' });
});

// Su Windows il processo GPU si porta da sé a «sopra il normale» (gpu_main.cc di Chromium): l'eredità non basta.
test('abbassaGpu: il processo GPU scende a priorità bassa, gli altri no', async () => {
  const c = await avviaChrome();
  try {
    await abbassaGpu(c);
    const processi = await elencoProcessi(c);
    const gpu = processi.filter((p) => p.type === 'GPU');
    assert.ok(gpu.length >= 1, JSON.stringify(processi));
    for (const p of gpu) assert.equal(prioritaProcesso(p.id), 'bassa', `GPU ${p.id}`);
    const browser = processi.find((p) => p.type === 'browser');
    assert.equal(prioritaProcesso(browser.id), 'normale');
  } finally {
    await c.chiudi();
  }
});

test('avviaChrome senza priorità: normale', async () => {
  await prioritaChrome('normale');
});

// Render di Marchio (150 fotogrammi, una scheda): Chrome e l'FFmpeg della codifica si guardano dopo almeno
// CAMPIONE_DOPO_S secondi di fotogrammi (o all'ultimo, se il render è più veloce): non nell'istante in cui il processo GPU
// è appena partito e la guardia di avviaChrome non l'ha ancora abbassato (al massimo 250 ms nei primi 5 secondi).
const CAMPIONE_DOPO_S = 2;
async function prioritaRender(opzioni) {
  const dir = temporanea('priorita');
  const uscita = path.join(dir, 'v.mp4');
  let visti = null;
  try {
    await renderVideo({
      ingresso: SCENE, composizione: 'Marchio', uscita, publicDir: dir, schede: 1, ...opzioni,
      suAvanzamento: (a) => {
        if (visti || a.fatti < 1 || (a.trascorsoS < CAMPIONE_DOPO_S && a.fatti < a.totale)) return;
        const chrome = processiChrome(path.join(os.tmpdir(), 'os-engine', 'profili', `${process.pid}-`));
        const ffmpeg = processiAttivi(path.join(dir, 'v.parziale.mp4')).filter((p) => /ffmpeg(\.exe)?"?$/i.test(p.comando.split(/\s+-/)[0].trim()));
        visti = { chrome: conPriorita(chrome), ffmpeg: conPriorita(ffmpeg), a };
      },
    });
  } finally {
    cancella(dir);
  }
  assert.ok(visti, 'nessun fotogramma visto');
  assert.ok(visti.chrome.length >= 2, `processi di Chrome trovati: ${visti.chrome.length}`);
  assert.equal(visti.ffmpeg.length, 1, `FFmpeg della codifica trovati: ${JSON.stringify(visti.ffmpeg)}`);
  console.log(`campione delle priorità a ${visti.a.trascorsoS} s, fotogramma ${visti.a.fatti}/${visti.a.totale}`);
  return [...visti.chrome, ...visti.ffmpeg.map((p) => ({ ...p, comando: '--type=ffmpeg' }))];
}

test('render a priorità bassa: Chrome e FFmpeg', async () => {
  const processi = await prioritaRender({});
  assert.deepEqual(descrivi(processi.filter((p) => p.priorita !== 'bassa')), []);
});

test('render con priorita normale', async () => {
  const processi = await prioritaRender({ priorita: 'normale' });
  assert.deepEqual(descrivi(processi.filter((p) => p.priorita !== 'normale')), []);
});

// Sul Mac «bassa» è nice 10 assoluto, non +10 rispetto a chi lancia: da un processo a nice 5 il figlio va a 10
// (con un incremento andrebbe a 15; da un processo a nice -10, come sui runner Mac di GitHub, resterebbe a 0).
test('eseguiConPriorita sul Mac: nice 10 assoluto', { skip: process.platform === 'win32' && 'solo Mac' }, () => {
  const url = new URL('../render/strumenti.mjs', import.meta.url).href;
  const codice = `const { eseguiConPriorita } = await import(${JSON.stringify(url)});
const { spawnSync } = await import('node:child_process');
const r = eseguiConPriorita('bassa', spawnSync, '/bin/sh', ['-c', 'ps -o nice= -p $$'], { encoding: 'utf8' });
console.log(r.stdout.trim());`;
  const r = spawnSync('/usr/bin/nice', ['-n', '5', process.execPath, '--input-type=module', '-e', codice], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.trim(), '10');
});

test('priorita non valida', async () => {
  const dir = temporanea('priorita-errata');
  try {
    await assert.rejects(
      renderVideo({ ingresso: SCENE, composizione: 'Marchio', uscita: path.join(dir, 'v.mp4'), publicDir: dir, priorita: 'alta' }),
      /priorita deve essere "bassa" o "normale"/,
    );
    assert.deepEqual(processiAttivi(path.join(os.tmpdir(), 'os-engine', 'profili', `${process.pid}-`)), [], 'Chrome avviato con una priorità non valida');
    const r = spawnSync(process.execPath, [RIGA_DI_COMANDO, SCENE, 'Marchio', path.join(dir, 'v.mp4'), '--priorita', 'alta'], { encoding: 'utf8' });
    assert.equal(r.status, 2, r.stderr);
    assert.match(r.stderr, /priorita deve essere "bassa" o "normale"/);
  } finally {
    cancella(dir);
  }
});

test('eseguiConPriorita: il processo Node torna alla priorità di prima', () => {
  const prima = os.getPriority();
  eseguiConPriorita('bassa', execFileSync, process.execPath, ['-e', '']);
  assert.equal(os.getPriority(), prima);
});

test('eseguiConPriorita: un processo Node già a priorità bassa resta com\'è', { skip: process.platform !== 'win32' && 'sul Mac un processo non privilegiato non può rialzare la priorità' }, () => {
  const prima = os.getPriority();
  const bassa = os.constants.priority.PRIORITY_LOW;
  os.setPriority(bassa);
  try {
    eseguiConPriorita('bassa', execFileSync, process.execPath, ['-e', '']);
    assert.equal(os.getPriority(), bassa);
  } finally {
    os.setPriority(prima);
  }
});

// Estrazione dei fotogrammi dei video di public/ (compila): ffprobe e FFmpeg a priorità bassa come il resto del render.
// Uno script al posto di ffmpeg e ffprobe annota la propria priorità (nice) e passa la mano a quello vero.
test('render a priorità bassa: estrazione dei video di public/', { skip: process.platform === 'win32' && 'script sh' }, async () => {
  const cartella = temporanea('priorita-video');
  const pub = path.join(cartella, 'public');
  fs.mkdirSync(pub);
  ffmpeg(['-f', 'lavfi', '-i', 'color=c=red:s=64x64:r=30:d=0.2', '-c:v', 'mpeg4', path.join(pub, 'clip.mp4')]);
  const registro = path.join(cartella, 'registro.txt');
  const involucro = (nome, vero) => {
    const file = path.join(cartella, nome);
    fs.writeFileSync(file, `#!/bin/sh\necho "$(ps -o nice= -p $$) $*" >> ${JSON.stringify(registro)}\nexec ${JSON.stringify(vero)} "$@"\n`, { mode: 0o755 });
    return file;
  };
  const prima = { ffmpeg: process.env.OS_ENGINE_FFMPEG, ffprobe: process.env.OS_ENGINE_FFPROBE };
  process.env.OS_ENGINE_FFMPEG = involucro('ffmpeg', percorsoFfmpeg());
  process.env.OS_ENGINE_FFPROBE = involucro('ffprobe', percorsoFfprobe());
  try {
    await renderFotogrammi({ ingresso: SCENE, composizione: 'Marchio', fotogrammi: [0, 0], cartella: path.join(cartella, 'png'), publicDir: pub, scala: 0.25 });
  } finally {
    for (const [k, v] of [['OS_ENGINE_FFMPEG', prima.ffmpeg], ['OS_ENGINE_FFPROBE', prima.ffprobe]]) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
  try {
    // -buildconf: controllo della licenza, una volta per eseguibile, fuori dal render
    const righe = fs.readFileSync(registro, 'utf8').trim().split('\n').filter((r) => !r.includes('-buildconf'));
    assert.ok(righe.some((r) => r.includes('-show_entries')), righe.join('\n'));
    assert.ok(righe.some((r) => r.includes('fps=30')), righe.join('\n'));
    assert.deepEqual(righe.filter((r) => Number(r.trim().split(' ')[0]) < 10), [], 'chiamate non a priorità bassa');
  } finally {
    cancella(cartella);
  }
});
