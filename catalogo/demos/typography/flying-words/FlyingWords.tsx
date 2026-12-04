// flying-words — tunnel di profondità di parole: le parole chiave si generano in lontananza in profondità, volano lungo l'asse z verso la camera sfiorandola, l'opacità varia secondo la
// curva di ciclo di vita [0,1,0.5,0.2,0]; la camera è ferma, gli elementi si muovono, lo spawn è completamente deterministico, 2 giri interi con inizio e fine senza giunture.
//
// Seconda riedizione (notte blu profonda · tunnel a velocità della luce + logotipo in primo piano):
// - look = midnight (nero blu profondo · blu elettrico). Disegnato in 1920×1080 nativo (non più ingrandito da 480×270), prospettiva calcolata a mano
//   s = P/(P−z) (P=4400, z −7000→+3200, equivalente punto per punto alla CSS perspective), quindi ogni elemento può avere effetti in base alla velocità sullo schermo.
// - tre strati di profondità: ① pareti del tunnel — 10 anelli a filo di ellisse piatta spinti verso l'obiettivo alla stessa velocità («struttura» del tunnel, da vicino diventano più spessi e svaniscono fuori quadro);
//   ② linee di velocità della luce — 56 granelli di polvere disegnati come segmenti allungati in direzione radiale (lunghezza = spostamento sullo schermo in questo fotogramma, più è vicino più è lungo), il principale responsabile della sensazione di velocità;
//   ③ 22 parole chiave delle capacità del prodotto: disposte con l'angolo aureo, lontane piccole e vicine grandi, sfocatura da foschia atmosferica sul tratto lontano, sul tratto vicino in base alla velocità lungo la direzione del movimento si trascinano 6 strati di immagini residue sempre più sfumate
//   (scia direzionale con text-shadow, molto più economica di un filtro SVG a schermo intero) + sfocatura quando si precipitano davanti agli occhi.
// - gerarchia del testo: tre gradi di sans 700 bianco freddo come base, 6 parole chiave in corsivo serif, 4 parole d'accento blu elettrico con bagliore (la luce solo alle parole d'accento).
// - fine del tunnel: l'alone blu elettrico al centro respira 2 volte per video (allineato a CYCLES), l'intero tunnel ruota con sin(2πt) molto lentamente di ±2.5°,
//   l'immagine non è mai ferma ma non ondeggia (il rollio è periodico, inizio e fine coincidono).
// - primo piano: abbassare a 0.5 la curva di vita del tratto centrale serve proprio a cedere spazio al primo piano — la demo mette al centro un gruppo di logotipo statico (sopra-titolo mono + titolo 112px +
//   un livello di velo scuro radiale; le parole che volano dentro l'area ellittica del logotipo sono portate al 20%), dimostrando che il tunnel come livello di sfondo non crea conflitto; logotipo fermo = ciclo senza giunture.
// - marchio: sopra-titolo = marchio Jingke + testo piccolo video-shotcraft, titolo = frase breve del marchio; nella lista di parole sono mescolate parole di capacità di video-shotcraft.
//
// Asse del tempo: t = frame / DURATION (il fotogramma dopo l'ultimo = il fotogramma 0, vero loop senza giunture); CYCLES = 2 giri interi.
//   Per ogni elemento u = (t·CYCLES + fase) mod 1: 0 generato in lontananza → 0.25 si accende fino al massimo → 0.6 portato a semitrasparente → 1 sfiora e esce dal quadro.
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'os-engine';
import { FONT } from '../../_fixtures/Polish';
import { LOOKS, SERIF, Stage, alpha } from '../../_fixtures/Look';
import { BRAND, PITCH, ShotcraftMark } from '../../_fixtures/Brand';

export const FLYING_WORDS_DURATION = 180; // 6000ms @30fps

const L = LOOKS.midnight;
const CYCLES = 2; // Giri interi → inizio e fine coincidono

// Lista di parole chiave: basta sostituirla con le parole chiave del progetto, con numero di parole/lunghezza vicini il ritmo non ne risente (qui sono le parole di capacità di video-shotcraft)
const WORDS = ['Timeline', 'Keyframes', 'Easing', 'Camera', 'Depth', 'Parallax', 'Motion blur', 'Springs',
  'Layers', 'Shot cards', 'Typography', 'Lighting', 'Grain', 'Remotion', 'Beat grid', 'Stagger',
  'Transitions', 'Color', 'Workbench', 'Audio sync', 'Storyboard', 'Orbit'];
const N = WORDS.length;
const ACCENT = new Set([3, 7, 12, 19]); // Camera / Springs / Grain / Audio sync
const SERIF_IDX = new Set([1, 5, 10, 14, 17, 21]);
const INKS = ['#f2f5ff', '#c3cbe2', '#8a95b5'];

const P = 4400; // Distanza prospettica
const Z0 = -7000;
const Z1 = 3200;
const CX = 960;
const CY = 540;

const rand = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const ITEMS = WORDS.map((w, i) => {
  // Disposizione con angolo aureo + raggio che evita il centro esatto (da vicino non si ammassano)
  const a = i * 2.39996 + rand(i * 7 + 1) * 0.8;
  const r = 330 + rand(i * 13 + 2) * 660;
  const accent = ACCENT.has(i);
  return {
    text: w, accent, serif: SERIF_IDX.has(i),
    size: 64 + rand(i + 3) * 56,
    color: accent ? '#86a8ff' : INKS[Math.floor(rand(i + 5) * 3)],
    x: Math.cos(a) * r, y: Math.sin(a) * r * 0.6, rz: (rand(i + 21) - 0.5) * 12, ph: i / N,
  };
});

const DUST = Array.from({ length: 56 }, (_, i) => {
  const a = i * 2.39996 + rand(i * 5 + 77) * 1.2;
  const r = 180 + rand(i * 3 + 91) * 1500;
  return { x: Math.cos(a) * r, y: Math.sin(a) * r * 0.62, ph: rand(i * 9 + 13), w: 1 + rand(i + 50) * 1.6 };
});

const RINGS = Array.from({ length: 10 }, (_, k) => ({ ph: k / 10 }));

// Curva di opacità del ciclo di vita [0,1,0.5,0.2,0] @ [0,0.25,0.6,0.85,1], lineare a tratti
const OP = [0, 1, 0.5, 0.2, 0];
const OT = [0, 0.25, 0.6, 0.85, 1];
const curve = (u: number) => {
  for (let k = 0; k < 4; k++) {
    if (u <= OT[k + 1]) return OP[k] + ((OP[k + 1] - OP[k]) * (u - OT[k])) / (OT[k + 1] - OT[k]);
  }
  return 0;
};

// z avanza linearmente; drift = 0.5 + u·1.35 (in lontananza si raccolgono, più sono vicine più si disperdono verso l'esterno); roll = angolo di rollio dell'intero tunnel
const project = (x: number, y: number, u: number, roll: number, drift = true) => {
  const z = Z0 + (Z1 - Z0) * u;
  const d = drift ? 0.5 + u * 1.35 : 1;
  const s = P / (P - z);
  const c = Math.cos(roll), sn = Math.sin(roll);
  const rx = x * c - y * sn, ry = x * sn + y * c;
  return { sx: CX + rx * d * s, sy: CY + ry * d * s, s };
};

export const FlyingWords: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FLYING_WORDS_DURATION;
  const roll = (2.5 * Math.PI / 180) * Math.sin(t * Math.PI * 2);
  const du = CYCLES / FLYING_WORDS_DURATION; // Incremento di u per fotogramma
  const glowB = 0.82 + 0.14 * Math.sin(t * Math.PI * 4);

  return (
    <AbsoluteFill>
      <Stage look={L} keyLight={{ x: 0.5, y: 0.5 }} fill={null} intensity={0.5} vignette={0.7} grain={0.08}>
        {/* Alone alla fine del tunnel: respira 2 volte per video, allineato a CYCLES */}
        <div style={{
          position: 'absolute', left: CX - 520, top: CY - 360, width: 1040, height: 720, borderRadius: '50%', opacity: glowB,
          background: `radial-gradient(ellipse 50% 50% at 50% 50%, ${alpha(L.light, 0.42)} 0%, ${alpha(L.light, 0.12)} 38%, ${alpha(L.light, 0)} 70%)`,
        }} />
      </Stage>

      {/* ① pareti del tunnel + ② linee di velocità della luce (un solo SVG) */}
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        {RINGS.map((rg, k) => {
          const u = (t * CYCLES + rg.ph) % 1;
          const p = project(0, 0, u, roll, false);
          const rx = 1150 * p.s;
          const op = Math.min(1, u / 0.3) * (1 - Math.min(1, Math.max(0, (u - 0.55) / 0.3)));
          if (op <= 0.01) return null;
          return (
            <ellipse key={`r${k}`} cx={CX} cy={CY} rx={rx} ry={rx * 0.6} fill="none"
              stroke={L.accent} strokeOpacity={op * 0.16} strokeWidth={1 + p.s * 0.8}
              transform={`rotate(${(roll * 180) / Math.PI} ${CX} ${CY})`} />
          );
        })}
        {DUST.map((d, i) => {
          const u = (t * CYCLES + d.ph) % 1;
          const u0 = Math.max(0, u - du * 2.6);
          const a = project(d.x, d.y, u0, roll);
          const b = project(d.x, d.y, u, roll);
          const op = curve(u) * 0.75;
          if (op <= 0.01) return null;
          return (
            <line key={`d${i}`} x1={a.sx} y1={a.sy} x2={b.sx} y2={b.sy} stroke="#cfdcff" strokeOpacity={op}
              strokeWidth={d.w * Math.min(2.4, b.s)} strokeLinecap="round" />
          );
        })}
      </svg>

      {/* ③ parole chiave: foschia sul tratto lontano, nitide nel tratto centrale, scia direzionale + sfocatura sul tratto vicino */}
      {ITEMS.map((it, i) => {
        const u = (t * CYCLES + it.ph) % 1;
        const p = project(it.x, it.y, u, roll);
        const q = project(it.x, it.y, Math.max(0, u - du), roll);
        const vx = p.sx - q.sx, vy = p.sy - q.sy; // Velocità sullo schermo px/fotogramma
        // Le parole dentro l'area del logotipo in primo piano (ellisse) sono portate al 20%: come coperte dal velo scuro, non entrano in conflitto con il titolo
        const k = ((p.sx - CX) / 760) ** 2 + ((p.sy - CY) / 190) ** 2;
        const occl = k < 1 ? 0.2 + 0.8 * k * k : 1;
        const op = curve(u) * occl;
        if (op <= 0.005) return null;
        const fog = u < 0.22 ? (1 - u / 0.22) * 2.2 : 0;
        const near = u > 0.86 ? (u - 0.86) * 60 : 0;
        const blur = fog + near;
        const sp = Math.hypot(vx, vy);
        const trail = sp > 6
          ? [1, 2, 3, 4, 5, 6].map((j) => {
            const k = (j / 6) * 0.9 / p.s;
            return `${(-vx * k).toFixed(1)}px ${(-vy * k).toFixed(1)}px ${(j * 0.8).toFixed(1)}px ${alpha(it.color, 0.2 - j * 0.026)}`;
          }).join(', ')
          : '';
        const glowS = it.accent ? `0 0 18px ${alpha(L.accent, 0.55)}, 0 0 48px ${alpha(L.accent, 0.3)}` : '';
        return (
          <div key={i} style={{
            position: 'absolute', left: p.sx, top: p.sy, whiteSpace: 'nowrap', lineHeight: 1,
            transform: `translate(-50%,-50%) scale(${p.s.toFixed(4)}) rotate(${it.rz + (roll * 180) / Math.PI}deg)`,
            fontFamily: it.serif ? SERIF : FONT.sans, fontStyle: it.serif ? 'italic' : undefined,
            fontWeight: it.serif ? 500 : 700, fontSize: it.size, letterSpacing: it.serif ? '-0.01em' : '-0.03em',
            color: it.color, opacity: op,
            textShadow: [glowS, trail].filter(Boolean).join(', ') || undefined,
            filter: blur > 0.05 ? `blur(${(blur / Math.max(0.6, p.s)).toFixed(2)}px)` : undefined,
          }}>
            {it.text}
          </div>
        );
      })}

      {/* Logotipo in primo piano: statico (ciclo senza giunture), un velo scuro radiale leggerissimo lo separa dal tunnel */}
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center' }}>
        <div style={{
          position: 'absolute', left: CX - 760, top: CY - 260, width: 1520, height: 520, borderRadius: '50%',
          background: `radial-gradient(ellipse 50% 50% at 50% 50%, ${alpha('#04060d', 0.7)} 0%, ${alpha('#04060d', 0.38)} 45%, ${alpha('#04060d', 0)} 72%)`,
        }} />
        <div style={{ position: 'relative', textAlign: 'center' }}>
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 18,
            fontFamily: FONT.mono, fontSize: 30, letterSpacing: '0.3em', color: L.accent, marginBottom: 30,
          }}>
            <ShotcraftMark size={42} tone="dark" />
            <span>{BRAND.name}</span>
          </div>
          <div style={{
            fontFamily: FONT.sans, fontSize: 112, fontWeight: 700, letterSpacing: '-0.045em', lineHeight: 1, color: L.ink,
            textShadow: `0 4px 40px ${alpha('#000', 0.6)}`,
          }}>
            {PITCH.en.motto}
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
