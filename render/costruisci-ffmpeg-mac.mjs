// Compila FFmpeg LGPL per macOS dai sorgenti ufficiali: libvpx e LAME (statiche) e FFmpeg con VideoToolbox.
// Sui Mac Intel compila prima nasm (assembler, licenza BSD-2), che serve solo durante la compilazione.
// Non usa Homebrew: dal settembre 2026 non supporta più i Mac Intel.
// Versioni, URL, SHA-256 e opzioni di configure sono in render/versioni-strumenti.json.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { cartellaStrumenti, esegui, scaricaVerificato, versioniStrumenti } from './strumenti.mjs';

const TAR = '/usr/bin/tar';
const MAKE = '/usr/bin/make';

function controllaXcode() {
  try {
    execFileSync('/usr/bin/xcrun', ['--find', 'clang'], { stdio: 'ignore' });
  } catch {
    throw new Error('Per compilare FFmpeg servono gli strumenti da riga di comando di Xcode: esegui xcode-select --install');
  }
}

// Scarica, verifica e scompatta un archivio di sorgenti; restituisce la cartella dei sorgenti.
async function sorgenti(nome, dati, lavoro) {
  console.log(`[strumenti] ${nome} ${dati.versione}: scarico ${dati.url}`);
  const archivio = await scaricaVerificato(dati.url, dati.sha256, path.join(lavoro, path.basename(new URL(dati.url).pathname)));
  const dest = path.join(lavoro, `${nome}-sorgenti`);
  fs.mkdirSync(dest);
  execFileSync(TAR, ['-xf', archivio, '-C', dest, '--strip-components', '1']);
  return dest;
}

// Librerie dinamiche collegate a un eseguibile che non fanno parte di macOS (devono essere zero).
function librerieEstranee(file) {
  const righe = execFileSync('/usr/bin/otool', ['-L', file], { encoding: 'utf8' }).split('\n').slice(1);
  return righe
    .map((r) => r.trim().split(' (')[0])
    .filter((l) => l && !l.startsWith('/usr/lib/') && !l.startsWith('/System/Library/'));
}

// Versione minima di macOS scritta nell'eseguibile (LC_BUILD_VERSION, campo minos), per esempio '12.0'.
export function macosMinimoDi(file) {
  const testo = execFileSync('/usr/bin/otool', ['-l', file], { encoding: 'utf8', maxBuffer: 64 * 1024 ** 2 });
  const m = testo.match(/cmd LC_BUILD_VERSION[\s\S]*?minos (\S+)/) ?? testo.match(/cmd LC_VERSION_MIN_MACOSX[\s\S]*?version (\S+)/);
  if (!m) throw new Error(`versione minima di macOS non trovata in ${file}`);
  return m[1];
}

// Compila e installa ffmpeg e ffprobe in <cartella>/ffmpeg/bin. Restituisce la cartella di FFmpeg.
export async function costruisciFfmpegMac({ cartella = cartellaStrumenti() } = {}) {
  if (process.platform !== 'darwin') throw new Error('costruisciFfmpegMac funziona solo su macOS');
  const arch = { x64: 'x86_64', arm64: 'arm64' }[process.arch];
  if (!arch) throw new Error(`Architettura non supportata: ${process.arch}`);
  controllaXcode();
  const v = versioniStrumenti().ffmpegMac;
  const processi = String(os.availableParallelism());

  // Compilazione in una cartella temporanea senza spazi: i Makefile di FFmpeg e libvpx non li gestiscono.
  const lavoro = fs.mkdtempSync(path.join(os.tmpdir(), 'os-engine-compilazione-'));
  // libvpx e LAME si installano qui; FFmpeg le prende solo da qui.
  const prefissoLib = path.join(lavoro, 'librerie');
  // Solo le nostre librerie per pkg-config: niente librerie di altre installazioni (es. /usr/local).
  // MACOSX_DEPLOYMENT_TARGET: clang compila per il macOS minimo di versioni-strumenti.json e non per quello della
  // macchina che compila (serve all'archivio già pronto, che gira sui Mac dei clienti). libvpx per i target darwin20 e
  // successivi non aggiunge un suo -mmacosx-version-min, quindi vale la variabile anche per lei.
  const env = {
    ...process.env,
    PKG_CONFIG_LIBDIR: path.join(prefissoLib, 'lib', 'pkgconfig'),
    PKG_CONFIG_PATH: '',
    MACOSX_DEPLOYMENT_TARGET: v.macosMinimo,
  };

  try {
    // 1. nasm (solo Mac Intel): in <cartella>/nasm/bin, poi in testa al PATH per libvpx e FFmpeg.
    if (arch === 'x86_64') {
      const src = await sorgenti('nasm', v.nasm, lavoro);
      await esegui(path.join(src, 'configure'), [], { cwd: src, env });
      await esegui(MAKE, ['-j', processi, 'nasm'], { cwd: src, env });
      const binNasm = path.join(cartella, 'nasm', 'bin');
      fs.rmSync(path.join(cartella, 'nasm'), { recursive: true, force: true });
      fs.mkdirSync(binNasm, { recursive: true });
      fs.copyFileSync(path.join(src, 'nasm'), path.join(binNasm, 'nasm'));
      fs.chmodSync(path.join(binNasm, 'nasm'), 0o755);
      fs.copyFileSync(path.join(src, 'LICENSE'), path.join(cartella, 'nasm', 'LICENSE'));
      env.PATH = `${binNasm}${path.delimiter}${env.PATH}`;
    }

    // 2. libvpx statica (decodifica VP9 con canale alfa).
    {
      const src = await sorgenti('libvpx', v.libvpx, lavoro);
      // Il target esplicito evita il rilevamento automatico, che non conosce le versioni di macOS più recenti.
      const opzioni = [`--prefix=${prefissoLib}`, `--target=${arch}-darwin23-gcc`, ...v.libvpx.opzioni];
      if (arch === 'x86_64') opzioni.push('--as=nasm');
      await esegui(path.join(src, 'configure'), opzioni, { cwd: src, env });
      await esegui(MAKE, ['-j', processi], { cwd: src, env });
      await esegui(MAKE, ['install'], { cwd: src, env });
    }

    // 3. LAME statica (encoder MP3 libmp3lame). Senza nasm: il suo assembly è solo per x86 a 32 bit.
    {
      const src = await sorgenti('lame', v.lame, lavoro);
      await esegui(path.join(src, 'configure'), [`--prefix=${prefissoLib}`, ...v.lame.opzioni], { cwd: src, env });
      await esegui(MAKE, ['-j', processi], { cwd: src, env });
      await esegui(MAKE, ['install'], { cwd: src, env });
    }

    // 4. FFmpeg LGPL.
    const src = await sorgenti('ffmpeg', v.ffmpeg, lavoro);
    const prefissoFf = path.join(lavoro, 'ffmpeg');
    const opzioni = [
      `--prefix=${prefissoFf}`,
      ...v.ffmpeg.opzioni,
      `--extra-cflags=-I${path.join(prefissoLib, 'include')}`,
      `--extra-ldflags=-L${path.join(prefissoLib, 'lib')}`,
    ];
    await esegui(path.join(src, 'configure'), opzioni, { cwd: src, env });
    await esegui(MAKE, ['-j', processi], { cwd: src, env });
    await esegui(MAKE, ['install'], { cwd: src, env });

    for (const nome of ['ffmpeg', 'ffprobe']) {
      const estranee = librerieEstranee(path.join(prefissoFf, 'bin', nome));
      if (estranee.length) throw new Error(`${nome} è collegato a librerie esterne a macOS: ${estranee.join(', ')}`);
      const minimo = macosMinimoDi(path.join(prefissoFf, 'bin', nome));
      if (minimo !== v.macosMinimo) throw new Error(`${nome} richiede macOS ${minimo}, atteso ${v.macosMinimo}`);
    }

    // 5. Solo gli eseguibili e le licenze nella cartella degli strumenti.
    const destinazione = path.join(cartella, 'ffmpeg');
    fs.rmSync(destinazione, { recursive: true, force: true });
    fs.mkdirSync(path.join(destinazione, 'bin'), { recursive: true });
    for (const nome of ['ffmpeg', 'ffprobe']) {
      fs.copyFileSync(path.join(prefissoFf, 'bin', nome), path.join(destinazione, 'bin', nome));
      fs.chmodSync(path.join(destinazione, 'bin', nome), 0o755);
    }
    for (const f of ['LICENSE.md', 'COPYING.LGPLv2.1']) fs.copyFileSync(path.join(src, f), path.join(destinazione, f));
    for (const f of ['LICENSE', 'PATENTS']) fs.copyFileSync(path.join(lavoro, 'libvpx-sorgenti', f), path.join(destinazione, `${f}-libvpx`));
    for (const f of ['COPYING', 'LICENSE']) fs.copyFileSync(path.join(lavoro, 'lame-sorgenti', f), path.join(destinazione, `${f}-lame`));
    return destinazione;
  } finally {
    fs.rmSync(lavoro, { recursive: true, force: true });
  }
}
