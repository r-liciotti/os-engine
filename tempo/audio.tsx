// Audio: non disegna nulla. Quando viene disegnato registra la traccia in window.__audio
// ({ src, daFotogramma, startFrom }); il mixaggio dopo il render legge quell'elenco.
// "daFotogramma" è l'inizio, in fotogrammi globali, della Sequence che contiene l'Audio.
import React, { useContext } from 'react';
import { InizioCtx } from './inizio.ts';

export type TracciaAudio = { src: string; daFotogramma: number; startFrom: number };

const registro = (): TracciaAudio[] => ((globalThis as any).__audio ??= []);
registro(); // l'elenco esiste (vuoto) fin dall'avvio della pagina

export const Audio: React.FC<{ src: string; volume?: number | ((f: number) => number); startFrom?: number }> = ({ src, startFrom = 0 }) => {
  const daFotogramma = useContext(InizioCtx);
  const tracce = registro();
  if (!tracce.some((t) => t.src === src && t.daFotogramma === daFotogramma && t.startFrom === startFrom)) {
    tracce.push({ src, daFotogramma, startFrom });
  }
  return null;
};
