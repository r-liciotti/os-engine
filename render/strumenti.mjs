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
