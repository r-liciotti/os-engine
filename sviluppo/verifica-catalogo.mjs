// Verifica del catalogo (progetto 2026-12-02, §7.5): ogni demo di catalogo/demos compila e si rende col motore.
// Per ogni componente esportato da una demo: una <Composition> 1920×1080 a 30 fps con la durata della sua costante
// <NOME>_DURATION; tre fotogrammi (inizio, metà, fine) con renderFotogrammi; stato ok / compilazione / errore / vuoto;
// foglio di controllo (foglio.png, una riga per composizione: etichetta + 3 miniature 384×216) e riepilogo.json.
// Uso: npm run catalogo [-- --solo categoria/nome,categoria/nome] [--uscita cartella] [--processi n] [--schede n]
import { buildSync } from 'esbuild';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { elencoDemo, percorsoCatalogo } from '../render/catalogo.mjs';
import { ffmpeg } from '../render/ffmpeg.mjs';
import { decodificaPng } from '../render/png-media.mjs';
import { renderFotogrammi } from '../render/render.mjs';

const RADICE = path.resolve(import.meta.dirname, '..');
const TEMPO = path.join(RADICE, 'tempo', 'index.tsx');
const LATO = { w: 384, h: 216 }; // miniature del foglio
const RIGHE_PER_PARTE = 20;
const DURATA_PREDEFINITA = 150;
const ETICHETTE = path.join(import.meta.dirname, 'etichette-catalogo.tsx');

function* tsxSotto(cartella) {
  for (const voce of fs.readdirSync(cartella, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const p = path.join(cartella, voce.name);
    if (voce.isDirectory()) yield* tsxSotto(p);
    else if (voce.name.endsWith('.tsx')) yield p;
  }
}

const maiuscolo = (nome) => nome.replace(/([a-z0-9])([A-Z])/g, '$1_$2').replace(/([A-Z])([A-Z][a-z])/g, '$1_$2').toUpperCase();

// Durata di un file senza costante <NOME>_DURATION: dal commento in testa al file («30fps, in tutto 130f»,
// nell'originale cinese «30fps，共 130f»), poi dalla riga «durata:» della scheda («demo 165f», «in tutto 158f»;
// nell'originale «时长:», «全程 158f»); altrimenti DURATA_PREDEFINITA.
export function stimaDurata(testo, scheda) {
  const righe = testo.split(/\r?\n/); // anche file con fine riga Windows (checkout con autocrlf)
  const fine = righe.findIndex((r) => !/^\s*(\/\/.*)?$/.test(r));
  const testa = righe.slice(0, fine === -1 ? righe.length : fine).join('\n');
  const m = /(?:共|全程|in tutto)\s*(\d+)\s*f\b|\d+\s*fps\s*[，,]\s*(\d+)\s*f\b/.exec(testa);
  if (m) return Number(m[1] ?? m[2]);
  if (fs.existsSync(scheda)) {
    const riga = fs.readFileSync(scheda, 'utf8').split(/\r?\n/).find((r) => /^(?:时长|durata)\s*[:：]/.test(r)) ?? '';
    const s = /(?:demo|全程|in tutto)\s*(\d+)\s*f\b/.exec(riga);
    if (s) return Number(s[1]);
  }
  return DURATA_PREDEFINITA;
}

// Percorso d'importazione di `file` dalla cartella della radice (barre normali; assoluto se su un altro disco).
// Percorsi reali: esbuild risolve le importazioni dal percorso reale della radice (su Mac os.tmpdir() è
// /var/folders/…, collegamento a /private/var/folders/…), e un percorso relativo calcolato dall'altro sbaglierebbe.
function importazione(cartella, file) {
  const da = fs.realpathSync(cartella);
  const a = fs.realpathSync(file);
  const rel = path.relative(da, a);
  if (path.isAbsolute(rel)) return a.split(path.sep).join('/');
  const p = rel.split(path.sep).join('/');
  return p.startsWith('.') ? p : `./${p}`;
}

// Valori delle costanti di durata: possono essere espressioni (`= DUR`, `= INTRO + CYCLES * BEAT + FIN + 48`), quindi
// si calcolano davvero: un solo bundle per Node (esbuild, come la pagina di render) che le riesporta tutte.
function valutaCostanti(richieste) {
  if (richieste.length === 0) return [];
  const righe = richieste.map(({ file, costante }, i) => `export { ${costante} as d${i} } from ${JSON.stringify(file)};`);
  const { outputFiles } = buildSync({
    stdin: { contents: righe.join('\n'), resolveDir: RADICE, sourcefile: 'durate-catalogo.js', loader: 'js' },
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    jsx: 'automatic',
    alias: { 'os-engine': TEMPO },
    nodePaths: [path.join(RADICE, 'node_modules')],
    logLevel: 'silent',
  });
  const modulo = { exports: {} };
  new Function('module', 'exports', 'require', outputFiles[0].text)(modulo, modulo.exports, createRequire(path.join(RADICE, 'package.json')));
  return richieste.map(({ file, costante }, i) => {
    const v = modulo.exports[`d${i}`];
    if (!Number.isInteger(v) || v <= 0) throw new Error(`${file}: ${costante} non è un numero intero di fotogrammi maggiore di zero (valore: ${JSON.stringify(v)})`);
    return v;
  });
}

/**
 * Scrive in `cartella` una radice (radice-catalogo.tsx) con una <Composition> per ogni componente esportato dalle demo,
 * con la durata della costante <NOME>_DURATION del suo file (quella col nome del componente, altrimenti l'unica del file);
 * senza costante la durata si stima (stimaDurata) e `durataStimata` è vero.
 * I componenti con props dichiarate (React.FC<Tipo>) non si registrano: sono pezzi usati da altre demo
 * e senza props non si disegnano (vanno in `esclusi`).
 */
export function radiceCatalogo(demo, cartella) {
  fs.mkdirSync(cartella, { recursive: true });
  const file = path.join(cartella, 'radice-catalogo.tsx');
  const composizioni = [];
  const esclusi = [];
  const importazioni = [];
  const richieste = []; // costanti da calcolare: { file, costante, voce }
  for (const d of demo) {
    const scheda = path.join(percorsoCatalogo(), 'references', 'shots', d.categoria, `${d.nome}.md`);
    for (const tsx of tsxSotto(d.cartella)) {
      const testo = fs.readFileSync(tsx, 'utf8');
      const costanti = [...testo.matchAll(/^export const ([A-Z0-9_]+_DURATION)\b/gm)].map((m) => m[1]);
      const nomi = [];
      for (const m of testo.matchAll(/^export const ([A-Z]\w*)\s*:\s*React\.FC(<)?/gm)) {
        const componente = m[1];
        if (m[2]) {
          esclusi.push({ componente, file: tsx, motivo: 'componente con props dichiarate, usato da altre demo: senza props non si disegna' });
          continue;
        }
        const propria = `${maiuscolo(componente)}_DURATION`;
        const costante = costanti.includes(propria) ? propria : costanti.length === 1 ? costanti[0] : null;
        const voce = {
          id: `${d.categoria}-${d.nome}-${componente}`,
          componente,
          file: tsx,
          durata: costante ? 0 : stimaDurata(testo, scheda),
          durataStimata: !costante,
          categoria: d.categoria,
          nome: d.nome,
        };
        if (costante) richieste.push({ file: tsx, costante, voce });
        nomi.push(`${componente} as C${composizioni.length}`);
        composizioni.push(voce);
      }
      if (nomi.length) importazioni.push(`import { ${nomi.join(', ')} } from ${JSON.stringify(importazione(cartella, tsx))};`);
    }
  }
  valutaCostanti(richieste).forEach((durata, i) => { richieste[i].voce.durata = durata; });
  fs.writeFileSync(
    file,
    '// Generato da sviluppo/verifica-catalogo.mjs: una composizione per ogni demo del catalogo.\n' +
      "import { Composition, registerRoot } from 'os-engine';\n" +
      `${importazioni.join('\n')}\n\n` +
      'const Radice = () => (\n  <>\n' +
      composizioni.map((c, i) => `    <Composition id=${JSON.stringify(c.id)} component={C${i}} durationInFrames={${c.durata}} width={1920} height={1080} fps={30} />\n`).join('') +
      '  </>\n);\n\nregisterRoot(Radice);\n',
  );
  return { file, composizioni, esclusi };
}

/** Vero se tutti i pixel del PNG differiscono dal primo per meno di 2 livelli in ogni canale (tinta unita). */
export function fotogrammaVuoto(png) {
  const { px, canali } = decodificaPng(png);
  const primo = px.subarray(0, canali);
  for (let i = canali; i < px.length; i += canali) {
    for (let c = 0; c < canali; c++) if (Math.abs(px[i + c] - primo[c]) >= 2) return false;
  }
  return true;
}

// Messaggio leggibile di un errore di esbuild (compilazione) o del render.
function messaggio(e) {
  if (Array.isArray(e?.errors) && e.errors.length) {
    return e.errors.map((x) => `${x.location ? `${x.location.file}:${x.location.line}: ` : ''}${x.text}`).join('\n');
  }
  return String(e?.message ?? e);
}

// public/ delle demo: le schermate di catalogo/demos/_textures si leggono come staticFile('textures/live/…').
function preparaPublic(cartella) {
  const pub = path.join(cartella, 'public');
  fs.cpSync(path.join(percorsoCatalogo(), 'demos', '_textures'), path.join(pub, 'textures', 'live'), { recursive: true });
  return pub;
}

/**
 * Verifica le demo del catalogo (tutte, o `solo` ['categoria/nome', …]) e scrive in `uscita` foglio.png
 * (e foglio-1.png, foglio-2.png, … da RIGHE_PER_PARTE righe se le righe sono di più) e riepilogo.json.
 * `processi`: render contemporanei (un Chrome ciascuno); `schede`: schede di Chrome per render.
 * `publicDir`: cartella public al posto delle schermate del catalogo (per i test).
 * Stato «vuoto»: tutti e tre i fotogrammi sono a tinta unita (un fotogramma vuoto da solo è lecito: dissolvenze, lampi).
 */
export async function verificaCatalogo({ uscita, solo, schede = 3, processi = 4, publicDir, suEsito = () => {} }) {
  if (!uscita) throw new Error('uscita mancante: la cartella del foglio e del riepilogo');
  for (const [nome, v] of Object.entries({ schede, processi })) {
    if (!Number.isInteger(v) || v <= 0) throw new Error(`${nome} deve essere un numero intero maggiore di zero (valore: ${JSON.stringify(v)})`);
  }
  uscita = path.resolve(uscita);
  const inizio = Date.now();
  let demo = elencoDemo();
  if (solo) {
    const chiavi = new Set(demo.map((d) => `${d.categoria}/${d.nome}`));
    const ignote = solo.filter((s) => !chiavi.has(s));
    if (ignote.length) throw new Error(`Demo sconosciute: ${ignote.join(', ')} (forma: categoria/nome)`);
    demo = demo.filter((d) => solo.includes(`${d.categoria}/${d.nome}`));
  }
  fs.mkdirSync(uscita, { recursive: true });
  const lavoro = fs.mkdtempSync(path.join(os.tmpdir(), 'os-engine-verifica-catalogo-'));
  try {
    const pub = publicDir ? path.resolve(publicDir) : preparaPublic(lavoro);
    // Una radice per demo: un errore di una demo (anche all'importazione) non tocca le altre.
    const voci = demo.flatMap((d, i) => {
      const { file, composizioni } = radiceCatalogo([d], path.join(lavoro, 'radici', String(i)));
      return composizioni.map((c) => ({ ...c, ingresso: file }));
    });
    if (voci.length === 0) throw new Error('Nessuna composizione da verificare');
    const esiti = new Array(voci.length);
    let prossimo = 0;
    const lavora = async () => {
      while (prossimo < voci.length) {
        const i = prossimo++;
        esiti[i] = await verificaUna(voci[i], { pub, lavoro, schede });
        suEsito(esiti[i], voci[i]);
      }
    };
    await Promise.all(Array.from({ length: Math.min(processi, voci.length) }, lavora));

    // Foglio: una riga per composizione (etichetta + 3 miniature), poi le righe impilate.
    const righe = path.join(lavoro, 'righe');
    fs.mkdirSync(righe);
    const pngEtichette = await renderFotogrammi({
      ingresso: ETICHETTE,
      composizione: 'etichette',
      props: { righe: voci.map((v, i) => etichetta(v, esiti[i])) },
      fotogrammi: voci.map((_, i) => i),
      cartella: path.join(lavoro, 'etichette'),
      publicDir: pub,
      schede: Math.min(4, voci.length),
      processi: 1,
    });
    voci.forEach((v, i) => componiRiga(pngEtichette[i], esiti[i].png, path.join(righe, `${String(i + 1).padStart(5, '0')}.png`)));
    const foglio = path.join(uscita, 'foglio.png');
    impila(righe, 1, voci.length, foglio);
    const parti = [];
    for (const vecchia of fs.readdirSync(uscita).filter((n) => /^foglio-\d+\.png$/.test(n))) fs.rmSync(path.join(uscita, vecchia));
    if (voci.length > RIGHE_PER_PARTE) {
      for (let da = 0; da < voci.length; da += RIGHE_PER_PARTE) {
        const parte = path.join(uscita, `foglio-${parti.length + 1}.png`);
        impila(righe, da + 1, Math.min(RIGHE_PER_PARTE, voci.length - da), parte);
        parti.push(parte);
      }
    }

    const conteggi = {};
    for (const e of esiti) conteggi[e.stato] = (conteggi[e.stato] ?? 0) + 1;
    const riepilogo = path.join(uscita, 'riepilogo.json');
    fs.writeFileSync(
      riepilogo,
      `${JSON.stringify(
        {
          data: new Date().toISOString(),
          durataS: Math.round((Date.now() - inizio) / 1000),
          conteggi,
          composizioni: voci.map((v, i) => ({
            id: v.id,
            categoria: v.categoria,
            nome: v.nome,
            componente: v.componente,
            file: path.relative(percorsoCatalogo(), v.file).split(path.sep).join('/'),
            durata: v.durata,
            durataStimata: v.durataStimata,
            stato: esiti[i].stato,
            ...(esiti[i].messaggio ? { messaggio: esiti[i].messaggio } : {}),
            fotogrammi: esiti[i].fotogrammi,
            vuoti: esiti[i].vuoti,
          })),
        },
        null,
        2,
      )}\n`,
    );
    return {
      esiti: esiti.map(({ id, stato, messaggio: m }) => ({ id, stato, ...(m ? { messaggio: m } : {}) })),
      foglio,
      parti,
      riepilogo,
    };
  } finally {
    fs.rmSync(lavoro, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  }
}

// Tre fotogrammi di una composizione; i PNG restano in <lavoro>/fotogrammi/<id> per il foglio.
// Non lancia mai: un errore (render o lettura dei PNG) diventa uno stato, così gli altri render in corso non restano orfani.
async function verificaUna(v, { pub, lavoro, schede }) {
  const fotogrammi = [...new Set([0, Math.floor(v.durata / 2), v.durata - 1])];
  const cartella = path.join(lavoro, 'fotogrammi', v.id);
  const base = { id: v.id, fotogrammi, vuoti: null, png: null };
  try {
    const png = await renderFotogrammi({ ingresso: v.ingresso, composizione: v.id, fotogrammi, cartella, publicDir: pub, schede, processi: 1, attesaS: 120 });
    const vuoti = png.map((p) => fotogrammaVuoto(fs.readFileSync(p)));
    const vuoto = vuoti.every(Boolean);
    return { ...base, png, vuoti, stato: vuoto ? 'vuoto' : 'ok', ...(vuoto ? { messaggio: 'tutti i fotogrammi sono a tinta unita' } : {}) };
  } catch (e) {
    return { ...base, stato: Array.isArray(e?.errors) ? 'compilazione' : 'errore', messaggio: messaggio(e) };
  }
}

const etichetta = (v, e) => ({
  titolo: `${v.categoria}/${v.nome}`,
  componente: v.componente,
  stato: e.stato,
  durata: `${v.durata} f${v.durataStimata ? ' (stimata)' : ''} · ${e.fotogrammi.join(' / ')}`,
  ...(e.messaggio ? { messaggio: e.messaggio.slice(0, 300) } : {}),
});

// Riga del foglio: etichetta + 3 miniature LATO (grigie se il render non c'è).
function componiRiga(pngEtichetta, png, uscita) {
  const ingressi = ['-i', pngEtichetta];
  const fotogrammi = png ?? [];
  for (let i = 0; i < 3; i++) {
    const p = fotogrammi[Math.min(i, fotogrammi.length - 1)];
    if (p) ingressi.push('-i', p);
    else ingressi.push('-f', 'lavfi', '-i', `color=c=0x2a2a2a:s=${LATO.w}x${LATO.h}`);
  }
  const scale = [0, 1, 2, 3].map((i) => `[${i}:v]scale=${LATO.w}:${LATO.h},format=rgb24[v${i}]`).join(';');
  ffmpeg([...ingressi, '-filter_complex', `${scale};[v0][v1][v2][v3]hstack=inputs=4`, '-frames:v', '1', uscita]);
}

// Impila `quante` righe a partire dalla numero `da` (righe/00001.png, …) in un PNG.
function impila(righe, da, quante, uscita) {
  ffmpeg(['-start_number', String(da), '-i', path.join(righe, '%05d.png'), '-vf', `tile=1x${quante}`, '-frames:v', '1', uscita]);
}

function leggiArgomenti(argv) {
  const opzioni = { uscita: path.join(os.tmpdir(), 'os-engine-verifica-catalogo') };
  for (let i = 0; i < argv.length; i++) {
    const valore = () => {
      if (argv[i + 1] === undefined) throw new Error(`${argv[i]}: manca il valore`);
      return argv[++i];
    };
    const numero = (v) => {
      const n = Number(v);
      if (!Number.isInteger(n) || n <= 0) throw new Error(`${argv[i - 1]}: serve un numero intero maggiore di zero (valore: ${v})`);
      return n;
    };
    if (argv[i] === '--solo') opzioni.solo = valore().split(',').map((s) => s.trim()).filter(Boolean);
    else if (argv[i] === '--uscita') opzioni.uscita = path.resolve(valore());
    else if (argv[i] === '--processi') opzioni.processi = numero(valore());
    else if (argv[i] === '--schede') opzioni.schede = numero(valore());
    else throw new Error(`Argomento sconosciuto: ${argv[i]} (validi: --solo, --uscita, --processi, --schede)`);
  }
  return opzioni;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  try {
    const opzioni = leggiArgomenti(process.argv.slice(2));
    const r = await verificaCatalogo({
      ...opzioni,
      suEsito: (e, v) => console.log(`${e.stato.padEnd(12)} ${v.categoria}/${v.nome} ${v.componente}${e.messaggio ? ` — ${e.messaggio.split('\n')[0]}` : ''}`),
    });
    const conteggi = {};
    for (const e of r.esiti) conteggi[e.stato] = (conteggi[e.stato] ?? 0) + 1;
    console.log(`\n${r.esiti.length} composizioni: ${Object.entries(conteggi).map(([s, n]) => `${n} ${s}`).join(', ')}`);
    console.log(`Foglio: ${r.foglio}${r.parti.length ? ` (in ${r.parti.length} parti: foglio-1.png, …)` : ''}`);
    console.log(`Riepilogo: ${r.riepilogo}`);
    process.exitCode = r.esiti.every((e) => e.stato === 'ok') ? 0 : 1;
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
