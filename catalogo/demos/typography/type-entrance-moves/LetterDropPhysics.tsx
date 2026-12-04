// Caduta e accumulo dei caratteri (letter-drop-physics) — FallingLetterAnimation.
// Il nome del marchio "Shotcraft" (BRAND.short) di 9 caratteri disposto in una riga con la larghezza naturale del font (il layout flex gestisce solo gli slot, tutti i movimenti passano per transform senza cambiare l'impaginazione),
// il carattere i parte a cadere dal fotogramma 4+36·(1−(1−i/8)^1.5) (intervalli 6.5→1.6f sempre più fitti, accelerazione forzata R2):
// ① accelerazione di gravità y = D*(t/24)^2 cade di 720px fino a terra, durante la caduta si allunga in verticale in base alla velocità + motion blur verticale;
// ② dopo l'atterraggio 2 rimbalzi smorzati (altezza 30% / 9%, tratti parabolici 4u(1-u) uniti), a ogni contatto con il suolo uno schiacciamento (squash)
//    e un rimbalzo smorzato; nell'istante dell'atterraggio rotate a una piccola inclinazione seed hash ±6° e mantenuta (si ferma storto);
//    sotto ogni carattere un'ombra di contatto: più è alto da terra più è grande, sfumata e tenue, all'atterraggio si raccoglie in una macchia piccola e netta;
// ③ battito del fotogramma 110: prima 2f di inspirazione che gonfia a 1.06, poi 6f ease-out tutti insieme tornano in ordine (rotate→0, sfasamento→0,
//    scale 1.06→1), poi emerge il sottotitolo «Every shot lands on the beat.»; fotogrammi 116–150 davvero fermi (≥34f) a chiudere.
import React from 'react';
import { useCurrentFrame } from 'os-engine';
import { G } from '../../_fixtures/Fixtures';
import { Backdrop, EASE, FONT, Grain, SpeedBlur, mix, ramp, tracking } from '../../_fixtures/Polish';
import { BRAND } from '../../_fixtures/Brand';

export const LETTER_DROP_PHYSICS_DURATION = 150;

// Pseudocasualità deterministica
const h = (n: number) => {
  const s = Math.sin(n * 127.3) * 43758.5453;
  return s - Math.floor(s);
};

const WORD = BRAND.short; // 'Shotcraft' (senza lettere con discendenti, tutte con la linea di base a contatto con il suolo)
const SIZE = 176; // Corpo
const FLOOR_Y = 600; // Linea del suolo (linea di base dei caratteri)
const BASE = Math.round(SIZE * 0.886); // Dalla cima del line box del testo alla linea di base (SF Pro, misurato con lineHeight 1)
const ROW_TOP = FLOOR_Y - BASE; // Cima del line box del testo: la linea di base poggia esattamente sulla linea del suolo

const PAD = 200; // Espansione dello strato di motion blur
const DROP = 720; // Distanza di caduta
const T_FALL = 24; // Tempo per arrivare a terra
const T_B1 = 16; // Durata del primo rimbalzo (altezza 30%)
const T_B2 = 8; // Durata del secondo rimbalzo (altezza 9%)
const SNAP = 110; // Il battito del ritorno in ordine
const SNAP_DUR = 6;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

// Fotogramma di partenza: sfalsamento non aritmetico, sempre più fitto
const startOf = (i: number) => 4 + 36 * (1 - Math.pow(1 - i / (WORD.length - 1), 1.5));

// Spostamento verticale del singolo carattere (rispetto al suolo, negativo = sopra)
const dropY = (t: number): number => {
  if (t <= 0) return -DROP;
  if (t < T_FALL) return -DROP + DROP * (t / T_FALL) ** 2; // Accelerazione di gravità
  if (t < T_FALL + T_B1) {
    const u = (t - T_FALL) / T_B1;
    return -DROP * 0.3 * 4 * u * (1 - u); // Rimbalzo 1: 30%
  }
  if (t < T_FALL + T_B1 + T_B2) {
    const u = (t - T_FALL - T_B1) / T_B2;
    return -DROP * 0.09 * 4 * u * (1 - u); // Rimbalzo 2: 9%
  }
  return 0;
};

// Quantità di schiacciamento al contatto: tre contatti col suolo (atterraggio / ricaduta dal primo rimbalzo / ricaduta dal secondo) ciascuno dà un'oscillazione smorzata, intensità 1 / 0.45 / 0.18
const IMPACTS: [number, number][] = [
  [T_FALL, 1],
  [T_FALL + T_B1, 0.45],
  [T_FALL + T_B1 + T_B2, 0.18],
];
const squashAt = (t: number) => {
  let s = 0;
  for (const [t0, k] of IMPACTS) {
    const d = t - t0;
    if (d < 0 || d > 16) continue;
    s += k * Math.exp(-d / 2.6) * Math.cos(d * 0.85);
  }
  return s;
};

export const LetterDropPhysics: React.FC = () => {
  const frame = useCurrentFrame();
  // Ritorno in ordine al fotogramma 110: 108–110 inspirazione che gonfia, 110–116 ease-out di ricaduta
  const inhale = ramp(frame, SNAP - 2, 2, EASE.out);
  const snap = ramp(frame, SNAP, SNAP_DUR, EASE.snappy);
  const snapRot = ramp(frame, SNAP, SNAP_DUR + 2, EASE.overshoot); // Il ritorno dell'angolo storto ha un po' di overshoot
  const pulse = 0.06 * inhale * (1 - snap);
  // Sottotitolo: emerge dopo il ritorno in ordine
  const sub = ramp(frame, SNAP + 4, 18, EASE.out);

  return (
    <div style={{ width: 1920, height: 1080, overflow: 'hidden', position: 'relative', fontFamily: FONT.sans }}>
      <Backdrop tone="light" light={{ x: 0.5, y: 0.16 }} grain={0} vignette={0.16} />

      {/* Suolo: un piano che scurisce verso il basso sotto l'orizzonte + un filetto d'orizzonte che sfuma alle due estremità */}
      <div style={{
        position: 'absolute', left: 0, right: 0, top: FLOOR_Y, bottom: 0,
        background: 'linear-gradient(180deg, rgba(40,42,52,0.035) 0%, rgba(40,42,52,0.012) 30%, rgba(40,42,52,0) 64%)',
      }} />
      <div style={{
        position: 'absolute', left: 160, right: 160, top: FLOOR_Y, height: 1,
        background: 'linear-gradient(90deg, rgba(20,22,28,0) 0%, rgba(20,22,28,0.16) 22%, rgba(20,22,28,0.16) 78%, rgba(20,22,28,0) 100%)',
      }} />
      <div style={{
        position: 'absolute', left: 160, right: 160, top: FLOOR_Y + 1, height: 1,
        background: 'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.7) 30%, rgba(255,255,255,0.7) 70%, rgba(255,255,255,0) 100%)',
      }} />

      {/* Riga di testo: flex dispone gli slot con la larghezza naturale dei caratteri, il carattere dentro ogni slot fa solo transform */}
      <div style={{
        position: 'absolute', left: 0, right: 0, top: ROW_TOP, height: SIZE,
        display: 'flex', justifyContent: 'center',
        fontSize: SIZE, fontWeight: 800, lineHeight: 1, letterSpacing: tracking(SIZE, true), color: G.ink1,
      }}>
        {WORD.split('').map((ch, i) => {
          const t = frame - startOf(i);
          const y = dropY(t);
          const vy = dropY(t + 0.5) - dropY(t - 0.5);
          const air = -y; // Altezza da terra
          // Nell'istante dell'atterraggio si inclina di un piccolo angolo seed (±6°), prima dell'atterraggio è 0; il battito snap torna in ordine a zero
          const tiltTarget = (h(i + 1) - 0.5) * 12;
          const landP = EASE.out(clamp01((t - T_FALL) / 6));
          const rot = tiltTarget * landP * (1 - snapRot);
          // Stare in piedi storto = un angolo della base tocca terra: in base all'angolo storto si solleva il carattere di sin|θ|·metà larghezza del carattere, l'angolo della base resta sempre a contatto senza penetrare nel suolo
          const jitter = -Math.sin((Math.abs(rot) * Math.PI) / 180) * 48;
          // Allungamento (velocità di caduta) + schiacciamento (contatto col suolo), conservando il volume: scaleX ≈ 1/scaleY
          const stretch = Math.min(1, Math.abs(vy) / 60) * 0.1 * (t < T_FALL ? 1 : 0.6);
          const sq = squashAt(t);
          const sy = (1 + stretch) * (1 - 0.2 * sq) + pulse;
          const sx = (1 - stretch * 0.55) * (1 + 0.15 * sq) + pulse;
          // Ombra di contatto: aderente a terra piccola e netta, in aria grande, sfumata e tenue; prima di entrare in quadro è quasi invisibile
          const lift = clamp01(air / 420);
          const shOp = (t < 0 ? 0 : 0.2) * (1 - lift * 0.85) * clamp01((t + 2) / 8);
          const shW = mix(0.74, 1.3, lift) * (1 + 0.12 * Math.max(0, sq));
          const shBlur = mix(7, 28, lift);
          return (
            <span key={i} style={{ position: 'relative', display: 'inline-block' }}>
              {/* Carattere segnaposto: sostiene la larghezza naturale, invisibile */}
              <span style={{ visibility: 'hidden' }}>{ch}</span>
              {/* Ombra di contatto */}
              <div style={{
                position: 'absolute', left: '50%', top: BASE - 7, width: '84%', height: 14,
                transform: `translateX(-50%) scaleX(${shW.toFixed(3)})`,
                borderRadius: '50%', background: 'rgba(22,24,34,1)',
                opacity: shOp, filter: `blur(${shBlur.toFixed(1)}px)`,
              }} />
              {/* Strato di movimento: lo spostamento è all'esterno, il blur si muove con esso (pieno nella fase di caduta, dimezzato nei rimbalzi, per evitare che al contatto si impasti); schiacciamento / angolo storto attorno al punto di contatto */}
              {/* Lo strato di blur si espande di PAD su tutti i lati: l'area del filtro SVG si calcola sul box dell'elemento, un box troppo stretto taglia la scia con bordi netti */}
              <div style={{
                position: 'absolute', left: -PAD, right: -PAD, top: -PAD, bottom: -PAD,
                transform: `translateY(${(y + jitter).toFixed(2)}px)`,
              }}>
                <SpeedBlur vx={0} vy={vy} amount={t < T_FALL ? 0.26 : 0.12} max={16}>
                  <div style={{
                    position: 'absolute', left: PAD, right: PAD, top: PAD, bottom: PAD, textAlign: 'center',
                    transform: `rotate(${rot.toFixed(3)}deg) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`,
                    transformOrigin: '50% 86%',
                  }}>
                    {ch}
                  </div>
                </SpeedBlur>
              </div>
            </span>
          );
        })}
      </div>

      {/* Sottotitolo: il punto fermo dopo il battito del ritorno in ordine */}
      <div style={{
        position: 'absolute', left: 0, right: 0, top: FLOOR_Y + 70, textAlign: 'center',
        fontSize: 36, fontWeight: 500, letterSpacing: tracking(36), color: G.ink2,
        opacity: sub, transform: `translateY(${((1 - sub) * 10).toFixed(2)}px)`,
      }}>
        Every shot lands on the beat.
      </div>

      <Grain opacity={0.05} />
    </div>
  );
};
