// Banco di prova: la versione di riferimento («prima») in una copia di lavoro git, installata e riusata tra un banco
// e l'altro in <os.tmpdir()>/os-engine-banco/<commit di 12 caratteri>/.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const CARTELLA_COPIE = path.join(os.tmpdir(), 'os-engine-banco');

const git = (radice, args) => execFileSync('git', args, { cwd: radice, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

export function risolviRiferimento(ref, radice) {
  let commit;
  try {
    commit = git(radice, ['rev-parse', '--verify', '--quiet', `${ref}^{commit}`]);
  } catch {
    throw new Error(`Riferimento git sconosciuto: ${ref}`);
  }
  if (!/^[0-9a-f]{40}$/.test(commit)) throw new Error(`Riferimento git sconosciuto: ${ref}`);
  return { commit, breve: commit.slice(0, 12) };
}

export function statoCartella(radice) {
  const modificati = git(radice, ['status', '--porcelain']).split('\n').filter(Boolean).length;
  return { commit: git(radice, ['rev-parse', 'HEAD']), modificati };
}

// npm senza shell, anche su Windows (dove npm.cmd non si avvia con execFile): il suo npm-cli.js con questo Node.
function npmCli() {
  // dal PATH: su Mac/Linux `npm` è un collegamento a npm-cli.js (Homebrew lo mette in /usr/local/bin, lontano dal
  // Node di Cellar); su Windows npm.cmd sta accanto a node_modules\npm\bin\npm-cli.js
  const dalPath = (process.env.PATH ?? '').split(path.delimiter).filter(Boolean).flatMap((dir) => {
    if (process.platform === 'win32') return [path.join(dir, 'node_modules', 'npm', 'bin', 'npm-cli.js')];
    try {
      return [fs.realpathSync(path.join(dir, 'npm'))];
    } catch {
      return [];
    }
  });
  const candidati = [
    process.env.npm_execpath,
    path.join(path.dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npm-cli.js'),
    path.join(path.dirname(process.execPath), '..', 'lib', 'node_modules', 'npm', 'bin', 'npm-cli.js'),
    ...dalPath,
  ];
  const trovato = candidati.find((c) => c && c.endsWith('.js') && fs.existsSync(c));
  if (!trovato) throw new Error('npm non trovato accanto a Node: lancia il banco con npm run banco');
  return trovato;
}

function copiaValida(cartella, commit) {
  try {
    return fs.existsSync(path.join(cartella, 'render', 'render.mjs')) && git(cartella, ['rev-parse', 'HEAD']) === commit;
  } catch {
    return false;
  }
}

// Una copia è installata solo se npm ci è arrivato in fondo: node_modules da solo può essere il resto di un npm ci
// interrotto (Ctrl+C, rete), che il banco riuserebbe con render falliti per moduli mancanti.
const SEGNALE = '.banco-pronto';
export const copiaInstallata = (cartella) => fs.existsSync(path.join(cartella, SEGNALE));
export const segnaInstallata = (cartella) => fs.writeFileSync(path.join(cartella, SEGNALE), `${new Date().toISOString()}\n`);

export async function preparaRiferimento(ref, radice, { log = console.error } = {}) {
  const { commit, breve } = risolviRiferimento(ref, radice);
  const cartella = path.join(CARTELLA_COPIE, breve);
  if (!copiaValida(cartella, commit)) {
    fs.rmSync(cartella, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    git(radice, ['worktree', 'prune']);
    fs.mkdirSync(CARTELLA_COPIE, { recursive: true });
    log(`[banco] copia di lavoro di ${ref} (${breve}) in ${cartella}`);
    git(radice, ['worktree', 'add', '--detach', cartella, commit]);
  }
  if (!copiaInstallata(cartella)) {
    log(`[banco] npm ci nella copia di ${ref} (può richiedere un minuto)`);
    fs.rmSync(path.join(cartella, SEGNALE), { force: true });
    execFileSync(process.execPath, [npmCli(), 'ci', '--no-audit', '--no-fund'], { cwd: cartella, stdio: ['ignore', 'ignore', 'inherit'] });
    segnaInstallata(cartella);
  }
  // Strumenti: stessi della cartella attuale se le versioni coincidono; altrimenti una cartella propria, perché FFmpeg
  // ha un solo posto nella cartella strumenti e le due versioni se lo sovrascriverebbero a vicenda.
  const versioni = (dir) => fs.readFileSync(path.join(dir, 'render', 'versioni-strumenti.json'));
  let env = {};
  if (!versioni(cartella).equals(versioni(radice))) {
    env = { OS_ENGINE_STRUMENTI: path.join(cartella, '.strumenti') };
    log(`[banco] strumenti diversi per ${ref}: preparo ${env.OS_ENGINE_STRUMENTI} (sul Mac FFmpeg si compila, 20-25 minuti la prima volta)`);
    execFileSync(process.execPath, [path.join(cartella, 'render', 'scarica-strumenti.mjs')], {
      cwd: cartella,
      env: { ...process.env, ...env },
      stdio: ['ignore', 'inherit', 'inherit'],
    });
  }
  return { cartella, commit, breve, env };
}

// Rimuove tutte le copie di lavoro del banco; restituisce quante.
export async function pulisciRiferimenti(radice) {
  const base = fs.existsSync(CARTELLA_COPIE) ? fs.realpathSync(CARTELLA_COPIE) : null;
  let tolte = 0;
  if (base) {
    const elenco = git(radice, ['worktree', 'list', '--porcelain']).split('\n').filter((r) => r.startsWith('worktree '));
    for (const riga of elenco) {
      const dir = riga.slice('worktree '.length);
      const reale = fs.existsSync(dir) ? fs.realpathSync(dir) : dir;
      if (path.dirname(reale) !== base) continue;
      git(radice, ['worktree', 'remove', '--force', dir]);
      tolte++;
    }
    fs.rmSync(CARTELLA_COPIE, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  }
  git(radice, ['worktree', 'prune']);
  return tolte;
}
