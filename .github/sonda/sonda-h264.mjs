// SONDA TEMPORANEA (si cancella dopo la misura): SSIM di h264_mf con varie impostazioni su Paper e Drone.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ffmpeg } from '../../render/ffmpeg.mjs';
import { confrontaCartelle } from '../../test/ssim.mjs';

const RIF = path.resolve(import.meta.dirname, '..', '..', 'test', 'riferimenti');
const SU_BIANCO = '[0]format=rgba,split[a][b];[a]drawbox=t=fill:c=white[w];[w][b]overlay,format=yuv420p';
const prove = {
  'b10M': ['-b:v', '10M'],
  'b20M': ['-b:v', '20M'],
  'b30M': ['-b:v', '30M'],
  'b50M': ['-b:v', '50M'],
  'uvbr20M': ['-rate_control', 'u_vbr', '-b:v', '20M'],
  'archive20M': ['-scenario', 'archive', '-b:v', '20M'],
  'q80': ['-rate_control', 'quality', '-quality', '80'],
  'q90': ['-rate_control', 'quality', '-quality', '90'],
  'q95': ['-rate_control', 'quality', '-quality', '95'],
  'q100': ['-rate_control', 'quality', '-quality', '100'],
};
for (const [nome, opz] of Object.entries(prove)) {
  const riga = [nome];
  for (const [scena, quanti] of [['paper', 55], ['drone', 10]]) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sonda-'));
    try {
      const mp4 = path.join(dir, 'v.mp4');
      fs.mkdirSync(path.join(dir, 'f'));
      ffmpeg(['-framerate', '30', '-start_number', '0', '-i', path.join(RIF, scena, 'f%05d.png'), '-frames:v', String(quanti),
        '-filter_complex', SU_BIANCO, '-c:v', 'h264_mf', ...opz, '-pix_fmt', 'yuv420p', mp4]);
      ffmpeg(['-i', mp4, '-start_number', '0', path.join(dir, 'f', 'f%05d.png')]);
      const r = await confrontaCartelle(path.join(dir, 'f'), path.join(RIF, scena));
      riga.push(`${scena} medio=${r.medio.toFixed(5)} min=${r.minimo.toFixed(5)} kB=${Math.round(fs.statSync(mp4).size / 1024)}`);
    } catch (e) {
      riga.push(`${scena} ERRORE ${String(e.message).split('\n').slice(0, 3).join(' | ')}`);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
  console.log('SONDA ' + riga.join(' ; '));
}
