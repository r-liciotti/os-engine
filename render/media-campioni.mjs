// Media dei campioni del mosso da otturatore nei video, con gli screenshot in JPEG.
// Un FFmpeg per fotogramma: riceve tutti i campioni JPEG su stdin, stdin si chiude (un FFmpeg che resta acceso
// restituisce le immagini con 2-3 di ritardo, perché la fine di un JPEG si riconosce dall'inizio del successivo),
// tmix ne fa la media a pesi uguali e si tiene solo l'ultimo fotogramma in uscita, l'unico che li mescola tutti.
// Il risultato torna in JPEG, come i fotogrammi senza mosso: il flusso verso l'FFmpeg finale ha un formato solo.
import { spawn } from 'node:child_process';
import { percorsoFfmpeg, verificaLicenzaFfmpeg } from './ffmpeg.mjs';
import { eseguiConPriorita } from './strumenti.mjs';

// `figli`: insieme dei processi del render (controllo.figli), così un errore o un'interruzione li uccide.
// `fermo`: lancia se il render è già interrotto; si chiama subito prima di avviare FFmpeg, così un'interruzione arrivata
// mentre la scheda aspettava l'ultimo screenshot non avvia un processo che interrompi() non vedrebbe più.
// `attesaMs`: oltre questo tempo FFmpeg si ferma e la media fallisce (come le chiamate a Chrome, mai un render appeso).
// `priorita`: 'normale' (predefinita) o 'bassa' (il render), vedi eseguiConPriorita.
export function mediaCampioni(campioni, { figli, fermo, attesaMs, priorita = 'normale' } = {}) {
  if (!Array.isArray(campioni) || campioni.length < 2) throw new Error('mediaCampioni: servono almeno due campioni');
  try {
    fermo?.();
  } catch (e) {
    return Promise.reject(e);
  }
  verificaLicenzaFfmpeg();
  const n = campioni.length;
  const ff = eseguiConPriorita(
    priorita,
    spawn,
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
  let scaduto = false;
  const timer = attesaMs > 0 ? setTimeout(() => {
    scaduto = true;
    try {
      ff.kill('SIGKILL');
    } catch {}
  }, attesaMs) : null;
  const fatto = new Promise((risolvi, rifiuta) => {
    ff.on('error', (e) => {
      clearTimeout(timer);
      figli?.delete(ff);
      rifiuta(new Error(`FFmpeg (media del mosso) non partito: ${e.message}`));
    });
    ff.on('close', (codice, segnale) => {
      clearTimeout(timer);
      figli?.delete(ff);
      const jpeg = Buffer.concat(uscita);
      if (codice === 0 && jpeg.length && !scaduto) return risolvi(jpeg);
      const motivo = scaduto ? `nessuna risposta in ${attesaMs / 1000} s` : segnale ? `interrotto (${segnale})` : codice === 0 ? 'nessuna immagine in uscita' : `codice ${codice}`;
      rifiuta(new Error(`FFmpeg (media del mosso) non riuscito, ${motivo}${stderr.trim() ? `:\n${stderr.trim()}` : ''}`));
    });
  });
  for (const c of campioni) ff.stdin.write(c);
  ff.stdin.end();
  return fatto;
}
