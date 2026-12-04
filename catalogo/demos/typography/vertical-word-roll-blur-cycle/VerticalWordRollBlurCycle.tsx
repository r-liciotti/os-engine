// vertical-word-roll-blur-cycle — Word Roll rullo verticale di parole (versione definitiva di motion-lab trasposta in Remotion nativo)
// La seconda metà dello slogan (frase di forza di video-shotcraft "Crafted for ___") usa un rullo verticale che cicla Launches→Demos→Promos→Every Shot: la parola centrale è nitida e colorata, le righe adiacenti in grigio chiaro con
// blur verticale (profondità di campo del rullo), a ogni passo outQuint veloce all'inizio e lento alla fine con un lieve overshoot, nell'istante dell'assestamento la parola centrale passa dal grigio al colore d'accento.
// Resa: il blur diventa un vero gaussiano verticale (SVG feGaussianBlur solo in direzione y, i tratti orizzontali non si sfocano), durante la rotazione si somma in più, in base alla velocità
// del rullo, un motion blur verticale (a riposo 0); le righe più lontane dal centro sono leggermente schiacciate secondo la superficie curva del tamburo; i bordi superiore e inferiore della finestra sfumano con bordo morbido,
// non più un ritaglio netto; luce morbida di sfondo + grana.
// Coordinate di progetto 480×270 (DesignStage ingrandisce in proporzione), i valori della tabella dei parametri sono tarati su questo sistema di coordinate.
import React from 'react';
import { DesignStage, E, seg, useT } from '../../_fixtures/Motion';
import { Backdrop, FONT, Grain } from '../../_fixtures/Polish';

export const VERTICAL_WORD_ROLL_BLUR_CYCLE_DURATION = 150; // 5000ms @30fps

const ROW = 44;
const WORDS = ['Launches', 'Demos', 'Promos', 'Every Shot'];
// 3 cambi di parola, ognuno 0.11 (≈0.55s)
const STEPS = [0.16, 0.36, 0.56];

const ACCENT = '#5b63d3';
const ACCENT_DIM = '#B9B9BE';
const INK = '#17181c';
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
// Miscela di colori esadecimali secondo k (equivalente a mixHex dell'effect.js originale)
const mixHex = (a: string, b: string, k: number) => {
  k = clamp01(k);
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const c = pa.map((v, i) => Math.round(v + (pb[i] - v) * k));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
};

// Progresso del rullo p: ogni passo 0.7·outQuint + 0.3·outBack (veloce all'inizio e lentissimo alla fine + lieve overshoot e ricaduta)
const reelAt = (t: number) => {
  let p = 0;
  for (const s of STEPS) {
    const u = seg(t, s, s + 0.11);
    p += 0.7 * E.outQuint(u) + 0.3 * E.outBack(u);
  }
  return p;
};
const DT = 0.5 / (VERTICAL_WORD_ROLL_BLUR_CYCLE_DURATION - 1); // t corrispondente a mezzo fotogramma

export const VerticalWordRollBlurCycle: React.FC = () => {
  const t = useT();
  const p = reelAt(t);
  // Velocità del rullo (righe/fotogramma) → motion blur verticale (px di progetto), a riposo 0
  const speed = Math.abs(reelAt(t + DT) - reelAt(t - DT));
  const motionBlur = Math.min(4, speed * ROW * 0.22);

  return (
    <div style={{ position: 'absolute', inset: 0 }}>
    <DesignStage bg="#F4F4F2">
      <Backdrop tone="light" light={{ x: 0.5, y: 0.3 }} accent={ACCENT} vignette={0.12} grain={0} />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: FONT.sans,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            // Alla fine l'intero gruppo svanisce
            opacity: 1 - seg(t, 0.9, 0.985) * 0.999,
          }}
        >
          <div
            style={{
              fontSize: 30,
              fontWeight: 800,
              color: INK,
              letterSpacing: -0.5,
            }}
          >
            Crafted for
          </div>
          {/* Finestra alta tre righe, la colonna del rullo scorre al suo interno, riga centrale = seconda riga; i bordi superiore e inferiore sfumano con bordo morbido */}
          <div
            style={{
              position: 'relative',
              height: ROW * 3,
              width: 190,
              overflow: 'hidden',
              WebkitMaskImage: 'linear-gradient(180deg, transparent 0%, #000 26%, #000 74%, transparent 100%)',
              maskImage: 'linear-gradient(180deg, transparent 0%, #000 26%, #000 74%, transparent 100%)',
            }}
          >
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                transform: `translateY(${ROW - p * ROW}px)`,
              }}
            >
              {WORDS.map((w, i) => {
                const d = Math.abs(i - p);
                // Blur verticale delle righe adiacenti: entro 1 riga dal centro lineare 0→3px, più lontano 3→5px; durante la rotazione si somma il motion blur
                const blur = (d < 1 ? 3 * d : 3 + 2 * Math.min(d - 1, 1)) + motionBlur;
                const op = d < 1 ? 1 - 0.65 * d : Math.max(0.1, 0.35 - 0.23 * (d - 1));
                // Superficie curva del tamburo: più lontano dal centro più schiacciata (al massimo 14%)
                const squash = 1 - 0.14 * Math.min(1, d / 1.4);
                const fid = `vroll-${i}`;
                return (
                  <div key={w} style={{ position: 'relative', height: ROW }}>
                    <svg width={0} height={0} style={{ position: 'absolute' }} aria-hidden>
                      <filter id={fid} x="-10%" y="-120%" width="120%" height="340%" colorInterpolationFilters="sRGB">
                        <feGaussianBlur stdDeviation={`0 ${blur.toFixed(2)}`} />
                      </filter>
                    </svg>
                    <div
                      style={{
                        height: ROW,
                        display: 'flex',
                        alignItems: 'center',
                        fontSize: 30,
                        fontWeight: 800,
                        letterSpacing: -0.5,
                        whiteSpace: 'nowrap', // L'ultima parola "Every Shot" contiene uno spazio, vietato andare a capo
                        filter: blur > 0.05 ? `url(#${fid})` : undefined,
                        opacity: op,
                        transform: `scaleY(${squash.toFixed(4)})`,
                        // Tinteggiatura all'assestamento: la parola centrale da grigio → colore d'accento (più d è piccolo, più è colorata)
                        color: mixHex(ACCENT_DIM, ACCENT, clamp01(1 - d * 2.4)),
                      }}
                    >
                      {w}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </DesignStage>
    {/* La grana sta fuori dal contenitore delle coordinate di progetto, campionata sui pixel del video finito, non si ingrossa con l'ingrandimento di 4× */}
    <Grain opacity={0.05} />
    </div>
  );
};
