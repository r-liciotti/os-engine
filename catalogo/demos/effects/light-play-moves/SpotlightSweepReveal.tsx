// spotlight-sweep-reveal — faro che spazza il testo: un titolo quasi invisibile su scena scura viene acceso da un faro oscillante, dove arriva la luce si accende.
//
// Seconda rielaborazione (serata di debutto a teatro · sipario di velluto):
// - look = custom «velvet»: sipario di velluto nero vinaccia + faro bianco caldo di tungsteno + tocchi oro champagne (colori da teatro che la libreria non ha).
//   Il titolo è «Craft the shot.» serif da 220px (la frase di brand di video-shotcraft, mix di roman + italic, sensazione di locandina teatrale),
//   una volta tutto acceso si chiude sul wordmark di video-shotcraft — la serata di debutto di un video promozionale.
// - La luce è fisica: il proiettore è fuori campo proprio sopra; il faro è come un pendolo — la macchia di luce oscilla lungo un arco concavo (centro più basso), dopo due andate e ritorno si raccoglie in modo smorzato,
//   x e velocità si azzerano insieme e si ferma al centro esatto (non un sin puro con frenata brusca). Dove arriva la macchia di luce, le lettere (copia chiara + alone morbido) e
//   le pieghe del sipario (velluto in versione chiara) vengono rivelate insieme — su scena scura restano sempre solo l'ombra delle lettere a 0.07 e il sipario quasi invisibile.
// - L'accensione ha un «preriscaldamento del filamento di tungsteno» con due lampeggi (tabella di sfarfallio deterministica); una volta stabile il cerchio di luce si apre come l'iris di un faro e copre l'intera riga del titolo =
//   tutto acceso e fissato (diffusione out-cubic, dissolvenza del cono di luce linear, caso di riferimento sul disaccoppiamento), poi resta uno strato di tenda calda di luce dall'alto + pulviscolo nel fascio di luce per tenere vivo l'hold.
// - Spazio: sipario (sfondo lontano, pieghe verticali) → titolo (piano intermedio) → pavimento del boccascena (primo piano, riflesso sul bordo del palco + riflesso della macchia di luce sul pavimento).
//
// Tabella dei tempi (30fps, in tutto 170f):
//   0–4     scena scura: sipario e ombra delle lettere quasi invisibili (già al primo fotogramma ci sono il bordo del palco e il residuo di luce dall'alto)
//   4–10    accensione: dopo due lampeggi di preriscaldamento del filamento di tungsteno si stabilizza
//   8–121   azione principale: il faro parte da sinistra, due mezze andate e ritorno (periodo 50f), le ultime 1.5 andate e ritorno si raccolgono in modo smorzato, a 121f si ferma al centro esatto
//   121–141 apertura dell'iris: il cerchio di luce 360→1080px (out-cubic), il titolo tutto acceso; il cono di luce in 20f si riduce linearmente a una morbida luce dall'alto
//   128–152 seguito: la spaziatura del sopratitolo si stringe, sottotitolo e riga di brand sfumano salendo
//   152–170 hold: tenda calda di luce dall'alto + pulviscolo che deriva lentamente, poster pulito
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'os-engine';
import { EASE, FONT, Grain, Vignette, bezier, mix, ramp } from '../../_fixtures/Polish';
import { SERIF, alpha, type } from '../../_fixtures/Look';
import { ShotcraftWordmark } from '../../_fixtures/Brand';

export const SPOTLIGHT_SWEEP_REVEAL_DURATION = 170;

// Look personalizzato «velvet»
const V = {
  bg0: '#1a0a0d', bg1: '#0f0507', bg2: '#070203',
  velvet: '#5a1622', velvetDeep: '#22080c',
  warm: '#ffe6c2', // Bianco caldo di tungsteno
  ink: '#f8efe2',
  gold: '#e3bd7f',
  ink2: '#c9b39d',
};

const CX = 960;
const CY = 470; // Linea mediana del titolo
const AMP = 600; // Ampiezza dell'oscillazione
const PERIOD = 50;
const SWING0 = 8; // Inizio dell'oscillazione
const SWING_END = SWING0 + PERIOD * 2.25; // 121: θ va da -π/2 a 4π, sin=0 cade al centro esatto
const IRIS_END = SWING_END + 20; // 141
const LAMP_Y = -160;
const FLOOR_Y = 868; // Bordo del palco
const R0 = 360; // Raggio del cerchio di luce durante l'oscillazione
const outCubic = bezier(0.215, 0.61, 0.355, 1);

const rnd = (i: number) => {
  const s = Math.sin(i * 91.7 + 13.1) * 43758.5453;
  return s - Math.floor(s);
};

// Posizione della macchia di luce: pendolo. θ parte da -π/2 (all'estrema sinistra), la prima andata e ritorno ad ampiezza piena, poi l'inviluppo scende a 0 con smooth (x e velocità si azzerano insieme)
const spotAt = (f: number) => {
  const sf = Math.min(Math.max(f, SWING0), SWING_END);
  const th = -Math.PI / 2 + (2 * Math.PI * (sf - SWING0)) / PERIOD;
  const env = 1 - ramp(sf, SWING0 + PERIOD * 0.75, SWING_END - SWING0 - PERIOD * 0.75, EASE.smooth);
  const u = Math.sin(th) * env; // -1..1
  return { x: CX + AMP * u, y: CY + 26 - 44 * u * u }; // Arco concavo: il centro è il più basso
};

// Lampeggio di preriscaldamento del filamento di tungsteno (4–10f)
const FLICKER = [0, 0.55, 0.15, 0.8, 0.45, 1];
const lampOn = (f: number) => (f < 4 ? 0 : f >= 10 ? 1 : FLICKER[Math.min(5, f - 4)]);

const Title: React.FC<{ color: string; style?: React.CSSProperties }> = ({ color, style }) => (
  <div
    style={{
      position: 'absolute', left: 0, right: 0, top: CY - 130, height: 260, display: 'flex', alignItems: 'center', justifyContent: 'center',
      ...style,
    }}
  >
    <div style={{ fontFamily: SERIF, fontSize: 220, fontWeight: 500, letterSpacing: '-0.035em', lineHeight: 1, color, whiteSpace: 'nowrap' }}>
      Craft the <span style={{ fontStyle: 'italic', fontWeight: 400, letterSpacing: '-0.02em' }}>shot.</span>
    </div>
  </div>
);

// Sipario di velluto: pieghe verticali di larghezza disuguale (tre gruppi di periodi sovrapposti) + barra di sospensione in alto scura, orlo in basso un po' più chiaro
const CURTAIN =
  `repeating-linear-gradient(90deg, rgba(0,0,0,0.55) 0px, rgba(0,0,0,0) 46px, rgba(255,210,200,0.10) 70px, rgba(0,0,0,0) 96px, rgba(0,0,0,0.55) 132px),` +
  `repeating-linear-gradient(90deg, rgba(0,0,0,0) 0px, rgba(0,0,0,0.3) 210px, rgba(0,0,0,0) 330px),` +
  `linear-gradient(180deg, ${V.velvetDeep} 0%, ${V.velvet} 55%, #43101a 100%)`;

const Curtain: React.FC<{ opacity: number; style?: React.CSSProperties }> = ({ opacity, style }) => (
  <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: FLOOR_Y, backgroundImage: CURTAIN, opacity, ...style }} />
);

export const SpotlightSweepReveal: React.FC = () => {
  const f = useCurrentFrame();
  const on = lampOn(f);
  const { x, y } = spotAt(f);

  // Apertura dell'iris + tutto acceso (diffusione out-cubic); il cono di luce si riduce a una morbida luce dall'alto (linear)
  const iris = ramp(f, SWING_END, IRIS_END - SWING_END, outCubic);
  const coneFade = 1 - 0.7 * ramp(f, SWING_END, IRIS_END - SWING_END, EASE.linear);
  const radius = mix(R0, 1080, iris);
  const ry = mix(R0 * 0.92, 480, iris);
  const breathe = 1 + 0.04 * Math.sin(f / 17) * ramp(f, IRIS_END, 20, EASE.smooth);

  const spotMask = `radial-gradient(ellipse ${radius.toFixed(1)}px ${ry.toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px, #000 0%, rgba(0,0,0,0.92) 42%, rgba(0,0,0,0.35) 72%, transparent 100%)`;
  const maskStyle: React.CSSProperties = { WebkitMaskImage: spotMask, maskImage: spotMask };

  // Cono di luce: stretta apertura del proiettore → punti di tangenza sinistro e destro della macchia di luce
  const topHalf = 40;
  const poolHalf = mix(R0 * 1.05, 1300, iris);
  const coneBottom = y + mix(R0 * 0.8, 420, iris);
  const cone = `${CX - topHalf},${LAMP_Y} ${CX + topHalf},${LAMP_Y} ${x + poolHalf},${coneBottom} ${x - poolHalf},${coneBottom}`;

  // Pulviscolo nel fascio: distribuito lungo l'asse del cono di luce, sale lentamente + deriva laterale (deterministico)
  const motes = Array.from({ length: 56 }, (_, i) => {
    const u = rnd(i);
    const v = rnd(i + 100) - 0.5;
    const drift = ((f * (0.35 + rnd(i + 200) * 0.5)) % 160) / 160;
    const uu = (u + 1 - drift * 0.4) % 1;
    const yy = mix(LAMP_Y + 120, coneBottom - 40, uu);
    const k = (yy - LAMP_Y) / (coneBottom - LAMP_Y);
    const half = mix(topHalf, poolHalf, k);
    const axisX = mix(CX, x, k);
    const xx = axisX + v * half * 1.6 + Math.sin(f / 23 + i) * 7;
    const r = 0.9 + rnd(i + 300) * 1.8;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(f / (11 + rnd(i + 400) * 9) + i));
    return { xx, yy, r, a: (0.16 + rnd(i + 500) * 0.4) * tw };
  });

  const kicker = ramp(f, SWING_END + 7, 22, EASE.snappy);
  const sub = ramp(f, SWING_END + 13, 22, EASE.snappy);

  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${V.bg0} 0%, ${V.bg1} 60%, ${V.bg2} 100%)`, overflow: 'hidden', fontFamily: FONT.sans }}>
      {/* Sfondo lontano: il sipario è sempre presente e molto scuro */}
      <Curtain opacity={0.16} />
      {/* Residuo di luce dall'alto: un po' di luce calda che filtra dall'apertura del proiettore (sempre presente, c'è già al primo fotogramma) */}
      <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(ellipse 30% 22% at 50% 0%, ${alpha(V.warm, 0.1)} 0%, ${alpha(V.warm, 0)} 100%)` }} />

      {/* La parte illuminata del sipario: sipario in versione chiara, segue la maschera della macchia di luce */}
      <div style={{ position: 'absolute', inset: 0, opacity: on * breathe, ...maskStyle }}>
        <Curtain opacity={0.95} />
        {/* Colorazione con luce calda */}
        <div style={{ position: 'absolute', inset: 0, background: alpha('#ff9a6a', 0.08), mixBlendMode: 'screen' }} />
      </div>

      {/* Pavimento del boccascena: primo piano */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: FLOOR_Y, bottom: 0, background: 'linear-gradient(180deg, #1c0d0c 0%, #0b0505 100%)' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: FLOOR_Y, height: 2, background: `linear-gradient(90deg, transparent, ${alpha(V.warm, 0.14)}, transparent)` }} />
      {/* Macchia di luce sul pavimento: quel piccolo pezzo di palco dove cade il faro */}
      <div
        style={{
          position: 'absolute', inset: 0, opacity: on * coneFade * 0.9,
          background: `radial-gradient(ellipse ${(poolHalf * 0.9).toFixed(0)}px 70px at ${x.toFixed(1)}px ${FLOOR_Y + 60}px, ${alpha(V.warm, 0.22)} 0%, ${alpha(V.warm, 0.06)} 55%, ${alpha(V.warm, 0)} 100%)`,
        }}
      />

      {/* Ombra delle lettere: lo 0.07 sempre presente su scena scura */}
      <Title color={V.ink} style={{ opacity: 0.07 }} />

      {/* Cono di luce: luce volumetrica a bordo morbido + pulviscolo */}
      <div style={{ position: 'absolute', inset: 0, opacity: on * coneFade }}>
        <svg viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
          <defs>
            <linearGradient id="ssr-beam" x1="0" y1={LAMP_Y} x2="0" y2={coneBottom} gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor={V.warm} stopOpacity="0.26" />
              <stop offset="0.6" stopColor={V.warm} stopOpacity="0.07" />
              <stop offset="1" stopColor={V.warm} stopOpacity="0" />
            </linearGradient>
            <filter id="ssr-soft" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="18" />
            </filter>
            <clipPath id="ssr-clip">
              <polygon points={cone} />
            </clipPath>
          </defs>
          <polygon points={cone} fill="url(#ssr-beam)" filter="url(#ssr-soft)" />
          <g clipPath="url(#ssr-clip)">
            {motes.map((m, i) => (
              <circle key={i} cx={m.xx} cy={m.yy} r={m.r} fill={V.warm} opacity={m.a} />
            ))}
          </g>
        </svg>
      </div>

      {/* Macchia di luce sulla parete: ellisse bianco caldo, nucleo un po' più duro + lungo bordo morbido */}
      <div
        style={{
          position: 'absolute', inset: 0, opacity: on * mix(1, 0.55, iris) * breathe,
          background: `radial-gradient(ellipse ${(radius * 1.2).toFixed(0)}px ${(ry * 1.1).toFixed(0)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px, ${alpha(V.warm, 0.16)} 0%, ${alpha(V.warm, 0.07)} 48%, ${alpha(V.warm, 0)} 100%)`,
          mixBlendMode: 'screen',
        }}
      />

      {/* Titolo in versione chiara: segue la maschera della macchia di luce; sotto uno strato di alone morbido con la stessa maschera (i bordi delle lettere illuminate traboccano leggermente di luce) */}
      <div style={{ position: 'absolute', inset: 0, opacity: on, ...maskStyle }}>
        <Title color={V.warm} style={{ filter: 'blur(16px)', opacity: 0.5 }} />
        <Title color={V.ink} />
      </div>

      {/* Sopratitolo + sottotitolo (entrano dopo che è tutto acceso) */}
      <div
        style={{
          position: 'absolute', left: 0, right: 0, top: CY - 210, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 22,
          opacity: kicker, ...type(24, 650, { caps: true }), letterSpacing: `${mix(0.62, 0.36, kicker).toFixed(3)}em`, color: V.gold,
        }}
      >
        <span style={{ width: mix(0, 70, kicker), height: 1, background: alpha(V.gold, 0.6) }} />
        Tonight · World premiere
        <span style={{ width: mix(0, 70, kicker), height: 1, background: alpha(V.gold, 0.6) }} />
      </div>
      <div
        style={{
          position: 'absolute', left: 0, right: 0, top: CY + 170, textAlign: 'center',
          opacity: sub, transform: `translateY(${mix(18, 0, sub).toFixed(1)}px)`,
        }}
      >
        <div style={{ ...type(44, 450), color: V.ink2 }}>
          Cinematic product videos, crafted by your agent.
        </div>
        <div style={{ marginTop: 22, display: 'flex', justifyContent: 'center', opacity: ramp(f, SWING_END + 22, 18, EASE.out) }}>
          <ShotcraftWordmark size={30} tone="dark" color={V.ink} markScale={1.7} gap={14} />
        </div>
      </div>

      <Vignette strength={0.62} inner={0.36} color="#050102" />
      <Grain opacity={0.09} blend="soft-light" />
    </AbsoluteFill>
  );
};
