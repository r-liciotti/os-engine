// Banco di prova: un render come processo figlio, con la riga di comando del motore della versione che si misura.
// Il tempo si misura da fuori (dall'avvio del processo alla sua uscita), uguale per video e PNG e per ogni versione.
import { execFile, execFileSync, spawn } from 'node:child_process';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { pulisciOrfani } from '../render/chrome.mjs';

let inCorso = null; // { figlio, chiuso: Promise<void> }

export const pidInCorso = () => inCorso?.figlio.pid ?? null;

export function testoAiuto(motore) {
  return execFileSync(process.execPath, [path.join(motore, 'render', 'render.mjs'), '--help'], { encoding: 'utf8' });
}

export function eseguiRender({ motore, ingresso, composizione, uscita, frame, argomenti, publicDir, env }) {
  if (inCorso) throw new Error('un render del banco è già in corso');
  const args = [path.join(motore, 'render', 'render.mjs'), ingresso, composizione, uscita];
  if (frame) args.push('--frame', frame.join(','));
  args.push('--public-dir', publicDir, '--avanzamento', 'json', ...argomenti);
  return new Promise((risolvi) => {
    const inizio = performance.now();
    const figlio = spawn(process.execPath, args, { env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
    let stdout = '';
    let stderr = '';
    figlio.stdout.on('data', (d) => { stdout += d; });
    figlio.stderr.on('data', (d) => { stderr = (stderr + d).slice(-8000); });
    let fine;
    const chiuso = new Promise((r) => { fine = r; });
    inCorso = { figlio, chiuso };
    const termina = (errore) => {
      const secondi = (performance.now() - inizio) / 1000;
      inCorso = null;
      fine();
      let misure = null;
      let fotogrammi = null;
      let parallelo = null; // schede e processi usati (solo i video delle versioni che lo dicono)
      for (const riga of stdout.split('\n').reverse()) {
        try {
          const o = JSON.parse(riga);
          if (o.tipo === 'fine') {
            misure = o.misure ?? null;
            fotogrammi = o.fotogrammi ?? null;
            parallelo = o.parallelo ?? null;
            break;
          }
        } catch {}
      }
      risolvi({ secondi, misure, fotogrammi, parallelo, errore });
    };
    figlio.on('error', (e) => termina(e.message));
    figlio.on('close', (codice, segnale) => {
      if (codice === 0) return termina(null);
      // il messaggio della riga di comando («Errore: …») più due righe; senza, le ultime righe di stderr
      const testo = stderr.trim();
      const i = testo.lastIndexOf('Errore:');
      const coda = (i >= 0 ? testo.slice(i).split('\n').slice(0, 3) : testo.split('\n').slice(-5)).join('\n');
      termina(`${segnale ? `interrotto (${segnale})` : `codice ${codice}`}${coda ? `: ${coda}` : ''}`);
    });
  });
}

// Ferma il render in corso. Sul Mac SIGTERM, che il render gestisce chiudendo Chrome e i parziali; su Windows il
// render non riceve un segnale gestibile, quindi si termina l'intero albero. Poi i Chrome rimasti senza padrone.
export async function fermaRender() {
  const corrente = inCorso;
  if (corrente) {
    const { figlio, chiuso } = corrente;
    if (process.platform === 'win32') {
      await new Promise((r) => execFile('taskkill', ['/T', '/F', '/PID', String(figlio.pid)], { windowsHide: true }, () => r()));
    } else {
      figlio.kill('SIGTERM');
      const limite = setTimeout(() => figlio.kill('SIGKILL'), 15000);
      await chiuso;
      clearTimeout(limite);
    }
    await chiuso;
  }
  await pulisciOrfani();
}
