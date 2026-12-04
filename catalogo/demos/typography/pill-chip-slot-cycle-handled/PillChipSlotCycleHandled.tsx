// pill-chip-slot-cycle-handled — Chip Slot Cycle la capsula a rullo spinge via il testo (versione definitiva di motion-lab trasposta in Remotion nativo)
// Frase su fondo bianco "Your [chip] Handled": la parola dentro la capsula scura ruota a rullo in verticale (Shots→Camera→Sound→Renders,
// le quattro cose di cui video-shotcraft si occupa al posto tuo: inquadrature / movimenti di camera / effetti sonori / render),
// sopra e sotto compaiono voci fantasma grigie, la larghezza della capsula cambia in modo fluido con la lunghezza della parola, il testo ai due lati viene spinto via e si richiude naturalmente.
// Coordinate di progetto 480×270 (DesignStage ingrandisce in proporzione), i valori della tabella dei parametri sono tarati su questo sistema di coordinate.
import React, { useLayoutEffect, useRef, useState } from 'react';
import { DesignStage, E, lerp, seg, useT } from '../../_fixtures/Motion';

export const PILL_CHIP_SLOT_CYCLE_HANDLED_DURATION = 150; // 5000ms @30fps

const WORDS = [
  { w: 'Shots', e: '🎬' },
  { w: 'Camera', e: '🎥' },
  { w: 'Sound', e: '🔊' },
  { w: 'Renders', e: '🎞️' },
];
const FONT = '700 22px -apple-system,system-ui,sans-serif';
// Larghezza di ripiego della parola (stima dell'effect.js originale quando non è montato: numero di caratteri×13, più 74 di margine interno della capsula);
// al primo fotogramma useLayoutEffect la sostituisce con la misura reale di offsetWidth, pixel per pixel identica al render originale
const FALLBACK_WIDTHS = WORDS.map((o) => o.w.length * 13 + 74);

// Testo statico ai due lati ("Your" / "Handled")
const SIDE: React.CSSProperties = {
  color: '#15171d',
  fontWeight: 800,
  fontSize: 30,
  letterSpacing: -0.5,
  flex: 'none',
};

export const PillChipSlotCycleHandled: React.FC = () => {
  const t = useT();

  // Misura della larghezza: come nell'effect.js originale, con span nascosti si misura l'offsetWidth di ogni parola (+74 di margine interno della capsula),
  // misurata una sola volta al primo layout; prima della misura si usa la stima di ripiego, per evitare lo sfarfallio del primo fotogramma
  const measRef = useRef<HTMLDivElement>(null);
  const [widths, setWidths] = useState<number[]>(FALLBACK_WIDTHS);
  useLayoutEffect(() => {
    const spans = measRef.current?.children;
    if (!spans) return;
    setWidths(
      WORDS.map((o, i) => ((spans[i] as HTMLElement).offsetWidth || o.w.length * 13) + 74),
    );
  }, []);

  // Tre cambi: 0.25 / 0.47 / 0.69, ogni volta si avanza di una posizione con inOutCubic di 0.12
  let pos = 0;
  for (const s0 of [0.25, 0.47, 0.69]) pos += seg(t, s0, s0 + 0.12, E.inOutCubic);
  const ci = Math.min(WORDS.length - 1, Math.floor(pos));
  const frac = pos - ci;
  // La larghezza della capsula interpola dalla parola corrente alla successiva, spingendo via fluidamente il testo ai due lati
  const chipW = lerp(frac, widths[ci], widths[Math.min(ci + 1, WORDS.length - 1)]);

  // Voci fantasma: i vicini precedente/successivo della parola corrente, si spostano leggermente con lo scorrimento, all'assestamento tornano all'opacità di base
  const near = Math.round(pos);
  const roll = (pos - near) * 48 * 0.5;
  const settle = 1 - Math.min(1, Math.abs(pos - near) * 3);
  const ghost = (top: number): React.CSSProperties => ({
    position: 'absolute',
    left: '50%',
    top,
    font: FONT,
    color: '#15171d',
    whiteSpace: 'nowrap',
    transform: `translateX(-50%) translateY(${-roll}px)`,
    opacity: 0.13 * (0.4 + settle * 0.6),
  });

  return (
    <DesignStage bg="#fbfbfd">
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: '-apple-system,system-ui,sans-serif',
        }}
      >
        {/* Span nascosti per la misura della larghezza (equivalenti a meas del setup originale, non partecipano alla visualizzazione del layout) */}
        <div ref={measRef} style={{ position: 'absolute', visibility: 'hidden' }}>
          {WORDS.map((o) => (
            <span key={o.w} style={{ whiteSpace: 'nowrap', font: FONT }}>
              {o.w}
            </span>
          ))}
        </div>
        <div style={SIDE}>Your</div>
        <div style={{ position: 'relative', flex: 'none' }}>
          {/* Capsula scura: dentro overflow hidden la colonna del rullo con 4 righe di parole */}
          <div
            style={{
              position: 'relative',
              height: 48,
              width: chipW,
              margin: '0 14px',
              flex: 'none',
              borderRadius: 99,
              background: '#1a1c24',
              boxShadow: '0 8px 24px rgba(20,22,40,.22)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: 0,
                transform: `translateY(${-pos * 48}px)`,
              }}
            >
              {WORDS.map(({ w, e }) => (
                <div
                  key={w}
                  style={{
                    height: 48,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 9,
                    paddingLeft: 18,
                    whiteSpace: 'nowrap',
                  }}
                >
                  <span style={{ fontSize: 18 }}>{e}</span>
                  <span style={{ font: FONT, color: '#fff' }}>{w}</span>
                </div>
              ))}
            </div>
          </div>
          {/* Voci fantasma grigie sopra e sotto fuori dalla capsula */}
          <div style={ghost(-38)}>{near > 0 ? WORDS[near - 1].w : ''}</div>
          <div style={ghost(58)}>{near < WORDS.length - 1 ? WORDS[near + 1].w : ''}</div>
        </div>
        <div style={SIDE}>Handled</div>
      </div>
    </DesignStage>
  );
};
