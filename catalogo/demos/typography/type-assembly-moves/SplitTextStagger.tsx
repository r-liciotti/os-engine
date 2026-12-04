// Divisione e salita con maschera lettera per lettera (split-text-stagger) — ingresso tipico di GSAP SplitText.
// Il titolo "FRAME MOTION." (prima metà della frase breve del marchio video-shotcraft) diviso in span per carattere, ognuno avvolto in un box dell'altezza di riga con overflow:hidden,
// lo strato interno sale da translateY(115%) a 0, ciascuno 14f Easing.out(cubic), con 10% di overshoot
// e poi 6f di ricaduta (il piano originale aveva 6% di overshoot, rincarato al 10% secondo la soglia di percepibilità). delay = indice del carattere×2f.
// Un sottile filetto di linea di base in basso cresce da sinistra a destra nello stesso fotogramma in cui parte la prima lettera, suggerendo l'esistenza della linea di ritaglio.
// Fotogrammi chiave: 0–12 hold a scena vuota → 12 parte la prima lettera + la linea di base inizia a crescere → ogni lettera parte da 12+i*2,
// 14f per salire al -10% di overshoot → poi 6f di ricaduta che torna a 0 → l'ultima lettera (indice 12) si assesta a 56f →
// 56–130 tutto fermo (74f ≥ 40f, senza strati di rumore per fotogramma).
//
// Miglioramento della resa: eliminato il titolo di debug; Backdrop di luce morbida; stack SF di sistema 700, corpo 120→136;
// nella fase rapida di salita si aggiunge un motion blur in direzione y in base alla velocità verticale di ogni lettera (a riposo 0); la linea di base passa al colore d'accento, con larghezza rigorosamente uguale alla riga di testo,
// la crescita usa un forte ease-out; aggiunta la durata esportata di 130f (il banco di lavoro originale la deduceva a 56f, si staccava appena assestata l'ultima lettera).
import React from 'react';
import { useCurrentFrame, interpolate, Easing } from 'os-engine';
import { G } from '../../_fixtures/Fixtures';
import { Backdrop, EASE, FONT as PFONT, ramp } from '../../_fixtures/Polish';

export const SPLIT_TEXT_STAGGER_DURATION = 130;

const TEXT = 'FRAME MOTION.'; // Prima metà della frase breve del marchio Frame motion. Craft the shot. (13 caratteri, della stessa lunghezza del testo)
const START = 12; // Fotogramma di partenza della prima lettera
const RISE = 14; // Durata della salita
const SETTLE = 6; // Durata della ricaduta dall'overshoot
const OVERSHOOT = -10; // Overshoot fino a -10% (nel piano originale 6%, rincarato)
const FONT = 136;
const LINE_H = 1.05; // Altezza di riga dello span (la percentuale di translateY ha questo come base)

// Spostamento verticale del singolo carattere (%): 115 → -10 (out cubic) → 0 (out quad), deterministico per fotogramma
const charY = (f: number, idx: number): number => {
  const t0 = START + idx * 2;
  if (f < t0 + RISE) {
    return interpolate(f, [t0, t0 + RISE], [115, OVERSHOOT], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    });
  }
  return interpolate(f, [t0 + RISE, t0 + RISE + SETTLE], [OVERSHOOT, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.quad),
  });
};

export const SplitTextStagger: React.FC = () => {
  const frame = useCurrentFrame();
  const chars = TEXT.split('');
  // Linea di base: parte nello stesso fotogramma in cui parte la prima lettera, cresce da sinistra a destra fino al 100%
  const lineW = ramp(frame, START, 30, EASE.snappy) * 100;

  return (
    <div style={{ width: 1920, height: 1080, position: 'relative', overflow: 'hidden' }}>
      <Backdrop tone="light" light={{ x: 0.42, y: 0.3 }} accent="#5b63d3" grain={0.045} vignette={0.12} />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {/* Contenitore di riga: la linea di base ha la stessa larghezza della riga di testo */}
        <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'stretch' }}>
          <div style={{ display: 'flex' }}>
            {chars.map((c, i) => {
              const y = charY(frame, i);
              // Velocità verticale (px/fotogramma) → blur in direzione y
              const vy = Math.abs(charY(frame + 0.5, i) - charY(frame - 0.5, i)) * FONT * LINE_H * 0.01;
              const blur = Math.min(10, vy * 0.32);
              const id = `sts-vb-${i}`;
              return (
                <div
                  key={i}
                  style={{
                    // Box della maschera: sopra si lascia 0.3em di spazio in testa per contenere l'overshoot, il bordo inferiore è la linea di ritaglio
                    overflow: 'hidden',
                    height: FONT * 1.35,
                    display: 'flex',
                    alignItems: 'flex-end',
                  }}
                >
                  {blur > 0.3 && (
                    <svg width={0} height={0} style={{ position: 'absolute' }} aria-hidden>
                      <filter id={id} x="-10%" y="-50%" width="120%" height="200%">
                        <feGaussianBlur stdDeviation={`0 ${blur.toFixed(2)}`} />
                      </filter>
                    </svg>
                  )}
                  <span
                    style={{
                      display: 'inline-block',
                      fontFamily: PFONT.sans,
                      fontWeight: 700,
                      fontSize: FONT,
                      lineHeight: LINE_H,
                      color: G.ink1,
                      letterSpacing: '-0.015em',
                      transform: `translateY(${y.toFixed(3)}%)`,
                      filter: blur > 0.3 ? `url(#${id})` : undefined,
                    }}
                  >
                    {c === ' ' ? '\u00a0' : c}
                  </span>
                </div>
              );
            })}
          </div>
          {/* Sottile filetto di linea di base: la larghezza cresce da 0 a tutta la larghezza del testo (colore d'accento, suggerisce la linea di ritaglio) */}
          <div style={{ marginTop: 12, height: 3, display: 'flex' }}>
            <div
              style={{
                height: 3,
                width: `${lineW.toFixed(3)}%`,
                borderRadius: 2,
                background: `linear-gradient(90deg, ${G.accent}, #7c83e6)`,
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
