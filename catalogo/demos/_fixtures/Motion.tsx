// Componenti comuni di Motion — in comune alle 48 schede maturate nel giro di incubazione di motion-lab:
// tabella di easing E / progresso a segmenti seg / interpolazione lerp / pseudo-casualità deterministica rand + il contenitore di coordinate di design DesignStage.
// Tutte funzioni pure, pilotate da useCurrentFrame, che soddisfano il requisito di render deterministico di Remotion.
import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'os-engine';

export const E = {
  linear: (t: number) => t,
  inQuad: (t: number) => t * t,
  outQuad: (t: number) => t * (2 - t),
  inOutQuad: (t: number) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t),
  inCubic: (t: number) => t * t * t,
  outCubic: (t: number) => 1 - Math.pow(1 - t, 3),
  inOutCubic: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  outQuart: (t: number) => 1 - Math.pow(1 - t, 4),
  outQuint: (t: number) => 1 - Math.pow(1 - t, 5),
  inQuart: (t: number) => t * t * t * t,
  outExpo: (t: number) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  inExpo: (t: number) => (t === 0 ? 0 : Math.pow(2, 10 * t - 10)),
  outBack: (t: number, s = 1.70158) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2),
  inBack: (t: number, s = 1.70158) => (s + 1) * t * t * t - s * t * t,
  outElastic: (t: number) =>
    t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1,
  spring: (t: number, bounce = 0.25) => {
    const w = 8 + 8 * (1 - bounce);
    return 1 - Math.exp(-6 * t) * Math.cos(w * t * bounce * 2.2);
  },
};

export const lerp = (t: number, a: number, b: number) => a + (b - a) * t;

// Progresso a segmenti: t normalizzato dentro [t0,t1] e poi passato per ease, con clamp fuori intervallo — la primitiva dell'asse temporale di tutti i movimenti
export const seg = (t: number, t0: number, t1: number, ease: (x: number) => number = E.linear) =>
  ease(Math.min(1, Math.max(0, (t - t0) / (t1 - t0))));

// Pseudo-casualità deterministica (equivalente a random(seed) di Remotion, a parità di seed riproducibile tra fotogrammi / tra render)
export const rand = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// Progresso normalizzato dell'intero video t∈[0,1]: l'ultimo fotogramma vale esattamente 1 (coerente fotogramma per fotogramma con la mappatura di t nel render del video di esempio)
export const useT = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  return Math.min(1, frame / Math.max(1, durationInFrames - 1));
};

// Contenitore di coordinate di design: il contenuto si disegna secondo w×h (default 480×270) e viene ingrandito in proporzione fino a riempire la risoluzione della composizione.
// I valori delle tabelle dei parametri dei movimenti della famiglia motion-lab sono tarati in queste coordinate, e quando si cambia la scala i valori non si toccano.
// raster='zoom': ingrandisce con CSS zoom (ingrandimento in fase di layout, le forme dei caratteri vengono rasterizzate alla dimensione finale, equivalente alla pipeline
// di screenshot originale con DPR=4). Il default è transform scale (ingrandimento in fase di composizione). Per scene con testo fitto e corpi piccoli
// le forme dei caratteri delle due pipeline hanno una differenza percepibile: per allinearsi al video di esempio del video originale si sceglie zoom.
export const DesignStage: React.FC<{
  w?: number;
  h?: number;
  bg?: string;
  raster?: 'scale' | 'zoom';
  children: React.ReactNode;
}> = ({ w = 480, h = 270, bg, raster = 'scale', children }) => {
  const { width } = useVideoConfig();
  const scale = width / w;
  return (
    <AbsoluteFill style={{ background: bg ?? '#000', overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: w,
          height: h,
          overflow: 'hidden',
          ...(raster === 'zoom'
            ? { zoom: scale }
            : { transform: `scale(${scale})`, transformOrigin: 'top left' }),
        }}
      >
        {children}
      </div>
    </AbsoluteFill>
  );
};
