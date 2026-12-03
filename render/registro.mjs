// Registro della macchina (piani/2026-12-02-scheda-grafica-design.md §5.4, §5.8): <cartella strumenti>/registro-render.jsonl,
// una riga JSON per render, con cosa ha usato il PC (grafica, processi Chrome, tempi, esito). È il file da farsi
// mandare da un cliente che ha problemi di render: niente percorsi, nomi di corsi o di composizioni; i messaggi
// d'errore passano da ripulisciMessaggio. Scrivere il registro non fa mai fallire nulla.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { cartellaStrumenti, rinominaSync } from './strumenti.mjs';

export const FILE_REGISTRO = 'registro-render.jsonl';

// Inizio di un percorso assoluto: lettera di unità (C:\ o C:/), UNC (\\server) o Unix (/…), all'inizio del testo o
// dopo uno spazio, virgolette, parentesi o «=» (non dentro «http://» o «1/2»).
const INIZIO = /(^|[\s"'(=[])([A-Za-z]:[\\/]|\\\\|\/(?!\/))/g;
// Nome di file in testa a un pezzo di percorso: fino a un'estensione seguita da fine, spazio o punteggiatura.
const NOME_FILE = /^(.*?\.[A-Za-z0-9]{1,8})(?=[\s:,;)"'\]]|$)/;
const SEPARATORE = /[\\/]/;

// Fine del percorso che inizia in `i` (dopo il prefisso lungo `lp`): restituisce { fine, file } dove `file` è il nome
// del file (o null) e `fine` l'indice dove il testo riprende. I nomi di cartella possono avere spazi, accenti e punti
// («Corso v1.2 Sicurezza»): il nome del file si cerca solo nell'ultimo pezzo, quello dopo cui non c'è un separatore.
// Virgolette e fine riga chiudono il percorso. Un ultimo pezzo senza estensione si toglie fino a fine riga: meglio
// perdere testo che lasciare il nome di una cartella.
const CHIUSURA = /["'\n]/;
function finePercorso(testo, i, lp) {
  let j = i + lp;
  for (;;) {
    let k = j;
    while (k < testo.length && !SEPARATORE.test(testo[k]) && !CHIUSURA.test(testo[k])) k++;
    if (k < testo.length && SEPARATORE.test(testo[k])) {
      j = k + 1;
      continue;
    }
    const m = NOME_FILE.exec(testo.slice(j, k));
    return m ? { fine: j + m[1].length, file: m[1] } : { fine: k, file: null };
  }
}

const normalizza = (p) => p.replaceAll('\\', '/').replace(/\/+$/, '').toLowerCase();

// Messaggio senza percorsi: la cartella di lavoro del render diventa <cartella> (il resto è del motore), un percorso
// nella cartella utente diventa ~/<nome del file>, ogni altro percorso assoluto il solo nome del file.
export function ripulisciMessaggio(testo, { casa = os.homedir(), lavoro = null } = {}) {
  let t = String(testo ?? '');
  if (lavoro) {
    for (const forma of new Set([lavoro, lavoro.replaceAll('\\', '/'), lavoro.replaceAll('/', '\\')])) t = t.split(forma).join('<cartella>');
  }
  // Indirizzi file:// (pile di chiamate della pagina): decodificati e ripuliti come percorsi.
  t = t.replace(/file:\/\/[^\s"'()]+/g, (url) => {
    let p = url.slice('file://'.length);
    try {
      p = decodeURIComponent(p);
    } catch {}
    if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
    return ripulisciMessaggio(p, { casa, lavoro });
  });
  const casaN = casa ? normalizza(casa) : null;
  let uscita = '';
  let da = 0;
  INIZIO.lastIndex = 0;
  for (let m; (m = INIZIO.exec(t));) {
    const inizio = m.index + m[1].length;
    if (inizio < da) continue;
    const { fine, file } = finePercorso(t, inizio, m[2].length);
    const percorso = t.slice(inizio, fine);
    const inCasa = casaN && normalizza(percorso).startsWith(`${casaN}/`);
    const sostituto = inCasa ? (file ? `~/${file}` : '~') : (file ?? '<percorso>');
    uscita += t.slice(da, inizio) + sostituto;
    da = fine;
    INIZIO.lastIndex = Math.max(fine, INIZIO.lastIndex);
  }
  return uscita + t.slice(da);
}

// Aggiunge una riga (una sola scrittura, così più render insieme non si mescolano); oltre `taglio` righe tiene le
// ultime `massimo`, riscrivendo con file temporaneo e rinomina. Due tagli insieme possono perdere una riga: accettato.
export function scriviRegistro(riga, { cartella = cartellaStrumenti(), massimo = 200, taglio = 400 } = {}) {
  try {
    fs.mkdirSync(cartella, { recursive: true });
    const file = path.join(cartella, FILE_REGISTRO);
    fs.appendFileSync(file, `${JSON.stringify(riga)}\n`);
    const righe = fs.readFileSync(file, 'utf8').split('\n').filter((r) => r.trim());
    if (righe.length <= taglio) return;
    const temporaneo = `${file}.${process.pid}.tmp`;
    try {
      fs.writeFileSync(temporaneo, `${righe.slice(-massimo).join('\n')}\n`);
      rinominaSync(temporaneo, file);
    } finally {
      fs.rmSync(temporaneo, { force: true });
    }
  } catch {}
}
