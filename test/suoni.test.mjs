// Suoni: elenco in catalogo/suoni.json, download in <cartellaStrumenti>/suoni, taglio con FFmpeg (piani/2026-12-02-catalogo-design.md §7.4).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { durataAudio, ffmpeg } from '../render/ffmpeg.mjs';
import { cartellaSuoni, elencoSuoni, percorsoSuono, scaricaSuoni, suonoPresente } from '../render/suoni.mjs';
import { cartellaStrumenti } from '../render/strumenti.mjs';

const temporanea = (nome) => fs.mkdtempSync(path.join(os.tmpdir(), `os-engine-${nome}-`));
const cancella = (dir) => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
const sha = (buf) => createHash('sha256').update(buf).digest('hex');

// MP3 finto: un tono di `secondi` secondi generato con l'FFmpeg del motore (nessun file audio nel repository).
function mp3Finto(dir, secondi) {
  const file = path.join(dir, `tono-${secondi}.mp3`);
  ffmpeg(['-f', 'lavfi', '-i', `sine=frequency=440:duration=${secondi}`, '-c:a', 'libmp3lame', file]);
  return fs.readFileSync(file);
}

// Server locale: `corpi` mappa il percorso al contenuto; il resto dà 404. `scaricati` conta le richieste.
async function server(corpi) {
  const richieste = [];
  const s = http.createServer((req, res) => {
    richieste.push(req.url);
    if (!(req.url in corpi)) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { 'Content-Type': 'audio/mpeg' }).end(corpi[req.url]);
  });
  await new Promise((r) => s.listen(0, '127.0.0.1', r));
  return { base: `http://127.0.0.1:${s.address().port}`, richieste, chiudi: () => new Promise((r) => s.close(r)) };
}

const voce = (id, base, percorso, sha256, extra = {}) => ({
  id, tipo: 'effetto', categoria: 'prova', titolo: id, url: `${base}${percorso}`, licenza: 'prova', sha256, durata: 1, ...extra,
});

test('elencoSuoni: forma', () => {
  const suoni = elencoSuoni();
  assert.ok(suoni.length > 0);
  for (const s of suoni) {
    assert.ok(s.id && s.titolo && s.licenza, JSON.stringify(s));
    assert.ok(s.url.startsWith('https://assets.mixkit.co/'), s.url);
    assert.match(s.sha256, /^[0-9a-f]{64}$/, s.id);
    assert.ok(typeof s.durata === 'number' && s.durata > 0, s.id);
    assert.ok(['effetto', 'brano-ritmato', 'brano-tranquillo'].includes(s.tipo), s.id);
    const atteso = { effetto: /^sfx\/[a-z]+\/[^/]+$/, 'brano-ritmato': /^bgm\/[^/]+$/, 'brano-tranquillo': /^musica\/[^/]+$/ }[s.tipo];
    assert.match(s.id, atteso);
    if (s.taglio) assert.ok(s.taglio.inizioS > 0, s.id);
  }
  assert.equal(new Set(suoni.map((s) => s.id)).size, suoni.length, 'id duplicati');
  assert.ok(suoni.some((s) => s.tipo === 'effetto'));
  assert.ok(suoni.some((s) => s.tipo === 'brano-ritmato'));
  assert.equal(suoni.filter((s) => s.tipo === 'brano-tranquillo').length, 10);
});

test('scaricaSuoni: scarica, salta i presenti, continua dopo un errore', async () => {
  const dir = temporanea('suoni');
  const cartella = path.join(dir, 'strumenti');
  const buono = mp3Finto(dir, 1);
  const srv = await server({ '/buono.mp3': buono, '/sbagliato.mp3': buono });
  try {
    const suoni = [
      voce('sfx/prova/mancante', srv.base, '/non-c-e.mp3', sha(buono)),
      voce('sfx/prova/sha-sbagliato', srv.base, '/sbagliato.mp3', 'a'.repeat(64)),
      voce('sfx/prova/buono', srv.base, '/buono.mp3', sha(buono)),
    ];
    const righe = [];
    const primo = await scaricaSuoni({ cartella, suoni, log: (m) => righe.push(m) });
    assert.equal(primo.scaricati, 1);
    assert.equal(primo.presenti, 0);
    assert.deepEqual(primo.mancanti.map((m) => m.id), ['sfx/prova/mancante', 'sfx/prova/sha-sbagliato']);
    assert.match(primo.mancanti[0].errore, /404/);
    assert.match(primo.mancanti[1].errore, /SHA-256 non corrisponde/);
    assert.equal(righe.length, 3);
    const file = path.join(cartellaSuoni(cartella), 'sfx', 'prova', 'buono.mp3');
    assert.deepEqual(fs.readFileSync(file), buono);
    assert.ok(!fs.existsSync(path.join(cartellaSuoni(cartella), 'sfx', 'prova', 'sha-sbagliato.mp3')), 'il file con SHA sbagliato va tolto');

    srv.richieste.length = 0;
    const secondo = await scaricaSuoni({ cartella, suoni: [suoni[2]] });
    assert.deepEqual(secondo, { scaricati: 0, presenti: 1, mancanti: [] });
    assert.deepEqual(srv.richieste, []);
  } finally {
    await srv.chiudi();
    cancella(dir);
  }
});

test('scaricaSuoni: taglio', async () => {
  const dir = temporanea('suoni-taglio');
  const cartella = path.join(dir, 'strumenti');
  const lungo = mp3Finto(dir, 3);
  const srv = await server({ '/lungo.mp3': lungo });
  try {
    const suoni = [voce('musica/lungo', srv.base, '/lungo.mp3', sha(lungo), { tipo: 'brano-tranquillo', taglio: { inizioS: 1 } })];
    const r = await scaricaSuoni({ cartella, suoni });
    assert.equal(r.scaricati, 1, JSON.stringify(r.mancanti));
    const cartellaId = path.join(cartellaSuoni(cartella), 'musica');
    assert.deepEqual(fs.readdirSync(cartellaId).filter((f) => f.endsWith('.mp3')), ['lungo.mp3'], 'il grezzo va tolto');
    assert.ok(Math.abs(durataAudio(path.join(cartellaId, 'lungo.mp3')) - 2) < 0.05);
    // il file tagliato non ha lo SHA-256 dell'elenco, ma il secondo giro lo riconosce
    srv.richieste.length = 0;
    assert.deepEqual(await scaricaSuoni({ cartella, suoni }), { scaricati: 0, presenti: 1, mancanti: [] });
    assert.deepEqual(srv.richieste, []);
  } finally {
    await srv.chiudi();
    cancella(dir);
  }
});

test('percorsoSuono: sconosciuto e non scaricato', () => {
  const dir = temporanea('suoni-percorso');
  try {
    assert.throws(() => percorsoSuono('sfx/non/esiste', dir), /^Error: Suono sconosciuto: sfx\/non\/esiste$/);
    const [primo] = elencoSuoni();
    assert.throws(() => percorsoSuono(primo.id, dir), new RegExp(`^Error: Suono non scaricato: ${primo.id} \\(esegui: npx os-engine-strumenti\\)$`));
    assert.equal(suonoPresente(primo.id, dir), false);
    assert.equal(suonoPresente('sfx/non/esiste', dir), false);
    const file = path.join(cartellaSuoni(dir), ...primo.id.split('/')) + '.mp3';
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, 'x');
    assert.equal(percorsoSuono(primo.id, dir), file);
    assert.equal(suonoPresente(primo.id, dir), true);
  } finally {
    cancella(dir);
  }
});

// Gli strumenti ci sono già (li usano gli altri test): lo script non scarica Chrome né FFmpeg; i suoni sono un elenco
// finto (OS_ENGINE_SUONI_ELENCO) con un indirizzo che dà 404. Con CI la prova del PC è saltata.
test('os-engine-strumenti: suoni mancanti non fanno fallire', async () => {
  const dir = temporanea('suoni-strumenti');
  const srv = await server({});
  const id = 'sfx/prova-strumenti/mancante';
  try {
    const elenco = path.join(dir, 'suoni.json');
    fs.writeFileSync(elenco, JSON.stringify({ versione: 1, suoni: [voce(id, srv.base, '/non-c-e.mp3', 'b'.repeat(64))] }));
    const env = { ...process.env, CI: '1', OS_ENGINE_SUONI_ELENCO: elenco };
    delete env.NODE_TEST_CONTEXT;
    const r = await new Promise((resolve) => {
      // asincrono: spawnSync bloccherebbe il server HTTP di questo stesso processo
      const p = spawn(process.execPath, [path.resolve('render/scarica-strumenti.mjs')], { env, windowsHide: true });
      let stdout = '';
      let stderr = '';
      p.stdout.on('data', (d) => (stdout += d));
      p.stderr.on('data', (d) => (stderr += d));
      p.on('close', (status) => resolve({ status, stdout, stderr }));
    });
    const testo = `${r.stdout}${r.stderr}`;
    assert.equal(r.status, 0, testo);
    assert.match(testo, /\[strumenti\] suoni: 0 scaricati, 0 già presenti/);
    assert.match(testo, new RegExp(`\\[strumenti\\] suoni non scaricati: ${id}`));
    assert.match(testo, /pronto\./);
  } finally {
    await srv.chiudi();
    cancella(path.join(cartellaSuoni(cartellaStrumenti()), 'sfx', 'prova-strumenti'));
    cancella(dir);
  }
});

test('scaricaSuoni: niente file parziali dopo un download o un taglio falliti', async () => {
  const dir = temporanea('suoni-parziali');
  const cartella = path.join(dir, 'strumenti');
  const elenco = path.join(dir, 'suoni.json');
  const precedente = process.env.OS_ENGINE_SUONI_ELENCO;
  try {
    const rotto = Buffer.from('non e un mp3');
    const suoni = [
      voce('sfx/prova/interrotto', 'http://x', '/a.mp3', 'a'.repeat(64)),
      voce('musica/taglio-rotto', 'http://x', '/b.mp3', sha(rotto), { tipo: 'brano-tranquillo', taglio: { inizioS: 1 } }),
    ];
    fs.writeFileSync(elenco, JSON.stringify({ versione: 1, suoni }));
    process.env.OS_ENGINE_SUONI_ELENCO = elenco; // suonoPresente conosce solo gli id in elenco
    const fileDi = (id) => path.join(cartellaSuoni(cartella), ...id.split('/')) + '.mp3';
    // un .origine di un giro precedente che coincide con quello atteso
    fs.mkdirSync(path.dirname(fileDi(suoni[1].id)), { recursive: true });
    fs.writeFileSync(`${fileDi(suoni[1].id)}.origine`, JSON.stringify({ sha256: suoni[1].sha256, taglio: suoni[1].taglio }));
    // scarica finta: scrive il file e poi fallisce (flusso interrotto); per il secondo il grezzo è completo ma non decodificabile
    const scarica = async (url, _sha, destinazione) => {
      fs.mkdirSync(path.dirname(destinazione), { recursive: true });
      if (url.endsWith('/a.mp3')) {
        fs.writeFileSync(destinazione, 'meta');
        throw new Error('connessione interrotta');
      }
      fs.writeFileSync(destinazione, rotto);
    };
    const r = await scaricaSuoni({ cartella, suoni, scarica });
    assert.equal(r.scaricati, 0);
    assert.deepEqual(r.mancanti.map((m) => m.id), suoni.map((s) => s.id));
    for (const s of suoni) {
      assert.equal(suonoPresente(s.id, cartella), false, s.id);
      assert.ok(!fs.existsSync(fileDi(s.id)), s.id);
      assert.ok(!fs.existsSync(`${fileDi(s.id)}.origine`), s.id);
    }
    assert.throws(() => percorsoSuono(suoni[0].id, cartella), /Suono non scaricato/);
  } finally {
    if (precedente === undefined) delete process.env.OS_ENGINE_SUONI_ELENCO;
    else process.env.OS_ENGINE_SUONI_ELENCO = precedente;
    cancella(dir);
  }
});

test('scaricaSuoni: dopo un kill resta un .parziale, il suono non risulta presente e il giro dopo lo pulisce', async () => {
  const dir = temporanea('suoni-kill');
  const cartella = path.join(dir, 'strumenti');
  const elenco = path.join(dir, 'suoni.json');
  const precedente = process.env.OS_ENGINE_SUONI_ELENCO;
  const buono = mp3Finto(dir, 3);
  const srv = await server({ '/buono.mp3': buono, '/lungo.mp3': buono });
  try {
    const suoni = [
      voce('sfx/prova/kill', srv.base, '/buono.mp3', sha(buono)),
      voce('musica/kill-taglio', srv.base, '/lungo.mp3', sha(buono), { tipo: 'brano-tranquillo', taglio: { inizioS: 1 } }),
    ];
    fs.writeFileSync(elenco, JSON.stringify({ versione: 1, suoni }));
    process.env.OS_ENGINE_SUONI_ELENCO = elenco;
    const fileDi = (id) => path.join(cartellaSuoni(cartella), ...id.split('/')) + '.mp3';
    // stato lasciato da un processo ucciso a metà: file di lavoro troncati, nessun file finale, nessuna origine
    const avanzi = [`${fileDi(suoni[0].id)}.parziale`, `${fileDi(suoni[1].id)}.grezzo.mp3`, `${fileDi(suoni[1].id)}.parziale.mp3`];
    for (const a of avanzi) {
      fs.mkdirSync(path.dirname(a), { recursive: true });
      fs.writeFileSync(a, buono.subarray(0, 100));
    }
    for (const s of suoni) assert.equal(suonoPresente(s.id, cartella), false, s.id);
    assert.throws(() => percorsoSuono(suoni[0].id, cartella), /Suono non scaricato/);

    const r = await scaricaSuoni({ cartella, suoni });
    assert.equal(r.scaricati, 2, JSON.stringify(r.mancanti));
    for (const a of avanzi) assert.ok(!fs.existsSync(a), a);
    for (const s of suoni) assert.equal(suonoPresente(s.id, cartella), true, s.id);
    assert.equal(sha(fs.readFileSync(fileDi(suoni[0].id))), sha(buono)); // completo, non troncato
    assert.ok(durataAudio(fileDi(suoni[1].id)) < 2.5); // tagliato di 1 s
    assert.ok(fs.existsSync(`${fileDi(suoni[1].id)}.origine`));
    const di = await scaricaSuoni({ cartella, suoni });
    assert.equal(di.presenti, 2);
  } finally {
    if (precedente === undefined) delete process.env.OS_ENGINE_SUONI_ELENCO;
    else process.env.OS_ENGINE_SUONI_ELENCO = precedente;
    await srv.chiudi();
    cancella(dir);
  }
});

test('os-engine-strumenti --senza-suoni: non scarica nessun suono', async () => {
  const dir = temporanea('suoni-senza');
  const srv = await server({});
  try {
    const elenco = path.join(dir, 'suoni.json');
    fs.writeFileSync(elenco, JSON.stringify({ versione: 1, suoni: [voce('sfx/prova-senza/uno', srv.base, '/uno.mp3', 'c'.repeat(64))] }));
    const env = { ...process.env, CI: '1', OS_ENGINE_SUONI_ELENCO: elenco };
    delete env.NODE_TEST_CONTEXT;
    const r = await new Promise((resolve) => {
      const p = spawn(process.execPath, [path.resolve('render/scarica-strumenti.mjs'), '--senza-suoni'], { env, windowsHide: true });
      let testo = '';
      p.stdout.on('data', (d) => (testo += d));
      p.stderr.on('data', (d) => (testo += d));
      p.on('close', (status) => resolve({ status, testo }));
    });
    assert.equal(r.status, 0, r.testo);
    assert.match(r.testo, /\[strumenti\] suoni saltati \(--senza-suoni\)/);
    assert.doesNotMatch(r.testo, /suoni: \d+ scaricati/);
    assert.deepEqual(srv.richieste, []); // nessun tentativo di download
    assert.match(r.testo, /pronto\./);
  } finally {
    await srv.chiudi();
    cancella(dir);
  }
});

// bpm dei brani ritmati misurati il 07/12/2026 sui file del catalogo (SHA-256 verificati) con tre metodi che concordano:
// griglia a minimi quadrati sui battiti di librosa (ritmo.py di OSVideoPromo), autocorrelazione degli attacchi a 32 e a
// 64 battiti. I valori di prima (129, 86, 123, 103) portavano i tagli fuori battito di 4-7 fotogrammi in 30 s.
test('suoni.json: bpm dei brani ritmati come misurati', () => {
  const attesi = { 'bgm/cat-walk': 130, 'bgm/g-eazy-nba-type': 86.67, 'bgm/house-vibez': 122, 'bgm/tonight-hiphop': 105 };
  const brani = elencoSuoni().filter((s) => s.tipo === 'brano-ritmato');
  assert.deepEqual(Object.fromEntries(brani.map((s) => [s.id, s.bpm])), attesi);
});
