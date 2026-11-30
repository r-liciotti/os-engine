// FFmpeg del motore: sempre quello LGPL della cartella strumenti (o OS_ENGINE_FFMPEG/OS_ENGINE_FFPROBE), mai dal PATH.
// Si esegue direttamente, senza shell, uguale su Mac e Windows.
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { cartellaStrumenti, COMANDO_STRUMENTI, eseguibile } from './strumenti.mjs';

export function percorsoFfmpeg() {
  return process.env.OS_ENGINE_FFMPEG || path.join(cartellaStrumenti(), 'ffmpeg', 'bin', eseguibile('ffmpeg'));
}

export function percorsoFfprobe() {
  return process.env.OS_ENGINE_FFPROBE || path.join(cartellaStrumenti(), 'ffmpeg', 'bin', eseguibile('ffprobe'));
}

const verificati = new Set();

// Errore se l'eseguibile è compilato con --enable-gpl o --enable-nonfree. Una volta per processo e per eseguibile.
function verificaLicenza(exe) {
  if (verificati.has(exe)) return;
  if (path.isAbsolute(exe) && !fs.existsSync(exe)) throw new Error(`${path.basename(exe)} non trovato in ${exe}: ${COMANDO_STRUMENTI}`);
  const r = spawnSync(exe, ['-hide_banner', '-buildconf'], { encoding: 'utf8', windowsHide: true });
  if (r.error) throw new Error(`${exe} non eseguibile (${r.error.code ?? r.error.message}): ${COMANDO_STRUMENTI}`);
  const conf = `${r.stdout}${r.stderr}`;
  if (!conf.includes('configuration:')) throw new Error(`Configurazione di compilazione non leggibile da ${exe}:\n${conf.slice(-500)}`);
  const vietate = ['--enable-gpl', '--enable-nonfree'].filter((o) => conf.includes(o));
  if (vietate.length) {
    throw new Error(
      `${exe} è compilato con ${vietate.join(' e ')} (licenza GPL o non libera): os-engine usa solo FFmpeg LGPL. ` +
      `Togli OS_ENGINE_FFMPEG/OS_ENGINE_FFPROBE oppure ${COMANDO_STRUMENTI}`,
    );
  }
  verificati.add(exe);
}

export function verificaLicenzaFfmpeg() {
  verificaLicenza(percorsoFfmpeg());
}

// Argomenti dell'encoder H.264 del sistema operativo (FFmpeg LGPL non ha x264).
// h264_mf ignora -b:v con il controllo di velocità predefinito (stesso file a 10, 20, 30 e 50 Mbit/s):
// si usa la modalità a qualità costante. Misura su windows-latest (Drone f0-f9 / Paper, SSIM medio):
// quality 90 → 0,99096 / 0,99918; 95 → 0,99148 / 0,99921; 100 → 0,99187 / 0,99924.
export function codificatoreH264() {
  if (process.platform === 'darwin') return ['-c:v', 'h264_videotoolbox', '-b:v', '10M', '-allow_sw', '1'];
  if (process.platform === 'win32') return ['-c:v', 'h264_mf', '-rate_control', 'quality', '-quality', '95'];
  throw new Error(`Nessun encoder H.264 previsto per ${process.platform}`);
}

// Come ffmpeg() di videocorso-alpha/_comune.mjs: argomenti aggiunti a `-hide_banner -v error -y`,
// restituisce lo stdout (Buffer); se FFmpeg fallisce lancia l'errore di execFileSync con il suo stderr.
export function ffmpeg(args) {
  verificaLicenzaFfmpeg();
  return execFileSync(percorsoFfmpeg(), ['-hide_banner', '-v', 'error', '-y', ...args], {
    stdio: ['ignore', 'pipe', 'pipe'],
    maxBuffer: 1024 ** 3,
    windowsHide: true,
  });
}

// Come durataAudio() di _comune.mjs: durata in secondi letta da ffprobe. Se non è un numero lancia un errore
// (la versione di _comune.mjs termina il processo: una libreria non deve farlo).
export function durataAudio(file) {
  const exe = percorsoFfprobe();
  verificaLicenza(exe);
  const out = execFileSync(exe, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file], {
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  }).toString().trim();
  const d = parseFloat(out);
  if (!Number.isFinite(d)) throw new Error(`durata non leggibile per ${file}`);
  return d;
}
