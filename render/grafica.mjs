// Grafica dei render (piani/2026-12-02-scheda-grafica-design.md): su Windows Chrome headless disegna col processore
// (SwiftShader) se non gli si chiede la scheda. Ogni render prova i gradini in ordine, dedicata → integrata →
// processore, e tiene il primo in cui il nome WebGL letto da Chrome è una scheda. Nessuna misura di velocità: anche
// una scheda che non fa prima libera il processore. Mac e Linux restano come prima (un solo gradino senza flag).
// Mai --ignore-gpu-blocklist: la lista dei driver difettosi di Chrome protegge i PC dei clienti.

const MODI = ['auto', 'processore'];

// `valore`: opzione `grafica` del render o OS_ENGINE_GRAFICA. Vuota o assente: 'auto', ma 'processore' sotto
// node --test (stessa regola di scegliParallelo), così i test danno lo stesso esito su ogni PC.
export function modoGrafica(valore = process.env.OS_ENGINE_GRAFICA, { sottoTest = Boolean(process.env.NODE_TEST_CONTEXT) } = {}) {
  if (valore === undefined || valore === null || valore === '') return sottoTest ? 'processore' : 'auto';
  if (!MODI.includes(valore)) {
    throw new Error(`OS_ENGINE_GRAFICA (o l'opzione grafica) accetta solo "auto" o "processore": ${JSON.stringify(valore)}`);
  }
  return valore;
}

const D3D11 = ['--enable-gpu', '--use-angle=d3d11'];

// Gradini da provare, in ordine; l'ultimo si tiene sempre.
export function gradini({ modo, piattaforma = process.platform }) {
  if (piattaforma !== 'win32') return [{ nome: 'predefinita', flag: [] }];
  const processore = { nome: 'processore', flag: [] };
  if (modo === 'processore') return [processore];
  return [
    { nome: 'dedicata', flag: [...D3D11, '--force_high_performance_gpu'] },
    { nome: 'integrata', flag: [...D3D11, '--force_low_power_gpu'] },
    processore,
  ];
}

// Il nome WebGL dice chi disegna: SwiftShader (o nessun nome) è il processore.
export const eProcessore = (nome) => !nome || /swiftshader/i.test(nome);

// Da valutare in una pagina: il nome WebGL (UNMASKED_RENDERER_WEBGL) o null. Non lancia mai.
export const ESPRESSIONE_NOME =
  "(() => { try { const g = document.createElement('canvas').getContext('webgl'); if (!g) return null; " +
  "const d = g.getExtension('WEBGL_debug_renderer_info'); return d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) || null : null; } " +
  'catch { return null; } })()';
