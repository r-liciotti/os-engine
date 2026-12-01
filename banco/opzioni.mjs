// Banco di prova: opzioni del comando e opzioni da passare al render delle due versioni.

export const SCENE_AMMESSE = ['paper', 'icone', 'drone'];

// Predefiniti attuali del motore (render/render.mjs: SCHEDE = 4, PROCESSI = 1). Il banco li passa sempre espliciti a
// tutte e due le versioni, così il confronto misura la modifica e non un cambio di predefinito.
export const PREDEFINITI_RENDER = { schede: 4, processi: 1 };

export const USO =
  'Uso: npm run banco -- --contro <tag|commit|ramo> [--giri N] [--processi N] [--schede N] [--solo paper,icone,drone]\n' +
  '                      [--corso <descrittore.json>]\n' +
  '     npm run banco -- --pulisci        (rimuove le copie di lavoro delle versioni di riferimento)';

const CON_VALORE = new Set(['--contro', '--giri', '--processi', '--schede', '--solo', '--corso']);

function intero(nome, valore) {
  const n = Number(valore);
  if (!Number.isInteger(n) || n < 1) throw new Error(`--${nome} deve essere un intero maggiore di zero: ${valore}`);
  return n;
}

export function leggiOpzioni(argv) {
  const o = {};
  let pulisci = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help' || a === '--aiuto') return { aiuto: true };
    if (a === '--pulisci') {
      pulisci = true;
      continue;
    }
    const [nome, valoreUguale] = a.split(/=(.*)/s, 2);
    if (!CON_VALORE.has(nome)) throw new Error(`Opzione sconosciuta: ${nome}`);
    const valore = valoreUguale ?? argv[++i];
    if (valore === undefined) throw new Error(`Valore mancante per ${nome}`);
    o[nome.slice(2)] = valore;
  }
  if (!pulisci && !o.contro) throw new Error('Manca --contro: la versione di riferimento (tag, commit o ramo git)');
  const solo = o.solo?.split(',').map((s) => s.trim());
  for (const s of solo ?? []) if (!SCENE_AMMESSE.includes(s)) throw new Error(`--solo: scena sconosciuta "${s}" (ammesse: ${SCENE_AMMESSE.join(', ')})`);
  return {
    contro: o.contro ?? null,
    giri: o.giri === undefined ? 3 : intero('giri', o.giri),
    processi: o.processi === undefined ? null : intero('processi', o.processi),
    schede: o.schede === undefined ? null : intero('schede', o.schede),
    solo: solo ?? null,
    corso: o.corso ?? null,
    pulisci,
    aiuto: false,
  };
}

// Le opzioni --xxx citate nel testo d'uso del render di una versione (node render/render.mjs --help).
export function opzioniSupportate(testoAiuto) {
  return new Set(testoAiuto.match(/--[a-z][a-z-]*/g) ?? []);
}

export function argomentiRender({ processi, schede }, supportatePrima, supportateDopo) {
  const valori = { schede: schede ?? PREDEFINITI_RENDER.schede, processi: processi ?? PREDEFINITI_RENDER.processi };
  const args = [];
  for (const [nome, valore] of Object.entries(valori)) {
    for (const [versione, supportate] of [['prima', supportatePrima], ['dopo', supportateDopo]]) {
      if (!supportate.has(`--${nome}`)) throw new Error(`--${nome} non è supportata dalla versione ${versione}`);
    }
    args.push(`--${nome}`, String(valore));
  }
  return args;
}
