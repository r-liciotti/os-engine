// Banco di prova: tabella a schermo e file JSON dei risultati.
import fs from 'node:fs';
import path from 'node:path';
import { mediana } from './statistica.mjs';

const num = (n, cifre) => n.toFixed(cifre).replace('.', ',');
const mb = (byte) => `${num(byte / 1e6, 1)} MB`;
const colonna = (testo, larghezza) => String(testo).padEnd(larghezza);
const tempiValidi = (scena, versione) => scena.giri.map((g) => g[versione]).filter((r) => r && !r.errore).map((r) => r.secondi);

function rigaScena(s, interrotto) {
  const p = tempiValidi(s, 'prima');
  const d = tempiValidi(s, 'dopo');
  const prima = p.length ? `${num(mediana(p), 1)} s` : '—';
  const dopo = d.length ? `${num(mediana(d), 1)} s` : '—';
  const rapporto = s.rapporti ? num(mediana(s.rapporti), 2) : '—';
  const giri = s.rapporti ? s.rapporti.map((r) => num(r, 2)).join(' ') : '—';
  const esito = s.errore ? `errore: ${s.errore.split('\n')[0]}` : interrotto || !s.verdetto ? '—' : s.rumorosa ? `${s.verdetto} (rumore)` : s.verdetto;
  return colonna(s.nome, 13) + colonna(prima, 18) + colonna(dopo, 17) + colonna(rapporto, 13) + colonna(giri, 16) + esito;
}

export function tabella(r) {
  const m = r.macchina.inizio;
  const righe = [
    `Banco os-engine — ${m.cpu}, ${m.sistema}, ${r.giri} giri, prima: ${r.prima.ref} (${r.prima.breve}), ` +
      `dopo: cartella attuale (${r.dopo.modificati} file modificati)`,
  ];
  if (r.interrotto) righe.push('INTERROTTO: risultati parziali dei giri completati, nessun verdetto.');
  for (const a of r.avvisi) righe.push(`AVVISO: ${a}`);
  righe.push(colonna('scena', 13) + colonna('prima (mediana)', 18) + colonna('dopo (mediana)', 17) + colonna('dopo/prima', 13) + colonna('giri', 16) + 'verdetto');
  for (const s of r.scene) righe.push(rigaScena(s, r.interrotto));
  const fedelta = r.scene.filter((s) => s.fedelta).map((s) =>
    s.fedelta.errore
      ? `${s.nome} non misurata`
      : s.fedelta.traLoro
      ? `${s.nome} dopo contro prima ${num(s.fedelta.traLoro.medio, 5)} (minimo ${num(s.fedelta.traLoro.minimo, 5)})`
      : `${s.nome} ${s.fedelta.prima ? num(s.fedelta.prima.medio, 5) : '—'} → ${s.fedelta.dopo ? num(s.fedelta.dopo.medio, 5) : '—'}`);
  if (fedelta.length) righe.push(`fedeltà      ${fedelta.join(' · ')}`);
  const peso = r.scene.filter((s) => s.peso).map((s) => `${s.nome} ${mb(s.peso.prima)} → ${mb(s.peso.dopo)}`);
  if (peso.length) righe.push(`peso         ${peso.join(' · ')}`);
  const shot = r.scene.filter((s) => s.screenshot).map((s) => `${s.nome} ${Math.round(s.screenshot.prima)} → ${Math.round(s.screenshot.dopo)} ms`);
  if (shot.length) righe.push(`dettaglio    screenshot per fotogramma: ${shot.join(' · ')}`);
  return righe.join('\n');
}

// banco/risultati/AAAA-MM-GG-HHMM-<sistema>-<architettura>.json; restituisce il percorso.
export function salvaJson(r, radice) {
  const d = new Date(r.data);
  const due = (n) => String(n).padStart(2, '0');
  const nome = `${d.getFullYear()}-${due(d.getMonth() + 1)}-${due(d.getDate())}-${due(d.getHours())}${due(d.getMinutes())}-${process.platform}-${process.arch}.json`;
  const cartella = path.join(radice, 'banco', 'risultati');
  fs.mkdirSync(cartella, { recursive: true });
  let file = path.join(cartella, nome);
  for (let i = 2; fs.existsSync(file); i++) file = path.join(cartella, nome.replace(/\.json$/, `-${i}.json`));
  fs.writeFileSync(file, `${JSON.stringify(r, null, 2)}\n`);
  return file;
}
