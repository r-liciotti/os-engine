// FFmpeg già pronto per macOS (render/ffmpeg-mac.mjs): scelta della strada, download verificato, estrazione, errori chiari.
// Gli archivi sono finti (script di shell al posto degli eseguibili), serviti da un server locale.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { scaricaFfmpegMac, sceltaFfmpegMac } from '../render/ffmpeg-mac.mjs';
import { versioniStrumenti } from '../render/strumenti.mjs';

const MAC = process.platform === 'darwin';
const temporanea = (nome) => fs.mkdtempSync(path.join(os.tmpdir(), `os-engine-${nome}-`));
const cancella = (dir) => fs.rmSync(dir, { recursive: true, force: true });
const sha = (buf) => createHash('sha256').update(buf).digest('hex');
const SHA_FINTO = 'a'.repeat(64);

// versioni-strumenti.json con gli SHA-256 compilati (finché il rilascio non c'è possono essere vuoti nel file vero).
function versioniProva() {
  const v = structuredClone(versioniStrumenti());
  v.ffmpegMacPronto.x64.sha256 = SHA_FINTO;
  v.ffmpegMacPronto.arm64.sha256 = 'b'.repeat(64);
  return v;
}

test('sceltaFfmpegMac: archivio pronto per architettura, SHA-256 dal file anche con un altro URL', () => {
  const versioni = versioniProva();
  const x64 = sceltaFfmpegMac({ env: {}, arch: 'x64', versioni });
  assert.deepEqual(x64, { modo: 'scarica', arch: 'x64', versione: versioni.ffmpegMacPronto.versione, url: versioni.ffmpegMacPronto.x64.url, sha256: SHA_FINTO });
  assert.equal(sceltaFfmpegMac({ env: {}, arch: 'arm64', versioni }).sha256, 'b'.repeat(64));
  const copia = sceltaFfmpegMac({ env: { OS_ENGINE_FFMPEG_MAC_URL: 'https://esempio.test/f.tar.xz' }, arch: 'x64', versioni });
  assert.equal(copia.url, 'https://esempio.test/f.tar.xz');
  assert.equal(copia.sha256, SHA_FINTO);
});

test('sceltaFfmpegMac: compilazione dai sorgenti solo con OS_ENGINE_FFMPEG_DAI_SORGENTI=1', () => {
  const versioni = versioniProva();
  assert.deepEqual(sceltaFfmpegMac({ env: { OS_ENGINE_FFMPEG_DAI_SORGENTI: '1' }, arch: 'x64', versioni }), { modo: 'compila' });
  assert.equal(sceltaFfmpegMac({ env: { OS_ENGINE_FFMPEG_DAI_SORGENTI: '' }, arch: 'x64', versioni }).modo, 'scarica');
  assert.equal(sceltaFfmpegMac({ env: { OS_ENGINE_FFMPEG_DAI_SORGENTI: '0' }, arch: 'x64', versioni }).modo, 'scarica');
});

test('sceltaFfmpegMac: architettura sconosciuta o SHA-256 mancante', () => {
  const versioni = versioniProva();
  assert.throws(() => sceltaFfmpegMac({ env: {}, arch: 'ia32', versioni }), /Nessun FFmpeg già pronto per macOS ia32/);
  versioni.ffmpegMacPronto.arm64.sha256 = '';
  assert.throws(() => sceltaFfmpegMac({ env: {}, arch: 'arm64', versioni }), /SHA-256 .* mancante .*ffmpegMacPronto\.arm64\.sha256/);
});

test('versioni-strumenti.json: archivio pronto coerente con la ricetta dei sorgenti', () => {
  const v = versioniStrumenti();
  assert.equal(v.ffmpegMacPronto.versione, v.ffmpegMac.ffmpeg.versione, 'ffmpegMacPronto e ffmpegMac devono avere la stessa versione di FFmpeg');
  assert.match(v.ffmpegMac.macosMinimo, /^\d+\.\d+$/);
  for (const arch of ['x64', 'arm64']) {
    const { url, sha256 } = v.ffmpegMacPronto[arch];
    assert.ok(url.startsWith('https://'), url);
    assert.ok(url.endsWith(`/ffmpeg-${v.ffmpegMacPronto.versione}-macos-${arch}.tar.xz`), url);
    assert.ok(url.includes(`/download/${v.ffmpegMacPronto.rilascio}/`), url);
    assert.match(sha256, /^([0-9a-f]{64})?$/);
  }
});

// ---------- download ed estrazione (tar di macOS) ----------

// Archivio .tar.xz con i file indicati ({ 'ffmpeg/bin/ffmpeg': 'contenuto' }), tutti con permessi 644.
function archivio(file) {
  const dir = temporanea('archivio-finto');
  try {
    for (const [nome, contenuto] of Object.entries(file)) {
      fs.mkdirSync(path.dirname(path.join(dir, 'src', nome)), { recursive: true });
      fs.writeFileSync(path.join(dir, 'src', nome), contenuto, { mode: 0o644 });
    }
    execFileSync('/usr/bin/tar', ['-cJf', path.join(dir, 'a.tar.xz'), '-C', path.join(dir, 'src'), ...Object.keys(file).map((n) => n.split('/')[0]).filter((n, i, a) => a.indexOf(n) === i)]);
    return fs.readFileSync(path.join(dir, 'a.tar.xz'));
  } finally {
    cancella(dir);
  }
}

const COMPLETO = {
  'ffmpeg/bin/ffmpeg': '#!/bin/sh\necho ffmpeg-finto\n',
  'ffmpeg/bin/ffprobe': '#!/bin/sh\necho ffprobe-finto\n',
  'ffmpeg/COPYING.LGPLv2.1': 'licenza',
  'ffmpeg/SORGENTI.md': 'sorgenti',
};

// Server locale: `corpi` mappa il percorso al contenuto, il resto dà 404.
async function server(corpi) {
  const s = http.createServer((req, res) => {
    if (!(req.url in corpi)) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { 'content-type': 'application/octet-stream' }).end(corpi[req.url]);
  });
  await new Promise((r) => s.listen(0, '127.0.0.1', r));
  return { base: `http://127.0.0.1:${s.address().port}`, chiudi: () => new Promise((r) => s.close(r)) };
}

// Cartella degli strumenti con un FFmpeg «vecchio» già installato, per vedere se viene sostituito o lasciato com'era.
function cartellaConVecchio() {
  const cartella = temporanea('ffmpeg-mac');
  fs.mkdirSync(path.join(cartella, 'ffmpeg', 'bin'), { recursive: true });
  fs.writeFileSync(path.join(cartella, 'ffmpeg', 'bin', 'ffmpeg'), 'vecchio');
  return cartella;
}
const vecchioIntatto = (cartella) => fs.readFileSync(path.join(cartella, 'ffmpeg', 'bin', 'ffmpeg'), 'utf8') === 'vecchio';

test('scaricaFfmpegMac: scarica, verifica, estrae con permesso di esecuzione e senza quarantena', { skip: !MAC }, async () => {
  const corpo = archivio(COMPLETO);
  const srv = await server({ '/f.tar.xz': corpo });
  const cartella = cartellaConVecchio();
  try {
    const dir = await scaricaFfmpegMac({ cartella, url: `${srv.base}/f.tar.xz`, sha256: sha(corpo), versione: '9.0.3' });
    assert.equal(dir, path.join(cartella, 'ffmpeg'));
    for (const n of ['ffmpeg', 'ffprobe']) {
      const exe = path.join(dir, 'bin', n);
      assert.equal(fs.statSync(exe).mode & 0o777, 0o755, n);
      assert.equal(execFileSync(exe, { encoding: 'utf8' }).trim(), `${n}-finto`);
      // Gatekeeper blocca solo i file con com.apple.quarantine: né fetch né tar devono metterlo.
      assert.doesNotMatch(execFileSync('/usr/bin/xattr', [exe], { encoding: 'utf8' }), /com\.apple\.quarantine/);
    }
    assert.ok(fs.existsSync(path.join(dir, 'SORGENTI.md')));
    assert.ok(!fs.existsSync(path.join(cartella, 'scaricati')), 'cartella di lavoro non cancellata');
  } finally {
    await srv.chiudi();
    cancella(cartella);
  }
});

test('scaricaFfmpegMac: archivio corrotto (SHA-256 diverso), FFmpeg installato intatto', { skip: !MAC }, async () => {
  const corpo = archivio(COMPLETO);
  const srv = await server({ '/f.tar.xz': corpo });
  const cartella = cartellaConVecchio();
  try {
    await assert.rejects(
      scaricaFfmpegMac({ cartella, url: `${srv.base}/f.tar.xz`, sha256: SHA_FINTO }),
      (e) => /FFmpeg per macOS scaricato è corrotto/.test(e.message) && e.message.includes(`atteso:   ${SHA_FINTO}`) && e.message.includes(`ottenuto: ${sha(corpo)}`),
    );
    assert.ok(vecchioIntatto(cartella));
    assert.ok(!fs.existsSync(path.join(cartella, 'scaricati')));
  } finally {
    await srv.chiudi();
    cancella(cartella);
  }
});

test('scaricaFfmpegMac: server irraggiungibile e file inesistente', { skip: !MAC }, async () => {
  const srv = await server({});
  const cartella = cartellaConVecchio();
  try {
    await assert.rejects(
      scaricaFfmpegMac({ cartella, url: `${srv.base}/manca.tar.xz`, sha256: SHA_FINTO }),
      /Download di FFmpeg per macOS non riuscito \(404 Not Found\): http:\/\/127\.0\.0\.1:\d+\/manca\.tar\.xz/,
    );
    const porta = new URL(srv.base).port;
    await srv.chiudi();
    await assert.rejects(
      scaricaFfmpegMac({ cartella, url: `http://127.0.0.1:${porta}/f.tar.xz`, sha256: SHA_FINTO }),
      /Download di FFmpeg per macOS non riuscito, server irraggiungibile \(ECONNREFUSED\)[\s\S]*connessione a Internet/,
    );
    assert.ok(vecchioIntatto(cartella));
  } finally {
    cancella(cartella);
  }
});

test('scaricaFfmpegMac: archivio non scompattabile o incompleto', { skip: !MAC }, async () => {
  const rotto = Buffer.from('non sono un tar.xz');
  const senzaProbe = archivio({ 'ffmpeg/bin/ffmpeg': '#!/bin/sh\n' });
  const srv = await server({ '/rotto': rotto, '/senza': senzaProbe });
  const cartella = cartellaConVecchio();
  try {
    await assert.rejects(scaricaFfmpegMac({ cartella, url: `${srv.base}/rotto`, sha256: sha(rotto) }), /Archivio di FFmpeg non scompattabile/);
    await assert.rejects(scaricaFfmpegMac({ cartella, url: `${srv.base}/senza`, sha256: sha(senzaProbe) }), /Archivio di FFmpeg incompleto .*manca ffmpeg\/bin\/ffprobe/);
    assert.ok(vecchioIntatto(cartella));
    assert.ok(!fs.existsSync(path.join(cartella, 'scaricati')));
  } finally {
    await srv.chiudi();
    cancella(cartella);
  }
});
