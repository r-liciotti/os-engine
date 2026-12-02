// Copia le schede e le demo di video-shotcraft (Apache-2.0) in catalogo/, riscrivendo le importazioni
// da `remotion` e `@remotion/motion-blur` in `os-engine`. Uso: node sviluppo/copia-catalogo.mjs [sorgente]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const RADICE = path.resolve(import.meta.dirname, '..');
const SORGENTE_PREDEFINITA = path.join(os.homedir(), '.claude', 'skills', 'video-shotcraft');
// File di catalogo/ che non si rigenerano: scritti a mano o prodotti da altri script.
const CONSERVATI = new Set(['LEGGIMI.md', 'NOTICE', 'suoni.json']);
const GUIDE = ['aesthetic-rules.md', 'final-review.md', 'sound-design.md', 'music-beat-sync.md'];
// Percorsi (relativi alla sorgente, con `/`) che non si copiano, con il motivo.
const ESCLUSI = [
  'demos/_legacy',
  'demos/ui-entrance/clipcard-looping',
];

const RE_IMPORT = /import\s*\{([^}]*)\}\s*from\s*(['"])(?:remotion|@remotion\/motion-blur)\2;?[ \t]*(\r?\n)?/g;

/** Riscrive le importazioni da remotion e @remotion/motion-blur in una sola da os-engine. */
export function riscriviImportazioni(testo) {
  const trovate = [...testo.matchAll(RE_IMPORT)];
  if (trovate.length === 0) return testo;
  const nomi = [];
  for (const m of trovate) {
    for (const n of m[1].split(',').map((s) => s.trim()).filter(Boolean)) if (!nomi.includes(n)) nomi.push(n);
  }
  const quote = trovate[0][2];
  let primo = true;
  return testo.replace(RE_IMPORT, (_, __, ___, fineRiga = '') => {
    if (!primo) return '';
    primo = false;
    return `import { ${nomi.join(', ')} } from ${quote}os-engine${quote};${fineRiga}`;
  });
}

function copiaFile(da, a) {
  fs.mkdirSync(path.dirname(a), { recursive: true });
  if (/\.(tsx?)$/.test(da)) fs.writeFileSync(a, riscriviImportazioni(fs.readFileSync(da, 'utf8')));
  else fs.copyFileSync(da, a);
}

function copiaCartella(da, a, relativa, contatori) {
  for (const voce of fs.readdirSync(da, { withFileTypes: true })) {
    const rel = `${relativa}/${voce.name}`;
    if (voce.name === '.DS_Store') continue;
    if (ESCLUSI.includes(rel)) continue;
    if (voce.isDirectory()) copiaCartella(path.join(da, voce.name), path.join(a, voce.name), rel, contatori);
    else {
      copiaFile(path.join(da, voce.name), path.join(a, voce.name));
      contatori.file.push(rel);
    }
  }
}

/**
 * Copia il catalogo da `sorgente` in `destinazione`, svuotandola prima (tranne LEGGIMI.md, NOTICE e suoni.json).
 * Restituisce il numero di schede e di demo copiate e l'elenco dei percorsi esclusi che esistono nella sorgente.
 */
export function copiaCatalogo({ sorgente, destinazione }) {
  if (!fs.existsSync(path.join(sorgente, 'references', 'shots'))) {
    throw new Error(`Sorgente non valida: manca references/shots in ${sorgente}`);
  }
  fs.mkdirSync(destinazione, { recursive: true });
  for (const voce of fs.readdirSync(destinazione)) {
    if (!CONSERVATI.has(voce)) fs.rmSync(path.join(destinazione, voce), { recursive: true, force: true });
  }

  const contatori = { file: [] };
  copiaFile(path.join(sorgente, 'LICENSE'), path.join(destinazione, 'LICENSE'));
  copiaCartella(path.join(sorgente, 'references', 'shots'), path.join(destinazione, 'references', 'shots'), 'references/shots', contatori);
  for (const g of GUIDE) copiaFile(path.join(sorgente, 'references', g), path.join(destinazione, 'references', g));
  copiaFile(
    path.join(sorgente, 'references', 'sequences', 'promo-energy-arc.md'),
    path.join(destinazione, 'references', 'sequences', 'promo-energy-arc.md'),
  );
  copiaCartella(path.join(sorgente, 'demos'), path.join(destinazione, 'demos'), 'demos', contatori);

  const schede = contatori.file.filter((f) => /^references\/shots\/[^/]+\/[^/]+\.md$/.test(f)).length;
  const demo = new Set(
    contatori.file
      .map((f) => f.split('/'))
      .filter((p) => p[0] === 'demos' && p.length >= 4 && !p[1].startsWith('_') && !p[2].startsWith('_'))
      .map((p) => `${p[1]}/${p[2]}`),
  ).size;
  const esclusi = ESCLUSI.filter((e) => fs.existsSync(path.join(sorgente, ...e.split('/'))));
  return { schede, demo, esclusi };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const sorgente = path.resolve(process.argv[2] ?? SORGENTE_PREDEFINITA);
  const esito = copiaCatalogo({ sorgente, destinazione: path.join(RADICE, 'catalogo') });
  console.log(`Copiate ${esito.schede} schede e ${esito.demo} demo da ${sorgente}`);
  console.log(`Esclusi: ${esito.esclusi.join(', ')}`);
}
