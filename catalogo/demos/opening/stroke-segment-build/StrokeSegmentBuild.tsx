// stroke-segment-build — il titolo spezzato in tratti (stile *Alien*): il titolo è scomposto in una dozzina di tratti scollegati, accesi uno alla volta in ordine sparso,
// per il primo 70% non si legge nulla, e nell'istante in cui gli ultimi «segmenti chiave» vanno al loro posto il significato «scatta» di colpo.
//
// Secondo giro di riprogettazione (notte aurora · insegna al neon):
// - look = aurora. «SHIP» è ridisegnato come lettere geometriche a linea singola alte 400px (la S con due archi inversi, la P con occhiello ad arco), scomposte in 16
//   tubi al neon scollegati (tra i tubi resta una fessura per gli elettrodi), appesi a una parete viola scuro. Ogni tubo che «si accende» è un'accensione neon:
//   sfarfallio di 7f acceso—spento—acceso—mezzo acceso—acceso, poi si stabilizza a luminosità 0.58; prima della rivelazione l'intera insegna è in stato di «frammenti a mezza luce».
// - Ritmo «rado → fitto → trattenere il fiato → uno, due, tre → boom»: i punti di partenza dei primi 13 segmenti sono distribuiti con ease-out (intervallo da 9f sempre più fitto fino a 3f),
//   poi 14f di fiato trattenuto (solo un debole ronzio di corrente nei tubi), infine i 3 segmenti chiave (dorso della S, barra della H, fondo dell'occhiello della P) cadono con un ritmo di 7f/6f,
//   sul fotogramma di assestamento dell'ultimo segmento la corrente dell'intera insegna sale: tutti i tubi 0.58→1, salgono fino a 1.25 e ricadono, il bagliore ampio dell'insegna stessa sale una volta, la parete e il pavimento vengono illuminati.
// - Spazio: la luce ambientale della parete = numero di tubi accesi (fisica: più luci, parete più luminosa); sotto c'è un pavimento luminoso che riflette la metà inferiore dell'insegna
//   (blur + sfumatura) + una fascia di luce sul pavimento; l'intera inquadratura si avvicina lentissimamente 1→1.035.
// - Il sottotitolo emerge solo dopo la rivelazione (non si anticipa il finale): wordmark di video-shotcraft (tutto minuscolo) ● ONE PROMPT, ONE FILM.
//
// Tabella dei tempi (30fps, in tutto 165f):
//   0–12    parete scura + luce di parete leggerissima (l'apertura non è nero morto)
//   12–72   i primi 13 segmenti si accendono in ordine sparso, intervallo 9f → 3f (sempre più veloce)
//   72–86   fiato trattenuto 14f: non si aggiunge nulla, solo il ronzio dei tubi
//   86/93/99 tre segmenti chiave: dorso della S → barra della H → fondo dell'occhiello della P
//   105     l'ultimo segmento ha finito di accendersi = rivelazione: salita di corrente + bagliore + parete/pavimento si illuminano
//   113–129 il sottotitolo sale
//   129–165 hold: l'insegna brilla stabile, la camera si avvicina lentissimamente
import React from 'react';
import { AbsoluteFill, useCurrentFrame, interpolate } from 'os-engine';
import { EASE, FONT, ramp } from '../../_fixtures/Polish';
import { LOOKS, Stage, alpha, stagger } from '../../_fixtures/Look';
import { BRAND } from '../../_fixtures/Brand';

export const STROKE_SEGMENT_BUILD_DURATION = 165;

const L = LOOKS.aurora;
const TUBE = '#ff5cab'; // Colore proprio dei tubi (rosa neon)
const GLOW = L.accent2; // Bagliore
const CORE = '#fff2f8'; // Nucleo incandescente

// — Glifi: 260×400 per lettera, spaziatura tra le lettere 70; lettere geometriche a linea singola, spessore del tratto 30 —
const LW = 260;
const LH = 400;
const ADV = LW + 70;
const WORD_W = ADV * 3 + LW; // 1250
const OX = (1920 - WORD_W) / 2;
const OY = 190;
const SW = 30;

type Seg = { d: string; key?: boolean };
const at = (k: number) => (x: number) => x + ADV * k;
const S = at(0);
const H = at(1);
const I = at(2);
const P = at(3);
const SEGS: Seg[] = [
  // S — 6 segmenti (due archi inversi scomposti)
  { d: `M ${S(228)} 92 C ${S(214)} 44 ${S(176)} 20 ${S(130)} 20` }, // 0 gancio superiore
  { d: `M ${S(130)} 20 C ${S(72)} 20 ${S(34)} 54 ${S(34)} 104` }, // 1 arco in alto a sinistra
  { d: `M ${S(34)} 104 C ${S(34)} 156 ${S(78)} 178 ${S(130)} 196` }, // 2 dorso superiore
  { d: `M ${S(130)} 196 C ${S(186)} 214 ${S(228)} 240 ${S(228)} 296`, key: true }, // 3 dorso inferiore (chiave)
  { d: `M ${S(228)} 296 C ${S(228)} 348 ${S(186)} 380 ${S(130)} 380` }, // 4 arco in basso a destra
  { d: `M ${S(130)} 380 C ${S(80)} 380 ${S(42)} 356 ${S(30)} 306` }, // 5 gancio di coda
  // H — 4 segmenti
  { d: `M ${H(34)} 20 L ${H(34)} 196` }, // 6 asta sinistra superiore
  { d: `M ${H(34)} 204 L ${H(34)} 380` }, // 7 asta sinistra inferiore
  { d: `M ${H(226)} 20 L ${H(226)} 380` }, // 8 asta destra
  { d: `M ${H(58)} 200 L ${H(202)} 200`, key: true }, // 9 barra centrale (chiave)
  // I — 2 segmenti
  { d: `M ${I(130)} 20 L ${I(130)} 196` }, // 10 superiore
  { d: `M ${I(130)} 204 L ${I(130)} 380` }, // 11 inferiore
  // P — 4 segmenti
  { d: `M ${P(34)} 20 L ${P(34)} 196` }, // 12 asta superiore
  { d: `M ${P(34)} 204 L ${P(34)} 380` }, // 13 asta inferiore
  { d: `M ${P(58)} 20 L ${P(140)} 20 C ${P(196)} 20 ${P(228)} 56 ${P(228)} 108` }, // 14 cima dell'occhiello
  { d: `M ${P(228)} 108 C ${P(228)} 160 ${P(196)} 196 ${P(140)} 196 L ${P(58)} 196`, key: true }, // 15 fondo dell'occhiello (chiave)
];

// Tabella dell'ordine sparso: i primi 13 segmenti saltano da una lettera all'altra (illeggibili), i segmenti chiave (dorso inferiore della S / barra centrale della H / fondo dell'occhiello della P) vengono messi in fondo
const ORDER = [14, 5, 8, 10, 0, 13, 6, 1, 11, 4, 12, 7, 2, 3, 9, 15];
const FIRST = 12;
const SPAN = 60; // I punti di partenza dei primi 13 segmenti sono distribuiti in 12–72
const KEY_AT = [86, 93, 99]; // I tre beat dopo i 14f di fiato trattenuto
const STRIKE = 7; // Durata dell'accensione di un singolo tubo
const REVEAL = KEY_AT[2] + 6; // 105
const startOf = (rank: number) => (rank < 13 ? FIRST + stagger(rank, 13, SPAN, EASE.out) : KEY_AT[rank - 13]);

// Accensione neon: acceso—spento—acceso—mezzo acceso—acceso → si stabilizza a 0.58 (dopo la rivelazione sale a 1)
const strike = (f: number, s: number) =>
  interpolate(f, [s, s + 1, s + 2, s + 3, s + 4, s + 5, s + STRIKE], [0, 1, 0.12, 0.95, 0.4, 1, 0.58], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

// «Ronzio di corrente» deterministico: piccolissime oscillazioni di luminosità (con fase diversa per ogni tubo)
const hum = (f: number, i: number) => 1 + 0.035 * Math.sin(f * 0.9 + i * 2.3) * Math.sin(f * 0.37 + i);

// Il «bagliore una volta» della rivelazione non disegna una macchia di luce a parte, ma fa salire una volta il bagliore ampio dell'insegna stessa con la corrente (la forma è quella della parola, Q4 solo per il protagonista)
const Sign: React.FC<{ frame: number; surge: number; reveal: number; idPrefix: string }> = ({ frame, surge, reveal, idPrefix }) => {
  const lit = SEGS.map((seg, i) => {
    const s = startOf(ORDER.indexOf(i));
    if (frame < s) return null; // I segmenti non accesi non vengono renderizzati (vera quiete / non si svela il finale)
    const b = strike(frame, s);
    const settled = frame >= s + STRIKE;
    const level = settled ? 0.58 + 0.42 * reveal : b;
    return { i, d: seg.d, b: level * (settled ? hum(frame, i) : 1) * (1 + 0.25 * surge) };
  }).filter((x): x is NonNullable<typeof x> => x !== null);
  // Fessura degli elettrodi: a ciascun capo di ogni tubo il 4% non viene disegnato
  const dash = { pathLength: 1, strokeDasharray: '0.92 1', strokeDashoffset: -0.04 } as const;
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
      <defs>
        <filter id={`${idPrefix}w`} x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="22" /></filter>
        <filter id={`${idPrefix}n`} x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="6" /></filter>
      </defs>
      <g transform={`translate(${OX} ${OY})`} fill="none" strokeLinecap="round" strokeLinejoin="round">
        {/* Ampio bagliore (alone sulla parete) */}
        <g filter={`url(#${idPrefix}w)`}>
          {lit.map((g) => <path key={g.i} d={g.d} stroke={GLOW} strokeWidth={SW + 46} opacity={Math.min(1, 0.4 * g.b + 0.4 * surge)} {...dash} />)}
        </g>
        {/* Bagliore vicino (l'alone intorno ai tubi) */}
        <g filter={`url(#${idPrefix}n)`}>
          {lit.map((g) => <path key={g.i} d={g.d} stroke={TUBE} strokeWidth={SW + 12} opacity={Math.min(1, 0.75 * g.b)} {...dash} />)}
        </g>
        {/* Corpo del tubo + nucleo incandescente */}
        {lit.map((g) => <path key={g.i} d={g.d} stroke={TUBE} strokeWidth={SW} opacity={Math.min(1, 0.35 + 0.65 * g.b)} {...dash} />)}
        {lit.map((g) => <path key={g.i} d={g.d} stroke={CORE} strokeWidth={SW * 0.32} opacity={Math.min(1, g.b)} {...dash} />)}
      </g>
    </svg>
  );
};

export const StrokeSegmentBuild: React.FC = () => {
  const frame = useCurrentFrame();
  const litCount = ORDER.reduce((n, _, rank) => n + (frame >= startOf(rank) + 1 ? 1 : 0), 0);
  // Rivelazione: tubi 0.72 → 1; salita di corrente (sale fino a 1.25 e ricade)
  const reveal = ramp(frame, REVEAL, 8, EASE.snappy);
  const surge = interpolate(frame, [REVEAL, REVEAL + 3, REVEAL + 22], [0, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE.out });
  const pulse = 1 + 0.02 * surge;
  const ambient = 0.12 + 0.5 * (litCount / SEGS.length) + 0.35 * reveal + 0.3 * surge; // Luce sulla parete
  const push = 1 + 0.035 * ramp(frame, 0, STROKE_SEGMENT_BUILD_DURATION, EASE.smooth);
  const kicker = ramp(frame, REVEAL + 8, 16, EASE.out);

  const FLOOR = 780; // Linea di intersezione tra parete e pavimento
  return (
    <AbsoluteFill style={{ background: L.bg[2] }}>
      <AbsoluteFill style={{ transform: `scale(${push})`, transformOrigin: '50% 45%' }}>
        <Stage look={L} keyLight={{ x: 0.5, y: 0.0 }} fill={null} intensity={0.35} vignette={0.7}>
          {/* Parete: una massa di luce rosa-viola illuminata dall'insegna (cresce con il numero di segmenti accesi) */}
          <div style={{
            position: 'absolute', left: 160, top: -40, width: 1600, height: 960, opacity: Math.min(1, ambient),
            background: `radial-gradient(ellipse 50% 46% at 50% 46%, ${alpha(GLOW, 0.28)} 0%, ${alpha(L.light, 0.12)} 45%, ${alpha(L.light, 0)} 72%)`,
          }} />
          {/* Pavimento: un livello più scuro + una fascia illuminata sulla linea di intersezione */}
          <div style={{ position: 'absolute', left: 0, right: 0, top: FLOOR, bottom: 0, background: `linear-gradient(180deg, ${alpha('#05030a', 0.55)} 0%, ${alpha('#05030a', 0.85)} 100%)` }} />
          <div style={{
            position: 'absolute', left: 260, width: 1400, top: FLOOR - 40, height: 120, opacity: Math.min(1, ambient * 0.9),
            background: `radial-gradient(ellipse 50% 50% at 50% 50%, ${alpha(GLOW, 0.3)} 0%, ${alpha(GLOW, 0)} 70%)`,
          }} />
        </Stage>

        {/* Riflesso sul pavimento: l'insegna specchiata lungo la linea di intersezione col pavimento, sfocata, che sfuma */}
        <div style={{
          position: 'absolute', inset: 0, transform: `translateY(${2 * FLOOR}px) scaleY(-1)`, transformOrigin: '0 0', opacity: 0.42,
          filter: 'blur(5px)', // La maschera sta nelle coordinate locali prima dello specchio: y locale ≥FLOOR si rovescerebbe sulla parete, deve essere del tutto trasparente; più in alto (più lontano dal suolo) più sbiadito
          WebkitMaskImage: `linear-gradient(180deg, transparent ${FLOOR - 340}px, rgba(0,0,0,0.9) ${FLOOR - 40}px, #000 ${FLOOR - 1}px, transparent ${FLOOR}px)`,
        }}>
          <div style={{ position: 'absolute', inset: 0, transform: `scale(${pulse})`, transformOrigin: `960px ${OY + LH / 2}px` }}>
            <Sign frame={frame} surge={surge} reveal={reveal} idPrefix="ssbr" />
          </div>
        </div>

        {/* Insegna */}
        <div style={{ position: 'absolute', inset: 0, transform: `scale(${pulse})`, transformOrigin: `960px ${OY + LH / 2}px` }}>
          <Sign frame={frame} surge={surge} reveal={reveal} idPrefix="ssb" />
        </div>

        {/* Sottotitolo dopo la rivelazione: compare solo dopo l'assestamento */}
        <div style={{
          position: 'absolute', left: 0, right: 0, top: OY + LH + 62, textAlign: 'center', fontFamily: FONT.sans,
          fontSize: 32, fontWeight: 600, letterSpacing: '0.34em', color: L.ink2, opacity: kicker,
          transform: `translateY(${((1 - kicker) * 14).toFixed(2)}px)`,
        }}>
          {/* Il wordmark è tutto minuscolo secondo le norme del brand, con spaziatura ristretta; la seconda metà della frase mantiene le maiuscole a spaziatura larga del vecchio sottotitolo */}
          <span style={{ fontFamily: BRAND.font, fontWeight: 700, letterSpacing: '0.06em', color: L.ink }}>{BRAND.name}</span>
          <span style={{ color: TUBE, margin: '0 0.5em 0 0.8em' }}>●</span> ONE PROMPT, ONE FILM
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
