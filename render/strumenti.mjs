// Cartella degli strumenti esterni (Chrome, FFmpeg) e funzioni comuni per scaricarli e compilarli.
// Gli strumenti non stanno mai nel repository né in node_modules.
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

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

// Scarica `url` e lo scrive in `destinazione` solo se lo SHA-256 è quello atteso; altrimenti lancia un errore.
// `cosa` (facoltativo) dà un nome al file nei messaggi d'errore, per esempio 'FFmpeg per macOS'.
export async function scaricaVerificato(url, sha256, destinazione, cosa = 'file') {
  fs.mkdirSync(path.dirname(destinazione), { recursive: true });
  const aggiorna = 'Se il file non esiste più, aggiorna render/versioni-strumenti.json come spiegato in LEGGIMI.md.';
  let risposta;
  try {
    risposta = await fetch(url, { redirect: 'follow' });
  } catch (e) {
    // fetch dà solo «fetch failed»: la causa vera (DNS, connessione rifiutata, certificato) è in e.cause.
    const causa = e.cause?.code ?? e.cause?.message ?? e.message;
    throw new Error(
      `Download di ${cosa} non riuscito, server irraggiungibile (${causa}): ${url}\n` +
      `Controlla la connessione a Internet (e un eventuale proxy o firewall) e riesegui il comando.`,
    );
  }
  if (!risposta.ok || !risposta.body) {
    throw new Error(`Download di ${cosa} non riuscito (${risposta.status} ${risposta.statusText}): ${url}\n${aggiorna}`);
  }
  // Lettura intera in memoria (al massimo ~100 MB, lo zip di FFmpeg per Windows), senza stream: con Readable.fromWeb e
  // pipeline undici di Node 24.19 andava in crash (assert(!this.paused), errore non catturabile) quando il server chiudeva
  // la connessione mentre lo stream era in pausa per la contropressione (CI macOS, download di nasm, 3/12/2026).
  let dati;
  try {
    dati = Buffer.from(await risposta.arrayBuffer());
  } catch (e) {
    throw new Error(`Download di ${cosa} interrotto (${e.cause?.code ?? e.code ?? e.message}): ${url}\nRiesegui il comando.`);
  }
  const hash = createHash('sha256').update(dati);
  const ottenuto = hash.digest('hex');
  if (ottenuto !== sha256) {
    throw new Error(
      `${cosa} scaricato è corrotto o diverso da quello atteso (SHA-256 non corrisponde): ${url}\n` +
      `atteso:   ${sha256}\nottenuto: ${ottenuto}\nRiesegui il comando; se l'errore resta, il file sul server è cambiato.`,
    );
  }
  // solo un file verificato arriva su disco
  fs.writeFileSync(destinazione, dati);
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
// - Mac (e ogni sistema non Windows): nice 10, assoluto. /usr/bin/nice -n aggiunge un incremento a quello di chi lancia
//   (sui runner Mac di GitHub Node gira a nice -10: +10 darebbe 0, la priorità di tutte le altre app), quindi si aggiunge
//   solo quanto manca per arrivare a 10; se è già 10 o più non si tocca. nice si sostituisce col programma (stesso pid)
//   e i processi che il programma crea dopo ereditano il valore;
// - Windows: spawn non accetta la classe di priorità, ma un processo creato da uno «sotto il normale» nasce «sotto il
//   normale» (e così i suoi figli): il processo Node scende a quella priorità solo per la durata dell'avvio, poi torna
//   com'era. Se era già a quella priorità o più bassa non si tocca.
export function eseguiConPriorita(priorita, esegui, exe, args, opzioni) {
  controllaPriorita(priorita);
  if (priorita === 'normale') return esegui(exe, args, opzioni);
  const { PRIORITY_BELOW_NORMAL } = os.constants.priority;
  if (process.platform !== 'win32') {
    const incremento = PRIORITY_BELOW_NORMAL - os.getPriority();
    if (incremento <= 0) return esegui(exe, args, opzioni);
    return esegui('/usr/bin/nice', ['-n', String(incremento), exe, ...args], opzioni);
  }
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
