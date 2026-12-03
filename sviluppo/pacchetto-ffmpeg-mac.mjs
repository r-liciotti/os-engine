// Prepara l'archivio di FFmpeg LGPL per macOS da allegare a un rilascio di os-engine (lo usa .github/workflows/ffmpeg-mac.yml,
// uno per architettura). Compila con costruisci-ffmpeg-mac.mjs, cioè con la stessa ricetta del ripiego dai sorgenti,
// controlla che l'eseguibile abbia ciò che il motore usa e scrive in <uscita>:
//   ffmpeg-<versione>-macos-<arch>.tar.xz          cartella ffmpeg/ con bin/ffmpeg, bin/ffprobe, licenze e SORGENTI.md
//   ffmpeg-<versione>-macos-<arch>.tar.xz.sha256   lo SHA-256 da copiare in ffmpegMacPronto di render/versioni-strumenti.json
// Uso: node sviluppo/pacchetto-ffmpeg-mac.mjs [--uscita <cartella>]   (predefinita: dist/). Servono gli strumenti di Xcode.
import { createHash } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { costruisciFfmpegMac, macosMinimoDi } from '../render/costruisci-ffmpeg-mac.mjs';
import { versioniStrumenti } from '../render/strumenti.mjs';

const RADICE = path.resolve(import.meta.dirname, '..');

// Ciò che il motore e i suoi test chiedono a FFmpeg sul Mac (render/*.mjs, test/*.mjs): se manca qualcosa l'archivio non si fa.
export const RICHIESTI = {
  encoders: ['h264_videotoolbox', 'libmp3lame', 'libvpx-vp9', 'aac', 'png', 'mjpeg', 'mpeg4', 'pcm_s16le', 'rawvideo'],
  decoders: ['libvpx-vp9', 'h264', 'png', 'mjpeg', 'mpeg4', 'mp3', 'aac', 'pcm_s16le', 'rawvideo'],
  filters: ['scale', 'format', 'setparams', 'overlay', 'concat', 'ssim', 'drawbox', 'amix', 'adelay', 'apad', 'atrim', 'aresample', 'color', 'testsrc', 'sine'],
  muxers: ['mp4', 'webm', 'image2', 'image2pipe', 'mp3', 'wav', 'rawvideo', 'null'],
  demuxers: ['concat', 'image2', 'image2pipe', 'mov', 'matroska', 'mp3', 'wav', 'rawvideo'],
  devices: ['lavfi'],
  bsfs: ['h264_metadata'],
};

// Elenco dei nomi di una sezione di `ffmpeg -<sezione>` (encoders, filters, …): la seconda colonna di ogni riga.
function nomi(ffmpeg, sezione) {
  const r = spawnSync(ffmpeg, ['-hide_banner', `-${sezione}`], { encoding: 'utf8' });
  const testo = `${r.stdout}${r.stderr}`;
  if (sezione === 'bsfs') return new Set(testo.split('\n').map((r) => r.trim()).filter(Boolean));
  return new Set(testo.split('\n').map((riga) => riga.trim().split(/\s+/)[1]).filter(Boolean).flatMap((n) => n.split(',')));
}

export function controllaFunzioni(ffmpeg) {
  const mancanti = [];
  for (const [sezione, elenco] of Object.entries(RICHIESTI)) {
    const presenti = nomi(ffmpeg, sezione);
    for (const n of elenco) if (!presenti.has(n)) mancanti.push(`${sezione}: ${n}`);
  }
  const conf = spawnSync(ffmpeg, ['-hide_banner', '-buildconf'], { encoding: 'utf8' });
  for (const o of ['--enable-gpl', '--enable-nonfree']) if (`${conf.stdout}${conf.stderr}`.includes(o)) mancanti.push(`compilato con ${o}`);
  if (mancanti.length) throw new Error(`FFmpeg non adatto al motore:\n  ${mancanti.join('\n  ')}`);
}

function sorgentiMd(v, arch) {
  const riga = (nome, d, licenza) => `| ${nome} | ${d.versione} | ${licenza} | <${d.url}> | \`${d.sha256}\` |`;
  const ci = process.env.GITHUB_RUN_ID
    ? `Compilato da GitHub Actions: <${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}>, commit \`${process.env.GITHUB_SHA}\` di os-engine.`
    : `Compilato a mano con \`node sviluppo/pacchetto-ffmpeg-mac.mjs\` (commit \`${execFileSync('git', ['rev-parse', 'HEAD'], { cwd: RADICE, encoding: 'utf8' }).trim()}\` di os-engine).`;
  return `# FFmpeg LGPL per macOS (${arch}) di os-engine

Questi eseguibili \`ffmpeg\` e \`ffprobe\` sono FFmpeg ${v.ffmpeg.versione} compilato dai sorgenti ufficiali, senza modifiche,
con licenza **LGPL-2.1-or-later** (configure con \`--disable-gpl --disable-nonfree\`, senza \`--enable-version3\`).
Contengono, collegate staticamente, libvpx (BSD-3-Clause, più la concessione di brevetti di Google in \`PATENTS-libvpx\`)
e LAME (LGPL-2.0-or-later). Funzionano da macOS ${v.macosMinimo}.

${ci}
La ricetta è \`render/costruisci-ffmpeg-mac.mjs\` di os-engine, con versioni e opzioni in \`render/versioni-strumenti.json\`
(<https://github.com/r-liciotti/os-engine>). Gli stessi archivi dei sorgenti, verificati con questi SHA-256, sono allegati
anche al rilascio di GitHub da cui viene questo archivio.

| Componente | Versione | Licenza | Sorgente | SHA-256 del sorgente |
|---|---|---|---|---|
${riga('FFmpeg', v.ffmpeg, 'LGPL-2.1-or-later')}
${riga('libvpx', v.libvpx, 'BSD-3-Clause')}
${riga('LAME', v.lame, 'LGPL-2.0-or-later')}
${arch === 'x64' ? `${riga('nasm (solo per compilare, non incluso)', v.nasm, 'BSD-2-Clause')}\n` : ''}
Opzioni di configure di FFmpeg: \`${v.ffmpeg.opzioni.join(' ')}\` (più i percorsi di libvpx e LAME), libvpx:
\`${v.libvpx.opzioni.join(' ')}\`, LAME: \`${v.lame.opzioni.join(' ')}\`; \`MACOSX_DEPLOYMENT_TARGET=${v.macosMinimo}\`.

Per ricompilarlo: \`OS_ENGINE_FFMPEG_DAI_SORGENTI=1 npx os-engine-strumenti\` (servono gli strumenti da riga di comando
di Xcode), oppure le stesse opzioni a mano dai sorgenti qui sopra. Testi delle licenze: \`LICENSE.md\`, \`COPYING.LGPLv2.1\`,
\`LICENSE-libvpx\`, \`PATENTS-libvpx\`, \`COPYING-lame\`, \`LICENSE-lame\`.
`;
}

async function main() {
  if (process.platform !== 'darwin') throw new Error('Va eseguito su macOS');
  const i = process.argv.indexOf('--uscita');
  const uscita = path.resolve(i > 0 ? process.argv[i + 1] : path.join(RADICE, 'dist'));
  const v = versioniStrumenti().ffmpegMac;
  const arch = process.arch;
  const nome = `ffmpeg-${v.ffmpeg.versione}-macos-${arch}.tar.xz`;

  const cartella = fs.mkdtempSync(path.join(os.tmpdir(), 'os-engine-pacchetto-'));
  try {
    const inizio = Date.now();
    const dir = await costruisciFfmpegMac({ cartella });
    const minuti = ((Date.now() - inizio) / 60000).toFixed(1);
    const ffmpeg = path.join(dir, 'bin', 'ffmpeg');
    controllaFunzioni(ffmpeg);
    for (const n of ['ffmpeg', 'ffprobe']) console.log(`[pacchetto] ${n}: macOS minimo ${macosMinimoDi(path.join(dir, 'bin', n))}`);
    fs.writeFileSync(path.join(dir, 'SORGENTI.md'), sorgentiMd(v, arch));

    fs.mkdirSync(uscita, { recursive: true });
    const archivio = path.join(uscita, nome);
    // Senza metadati del Mac (file ._*, attributi estesi come com.apple.provenance): solo i file.
    execFileSync('/usr/bin/tar', ['--no-mac-metadata', '--no-xattrs', '--uid', '0', '--gid', '0', '-cJf', archivio, '-C', cartella, 'ffmpeg'], {
      stdio: 'inherit',
      env: { ...process.env, COPYFILE_DISABLE: '1' },
    });
    const sha = createHash('sha256').update(fs.readFileSync(archivio)).digest('hex');
    fs.writeFileSync(`${archivio}.sha256`, `${sha}  ${nome}\n`);
    const mb = (b) => (b / 1024 ** 2).toFixed(1);
    const scompattato = ['ffmpeg', 'ffprobe'].reduce((t, n) => t + fs.statSync(path.join(dir, 'bin', n)).size, 0);
    console.log(`[pacchetto] ${archivio}: ${mb(fs.statSync(archivio).size)} MB (eseguibili ${mb(scompattato)} MB), compilazione ${minuti} min`);
    console.log(`[pacchetto] sha256 ${sha}`);
  } finally {
    fs.rmSync(cartella, { recursive: true, force: true });
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => {
    console.error(`[pacchetto] ERRORE: ${e.message}`);
    process.exit(1);
  });
}
