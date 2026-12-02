// Catalogo di schede di movimento e demo (da video-shotcraft, Apache-2.0) distribuito con il pacchetto.
import fs from 'node:fs';
import path from 'node:path';

const CARTELLA = path.resolve(import.meta.dirname, '..', 'catalogo');

const cartelle = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).filter((v) => v.isDirectory()).map((v) => v.name).sort();

/** Cartella `catalogo/` del pacchetto. */
export function percorsoCatalogo() {
  return CARTELLA;
}

/** Le schede di movimento: `references/shots/<categoria>/<nome>.md`. */
export function elencoSchede() {
  const radice = path.join(CARTELLA, 'references', 'shots');
  const schede = [];
  for (const categoria of cartelle(radice)) {
    const dir = path.join(radice, categoria);
    for (const f of fs.readdirSync(dir).sort()) {
      if (f.endsWith('.md')) schede.push({ categoria, nome: f.slice(0, -3), file: path.join(dir, f) });
    }
  }
  return schede;
}

/** Le demo: `demos/<categoria>/<nome>/` (le cartelle che iniziano con `_` sono file comuni e non contano). */
export function elencoDemo() {
  const radice = path.join(CARTELLA, 'demos');
  const demo = [];
  for (const categoria of cartelle(radice).filter((c) => !c.startsWith('_'))) {
    for (const nome of cartelle(path.join(radice, categoria)).filter((n) => !n.startsWith('_'))) {
      demo.push({ categoria, nome, cartella: path.join(radice, categoria, nome) });
    }
  }
  return demo;
}
