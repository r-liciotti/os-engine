import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { elencoSchede, elencoDemo, percorsoCatalogo } from '../render/catalogo.mjs';
import { copiaCatalogo } from '../sviluppo/copia-catalogo.mjs';
import { fotogrammaVuoto, radiceCatalogo, stimaDurata, verificaCatalogo } from '../sviluppo/verifica-catalogo.mjs';
import { compila } from '../render/compila.mjs';
import { percorsoFfmpeg } from '../render/ffmpeg.mjs';
import { decodificaPng } from '../render/png-media.mjs';

const RADICE = path.resolve(import.meta.dirname, '..');
const CATALOGO = path.join(RADICE, 'catalogo');

function* fileSotto(cartella) {
  for (const voce of fs.readdirSync(cartella, { withFileTypes: true })) {
    const p = path.join(cartella, voce.name);
    if (voce.isDirectory()) yield* fileSotto(p);
    else yield p;
  }
}

const tsxDemo = () => [...fileSotto(path.join(CATALOGO, 'demos'))].filter((f) => f.endsWith('.tsx'));

test('catalogo: schede per categoria', () => {
  const conteggi = {};
  for (const s of elencoSchede()) conteggi[s.categoria] = (conteggi[s.categoria] ?? 0) + 1;
  assert.deepEqual(conteggi, {
    camera: 10, data: 5, effects: 15, interaction: 11, opening: 11,
    outro: 6, rhythm: 8, transition: 15, typography: 22, 'ui-entrance': 21,
  });
  assert.equal(elencoSchede().length, 124);
  assert.equal(percorsoCatalogo(), CATALOGO);
  assert.ok(elencoDemo().length > 0);
  for (const d of elencoDemo()) assert.ok(!d.categoria.startsWith('_') && !d.nome.startsWith('_'));
});

test('catalogo: nessuna importazione da remotion', () => {
  const file = tsxDemo();
  assert.ok(file.length > 100);
  for (const f of file) {
    const testo = fs.readFileSync(f, 'utf8');
    assert.ok(!/from\s+['"]remotion['"]/.test(testo), `${f} importa da remotion`);
    assert.ok(!testo.includes('@remotion/'), `${f} cita @remotion/`);
  }
});

test('catalogo: importazioni relative risolte', () => {
  const estensioni = ['', '.tsx', '.ts', '.json'];
  for (const f of tsxDemo()) {
    const testo = fs.readFileSync(f, 'utf8');
    for (const m of testo.matchAll(/from\s+['"](\.{1,2}\/[^'"]*)['"]/g)) {
      const base = path.resolve(path.dirname(f), m[1]);
      const esiste = estensioni.some((e) => fs.existsSync(base + e) && fs.statSync(base + e).isFile());
      assert.ok(esiste, `${f}: importazione non risolta ${m[1]}`);
    }
  }
});

test('catalogo: esclusi assenti', () => {
  for (const assente of [
    ['demos', '_legacy'], ['demos', 'ui-entrance', 'clipcard-looping'], ['template'], ['assets'],
  ]) assert.ok(!fs.existsSync(path.join(CATALOGO, ...assente)), assente.join('/'));
  for (const presente of [
    ['LICENSE'], ['NOTICE'], ['LEGGIMI.md'], ['references', 'shots', 'ATTRIBUTION.md'],
    ['demos', '_fixtures'], ['demos', '_textures', 'live-layout.json'],
  ]) assert.ok(fs.existsSync(path.join(CATALOGO, ...presente)), presente.join('/'));
});

test('catalogo: nel pacchetto e senza audio', () => {
  const uscita = execFileSync('npm', ['pack', '--dry-run', '--json'], {
    cwd: RADICE, encoding: 'utf8', shell: process.platform === 'win32', maxBuffer: 64 * 1024 * 1024,
  });
  const inizio = uscita.indexOf('[');
  const percorsi = JSON.parse(uscita.slice(inizio))[0].files.map((f) => f.path.replaceAll('\\', '/'));
  assert.ok(percorsi.includes('catalogo/references/shots/typography/blur-slide.md'));
  assert.deepEqual(percorsi.filter((p) => /\.(mp3|wav)$/i.test(p)), []);
});

test('copiaCatalogo: cartella con spazi e accenti', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'os-engine-copia-'));
  try {
    const sorgente = path.join(tmp, 'sorgente');
    const scrivi = (rel, testo) => {
      const p = path.join(sorgente, ...rel.split('/'));
      fs.mkdirSync(path.dirname(p), { recursive: true });
      fs.writeFileSync(p, testo);
    };
    scrivi('LICENSE', 'Apache');
    scrivi('references/shots/camera/uno.md', '# uno');
    scrivi('references/shots/typography/due.md', '# due');
    scrivi('references/shots/ATTRIBUTION.md', 'attr');
    for (const g of ['aesthetic-rules', 'final-review', 'sound-design', 'music-beat-sync']) scrivi(`references/${g}.md`, 'x');
    scrivi('references/sequences/promo-energy-arc.md', 'x');
    scrivi('references/pipeline.md', 'non copiare');
    scrivi('demos/camera/uno/Uno.tsx', "import { useCurrentFrame } from 'remotion';\nimport { MotionBlur } from '@remotion/motion-blur';\nimport { Look } from '../../_fixtures/Look';\n");
    scrivi('demos/_fixtures/Look.tsx', "import { AbsoluteFill } from \"remotion\";\n");
    scrivi('demos/_legacy/Vecchia.tsx', "import { x } from 'remotion';\n");
    scrivi('demos/ui-entrance/clipcard-looping/Clip.tsx', "import { x } from 'remotion';\n");

    const destinazione = path.join(tmp, 'Video corsi à', 'catalogo');
    fs.mkdirSync(destinazione, { recursive: true });
    fs.writeFileSync(path.join(destinazione, 'LEGGIMI.md'), 'a mano');
    fs.writeFileSync(path.join(destinazione, 'suoni.json'), '[]');
    fs.writeFileSync(path.join(destinazione, 'vecchio.txt'), 'da cancellare');

    const esito = copiaCatalogo({ sorgente, destinazione });
    assert.equal(esito.schede, 2);
    assert.equal(esito.demo, 1);
    assert.ok(esito.esclusi.length >= 2);

    const demo = fs.readFileSync(path.join(destinazione, 'demos', 'camera', 'uno', 'Uno.tsx'), 'utf8');
    assert.match(demo, /from 'os-engine'/);
    assert.ok(!demo.includes('remotion'));
    assert.ok(demo.includes("'../../_fixtures/Look'"));
    assert.ok(fs.readFileSync(path.join(destinazione, 'demos', '_fixtures', 'Look.tsx'), 'utf8').includes('os-engine'));
    assert.ok(!fs.existsSync(path.join(destinazione, 'demos', '_legacy')));
    assert.ok(!fs.existsSync(path.join(destinazione, 'demos', 'ui-entrance')));
    assert.ok(!fs.existsSync(path.join(destinazione, 'references', 'pipeline.md')));
    assert.ok(!fs.existsSync(path.join(destinazione, 'vecchio.txt')));
    assert.equal(fs.readFileSync(path.join(destinazione, 'LEGGIMI.md'), 'utf8'), 'a mano');
    assert.equal(fs.readFileSync(path.join(destinazione, 'suoni.json'), 'utf8'), '[]');
    assert.ok(fs.existsSync(path.join(destinazione, 'references', 'shots', 'ATTRIBUTION.md')));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

// ---------- Verifica del catalogo (sviluppo/verifica-catalogo.mjs) ----------
const PESANTI = !process.env.OS_ENGINE_PESANTI;
const SENZA_COSTANTE = ['CrashImpactReal', 'CrashZoomReal', 'MultiplaneReal', 'FreezeAnnotateReal', 'WhipBrakeReal', 'VerticalTicker'];
const temporanea = (nome) => fs.mkdtempSync(path.join(os.tmpdir(), `os-engine-${nome}-`));
const cancella = (dir) => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });

test('radiceCatalogo: tutte le demo registrate', async () => {
  const dir = temporanea('radice');
  try {
    const { file, composizioni, esclusi } = radiceCatalogo(elencoDemo(), dir);
    assert.ok(fs.existsSync(file));
    // ogni componente esportato dalle demo ha la sua composizione, oppure è escluso con un motivo
    const componenti = [];
    for (const f of tsxDemo().filter((f) => !f.includes(`${path.sep}_`))) {
      for (const m of fs.readFileSync(f, 'utf8').matchAll(/^export const ([A-Z]\w*)\s*:\s*React\.FC\b/gm)) componenti.push(m[1]);
    }
    assert.deepEqual([...composizioni.map((c) => c.componente), ...esclusi.map((e) => e.componente)].sort(), componenti.sort());
    assert.deepEqual(esclusi.map((e) => e.componente), ['VerticalTicker']);
    assert.match(esclusi[0].motivo, /props/);
    const ids = composizioni.map((c) => c.id);
    assert.equal(new Set(ids).size, ids.length);
    for (const c of composizioni) {
      assert.match(c.id, /^[a-zA-Z0-9-]+$/);
      assert.ok(Number.isInteger(c.durata) && c.durata > 0, c.id);
      assert.equal(c.durataStimata, SENZA_COSTANTE.includes(c.componente), c.id);
    }
    const durata = (nome) => composizioni.find((c) => c.componente === nome).durata;
    assert.equal(durata('BlurSlide'), 120); // dalla costante BLUR_SLIDE_DURATION
    assert.equal(durata('SeamTest'), 150); // stesso file di PAGE_WATERFALL_WALL_DURATION
    // dal commento in testa al file
    assert.deepEqual(['CrashImpactReal', 'CrashZoomReal', 'MultiplaneReal', 'FreezeAnnotateReal', 'WhipBrakeReal'].map(durata), [126, 132, 165, 158, 130]);
    const testo = fs.readFileSync(file, 'utf8');
    assert.match(testo, /registerRoot/);
    assert.match(testo, /width=\{1920\} height=\{1080\} fps=\{30\}/);
  } finally {
    cancella(dir);
  }
});

test('catalogo: tutte le demo compilano', async () => {
  const dir = temporanea('compila-catalogo');
  try {
    const { file } = radiceCatalogo(elencoDemo(), dir);
    fs.mkdirSync(path.join(dir, 'public'));
    const { html } = await compila({ ingresso: file, publicDir: path.join(dir, 'public'), cartella: path.join(dir, 'pagina') });
    assert.ok(fs.existsSync(html));
    assert.ok(fs.statSync(path.join(dir, 'pagina', 'bundle.js')).size > 100000);
  } finally {
    cancella(dir);
  }
});

test('verificaCatalogo: tre demo', async () => {
  const base = temporanea('verifica');
  const uscita = path.join(base, 'Video corsi à', 'verifica è'); // spazi e accenti nella cartella di uscita
  try {
    const solo = ['typography/blur-slide', 'camera/crash-zoom-punch', 'typography/lead-word-zoom-assemble'];
    const { esiti } = await verificaCatalogo({ uscita, solo, processi: 2 });
    assert.deepEqual(esiti.map((e) => e.id).sort(), [
      'camera-crash-zoom-punch-CrashImpactReal', 'camera-crash-zoom-punch-CrashZoomReal',
      'typography-blur-slide-BlurSlide', 'typography-lead-word-zoom-assemble-LeadWordZoomAssemble',
    ]);
    for (const e of esiti) assert.equal(e.stato, 'ok', `${e.id}: ${e.stato} ${e.messaggio ?? ''}`);
    const riepilogo = JSON.parse(fs.readFileSync(path.join(uscita, 'riepilogo.json'), 'utf8'));
    assert.deepEqual(riepilogo.conteggi, { ok: 4 });
    assert.equal(riepilogo.composizioni.find((c) => c.componente === 'BlurSlide').fotogrammi.join(), '0,60,119');
    const foglio = decodificaPng(fs.readFileSync(path.join(uscita, 'foglio.png')));
    assert.deepEqual([foglio.w, foglio.h], [4 * 384, 4 * 216]); // etichetta + 3 fotogrammi, una riga per composizione
  } finally {
    cancella(base);
  }
});

test('verificaCatalogo: schermata mancante', async () => {
  const uscita = temporanea('verifica-mancante');
  const vuota = temporanea('public-vuota');
  try {
    const { esiti } = await verificaCatalogo({ uscita, solo: ['camera/crash-zoom-punch'], publicDir: vuota });
    assert.equal(esiti.length, 2);
    for (const e of esiti) {
      assert.equal(e.stato, 'errore', e.id);
      assert.match(e.messaggio, /textures\/live\/[\w-]+\.png/);
    }
  } finally {
    cancella(uscita);
    cancella(vuota);
  }
});

test('fotogrammaVuoto: tinta unita e immagine', async () => {
  const png = (riempi) => {
    const dir = temporanea('vuoto');
    const file = path.join(dir, 'f.png');
    execFileSync(percorsoFfmpeg(), ['-v', 'error', '-y', '-f', 'lavfi', '-i', riempi, '-frames:v', '1', file]);
    const buf = fs.readFileSync(file);
    cancella(dir);
    return buf;
  };
  assert.equal(fotogrammaVuoto(png('color=c=0x102030:s=64x36')), true);
  assert.equal(fotogrammaVuoto(png('testsrc=s=64x36')), false);
});

test('verificaCatalogo completa', { skip: PESANTI, timeout: 60 * 60 * 1000 }, async () => {
  const uscita = temporanea('verifica-completa');
  try {
    const { esiti } = await verificaCatalogo({ uscita });
    assert.ok(esiti.length >= 150);
    assert.deepEqual(esiti.filter((e) => e.stato !== 'ok').map((e) => `${e.id}: ${e.stato} ${e.messaggio ?? ''}`), []);
  } finally {
    cancella(uscita);
  }
});

test('stimaDurata: legge anche i file con fine riga Windows (CRLF)', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'os-engine-crlf-'));
  try {
    const scheda = path.join(dir, 'scheda.md');
    const commento = '// Crash impact\r\n// 30fps，共 126f\r\n\r\nimport x from "y";\r\n';
    for (const [testo, atteso] of [[commento, 126], [commento.replace(/\r\n/g, '\n'), 126]]) {
      assert.equal(stimaDurata(testo, scheda), atteso);
    }
    assert.equal(stimaDurata('import x from "y";\r\n', scheda), 150); // niente commento né scheda: predefinita
    fs.writeFileSync(scheda, '名称: x\r\n时长: demo 165f\r\n其他: y\r\n');
    assert.equal(stimaDurata('import x from "y";\r\n', scheda), 165);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('stimaDurata: legge anche i file tradotti in italiano', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'os-engine-italiano-'));
  try {
    const scheda = path.join(dir, 'scheda.md');
    assert.equal(stimaDurata('// Impatto\n// 30fps, in tutto 126f\n\nimport x from "y";\n', scheda), 126);
    fs.writeFileSync(scheda, 'name: x\ndurata: demo 165f\naltro: y\n');
    assert.equal(stimaDurata('import x from "y";\n', scheda), 165);
    fs.writeFileSync(scheda, 'name: x\ndurata: in tutto 140f\n');
    assert.equal(stimaDurata('import x from "y";\n', scheda), 140);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
