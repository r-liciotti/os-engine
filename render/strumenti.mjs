// Cartella degli strumenti esterni (Chrome, FFmpeg) e funzioni comuni per scaricarli e compilarli.
// Gli strumenti non stanno mai nel repository né in node_modules.
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

// OS_ENGINE_STRUMENTI, altrimenti ~/Library/Caches/os-engine (Mac) o %LOCALAPPDATA%\os-engine (Windows).
export function cartellaStrumenti() {
  if (process.env.OS_ENGINE_STRUMENTI) return path.resolve(process.env.OS_ENGINE_STRUMENTI);
  if (process.platform === 'win32') {
    return path.join(process.env.LOCALAPPDATA ?? path.join(os.homedir(), 'AppData', 'Local'), 'os-engine');
  }
  return path.join(os.homedir(), 'Library', 'Caches', 'os-engine');
}

let versioni;
// Contenuto di render/versioni-strumenti.json (versioni, URL e SHA-256 di tutto ciò che si scarica).
export function versioniStrumenti() {
  versioni ??= JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'versioni-strumenti.json'), 'utf8'));
  return versioni;
}

// Nome dell'eseguibile per il sistema corrente: `ffmpeg` → `ffmpeg.exe` su Windows.
export const eseguibile = (nome) => (process.platform === 'win32' ? `${nome}.exe` : nome);

export const COMANDO_STRUMENTI = 'esegui: npx os-engine-strumenti';
// Strumento non trovato: spesso npx os-engine-strumenti è stato eseguito da un altro utente o da un'app che vede un'altra
// %LOCALAPPDATA% (app MSIX come Claude desktop su Windows).
export const STRUMENTO_MANCANTE =
  `${COMANDO_STRUMENTI} nello stesso utente/terminale in cui esegui il render, oppure imposta OS_ENGINE_STRUMENTI sulla cartella in cui l'hai eseguito`;

// Scarica `url` in `destinazione` e verifica lo SHA-256 atteso; se non corrisponde cancella il file e lancia un errore.
export async function scaricaVerificato(url, sha256, destinazione) {
  fs.mkdirSync(path.dirname(destinazione), { recursive: true });
  const risposta = await fetch(url, { redirect: 'follow' });
  if (!risposta.ok || !risposta.body) {
    throw new Error(
      `Download non riuscito (${risposta.status} ${risposta.statusText}): ${url}\n` +
      `Se il file non esiste più, aggiorna render/versioni-strumenti.json come spiegato in LEGGIMI.md.`,
    );
  }
  const hash = createHash('sha256');
  const corpo = Readable.fromWeb(risposta.body);
  corpo.on('data', (d) => hash.update(d));
  await pipeline(corpo, fs.createWriteStream(destinazione));
  const ottenuto = hash.digest('hex');
  if (ottenuto !== sha256) {
    fs.rmSync(destinazione, { force: true });
    throw new Error(`SHA-256 diverso per ${url}\natteso:   ${sha256}\nottenuto: ${ottenuto}`);
  }
  return destinazione;
}

// Vero se il processo esiste (EPERM: esiste ma è di un altro utente).
export function processoVivo(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return e.code === 'EPERM';
  }
}

// Rinomina con qualche nuovo tentativo: su Windows un file o una cartella appena scritti possono restare bloccati per un
// attimo (antivirus che controlla un .exe appena estratto, indicizzazione, OneDrive). Altri errori subito.
const BLOCCATO = ['EPERM', 'EBUSY', 'EACCES'];
const TENTATIVI = 20;
const PAUSA_MS = 100;

export async function rinomina(da, a) {
  for (let tentativo = 0; ; tentativo++) {
    try {
      fs.renameSync(da, a);
      return;
    } catch (e) {
      if (tentativo >= TENTATIVI || !BLOCCATO.includes(e.code)) throw e;
      await new Promise((r) => setTimeout(r, PAUSA_MS));
    }
  }
}

// Come rinomina, per il codice sincrono (la pausa blocca il thread, come dormi in compila.mjs).
export function rinominaSync(da, a) {
  for (let tentativo = 0; ; tentativo++) {
    try {
      fs.renameSync(da, a);
      return;
    } catch (e) {
      if (tentativo >= TENTATIVI || !BLOCCATO.includes(e.code)) throw e;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, PAUSA_MS);
    }
  }
}

// ---------- Priorità dei processi del render ----------
// 'bassa': il render usa il PC quando è libero, chi ci lavora ha la precedenza (piani/2026-12-02-processi-chrome-design.md).
const PRIORITA = ['bassa', 'normale'];

export function controllaPriorita(v) {
  if (!PRIORITA.includes(v)) throw new Error(`priorita deve essere "bassa" o "normale" (valore: ${JSON.stringify(v)})`);
}

// Avvia `exe args` con `esegui` (spawn o execFileSync) e ne restituisce il risultato; con 'bassa' a priorità bassa:
// - Mac (e ogni sistema non Windows): attraverso /usr/bin/nice -n 10, che si sostituisce col programma (stesso pid);
//   i processi che il programma crea dopo ereditano il valore;
// - Windows: spawn non accetta la classe di priorità, ma un processo creato da uno «sotto il normale» nasce «sotto il
//   normale» (e così i suoi figli): il processo Node scende a quella priorità solo per la durata dell'avvio, poi torna
//   com'era. Se era già a quella priorità o più bassa non si tocca.
export function eseguiConPriorita(priorita, esegui, exe, args, opzioni) {
  controllaPriorita(priorita);
  if (priorita === 'normale') return esegui(exe, args, opzioni);
  if (process.platform !== 'win32') return esegui('/usr/bin/nice', ['-n', '10', exe, ...args], opzioni);
  const { PRIORITY_BELOW_NORMAL } = os.constants.priority;
  const prima = os.getPriority();
  // valori di os: più alto = meno priorità (come nice)
  const abbassa = prima < PRIORITY_BELOW_NORMAL;
  if (abbassa) os.setPriority(PRIORITY_BELOW_NORMAL);
  try {
    return esegui(exe, args, opzioni);
  } finally {
    if (abbassa) os.setPriority(prima);
  }
}

// Esegue un programma senza shell, con l'uscita visibile; errore se termina con codice diverso da 0.
export function esegui(comando, args, opzioni = {}) {
  return new Promise((risolvi, rifiuta) => {
    const p = spawn(comando, args, { stdio: 'inherit', windowsHide: true, ...opzioni });
    p.on('error', rifiuta);
    p.on('close', (codice, segnale) => {
      if (codice === 0) risolvi();
      else rifiuta(new Error(`${path.basename(comando)} ${args.join(' ')}: terminato con ${segnale ?? `codice ${codice}`}`));
    });
  });
}
