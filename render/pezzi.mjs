// Pezzi del video: controllo dell'elenco, chiave della cache e cartella della cache (un .mp4 + un .json per pezzo).
import { createHash } from 'node:crypto';
import fs from 'node:fs';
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

// Tracce audio che entrano in un pezzo: quelle che partono in [da, a); il primo pezzo prende anche quelle che partono
// prima (daFotogramma negativo), l'ultimo anche quelle che partono dopo la fine.
export function tracceDelPezzo(tracce, { da, a }, { primo, ultimo }) {
  return tracce.filter((t) => {
    const f = t.daFotogramma;
    return (f >= da && f < a) || (primo && f < da) || (ultimo && f >= a);
  });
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

export function apriCache(cartella) {
  fs.mkdirSync(cartella, { recursive: true });
  const blocco = path.join(cartella, '.blocco');
  let pidAltro = null;
  try {
    pidAltro = JSON.parse(fs.readFileSync(blocco, 'utf8')).pid;
  } catch {
    // nessun blocco, o illeggibile: si sostituisce
  }
  if (Number.isInteger(pidAltro) && processoVivo(pidAltro)) {
    throw new Error(`Cartella della cache in uso da un altro render (pid ${pidAltro}): ${cartella}`);
  }
  fs.writeFileSync(blocco, JSON.stringify({ pid: process.pid }));
  for (const nome of fs.readdirSync(cartella)) if (nome.endsWith('.parziale.mp4')) rimuovi(path.join(cartella, nome));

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
        const m = /^(.+)\.(mp4|json)$/.exec(nome);
        if (m && !nome.endsWith('.parziale.mp4') && !usate.has(m[1])) rimuoviSePuoi(path.join(cartella, nome));
      }
    },
    chiudi() {
      rimuoviSePuoi(blocco);
    },
  };
}
