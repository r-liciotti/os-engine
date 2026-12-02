// Pagina aperta da Chrome durante il render: mostra la composizione richiesta al fotogramma richiesto.
// Il render inietta window.__RENDER = { composizione, props } prima del caricamento
// (Page.addScriptToEvaluateOnNewDocument). Quando la pagina è pronta:
// - window.__info = { durationInFrames, fps, width, height } (dopo calculateMetadata);
// - window.__vai(f, attese, campione, campioni) disegna il fotogramma f (stesso comportamento del prototipo),
//   aspetta i delayRender aperti (non nell'anteprima) e rifiuta se la scena ha lanciato un errore o se un'immagine non si carica (messaggio con il src);
// - window.__anteprima = true (lo imposta il server dell'anteprima): niente campioni, il mosso resta a strati;
// - window.__pronto = true; se qualcosa va storto window.__errore contiene il messaggio.
// Il file d'ingresso delle scene (registerRoot) è importato prima di questo file da compila.mjs.
import React from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { elencoComposizioni } from '../tempo/composizioni.tsx';
import { attendiRitardi, ritardiAperti } from '../tempo/ambiente.ts';
import { FrameProvider, leggiComposizioni } from '../tempo/index.tsx';

type Info = { durationInFrames: number; fps: number; width: number; height: number };

declare global {
  interface Window {
    __RENDER?: { composizione: string; props?: Record<string, unknown> };
    __info?: Info;
    __vai: (f: number, attese?: number, campione?: number, campioni?: number) => Promise<number>;
    __mbCampioni?: number;
    __pronto?: boolean;
    __errore?: string;
    __anteprima?: boolean;
    __ritardiAperti?: () => string[];
  }
}

const testoErrore = (e: unknown) =>
  e instanceof Error ? (e.stack?.includes(e.message) ? e.stack : `${e.message}\n${e.stack ?? ''}`) : String(e);

async function avvia() {
  const richiesta = window.__RENDER;
  if (!richiesta?.composizione) throw new Error('window.__RENDER.composizione mancante: la pagina va aperta dal render');
  const id = richiesta.composizione;
  const composizioni = await leggiComposizioni(richiesta.props ?? {}, id);
  const voce = composizioni.get(id);
  if (!voce) {
    const tutte = elencoComposizioni();
    throw new Error(`Composizione "${id}" non trovata. Composizioni disponibili: ${tutte.join(', ') || 'nessuna'}`);
  }
  const { component: Scena, props, durationInFrames, fps, width, height } = voce;
  const config = { durationInFrames, fps, width, height };

  // Dimensioni della pagina uguali a quelle della composizione (dipendono dalle props: index.html non le conosce).
  for (const el of [document.documentElement, document.body]) {
    el.style.width = `${width}px`;
    el.style.height = `${height}px`;
  }
  const contenitore = document.getElementById('radice')!;
  contenitore.style.width = `${width}px`;
  contenitore.style.height = `${height}px`;

  // Un errore della scena durante il disegno non arriva a chi chiama render(): lo si espone al render.
  const root = createRoot(contenitore, { onUncaughtError: (e) => { window.__errore ??= testoErrore(e); } });
  const disegna = (frame: number, campione = 0, campioni?: number) =>
    flushSync(() =>
      root.render(
        <FrameProvider frame={frame} config={config} campione={window.__anteprima ? null : { indice: campione, totale: campioni }}>
          <Scena {...props} />
        </FrameProvider>,
      ),
    );

  const controllaErrore = () => {
    if (window.__errore) throw new Error(window.__errore);
  };

  window.__info = config;
  window.__ritardiAperti = ritardiAperti;
  // Disegna il fotogramma f. Con il mosso da otturatore disegna solo il campione indicato (0 = primo)
  // e restituisce quanti campioni servono per quel fotogramma (1 se la scena non ha mosso in quel punto).
  // "campioni" è il numero totale deciso dal render dopo il primo passaggio.
  // Se la scena ha lanciato un errore (window.__errore) o un'immagine non si carica, rifiuta con il messaggio
  // (l'errore resta: le chiamate successive rifiutano allo stesso modo).
  window.__vai = async (f: number, attese = 2, campione = 0, campioni?: number) => {
    controllaErrore();
    window.__mbCampioni = 1;
    disegna(f, campione, campioni);
    controllaErrore();
    await document.fonts.ready;
    // immagini: aspetta caricamento e decodifica prima dello screenshot
    const rotte: string[] = [];
    await Promise.all([...document.images].map(async (i) => {
      const src = i.getAttribute('src');
      if (!src) return;
      if (!i.complete) await new Promise((r) => { i.onload = i.onerror = r; });
      await i.decode().catch(() => { if (!i.naturalWidth) rotte.push(src); });
    }));
    if (rotte.length) throw new Error(`Immagine non caricata: ${[...new Set(rotte)].join(', ')}`);
    // delayRender aperti: il fotogramma non è pronto finché non sono chiusi (l'anteprima non aspetta).
    if (!window.__anteprima) await attendiRitardi();
    for (let i = 0; i < attese; i++) await new Promise((r) => requestAnimationFrame(r));
    controllaErrore();
    return window.__mbCampioni ?? 1;
  };
  disegna(0);
  window.__pronto = true;
}

avvia().catch((e: unknown) => {
  window.__errore = testoErrore(e);
});
