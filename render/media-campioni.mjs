// Media dei campioni del mosso da otturatore nei video, con gli screenshot in JPEG.
// Un FFmpeg per fotogramma: riceve tutti i campioni JPEG su stdin, stdin si chiude (un FFmpeg che resta acceso
// restituisce le immagini con 2-3 di ritardo, perché la fine di un JPEG si riconosce dall'inizio del successivo),
// tmix ne fa la media a pesi uguali e si tiene solo l'ultimo fotogramma in uscita, l'unico che li mescola tutti.
// Il risultato torna in JPEG, come i fotogrammi senza mosso: il flusso verso l'FFmpeg finale ha un formato solo.
import { spawn } from 'node:child_process';
import { percorsoFfmpeg, verificaLicenzaFfmpeg } from './ffmpeg.mjs';

// `figli`: insieme dei processi del render (controllo.figli), così un errore o un'interruzione li uccide.
export function mediaCampioni(campioni, { figli } = {}) {
  if (!Array.isArray(campioni) || campioni.length < 2) throw new Error('mediaCampioni: servono almeno due campioni');
  verificaLicenzaFfmpeg();
  const n = campioni.length;
  const ff = spawn(
    percorsoFfmpeg(),
    ['-hide_banner', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-i', '-',
      '-vf', `tmix=frames=${n},select=eq(n\\,${n - 1})`, '-fps_mode', 'passthrough', '-frames:v', '1',
      '-c:v', 'mjpeg', '-q:v', '2', '-f', 'image2pipe', '-'],
    { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true },
  );
  figli?.add(ff);
  const uscita = [];
  let stderr = '';
  ff.stdout.on('data', (d) => uscita.push(d));
  ff.stderr.on('data', (d) => { stderr = (stderr + d).slice(-4000); });
  ff.stdin.on('error', () => {}); // EPIPE se FFmpeg esce prima: l'errore vero arriva da 'close'
  const fatto = new Promise((risolvi, rifiuta) => {
    ff.on('error', (e) => {
      figli?.delete(ff);
      rifiuta(new Error(`FFmpeg (media del mosso) non partito: ${e.message}`));
    });
    ff.on('close', (codice, segnale) => {
      figli?.delete(ff);
      const jpeg = Buffer.concat(uscita);
      if (codice === 0 && jpeg.length) return risolvi(jpeg);
      const motivo = segnale ? `interrotto (${segnale})` : codice === 0 ? 'nessuna immagine in uscita' : `codice ${codice}`;
      rifiuta(new Error(`FFmpeg (media del mosso) non riuscito, ${motivo}${stderr.trim() ? `:\n${stderr.trim()}` : ''}`));
    });
  });
  for (const c of campioni) ff.stdin.write(c);
  ff.stdin.end();
  return fatto;
}
