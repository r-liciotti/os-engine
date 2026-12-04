// comic-panel-split｜vignette da fumetto affiancate — lo stesso soggetto, tre punti di ripresa, tre vignette in fermo immagine a colpi secchi, il bordo obliquo dell'ultima vignetta invade lo schermo.
//
// Seconda rimessa a punto (nero inchiostro · rosso cinabro · lancio notturno di un obiettivo a vignette da fumetto):
// - look = custom «inchiostro da fumetto»: fondo nero inchiostro con una tinta rossa (non nero puro) + cuciture color carta crema + un solo accento rosso cinabro (l'anello rosso dell'obiettivo / l'indicatore di messa a fuoco /
//   una parola del titolo). Il linguaggio delle vignette si regge su tre cose: la fenditura obliqua a 12° (anima di carta crema + bordo d'inchiostro), le didascalie da fumetto negli angoli delle vignette,
//   e un giro di linee di velocità quando l'ultima vignetta rimbalza dentro.
// - Soggetto = obiettivo a focale fissa di video-shotcraft «35mm f/1.2» (sull'anello del nome è inciso video-shotcraft + la frase breve del marchio), disegnato interamente in vettoriale SVG (canna in alluminio, anello di messa a fuoco in gomma, scala delle distanze, anello rosso,
//   testo ad anello del nome, riflessi dei trattamenti, 11 lamelle del diaframma), perciò i punti di ripresa 0.68x / 2.3x / 2.2x delle tre vignette sono tutti ridisegnati in vettoriale e i bordi del testo restano nitidi.
//   Tre vignette = tre punti di ripresa dello stesso obiettivo: ① figura intera di 3/4 laterale (si vede il volume della canna) ② primo piano dell'anello di messa a fuoco (i numeri girano — messa a fuoco manuale)
//   ③ macro della lente (le lamelle del diaframma si chiudono — f/1.2 → f/2). A tenere viva la scena non è una lenta spinta ma «l'obiettivo stesso che lavora».
// - Le tre didascalie sono numerate «Shot 01 / 02 / 03» (tre vignette = tre inquadrature), la prima riporta la prima metà della frase breve del marchio «Frame motion.».
// - Dopo l'invasione dello schermo, l'ultima vignetta diventa il poster finale: la macro della lente occupa la metà destra, a sinistra il wordmark di video-shotcraft + il grande titolo «Craft / the shot.» sale riga per riga.
//
// Tabella dei tempi (30fps, in tutto 156f):
//   0–20    ripresa laterale a 3/4 a tutto schermo (lenta spinta 1→1.04), l'obiettivo è già nell'immagine, non si parte dal vuoto
//   20/24/28 tre fenditure oblique cadono una dopo l'altra (ogni taglio disegnato dall'alto in basso in 3f), nello stesso fotogramma la vignetta corrispondente rimbalza dentro con taglio netto (5f scale 1.07→1 + flash bianco)
//            — un battito ogni 4f, "clic, clic, clic", si legge più chiaramente dei 2f della versione originale
//   27/31/35 le tre didascalie vengono timbrate una per una (overshoot, storte di −2°)
//   35–64   fermo immagine 29f: ① spinta lentissima ② l'anello di messa a fuoco ruota di 26° (i numeri della distanza scorrono davanti all'indicatore rosso) ③ le lamelle del diaframma si chiudono
//   64–80   il bordo obliquo dell'ultima vignetta invade lo schermo: 2f di ritorno inverso (anticip), poi 14f di sweep su tutto lo schermo, il punto di ripresa della lente scivola in sincrono sulla composizione del poster; le cuciture hanno una scia orizzontale in base alla velocità
//   82–106  le due righe del titolo salgono con rise, il sottotitolo entra con blur
//   106–156 hold: il diaframma si riapre lentissimo + spinta dell'1.5%, alla fine si assesta in modo pulito
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'os-engine';
import { EASE, FONT, Grain, SpeedBlur, Vignette, mix, ramp, velocity } from '../../_fixtures/Polish';
import { TextReveal, alpha, type } from '../../_fixtures/Look';
import { BRAND, ShotcraftWordmark } from '../../_fixtures/Brand';

export const COMIC_PANEL_SPLIT_DURATION = 156;

// ───────────── colori (custom inchiostro da fumetto) ─────────────
const C = {
  ink: '#0b0607', // inchiostro (bordo delle cuciture, contorno delle didascalie)
  bg0: '#1c0c0f', bg1: '#0f0708', bg2: '#070304', // palco nero inchiostro con tinta rossa
  cream: '#f3eadb', // anima di carta / incisioni / titolo
  cream2: '#b9ab9a', cream3: '#6e625a',
  red: '#ff3346', // rosso cinabro: anello rosso, indicatore di messa a fuoco, una parola del titolo
  metal0: '#09090b', metal1: '#1b1b1f', metal2: '#34333a', // alluminio nero anodizzato
};

// ───────────── tempo ─────────────
const SPLIT = 20; // primo taglio
const BEAT = 4; // intervallo tra vignette
const POP = 5;
const CAP = 7; // la didascalia arriva 7f dopo la vignetta
const HOLD0 = SPLIT + 2 * BEAT + POP + 2; // 35: le tre vignette sono tutte assestate
const EXP0 = 64; // inizio dell'invasione dello schermo
const EXP_DUR = 16; // include 2f di preparazione
const EXP1 = EXP0 + EXP_DUR; // 80
const TITLE = 82;

// ───────────── geometria della fenditura obliqua (12°: tan12°×1080 ≈ 230) ─────────────
const SLANT = 230;
const B1 = 750; // x della sommità della fenditura 1
const B2 = 1405; // x della sommità della fenditura 2
const HALF = 9; // semilarghezza della fenditura (anima di carta + bordo d'inchiostro)

// ───────────── punti di ripresa: schermo = c + s·(p − f), l'origine del sistema di coordinate del mondo = asse ottico dell'obiettivo ─────────────
type Cam = { fx: number; fy: number; cx: number; cy: number; s: number };
const CAM_OPEN: Cam = { fx: -90, fy: 0, cx: 1040, cy: 560, s: 1.12 }; // apertura: ripresa laterale a 3/4 a tutto schermo
const CAM1: Cam = { fx: -90, fy: 0, cx: 360, cy: 590, s: 0.68 }; // ① figura intera
const CAM2: Cam = { fx: 0, fy: -240, cx: 1010, cy: 300, s: 2.3 }; // ② parte alta dell'anello di messa a fuoco
const CAM3: Cam = { fx: 0, fy: 0, cx: 1640, cy: 540, s: 2.2 }; // ③ lente
const CAM_END: Cam = { fx: 0, fy: 0, cx: 1360, cy: 540, s: 2.45 }; // poster: la lente occupa la metà destra
const camT = (c: Cam) => `translate(${(c.cx - c.s * c.fx).toFixed(2)} ${(c.cy - c.s * c.fy).toFixed(2)}) scale(${c.s.toFixed(4)})`;

// progresso dell'invasione dello schermo: 2f di ritorno inverso + 14f di sweep (snappy, partenza violenta, arrivo stabile)
const expandAt = (f: number) => {
  if (f < EXP0) return 0;
  const pre = ramp(f, EXP0, 2, EASE.out);
  const go = ramp(f, EXP0 + 2, EXP_DUR - 2, EASE.snappy);
  return -0.03 * pre * (1 - go) + go;
};
const edgeAt = (f: number) => mix(B2 + 5, -SLANT - 40, expandAt(f)); // x della sommità del bordo obliquo sinistro della terza vignetta
const cam3At = (f: number): Cam => {
  const e = Math.max(0, expandAt(f));
  const hold = ramp(f, HOLD0, EXP0 - HOLD0, EASE.smooth);
  return {
    fx: 0, fy: 0, cy: 540,
    cx: mix(CAM3.cx, CAM_END.cx, e),
    s: mix(CAM3.s + hold * 0.06, CAM_END.s, e) * (1 + 0.015 * ramp(f, EXP1, 76, EASE.smooth)),
  };
};
const cam3X = (f: number) => { const c = cam3At(f); return c.cx; };

// diaframma: 0 = tutto aperto f/1.2, 1 = chiuso a f/2; si chiude durante il fermo immagine, nell'hold del poster si riapre a metà
const apertureAt = (f: number) =>
  ramp(f, HOLD0 - 2, 30, EASE.swift) * (1 - 0.55 * ramp(f, 100, 50, EASE.smooth));
// rotazione dell'anello di messa a fuoco (gradi): durante il fermo immagine ruota di un tratto = messa a fuoco manuale
const focusAt = (f: number) => -18 + 26 * ramp(f, HOLD0 - 4, 30, EASE.swift);

// ───────────── obiettivo (vettoriale SVG, coordinate del mondo) ─────────────
const R = 300; // raggio della canna esterna
const DIST = ['0.3', '0.5', '0.7', '1', '2', '5', '∞'];

const Lens: React.FC<{ id: string; tilt?: number; focus: number; aperture: number }> = ({ id, tilt = 0, focus, aperture }) => {
  const th = (tilt * Math.PI) / 180;
  const cs = Math.cos(th);
  const len = 400 * Math.sin(th); // lunghezza dell'ombra proiettata dalla canna (verso sinistra)
  const g = (n: string) => `${n}${id}`;
  // apertura del diaframma: endecagono, raggio 128 (tutto aperto) → 74 (f/2)
  const open = mix(128, 74, aperture);
  const blades = 11;
  const rot = aperture * 18; // quando il diaframma si chiude le lamelle ruotano tutte insieme
  const poly = Array.from({ length: blades }, (_, i) => {
    const a = ((i / blades) * 360 + rot) * (Math.PI / 180);
    return [open * Math.cos(a), open * Math.sin(a)];
  });
  const holePath = poly.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('') + 'Z';
  const ridges: React.ReactNode[] = [];
  if (tilt > 0) {
    for (let k = -84; k <= 84; k += 5) {
      const ph = (k * Math.PI) / 180;
      const y = R * Math.sin(ph);
      const xo = -R * cs * Math.cos(ph);
      ridges.push(
        <line key={k} x1={xo - len * 0.32} y1={y} x2={xo - len * 0.7} y2={y}
          stroke={k % 10 === 0 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.55)'} strokeWidth={2.2} />,
      );
    }
  }
  const arc = (x: number) => `M${x},${-R} A${R * cs},${R} 0 0 0 ${x},${R}`;
  return (
    <g>
      <defs>
        <linearGradient id={g('side')} x1="0" y1={-R} x2="0" y2={R} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={C.metal0} />
          <stop offset="0.16" stopColor="#4a464e" />
          <stop offset="0.3" stopColor={C.metal1} />
          <stop offset="0.72" stopColor={C.metal0} />
          <stop offset="0.9" stopColor="#3a1a1e" />
          <stop offset="1" stopColor={C.metal0} />
        </linearGradient>
        <radialGradient id={g('lip')} cx="-0.25" cy="-0.35" r="1.2">
          <stop offset="0" stopColor="#4b4950" />
          <stop offset="0.5" stopColor={C.metal1} />
          <stop offset="1" stopColor={C.metal0} />
        </radialGradient>
        <radialGradient id={g('glass')} cx="0.42" cy="0.4" r="0.7">
          <stop offset="0" stopColor="#1a1430" />
          <stop offset="0.55" stopColor="#0a0a18" />
          <stop offset="1" stopColor="#020206" />
        </radialGradient>
        <radialGradient id={g('deep')} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#2a0c1c" />
          <stop offset="0.6" stopColor="#0c0612" />
          <stop offset="1" stopColor="#040306" />
        </radialGradient>
        <filter id={g('soft')} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5" /></filter>
        <filter id={g('soft2')} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="12" /></filter>
        <clipPath id={g('iris')}><circle r={152} /></clipPath>
        <path id={g('name')} d="M -186,0 A 186,186 0 1 1 186,0 A 186,186 0 1 1 -186,0" />
      </defs>
      {tilt > 0 && (
        <g>
          {/* canna: ellisse posteriore + fascia laterale (una linea di luce di contorno in alto, una sfumatura di riflesso ambientale rosso in basso) */}
          <ellipse cx={-len} cy={0} rx={R * cs} ry={R} fill={`url(#${g('side')})`} />
          <rect x={-len} y={-R} width={len} height={2 * R} fill={`url(#${g('side')})`} />
          <ellipse cx={-len} cy={0} rx={R * cs * 0.9} ry={R * 0.9} fill="none" stroke="rgba(0,0,0,0.6)" strokeWidth={6} />
          {ridges}
          {[0.3, 0.72, 0.84].map((t) => (
            <path key={t} d={arc(-len * t)} fill="none" stroke="rgba(0,0,0,0.7)" strokeWidth={4} transform={`translate(${-R * cs * 0} 0)`} />
          ))}
          <path d={arc(-len * 0.88)} fill="none" stroke={C.red} strokeWidth={5} />
        </g>
      )}
      <g transform={`scale(${cs.toFixed(4)} 1)`}>
        {/* bordo della canna esterna */}
        <circle r={R} fill={`url(#${g('lip')})`} />
        <circle r={R - 1} fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth={2} />
        {/* anello di messa a fuoco: zigrinatura in gomma + fascia della scala delle distanze (ruota con focus) */}
        <g transform={`rotate(${focus.toFixed(2)})`}>
          <circle r={275} fill="none" stroke="#141417" strokeWidth={28} />
          {Array.from({ length: 120 }, (_, i) => (
            <line key={i} x1={0} y1={-288} x2={0} y2={-263} stroke={i % 2 ? 'rgba(0,0,0,0.75)' : 'rgba(255,255,255,0.08)'}
              strokeWidth={3} transform={`rotate(${i * 3})`} />
          ))}
          <circle r={260} fill="#101013" />
          <circle r={260} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth={1.5} />
          {DIST.map((d, i) => {
            const a = -66 + i * 22;
            return (
              <g key={d} transform={`rotate(${a})`}>
                <line x1={0} y1={-259} x2={0} y2={-251} stroke={C.cream} strokeWidth={2.4} />
                <text x={0} y={-240} textAnchor="middle" dominantBaseline="central" fill={d === '∞' ? C.red : C.cream}
                  style={{ font: `650 ${d === '∞' ? 24 : 18}px ${FONT.sans}`, fontVariantNumeric: 'tabular-nums' }}>{d}</text>
              </g>
            );
          })}
          {Array.from({ length: 13 }, (_, i) => (
            <line key={`m${i}`} x1={0} y1={-259} x2={0} y2={-254} stroke={C.cream2} strokeWidth={1.4} transform={`rotate(${-66 + i * 11 + 5.5})`} />
          ))}
        </g>
        {/* linea indicatrice fissa (triangolo rosso) */}
        <path d="M -9,-300 L 9,-300 L 0,-287 Z" fill={C.red} />
        <circle r={226} fill="#0d0d10" />
        <circle r={223} fill="none" stroke={C.red} strokeWidth={5} />
        {/* anello del nome */}
        <circle r={219} fill="#111014" />
        <text fill={C.cream2} style={{ font: `600 15px ${FONT.sans}`, letterSpacing: '0.32em' }}>
          <textPath href={`#${g('name')}`} startOffset="2%">{`${BRAND.name} 35mm 1:1.2 · FRAME MOTION · CRAFT THE SHOT · ${BRAND.name} 35mm 1:1.2`}</textPath>
        </text>
        <circle r={170} fill="#060508" />
        {/* lente frontale */}
        <circle r={164} fill={`url(#${g('glass')})`} />
        {/* lamelle del diaframma: 11 lamelle, ciascuna con chiaroscuro in base all'orientamento rispetto alla luce principale (in alto a sinistra), come vere lamelle di metallo */}
        <g clipPath={`url(#${g('iris')})`}>
          <circle r={152} fill="#0b0a0e" />
          {poly.map((p, i) => {
            const q = poly[(i + 1) % blades];
            const a0 = Math.atan2(p[1], p[0]) + 1.05, a1 = Math.atan2(q[1], q[0]) + 1.05;
            const mid = (a0 + a1) / 2;
            const lit = 0.5 + 0.5 * Math.cos(mid - (-2.3));
            const v = Math.round(10 + lit * 30);
            return (
              <path key={i} d={`M${p[0]},${p[1]} L${q[0]},${q[1]} L${200 * Math.cos(a1)},${200 * Math.sin(a1)} L${200 * Math.cos(a0)},${200 * Math.sin(a0)} Z`}
                fill={`rgb(${v},${v - 2},${v + 4})`} stroke="rgba(255,255,255,0.10)" strokeWidth={1.4} />
            );
          })}
        </g>
        {/* gruppo posteriore dentro l'apertura: bagliore rosso in fondo + due anelli di riflesso della lente posteriore */}
        <path d={holePath} fill={`url(#${g('deep')})`} />
        <circle r={open * 0.55} fill="none" stroke="rgba(255,80,120,0.22)" strokeWidth={3} />
        <circle r={open * 0.3} fill="none" stroke="rgba(120,255,200,0.16)" strokeWidth={2} />
        {/* riflessi dei trattamenti: due mezzelune magenta / verde acqua + luce bianca, sovrapposti al vetro (solo dentro il cerchio della lente) */}
        <g filter={`url(#${g('soft')})`}>
          <path d="M -120,-60 A 135,135 0 0 1 20,-132" fill="none" stroke="rgba(255,70,170,0.55)" strokeWidth={10} strokeLinecap="round" />
          <path d="M 70,110 A 130,130 0 0 0 128,20" fill="none" stroke="rgba(90,255,190,0.4)" strokeWidth={8} strokeLinecap="round" />
        </g>
        <path d="M -98,-88 A 132,132 0 0 1 -30,-124" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth={5} strokeLinecap="round" />
        <rect x={-40} y={-150} width={120} height={46} rx={20} fill="rgba(255,255,255,0.07)" transform="rotate(28)" filter={`url(#${g('soft')})`} />
        <circle cx={-62} cy={-60} r={9} fill="rgba(255,255,255,0.7)" filter={`url(#${g('soft')})`} />
        <circle r={164} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth={2} />
      </g>
    </g>
  );
};

// ───────────── sfondo: nero inchiostro con tinta rossa + punti di mezzatinta (sensazione di stampa da fumetto) ─────────────
const PanelBg: React.FC<{ lx: number; ly: number; k?: number }> = ({ lx, ly, k = 1 }) => (
  <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(180deg, ${C.bg0} 0%, ${C.bg1} 55%, ${C.bg2} 100%)` }}>
    <div style={{
      position: 'absolute', inset: 0,
      background: `radial-gradient(ellipse 46% 56% at ${lx}px ${ly}px, ${alpha(C.red, 0.34 * k)} 0%, ${alpha(C.red, 0.08 * k)} 45%, ${alpha(C.red, 0)} 75%)`,
    }} />
    <div style={{
      position: 'absolute', inset: 0,
      backgroundImage: `radial-gradient(circle, ${alpha(C.red, 0.5)} 1.7px, transparent 2.3px)`, backgroundSize: '13px 13px',
      WebkitMaskImage: `radial-gradient(ellipse 60% 70% at ${lx}px ${ly}px, rgba(0,0,0,0.0) 20%, rgba(0,0,0,0.55) 60%, rgba(0,0,0,0) 100%)`,
      maskImage: `radial-gradient(ellipse 60% 70% at ${lx}px ${ly}px, rgba(0,0,0,0.0) 20%, rgba(0,0,0,0.55) 60%, rgba(0,0,0,0) 100%)`,
      opacity: 0.6 * k,
    }} />
  </div>
);

// livello dell'obiettivo di una vignetta (SVG a riempimento 1920×1080, l'inquadratura si ottiene con il punto di ripresa)
const Shot: React.FC<{ id: string; cam: Cam; tilt?: number; focus: number; aperture: number }> = ({ id, cam, tilt, focus, aperture }) => (
  <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
    <g transform={camT(cam)}>
      {/* ombra di contatto sotto l'obiettivo */}
      <ellipse cx={tilt ? -120 : 0} cy={R + 40} rx={R * 1.3} ry={50} fill="rgba(0,0,0,0.6)" filter="blur(20px)" />
      <Lens id={id} tilt={tilt} focus={focus} aperture={aperture} />
    </g>
  </svg>
);

// didascalia da fumetto: fondo crema + contorno d'inchiostro + ombra dura, rimbalzo d'ingresso come un timbro
const Caption: React.FC<{ f: number; at: number; x: number; y: number; kicker: string; text: string; tilt: number; anchor?: 'left' | 'right' }> = ({
  f, at, x, y, kicker, text, tilt, anchor = 'left',
}) => {
  if (f < at) return null;
  const p = ramp(f, at, 9, EASE.overshoot);
  return (
    <div style={{
      position: 'absolute', top: y, [anchor]: x, transform: `rotate(${tilt}deg) scale(${mix(1.25, 1, p).toFixed(3)})`,
      transformOrigin: anchor === 'left' ? '0% 0%' : '100% 0%', opacity: Math.min(1, ramp(f, at, 3, EASE.linear)),
      background: C.cream, border: `4px solid ${C.ink}`, boxShadow: `7px 7px 0 ${C.ink}`, padding: '14px 22px 16px',
    }}>
      <div style={{ ...type(22, 800, { caps: true }), color: C.red, letterSpacing: '0.16em' }}>{kicker}</div>
      <div style={{ ...type(40, 850), color: C.ink, marginTop: 6, whiteSpace: 'nowrap' }}>{text}</div>
    </div>
  );
};

// linee di velocità: l'ultima vignetta rimbalza dentro con un colpo (l'«impatto» del fumetto), si irradiano dal centro della lente e svaniscono rapide
const SpeedLines: React.FC<{ f: number; at: number; cx: number; cy: number }> = ({ f, at, cx, cy }) => {
  const t = (f - at) / 12;
  if (t < 0 || t > 1) return null;
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, opacity: 1 - EASE.out(t) }}>
      {Array.from({ length: 40 }, (_, i) => {
        const h = Math.sin(i * 91.7) * 43758.5;
        const r = h - Math.floor(h);
        const a = (i / 40) * Math.PI * 2 + r * 0.1;
        const r0 = 470 + r * 160 + t * 120;
        return <line key={i} x1={cx + Math.cos(a) * r0} y1={cy + Math.sin(a) * r0} x2={cx + Math.cos(a) * 1300} y2={cy + Math.sin(a) * 1300}
          stroke={i % 3 ? C.cream : C.red} strokeWidth={2 + r * 4} strokeOpacity={0.5} />;
      })}
    </svg>
  );
};

const Headline: React.FC<{ f: number }> = ({ f }) => (
  <div style={{ position: 'absolute', left: 120, top: 300, color: C.cream }}>
    <div style={{ opacity: ramp(f, TITLE - 2, 10, EASE.out) }}>
      <ShotcraftWordmark size={30} markScale={1.7} gap={16} tone="dark" color={C.cream} />
    </div>
    <div style={{ ...type(150, 850), marginTop: 26, lineHeight: 0.98 }}>
      <TextReveal text={'Craft\nthe shot.'} by="line" variant="rise" start={TITLE} each={20} gap={6}
        unitStyle={(i) => (i === 1 ? { color: C.cream } : {})} />
    </div>
    <div style={{ ...type(38, 500), color: C.cream2, marginTop: 34, maxWidth: 640 }}>
      <TextReveal text="Three angles, cut on the beat." by="word" variant="blur" start={TITLE + 14} each={14} gap={3} />
    </div>
  </div>
);

export const ComicPanelSplit: React.FC = () => {
  const f = useCurrentFrame();
  const focus = focusAt(f);
  const aperture = apertureAt(f);

  // ===== poster: a invasione dello schermo completata si toglie la maschera, restano solo il punto di ripresa della lente + il titolo =====
  if (f >= EXP1) {
    return (
      <AbsoluteFill style={{ background: C.bg2, overflow: 'hidden' }}>
        <PanelBg lx={CAM_END.cx} ly={540} />
        <Shot id="end" cam={cam3At(f)} focus={focus} aperture={aperture} />
        {/* scurimento a sinistra, per lasciare al titolo un fondo d'inchiostro pulito */}
        <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(90deg, ${alpha(C.bg2, 0.92)} 0%, ${alpha(C.bg2, 0.6)} 34%, ${alpha(C.bg2, 0)} 52%)` }} />
        <Headline f={f} />
        <Vignette strength={0.5} inner={0.45} color="#050102" />
        <Grain opacity={0.08} blend="soft-light" />
      </AbsoluteFill>
    );
  }

  // ===== apertura: ripresa laterale a 3/4 a tutto schermo =====
  if (f < SPLIT) {
    const push = ramp(f, 0, SPLIT, EASE.linear);
    return (
      <AbsoluteFill style={{ background: C.bg2, overflow: 'hidden' }}>
        <PanelBg lx={1100} ly={520} />
        <Shot id="open" cam={{ ...CAM_OPEN, s: CAM_OPEN.s * (1 + 0.04 * push) }} tilt={38} focus={focus} aperture={aperture} />
        <Vignette strength={0.5} inner={0.45} color="#050102" />
        <Grain opacity={0.08} blend="soft-light" />
      </AbsoluteFill>
    );
  }

  // ===== vignette + invasione dello schermo =====
  const hold = ramp(f, HOLD0, EXP0 - HOLD0, EASE.smooth);
  const e = edgeAt(f);
  const seamV = velocity(edgeAt, f);
  const contentV = velocity(cam3X, f);
  const cut = (k: number) => SPLIT + k * BEAT;

  const panels = [
    { clip: `polygon(0px 0px, ${B1 - HALF}px 0px, ${B1 - SLANT - HALF}px 1080px, 0px 1080px)`, ox: 330,
      bg: { lx: 380, ly: 560 }, shot: <Shot id="p1" cam={{ ...CAM1, s: CAM1.s * (1 + 0.035 * hold) }} tilt={38} focus={focus} aperture={aperture} /> },
    { clip: `polygon(${B1 + HALF}px 0px, ${B2 - HALF}px 0px, ${B2 - SLANT - HALF}px 1080px, ${B1 - SLANT + HALF}px 1080px)`, ox: 962,
      bg: { lx: 1000, ly: 900 }, shot: <Shot id="p2" cam={{ ...CAM2, s: CAM2.s * (1 + 0.03 * hold) }} focus={focus} aperture={aperture} /> },
    { clip: `polygon(${e + HALF}px 0px, 1920px 0px, 1920px 1080px, ${e - SLANT + HALF}px 1080px)`, ox: 1610,
      bg: { lx: 1640, ly: 540 }, shot: <Shot id="p3" cam={cam3At(f)} focus={focus} aperture={aperture} /> },
  ];

  // una fenditura obliqua: 3f per aprirsi dall'alto in basso (anima di carta + bordo d'inchiostro + uno strato di ombra morbida)
  const seam = (x: number, at: number, key: string) => {
    const d = ramp(f, at - 1, 3, EASE.out);
    if (d <= 0) return null;
    const y2 = -20 + 1120 * d;
    const x2 = x - SLANT * ((y2 + 20) / 1080);
    return (
      <g key={key}>
        <line x1={x + 4} y1={-20} x2={x2 + 4} y2={y2} stroke="rgba(0,0,0,0.55)" strokeWidth={34} filter="url(#seamSoft)" />
        <line x1={x} y1={-20} x2={x2} y2={y2} stroke={C.ink} strokeWidth={2 * HALF + 2} />
        <line x1={x} y1={-20} x2={x2} y2={y2} stroke={C.cream} strokeWidth={2 * HALF - 7} />
      </g>
    );
  };
  const capOut = 1 - ramp(f, EXP0 + 1, 6, EASE.exit);

  return (
    <AbsoluteFill style={{ background: C.ink, overflow: 'hidden' }}>
      {/* immagine originale spaccata: le aree non ancora rimbalzate restano il campo lungo di apertura scurito, e si legge come «ogni taglio spacca l'immagine in vignette» */}
      {f < cut(2) + 2 && (
        <div style={{ position: 'absolute', inset: 0 }}>
          <PanelBg lx={1100} ly={520} />
          <Shot id="under" cam={{ ...CAM_OPEN, s: CAM_OPEN.s * 1.04 }} tilt={38} focus={focus} aperture={aperture} />
          <div style={{ position: 'absolute', inset: 0, background: C.ink, opacity: 0.72 }} />
        </div>
      )}
      {panels.map((p, i) => {
        if (f < cut(i)) return null; // taglio netto: prima del punto di battito non si renderizza
        const pop = ramp(f, cut(i), POP, EASE.snappy);
        const flash = 1 - ramp(f, cut(i), 4, EASE.out);
        return (
          <div key={i} style={{
            position: 'absolute', inset: 0, overflow: 'hidden', clipPath: p.clip, zIndex: i === 2 ? 3 : 1,
            transform: `scale(${mix(1.07, 1, pop).toFixed(4)})`, transformOrigin: `${p.ox}px 540px`,
          }}>
            <PanelBg lx={p.bg.lx} ly={p.bg.ly} />
            {i === 2 ? <SpeedBlur vx={contentV} amount={0.14} max={20}>{p.shot}</SpeedBlur> : p.shot}
            {i === 2 && <SpeedLines f={f} at={cut(2)} cx={CAM3.cx} cy={540} />}
            {flash > 0.01 && <div style={{ position: 'absolute', inset: 0, background: C.cream, opacity: 0.55 * flash }} />}
            {/* le didascalie vivono dentro le vignette: quando l'ultima vignetta invade lo schermo vengono coperte insieme (la didascalia dell'ultima vignetta svanisce all'inizio dell'invasione) */}
            {i === 0 && <Caption f={f} at={cut(0) + CAP} x={88} y={96} kicker="Shot 01 · Wide" text="Frame motion." tilt={-2} />}
            {i === 1 && <Caption f={f} at={cut(1) + CAP} x={800} y={810} kicker="Shot 02 · Close" text="0.3 m → ∞" tilt={1.5} />}
            {i === 2 && <div style={{ position: 'absolute', inset: 0, opacity: capOut }}>
              <Caption f={f} at={cut(2) + CAP} x={92} y={96} kicker="Shot 03 · Macro" text="f/1.2" tilt={-1.5} anchor="right" />
            </div>}
          </div>
        );
      })}
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, zIndex: 5, pointerEvents: 'none' }}>
        <defs><filter id="seamSoft" x="-50%" y="-10%" width="200%" height="120%"><feGaussianBlur stdDeviation="8" /></filter></defs>
        {e > B1 + HALF && seam(B1, cut(1), 's1')}
      </svg>
      <div style={{ position: 'absolute', inset: 0, zIndex: 5, pointerEvents: 'none' }}>
        <SpeedBlur vx={seamV} amount={0.1} max={18}>
          <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
            {f < EXP0 ? seam(B2, cut(2), 's2') : seam(e, cut(2), 's2')}
          </svg>
        </SpeedBlur>
      </div>
      <Vignette strength={0.5} inner={0.45} color="#050102" style={{ zIndex: 7 }} />
      <Grain opacity={0.08} blend="soft-light" style={{ zIndex: 8 }} />
    </AbsoluteFill>
  );
};
