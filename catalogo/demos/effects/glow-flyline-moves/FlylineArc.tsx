// flyline-arc — collegamento con linea di volo
// Versione su scena scura: FakeDashboard A oscurato come fondo, un arco di bezier dalla card in alto a sinistra a quella in basso a destra «colpisce» (22f, crescita out-cubic),
// la testa luminosa fa da apripista, testa chiara e coda scura che si trascina; nel fotogramma di arrivo il contorno della card bersaglio pulsa e si accende. Poi la seconda linea passa il testimone fino alla card in alto al centro.
// Immobilità finale vera: tutte le animazioni finiscono prima di f86, dopodiché tutti gli elementi si congelano.
//
// Miglioramento della resa: questa scheda è un segmento su scena scura (md «la prima scheda della libreria che vive interamente su scena scura»), l'immagine di base passa alla versione scura di FakeDashboard e
// viene oscurata a 0.65 + vignettatura, la linea di volo diventa il layer in primo piano; il corpo della linea passa da «linea bianca + base grigio scuro» alla versione scena scura «nucleo bianco + due strati di bagliore indaco»,
// i segmenti con terminazione butt eliminano l'effetto collana di perle; la testa luminosa ha un tratto luminoso di coda di cometa e un alone indaco; il punto di partenza accende un'ancora, il punto di arrivo lascia un nodo;
// l'impulso della card sulla scena scura diventa schiarimento (contorno nel colore di accento + bagliore esterno + schiarimento leggerissimo della superficie della card), nello stesso fotogramma dell'arrivo un anello d'urto; grana contro il banding.
import React, { useId } from 'react';
import { useCurrentFrame, interpolate, Easing } from 'os-engine';
import { FakeDashboard } from '../../_fixtures/Fixtures';
import { Grain, Vignette } from '../../_fixtures/Polish';

export const FLYLINE_ARC_DURATION = 140; // ~4.7s: l'animazione finisce prima di f86, gli ultimi 54f di vera immobilità

type Pt = { x: number; y: number };

// Campionamento di un cubic bezier scritto a mano
const bez = (p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): Pt => {
  const u = 1 - t;
  return {
    x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
    y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
  };
};

const N = 100; // Numero di segmenti di campionamento
const GLOW = '128,138,255'; // Colore del bagliore della linea di volo (della stessa famiglia del colore di accento del dashboard su scena scura)

// Geometria delle card (griglia misurata della variante A di FakeDashboard)
const CARD_LT = { x: 256, y: 108, w: 524, h: 454, cx: 518, cy: 335 }; // In alto a sinistra
const CARD_RB = { x: 1360, y: 590, w: 524, h: 454, cx: 1622, cy: 817 }; // In basso a destra
const CARD_TM = { x: 808, y: 108, w: 524, h: 454, cx: 1070, cy: 335 }; // In alto al centro

const clampX = { extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const };

// Una linea di volo: base con bagliore indaco + segmenti con nucleo bianco a testa chiara e coda scura + testa luminosa che fa da apripista (montata in modo condizionale)
const Flyline: React.FC<{
  frame: number;
  start: number; // Fotogramma di inizio della crescita
  haloId: string; // ID del gradiente radiale della testa luminosa (generato per istanza dal componente padre)
  p0: Pt; p1: Pt; p2: Pt; p3: Pt;
}> = ({ frame, start, haloId, p0, p1, p2, p3 }) => {
  const DUR = 22;
  if (frame < start) return null;
  const e = interpolate(frame, [start, start + DUR], [0, 1], { easing: Easing.out(Easing.cubic), ...clampX });
  const growing = frame < start + DUR;
  // Entro 10f dall'arrivo la luminosità della coda si uniforma (ease-out) → poi completamente ferma
  const settle = interpolate(frame, [start + DUR, start + DUR + 10], [0, 1], { easing: Easing.out(Easing.quad), ...clampX });
  // Ancora di partenza: si accende 6f prima della crescita
  const anchor = interpolate(frame, [start, start + 6], [0, 1], { easing: Easing.out(Easing.cubic), ...clampX });

  const pts: Pt[] = [];
  const nDrawn = Math.max(2, Math.ceil(e * N) + 1);
  for (let i = 0; i < nDrawn; i++) {
    const t = Math.min(i / N, e);
    pts.push(bez(p0, p1, p2, p3, t));
  }
  const head = bez(p0, p1, p2, p3, e);
  pts[pts.length - 1] = head;

  const poly = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  // Testa chiara e coda scura: a ogni segmento si dà un'opacity in base alla «distanza dalla testa»; dopo l'arrivo settle uniforma a 1. Terminazione butt, i segmenti adiacenti non si sovrappongono producendo un effetto collana di perle
  const segs = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const tSeg = Math.min(i / N, e) / Math.max(e, 0.001); // 0 coda → 1 testa
    const grad = 0.3 + 0.7 * tSeg * tSeg;
    const op = grad + (1 - grad) * settle;
    segs.push(
      <line
        key={i}
        x1={pts[i].x} y1={pts[i].y} x2={pts[i + 1].x} y2={pts[i + 1].y}
        stroke="#f6f6ff" strokeWidth={3.5} strokeLinecap="butt" strokeOpacity={op}
      />
    );
  }
  const comet = pts.slice(Math.max(0, pts.length - 9)).map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  return (
    <g>
      {/* Ancora di partenza */}
      <circle cx={p0.x} cy={p0.y} r={9 * anchor} fill={`rgba(${GLOW},0.25)`} />
      <circle cx={p0.x} cy={p0.y} r={4.5 * anchor} fill="#ffffff" />
      {/* Base con bagliore: due strati, uno ampio a bassa trasparenza e uno meno ampio a trasparenza media */}
      <polyline points={poly} fill="none" stroke={`rgb(${GLOW})`} strokeWidth={18} strokeLinecap="round" strokeLinejoin="round" strokeOpacity={0.1 + 0.04 * settle} />
      <polyline points={poly} fill="none" stroke="rgb(150,160,255)" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" strokeOpacity={0.24} />
      {segs}
      {/* Testa luminosa + coda di cometa: montate solo durante la crescita, togliere la maschera significa vera immobilità */}
      {growing && (
        <g>
          <polyline points={comet} fill="none" stroke="#ffffff" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" strokeOpacity={0.55} />
          <circle cx={head.x} cy={head.y} r={40} fill={`url(#${haloId})`} />
          <circle cx={head.x} cy={head.y} r={7} fill="#ffffff" />
        </g>
      )}
      {/* Nodo di arrivo: resta fisso dopo l'arrivo */}
      {!growing && (
        <g>
          <circle cx={p3.x} cy={p3.y} r={11} fill={`rgba(${GLOW},0.22)`} />
          <circle cx={p3.x} cy={p3.y} r={5} fill="#ffffff" />
        </g>
      )}
    </g>
  );
};

// Impulso della card bersaglio: sulla scena scura si schiarisce — contorno nel colore di accento + bagliore esterno + schiarimento leggerissimo della superficie della card; nello stesso fotogramma dell'arrivo un anello d'urto — montato in modo condizionale
const CardPulse: React.FC<{
  frame: number;
  at: number; // Fotogramma di innesco
  rect: { x: number; y: number; w: number; h: number; cx: number; cy: number };
}> = ({ frame, at, rect }) => {
  if (frame < at) return null;
  // Diffusione (salita) con out-cubic 6f, dissolvenza 12f fino al residuo 0.25 (la card illuminata mantiene un leggero contorno, a indicare «già collegata»)
  const amp =
    frame <= at + 6
      ? interpolate(frame, [at, at + 6], [0, 1], { easing: Easing.out(Easing.cubic), ...clampX })
      : interpolate(frame, [at + 6, at + 18], [1, 0.25], { easing: Easing.out(Easing.quad), ...clampX });
  const ring = interpolate(frame, [at, at + 14], [0, 1], { easing: Easing.out(Easing.cubic), ...clampX });
  return (
    <g>
      <defs>
        <filter id={`pulse-glow-${at}`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation={10} />
        </filter>
      </defs>
      <rect x={rect.x} y={rect.y} width={rect.w} height={rect.h} rx={14} fill="none" stroke={`rgb(${GLOW})`} strokeWidth={8}
        strokeOpacity={0.5 * amp} filter={`url(#pulse-glow-${at})`} />
      <rect x={rect.x} y={rect.y} width={rect.w} height={rect.h} rx={14} fill={`rgba(200,206,255,${(0.05 * amp).toFixed(3)})`} />
      <rect x={rect.x + 0.75} y={rect.y + 0.75} width={rect.w - 1.5} height={rect.h - 1.5} rx={13.5} fill="none"
        stroke="#c9ceff" strokeWidth={1.5} strokeOpacity={0.9 * amp} />
      {ring < 1 && (
        <circle cx={rect.cx} cy={rect.cy} r={12 + 80 * ring} fill="none" stroke="#c9ceff"
          strokeWidth={2.5 * (1 - ring) + 0.5} strokeOpacity={0.75 * (1 - ring)} />
      )}
    </g>
  );
};

export const FlylineArc: React.FC = () => {
  const frame = useCurrentFrame();
  // L'ID del gradiente è generato per istanza, così più istanze nella stessa scena non si confondono (il «:» di useId non è valido in url(), va ripulito)
  const haloId = `headHalo-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  // Linea temporale: linea 1 crescita 10–32f → impulso della card RB 32–50f; linea 2 crescita 46–68f → impulso della card TM 68–86f
  // Dopo f86 tutto fermo (lunghezza totale 140f → immobilità 54f ≥ 35f)
  const L1 = { p0: { x: CARD_LT.cx, y: CARD_LT.cy }, p1: { x: 818, y: 60 }, p2: { x: 1322, y: 380 }, p3: { x: CARD_RB.cx, y: CARD_RB.cy } };
  const L2 = { p0: { x: CARD_RB.cx, y: CARD_RB.cy }, p1: { x: 1760, y: 560 }, p2: { x: 1360, y: 150 }, p3: { x: CARD_TM.cx, y: CARD_TM.cy } };

  return (
    <div style={{ width: 1920, height: 1080, position: 'relative', background: '#0b0c10', overflow: 'hidden' }}>
      {/* Sfondo: dashboard scuro oscurato a 0.65, costante, non animato — fa della linea di volo il layer in primo piano */}
      <div style={{ filter: 'brightness(0.65) saturate(0.9)' }}>
        <FakeDashboard variant="A" tone="dark" />
      </div>
      <Vignette strength={0.5} inner={0.45} color="#030408" />
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', top: 0, left: 0, pointerEvents: 'none' }}>
        <defs>
          <radialGradient id={haloId}>
            <stop offset="0%" stopColor="rgba(255,255,255,0.6)" />
            <stop offset="30%" stopColor="rgba(170,178,255,0.3)" />
            <stop offset="100%" stopColor="rgba(128,138,255,0)" />
          </radialGradient>
        </defs>
        <CardPulse frame={frame} at={32} rect={CARD_RB} />
        <CardPulse frame={frame} at={68} rect={CARD_TM} />
        <Flyline frame={frame} start={10} haloId={haloId} {...L1} />
        <Flyline frame={frame} start={46} haloId={haloId} {...L2} />
      </svg>
      <Grain opacity={0.07} blend="soft-light" />
    </div>
  );
};
