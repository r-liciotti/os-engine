import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { copiaInstallata, preparaRiferimento, pulisciRiferimenti, risolviRiferimento, segnaInstallata, statoCartella } from '../../banco/riferimento.mjs';

const RADICE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

test('riferimento inesistente: errore prima di toccare il disco', () => {
  assert.throws(() => risolviRiferimento('v9.9.9-inesistente', RADICE), /Riferimento git sconosciuto: v9\.9\.9-inesistente/);
  assert.ok(!fs.existsSync(path.join(os.tmpdir(), 'os-engine-banco', 'v9.9.9-inesistente')));
});

test('risolviRiferimento e statoCartella', () => {
  const r = risolviRiferimento('HEAD', RADICE);
  assert.match(r.commit, /^[0-9a-f]{40}$/);
  assert.equal(r.breve, r.commit.slice(0, 12));
  const s = statoCartella(RADICE);
  assert.equal(s.commit, r.commit);
  assert.ok(Number.isInteger(s.modificati) && s.modificati >= 0);
});

// lento (npm ci): solo con OS_ENGINE_PESANTI=1
test('prepara, riusa e pulisce una copia di HEAD', { skip: !process.env.OS_ENGINE_PESANTI && 'test pesante' }, async () => {
  const a = await preparaRiferimento('HEAD', RADICE, { log: () => {} });
  assert.ok(fs.existsSync(path.join(a.cartella, 'render', 'render.mjs')));
  assert.ok(fs.existsSync(path.join(a.cartella, 'node_modules')));
  assert.deepEqual(a.env, {});
  const b = await preparaRiferimento('HEAD', RADICE, { log: () => {} });
  assert.equal(b.cartella, a.cartella);
  assert.ok((await pulisciRiferimenti(RADICE)) >= 1);
  assert.ok(!fs.existsSync(a.cartella));
});

test('copiaInstallata: node_modules senza il segnale di npm ci riuscito non basta', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'banco-copia-'));
  try {
    assert.equal(copiaInstallata(dir), false);
    fs.mkdirSync(path.join(dir, 'node_modules')); // npm ci interrotto a metà
    assert.equal(copiaInstallata(dir), false);
    segnaInstallata(dir);
    assert.equal(copiaInstallata(dir), true);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
