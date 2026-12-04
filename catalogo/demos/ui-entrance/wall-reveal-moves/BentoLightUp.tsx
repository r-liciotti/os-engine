import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'os-engine';
import { Card } from '../../_fixtures/Fixtures';
import { BRAND, PITCH, ShotcraftMark } from '../../_fixtures/Brand';
import { Backdrop, FONT, Grain } from '../../_fixtures/Polish';

// bento-light-up: nel fondo scuro un muro bento 3×2 oscurato in attesa, che si accende cella per cella a ritmo —
// il contorno con luce scorrevole traccia prima un giro (ambra), poi il contenuto nella cella si illumina, sale e salta fuori; con tutte e sei le celle accese l'insieme si avvicina leggermente e si ferma.
// Ritmo: 0–20 avvio (hold) → ogni cella a intervalli di 12f si attiva a turno (contorno 8f + comparsa del contenuto 8f)
//       → ~96f tutte accese → 96–121 scale 1→1.04 lenta spinta → 121–150 chiusura ferma.
// Rifacimento di matericità:
// - vero bento: due righe con larghezze complementari (600/420/420 ↔ 420/420/600), non più sei celle della stessa dimensione;
// - la faccia delle schede usa Card di qualità editoriale scura (tone=dark), nel tratto di marca su fondo scuro non c'è più «la scheda bianca che abbaglia», l'accensione si legge come messa sotto tensione e non come cambio di colore;
// - la luce scorrevole del contorno diventa una «cometa»: un segmento di contorno con testa luminosa + coda che sfuma corre un giro e poi si riduce a un bordo sottile sempre acceso, il bagliore solo sul contorno (non trabocca in un riquadro);
// - il titolo diventa una scala tipografica soprattitolo + titolo principale; fondo scuro con luce morbida (residuo di luce calda) + vignettatura + grana.
// Marchio: soprattitolo = marchio video-shotcraft + wordmark minuscolo (ambra), titolo principale = slogan PITCH «Every shot, tuned in one place.».
export const BENTO_LIGHT_UP_DURATION = 150;

const AMBER = '#e8b45e';
const FIRST = 20; // Fotogramma di attivazione della prima cella
const GAP = 12; // Ritmo tra le celle
const CELL_H = 330;
const GUT = 44;
const U = 480; // Riferimento delle celle larghe e strette: larga 1.25U=600, stretta 0.875U=420, ogni riga 1440 + 2 canali (per quanto grande sia la differenza tra larga e stretta, la scala tipografica nella scheda sarebbe nettamente diversa)
const ROW_W = U * 3 + GUT * 2;
const LEFT = (1920 - ROW_W) / 2;
const TOP = (1080 - (CELL_H * 2 + GUT)) / 2 + 44;
const WIDTHS = [
  [1.25, 0.875, 0.875],
  [0.875, 0.875, 1.25],
];
const CELLS = WIDTHS.flatMap((row, r) => {
  let x = LEFT;
  return row.map((k) => {
    const w = k * U;
    const c = { x, y: TOP + r * (CELL_H + GUT), w };
    x += w + GUT;
    return c;
  });
});

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

const Cell: React.FC<{ i: number; frame: number }> = ({ i, frame }) => {
  const start = FIRST + i * GAP;
  const { x, y, w } = CELLS[i];

  // ① Luce scorrevole del contorno: un segmento di cometa (lungo il 22% del perimetro) corre un giro lungo pathLength=100, 8f; poi l'intero giro di bordo sottile resta acceso
  const draw = interpolate(frame, [start, start + 8], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  // Dopo il tracciamento la luce scorrevole si smorza: bordo luminoso ambra → attenuato a bordo sottile sempre acceso
  const strokeFade = interpolate(frame, [start + 12, start + 26], [1, 0.4], { ...clamp, easing: Easing.out(Easing.quad) });
  const ring = interpolate(frame, [start + 2, start + 10], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });

  // ② Il contenuto si illumina + salta su salendo: passaggio di testimone dopo che il contorno è oltre metà, comparsa in 8f (back-out con un po' di overshoot)
  const lit = interpolate(frame, [start + 6, start + 14], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const rise = interpolate(frame, [start + 6, start + 14], [0, 1], { ...clamp, easing: Easing.bezier(0.3, 1.4, 0.5, 1) });
  const opacity = 0.18 + 0.82 * lit;
  const ty = 20 * (1 - rise);
  // Il seed con hash sinusoidale dà a ogni cella una piccola differenza (l'intensità del bagliore nell'istante dell'accensione ha un certo senso di casualità)
  const jitter = Math.abs((Math.sin(i * 127.3) * 43758.5453) % 1);
  const pulse = lit * (1 - lit) * 4; // Impulso di bagliore più luminoso a metà accensione
  const head = 100 * draw; // Posizione della testa della cometa (percentuale del perimetro)
  const TAIL = 22;

  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, height: CELL_H }}>
      {/* Scheda nello stato scuro + contenuto dopo l'accensione (la stessa scheda, si illumina ed emerge con opacity/translateY) */}
      <div style={{ opacity, transform: `translateY(${ty.toFixed(2)}px)`, borderRadius: 14 }}>
        <Card w={w} h={CELL_H} seed={i + 1} tone="dark" />
        {/* Nell'istante dell'accensione, uno strato di luce calda dentro la scheda (ritagliato negli angoli arrotondati, dopo l'impulso torna a zero) */}
        <div style={{
          position: 'absolute', inset: 0, borderRadius: 14, pointerEvents: 'none',
          background: `radial-gradient(90% 70% at 50% 0%, rgba(232,180,94,${(0.16 * pulse * (0.8 + jitter * 0.4)).toFixed(3)}), rgba(232,180,94,0) 70%)`,
        }} />
      </div>
      {/* Luce scorrevole del contorno: tratto SVG rect */}
      {draw > 0 && (
        <svg width={w} height={CELL_H} viewBox={`0 0 ${w} ${CELL_H}`} style={{ position: 'absolute', left: 0, top: ty, overflow: 'visible' }}>
          <defs>
            <filter id={`blu-glow-${i}`} x="-10%" y="-10%" width="120%" height="120%">
              <feGaussianBlur stdDeviation={4 + jitter * 2} />
            </filter>
          </defs>
          {/* Bordo sottile sempre acceso: compare tratto per tratto al passaggio della cometa, dopo lo smorzamento resta */}
          <rect
            x={0.75} y={0.75} width={w - 1.5} height={CELL_H - 1.5} rx={14} fill="none"
            stroke={AMBER} strokeWidth={1.5} pathLength={100} strokeDasharray={100} strokeDashoffset={100 * (1 - draw)}
            opacity={ring * strokeFade}
          />
          {/* Cometa: strato di bagliore + strato del nucleo luminoso, dopo aver completato un giro sfuma con lo smorzamento */}
          {[0, 1].map((k) => (
            <rect
              key={k}
              x={1.5} y={1.5} width={w - 3} height={CELL_H - 3} rx={14} fill="none"
              stroke={k ? '#ffe3ae' : AMBER}
              strokeWidth={k ? 2.5 : 6}
              strokeLinecap="round"
              pathLength={100}
              strokeDasharray={`${TAIL} ${100 - TAIL}`}
              strokeDashoffset={TAIL - head}
              opacity={(1 - interpolate(frame, [start + 8, start + 16], [0, 1], clamp)) * (k ? 1 : 0.8)}
              filter={k ? undefined : `url(#blu-glow-${i})`}
            />
          ))}
        </svg>
      )}
    </div>
  );
};

export const BentoLightUp: React.FC = () => {
  const frame = useCurrentFrame();

  // ③ Con tutte e sei le celle accese (~96f) l'insieme avanza lentamente con scale 1→1.04, si ferma in 25f, poi vera immobilità
  const push = interpolate(frame, [96, 121], [1, 1.04], { ...clamp, easing: Easing.bezier(0.33, 0, 0.2, 1) });

  // Il titolo si schiarisce leggermente con l'accensione della prima cella, per presentare la scena
  const titleLit = interpolate(frame, [FIRST, FIRST + 20], [0.25, 1], { ...clamp, easing: Easing.out(Easing.quad) });
  // Dopo che tutto è acceso la luce calda a terra sale un po'
  const allLit = interpolate(frame, [FIRST + 5 * GAP + 6, FIRST + 5 * GAP + 30], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <Backdrop tone="dark" light={{ x: 0.5, y: 0.1 }} accent={AMBER} grain={0} vignette={0.55} />
      <AbsoluteFill style={{
        background: 'radial-gradient(ellipse 50% 40% at 50% 62%, rgba(232,180,94,0.10), rgba(232,180,94,0) 70%)',
        opacity: 0.3 + 0.7 * allLit,
      }} />
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${push.toFixed(5)})`, transformOrigin: '960px 540px' }}>
        <div style={{ position: 'absolute', left: LEFT, top: TOP - 132, fontFamily: FONT.sans, opacity: titleLit }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, height: 18 }}>
            <ShotcraftMark size={24} tone="dark" />
            <span style={{ fontFamily: BRAND.font, fontSize: 17, fontWeight: 700, letterSpacing: '0.03em', color: AMBER, opacity: 0.9, lineHeight: 1 }}>{BRAND.name}</span>
          </div>
          <div style={{ marginTop: 10, fontSize: 56, fontWeight: 700, letterSpacing: '-0.03em', color: '#f1efe9', lineHeight: 1 }}>
            {PITCH.en.taglines[2]}
          </div>
        </div>
        {CELLS.map((_, i) => (
          <Cell key={i} i={i} frame={frame} />
        ))}
      </div>
      <Grain opacity={0.08} blend="soft-light" />
    </AbsoluteFill>
  );
};
