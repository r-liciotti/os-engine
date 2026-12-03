// FFmpeg LGPL per macOS già compilato: un archivio .tar.xz per architettura (x64, arm64), allegato a un rilascio di
// os-engine e prodotto dal workflow .github/workflows/ffmpeg-mac.yml con la stessa compilazione di
// costruisci-ffmpeg-mac.mjs. È la strada predefinita sul Mac: niente strumenti di Xcode, pkg-config o Homebrew.
// La compilazione dai sorgenti resta come ripiego con OS_ENGINE_FFMPEG_DAI_SORGENTI=1.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { rinomina, scaricaVerificato, versioniStrumenti } from './strumenti.mjs';

const TAR = '/usr/bin/tar';
// Ciò che l'archivio deve contenere sotto la cartella ffmpeg/ (oltre ad altre licenze e note).
const ESEGUIBILI = ['ffmpeg', 'ffprobe'];

// Come preparare FFmpeg sul Mac:
// - { modo: 'compila' } con OS_ENGINE_FFMPEG_DAI_SORGENTI=1 (ripiego: servono gli strumenti di Xcode);
// - altrimenti { modo: 'scarica', arch, versione, url, sha256 }. OS_ENGINE_FFMPEG_MAC_URL sostituisce l'URL (per esempio
//   una copia su un altro server), ma lo SHA-256 resta quello di versioni-strumenti.json: si accetta solo quel file.
export function sceltaFfmpegMac({ env = process.env, arch = process.arch, versioni = versioniStrumenti() } = {}) {
  if (env.OS_ENGINE_FFMPEG_DAI_SORGENTI === '1') return { modo: 'compila' };
  const pronto = versioni.ffmpegMacPronto;
  const dati = pronto[arch];
  if (!dati) {
    throw new Error(`Nessun FFmpeg già pronto per macOS ${arch} (previsti: ${Object.keys(pronto).filter((k) => pronto[k]?.sha256).join(', ')})`);
  }
  if (!/^[0-9a-f]{64}$/.test(dati.sha256 ?? '')) {
    throw new Error(`SHA-256 dell'FFmpeg per macOS ${arch} mancante in render/versioni-strumenti.json (ffmpegMacPronto.${arch}.sha256)`);
  }
  return { modo: 'scarica', arch, versione: pronto.versione, url: env.OS_ENGINE_FFMPEG_MAC_URL || dati.url, sha256: dati.sha256 };
}

// Scarica l'archivio, ne verifica lo SHA-256 e lo scompatta in <cartella>/ffmpeg (bin/ffmpeg, bin/ffprobe, licenze).
// La cartella ffmpeg esistente si sostituisce solo a archivio verificato e completo. Restituisce la cartella di FFmpeg.
// Né fetch di Node né /usr/bin/tar aggiungono l'attributo com.apple.quarantine: Gatekeeper non blocca gli eseguibili.
export async function scaricaFfmpegMac({ cartella, url, sha256, versione }) {
  const lavoro = path.join(cartella, 'scaricati');
  fs.rmSync(lavoro, { recursive: true, force: true });
  try {
    console.log(`[strumenti] FFmpeg LGPL${versione ? ` ${versione}` : ''} per macOS: scarico ${url}`);
    const archivio = await scaricaVerificato(url, sha256, path.join(lavoro, 'ffmpeg-mac.tar.xz'), 'FFmpeg per macOS');
    const estratto = path.join(lavoro, 'estratto');
    fs.mkdirSync(estratto);
    try {
      // --no-same-owner: i file restano dell'utente che esegue, anche se nell'archivio c'è un altro proprietario.
      execFileSync(TAR, ['-xJf', archivio, '-C', estratto, '--no-same-owner'], { stdio: ['ignore', 'ignore', 'pipe'] });
    } catch (e) {
      throw new Error(`Archivio di FFmpeg non scompattabile (${url}): ${String(e.stderr ?? e.message).trim()}`);
    }
    const radice = path.join(estratto, 'ffmpeg');
    const mancanti = ESEGUIBILI.filter((n) => !fs.statSync(path.join(radice, 'bin', n), { throwIfNoEntry: false })?.isFile());
    if (mancanti.length) throw new Error(`Archivio di FFmpeg incompleto (${url}): manca ffmpeg/bin/${mancanti.join(' e ffmpeg/bin/')}`);
    for (const n of ESEGUIBILI) fs.chmodSync(path.join(radice, 'bin', n), 0o755);
    const destinazione = path.join(cartella, 'ffmpeg');
    fs.rmSync(destinazione, { recursive: true, force: true });
    await rinomina(radice, destinazione);
    return destinazione;
  } finally {
    fs.rmSync(lavoro, { recursive: true, force: true });
  }
}
