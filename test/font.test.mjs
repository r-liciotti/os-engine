import { test } from 'node:test';
import assert from 'node:assert/strict';
import { apriComposizione } from './aiuto.mjs';

// Il font arriva da @fontsource/inter, compilato accanto alla pagina: con la rete bloccata
// (ogni nome host risolve in NOTFOUND) Inter 700 deve essere caricato e usato.
test('font locali senza rete', async () => {
  const pagina = await apriComposizione({
    ingresso: 'test/scene/Prova.tsx',
    composizione: 'Font',
    flagChrome: ['--host-resolver-rules=MAP * ~NOTFOUND'],
  });
  try {
    await pagina.valuta('window.__vai(0)');
    assert.equal(await pagina.valuta(`document.fonts.check('700 40px "Inter"')`), true);
    // check() vale true anche quando nessuna @font-face corrisponde: si controlla anche che Inter 700 sia caricato davvero
    const caricati = await pagina.valuta(
      `[...document.fonts].filter((f) => f.family.replace(/["']/g, '') === 'Inter' && f.weight === '700' && f.status === 'loaded').length`,
    );
    assert.ok(caricati >= 1, `Inter 700 caricati: ${caricati}`);
    const inter = await pagina.valuta('document.getElementById("inter").getBoundingClientRect().width');
    const arial = await pagina.valuta('document.getElementById("arial").getBoundingClientRect().width');
    assert.ok(inter > 0 && arial > 0, `larghezze ${inter} e ${arial}`);
    assert.notEqual(inter, arial);
  } finally {
    await pagina.chiudi();
  }
});
