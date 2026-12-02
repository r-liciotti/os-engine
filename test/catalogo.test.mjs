import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { elencoSchede, elencoDemo, percorsoCatalogo } from '../render/catalogo.mjs';
import { copiaCatalogo } from '../sviluppo/copia-catalogo.mjs';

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
