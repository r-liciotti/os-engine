// Registro della macchina (piani/2026-12-02-scheda-grafica-design.md §5.4, §5.8): una riga JSON per render, senza
// percorsi, al massimo 200 righe, mai un errore per chi scrive.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { FILE_REGISTRO, ripulisciMessaggio, scriviRegistro } from '../render/registro.mjs';

const temporanea = () => fs.mkdtempSync(path.join(os.tmpdir(), 'os-engine-registro-'));
const righe = (cartella) => fs.readFileSync(path.join(cartella, FILE_REGISTRO), 'utf8').split('\n').filter(Boolean);

test('ripulisciMessaggio: Windows con spazi e accenti', () => {
  const r = ripulisciMessaggio(
    'Chrome non si è avviato: C:\\Users\\Mario Rossì\\AppData\\Local\\os-engine\\chrome\\chrome-headless-shell.exe',
    { casa: 'C:\\Users\\Mario Rossì' },
  );
  assert.match(r, /~/);
  assert.match(r, /chrome-headless-shell\.exe/);
  assert.match(r, /^Chrome non si è avviato: /);
  for (const x of ['Mario', 'Rossì', 'AppData']) assert.ok(!r.includes(x), `${x} in ${r}`);
});

test('ripulisciMessaggio: Mac con spazi e accenti', () => {
  const r = ripulisciMessaggio('FFmpeg: /Users/mario/Video corsi à/out/corso.parziale.mp4: Permission denied', { casa: '/Users/mario' });
  assert.match(r, /corso\.parziale\.mp4/);
  assert.match(r, /Permission denied/);
  for (const x of ['mario', 'Video corsi', 'out/']) assert.ok(!r.includes(x), `${x} in ${r}`);
});

test('ripulisciMessaggio: percorso fuori dalla casa ridotto al nome del file', () => {
  const r = ripulisciMessaggio('pagina D:\\Lavori\\Cliente Uno\\scene\\S01.tsx non compilata', { casa: '/Users/altro' });
  assert.match(r, /S01\.tsx/);
  assert.match(r, /non compilata/);
  for (const x of ['Lavori', 'Cliente Uno', 'scene']) assert.ok(!r.includes(x), `${x} in ${r}`);
  const unc = ripulisciMessaggio('file \\\\server\\condivisa\\Cliente Due\\video.mp4 bloccato', { casa: '/Users/altro' });
  assert.match(unc, /video\.mp4 bloccato/);
  assert.ok(!unc.includes('Cliente Due') && !unc.includes('server'), unc);
});

test('ripulisciMessaggio: cartella di lavoro e testo senza percorsi', () => {
  const r = ripulisciMessaggio('errore in /var/folders/xy/T/os-engine/render-123/pagina/index.html', {
    casa: '/Users/mario', lavoro: '/var/folders/xy/T/os-engine/render-123',
  });
  assert.equal(r, 'errore in <cartella>/pagina/index.html');
  assert.equal(ripulisciMessaggio('codice 1, nessun percorso', { casa: '/Users/mario' }), 'codice 1, nessun percorso');
});

test('scriviRegistro: righe in ordine', () => {
  const c = temporanea();
  for (const n of [1, 2, 3]) scriviRegistro({ n }, { cartella: c });
  assert.deepEqual(righe(c).map((r) => JSON.parse(r).n), [1, 2, 3]);
});

test('scriviRegistro: taglio alle ultime righe solo oltre la soglia', () => {
  const c = temporanea();
  for (let n = 1; n <= 8; n++) scriviRegistro({ n }, { cartella: c, massimo: 5, taglio: 8 });
  assert.equal(righe(c).length, 8);
  scriviRegistro({ n: 9 }, { cartella: c, massimo: 5, taglio: 8 });
  assert.deepEqual(righe(c).map((r) => JSON.parse(r).n), [5, 6, 7, 8, 9]);
});

test('scriviRegistro: righe rovinate non fermano il taglio', () => {
  const c = temporanea();
  fs.writeFileSync(path.join(c, FILE_REGISTRO), '{rotta\n\n{"n":0}\n');
  for (let n = 1; n <= 9; n++) scriviRegistro({ n }, { cartella: c, massimo: 5, taglio: 8 });
  assert.ok(righe(c).length <= 8);
  assert.equal(JSON.parse(righe(c).at(-1)).n, 9);
});

test('scriviRegistro: cartella non creabile, nessuna eccezione', () => {
  const c = temporanea();
  const file = path.join(c, 'un-file');
  fs.writeFileSync(file, 'x');
  assert.doesNotThrow(() => scriviRegistro({ n: 1 }, { cartella: path.join(file, 'sotto') }));
});

// ---------- Correzioni della revisione finale ----------
test('ripulisciMessaggio: indirizzi file:// codificati', () => {
  const r = ripulisciMessaggio('at avvia (file:///C:/Users/Niccol%C3%B2%20Rossi/AppData/Local/Temp/os-engine/x/bundle.js:13092:13)', { casa: 'C:\\Users\\Niccolò Rossi' });
  assert.ok(!r.includes('Niccol') && !r.includes('Rossi') && !r.includes('AppData'), r);
  assert.match(r, /bundle\.js:13092:13\)$/);
  const mac = ripulisciMessaggio('file:///Users/mario/Video%20corsi/foto.png non trovata', { casa: '/Users/mario' });
  assert.ok(!mac.includes('mario') && !mac.includes('Video'), mac);
  assert.match(mac, /foto\.png non trovata/);
});

test('ripulisciMessaggio: cartelle con un punto nel nome', () => {
  const a = ripulisciMessaggio('C:\\Users\\Niccolò Rossi\\Corsi\\Corso v1.2 Sicurezza\\video finale.mp4', { casa: 'C:\\Users\\Niccolò Rossi' });
  assert.ok(!a.includes('Sicurezza') && !a.includes('Corsi'), a);
  assert.match(a, /video finale\.mp4$/);
  const b = ripulisciMessaggio('D:\\Clienti\\Rossi e figli.srl clienti\\scene\\radice.tsx', { casa: '/Users/x' });
  assert.equal(b, 'radice.tsx');
});

test('ripulisciMessaggio: virgolette chiudono il percorso', () => {
  const r = ripulisciMessaggio("Cannot find module '/Users/mario/a b/x.mjs' imported from /Users/mario/c/y.mjs", { casa: '/Users/mario' });
  assert.equal(r, "Cannot find module '~/x.mjs' imported from ~/y.mjs");
});
