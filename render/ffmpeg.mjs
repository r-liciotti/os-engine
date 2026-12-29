// FFmpeg del motore: sempre quello LGPL della cartella strumenti (o OS_ENGINE_FFMPEG/OS_ENGINE_FFPROBE), mai dal PATH.
// Si esegue direttamente, senza shell, uguale su Mac e Windows.
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { cartellaStrumenti, COMANDO_STRUMENTI, eseguibile, eseguiConPriorita, STRUMENTO_MANCANTE } from './strumenti.mjs';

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
  if (path.isAbsolute(exe) && !fs.existsSync(exe)) throw new Error(`${path.basename(exe)} non trovato in ${exe}: ${STRUMENTO_MANCANTE}`);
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

// Argomenti dell'encoder H.264 del sistema operativo (FFmpeg LGPL non ha x264) per un video a `fps` fotogrammi al secondo.
// h264_mf ignora -b:v con il controllo di velocità predefinito (stesso file a 10, 20, 30 e 50 Mbit/s):
// si usa la modalità a qualità costante. Misura su windows-latest (Drone f0-f9 / Paper, SSIM medio):
// quality 90 → 0,99096 / 0,99918; 95 → 0,99148 / 0,99921; 100 → 0,99187 / 0,99924.
// Un fotogramma chiave ogni 2 secondi (-g): senza, FFmpeg passa a VideoToolbox e a h264_mf il suo valore predefinito
// di 12 fotogrammi (uno ogni 0,4 s a 30 fps) e sulle slide il file viene circa il doppio (misura: 10 s di un fotogramma
// fermo a 10 Mbit/s, 2,55 MB con il predefinito, 1,25 MB con -g 60).
// Mac: VideoToolbox sui Mac Intel non ha la qualità costante (-q:v: "Invalid argument"), quindi bitrate medio, `mbit`
// Mbit/s (predefinito MBIT_MAC). Misura sul corso elite dei videocorsi (383,7 s di slide e avatar, Mac Intel, stessa
// sorgente senza perdite, SSIM medio / 1° percentile per fotogramma, solo video): 10 Mbit/s 106,7 MB 0,99966 / 0,99832;
// 1,5 → 71,0 MB 0,99960 / 0,99784; 1 → 47,8 MB 0,99949 / 0,99760 (a vista uguale; Windows a qualità 95: 47,6 MB con
// l'audio). Il movimento continuo invece perde (Drone, vedi il test «qualità H.264»): per quei video si alza mbit.
// L'encoder software di Apple (-require_sw 1) a 1 Mbit/s pesa 45,7 MB ma codifica 3 volte più lento: non usato.
export const MBIT_MAC = 1;

export function codificatoreH264(fps, { mbit = MBIT_MAC } = {}) {
  if (typeof fps !== 'number' || !Number.isFinite(fps) || fps <= 0) throw new Error(`codificatoreH264: fps non valido (${JSON.stringify(fps)})`);
  controllaMbit(mbit);
  const gop = ['-g', String(Math.max(1, Math.round(2 * fps)))];
  if (process.platform === 'darwin') return ['-c:v', 'h264_videotoolbox', '-b:v', `${Math.round(mbit * 1000)}k`, '-allow_sw', '1', ...gop];
  if (process.platform === 'win32') return ['-c:v', 'h264_mf', '-rate_control', 'quality', '-quality', '95', ...gop];
  throw new Error(`Nessun encoder H.264 previsto per ${process.platform}`);
}

// Bitrate del video sul Mac in Mbit/s (su Windows non conta: h264_mf lavora a qualità costante).
export function controllaMbit(mbit) {
  if (typeof mbit !== 'number' || !Number.isFinite(mbit) || mbit <= 0) {
    throw new Error(`mbit deve essere un numero di Mbit/s maggiore di zero (valore: ${JSON.stringify(mbit)})`);
  }
}

// Dagli screenshot (JPEG nei video: YCbCr BT.601 a gamma piena; RGB per gli altri usi) a YUV 4:2:0 con la matrice
// BT.709 a gamma limitata, e le etichette che lo dichiarano nel file. Senza, la conversione predefinita usa la matrice
// BT.601 e il file non dice quale: i lettori (Chrome, Safari, QuickTime) per un video HD senza etichette assumono
// BT.709 e i colori si spostano (rosso #E30613 → 245,26,15). accurate_rnd: con l'arrotondamento veloce di swscale la
// conversione da JPEG sposta i colori fino a 4 livelli (scarto medio ~1); costa ~1 ms per fotogramma 1080p.
// setparams scrive le etichette sui fotogrammi: FFmpeg 9 prende primarie e curva di trasferimento dell'encoder dai
// fotogrammi (gli screenshot non le hanno) e con le sole opzioni -color_primaries/-color_trc restavano "unknown".
export const FILTRO_BT709 = 'scale=flags=accurate_rnd:out_color_matrix=bt709:out_range=tv,format=yuv420p,setparams=colorspace=bt709:color_primaries=bt709:color_trc=bt709:range=tv';
// Le etichette vanno nel contenitore (atomo colr) e, con h264_metadata, anche nel flusso H.264 (VUI): h264_mf su Windows
// non le scrive nel flusso (misura CI: VUI "unknown" con il solo colr) e alcuni lettori guardano solo quello.
export const ETICHETTE_BT709 = [
  '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
  '-bsf:v', 'h264_metadata=video_full_range_flag=0:colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1',
];

// Come ffmpeg() di videocorso-alpha/_comune.mjs: argomenti aggiunti a `-hide_banner -v error -y`,
// restituisce lo stdout (Buffer); se FFmpeg fallisce lancia l'errore di execFileSync con il suo stderr.
// `priorita`: 'normale' (predefinita) o 'bassa' (il render), vedi eseguiConPriorita. `ingresso`: dati per lo stdin (-i -).
export function ffmpeg(args, { priorita = 'normale', ingresso } = {}) {
  verificaLicenzaFfmpeg();
  return eseguiConPriorita(priorita, execFileSync, percorsoFfmpeg(), ['-hide_banner', '-v', 'error', '-y', ...args], {
    stdio: [ingresso ? 'pipe' : 'ignore', 'pipe', 'pipe'],
    ...(ingresso ? { input: ingresso } : {}),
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
