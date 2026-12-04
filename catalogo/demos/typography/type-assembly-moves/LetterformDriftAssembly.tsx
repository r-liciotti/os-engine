// Deriva e chiusura delle forme delle lettere (letterform-drift-assembly) — ingresso in stile titoli di testa di Stranger Things.
// Il nome del marchio "Shotcraft" (BRAND.short, abbreviazione di video-shotcraft) diviso in 9 caratteri: ciascuno da una direzione diversa (vettore casuale con seed h(i),
// ampiezza ±260–360px) con blur 8px + opacity 0.35 deriva lentamente dentro, tornando al posto sfalsato
// (delay i×3f, percorso di 45f, Easing.out(cubic)). Al momento del blocco di ogni lettera si dà una volta
// una «pulsazione di approfondimento»: colore del testo ink→#000→ink + contorno 0→3px→0 (8f) — su fondo bianco
// niente bagliore ma approfondimento (caso di riferimento della libreria). Dopo che tutte si sono composte l'intera parola fa scale 1→1.04→1, un respiro di chiusura
// (caso di riferimento: 1.02 era troppo debole, portato a 1.04).
// Fotogrammi chiave: 0–24 ogni lettera parte sfalsata → la lettera i deriva dentro e torna al posto in [i*3, i*3+45] →
// dal fotogramma di blocco i*3+45 pulsazione di approfondimento di 8f (l'ultima lettera 69–77) → 80–104 respiro dell'intera parola →
// 104–150 tutto fermo (46f, senza filtri per fotogramma).
//
// Miglioramento della resa: eliminato il titolo di debug; Backdrop di luce morbida; stack SF di sistema 700, inchiostro quasi nero con tinta;
// oltre a spostamento/blur/opacity, la deriva lega alla stessa p anche la rotazione (±24°→0) e la scala in profondità (1.22→1),
// le lettere tornano a posarsi sul piano dal volo nello spazio davanti alla camera, e non scivolano su un piano; dopo la composizione sotto il testo emerge un'ombra di appoggio leggerissima.
// Aggiunta la durata esportata di 150f (il banco di lavoro originale la deduceva a 56f, il render si fermava a mezz'aria).
import React from 'react';
import { useCurrentFrame, interpolate, Easing } from 'os-engine';
import { G } from '../../_fixtures/Fixtures';
import { Backdrop, EASE, FONT, ramp } from '../../_fixtures/Polish';
import { BRAND } from '../../_fixtures/Brand';

export const LETTERFORM_DRIFT_ASSEMBLY_DURATION = 150;

const h = (n: number) => {
  const s = Math.sin(n * 127.3) * 43758.5453;
  return s - Math.floor(s);
};

const WORD = BRAND.short; // 'Shotcraft' — l'apparizione in stile titoli di testa cade sul nome del marchio
const TRAVEL = 45; // Fotogrammi del percorso di deriva di ogni lettera
const STAG = 3; // Intervallo di sfalsamento
const INK = [23, 24, 28]; // G.ink1 #17181c

export const LetterformDriftAssembly: React.FC = () => {
  const frame = useCurrentFrame();
  const chars = WORD.split('');
  const lastLock = (chars.length - 1) * STAG + TRAVEL; // 69

  // Respiro di chiusura dell'intera parola: 80–92 ingrandita a 1.04, 92–104 ricade, poi sempre 1 → fotogramma deterministico
  const breath =
    frame < 92
      ? interpolate(frame, [80, 92], [1, 1.04], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.inOut(Easing.cubic),
        })
      : interpolate(frame, [92, 104], [1.04, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.inOut(Easing.cubic),
        });
  // Ombra di appoggio dopo la composizione
  const ground = ramp(frame, lastLock - 6, 30, EASE.out);

  return (
    <div style={{ width: 1920, height: 1080, position: 'relative', overflow: 'hidden' }}>
      <Backdrop tone="light" light={{ x: 0.5, y: 0.32 }} accent="#5b63d3" grain={0.05} vignette={0.14} />
      {/* Ombra di appoggio: ellisse d'ombra leggerissima che compare sotto il testo dopo la composizione */}
      <div
        style={{
          position: 'absolute',
          left: 960 - 520,
          top: 540 + 70,
          width: 1040,
          height: 70,
          borderRadius: '50%',
          background: 'radial-gradient(ellipse 50% 50% at 50% 50%, rgba(20,22,32,0.13), rgba(20,22,32,0) 70%)',
          opacity: ground,
          transform: `scale(${breath})`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transform: `scale(${breath})`,
        }}
      >
        {chars.map((c, i) => {
          const start = i * STAG;
          const lock = start + TRAVEL;
          // Progresso della deriva (spostamento / blur / opacity / rotazione / profondità condividono un'unica p)
          const p = interpolate(frame, [start, lock], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.out(Easing.cubic),
          });
          // Vettore iniziale con seme: direzione h(i), ampiezza 260–360px
          const ang = h(i + 1) * Math.PI * 2;
          const mag = 260 + h(i + 101) * 100;
          const dx = Math.cos(ang) * mag * (1 - p);
          const dy = Math.sin(ang) * mag * (1 - p);
          const rot = (h(i + 201) - 0.5) * 48 * (1 - p);
          const depth = 1 + 0.22 * (1 - p);
          const blur = 8 * (1 - p);
          const op = interpolate(p, [0, 1], [0.35, 1]);
          // Pulsazione di approfondimento al blocco: lock→lock+8, onda triangolare 0→1→0
          const pulse =
            frame <= lock || frame >= lock + 8
              ? 0
              : frame < lock + 4
                ? (frame - lock) / 4
                : (lock + 8 - frame) / 4;
          const color = `rgb(${INK.map((v) => Math.round(v * (1 - pulse))).join(',')})`;
          const strokeW = 3 * pulse;
          const settled = p >= 1 && pulse === 0;
          return (
            <span
              key={i}
              style={{
                fontFamily: FONT.sans,
                fontWeight: 700,
                fontSize: 148,
                letterSpacing: '0.02em',
                color: settled ? G.ink1 : color,
                display: 'inline-block',
                transform: settled
                  ? undefined
                  : `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px) rotate(${rot.toFixed(2)}deg) scale(${depth.toFixed(4)})`,
                opacity: op,
                filter: blur > 0.01 ? `blur(${blur.toFixed(2)}px)` : undefined,
                WebkitTextStroke: strokeW > 0.01 ? `${strokeW.toFixed(2)}px #000` : undefined,
              }}
            >
              {c}
            </span>
          );
        })}
      </div>
    </div>
  );
};
