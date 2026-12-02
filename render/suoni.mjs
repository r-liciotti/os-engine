// Suoni (effetti e brani, licenza Mixkit) del motore. Nel repository c'è solo l'elenco, catalogo/suoni.json:
// i file si scaricano con os-engine-strumenti in <cartellaStrumenti>/suoni/<id>.mp3, come Chrome e FFmpeg.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { ffmpeg } from './ffmpeg.mjs';
import { cartellaStrumenti, COMANDO_STRUMENTI, rinomina, scaricaVerificato } from './strumenti.mjs';

const ELENCO = path.resolve(import.meta.dirname, '..', 'catalogo', 'suoni.json');

/**
 * Tutti i suoni di catalogo/suoni.json.
 * OS_ENGINE_SUONI_ELENCO (solo per i test o per un uso avanzato) indica un altro file con lo stesso formato.
 */
export function elencoSuoni() {
  const file = process.env.OS_ENGINE_SUONI_ELENCO ? path.resolve(process.env.OS_ENGINE_SUONI_ELENCO) : ELENCO;
  return JSON.parse(fs.readFileSync(file, 'utf8')).suoni;
}

/** Cartella dei suoni scaricati: `<cartella>/suoni`. */
export function cartellaSuoni(cartella = cartellaStrumenti()) {
  return path.join(cartella, 'suoni');
}

const fileSuono = (id, cartella) => path.join(cartellaSuoni(cartella), ...id.split('/')) + '.mp3';

/** Percorso del file `.mp3` di un suono; errore se l'id non è in elenco o il file non è stato scaricato. */
export function percorsoSuono(id, cartella) {
  if (!elencoSuoni().some((s) => s.id === id)) throw new Error(`Suono sconosciuto: ${id}`);
  const file = fileSuono(id, cartella);
  if (!fs.existsSync(file)) throw new Error(`Suono non scaricato: ${id} (${COMANDO_STRUMENTI})`);
  return file;
}

/** Vero se il suono è in elenco e il suo file è già stato scaricato. */
export function suonoPresente(id, cartella) {
  return elencoSuoni().some((s) => s.id === id) && fs.existsSync(fileSuono(id, cartella));
}

/**
 * Toglie i primi `taglio.inizioS` secondi di `da` e scrive `a` (stesso codec, senza ricodificare: deterministico).
 * Usata dal download e da sviluppo/elenco-suoni.mjs.
 */
export function applicaTaglio(da, a, taglio) {
  ffmpeg(['-ss', String(taglio.inizioS), '-i', da, '-c', 'copy', a]);
}

const sha256File = (file) => createHash('sha256').update(fs.readFileSync(file)).digest('hex');

// Un suono tagliato non ha lo SHA-256 dell'elenco (è quello del file grezzo): accanto al file finale si scrive la sua
// origine (SHA-256 del grezzo e taglio) per riconoscere, al giro dopo, che è già pronto.
const origineAttesa = (s) => JSON.stringify({ sha256: s.sha256, taglio: s.taglio });

function giaPresente(s, file) {
  if (!fs.existsSync(file)) return false;
  if (s.taglio) return fs.existsSync(`${file}.origine`) && fs.readFileSync(`${file}.origine`, 'utf8') === origineAttesa(s);
  return sha256File(file) === s.sha256;
}

// File di lavoro accanto al suono finale: se il processo viene interrotto (Ctrl-C, kill) restano sul disco, ma il file
// finale <id>.mp3 compare solo con una rinomina a lavoro finito, quindi non è mai troncato. Si tolgono al giro dopo.
const temporanei = (file) => [`${file}.parziale`, `${file}.parziale.mp3`, `${file}.grezzo.mp3`];
const pulisci = (...file) => file.forEach((f) => fs.rmSync(f, { force: true }));

/**
 * Scarica i suoni mancanti (o con SHA-256 diverso) in cartellaSuoni(cartella); applica `taglio` dopo il download.
 * Scarica in `<file>.parziale` (o, col taglio, FFmpeg scrive `<file>.parziale.mp3`) e rinomina solo a lavoro finito.
 * Un errore su un suono non ferma gli altri: finisce in `mancanti`.
 * `suoni` e `scarica` si possono sostituire (test).
 */
export async function scaricaSuoni({ cartella, log = () => {}, scarica = scaricaVerificato, suoni = elencoSuoni() } = {}) {
  const esito = { scaricati: 0, presenti: 0, mancanti: [] };
  for (const s of suoni) {
    const file = fileSuono(s.id, cartella);
    try {
      pulisci(...temporanei(file)); // avanzi di un giro interrotto
      if (giaPresente(s, file)) {
        esito.presenti++;
        continue;
      }
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.rmSync(`${file}.origine`, { force: true });
      log(`suono ${s.id}: scarico ${s.url}`);
      if (s.taglio) {
        const grezzo = `${file}.grezzo.mp3`;
        const tagliato = `${file}.parziale.mp3`;
        await scarica(s.url, s.sha256, grezzo);
        applicaTaglio(grezzo, tagliato, s.taglio);
        await rinomina(tagliato, file);
        fs.rmSync(grezzo, { force: true });
      } else {
        await scarica(s.url, s.sha256, `${file}.parziale`);
        await rinomina(`${file}.parziale`, file);
      }
      // l'origine si scrive solo dopo la rinomina: senza file finale non c'è un'origine che lo dica pronto
      if (s.taglio) fs.writeFileSync(`${file}.origine`, origineAttesa(s));
      esito.scaricati++;
    } catch (e) {
      // niente file a metà: percorsoSuono e suonoPresente guardano solo se il file finale esiste
      pulisci(...temporanei(file), file, `${file}.origine`); // anche un file finale vecchio: non corrisponde più all'elenco
      esito.mancanti.push({ id: s.id, errore: e.message.split('\n')[0] });
    }
  }
  return esito;
}
