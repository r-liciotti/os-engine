// Rigenera catalogo/suoni.json: scarica ogni suono dall'indirizzo Mixkit, calcola SHA-256 e durata e dice se il file
// scaricato è identico alla copia locale. Fonti:
// - shotcraft: assets/audio/ATTRIBUTION.md (righe con indirizzo Mixkit: effetti in sfx/<categoria>/, brani in bgm/);
// - videocorsi: .claude/skills/videocorso-alpha/assets/musica/musica.json (brani tranquilli, `nota` = taglio dell'inizio).
// Uso: node sviluppo/elenco-suoni.mjs [cartella-assets-audio-shotcraft] [cartella-assets-musica-videocorsi]
// Servono la rete e l'FFmpeg del motore (npm run strumenti). Le sorgenti si leggono soltanto.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { applicaTaglio } from '../render/suoni.mjs';
import { durataAudio } from '../render/ffmpeg.mjs';

const RADICE = path.resolve(import.meta.dirname, '..');
const SHOTCRAFT = path.resolve(process.argv[2] ?? path.join(os.homedir(), '.claude', 'skills', 'video-shotcraft', 'assets', 'audio'));
// predefinito: il repository videocorsi accanto a quelli di os-engine (…/osGenVideocorsi/videocorsi rispetto alla cartella sopra la radice)
const VIDEOCORSI = path.resolve(process.argv[3] ?? path.join(RADICE, '..', 'osGenVideocorsi', 'videocorsi', '.claude', 'skills', 'videocorso-alpha', 'assets', 'musica'));
const LICENZA_EFFETTI = 'Mixkit Sound Effects Free License';
const LICENZA_BRANI = 'Mixkit Stock Music Free License';
// bpm misurati il 07/12/2026 sui file del catalogo con tre metodi concordi (griglia a minimi quadrati sui battiti di
// librosa, autocorrelazione degli attacchi a 32 e a 64 battiti); la tabella di shotcraft dava 129, 86, 123, 103.
const BPM_MISURATI = { 'bgm/cat-walk': 130, 'bgm/g-eazy-nba-type': 86.67, 'bgm/house-vibez': 122, 'bgm/tonight-hiphop': 105 };
// videocorsi scrive «Mixkit License»: per la musica il nome esatto è quello dei brani ritmati
const nomeLicenzaBrano = (l) => (l === 'Mixkit License' ? LICENZA_BRANI : l);
const TOLLERANZA_TAGLIO_S = 0.1;

const celle = (riga) => riga.split('|').slice(1, -1).map((c) => c.trim());
const senzaApici = (c) => c.replace(/`/g, '');

// Voci di shotcraft da ATTRIBUTION.md. Righe di effetti: file | percorso | (fonte |) titolo (· url) | url.
function vociShotcraft() {
  const voci = [];
  for (const riga of fs.readFileSync(path.join(SHOTCRAFT, 'ATTRIBUTION.md'), 'utf8').split(/\r?\n/)) {
    if (!riga.startsWith('|')) continue;
    const c = celle(riga);
    const url = riga.match(/https:\/\/assets\.mixkit\.co\/\S+?\.mp3/)?.[0];
    if (!url) continue;
    const nomeFile = senzaApici(c[0]);
    const nome = nomeFile.replace(/\.mp3$/, '');
    const percorso = senzaApici(c[1]);
    if (percorso.startsWith('sfx/')) {
      const categoria = percorso.split('/')[1];
      // prima tabella: «Titolo · url» nell'ultima cella; le altre: titolo e url in due celle
      const titolo = c[3].includes(' · ') ? c[3].split(' · ')[0] : c[2];
      voci.push({ id: `sfx/${categoria}/${nome}`, tipo: 'effetto', categoria, titolo, url, licenza: LICENZA_EFFETTI, locale: path.join(SHOTCRAFT, 'sfx', categoria, nomeFile) });
    } else {
      // brani: file | titolo | artista | stile | BPM (~129) | url. Il BPM della tabella è indicativo («~»): dove c'è,
      // vale quello misurato (BPM_MISURATI), altrimenti i tagli cadono fuori battito di alcuni fotogrammi.
      const bpm = BPM_MISURATI[`bgm/${nome}`] ?? parseInt(c[4].replace('~', ''), 10);
      voci.push({ id: `bgm/${nome}`, tipo: 'brano-ritmato', titolo: c[1], autore: c[2], url, licenza: LICENZA_BRANI, bpm, locale: path.join(SHOTCRAFT, 'bgm', nomeFile) });
    }
  }
  return voci;
}

function vociVideocorsi() {
  const { brani } = JSON.parse(fs.readFileSync(path.join(VIDEOCORSI, 'musica.json'), 'utf8'));
  return brani.map((b) => {
    const voce = { id: `musica/${b.id}`, tipo: 'brano-tranquillo', titolo: b.titolo, autore: b.autore, url: b.url, licenza: nomeLicenzaBrano(b.licenza), tono: b.tono, locale: path.join(VIDEOCORSI, b.file) };
    const taglio = b.nota?.match(/primi ([\d,.]+) s/);
    if (b.nota && !taglio) throw new Error(`Nota non riconosciuta per ${b.id}: ${b.nota}`);
    if (taglio) voce.taglio = { inizioS: parseFloat(taglio[1].replace(',', '.')) };
    return voce;
  });
}

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');
const arrotonda = (n) => Math.round(n * 1000) / 1000;

const lavoro = fs.mkdtempSync(path.join(os.tmpdir(), 'os-engine-elenco-suoni-'));
const scaricatiPerUrl = new Map(); // gli stessi indirizzi compaiono con due nomi in shotcraft

async function scarica(url) {
  if (!scaricatiPerUrl.has(url)) {
    scaricatiPerUrl.set(url, (async () => {
      const r = await fetch(url, { redirect: 'follow' });
      if (!r.ok) throw new Error(`${r.status} ${r.statusText}: ${url}`);
      return Buffer.from(await r.arrayBuffer());
    })());
  }
  return scaricatiPerUrl.get(url);
}

async function elabora(v, n) {
  const buf = await scarica(v.url);
  const grezzo = path.join(lavoro, `${n}.mp3`);
  fs.writeFileSync(grezzo, buf);
  const { locale, ...voce } = v;
  const locali = fs.existsSync(locale) ? fs.readFileSync(locale) : null;
  let nota;
  let durata;
  if (v.taglio) {
    const tagliato = path.join(lavoro, `${n}-tagliato.mp3`);
    applicaTaglio(grezzo, tagliato, v.taglio);
    durata = durataAudio(tagliato);
    const diff = locali ? Math.abs(durata - durataAudio(locale)) : NaN;
    const uguale = locali && fs.readFileSync(tagliato).equals(locali);
    nota = locali
      ? `taglio ${v.taglio.inizioS} s: durata ${durata.toFixed(3)} s contro ${durataAudio(locale).toFixed(3)} s della copia (diff ${diff.toFixed(3)} s, ${diff < TOLLERANZA_TAGLIO_S ? 'ok' : 'DIVERSA'}; byte ${uguale ? 'identici' : 'diversi'})`
      : 'copia locale mancante';
    if (!(diff < TOLLERANZA_TAGLIO_S)) nota = `ATTENZIONE ${nota}`;
    // la durata dell'elenco è quella del file usato (dopo il taglio)
  } else {
    durata = durataAudio(grezzo);
    nota = !locali ? 'copia locale mancante' : buf.equals(locali) ? 'identico' : 'DIVERSO dalla copia locale';
  }
  const ordinata = { ...voce, sha256: sha256(buf), durata: arrotonda(durata) };
  return { voce: ordinata, nota };
}

try {
  const tutte = [...vociShotcraft(), ...vociVideocorsi()];
  const risultati = new Array(tutte.length);
  let prossimo = 0;
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (prossimo < tutte.length) {
      const i = prossimo++;
      risultati[i] = await elabora(tutte[i], i);
    }
  }));
  const ordine = { effetto: 0, 'brano-ritmato': 1, 'brano-tranquillo': 2 };
  const suoni = risultati.map((r) => r.voce).sort((a, b) => ordine[a.tipo] - ordine[b.tipo] || a.id.localeCompare(b.id));
  const campi = ['id', 'tipo', 'categoria', 'titolo', 'autore', 'url', 'licenza', 'sha256', 'durata', 'bpm', 'tono', 'taglio'];
  const pulite = suoni.map((s) => Object.fromEntries(campi.filter((k) => s[k] !== undefined).map((k) => [k, s[k]])));
  const id = new Set(pulite.map((s) => s.id));
  if (id.size !== pulite.length) throw new Error('id duplicati nell\'elenco');
  fs.writeFileSync(path.join(RADICE, 'catalogo', 'suoni.json'), `${JSON.stringify({ versione: 1, suoni: pulite }, null, 2)}\n`);
  for (const r of risultati) console.log(`${r.nota.startsWith('identico') ? 'ok  ' : 'NOTA'} ${r.voce.id}: ${r.nota}`);
  const conta = (t) => pulite.filter((s) => s.tipo === t).length;
  const identici = risultati.filter((r) => r.nota === 'identico').length;
  console.log(`\nscritto catalogo/suoni.json: ${conta('effetto')} effetti, ${conta('brano-ritmato')} brani ritmati, ${conta('brano-tranquillo')} brani tranquilli`);
  console.log(`identici alla copia locale: ${identici} su ${pulite.length - risultati.filter((r) => r.voce.taglio).length} non tagliati`);
} finally {
  fs.rmSync(lavoro, { recursive: true, force: true });
}
