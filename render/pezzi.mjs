// Pezzi del video: controllo dell'elenco, chiave della cache e cartella della cache (un .mp4 + un .json per pezzo).
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { processoVivo, rinomina } from './strumenti.mjs';

// Elenco di pezzi contigui: [{ da, a, impronta, ... }] da 0 a `totale` (se dato), senza buchi né sovrapposizioni.
export function controllaPezzi(pezzi, totale) {
  if (!Array.isArray(pezzi) || pezzi.length === 0) throw new Error('pezzi: serve un elenco non vuoto');
  pezzi.forEach((p, i) => {
    if (!p || !Number.isInteger(p.da) || !Number.isInteger(p.a) || p.da < 0 || p.da >= p.a) {
      throw new Error(`pezzi: il pezzo ${i} vuole "da" e "a" interi con 0 ≤ da < a`);
    }
    if (typeof p.impronta !== 'string' || p.impronta === '') {
      throw new Error(`pezzi: il pezzo ${i} vuole una "impronta" (stringa non vuota)`);
    }
    if (i === 0 && p.da !== 0) throw new Error('pezzi: il primo pezzo deve partire dal fotogramma 0');
    if (i > 0 && p.da !== pezzi[i - 1].a) {
      throw new Error(`pezzi: il pezzo ${i} parte da ${p.da} ma il precedente finisce a ${pezzi[i - 1].a} (buco o sovrapposizione)`);
    }
  });
  const ultimo = pezzi[pezzi.length - 1];
  if (totale !== undefined && ultimo.a !== totale) {
    throw new Error(`pezzi: l'ultimo pezzo finisce a ${ultimo.a} ma i fotogrammi sono ${totale}`);
  }
}

export function chiavePezzo({ impronta, da, a }, contesto) {
  return createHash('sha256').update(JSON.stringify({ v: 1, impronta, da, a, contesto })).digest('hex');
}

// Con qualche nuovo tentativo, come il resto del motore: su Windows un file può restare bloccato per un attimo
// (antivirus, file appena chiuso).
const rimuovi = (f) => fs.rmSync(f, { force: true, maxRetries: 10, retryDelay: 100 });
// Per la pulizia dopo un render riuscito e per la chiusura: un file che non si cancella non è un errore del render
// (un pezzo inutile resta e lo toglie la prossima pulizia; un blocco rimasto con un pid morto si sostituisce).
const rimuoviSePuoi = (f) => {
  try {
    rimuovi(f);
  } catch {}
};

// Istante dell'avvio del sistema in secondi (arrotondato). Nel blocco: dopo un riavvio (crash, spegnimento termico) il
// pid del blocco può appartenere a un altro processo, vivo ma estraneo; un blocco di un altro avvio non vale più.
export const avvioSistema = () => Math.round(Date.now() / 1000 - os.uptime());
// Scarto ammesso sullo stesso avvio: l'orologio di sistema si corregge (NTP) e l'istante calcolato si sposta di poco;
// tra due avvii diversi passa almeno la durata del render rimasto nel blocco più il riavvio.
const SCARTO_AVVIO_S = 60;

// Nomi dei file della cache: la chiave (SHA-256 esadecimale, chiavePezzo) più .mp4, .json o .parziale.mp4. Apertura e
// pulizia toccano solo questi: un altro file nella cartella (il video di uscita, se la cartella è sbagliata) resta.
const NOME_PEZZO = /^([0-9a-f]{64})\.(mp4|json)$/;
const NOME_PARZIALE = /^[0-9a-f]{64}\.parziale\.mp4$/;

export function apriCache(cartella) {
  fs.mkdirSync(cartella, { recursive: true });
  const blocco = path.join(cartella, '.blocco');
  let altro = null;
  try {
    altro = JSON.parse(fs.readFileSync(blocco, 'utf8'));
  } catch {
    // nessun blocco, o illeggibile: si sostituisce
  }
  const pidAltro = altro?.pid;
  const stessoAvvio = !Number.isFinite(altro?.avvio) || Math.abs(altro.avvio - avvioSistema()) <= SCARTO_AVVIO_S;
  if (Number.isInteger(pidAltro) && stessoAvvio && processoVivo(pidAltro)) {
    throw new Error(`Cartella della cache in uso da un altro render (pid ${pidAltro}): ${cartella}`);
  }
  fs.writeFileSync(blocco, JSON.stringify({ pid: process.pid, avvio: avvioSistema() }));
  for (const nome of fs.readdirSync(cartella)) if (NOME_PARZIALE.test(nome)) rimuovi(path.join(cartella, nome));

  const file = (chiave) => ({
    video: path.join(cartella, `${chiave}.mp4`),
    tracce: path.join(cartella, `${chiave}.json`),
    parziale: path.join(cartella, `${chiave}.parziale.mp4`),
  });

  return {
    cartella,
    file,
    pezzo(chiave) {
      const f = file(chiave);
      if (!fs.existsSync(f.video) || !fs.existsSync(f.tracce)) return null;
      try {
        return { video: f.video, tracce: JSON.parse(fs.readFileSync(f.tracce, 'utf8')) };
      } catch {
        return null;
      }
    },
    // Prima le tracce, poi il video: il pezzo esiste solo quando c'è il .mp4.
    async salva(chiave, tracce) {
      const f = file(chiave);
      fs.writeFileSync(f.tracce, JSON.stringify(tracce));
      await rinomina(f.parziale, f.video);
    },
    pulisci(usate) {
      for (const nome of fs.readdirSync(cartella)) {
        const m = NOME_PEZZO.exec(nome);
        if (m && !usate.has(m[1])) rimuoviSePuoi(path.join(cartella, nome));
      }
    },
    chiudi() {
      rimuoviSePuoi(blocco);
    },
  };
}
