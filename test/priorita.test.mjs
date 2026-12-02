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
import { alberoProcessi, pausa, prioritaProcesso, processiAttivi } from './aiuto.mjs';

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

// Chrome con una scheda aperta (il processo della scheda nasce dopo l'avvio): priorità di tutti i suoi processi.
async function prioritaChrome(opzioni) {
  const c = await avviaChrome(opzioni);
  try {
    await fetch(`http://127.0.0.1:${c.porta}/json/new?about:blank`, { method: 'PUT' });
    await pausa(1000);
    const processi = processiChrome(c.profilo);
    assert.ok(processi.length >= 2, `processi di Chrome trovati: ${processi.length}`);
    return processi.map((p) => ({ ...p, priorita: prioritaProcesso(p.pid) })).filter((p) => p.priorita !== null);
  } finally {
    await c.chiudi();
  }
}

test('avviaChrome priorità bassa: Chrome e i suoi processi', async () => {
  const processi = await prioritaChrome({ priorita: 'bassa' });
  assert.deepEqual(processi.filter((p) => p.priorita !== 'bassa'), [], 'processi di Chrome non a priorità bassa');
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
  const processi = await prioritaChrome();
  assert.deepEqual(processi.filter((p) => p.priorita !== 'normale'), [], 'processi di Chrome non a priorità normale');
});

// Render di Marchio (150 fotogrammi, una scheda): al primo fotogramma fatto Chrome e l'FFmpeg della codifica ci sono.
async function prioritaRender(opzioni) {
  const dir = temporanea('priorita');
  const uscita = path.join(dir, 'v.mp4');
  let visti = null;
  try {
    await renderVideo({
      ingresso: SCENE, composizione: 'Marchio', uscita, publicDir: dir, schede: 1, ...opzioni,
      suAvanzamento: (a) => {
        if (visti || a.fatti < 1) return;
        const chrome = processiChrome(path.join(os.tmpdir(), 'os-engine', 'profili', `${process.pid}-`));
        const ffmpeg = processiAttivi(path.join(dir, 'v.parziale.mp4')).filter((p) => /ffmpeg(\.exe)?"?$/i.test(p.comando.split(/\s+-/)[0].trim()));
        visti = { chrome: chrome.map((p) => ({ ...p, priorita: prioritaProcesso(p.pid) })), ffmpeg: ffmpeg.map((p) => ({ ...p, priorita: prioritaProcesso(p.pid) })) };
      },
    });
  } finally {
    cancella(dir);
  }
  assert.ok(visti, 'nessun fotogramma visto');
  assert.ok(visti.chrome.length >= 2, `processi di Chrome trovati: ${visti.chrome.length}`);
  assert.equal(visti.ffmpeg.length, 1, `FFmpeg della codifica trovati: ${JSON.stringify(visti.ffmpeg)}`);
  return [...visti.chrome, ...visti.ffmpeg].filter((p) => p.priorita !== null);
}

test('render a priorità bassa: Chrome e FFmpeg', async () => {
  const processi = await prioritaRender({});
  assert.deepEqual(processi.filter((p) => p.priorita !== 'bassa').map((p) => p.comando.slice(0, 80)), []);
});

test('render con priorita normale', async () => {
  const processi = await prioritaRender({ priorita: 'normale' });
  assert.deepEqual(processi.filter((p) => p.priorita !== 'normale').map((p) => p.comando.slice(0, 80)), []);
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
