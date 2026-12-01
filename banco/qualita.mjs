// Banco di prova: fedeltà (SSIM) e avvisi di qualità.
// Per il video il confronto vale solo tra prima e dopo: le soglie di test/ssim.mjs vengono da render PNG senza perdita e
// il video a 1 Mbit/s ci starebbe sempre sotto. La soglia si usa solo per il drone, che il banco misura in PNG.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ffmpeg } from '../render/ffmpeg.mjs';
import { confrontaCartelle, fotogrammiConfrontabili, soglia } from '../test/ssim.mjs';

const RIFERIMENTI = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'test', 'riferimenti');
export const PERDITA_MASSIMA = 0.0005;

const temporanea = (nome) => fs.mkdtempSync(path.join(os.tmpdir(), `os-engine-banco-${nome}-`));
const cancella = (dir) => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
const png = (dir) => fs.readdirSync(dir).filter((f) => /^f\d{5}\.png$/.test(f)).sort();

// Confronta i PNG `nomi` di `nostra` con gli stessi di test/riferimenti/<scena>, tenendo solo quelli confrontabili
// sulla piattaforma (icone su Windows fino a f120).
async function controRiferimenti(nostra, scena, nomi) {
  const numeri = nomi.map((n) => Number(n.slice(1, 6)));
  const tenuti = new Set(fotogrammiConfrontabili(scena, numeri));
  const scelti = nomi.filter((n, i) => tenuti.has(numeri[i]));
  const a = temporanea('nostri');
  const b = temporanea('rif');
  try {
    for (const n of scelti) {
      fs.copyFileSync(path.join(nostra, n), path.join(a, n));
      fs.copyFileSync(path.join(RIFERIMENTI, scena, n), path.join(b, n));
    }
    const { medio, minimo } = await confrontaCartelle(a, b);
    return { medio, minimo };
  } finally {
    cancella(a);
    cancella(b);
  }
}

export async function fedeltaVideo(mp4, scena) {
  const dir = temporanea('decodifica');
  try {
    ffmpeg(['-i', mp4, '-start_number', '0', path.join(dir, 'f%05d.png')]);
    return await controRiferimenti(dir, scena, png(dir));
  } finally {
    cancella(dir);
  }
}

export function fedeltaPng(cartella, scena) {
  return controRiferimenti(cartella, scena, png(cartella));
}

export async function fedeltaTraCartelle(a, b) {
  const { medio, minimo } = await confrontaCartelle(a, b);
  return { medio, minimo };
}

export function avvisiQualita({ scena, prima, dopo }) {
  const avvisi = [];
  if (prima.medio - dopo.medio > PERDITA_MASSIMA) {
    avvisi.push(`${scena}: perdita di fedeltà, SSIM medio ${prima.medio.toFixed(5)} → ${dopo.medio.toFixed(5)}`);
  }
  if (scena === 'drone' && dopo.medio < soglia('mosso')) {
    avvisi.push(`${scena}: SSIM medio ${dopo.medio.toFixed(5)} sotto la soglia ${soglia('mosso')} di questa piattaforma`);
  }
  return avvisi;
}
