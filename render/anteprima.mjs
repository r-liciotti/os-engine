// Anteprima locale al posto di Remotion Studio: compila le scene con la pagina del lettore (render/lettore.tsx)
// e la serve con un server node:http solo su 127.0.0.1. Il lettore ha play/pausa, cursore, passo di un fotogramma,
// numero e tempo, audio sincronizzato, salto dei fotogrammi se il disegno è lento e il mosso a strati.
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { pipeline } from 'node:stream';
import { compila } from './compila.mjs';

const TIPI = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.woff2': 'font/woff2', '.woff': 'font/woff', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4',
  '.mp4': 'video/mp4', '.webm': 'video/webm',
};

// Percorso della richiesta → file dentro `cartella`, oppure null se esce dalla cartella.
// Si rifiutano ".." (anche codificato o con "\"), byte nulli e ":" (lettere di unità e flussi NTFS su Windows).
export function risolviPercorso(cartella, urlPath) {
  let p;
  try {
    p = decodeURIComponent(urlPath.split('?')[0].split('#')[0]);
  } catch {
    return null;
  }
  if (p.includes('\0') || p.includes(':')) return null;
  const parti = p.replaceAll('\\', '/').split('/').filter((s) => s !== '' && s !== '.');
  if (parti.includes('..')) return null;
  const file = path.join(cartella, ...(parti.length ? parti : ['index.html']));
  return file === cartella || !file.startsWith(cartella + path.sep) ? null : file;
}

function servi(req, res, file, estensione, corpo) {
  const tipo = TIPI[estensione] ?? 'application/octet-stream';
  const st = fs.statSync(file);
  const intervallo = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? '');
  const testa = { 'Content-Type': tipo, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store' };
  if (corpo) {
    res.writeHead(200, { ...testa, 'Content-Length': Buffer.byteLength(corpo) });
    return res.end(corpo);
  }
  if (intervallo && (intervallo[1] || intervallo[2])) {
    const inizio = intervallo[1] === '' ? Math.max(0, st.size - Number(intervallo[2])) : Number(intervallo[1]);
    const fine = intervallo[1] === '' || intervallo[2] === '' ? st.size - 1 : Math.min(Number(intervallo[2]), st.size - 1);
    if (inizio > fine || inizio >= st.size) {
      res.writeHead(416, { ...testa, 'Content-Range': `bytes */${st.size}` });
      return res.end();
    }
    res.writeHead(206, { ...testa, 'Content-Range': `bytes ${inizio}-${fine}/${st.size}`, 'Content-Length': fine - inizio + 1 });
    return pipeline(fs.createReadStream(file, { start: inizio, end: fine }), res, () => {}); // chiude il file anche se il client si ferma o la lettura fallisce
  }
  res.writeHead(200, { ...testa, 'Content-Length': st.size });
  pipeline(fs.createReadStream(file), res, () => {});
}

export async function avviaAnteprima({ ingresso, composizione, publicDir, props = {}, porta = 0 }) {
  const temporanea = fs.mkdtempSync(path.join(os.tmpdir(), 'os-engine-anteprima-'));
  const cartella = path.join(temporanea, 'pagina');
  let server = null;
  const chiudi = async () => {
    if (server?.listening) {
      server.closeAllConnections();
      await new Promise((r) => server.close(r));
    }
    // prima il collegamento: la cartella collegata non si tocca; se non si riesce a toglierlo la cartella temporanea resta
    try {
      fs.unlinkSync(path.join(cartella, 'public'));
    } catch (e) {
      if (e.code !== 'ENOENT') return;
    }
    fs.rmSync(temporanea, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  };
  try {
    const pub = publicDir ?? path.join(temporanea, 'public-vuota');
    fs.mkdirSync(pub, { recursive: true });
    const { html } = await compila({ ingresso, publicDir: pub, cartella, pagina: 'lettore' });
    const iniezione = `<script>window.__RENDER=${JSON.stringify({ composizione, props }).replace(/</g, '\\u003c')};window.__anteprima=true</script>`;
    const pagina = fs.readFileSync(html, 'utf8').replace('<head>', () => `<head>${iniezione}`) // funzione: i "$" delle props non sono schemi di sostituzione;
    server = http.createServer((req, res) => {
      try {
        if (req.method !== 'GET' && req.method !== 'HEAD') {
          res.writeHead(405).end();
          return;
        }
        const file = risolviPercorso(cartella, req.url ?? '/');
        if (!file) {
          res.writeHead(403).end('Vietato');
          return;
        }
        const estensione = path.extname(file).toLowerCase();
        if (file === path.join(cartella, 'index.html')) return servi(req, res, file, estensione, pagina);
        if (!fs.statSync(file, { throwIfNoEntry: false })?.isFile()) {
          res.writeHead(404).end('Non trovato');
          return;
        }
        servi(req, res, file, estensione);
      } catch (e) {
        if (!res.headersSent) res.writeHead(500);
        res.end(String(e?.message ?? e));
      }
    });
    await new Promise((ok, no) => {
      server.once('error', no);
      server.listen(porta, '127.0.0.1', ok);
    });
    return { url: `http://127.0.0.1:${server.address().port}/`, chiudi };
  } catch (e) {
    await chiudi();
    throw e;
  }
}
