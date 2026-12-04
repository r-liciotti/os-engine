// marker-underline-title — dopo che il grande titolo su fondo bianco si è assestato, sotto il corsivo "new" un tratto
// di sottolineatura a pennarello viene tracciato da sinistra a destra (spessore variabile/estremità morbide/leggermente storta/bordi ruvidi).
// Riferimento: notion-ai.mp4 2.3–3.6s. Si sovrappone a draw-svg-trace della libreria, questa versione fa la resa a pennarello.
// Livello di resa (revisione): aggiunta la durata esportata di 75f (dopo il tracciamento che finisce a f42, fermo 33f ≥1s); le due righe del titolo in blur-slide sfalsato
// (snappy, la seconda riga 4f dopo); al tratto si aggiunge una texture deterministica a pennello asciutto — spostamento feTurbulence per i bordi ruvidi + sottili zone scoperte scavate,
// l'inchiostro diventa un quasi nero di tono caldo in multiply sulla superficie della carta; superficie della carta = fondo bianco caldo a basso contrasto + luce principale + grana;
// la seconda riga = riga del marchio video-shotcraft (marchio Jingke + nome del marchio in minuscolo); zoom-in lentissimo dell'intero tratto 1→1.015.
import React, { useId } from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'os-engine';
import { Backdrop, EASE, FONT, ramp } from '../../_fixtures/Polish';
import { BRAND, ShotcraftMark } from '../../_fixtures/Brand';

export const MARKER_UNDERLINE_TITLE_DURATION = 75; // Titolo assestato in 22f → f32–42 sottolineatura → fermo 33f

const mulberry32 = (a: number) => () => {
  let t = (a += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// Tratto di pennarello: path con asse centrale leggermente storto + contorno a larghezza variabile, un poligono generato in una volta
const buildStroke = (len: number, seed: number) => {
  const rand = mulberry32(seed);
  const N = 40;
  const top: string[] = [];
  const bot: string[] = [];
  // Scostamenti leggermente storti (bassa frequenza) e ruvidità (alta frequenza) pregenerati
  const wob = Array.from({ length: N + 1 }, () => rand() - 0.5);
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const x = t * len;
    // Asse centrale: segue l'andamento del corsivo con una leggera inclinazione verso l'alto (bassa a sinistra, alta a destra, secondo lo screenshot) + onda lenta
    const mid = 19 - t * 9 + Math.sin(t * Math.PI * 1.6 + 0.4) * 2.6 + wob[i] * 1.6;
    // Larghezza: inizio un po' sottile → centro pieno → chiusura che si assottiglia a punta, con in più ruvidità ad alta frequenza
    const wBase = 14 + Math.sin(t * Math.PI) * 6 - Math.max(0, t - 0.86) * 46 - Math.max(0, 0.06 - t) * 70; // L'inizio del tratto un po' più sottile ancora, non più a testa piatta
    const w = Math.max(2.2, wBase + wob[i] * 3);
    top.push(`${x.toFixed(1)},${(mid - w / 2).toFixed(1)}`);
    bot.push(`${x.toFixed(1)},${(mid + w / 2).toFixed(1)}`);
  }
  return `M${top.join('L')}L${bot.reverse().join('L')}Z`;
};

const LEN = 252;
const PATH = buildStroke(LEN, 77);
const MARKER_INK = '#1b1916'; // Quasi nero di tono caldo (inchiostro da pennarello, non nero puro)

export const MarkerUnderlineTitle: React.FC = () => {
  const frame = useCurrentFrame();
  // Gli id SVG sono generati per istanza, così più istanze nella stessa scena non si confondono (i «:» di useId non sono ammessi in url(), vanno ripuliti)
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const revealId = `reveal-${uid}`;
  const dryId = `dry-${uid}`;

  // Le due righe del titolo si assestano sfalsate: la stessa progressione snappy guida y / blur / opacity
  const line = (delay: number): React.CSSProperties => {
    const e = ramp(frame, delay, 22, EASE.snappy);
    return {
      opacity: Math.min(1, e * 1.4),
      transform: `translateY(${(1 - e) * 36}px)`,
      filter: e < 0.999 ? `blur(${((1 - e) * 8).toFixed(2)}px)` : undefined,
    };
  };

  // Sottolineatura: tracciata dopo che il titolo si è assestato con una pausa di un battito, 10 fotogrammi da sinistra a destra (un gradino più veloce), ease-out
  const draw = interpolate(frame, [32, 42], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });
  const drawE = 1 - Math.pow(1 - draw, 2.2);
  // Zoom-in lentissimo dell'intero tratto (smooth, velocità zero a inizio e fine)
  const push = 1 + 0.015 * ramp(frame, 0, 74, EASE.smooth);

  return (
    <AbsoluteFill>
      <Backdrop tone="light" light={{ x: 0.42, y: 0.3 }} vignette={0.12} grain={0.05} />
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', transform: `scale(${push})` }}>
        <div style={{
          fontFamily: FONT.sans,
          fontWeight: 700, fontSize: 118, color: '#17181c',
          textAlign: 'center', lineHeight: 1.12, letterSpacing: '-0.028em',
        }}>
          <div style={line(0)}>
            Meet the{' '}
            <span style={{ fontStyle: 'italic', position: 'relative', display: 'inline-block' }}>
              new
              {/* Sottolineatura a pennarello: la clip svela da sinistra a destra, conservando la variazione di spessore propria della forma del pennino */}
              <svg
                width={LEN} height={44} viewBox={`0 0 ${LEN} 44`}
                style={{ position: 'absolute', left: -12, bottom: -20, overflow: 'visible', mixBlendMode: 'multiply' }}
              >
                <defs>
                  <clipPath id={revealId}>
                    <rect x={0} y={-20} width={drawE * (LEN + 6)} height={60} />
                  </clipPath>
                  {/* Texture a pennello asciutto: spostamento a bassa frequenza → bordi ruvidi; soglia di rumore ad alta frequenza → sottili zone scoperte (seed fisso, deterministico) */}
                  <filter id={dryId} x="-5%" y="-40%" width="110%" height="180%" colorInterpolationFilters="sRGB">
                    <feTurbulence type="fractalNoise" baseFrequency="0.09 0.5" numOctaves={2} seed={7} result="warp" />
                    <feDisplacementMap in="SourceGraphic" in2="warp" scale={1.8} xChannelSelector="R" yChannelSelector="G" result="rough" />
                    <feTurbulence type="fractalNoise" baseFrequency="0.035 0.9" numOctaves={2} seed={19} result="grain" />
                    <feColorMatrix in="grain" type="matrix"
                      values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -16 11.4" result="holes" />
                    <feComposite in="rough" in2="holes" operator="in" />
                  </filter>
                </defs>
                {draw > 0 && (
                  <g clipPath={`url(#${revealId})`}>
                    <path d={PATH} fill={MARKER_INK} fillOpacity={0.94} filter={`url(#${dryId})`} />
                  </g>
                )}
              </svg>
            </span>
          </div>
          <div style={{ ...line(4), display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 18 }}>
            <ShotcraftMark size={112} tone="light" />
            <span>{BRAND.name}</span>
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
